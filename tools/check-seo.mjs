// Проверка того, что уедет на Cloudflare Pages: карта сайта, канонические адреса,
// заголовки, описания, Open Graph, хлебные крошки статей и ключ IndexNow.
//   node tools/check-seo.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fail = [];
const ok = (c, m) => { if(!c) fail.push(m); };
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

const SKIP_DIR = new Set(['admin', 'partner', 'paid', 'payfail', 'android', 'node_modules', 'tools', 'js', 'css', 'img', 'worker', '.git']);
function pages(dir, out = []){
  for(const n of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })){
    if(n.name.startsWith('.')) continue;
    const rel = path.join(dir, n.name);
    if(n.isDirectory()){ if(!SKIP_DIR.has(n.name)) pages(rel, out); }
    else if(n.name === 'index.html') out.push(rel.split(path.sep).join('/'));
  }
  return out;
}
const files = pages('');
const sm = read('sitemap.xml');
const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
const lastmods = [...sm.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map(m => m[1]);
ok(locs.length === lastmods.length, 'у каждого адреса в sitemap есть lastmod');
ok(new Set(locs).size === locs.length, 'в sitemap нет повторов');
const locSet = new Set(locs);

function urlOf(rel){
  const p = rel.replace(/index\.html$/, '').replace(/\\/g, '/');
  return 'https://lookastyle.ru/' + (p === '' ? '' : p);
}
for(const rel of files){
  const url = urlOf(rel);
  ok(locSet.has(url), 'нет в sitemap: ' + url);
}
for(const url of locs){
  ok(url.startsWith('https://lookastyle.ru/'), 'чужой адрес: ' + url);
  const pathPart = url.slice('https://lookastyle.ru/'.length);
  ok(!/^\/(admin|partner|paid|payfail)\//.test('/' + pathPart), 'служебный адрес в sitemap: ' + url);
  const file = path.join(ROOT, pathPart, 'index.html');
  const rootFile = pathPart === '' ? path.join(ROOT, 'index.html') : file;
  ok(fs.existsSync(rootFile), 'файл не найден для ' + url);
  ok(/^\d{4}-\d{2}-\d{2}$/.test((sm.match(new RegExp('<loc>' + url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '</loc>\\s*<lastmod>([^<]+)')) || [])[1] || ''), 'битый lastmod: ' + url);
}

const titles = new Map(), descs = new Map();
function meta(html, name){
  const m = html.match(new RegExp('<meta\\s+(?:name|property)="' + name + '"\\s+content="([^"]*)"', 'i'));
  return m ? m[1] : '';
}
for(const rel of files){
  const html = read(rel);
  const url = urlOf(rel);
  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
  const desc = meta(html, 'description');
  const canon = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1] || '';
  ok(title.length > 10, 'короткий title: ' + rel);
  ok(desc.length > 40, 'короткое description: ' + rel);
  ok(canon === url, 'canonical ' + rel + ' = ' + canon);
  ok(meta(html, 'og:title'), 'нет og:title ' + rel);
  ok(meta(html, 'og:description'), 'нет og:description ' + rel);
  ok(meta(html, 'og:image'), 'нет og:image ' + rel);
  ok(meta(html, 'og:url') === url || rel === 'index.html', 'og:url ' + rel);
  if(titles.has(title)) fail.push('одинаковый title: ' + title + ' — ' + titles.get(title) + ' и ' + rel);
  else titles.set(title, rel);
  if(descs.has(desc)) fail.push('одинаковый description: ' + rel + ' и ' + descs.get(desc));
  else descs.set(desc, rel);
  for(const raw of [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]){
    try{ JSON.parse(raw[1]); }catch(e){ fail.push('битый JSON-LD в ' + rel + ': ' + e.message); }
  }
  if(rel.startsWith('articles/') && rel !== 'articles/index.html'){
    ok(html.includes('BreadcrumbList'), 'нет BreadcrumbList: ' + rel);
    ok(html.includes('Анна Бредихина'), 'нет автора: ' + rel);
    ok(html.includes('"@type":"Person"') || html.includes('"@type": "Person"'), 'автор не Person: ' + rel);
    const ownCover = /<figure class="ar-cover"[^>]*>[\s\S]*?<img[^>]*alt="[^"]+"/.test(html);
    const slot = html.includes('data-cover-slot');
    ok(ownCover || slot, 'нет обложки или места под неё: ' + rel);
    ok(html.includes('og:image:alt'), 'нет og:image:alt: ' + rel);
    ok(html.includes('<nav class="crumbs"'), 'нет видимых крошек: ' + rel);
  }
}

const robots = read('robots.txt');
ok(robots.includes('Sitemap: https://lookastyle.ru/sitemap.xml'), 'в robots нет sitemap');
ok(robots.includes('Disallow: /admin/'), 'robots не закрывает /admin/');
ok(!robots.includes('Disallow: /cvetotip') && !robots.includes('Disallow: /articles'), 'robots закрывает контент');

const key = 'aa974838211b3f5e50a10e0b84a86f46';
ok(fs.existsSync(path.join(ROOT, key + '.txt')), 'нет файла ключа IndexNow');
ok(read(key + '.txt').trim() === key, 'содержимое ключа IndexNow не совпадает');
ok(read('_redirects').includes('/o-proekte/'), 'нет редиректа на страницу о проекте');

const guides = ['cvetotip/index.html', 'cvetotip/leto/index.html', 'figura/index.html', 'ii-stilist/index.html', 'primerka-onlajn/index.html', 'o-proekte/index.html', 'kontakty/index.html', 'oferta/index.html', 'avtor/index.html'];
for(const g of guides) ok(fs.existsSync(path.join(ROOT, g)), 'нет страницы ' + g);

const home = read('index.html');
ok(home.includes('href="/o-proekte/"'), 'главная не ссылается на /o-proekte/');
ok(home.includes('href="/oferta/"'), 'главная не ссылается на /oferta/');
ok(home.includes('href="/kontakty/"'), 'главная не ссылается на /kontakty/');
ok(read('js/site-meta.js').includes("wrapGoal('openPay', ['pay_start', 'pay_open'])"), 'нет цели pay_start');
ok(read('js/site-meta.js').includes('try_start'), 'нет цели try_start');
ok(read('js/min/site-meta.js').includes('try_start'), 'минифицированный site-meta без целей');
ok(!read('js/site-meta.js').includes("loadYm();\n") || read('js/site-meta.js').includes("if(consent() === 'yes') loadYm()"), 'Метрика должна ждать согласия');

if(fail.length){
  console.error('ПРОВЕРКА НЕ ПРОШЛА\n' + fail.map(x => ' · ' + x).join('\n'));
  process.exit(1);
}
console.log('проверка пройдена: страниц', files.length, ', в sitemap', locs.length);
