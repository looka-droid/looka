// Страницы-гиды для поиска: типы фигуры, цветотипы, ИИ-стилист, примерка, проверка вещи, Новый год, «без сравнения».
// Тексты лежат в tools/guides/*.mjs (export default [ {slug, title, h1, desc, lead, blocks, faq, go, related, …} ]).
//   node tools/build-guides.mjs
// Оформление — как у статей в articles/: шапка, стили и подвал берутся из готовой статьи.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'https://lookastyle.ru/';
const TODAY = new Date().toISOString().slice(0, 10);
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const write = (f, s) => { fs.mkdirSync(path.dirname(path.join(ROOT, f)), { recursive: true }); fs.writeFileSync(path.join(ROOT, f), s); };
const E = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const strip = s => String(s).replace(/<[^>]+>/g, '');

/* ---------- тексты ---------- */
const DIR = path.join(ROOT, 'tools/guides');
const PAGES = [];
for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.mjs')).sort())
  PAGES.push(...(await import(pathToFileURL(path.join(DIR, f)).href)).default);
const BY = {}; PAGES.forEach(p => { p.slug = p.slug.replace(/^\/|\/$/g, ''); BY[p.slug] = p; });

/* ---------- куда «применить на себе» ---------- */
const BOT = 'https://t.me/looka_style_bot?start=';
const GO = {
  quiz:['◐','Подобрать образ под себя','Под вашу фигуру, цветотип, повод и бюджет — за 3 минуты.',['#19C6F7','#37E08A'],1],
  color:['◑','Узнать свой цветотип','Палитра, которая освежает лицо, и как носить любимые цвета рядом с ней.',['#FFB84C','#FF6FA8'],1],
  tryon:['◉','Примерить вещь на себе','Ссылка на вещь с WB, Lamoda или скриншот — и вы видите её на своём фото до заказа.',['#FF6FA8','#C79DF2'],0],
  check:['✓','Брать или ширпотреб?','Вставьте ссылку на вещь — LOOKA проверит состав, отзывы и качество до заказа.',['#FFB84C','#37E08A'],0],
  cart:['▦','Разбор корзины','Скриншот корзины — и LOOKA скажет, что брать, что подождать, а что удалить.',['#37E08A','#19C6F7'],0],
  capsule:['▦','Капсула на сезон','Вещи, которые сочетаются между собой, — под ваш стиль.',['#37E08A','#FFD28A'],1],
  shoot:['✦','ИИ-фотосессия из селфи','Шесть портретов из одного фото: для аватарки, резюме, свидания.',['#C79DF2','#19C6F7'],0],
  makeup:['◎','Макияж по вашей схеме','Схема под форму глаз и лица — шаг за шагом.',['#FF6FA8','#FFB84C'],1],
  hair:['✂','Стрижка и укладка под лицо','Что подойдёт вашей форме лица и типу волос.',['#19C6F7','#C79DF2'],1],
  skin:['◌','Уход за кожей по типу','Утро и вечер: что нужно именно вам, а что — маркетинг.',['#37E08A','#19C6F7'],1],
  bra:['◠','Мой размер бра','Размер по двум замерам — и где обычно ошибаются.',['#FF8AC9','#FFD28A'],1],
  c_shop:['◇','Курс «Шопинг без ошибок»','10 дней по 10–20 минут: уроки, задания, уровни и значки.',['#C79DF2','#FF6FA8'],1],
  c_work:['▣','Курс «Образ для работы»','10 дней по 10–20 минут: уроки, задания, уровни и значки.',['#C79DF2','#FF6FA8'],1],
  bot:['✈','Стилист в Telegram','Каждое утро — образ на день по погоде в вашем городе, вашим планам и вашим вещам.',['#2AABEE','#C86BE8'],1,BOT + 'd_seo'],
  challenge:['🌱','Челлендж «7 дней без сравнения»','Каждый день — одно задание на 5 минут: заметить себя, а не чужие ленты.',['#2FBF8A','#3FA8D8'],1,BOT + 'd_ch_seo']
};
const goHref = k => GO[k][5] || '/#go=' + k;
const goCard = (k, big) => { const g = GO[k]; if (!g) return '';
  const ext = g[5] ? ' target="_blank" rel="noopener"' : '';
  return `<a class="lk-go${big ? ' big' : ''}" style="--ga:${g[3][0]};--gb:${g[3][1]}" href="${goHref(k)}"${ext}><span class="lk-go-ic">${g[0]}</span><span class="lk-go-b"><span class="lk-go-k">${big ? 'применить на себе' : (k === 'bot' || k === 'challenge' ? 'telegram' : k.startsWith('c_') ? 'курс' : 'раздел')}${g[4] ? ' · бесплатно' : ''}</span><b>${E(g[1])}</b><span class="lk-go-d">${E(g[2])}</span></span><span class="lk-go-x">→</span></a>`; };
const goEnd = keys => `<section class="lk-go-end"><b>Применить на себе</b><div class="lk-go-grid">${keys.map(k => goCard(k)).join('')}</div><a class="lk-go-all" href="/">Все разделы LOOKA →</a></section>`;

/* ---------- оформление ---------- */
const TPL = read('articles/nude/index.html');
const styleMain = TPL.slice(TPL.indexOf('<style>'), TPL.indexOf('</style>') + 8);
const styleGo = TPL.slice(TPL.indexOf('<style id="lkgo">'), TPL.indexOf('</style>', TPL.indexOf('<style id="lkgo">')) + 8);
const FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;600;800&family=Unbounded:wght@800&family=JetBrains+Mono:wght@600&display=swap" rel="stylesheet">';
const EXTRA = `<style id="gid">
.on2{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:22px 0}
.on2>div{padding:16px 18px;border-radius:16px;border:1px solid var(--line);background:rgba(255,255,255,.03)}
.on2 b{display:block;margin:0 0 8px;font:600 11px/1.4 'JetBrains Mono',ui-monospace,monospace;letter-spacing:1.6px;text-transform:uppercase}
.on2 .y b{color:#37E08A}.on2 .n b{color:#FFB84C}
.on2 .y{border-color:rgba(55,224,138,.35);background:rgba(55,224,138,.06)}
.on2 .n{border-color:rgba(255,184,76,.3);background:rgba(255,184,76,.05)}
.on2 ul{margin:0;padding-left:18px;font-size:15px;line-height:1.6}.on2 li{margin:0 0 6px}
.faq{margin:40px 0 0}
.faq h2{margin:0 0 14px}
.faq details{border:1px solid var(--line);border-radius:16px;margin:0 0 10px;background:rgba(255,255,255,.03)}
.faq summary{cursor:pointer;list-style:none;padding:15px 46px 15px 18px;font-weight:600;position:relative;line-height:1.45}
.faq summary::-webkit-details-marker{display:none}
.faq summary::after{content:'+';position:absolute;right:18px;top:12px;font-size:22px;color:var(--a)}
.faq details[open] summary::after{content:'−'}
.faq details p{margin:0;padding:0 18px 16px;color:var(--mut);font-size:15.5px}
.body a{color:#9FE3FF}
@media(max-width:600px){.on2{grid-template-columns:1fr}}
</style>`;

function shell({ title, desc, url, body, ld, crumbs, colors }) {
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${E(title)}</title>
<meta name="description" content="${E(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="LOOKA">
<meta property="og:title" content="${E(title)}">
<meta property="og:description" content="${E(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${BASE}og-looka.jpg">
<meta property="og:image:alt" content="LOOKA — ИИ-стилист">
<meta property="og:locale" content="ru_RU">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0A0B12">
<link rel="icon" href="/icon-192.png">
${FONTS}
${styleMain}
${ld.map(x => `<script type="application/ld+json">${JSON.stringify(x)}</script>`).join('\n')}
${styleGo}
${EXTRA}
</head>
<body>
<header class="top"><a class="logo" href="/">LOO<span>KA</span></a><a class="cta-s" href="/">Подбор бесплатно</a></header>
<main class="wrap" style="--a:${colors[0]};--b:${colors[1]}">
<nav class="crumbs">${crumbs}</nav>
${body}
</main>
<footer class="foot">© LOOKA · ИИ-стилист, визажист и косметолог в одном<br><a href="/">Главная</a><a href="/o-proekte/">О проекте</a><a href="/figura/">Тип фигуры</a><a href="/cvetotip/">Цветотипы</a><a href="/ii-stilist/">ИИ-стилист</a><a href="/sovety/">Лайфхаки</a><a href="/articles/">Статьи</a><a href="/avtor/">Анна Бредихина</a><a href="/oferta/">Условия</a><a href="/kontakty/">Контакты</a></footer>
</body>
</html>
`;
}
const ORG = { '@type': 'Organization', name: 'LOOKA', url: BASE, logo: BASE + 'icon-512.png' };
const minutes = n => n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? 'минута' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? 'минуты' : 'минут');

/* разделы для хлебных крошек */
const SECT = { figura: ['Тип фигуры', '/figura/'], cvetotip: ['Цветотипы', '/cvetotip/'] };

function block(b) {
  if (b.h2) return `<h2>${b.h2}</h2>`;
  if (b.p) return `<p>${b.p}</p>`;
  if (b.li) return b.li.map(x => `<div class="ar-li"><i>•</i><span>${x}</span></div>`).join('');
  if (b.ok || b.no) return `<div class="on2">${b.ok ? `<div class="y"><b>особенно раскрывает</b><ul>${b.ok.map(x => `<li>${x}</li>`).join('')}</ul></div>` : ''}${b.no ? `<div class="n"><b>если хочется иначе</b><ul>${b.no.map(x => `<li>${x}</li>`).join('')}</ul></div>` : ''}</div>`;
  if (b.rule) return `<div class="ar-rule"><span>правило</span>${b.rule}</div>`;
  if (b.note) return `<div class="ar-note">${b.note}</div>`;
  if (b.table) return `<div class="ar-tabw"><table class="ar-tab"><thead><tr>${b.table.head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${b.table.rows.map(r => `<tr>${r.map((c, i) => `<td${i ? '' : ' class="k"'}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  if (b.go) return `<div class="lk-go-mid">${goCard(b.go, true)}</div>`;
  throw new Error('неизвестный блок ' + JSON.stringify(b).slice(0, 80));
}
/* карточки на журнальные статьи: гид и статья ведут друг к другу */
const ARTICLE_CARD = {
  'articles/colortype': { h1: 'Цветотип по фото', icon: '◑', colors: ['#FFB84C', '#FF6FA8'], crumb: 'Статья', read: 4 },
  'articles/jeans': { h1: 'Джинсы по фигуре', icon: '▥', colors: ['#19C6F7', '#37E08A'], crumb: 'Статья', read: 4 },
  'articles/capsule': { h1: 'Капсула на сезон', icon: '▦', colors: ['#37E08A', '#FFD28A'], crumb: 'Статья', read: 4 },
  'articles/event': { h1: 'Что надеть на событие', icon: '❖', colors: ['#FF6FA8', '#C79DF2'], crumb: 'Статья', read: 4 },
  'articles/cloth': { h1: 'Инструменты для одежды', icon: '▤', colors: ['#37E08A', '#19C6F7'], crumb: 'Статья', read: 2 },
  'articles/foundation': { h1: 'Тональный крем под подтон', icon: '◑', colors: ['#FFB84C', '#FF6FA8'], crumb: 'Статья', read: 4 },
  'articles/nude': { h1: 'Нюдовая помада', icon: '❍', colors: ['#FF6FA8', '#FFB84C'], crumb: 'Статья', read: 4 }
};
const relCard = slug => { slug = slug.replace(/^\/|\/$/g, '');
  const p = BY[slug] || ARTICLE_CARD[slug]; if (!p) return '';
  return `<a class="card" style="--a:${p.colors[0]};--b:${p.colors[1]}" href="/${slug}/"><i>${p.icon}</i><b>${E(p.h1)}</b><span>${minutes(p.read || 5)} · ${E(p.crumb || 'Гид')}</span></a>`; };

const urls = [];
const words = s => strip(s).split(/\s+/).filter(Boolean).length;

/* ---------- страница-гид ---------- */
for (const p of PAGES) {
  const url = BASE + p.slug + '/';
  const top = p.slug.split('/')[0], sec = SECT[top];
  const isHub = sec && p.slug === top;
  const crumbs = '<a href="/">LOOKA</a> › ' + (sec && !isHub ? `<a href="${sec[1]}">${sec[0]}</a> › ${E(p.crumb && p.crumb !== sec[0] ? p.crumb : strip(p.h1).split(':')[0])}` : E(p.crumb || strip(p.h1).split(':')[0]));
  let mid = false;
  const body = `<article>
<div class="hero"><span class="ic">${p.icon}</span><div class="meta">${minutes(p.read || 5)} чтения · ${E(p.crumb || 'Гид')}</div><h1>${E(p.h1)}</h1><p class="lead">${p.lead}</p></div>
<div class="body ar-read">
${p.blocks.map(b => { if (b.go) mid = true; return block(b); }).join('\n')}
${mid ? '' : `<div class="lk-go-mid">${goCard((p.go || ['quiz'])[0], true)}</div>`}
</div>
${p.faq && p.faq.length ? `<section class="faq body"><h2>Частые вопросы</h2>${p.faq.map(([q, a]) => `<details><summary>${E(q)}</summary><p>${a}</p></details>`).join('')}</section>` : ''}
<p class="note">Гид собран по профессиональной практике стилистов и визажистов. Здесь никого ни с кем не сравнивают: задача — заметить новые грани своего стиля. Автор — <a href="/avtor/">Анна Бредихина</a>, основатель LOOKA.</p>
</article>
${goEnd(p.go || ['quiz', 'tryon'])}
${(p.related || []).length ? `<section class="more"><h2>Читайте также</h2><div class="grid">${p.related.map(relCard).join('')}</div></section>` : ''}`;
  const ld = [
    { '@context': 'https://schema.org', '@type': 'Article', headline: strip(p.h1), description: p.desc, inLanguage: 'ru', url, mainEntityOfPage: url,
      image: BASE + 'og-looka.jpg', datePublished: p.date || TODAY, dateModified: TODAY,
      author: { '@type': 'Person', name: 'Анна Бредихина', jobTitle: 'основатель LOOKA', url: BASE + 'avtor/' }, publisher: ORG },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'LOOKA', item: BASE },
      ...(sec && !isHub ? [{ '@type': 'ListItem', position: 2, name: sec[0], item: BASE + top + '/' }] : []),
      { '@type': 'ListItem', position: sec && !isHub ? 3 : 2, name: strip(p.h1), item: url }] }
  ];
  if (p.faq && p.faq.length) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: p.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: strip(a) } })) });
  const title = p.title.includes('LOOKA') ? p.title : p.title + ' | LOOKA';
  write(p.slug + '/index.html', shell({ title, desc: p.desc, url, body, ld, crumbs, colors: p.colors }));
  urls.push([url, 'monthly', isHub ? '0.8' : '0.7']);
  console.log(p.slug.padEnd(34), String(words(p.blocks.map(b => JSON.stringify(b)).join(' '))).padStart(5), 'слов');
}

/* ---------- раздел «Цветотипы»: короткий хаб, если отдельной страницы нет ---------- */
if (!BY.cvetotip) {
  const list = PAGES.filter(p => p.slug.startsWith('cvetotip/'));
  const url = BASE + 'cvetotip/';
  const desc = 'Четыре цветотипа внешности — весна, лето, осень и зима: какие цвета идут, база гардероба, макияж и металл. Как определить свой цветотип по фото.';
  const body = `<article>
<div class="hero"><span class="ic">◑</span><div class="meta">гид · цветотипы</div><h1>Цветотипы внешности: весна, лето, осень, зима</h1><p class="lead">Цветотип — это не ярлык, а подсказка: в каких цветах лицо выглядит свежим и отдохнувшим без всяких усилий. Выберите свой — или сначала определите его.</p></div>
<div class="body ar-read">
<p>Система делит внешность по трём признакам: подтон кожи (тёплый или холодный), глубина (светлая или тёмная) и контраст между кожей, волосами и глазами. Сочетание этих признаков и даёт четыре сезона, а внутри каждого — три подтипа. Подробно о том, как определить свой цветотип по фото и не ошибиться, — в статье <a href="/articles/colortype/">«Цветотип по фото»</a>.</p>
<div class="lk-go-mid">${goCard('color', true)}</div>
</div>
<section class="more"><h2>Выберите свой сезон</h2><div class="grid">${list.map(p => relCard(p.slug)).join('')}</div></section>
</article>
${goEnd(['color', 'makeup', 'capsule'])}`;
  const ld = [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Цветотипы внешности', description: desc, inLanguage: 'ru', url, publisher: ORG,
    hasPart: list.map(p => ({ '@type': 'Article', headline: strip(p.h1), url: BASE + p.slug + '/' })) }];
  write('cvetotip/index.html', shell({ title: 'Цветотипы внешности: весна, лето, осень, зима | LOOKA', desc, url, body, ld, crumbs: '<a href="/">LOOKA</a> › Цветотипы', colors: ['#FFB84C', '#FF6FA8'] }));
  urls.push([url, 'monthly', '0.8']);
}

/* ---------- sitemap: заменяем адреса гидов, остальные не трогаем ---------- */
{
  let sm = read('sitemap.xml');
  const tops = [...new Set(PAGES.map(p => p.slug.split('/')[0]))].concat('cvetotip').map(s => s.replace(/[-]/g, '\\-'));
  sm = sm.replace(new RegExp('\\s*<url>\\s*<loc>https://lookastyle\\.ru/(' + tops.join('|') + ')/[^<]*</loc>[\\s\\S]*?</url>', 'g'), '');
  const add = urls.map(([u, f, p]) => `  <url>\n    <loc>${u}</loc>\n    <lastmod>${TODAY}</lastmod>\n    <changefreq>${f}</changefreq>\n    <priority>${p}</priority>\n  </url>\n`).join('');
  sm = sm.replace(/\s*<\/urlset>/, '\n' + add + '</urlset>');
  write('sitemap.xml', sm);
}
console.log('страниц:', urls.length);
