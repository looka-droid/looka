/* ================= НАЙТИ СВОЙ СТИЛЬ: тест для тех, кто не знает, что ему подходит =================
   Без модных слов: человек выбирает картинки, которые нравятся, и отвечает на шесть бытовых вопросов.
   Считаем баллы прямо в браузере (без ИИ и без воркера), показываем главный стиль и «нотку» второго,
   формулы образов, базу, цвета, что не брать — и передаём стиль в «Подобрать образ» (S.style).
   Код — ES2018: без ?. и ?? (старые телефоны). */
(function(){
  'use strict';
  const KEY = 'looka_findstyle';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const IMG = n => 'img/aest/' + n + '.jpg';
  const goal = g => { try{ if(window.lkGoal) lkGoal(g); }catch(e){} };

  /* ---------- восемь стилей простыми словами ---------- */
  /* q — какой стиль из анкеты «Подобрать образ» ему ближе (там всего пять: Классика, Минимализм, Романтика, Спорт, Дерзкий) */
  const ST = {
    soft: { n:'Мягкая классика', g:'◇', q:'Классика', c:['#C9B49A','#F3ECE2'],
      t:'Спокойно, дорого и без усилий',
      d:'Вам идут вещи, которые выглядят качественно и не кричат: хорошая ткань, точная посадка, мягкие цвета. Такой гардероб служит годами и всегда уместен — на работе, в гостях и в театре.',
      f:['Светлые брюки прямого кроя + тонкий джемпер + лоферы', 'Рубашка в полоску + джинсы прямые + тренч', 'Трикотажное платье миди + пальто + небольшая сумка'],
      b:['Тренч', 'Пальто прямого кроя', 'Белая рубашка', 'Тонкий джемпер', 'Брюки со стрелками', 'Лоферы'],
      col:[['#F3ECE2','молочный'],['#C9B49A','кэмел'],['#7E6A58','кофе'],['#243042','тёмно-синий'],['#FFFFFF','белый']],
      no:['Крупные логотипы и стразы', 'Тонкую синтетику, которая блестит', 'Много ярких цветов сразу'],
      img:['old-money','quiet-luxury','parisian'], wb:['тренч женский бежевый','лоферы женские кожаные','брюки прямые женские со стрелками'] },
    relax: { n:'Расслабленный шик', g:'☼', q:'Минимализм', c:['#A9C4D6','#F2EEE6'],
      t:'Удобно, но собранно',
      d:'Вы любите, когда в одежде легко двигаться, но выглядеть небрежно не хотите. Ваш секрет — простые вещи чуть свободнее по фигуре, натуральные ткани и одна деталь, которая делает образ.',
      f:['Джинсы + белая футболка + пиджак оверсайз', 'Льняная рубашка + широкие брюки + сандалии', 'Свитер крупной вязки + юбка миди + кеды'],
      b:['Прямые джинсы', 'Белые футболки', 'Пиджак свободного кроя', 'Свитер', 'Льняная рубашка', 'Белые кеды'],
      col:[['#F2EEE6','экрю'],['#A9C4D6','голубой'],['#8A8F7A','олива'],['#D8C3A5','песочный'],['#3B4A5C','деним']],
      no:['Тесные вещи, которые надо одёргивать', 'Слишком строгие костюмы', 'Обувь, в которой нельзя пройти час'],
      img:['parisian','scandi','coastal'], wb:['пиджак женский оверсайз','джинсы прямые женские','рубашка льняная женская'] },
    romance: { n:'Нежная романтика', g:'❀', q:'Романтика', c:['#F2A6C6','#FBE8EF'],
      t:'Женственно и мягко',
      d:'Вам к лицу плавные линии, лёгкие ткани и милые детали: бантики, воланы, мелкий цветок, жемчуг. Образы получаются тёплыми и светлыми — вас хочется обнять.',
      f:['Платье в мелкий цветок + кардиган + балетки', 'Блуза с бантом + юбка-плиссе + туфли на низком каблуке', 'Трикотажный топ + юбка миди + ободок или заколки'],
      b:['Платье миди', 'Блуза с бантом или воланом', 'Юбка-плиссе', 'Кардиган', 'Балетки', 'Жемчужные серьги'],
      col:[['#FBE8EF','пудровый'],['#F2A6C6','розовый'],['#CDB8E8','лавандовый'],['#FFF8EC','сливочный'],['#B9D3EA','небесный']],
      no:['Жёсткие грубые ткани', 'Много чёрного возле лица', 'Резкие геометричные силуэты'],
      img:['romantic','balletcore','coquette'], wb:['платье миди в цветочек','блузка с бантом женская','юбка плиссе миди'] },
    minimal: { n:'Чистый минимализм', g:'▢', q:'Минимализм', c:['#E6E3DE','#9AA0AE'],
      t:'Меньше вещей — больше стиля',
      d:'Вас раздражают лишние детали, и это сила: однотонные вещи, чистые линии и три-четыре цвета дают гардероб, где всё сочетается со всем. Утро без вопросов «что надеть».',
      f:['Чёрная водолазка + серые брюки + ботинки челси', 'Белая рубашка + чёрные прямые брюки + тоут', 'Однотонное платье-футляр + пальто + минимум украшений'],
      b:['Водолазка', 'Прямые брюки', 'Однотонная рубашка', 'Пальто без декора', 'Кожаный тоут', 'Ботинки челси'],
      col:[['#111216','чёрный'],['#FFFFFF','белый'],['#8E9097','серый'],['#E6E3DE','кремовый'],['#2B2E36','графит']],
      no:['Принты и надписи', 'Рюши, бахрому, стразы', 'Больше трёх цветов в одном образе'],
      img:['minimal-black','scandi','clean-girl'], wb:['водолазка женская однотонная','брюки прямые женские черные','ботинки челси женские'] },
    sport: { n:'Городской спорт-шик', g:'◒', q:'Спорт', c:['#37E08A','#19C6F7'],
      t:'Свобода движения и энергия',
      d:'Вы целый день в движении — и одежда должна успевать за вами. Кроссовки, худи и удобные брюки можно носить стильно: главное — сочетать спортивное с одной «городской» вещью.',
      f:['Худи + юбка миди + кроссовки', 'Джоггеры + футболка + пальто прямого кроя', 'Бомбер + прямые джинсы + кепка и рюкзак'],
      b:['Белые кроссовки', 'Худи без надписей', 'Джоггеры или карго', 'Бомбер', 'Рюкзак', 'Кепка'],
      col:[['#FFFFFF','белый'],['#8E9097','серый меланж'],['#1D2433','тёмно-синий'],['#37E08A','мятный'],['#111216','чёрный']],
      no:['Высокие каблуки на каждый день', 'Вещи, которые надо гладить', 'Тесные юбки и узкие платья'],
      img:['sport-chic','streetwear','k-fashion'], wb:['худи женское оверсайз','брюки карго женские','кроссовки женские белые'] },
    bold: { n:'Яркая и смелая', g:'✦', q:'Дерзкий', c:['#FF6FA8','#FFB84C'],
      t:'Вас должно быть видно',
      d:'Вам скучно в «как у всех», и не нужно себя прятать. Яркий цвет, блеск, кожа, необычная деталь — главное, чтобы в образе была одна главная вещь, а остальное ей помогало.',
      f:['Яркий пиджак + чёрные брюки + массивные серьги', 'Кожаная куртка + мини-юбка + ботильоны', 'Платье с блеском + грубые ботинки + яркая помада'],
      b:['Кожаная куртка', 'Яркий пиджак', 'Мини-юбка', 'Ботильоны или грубые ботинки', 'Платье с блеском', 'Крупные украшения'],
      col:[['#FF2E7E','фуксия'],['#111216','чёрный'],['#FFB84C','оранжевый'],['#7B3FF2','фиолетовый'],['#D3132E','красный']],
      no:['Всё серое и бежевое с ног до головы', 'Слишком скромные вещи «на всякий случай»', 'Три ярких вещи в одном образе'],
      img:['y2k','glam-evening','80s'], wb:['пиджак женский яркий','куртка кожаная женская','ботильоны женские'] },
    boho: { n:'Богемная свобода', g:'☾', q:'Романтика', c:['#C98A5A','#E8D5B5'],
      t:'Тепло, природно, с характером',
      d:'Вам близко всё живое: натуральные ткани, земляные цвета, вышивка, бахрома, длинные юбки. Вы выглядите так, будто только что вернулись из путешествия — и это прекрасно.',
      f:['Длинная юбка + свободная блуза + сапоги', 'Платье с вышивкой + кожаный пояс + сандалии', 'Джинсы клёш + вязаный жилет + плетёная сумка'],
      b:['Юбка макси', 'Блуза с вышивкой', 'Джинсы клёш', 'Вязаный кардиган', 'Замшевые сапоги', 'Плетёная сумка'],
      col:[['#C98A5A','терракота'],['#E8D5B5','песочный'],['#8A8F5A','хаки'],['#B5651D','охра'],['#FFF8EC','молочный']],
      no:['Строгие офисные костюмы', 'Холодные неоновые цвета', 'Блестящую синтетику'],
      img:['boho','retro-70s','cottagecore'], wb:['юбка макси женская','блузка с вышивкой женская','джинсы клеш женские'] },
    power: { n:'Деловая сила', g:'▲', q:'Классика', c:['#C79DF2','#7E8BD9'],
      t:'Уверенно и по делу',
      d:'Вы хотите, чтобы вас воспринимали всерьёз с первой минуты. Вам идут чёткие плечи, приталенные вещи, каблук и глубокие цвета — образ сразу говорит: этот человек знает, что делает.',
      f:['Брючный костюм + топ + лодочки', 'Юбка-карандаш + блуза + жакет', 'Платье-футляр + тренч + сумка с жёсткой формой'],
      b:['Брючный костюм', 'Жакет по фигуре', 'Юбка-карандаш', 'Шёлковая блуза', 'Лодочки', 'Структурная сумка'],
      col:[['#243042','тёмно-синий'],['#111216','чёрный'],['#6E0F25','бордо'],['#FFFFFF','белый'],['#8E9097','серый']],
      no:['Мешковатые вещи без формы', 'Мятые и растянутые ткани', 'Детские принты'],
      img:['office-siren','classic-office','dark-academia'], wb:['костюм брючный женский','жакет женский приталенный','туфли лодочки женские'] }
  };
  const KEYS = Object.keys(ST);

  /* ---------- шаг 1: картинки. Главный стиль картинки — 3 балла, соседний — 1 ---------- */
  const PICS = [
    ['old-money','soft','power'], ['quiet-luxury','soft','minimal'],
    ['parisian','relax','soft'], ['coastal','relax','boho'],
    ['balletcore','romance','minimal'], ['coquette','romance','bold'],
    ['scandi','minimal','relax'], ['minimal-black','minimal','power'],
    ['sport-chic','sport','relax'], ['streetwear','sport','bold'],
    ['y2k','bold','sport'], ['glam-evening','bold','power'],
    ['boho','boho','relax'], ['retro-70s','boho','bold'],
    ['office-siren','power','bold'], ['classic-office','power','soft']
  ];
  /* порядок картинок перемешиваем один раз за заход, чтобы стили не шли парами */
  let ORDER = null;
  const order = () => { if(!ORDER){ ORDER = PICS.map((p, i) => i);
    for(let i = ORDER.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); const t = ORDER[i]; ORDER[i] = ORDER[j]; ORDER[j] = t; } }
    return ORDER; };

  /* ---------- шаг 2: шесть бытовых вопросов ---------- */
  const QS = [
    { q:'Как проходит ваш обычный будний день?', o:[
      ['Офис, встречи, переговоры', {power:2, soft:1}],
      ['Работаю из дома или в разъездах', {relax:2, minimal:1}],
      ['Дети, дом, всё бегом', {sport:2, relax:1}],
      ['Учёба', {sport:1, romance:1, bold:1}],
      ['Творчество, люди, тусовки', {bold:2, boho:1}] ] },
    { q:'Что для вас в одежде главное?', o:[
      ['Чтобы было удобно весь день', {sport:2, relax:1}],
      ['Выглядеть дорого', {soft:2, minimal:1}],
      ['Чтобы меня заметили', {bold:2}],
      ['Чувствовать себя нежной', {romance:2}],
      ['Не думать по утрам, что надеть', {minimal:2, relax:1}] ] },
    { q:'Каблуки — это про вас?', o:[
      ['Да, хожу на них каждый день', {power:2, bold:1}],
      ['По особым случаям', {soft:1, romance:1}],
      ['Почти никогда', {relax:1, sport:1, boho:1}],
      ['Ни за что', {sport:2}] ] },
    { q:'Какие цвета хочется надеть?', o:[
      ['Бежевый, белый, серый', {soft:1, minimal:1, relax:1}],
      ['Чёрный и графит', {minimal:2, power:1}],
      ['Нежные: пудра, лаванда, голубой', {romance:2}],
      ['Яркие и насыщенные', {bold:2}],
      ['Тёплые природные: терракота, хаки', {boho:2}] ] },
    { q:'Что больше всего раздражает в одежде?', o:[
      ['Когда тесно и давит', {relax:2, sport:1, boho:1}],
      ['Когда скучно и как у всех', {bold:2, boho:1}],
      ['Когда мятое и небрежное', {soft:2, power:1}],
      ['Лишние детали и рюши', {minimal:2}],
      ['Когда слишком строго', {romance:1, boho:1, relax:1}] ] },
    { q:'В чём вам приятнее всего?', o:[
      ['Свободно, можно чуть оверсайз', {sport:2, relax:1}],
      ['По фигуре, подчёркивает талию', {power:2, bold:1}],
      ['Струящееся и летящее', {boho:2, romance:1}],
      ['Прямые чистые линии', {minimal:2, soft:1}] ] }
  ];

  /* F.step: 0 — картинки, 1..6 — вопросы, 7 — результат */
  const F = { step:0, pics:[], ans:[], res:null };
  const load = () => { try{ const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if(o && ST[o.main]) return o; }catch(e){} return null; };
  const save = r => { try{ localStorage.setItem(KEY, JSON.stringify(r)); }catch(e){} };

  const score = () => {
    const s = {}; KEYS.forEach(k => { s[k] = 0; });
    F.pics.forEach(i => { const p = PICS[i]; s[p[1]] += 3; s[p[2]] += 1; });
    F.ans.forEach((a, qi) => { const w = QS[qi].o[a][1]; Object.keys(w).forEach(k => { s[k] += w[k]; }); });
    /* при равенстве побеждает тот, кого человек выбрал картинкой раньше */
    const first = k => { const i = F.pics.map(n => PICS[n][1]).indexOf(k); return i < 0 ? 99 : i; };
    const top = KEYS.slice().sort((a, b) => (s[b] - s[a]) || (first(a) - first(b)));
    const sum = top.reduce((t, k) => t + s[k], 0) || 1;
    return { main: top[0], sec: top[1], pct: Math.round(s[top[0]] / sum * 100), at: Date.now() };
  };

  const box = () => document.getElementById('ysBox');
  const top = () => { const b = box(); if(!b) return; const y = b.getBoundingClientRect().top + window.pageYOffset - 90;
    if(Math.abs(window.pageYOffset - y) > 40) window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); };

  const bar = () => {
    const n = QS.length + 1, cur = Math.min(F.step, n);
    return '<div class="ys-bar"><div class="ys-bar-in" style="width:' + Math.round(cur / n * 100) + '%"></div></div>' +
      '<div class="ys-step">Шаг ' + Math.min(F.step + 1, n) + ' из ' + n + '</div>';
  };

  const drawPics = () => {
    const k = F.pics.length, ok = k >= 3;
    return bar() +
      '<h3 class="ys-h">Какие картинки вам нравятся?</h3>' +
      '<p class="ys-p">Не думайте, «ваше» это или нет, — просто отметьте 3–5 образов, на которые приятно смотреть. Названия стилей не нужны.</p>' +
      '<div class="ys-grid">' + order().map(i => { const on = F.pics.indexOf(i) >= 0;
        return '<button type="button" class="ys-pic' + (on ? ' on' : '') + '" onclick="sfPic(' + i + ')" aria-pressed="' + on + '" aria-label="Картинка ' + (i + 1) + '">' +
          '<img src="' + IMG(PICS[i][0]) + '" alt="" loading="lazy" decoding="async"><i>' + (on ? '♥' : '♡') + '</i></button>'; }).join('') + '</div>' +
      '<div class="ys-foot"><span class="ys-cnt">' + (k ? 'Выбрано: ' + k + ' из 5' : 'Выберите от 3 до 5') + '</span>' +
      '<button type="button" class="btn primary" onclick="sfNext()"' + (ok ? '' : ' disabled') + '>' + (ok ? 'Дальше →' : 'Ещё ' + (3 - k)) + '</button></div>';
  };

  const drawQ = () => {
    const qi = F.step - 1, Q = QS[qi], a = F.ans[qi];
    return bar() +
      '<h3 class="ys-h">' + esc(Q.q) + '</h3>' +
      '<div class="ys-opts">' + Q.o.map((o, i) => '<button type="button" class="ys-opt' + (a === i ? ' on' : '') + '" onclick="sfAns(' + i + ')">' + esc(o[0]) + '</button>').join('') + '</div>' +
      '<div class="ys-foot"><button type="button" class="btn ghost" onclick="sfBack()">← Назад</button><span class="ys-cnt">один вариант — тот, что ближе</span></div>';
  };

  const shopLinks = q => { const e = encodeURIComponent(q);
    return '<a class="ys-shop" href="https://www.wildberries.ru/catalog/0/search.aspx?search=' + e + '" target="_blank" rel="noopener">WB</a>' +
      '<a class="ys-shop" href="https://www.ozon.ru/search/?text=' + e + '" target="_blank" rel="noopener">Ozon</a>'; };

  const drawRes = () => {
    const r = F.res, s = ST[r.main], s2 = ST[r.sec];
    return '<div class="ys-res" style="--c1:' + s.c[0] + ';--c2:' + s.c[1] + '">' +
      '<div class="ys-hero">' +
        '<div class="ys-hero-t"><div class="ys-k">ваш стиль</div><h3 class="ys-name"><i>' + s.g + '</i>' + esc(s.n) + '</h3>' +
        '<p class="ys-sub">' + esc(s.t) + '</p><p class="ys-d">' + esc(s.d) + '</p>' +
        '<p class="ys-note"><b>Вторая нотка — ' + esc(s2.n.toLowerCase()) + '.</b> ' + esc(s2.t) + '. Берите из этого стиля одну вещь в образ, когда хочется разнообразия.</p></div>' +
        '<div class="ys-shots">' + s.img.map(n => '<img src="' + IMG(n) + '" alt="" loading="lazy" decoding="async">').join('') + '</div>' +
      '</div>' +
      '<div class="ys-cards">' +
        '<div class="ys-card"><div class="ys-lb">Готовые формулы образа</div><ol class="ys-ol">' + s.f.map(x => '<li>' + esc(x) + '</li>').join('') + '</ol></div>' +
        '<div class="ys-card"><div class="ys-lb">База, с которой начать</div><ul class="ys-ul">' + s.b.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' +
        '<div class="ys-card"><div class="ys-lb">Ваши цвета</div><div class="ys-cols">' + s.col.map(c => '<span><i style="background:' + c[0] + '"></i>' + esc(c[1]) + '</span>').join('') + '</div>' +
          '<p class="ys-small">Точные оттенки под кожу и глаза — в «Цветотипе».</p></div>' +
        '<div class="ys-card"><div class="ys-lb">Что лучше не брать</div><ul class="ys-ul no">' + s.no.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' +
      '</div>' +
      '<div class="ys-card ys-buy"><div class="ys-lb">С чего начать покупки</div>' + s.wb.map(q => '<div class="ys-row"><span>' + esc(q) + '</span><span class="ys-shops">' + shopLinks(q) + '</span></div>').join('') + '</div>' +
      '<div class="ys-acts">' +
        '<button type="button" class="btn primary" onclick="sfQuiz()">Подобрать образы в этом стиле →</button>' +
        '<button type="button" class="btn ghost" onclick="sfGo(\'color\')">Мои цвета</button>' +
        '<button type="button" class="btn ghost" onclick="sfGo(\'try\')">Примерить на себе</button>' +
        '<button type="button" class="btn ghost" onclick="sfGo(\'dna\')">Уточнить вкус</button>' +
      '</div>' +
      '<p class="ys-again"><button type="button" onclick="sfAgain()">↻ Пройти тест заново</button></p>' +
    '</div>';
  };

  const render = () => {
    const b = box(); if(!b) return;
    if(F.step === 0 && !F.res){ const o = load(); if(o){ F.res = o; F.step = QS.length + 1; } }
    b.innerHTML = '<div class="ys-wrap">' + (F.step === 0 ? drawPics() : F.step <= QS.length ? drawQ() : drawRes()) + '</div>';
  };

  window.sfPic = i => {
    const at = F.pics.indexOf(i);
    if(at >= 0) F.pics.splice(at, 1);
    else if(F.pics.length >= 5){ if(window.myToast) myToast('Можно выбрать до пяти — снимите одну, чтобы отметить другую'); return; }
    else F.pics.push(i);
    render();
  };
  window.sfNext = () => { if(F.pics.length < 3) return; F.step = 1; goal('findstyle_start'); render(); top(); };
  window.sfBack = () => { F.step = Math.max(0, F.step - 1); render(); top(); };
  window.sfAns = i => {
    F.ans[F.step - 1] = i;
    if(F.step < QS.length){ F.step++; render(); top(); return; }
    F.res = score(); F.step = QS.length + 1; save(F.res); goal('findstyle_done'); render(); top();
  };
  window.sfAgain = () => { F.step = 0; F.pics = []; F.ans = []; F.res = null; ORDER = null;
    try{ localStorage.removeItem(KEY); }catch(e){} render(); top(); };
  /* стиль уходит в анкету «Подобрать образ»: там пять стилей, берём ближайший */
  window.sfQuiz = () => {
    const r = F.res || load(); if(!r) return;
    try{ if(window.S){ S.style = ST[r.main].q; if(window.saveLS) saveLS(); } }catch(e){}
    if(window.goQuiz) goQuiz();
  };
  window.sfGo = w => {
    const run = w === 'color' ? (window.openColor || function(){ openPage('colorPage'); })
      : w === 'try' ? (window.openTryLink || function(){})
      : (window.openDna || function(){ openPage('dnaPage'); });
    if(window.closePage) closePage(true);
    setTimeout(run, 120);
  };
  /* для профиля и других разделов: какой стиль нашёлся */
  window.sfResult = () => { const r = load(); return r ? { key: r.main, name: ST[r.main].n, sec: ST[r.sec].n } : null; };

  window.openFindStyle = () => { if(window.openPage) openPage('findPage'); setTimeout(render, 60); };
  window.sfRender = render;
  /* страницу могут открыть прямой ссылкой (#style, #findPage) или из меню — рисуем, как только она видна */
  const boot = () => { if(document.querySelector('#findPage.active-page')) render(); };
  setInterval(() => { const b = box(); if(b && !b.firstChild && document.querySelector('#findPage.active-page')) render(); }, 700);
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 300)); else setTimeout(boot, 300);
  addEventListener('hashchange', () => setTimeout(boot, 120));
})();
