// Дополняет журнальные статьи /articles/: хлебные крошки с BreadcrumbList,
// автор-человек, обложка с alt и разметка Article. Тексты статей не переписывает.
// Повторный запуск ничего не дублирует.
//   node tools/seo-articles.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'https://lookastyle.ru/';
const TODAY = new Date().toISOString().slice(0, 10);
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const write = (f, s) => fs.writeFileSync(path.join(ROOT, f), s);

const AUTHOR = { '@type': 'Person', name: 'Анна Бредихина', jobTitle: 'основатель LOOKA', url: BASE + 'avtor/' };
const GUIDE = {
  nude: ['/cvetotip/', '◑', 'Цветотипы', 'Палитра, в которой нюд становится своим'],
  lash: ['/ii-stilist/', '✦', 'ИИ-стилист', 'Образ целиком, не только ресницы'],
  face: ['/cvetotip/', '✂', 'Цветотипы', 'Цвет волос рядом с сезоном внешности'],
  pro: ['/articles/face/', '◔', 'Укладки по форме лица', 'Куда вести движение'],
  brush: ['/articles/foundation/', '◑', 'Тональный крем', 'Чем наносят тон'],
  hairtool: ['/articles/face/', '◔', 'Укладки по форме лица', 'Инструмент и форма лица'],
  cloth: ['/proverka-veshchi/', '✓', 'Проверка вещи', 'На что смотреть до заказа'],
  lingerie: ['/figura/', '◠', 'Тип фигуры', 'Посадка и силуэт'],
  colortype: ['/cvetotip/', '◑', 'Цветотипы внешности', 'Весна, лето, осень и зима'],
  capsule: ['/figura/', '▦', 'Тип фигуры', 'С чего собирать капсулу под силуэт'],
  rich: ['/proverka-veshchi/', '✓', 'Проверка вещи', 'Качество важнее ценника'],
  foundation: ['/cvetotip/', '◑', 'Цветотипы', 'Подтон и палитра'],
  brows: ['/cvetotip/', '⌒', 'Цветотипы', 'Цвет бровей и палитра'],
  skin30: ['/articles/foundation/', '◑', 'Тональный крем', 'Тон после ухода'],
  jeans: ['/figura/', '▥', 'Тип фигуры', 'Пять силуэтов и посадка джинсов'],
  event: ['/novyj-god/', '❄', 'Новый год', 'Образ под формат праздника']
};

const COVER_CSS = `<style id="lk-cover">
.ar-cover{margin:22px 0 0}
.ar-cover:empty{display:none}
.ar-cover img{width:100%;height:auto;border-radius:18px;border:1px solid var(--line);display:block}
.byline{margin-top:14px;font-size:14px;color:var(--mut)}
.byline a{color:#E2C9FF}
</style>`;

function abs(href, pageUrl){
  if(!href) return pageUrl;
  if(/^https?:/.test(href)) return href;
  try{ return new URL(href, pageUrl).href; }catch(e){ return pageUrl; }
}
function crumbLd(html, pageUrl){
  if(html.includes('BreadcrumbList')) return html;
  const nav = html.match(/<nav class="crumbs"[^>]*>([\s\S]*?)<\/nav>/);
  if(!nav) return html;
  const items = [];
  const re = /<a href="([^"]+)">([^<]+)<\/a>/g;
  let m;
  while((m = re.exec(nav[1]))) items.push([m[2].trim(), abs(m[1], pageUrl)]);
  const tail = nav[1].replace(/<a href="[^"]+">[^<]+<\/a>/g, '').split('›').map(s => s.replace(/<[^>]+>/g, '').trim()).filter(Boolean);
  const current = tail[tail.length - 1];
  if(current) items.push([current, pageUrl]);
  if(items.length < 2) return html;
  const ld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map((it, i) => ({
    '@type': 'ListItem', position: i + 1, name: it[0], item: it[1] })) };
  return html.replace('</head>', `<script type="application/ld+json">${JSON.stringify(ld)}</script>\n</head>`);
}
function ogAlt(html, alt){
  if(html.includes('og:image:alt')) return html;
  return html.replace(/(<meta property="og:image" content="[^"]+">)/, `$1\n<meta property="og:image:alt" content="${alt.replace(/"/g, '&quot;')}">`);
}

const touched = [];

for(const name of fs.readdirSync(path.join(ROOT, 'articles'))){
  const file = path.join('articles', name, 'index.html');
  if(name === 'index.html' || !fs.existsSync(path.join(ROOT, file))) continue;
  let html = read(file);
  const url = BASE + 'articles/' + name + '/';
  const h1 = (html.match(/<h1>([^<]+)<\/h1>/) || [])[1] || name;
  const cat = (html.match(/<nav class="crumbs">[\s\S]*›\s*([^<]+)<\/nav>/) || [])[1];
  const category = cat && cat.trim() !== h1 ? cat.trim() : '';

  html = html.replace(
    /<nav class="crumbs">[\s\S]*?<\/nav>/,
    `<nav class="crumbs" aria-label="Навигация"><a href="/">LOOKA</a> › <a href="/articles/">Статьи</a>${category ? ' › ' + category : ''} › ${h1}</nav>`
  );
  if(!html.includes('data-cover-slot') && !html.includes('data-cover="file"')){
    html = html.replace(/<!-- cover:[\s\S]*?<\/figure>\n?/, '');
    html = html.replace(
      /(<nav class="crumbs"[\s\S]*?<\/nav>)/,
      `$1\n<!-- cover: обложка статьи. Вставьте <img src="/articles/${name}/cover.jpg" alt="описание кадра"> и тот же адрес в og:image. Отдельной фотографии к этому материалу на сайте нет. -->\n<figure class="ar-cover" data-cover-slot></figure>`
    );
  }
  if(!html.includes('class="byline"')){
    html = html.replace(/<\/h1>/, `</h1>\n<p class="byline">Автор — <a href="/avtor/">Анна Бредихина</a>, основатель LOOKA</p>`);
  }
  html = html.replace(/Автор — Анна, основатель LOOKA\./g, 'Автор — <a href="/avtor/">Анна Бредихина</a>, основатель LOOKA.');
  html = html.replace(
    /"author": \{"@type": "Organization", "name": "LOOKA", "url": "https:\/\/lookastyle\.ru\/"\}/,
    '"author": ' + JSON.stringify(AUTHOR)
  );
  html = html.replace(/"dateModified": "\d{4}-\d{2}-\d{2}"/, `"dateModified": "${TODAY}"`);
  if(!html.includes('rel="author"')) html = html.replace('</head>', `<link rel="author" href="${BASE}avtor/">\n</head>`);
  if(!html.includes('id="lk-cover"')) html = html.replace('</head>', COVER_CSS + '\n</head>');
  else if(!html.includes('.ar-cover:empty')) html = html.replace('.ar-cover{margin:22px 0 0}', '.ar-cover{margin:22px 0 0}\n.ar-cover:empty{display:none}');
  html = ogAlt(html, 'LOOKA — ИИ-стилист');
  const g = GUIDE[name];
  if(g && !html.includes(`href="${g[0]}"`) && !html.includes(`href="../../${g[0].replace(/^\//, '')}"`)){
    const card = `<a class="card" style="--a:#C79DF2;--b:#19C6F7" href="${g[0]}"><i>${g[1]}</i><b>${g[2]}</b><span>${g[3]}</span></a>`;
    if(html.includes('<section class="more">')) html = html.replace('<section class="more"><h2>Читайте также</h2><div class="grid">', '<section class="more"><h2>Читайте также</h2><div class="grid">' + card);
    else html = html.replace('</main>', `<section class="more"><h2>Читайте также</h2><div class="grid">${card}</div></section>\n</main>`);
  }
  html = html.replace(/href="(?:\.\.\/)*#termsPage"/g, 'href="/oferta/"');
  html = html.replace(/href="(?:\.\.\/)*#contactsPage"/g, 'href="/kontakty/"');
  html = crumbLd(html, url);
  write(file, html);
  touched.push(url);
}

{
  let html = read('articles/index.html');
  html = html.replace(
    /<nav class="crumbs">[\s\S]*?<\/nav>/,
    '<nav class="crumbs" aria-label="Навигация"><a href="/">LOOKA</a> › Статьи</nav>'
  );
  html = html.replace(/href="(?:\.\.\/)*#termsPage"/g, 'href="/oferta/"');
  html = html.replace(/href="(?:\.\.\/)*#contactsPage"/g, 'href="/kontakty/"');
  if(!html.includes('/avtor/')){
    html = html.replace('</h1>', '</h1>\n<p class="byline">Автор материалов — <a href="/avtor/">Анна Бредихина</a>, основатель LOOKA</p>');
  }
  if(!html.includes('id="lk-cover"')) html = html.replace('</head>', COVER_CSS + '\n</head>');
  if(!html.includes('/cvetotip/')){
    html = html.replace('</main>', `<section class="more"><h2>Гиды</h2><div class="grid"><a class="card" style="--a:#FFB84C;--b:#FF6FA8" href="/cvetotip/"><i>◑</i><b>Цветотипы</b><span>Весна, лето, осень, зима</span></a><a class="card" style="--a:#19C6F7;--b:#37E08A" href="/figura/"><i>◇</i><b>Тип фигуры</b><span>Пять силуэтов</span></a><a class="card" style="--a:#C79DF2;--b:#19C6F7" href="/ii-stilist/"><i>✦</i><b>ИИ-стилист</b><span>Подбор под себя</span></a></div></section>\n</main>`);
  }
  html = ogAlt(html, 'LOOKA — ИИ-стилист');
  html = crumbLd(html, BASE + 'articles/');
  write('articles/index.html', html);
  touched.push(BASE + 'articles/');
}

function patchFooter(rel){
  let html = read(rel);
  const before = html;
  html = html.replace(/href="\/#termsPage"/g, 'href="/oferta/"');
  html = html.replace(/href="\/#contactsPage"/g, 'href="/kontakty/"');
  html = ogAlt(html, 'LOOKA — ИИ-стилист');
  const url = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
  if(url) html = crumbLd(html, url);
  if(html !== before){ write(rel, html); if(url) touched.push(url); }
}
for(const dir of ['sovety', 'brendy']){
  const walk = d => {
    for(const n of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })){
      const p = path.join(d, n.name);
      if(n.isDirectory()) walk(p);
      else if(n.name === 'index.html') patchFooter(p);
    }
  };
  walk(dir);
}

{
  let sm = read('sitemap.xml');
  const uniq = [...new Set(touched)];
  sm = sm.replace(new RegExp('\\s*<url>\\s*<loc>(' + uniq.map(u => u.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')</loc>[\\s\\S]*?</url>', 'g'), '');
  const pri = u => u.endsWith('/articles/') ? '0.8' : '0.7';
  const freq = u => u.endsWith('/articles/') || u.endsWith('/sovety/') ? 'weekly' : 'monthly';
  const add = uniq.map(u => `  <url>\n    <loc>${u}</loc>\n    <lastmod>${TODAY}</lastmod>\n    <changefreq>${freq(u)}</changefreq>\n    <priority>${pri(u)}</priority>\n  </url>\n`).join('');
  sm = sm.replace(/\s*<\/urlset>/, '\n' + add + '</urlset>');
  /* главная тоже изменилась: в подвале появились обычные адреса */
  sm = sm.replace(/(<loc>https:\/\/lookastyle\.ru\/<\/loc>\s*<lastmod>)\d{4}-\d{2}-\d{2}/, `$1${TODAY}`);
  write('sitemap.xml', sm);
  console.log('обновлено адресов:', uniq.length);
}
