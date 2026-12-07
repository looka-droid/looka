/* Быстрая загрузка: запускать после ЛЮБОЙ правки css/ или js/ (и перед коммитом).
     node tools/build-fast.mjs <путь к acorn> [путь к chrome] [адрес локального сайта]
   Что делает:
   1. css/site.min.css  — main + refresh + future + pages одним файлом, без комментариев;
   2. css/first.css     — только правила, нужные главной: грузится первой, остальное следом.
      Собирается в Chrome по живой странице; без chrome остаётся прежний файл;
   3. js/min/*.js       — копии скриптов без комментариев и отступов (код не меняется);
   4. ставит ?v=<хеш> в index.html.
   Правим всегда исходники (css/main.css, js/app-01.js…), файлы сборки руками не трогаем. */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createRequire } from 'module';
import { spawn } from 'child_process';
const R = process.cwd();
const acorn = createRequire(import.meta.url)(path.resolve(process.argv[2]));
const chrome = process.argv[3], url = process.argv[4];
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
const write = (f, s) => { fs.mkdirSync(path.dirname(path.join(R, f)), { recursive: true }); fs.writeFileSync(path.join(R, f), s); };
const CSS = ['css/main.css', 'css/refresh.css', 'css/future.css', 'css/pages.css', 'css/theme.css'];

/* ---------- стили ---------- */
function stripCss(s){
  let o = '', i = 0;
  while(i < s.length){
    const c = s[i];
    if(c === '/' && s[i+1] === '*'){ const e = s.indexOf('*/', i + 2); i = e < 0 ? s.length : e + 2; o += ' '; continue; }
    if(c === '"' || c === "'"){ let j = i + 1; while(j < s.length && s[j] !== c){ if(s[j] === '\\') j++; j++; } o += s.slice(i, j + 1); i = j + 1; continue; }
    if(/\s/.test(c)){ let j = i, nl = false; while(j < s.length && /\s/.test(s[j])){ if(s[j] === '\n') nl = true; j++; } o += nl ? '\n' : ' '; i = j; continue; }
    o += c; i++;
  }
  return o.replace(/\n\s+/g, '\n').trim() + '\n';
}
write('css/site.min.css', CSS.map(f => stripCss(read(f))).join(''));

/* ---------- скрипты: между лексемами остаётся перенос строки, если он был ---------- */
function stripJs(s){
  const t = []; acorn.parse(s, { ecmaVersion: 2018, onToken: t });
  let o = '', p = 0;
  for(const k of t){ const gap = s.slice(p, k.start); if(gap) o += /[\n\u2028\u2029]/.test(gap) ? '\n' : ' '; o += s.slice(k.start, k.end); p = k.end; }
  o = o.trim() + '\n'; acorn.parse(o, { ecmaVersion: 2018 }); return o;
}
let html = read('index.html');
const jsFiles = [...html.matchAll(/src="js\/(?:min\/)?([\w.-]+\.js)\?v=/g)].map(m => m[1]);
jsFiles.forEach(f => write('js/min/' + f, stripJs(read('js/' + f).replace(/\r\n/g, '\n'))));

/* разбираем css на правила исходным текстом: [обёртка @media, селектор, текст, имя анимации] */
function parseCss(css, wrap, out){
  let i = 0;
  const str = q => { let j = i + 1; while(j < css.length && css[j] !== q){ if(css[j] === '\\') j++; j++; } i = j; };
  while(i < css.length){
    const st = i; let d = 0;
    while(i < css.length && !(css[i] === '{' || (css[i] === ';' && !d))){ const c = css[i]; if(c === '"' || c === "'") str(c); else if(c === '(') d++; else if(c === ')') d--; i++; }
    if(i >= css.length) break;
    const head = css.slice(st, i).trim();
    if(css[i] === ';'){ i++; if(head) out.push([wrap, '', head + ';', '']); continue; }
    const b = i + 1; let n = 1; i++;
    while(i < css.length && n){ const c = css[i]; if(c === '"' || c === "'") str(c); else if(c === '{') n++; else if(c === '}') n--; i++; }
    const body = css.slice(b, i - 1);
    if(/^@(media|supports|layer|container)/.test(head)) parseCss(body, wrap ? wrap + '\u0001' + head : head, out);
    else if(/^@(-webkit-)?keyframes/.test(head)) out.push(['', '', head + '{' + body + '}', head.split(/\s+/)[1]]);
    else out.push([wrap, head[0] === '@' ? '' : head, head + '{' + body.trim() + '}', '']);
  }
  return out;
}

/* ---------- стили первого экрана ---------- */
async function firstCss(){
  const w = ms => new Promise(r => setTimeout(r, ms));
  const tmp = fs.mkdtempSync(path.join(process.env.TEMP || '/tmp', 'lk-'));
  const c = spawn(chrome, ['--headless=new', '--remote-debugging-port=9334', '--user-data-dir=' + tmp, '--no-first-run', 'about:blank']);
  try{
    let t; for(let i = 0; i < 40 && !t; i++){ await w(500); try{ t = (await (await fetch('http://127.0.0.1:9334/json')).json()).find(x => x.type === 'page'); }catch(e){} }
    const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
    let id = 0; const wait = {}; ws.onmessage = m => { m = JSON.parse(m.data); if(wait[m.id]) wait[m.id](m.result || m); };
    const s = (method, params = {}) => new Promise(r => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
    await s('Page.enable'); await s('Network.enable'); await s('Network.setBypassServiceWorker', { bypass: true });
    const keep = new Set(), all = parseCss(read('css/site.min.css'), '', []);
    /* телефон и компьютер, с отключёнными скриптами и с ними */
    for(const [W, off] of [[375, true], [1280, true], [375, false], [1280, false]]){
      await s('Emulation.setDeviceMetricsOverride', { width: W, height: 900, deviceScaleFactor: 1, mobile: W < 800 });
      await s('Network.setBlockedURLs', { urls: off ? ['*/js/*'] : [] });
      await s('Page.navigate', { url }); await w(off ? 3000 : 7000);
      const r = await s('Runtime.evaluate', { expression: '(' + collect + ')(' + JSON.stringify(all.map(x => x[1])) + ')', returnByValue: true });
      const v = r.result.value; if(!v) throw new Error(JSON.stringify(r).slice(0, 400));
      v.forEach(k => keep.add(k));
    }
    /* правила печатаем в исходном порядке, сохраняя @media */
    let out = '', cur = '', anim = '';
    all.forEach(([wrap, , txt, kf], i) => {
      if(kf) return; if(!keep.has(i)) return;
      if(wrap !== cur){ if(cur) out += '}\n'.repeat(cur.split('\u0001').length); if(wrap) out += wrap.split('\u0001').map(x => x + '{').join(''); cur = wrap; }
      out += txt + '\n';
    });
    if(cur) out += '}\n'.repeat(cur.split('\u0001').length);
    all.forEach(([, , txt, kf]) => { if(kf && new RegExp('animation[^;}]*[\\s:,]' + kf + '[\\s;,}]').test(out)) anim += txt.replace(/\s*\n\s*/g, '') + '\n'; });
    write('css/first.css', anim + out);
  } finally { c.kill(); }
}
function collect(sels){
  const S = new Set([document.documentElement, document.body]);
  document.querySelectorAll('body *').forEach(e => { const pv = e.closest('.pageview'); if(pv && pv !== e) return; S.add(e); });
  const clean = t => t.replace(/(^|[\s>+~(,])?::?(-webkit-[a-z-]+|-moz-[a-z-]+|before|after|hover|focus-visible|focus-within|focus|active|visited|placeholder|selection|marker|backdrop|target|disabled|checked)(\([^)]*\))?/g, (m, a) => a === undefined ? '' : a + '*').replace(/\*\*+/g, '*').replace(/(^|[\s>+~(])\*(?=[.#:\[])/g, '$1');
  const split = t => { let d = 0, b = '', o = []; for(const c of t){ if(c === '(' || c === '[') d++; if(c === ')' || c === ']') d--; if(c === ',' && !d){ o.push(b); b = ''; } else b += c; } o.push(b); return o; };
  const memo = {};
  const hit = sel => split(sel).some(q => { q = clean(q.trim()) || '*'; if(q in memo) return memo[q]; let r; try{ r = [...document.querySelectorAll(q)].some(e => S.has(e)); }catch(e){ r = true; } return memo[q] = r; });
  return sels.map((q, i) => !q || hit(q) ? i : -1).filter(i => i >= 0);
}
if(chrome && url) await firstCss();

/* ---------- версии файлов ---------- */
html = html.replace(/src="js\/(?:min\/)?([\w.-]+\.js)\?v=[0-9a-f]+"/g, 'src="js/min/$1?v=0"')
  .replace(/((?:src|href)=")((?:js|css)\/[\w./-]+\.(?:js|css))\?v=[0-9a-f]+/g, (m, a, f) => a + f + '?v=' + crypto.createHash('sha1').update(fs.readFileSync(path.join(R, f))).digest('hex').slice(0, 8));
fs.writeFileSync(path.join(R, 'index.html'), html);
const zlib = await import('zlib'); const gz = f => Math.round(zlib.gzipSync(fs.readFileSync(path.join(R, f))).length / 1024);
console.log('css first', gz('css/first.css'), 'КБ, site', gz('css/site.min.css'), 'КБ; js', jsFiles.length, 'файлов', jsFiles.reduce((a, f) => a + gz('js/min/' + f), 0), 'КБ (было', jsFiles.reduce((a, f) => a + gz('js/' + f), 0) + '); html', gz('index.html'));
