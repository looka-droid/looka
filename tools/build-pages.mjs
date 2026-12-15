// Страницы, которые поисковик может прочитать без одностраничного приложения:
//   /o-proekte/  /kontakty/  /oferta/  /avtor/
// Тексты берутся из уже опубликованных разделов index.html (оферта, контакты)
// и из рассказа основателя на странице «О LOOKA». Цены не придумываются заново.
//   node tools/build-pages.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'https://lookastyle.ru/';
const TODAY = new Date().toISOString().slice(0, 10);
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const write = (f, s) => { fs.mkdirSync(path.dirname(path.join(ROOT, f)), { recursive: true }); fs.writeFileSync(path.join(ROOT, f), s); };
const E = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const INDEX = read('index.html');
const TPL = read('articles/nude/index.html');
const styleMain = TPL.slice(TPL.indexOf('<style>'), TPL.indexOf('</style>') + 8);
const FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;600;800&family=Unbounded:wght@800&family=JetBrains+Mono:wght@600&display=swap" rel="stylesheet">';
const EXTRA = `<style id="pg">
.body h3{font-size:22px;line-height:1.3;margin:32px 0 10px}
.body h4{font-size:18px;line-height:1.35;margin:26px 0 8px}
.body ul,.body ol{margin:0 0 16px;padding-left:1.2em}
.body li{margin:0 0 6px}
.doc-tl{margin:0 0 18px;padding:16px 18px;border-radius:16px;border:1px solid var(--line);background:rgba(255,255,255,.03)}
.doc-tl b{display:block;margin-bottom:6px}
.req{margin:0 0 10px}
.req span{display:block;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--mut)}
.byline{margin-top:14px;font-size:14px;color:var(--mut)}
.byline a{color:#E2C9FF}
</style>`;

function shell({ title, desc, url, body, ld, crumbs, colors, type }){
  const blocks = (Array.isArray(ld) ? ld : [ld]).map(x => `<script type="application/ld+json">${JSON.stringify(x)}</script>`).join('\n');
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${E(title)}</title>
<meta name="description" content="${E(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="${type || 'website'}">
<meta property="og:site_name" content="LOOKA">
<meta property="og:locale" content="ru_RU">
<meta property="og:title" content="${E(title)}">
<meta property="og:description" content="${E(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${BASE}og-looka.jpg">
<meta property="og:image:alt" content="LOOKA — ИИ-стилист">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0A0B12">
<link rel="icon" href="/icon-192.png">
${FONTS}
${styleMain}
${blocks}
${EXTRA}
</head>
<body>
<header class="top"><a class="logo" href="/">LOO<span>KA</span></a><a class="cta-s" href="/">Подбор бесплатно</a></header>
<main class="wrap" style="--a:${colors[0]};--b:${colors[1]}">
<nav class="crumbs" aria-label="Навигация">${crumbs}</nav>
${body}
</main>
<footer class="foot">© LOOKA · ИИ-стилист, визажист и косметолог в одном<br><a href="/">Главная</a><a href="/o-proekte/">О проекте</a><a href="/articles/">Статьи</a><a href="/cvetotip/">Цветотипы</a><a href="/figura/">Тип фигуры</a><a href="/avtor/">Анна Бредихина</a><a href="/oferta/">Условия</a><a href="/kontakty/">Контакты</a></footer>
</body>
</html>
`;
}
const ORG = { '@type': 'Organization', name: 'LOOKA', url: BASE, logo: BASE + 'icon-512.png' };
const PERSON = { '@type': 'Person', name: 'Анна Бредихина', jobTitle: 'основатель LOOKA', url: BASE + 'avtor/' };
function crumbsLd(items){
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map((it, i) => ({
    '@type': 'ListItem', position: i + 1, name: it[0], item: it[1] })) };
}

function articleInner(id){
  const mark = `id="${id}"`;
  const a = INDEX.indexOf(mark);
  if(a < 0) throw new Error('нет ' + id);
  const open = INDEX.lastIndexOf('<article', a);
  const close = INDEX.indexOf('</article>', a);
  let html = INDEX.slice(open, close + 10);
  html = html.replace(/\sonclick="[^"]*"/g, '');
  html = html.replace(/<a href="#docsPage"[^>]*>Изменить выбор<\/a>/, '<a href="/#docsPage">Изменить выбор на сайте</a>');
  html = html.replace(/class="doc(?:\s+on)?"/, 'class="doc"');
  return html;
}

const faqBlock = (() => {
  const a = INDEX.indexOf('id="contactsPage"');
  const b = INDEX.indexOf('<section', a + 10);
  const sec = INDEX.slice(a, b);
  const out = [];
  const re = /<details class="faq q">([\s\S]*?)<\/details>/g;
  let m;
  while((m = re.exec(sec))){
    const q = (m[1].match(/class="q-t">([^<]+)/) || [])[1];
    const body = (m[1].match(/<summary>[\s\S]*?<\/summary>\s*<div>([\s\S]*?)<\/div>\s*$/) || [])[1];
    if(q && body) out.push(`<h2>${q}</h2>\n${body.trim()}`);
  }
  if(out.length < 4) throw new Error('мало вопросов на странице контактов: ' + out.length);
  return out.join('\n');
})();

const offerDocs = ['doc-offer', 'doc-terms', 'doc-privacy', 'doc-refund', 'doc-consent', 'doc-req'].map(articleInner).join('\n');

const pages = [];

{
  const url = BASE + 'o-proekte/';
  const title = 'О проекте LOOKA — ИИ-стилист Анны Бредихиной';
  const desc = 'LOOKA делает Анна Бредихина: персональный подбор образов, цветотип и примерка. Без подписки, с возвратом 14 дней и ответом лично.';
  const body = `<article>
<div class="hero"><span class="ic">◐</span><div class="meta">о проекте</div><h1>LOOKA — проект Анны Бредихиной, а не корпорация</h1><p class="lead">На письма отвечает она. Если что-то ломается — чинит она. Если сервис не подошёл — деньги возвращает она. Без колл-центра и фразы «ваш звонок очень важен».</p></div>
<div class="body ar-read">
<p>Анна сделала LOOKA, потому что устала от «модных подборок», которые подходят всем сразу — и поэтому не подходят никому. И от шкафа, в котором много вещей, но утром всё равно хочется увидеть себя заново. Сервис устроен наоборот: сначала человек — фигура, цвета, размер, бюджет, — и только потом одежда.</p>
<p>LOOKA не делает из женщины другого человека. Она показывает, как заметить и усилить то, что уже есть, и объясняет почему, чтобы в следующий раз решение было своим.</p>
<div class="ar-rule"><span>принцип</span>Никаких «это вас полнит» и «скройте недостаток». Речь о вещи и пропорциях, а не о человеке. Стиль — не конкурс и не список чужих правил.</div>
<h2>Что есть в сервисе</h2>
<div class="ar-li"><i>•</i><span><a href="/ii-stilist/">ИИ-стилист</a> собирает образы под фигуру, цветотип, повод и бюджет.</span></div>
<div class="ar-li"><i>•</i><span><a href="/cvetotip/">Цветотипы</a> и <a href="/figura/">типы фигуры</a> — как язык, на котором удобно говорить о своих цветах и силуэте.</span></div>
<div class="ar-li"><i>•</i><span><a href="/primerka-onlajn/">Примерка онлайн</a> и <a href="/proverka-veshchi/">проверка вещи</a> — посмотреть и оценить покупку до заказа.</span></div>
<div class="ar-li"><i>•</i><span><a href="/articles/">Статьи</a> и <a href="/sovety/">лайфхаки</a> — как решают стилисты, визажисты и парикмахеры.</span></div>
<h2>Как устроены деньги и данные</h2>
<p>Подписки нет: пакет подборов покупается один раз, ничего не списывается само. Возврат — 14 дней, одним письмом, без объяснения причин. Анкета хранится у вас. Официально это самозанятость: оферта, чек и реквизиты опубликованы на странице <a href="/oferta/">условий</a>.</p>
<p>Подробнее о том, кто пишет тексты и отвечает в поддержке, — на странице <a href="/avtor/">Анны Бредихиной</a>. Написать можно на странице <a href="/kontakty/">контактов</a>.</p>
<p class="note">Тот же рассказ открывается внутри сервиса по адресу <a href="/#about">/#about</a> и <a href="/#aboutPage">/#aboutPage</a> — эти якоря по-прежнему ведут в приложение.</p>
</div>
</article>`;
  const ld = [
    { '@context': 'https://schema.org', '@type': 'AboutPage', name: title, description: desc, url, inLanguage: 'ru', mainEntity: { ...ORG, founder: PERSON } },
    crumbsLd([['LOOKA', BASE], ['О проекте', url]])
  ];
  write('o-proekte/index.html', shell({ title, desc, url, body, ld, colors: ['#C79DF2', '#19C6F7'], crumbs: '<a href="/">LOOKA</a> › О проекте' }));
  pages.push([url, 'monthly', '0.6']);
}

{
  const url = BASE + 'kontakty/';
  const title = 'Контакты LOOKA — написать Анне Бредихиной';
  const desc = 'Почта looka.style@mail.ru и Telegram @looka_style_bot. Отвечает основатель Анна Бредихина, обычно в течение пары часов.';
  const body = `<article>
<div class="hero"><span class="ic">✉</span><div class="meta">контакты</div><h1>Мы на связи — по-человечески</h1><p class="lead">Никаких тикетов. Telegram-бот только передаёт сообщение: отвечает человек, который делает LOOKA и знает его до последней кнопки. Обычно — в течение пары часов, максимум в течение дня.</p></div>
<div class="body ar-read">
<div class="ar-rule"><span>куда писать</span><a href="mailto:looka.style@mail.ru">looka.style@mail.ru</a> · <a href="https://t.me/looka_style_bot" target="_blank" rel="noopener">Telegram @looka_style_bot</a></div>
<p>Днём по московскому времени ответ обычно приходит за пару часов. Вечером и в выходные сообщения тоже читаются: если Анна не спит, ответит сразу. Единственное, чего она не обещает, — ответ ровно в минуту. Если вопрос срочный, так и напишите первой строкой: «срочно».</p>
<p>Форма с готовыми темами — «доступ не пришёл», «возврат», «не работает» — открывается в сервисе: <a href="/#contacts">/#contacts</a> и <a href="/#contactsPage">/#contactsPage</a>.</p>
<h2>Частые вопросы</h2>
${faqBlock}
<p class="note">Условия оплаты и возврата — на странице <a href="/oferta/">оферты</a>. О том, кто отвечает, — <a href="/avtor/">Анна Бредихина</a>.</p>
</div>
</article>`;
  const ld = [
    { '@context': 'https://schema.org', '@type': 'ContactPage', name: title, description: desc, url, inLanguage: 'ru',
      mainEntity: { ...ORG, email: 'looka.style@mail.ru', founder: PERSON } },
    crumbsLd([['LOOKA', BASE], ['Контакты', url]])
  ];
  write('kontakty/index.html', shell({ title, desc, url, body, ld, colors: ['#19C6F7', '#37E08A'], crumbs: '<a href="/">LOOKA</a> › Контакты' }));
  pages.push([url, 'monthly', '0.5']);
}

{
  const url = BASE + 'oferta/';
  const title = 'Публичная оферта и условия LOOKA';
  const desc = 'Оферта, пользовательское соглашение, возврат за 14 дней и цены пакетов LOOKA: 149 ₽, 290 ₽, 690 ₽, 1 790 ₽ и безлимит 990 ₽. Подписки нет.';
  const body = `<article>
<div class="hero"><span class="ic">▤</span><div class="meta">документы · редакция на сайте</div><h1>Публичная оферта и условия</h1><p class="lead">Что вы покупаете, что мы гарантируем и как вернуть деньги. Ниже — те же документы, что открываются в сервисе. Коротко: подписки нет, возврат 14 дней без объяснения причин, карта не сохраняется.</p></div>
<div class="body ar-read">
<div class="ar-note"><b>Цены, как они опубликованы в оферте.</b> 149 ₽ за 5 подборов, 290 ₽ за 10, 690 ₽ за 30, 1 790 ₽ за 100. Разовый пропуск «Безлимит на 30 дней» — 990 ₽. Пять подборов до оплаты — чтобы оценить сервис. Выбрать пакет и оплатить можно в приложении: <a href="/#terms">/#terms</a>, <a href="/#termsPage">/#termsPage</a>.</div>
<p>Исполнитель — Бредихина Анна Викторовна, плательщик налога на профессиональный доход, ИНН 773178276864. Почта <a href="mailto:looka.style@mail.ru">looka.style@mail.ru</a>.</p>
<div id="dokumenty">${offerDocs}</div>
<p class="note">Якоря <a href="/#docs">/#docs</a> и <a href="/#docsPage">/#docsPage</a> по-прежнему открывают документы внутри сервиса. Вопросы по оплате — в <a href="/kontakty/">контактах</a>.</p>
</div>
</article>`;
  const ld = [
    { '@context': 'https://schema.org', '@type': 'WebPage', name: title, description: desc, url, inLanguage: 'ru', publisher: ORG },
    crumbsLd([['LOOKA', BASE], ['Оферта и условия', url]])
  ];
  write('oferta/index.html', shell({ title, desc, url, body, ld, colors: ['#FFB84C', '#C79DF2'], crumbs: '<a href="/">LOOKA</a> › Оферта и условия' }));
  pages.push([url, 'yearly', '0.4']);
}

{
  const url = BASE + 'avtor/';
  const title = 'Анна Бредихина — основатель LOOKA';
  const desc = 'Анна Бредихина, основатель LOOKA: пишет материалы сервиса и отвечает на письма лично. ИИ-стилист для женщин, без подписки.';
  const body = `<article>
<div class="hero"><span class="ic">А</span><div class="meta">автор</div><h1>Анна Бредихина</h1><p class="lead">Основатель LOOKA. Пишет материалы сервиса и отвечает в поддержке сама — не от имени отдела и не через колл-центр.</p></div>
<div class="body ar-read">
<!-- портрет: когда на сайте появится img/anna.jpg, его можно поставить сюда с alt «Анна Бредихина, основатель LOOKA». Пока отдельной фотографии нет — не подставляем чужую. -->
<p>LOOKA — её проект. Идея простая: сначала женщина, её цвета, силуэт и повод, и только потом вещи. Сервис не сравнивает читательницу с моделью и не предлагает «исправить» внешность. Задача — заметить новые грани своего стиля и объяснить, почему та или иная вещь складывается в образ.</p>
<p>Анна работает как самозанятая: реквизиты и оферта опубликованы открыто. На письма и сообщения в Telegram отвечает лично, обычно в течение пары часов.</p>
<p><a href="/o-proekte/">О проекте</a> · <a href="/kontakty/">Написать</a> · <a href="/articles/">Статьи</a> · <a href="/oferta/">Оферта</a></p>
</div>
</article>`;
  const ld = [
    { '@context': 'https://schema.org', '@type': 'ProfilePage', name: title, description: desc, url, inLanguage: 'ru',
      mainEntity: { ...PERSON, worksFor: ORG, email: 'looka.style@mail.ru' } },
    crumbsLd([['LOOKA', BASE], ['Анна Бредихина', url]])
  ];
  write('avtor/index.html', shell({ title, desc, url, body, ld, colors: ['#FF6FA8', '#C79DF2'], crumbs: '<a href="/">LOOKA</a> › Анна Бредихина' }));
  pages.push([url, 'monthly', '0.5']);
}

{
  let sm = read('sitemap.xml');
  const locs = pages.map(([u]) => u);
  sm = sm.replace(new RegExp('\\s*<url>\\s*<loc>(' + locs.map(u => u.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')</loc>[\\s\\S]*?</url>', 'g'), '');
  const add = pages.map(([u, f, p]) => `  <url>\n    <loc>${u}</loc>\n    <lastmod>${TODAY}</lastmod>\n    <changefreq>${f}</changefreq>\n    <priority>${p}</priority>\n  </url>\n`).join('');
  sm = sm.replace(/\s*<\/urlset>/, '\n' + add + '</urlset>');
  write('sitemap.xml', sm);
}
console.log('страниц:', pages.length);
