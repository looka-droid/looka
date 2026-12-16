// Отдельные страницы для поисковиков: лайфхаки по категориям и российские бренды.
// Данные берутся прямо из js/app-01.js — добавили совет или бренд, запустили скрипт, страницы обновились.
//   node tools/build-seo.mjs
// Оформление (стили, шапка, подвал) — как у статей в articles/, чтобы всё выглядело одним сайтом.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'https://lookastyle.ru/';
const TODAY = new Date().toISOString().slice(0, 10);
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const write = (f, s) => { fs.mkdirSync(path.dirname(path.join(ROOT, f)), { recursive: true }); fs.writeFileSync(path.join(ROOT, f), s); };
const E = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* ---------- данные из приложения ---------- */
const APP = read('js/app-01.js'), EXTRA_JS = read('js/content-extra.js');
function grabArray(name, src = APP, decl = 'const ' + name + ' = ['){
  const a = src.indexOf(decl);
  if(a < 0) throw new Error('нет массива ' + name);
  let i = src.indexOf('[', a), depth = 0, q = null;
  for(; i < src.length; i++){
    const c = src[i];
    if(q){ if(c === '\\') i++; else if(c === q) q = null; continue; }
    if(c === "'" || c === '"' || c === '`'){ q = c; continue; }
    if(c === '[') depth++;
    else if(c === ']' && --depth === 0) break;
  }
  return new Function('return ' + src.slice(src.indexOf('[', a), i + 1))();
}
/* [категория, приём, что делать, почему работает, кто так делает, уровень]; новые приёмы лежат в js/content-extra.js */
const TIPS = grabArray('TIPS').concat(grabArray('TIPS_EXTRA', EXTRA_JS, 'window.TIPS_EXTRA = ['));
const CAT = grabArray('CAT');       // [ключ, название, значок]
const BRANDS = grabArray('BRANDS'); // [название, домен, что продают, категория, сегмент, на что смотреть]

/* куда «применить на себе» — те же разделы, что и в статьях (#go=… открывает раздел на сайте) */
const GO = {
  cart:['▦','Разбор корзины','Скриншот корзины — и LOOKA скажет, что брать, что подождать, а что удалить.',['#37E08A','#19C6F7'],0,0],
  check:['✓','Брать или ширпотреб?','Вставьте ссылку на вещь — LOOKA проверит состав, отзывы и качество до заказа.',['#FFB84C','#37E08A'],0,0],
  tryon:['◉','Примерить вещь на себе','Ссылка на вещь с WB, Lamoda или скриншот — и вы видите её на своём фото до заказа.',['#FF6FA8','#C79DF2'],0,0],
  shoot:['✦','ИИ-фотосессия из селфи','Шесть портретов из одного фото: для аватарки, резюме, свидания.',['#C79DF2','#19C6F7'],0,0],
  quiz:['◐','Подобрать образ под себя','Под вашу фигуру, цветотип, повод и бюджет — за 3 минуты.',['#19C6F7','#37E08A'],1,0],
  color:['◑','Узнать свой цветотип','Палитра, которая освежает лицо, и цвета, которых лучше избегать.',['#FFB84C','#FF6FA8'],1,0],
  makeup:['◎','Макияж по вашей схеме','Схема под форму глаз и лица — шаг за шагом.',['#FF6FA8','#FFB84C'],1,0],
  hair:['✂','Стрижка и укладка под лицо','Что подойдёт вашей форме лица и типу волос.',['#19C6F7','#C79DF2'],1,0],
  skin:['◌','Уход за кожей по типу','Утро и вечер: что нужно именно вам, а что — маркетинг.',['#37E08A','#19C6F7'],1,0],
  care:['✿','Спасти любимую вещь','Пятно, катышки, растянулось — что делать прямо сейчас.',['#C79DF2','#37E08A'],1,0],
  bra:['◠','Мой размер бра','Размер по двум замерам — и где обычно ошибаются.',['#FF8AC9','#FFD28A'],1,0],
  capsule:['▦','Капсула на сезон','Вещи, которые сочетаются между собой, — под ваш стиль.',['#37E08A','#FFD28A'],1,0],
  c_shop:['◇','Курс «Шопинг без ошибок»','10 дней по 10–20 минут: уроки, задания, уровни и значки.',['#C79DF2','#FF6FA8'],1,1],
  c_photo:['◎','Курс «Фото себя на телефон»','10 дней по 10–20 минут: уроки, задания, уровни и значки.',['#C79DF2','#FF6FA8'],1,1],
  c_care:['✿','Курс «Уход за одеждой»','10 дней по 10–20 минут: уроки, задания, уровни и значки.',['#C79DF2','#FF6FA8'],1,1],
  c_mk:['◉','Курс «Макияж для себя»','10 дней по 10–20 минут: уроки, задания, уровни и значки.',['#C79DF2','#FF6FA8'],1,1],
  c_hair:['✂','Курс «Укладка для себя»','10 дней по 10–20 минут: уроки, задания, уровни и значки.',['#C79DF2','#FF6FA8'],1,1]
};
const goCard = (k, big) => { const g = GO[k]; if(!g) return '';
  return `<a class="lk-go${big ? ' big' : ''}" style="--ga:${g[3][0]};--gb:${g[3][1]}" href="/#go=${k}"><span class="lk-go-ic">${g[0]}</span><span class="lk-go-b"><span class="lk-go-k">${big ? 'применить на себе' : (g[5] ? 'курс' : 'раздел')}${g[4] ? ' · бесплатно' : ''}</span><b>${E(g[1])}</b><span class="lk-go-d">${E(g[2])}</span></span><span class="lk-go-x">→</span></a>`; };
const goEnd = keys => `<section class="lk-go-end"><b>Применить на себе</b><div class="lk-go-grid">${keys.map(k => goCard(k)).join('')}</div><a class="lk-go-all" href="/">Все разделы LOOKA →</a></section>`;

/* категории лайфхаков: адрес, заголовок для поиска, вступление, куда вести */
const PCOL = {mk:['#FF6FA8','#FFB84C'], hair:['#C79DF2','#19C6F7'], cloth:['#19C6F7','#37E08A'], care:['#7CF0B2','#19C6F7'], shop:['#FFB84C','#C79DF2'], shot:['#19C6F7','#FF6FA8'], hw:['#FFD28A','#FF6FA8'], tool:['#19C6F7','#C79DF2'], world:['#8FD6FF','#FFD28A'], lin:['#FF8AC9','#FFD28A']};
const CATS = {
  mk:    { slug:'makiyazh', h:'Лайфхаки визажистов', t:'Лайфхаки визажистов: приёмы макияжа, которые работают', lead:'Как визажисты делают тон незаметным, стрелки ровными, а помаду стойкой — короткими приёмами, которые повторить дома за минуту.', go:['makeup','color','c_mk'] },
  hw:    { slug:'krasnaya-dorozhka', h:'Приёмы красной дорожки', t:'Макияж для красной дорожки и фото: приёмы визажистов звёзд', lead:'Что делают визажисты перед съёмкой и выходом под вспышки: чтобы лицо не бликовало, тон держался весь вечер, а фото выглядели дорого.', go:['makeup','shoot','c_mk'] },
  hair:  { slug:'volosy', h:'Лайфхаки стилистов по волосам', t:'Лайфхаки для волос от стилистов: укладка, мытьё, объём', lead:'Как мыть, сушить и укладывать волосы, чтобы укладка держалась, а длина не секлась, — приёмы парикмахеров-стилистов.', go:['hair','c_hair','shoot'] },
  cloth: { slug:'odezhda', h:'Одежда и посадка', t:'Как одежда должна сидеть: лайфхаки стилистов и портных', lead:'Посадка решает больше, чем бренд и цена. Короткие правила, по которым стилисты и портные видят, что вещь «ваша».', go:['quiz','check','tryon'] },
  lin:   { slug:'belyo', h:'Бельё: размер и посадка', t:'Как подобрать бюстгальтер по размеру: лайфхаки бра-фиттеров', lead:'Восемь из десяти женщин носят не свой размер бра. Как проверить посадку, на что смотреть в примерочной и как продлить жизнь белью.', go:['bra','check','tryon'] },
  care:  { slug:'uhod', h:'Уход за кожей', t:'Уход за кожей: лайфхаки дерматологов и косметологов', lead:'Что реально работает в уходе, в каком порядке наносить средства и чего не смешивать — по правилам дерматологов, без маркетинга.', go:['skin','makeup','shoot'] },
  shop:  { slug:'pokupki', h:'Покупки без ошибок', t:'Как покупать одежду без ошибок: лайфхаки стилистов', lead:'Как в магазине и на маркетплейсе отличить качественную вещь от ширпотреба: состав, швы, посадка и честный возврат.', go:['check','cart','c_shop'] },
  tool:  { slug:'instrumenty', h:'Инструменты', t:'Кисти, утюжки, плойки: как пользоваться как профессионал', lead:'Инструменты, которыми пользуются визажисты и стилисты, и как работать ими дома, чтобы результат был как в салоне.', go:['makeup','hair','c_mk'] },
  world: { slug:'mirovye-shkoly', h:'Мировые школы стиля', t:'Мировые школы кроя и стиля: чему учат в Японии, Франции и Италии', lead:'Приёмы, на которых держатся лучшие школы кроя и стиля мира, — и как их применить к своему гардеробу.', go:['quiz','capsule','c_shop'] },
  shot:  { slug:'foto', h:'Съёмка на телефон', t:'Как красиво фотографироваться на телефон: лайфхаки фотографов', lead:'Свет, ракурс и расстояние, при которых телефон снимает лицо выгодно, — приёмы портретных фотографов.', go:['shoot','color','c_photo'] }
};
const catName = k => (CAT.find(c => c[0] === k) || [])[1] || k;
const catIcon = k => (CAT.find(c => c[0] === k) || [])[2] || '✦';

/* ---------- оформление: берём из готовой статьи ---------- */
const TPL = read('articles/nude/index.html');
const styleMain = TPL.slice(TPL.indexOf('<style>'), TPL.indexOf('</style>') + 8);
const styleGo = TPL.slice(TPL.indexOf('<style id="lkgo">'), TPL.indexOf('</style>', TPL.indexOf('<style id="lkgo">')) + 8);
const FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;600;800&family=Unbounded:wght@800&family=JetBrains+Mono:wght@600&display=swap" rel="stylesheet">';
const EXTRA = `<style id="seo">
.tip{margin:34px 0 0;padding-top:28px;border-top:1px solid var(--line)}
.tip:first-of-type{border-top:0;padding-top:0}
.tip h2{margin-top:0}
.tip .who{margin:10px 0 0;font-size:14px;color:var(--mut)}
.tip .lv{display:inline-block;margin-left:6px;padding:2px 9px;border-radius:99px;font-size:12px;border:1px solid var(--line)}
.toc{display:flex;flex-wrap:wrap;gap:8px;margin:22px 0 8px}
.toc a{padding:8px 14px;border-radius:99px;border:1px solid var(--line);text-decoration:none;font-size:14px;color:var(--ink)}
.toc a:hover{border-color:rgba(255,255,255,.35)}
.all-tips{columns:2 280px;column-gap:28px;padding-left:18px}
.all-tips li{margin:0 0 8px;break-inside:avoid}
.brand{margin:26px 0 0;padding:20px 20px 18px;border:1px solid var(--line);border-radius:18px;background:rgba(255,255,255,.03)}
.brand h3{margin:0;font-size:20px}
.brand .seg{display:inline-block;margin-left:8px;padding:2px 10px;border-radius:99px;font:600 12px/1.6 'Golos Text',sans-serif;border:1px solid var(--line);color:var(--mut);vertical-align:middle}
.brand p{margin:8px 0 0}
.brand .site{display:inline-block;margin-top:10px;font-size:14px}
</style>`;
function shell({ title, desc, url, body, ld, crumbs, colors }){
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
<script type="application/ld+json">${JSON.stringify(ld)}</script>
${styleGo}
${EXTRA}
</head>
<body>
<header class="top"><a class="logo" href="/">LOO<span>KA</span></a><a class="cta-s" href="/">Подбор бесплатно</a></header>
<main class="wrap" style="--a:${colors[0]};--b:${colors[1]}">
<nav class="crumbs">${crumbs}</nav>
${body}
</main>
<footer class="foot">© LOOKA · ИИ-стилист, визажист и косметолог в одном<br><a href="/">Главная</a><a href="/sovety/">Лайфхаки</a><a href="/brendy/">Российские бренды</a><a href="/articles/">Статьи</a><a href="/cvetotip/">Цветотипы</a><a href="/figura/">Тип фигуры</a><a href="/oferta/">Условия</a><a href="/kontakty/">Контакты</a></footer>
</body>
</html>
`;
}
const ORG = { '@type': 'Organization', name: 'LOOKA', url: BASE };
const plural = (n, a, b, c) => { const x = n % 10, y = n % 100; return x === 1 && y !== 11 ? a : (x >= 2 && x <= 4 && (y < 10 || y >= 20) ? b : c); };

/* ---------- лайфхаки: страница на категорию ---------- */
const urls = [];
const byCat = {};
TIPS.forEach((t, i) => { (byCat[t[0]] = byCat[t[0]] || []).push({ t, i }); });
const catKeys = Object.keys(CATS).filter(k => byCat[k] && byCat[k].length);
const tipId = i => 't' + (i + 1);

for(const k of catKeys){
  const C = CATS[k], list = byCat[k], url = BASE + 'sovety/' + C.slug + '/';
  const n = list.length;
  const title = `${C.t} — ${n} ${plural(n, 'приём', 'приёма', 'приёмов')} | LOOKA`;
  const tips = list.map(({ t, i }, j) => `<section class="tip" id="${tipId(i)}"><h2>${E(t[1])}</h2>
<div class="ar-rule"><span>что делать</span>${E(t[2])}</div>
<p>${E(t[3])}</p>
<p class="who">${E(t[4])}${t[5] ? `<span class="lv">${E(t[5])}</span>` : ''}</p></section>${j === 2 ? `<div class="lk-go-mid">${goCard(C.go[0], true)}</div>` : ''}`).join('\n');
  const others = catKeys.filter(x => x !== k).map(x => `<a href="/sovety/${CATS[x].slug}/">${catIcon(x)} ${E(CATS[x].h)}</a>`).join('');
  const body = `<article>
<div class="hero"><span class="ic">${catIcon(k)}</span><div class="meta">${n} ${plural(n, 'приём', 'приёма', 'приёмов')} · ${E(catName(k))}</div><h1>${E(C.t)}</h1><p class="lead">${E(C.lead)}</p></div>
<div class="body ar-read">
${tips}
</div>
<p class="note">Приёмы собраны по профессиональной практике визажистов, стилистов, портных и дерматологов. Пометка «измеримое» — то, что можно проверить линейкой или временем, остальное — ремесленный опыт. Автор подборки — Анна, основатель LOOKA.</p>
</article>
${goEnd(C.go)}
<section class="more"><h2>Другие лайфхаки</h2><div class="toc">${others}</div></section>`;
  const ld = { '@context': 'https://schema.org', '@type': 'Article', headline: C.t, description: C.lead, inLanguage: 'ru',
    datePublished: TODAY, dateModified: TODAY, mainEntityOfPage: url, image: BASE + 'og-looka.jpg', author: ORG, publisher: ORG };
  write(`sovety/${C.slug}/index.html`, shell({ title, desc: C.lead, url, body, ld, colors: PCOL[k] || ['#C79DF2', '#19C6F7'],
    crumbs: `<a href="/">LOOKA</a> › <a href="/sovety/">Лайфхаки</a> › ${E(C.h)}` }));
  urls.push([url, 'monthly', '0.7']);
}

/* ---------- лайфхаки: общая страница ---------- */
{
  const url = BASE + 'sovety/', total = catKeys.reduce((s, k) => s + byCat[k].length, 0);
  const title = `Лайфхаки от визажистов, стилистов и дерматологов — ${total} приёмов | LOOKA`;
  const desc = `${total} коротких приёмов от профессионалов: макияж, волосы, посадка одежды, бельё, уход за кожей, покупки и съёмка на телефон. Что делать и почему это работает.`;
  const cards = catKeys.map(k => `<a class="card" style="--a:${(PCOL[k] || [])[0] || '#C79DF2'};--b:${(PCOL[k] || [])[1] || '#19C6F7'}" href="/sovety/${CATS[k].slug}/"><i>${catIcon(k)}</i><b>${E(CATS[k].h)}</b><span>${byCat[k].length} ${plural(byCat[k].length, 'приём', 'приёма', 'приёмов')}</span></a>`).join('');
  const lists = catKeys.map(k => `<h2>${E(CATS[k].h)}</h2><ul class="all-tips">${byCat[k].map(({ t, i }) => `<li><a href="/sovety/${CATS[k].slug}/#${tipId(i)}">${E(t[1])}</a></li>`).join('')}</ul>`).join('\n');
  const body = `<article>
<div class="hero"><span class="ic">✎</span><div class="meta">${total} приёмов · ${catKeys.length} тем</div><h1>Лайфхаки от профессионалов</h1><p class="lead">${E(desc)}</p></div>
<section class="more" style="margin-top:20px"><div class="grid">${cards}</div></section>
<div class="body ar-read">
${lists}
</div>
</article>
${goEnd(['quiz', 'check', 'color'])}`;
  const ld = { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Лайфхаки от профессионалов', description: desc, inLanguage: 'ru', url, publisher: ORG,
    hasPart: catKeys.map(k => ({ '@type': 'Article', headline: CATS[k].t, url: BASE + 'sovety/' + CATS[k].slug + '/' })) };
  write('sovety/index.html', shell({ title, desc, url, body, ld, colors: ['#C79DF2', '#19C6F7'], crumbs: '<a href="/">LOOKA</a> › Лайфхаки' }));
  urls.unshift([url, 'weekly', '0.8']);
}

/* ---------- российские бренды ---------- */
{
  const url = BASE + 'brendy/';
  const ORDER = [['одежда', 'Одежда'], ['обувь', 'Обувь'], ['сумки', 'Сумки'], ['украшения', 'Украшения'], ['бельё', 'Бельё'], ['бьюти', 'Косметика и уход']];
  const n = BRANDS.length;
  const title = `Российские бренды одежды, обуви и косметики: ${n} проверенных | LOOKA`;
  const desc = `${n} российских брендов с официальным сайтом: одежда, обувь, сумки, украшения, бельё и косметика. Что у кого брать, ценовой сегмент и на что смотреть перед покупкой.`;
  const seg = s => ({ 'бюджет': 'доступно', 'средний': 'средний сегмент', 'премиум': 'премиум' })[s] || s;
  const groups = ORDER.map(([key, name]) => { const list = BRANDS.filter(b => b[3] === key); if(!list.length) return '';
    return `<h2>${name}</h2>` + list.map(b => `<section class="brand"><h3>${E(b[0])}<span class="seg">${E(seg(b[4]))}</span></h3><p>${E(b[2].charAt(0).toUpperCase() + b[2].slice(1))}.</p><div class="ar-rule"><span>на что смотреть</span>${E(b[5])}</div><a class="site" href="https://${E(b[1])}/" target="_blank" rel="nofollow noopener">${E(b[1])} ↗</a></section>`).join(''); }).join('\n');
  const toc = ORDER.filter(([k]) => BRANDS.some(b => b[3] === k)).map(([k, name]) => `<a href="#${k}">${name}</a>`).join('');
  const body = `<article>
<div class="hero"><span class="ic">⌗</span><div class="meta">${n} ${plural(n, 'бренд', 'бренда', 'брендов')} · адреса проверены</div><h1>Российские бренды: где покупать, чтобы не разочароваться</h1><p class="lead">${E(desc)}</p></div>
<div class="body ar-read">
<div class="ar-note"><b>Почему «российский» — ещё не гарантия.</b> Многие бренды шьют и в России, и в Китае — страна сама по себе мало что говорит. Решают состав, посадка и честный возврат. У брендов ниже есть свой сайт, понятная размерная сетка и сервис — но любую вещь всё равно стоит проверить перед заказом.</div>
<div class="lk-go-mid">${goCard('check', true)}</div>
${groups.replace(/<h2>([^<]+)<\/h2>/g, (m, t) => { const k = (ORDER.find(o => o[1] === t) || [])[0]; return `<h2 id="${k}">${t}</h2>`; })}
</div>
<p class="note">Список кураторский: в него попадают бренды с официальным сайтом, понятной размерной сеткой и возвратом. Это не реклама — LOOKA не получает от брендов денег за место в списке.</p>
</article>
${goEnd(['check', 'tryon', 'cart'])}`;
  const ld = { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Российские бренды одежды, обуви и косметики', description: desc, url,
    itemListElement: BRANDS.map((b, i) => ({ '@type': 'ListItem', position: i + 1, name: b[0], url: 'https://' + b[1] + '/' })) };
  write('brendy/index.html', shell({ title, desc, url, body: body.replace('<div class="body ar-read">', `<div class="toc">${toc}</div><div class="body ar-read">`), ld,
    colors: ['#FFB84C', '#C79DF2'], crumbs: '<a href="/">LOOKA</a> › Российские бренды' }));
  urls.push([url, 'monthly', '0.8']);
}

/* ---------- sitemap: добавляем новые адреса, старые не трогаем ---------- */
{
  let sm = read('sitemap.xml');
  sm = sm.replace(/\s*<url>\s*<loc>https:\/\/lookastyle\.ru\/(sovety|brendy)\/[^<]*<\/loc>[\s\S]*?<\/url>/g, '');
  const add = urls.map(([u, f, p]) => `  <url>\n    <loc>${u}</loc>\n    <lastmod>${TODAY}</lastmod>\n    <changefreq>${f}</changefreq>\n    <priority>${p}</priority>\n  </url>\n`).join('');
  sm = sm.replace('</urlset>', add + '</urlset>');
  write('sitemap.xml', sm);
}
console.log('страниц:', urls.length, '| лайфхаков:', TIPS.length, '| брендов:', BRANDS.length);
