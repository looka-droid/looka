/* ================= БЬЮТИ-ПРИМЕРОЧНАЯ: маникюр, макияж, брови и ресницы на своём фото =================
   Платный раздел по тому же принципу, что «Примерка» и «Фотосессия»: человек видит себя.
   Одна картинка = один подбор (первая — бесплатно), списание и лимиты решает воркер (/tryon).
   mode:'nails' / 'makeup' / 'brows' / 'lashes' говорит воркеру, как подписать картинки для ИИ: рука и дизайн ногтей
   или лицо и референс макияжа, бровей, ресниц — иначе он считает вторую картинку фотографией одежды.
   Код — ES2018: без ?. и ?? (старые телефоны). */
(function(){
  'use strict';
  const API = () => String((typeof LOOKA_API !== 'undefined' && LOOKA_API) || window.LOOKA_API || '').replace(/\/$/, '');
  const tok = () => { try{ return (JSON.parse(localStorage.getItem('looka_session') || 'null') || {}).token || ''; }catch(e){ return ''; } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const toast = t => { if(window.myToast) myToast(t); };
  const plain = e => window.errPlain ? errPlain(e) : String((e && e.message) || e);
  /* «один результат — один подбор» повторял бы первую половину строки */
  const qLine = () => { const q = quota(); return '1 примерка = 1 подбор' + (/один результат/.test(q) ? '' : ' · ' + q); };
  const quota = () => (window.srvQuota && srvQuota() && window.quotaLine) ? quotaLine() : 'первая примерка — бесплатно';
  const pickFile = cb => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
    i.onchange = () => { if(i.files && i.files[0]) cb(i.files[0]); }; i.click(); };
  const shrink = (f, max) => window.shrinkImage(f, max).then(d => (d && d.data) ? d.data : String(d).split(',').pop());

  /* ---------- маникюр ---------- */
  const NAILS = [
    ['nude',   'Нюд',            'linear-gradient(135deg,#E9C9B8,#D9AE9B)', 'a nude gel polish: an opaque creamy beige-pink shade chosen to flatter this exact skin tone (one or two shades deeper than the skin on the back of the hand, not grey, not orange), two even coats, high-gloss top coat'],
    ['french', 'Френч',          'linear-gradient(180deg,#F3D9D2 62%,#FFFFFF 62%)', 'a classic French manicure: a sheer natural-pink base through which the nail bed is softly visible, and a crisp opaque white tip on the free edge; the smile line is a clean even curve that follows the natural free-edge line and is the same depth on every finger; high-gloss top coat'],
    ['milk',   'Молочный',       'linear-gradient(135deg,#FBF6EF,#EFE6DA)', 'a milky white gel polish: soft semi-sheer white with a faint pink warmth, buildable so the free edge looks slightly whiter, perfectly smooth, high-gloss top coat'],
    ['red',    'Красный',        'linear-gradient(135deg,#D3132E,#8E0A1C)', 'a classic true red gel polish: a pure blue-based cherry red, fully opaque, rich and even, mirror-like high-gloss top coat'],
    ['bordo',  'Бордо',          'linear-gradient(135deg,#6E0F25,#3E0715)', 'a deep burgundy gel polish: dark wine red with a hint of plum, fully opaque, looks almost black-cherry in shadow, mirror-like high-gloss top coat'],
    ['chrome', 'Жемчуг',         'linear-gradient(135deg,#FFF6F8,#E5D9F2 45%,#D6F0F5 80%)', 'a glazed-donut pearl chrome manicure: a sheer milky-white base with an iridescent pearl chrome powder rubbed in, giving a soft pink-lilac-silver sheen that shifts with the light; smooth glass-like surface'],
    ['cat',    'Кошачий глаз',   'linear-gradient(115deg,#2A1638 20%,#B79BE0 50%,#2A1638 80%)', 'a magnetic cat-eye gel polish: a deep plum-black base with a shimmering silver-lilac light band running diagonally across the middle of each nail, the band soft-edged and glowing like velvet, high-gloss top coat'],
    ['ombre',  'Омбре',          'linear-gradient(180deg,#F6D3DE,#FFFFFF)', 'a baby-boomer ombre: soft natural pink at the cuticle melting seamlessly into milky white at the free edge, an airbrush-smooth gradient with no visible line, high-gloss top coat'],
    ['mini',   'Минимализм',     'linear-gradient(135deg,#F1E4DC,#E6D3C8)', 'a minimalist design on a sheer nude-pink base: a single ultra-thin gold vertical line on the middle finger nails, one tiny gold dot near the cuticle on the ring finger nails, other nails plain nude; delicate and precise, high-gloss top coat'],
    ['black',  'Чёрный',         'linear-gradient(135deg,#1B1B22,#000000)', 'a jet-black gel polish: fully opaque, deep and even, with a mirror-like high-gloss top coat that shows a clean light reflection'],
    ['pastel', 'Пастель',        'linear-gradient(90deg,#BFE3F5,#D8C7F2,#F5C9DA,#C9F0D9)', 'a pastel skittle manicure: each nail on a hand is a different soft pastel crème shade — baby blue, lilac, powder pink, mint and butter yellow — all fully opaque with a high-gloss top coat'],
    ['sparkle','Праздник',       'linear-gradient(135deg,#C9A24A,#F5E2A6 40%,#8A6A1E)', 'a festive manicure: a sheer nude base with dense fine champagne-gold glitter gel that sparkles under the light; the ring finger nails fully packed with glitter, the other nails with a glitter gradient from the free edge; smooth top coat over the glitter'],
  ];
  /* форма и длина — точными словами мастера, иначе модель понимает «миндаль» и «длинные» как угодно */
  const SHAPES = [['keep',''],
    ['almond','Миндаль','almond: slim sides that taper evenly from the nail bed to a softly rounded point in the centre, like an almond'],
    ['oval','Овал','oval: gently curved sides and a fully rounded free edge, an elongated egg shape'],
    ['square','Квадрат','square: straight parallel sides and a straight flat free edge with crisp corners'],
    ['sqoval','Мягкий квадрат','squoval: straight parallel sides and a flat free edge with softly rounded corners']];
  const LENS = [['keep',''],
    ['short','Короткие','short: the free edge extends only 1–2 mm past the fingertip'],
    ['mid','Средние','medium: the free edge extends about 4–5 mm past the fingertip'],
    ['long','Длинные','long: elegant extensions, the free edge about 10 mm past the fingertip, in natural proportion to each finger']];

  /* ---------- макияж ---------- */
  const LOOKS = [
    ['nude',  'Нюд на каждый день', 'everyday no-makeup makeup. SKIN: a sheer skin tint that exactly matches her skin tone and undertone, concealer only where needed, freckles and natural texture still visible, natural satin finish. BROWS: brushed up and lightly filled in her own hair colour. EYES: a wash of soft matte taupe in the crease, no liner. LASHES: one coat of brown mascara. CHEEKS: a sheer peach-pink flush on the apples. LIPS: a tinted balm one shade deeper than her natural lip colour', ['#B89A86','#E8A890','#C98E86']],
    ['clean', 'Clean girl',         'clean-girl makeup. SKIN: dewy, fresh and glowing, light coverage that matches her exact skin tone, luminous high points, no powder look. BROWS: brushed straight up and set, a fluffy laminated look in her own colour. EYES: bare clean lids with a hint of sheen. LASHES: curled, one thin coat of mascara. CHEEKS: cream blush in a soft rosy-peach placed high on the cheekbones. LIPS: a glossy nude-pink lip with a defined natural line', ['#C9AE9C','#F0A08C','#E6A3A0']],
    ['office','Офис',               'polished office makeup. SKIN: natural matte-satin finish, medium coverage that matches her exact skin tone and undertone. BROWS: neatly defined and filled, natural shape. EYES: soft taupe matte shadow on the lid and crease, a thin dark-brown liner tight along the upper lash line. LASHES: two coats of black-brown mascara, separated. CHEEKS: muted rose blush, a light contour under the cheekbones. LIPS: a muted rose-mauve satin lipstick, neatly lined', ['#8E7A6E','#D99A8A','#B56F74']],
    ['date',  'Свидание',           'romantic date makeup. SKIN: luminous, medium coverage matching her exact skin tone, soft glow on the cheekbones. BROWS: softly defined. EYES: a rosy-bronze shimmer on the lid blended into a warm brown crease, a soft brown smudge along the upper lashes. LASHES: fluttery and voluminous, curled. CHEEKS: a flushed pink blush. LIPS: a juicy berry-tinted lip with a soft-focus edge and a touch of gloss in the centre', ['#A8716A','#EE8C99','#A8385A']],
    ['smoky', 'Смоки',              'evening smoky eye. SKIN: flawless satin skin, full coverage matching her exact skin tone, sculpted cheekbones. BROWS: defined and full. EYES: charcoal-brown smoky shadow, darkest at the lash line and outer corner, blended seamlessly up to the crease with no harsh edges; the lower lash line smudged with the same shade; inner rims dark. LASHES: very voluminous, dramatic. CHEEKS: soft neutral-rose blush, subtle highlight. LIPS: a creamy nude lip one shade deeper than her natural lip colour', ['#3A3438','#C98A7E','#B88C80']],
    ['liner', 'Стрелки',            'graphic winged eyeliner look. SKIN: fresh satin skin matching her exact skin tone. BROWS: groomed. EYES: a clean neutral lid and a sharp jet-black winged liner along the upper lash line, thin at the inner corner and thickening to a crisp wing that points up toward the tail of the brow; both wings identical in length and angle, adapted to her eye shape (for hooded eyes the wing stays visible with the eye open). LASHES: lengthening black mascara. CHEEKS: soft peach blush. LIPS: a nude-pink satin lip', ['#15151A','#E3A08E','#D4928C']],
    ['red',   'Красная помада',     'classic red lip look. SKIN: flawless satin skin, medium-full coverage matching her exact skin tone. BROWS: groomed and defined. EYES: clean lids with a soft neutral wash and a thin dark liner along the upper lashes. LASHES: black mascara, curled. CHEEKS: barely-there neutral blush. LIPS: a bold matte true-red lipstick with a perfectly crisp, symmetrical lip line, even colour, no bleeding, natural lip texture', ['#9A8378','#E29A8A','#C3122A']],
    ['glow',  'Летнее сияние',      'sun-kissed summer glow. SKIN: light coverage matching her exact skin tone, warmed with bronzer on the temples, cheekbones and bridge of the nose, golden highlighter on the cheekbones and cupid’s bow, natural freckles visible. BROWS: brushed and natural. EYES: a wash of shimmery bronze on the lids. LASHES: brown-black mascara. CHEEKS: warm apricot blush blended into the bronzer. LIPS: a glossy peach lip', ['#B07A45','#E89A70','#E59A7C']],
    ['party', 'Праздничный блеск',  'festive party makeup. SKIN: radiant long-wear skin matching her exact skin tone, highlight on the cheekbones. BROWS: defined. EYES: champagne-gold glitter pressed on the centre of the lids over a soft brown crease, a thin dark liner. LASHES: full and defined, dramatic. CHEEKS: soft rose blush. LIPS: a deep wine-red lipstick, neatly lined', ['#D8B66A','#E39AA0','#6E1430']],
    ['bride', 'Свадьба и выпускной','soft glam for a wedding or prom. SKIN: luminous long-wear skin with medium coverage matching her exact skin tone, a soft glow, no flashback. BROWS: soft and defined. EYES: brown-champagne shimmer on the lid blended into a soft taupe crease, a soft brown liner. LASHES: wispy natural-looking lash extensions. CHEEKS: rosy blush and a gentle highlight. LIPS: a satin pink-nude lip, neatly lined', ['#B49480','#EFA2A0','#D79A94']],
  ];
  const INT = [['soft','Легко','soft: sheer, barely-there colour, the lightest version of this look — she looks like herself on a good day'],
    ['mid','Средне','medium: the look as a makeup artist would do it for real life — clearly visible, balanced and wearable'],
    ['bold','Ярко','bold: the full-strength version for evening or a photoshoot — saturated colour and strong definition, still neatly blended']];

  /* ---------- брови: форма и техника словами бровиста ---------- */
  const BROWS = [
    ['natural', 'Натуральные',   'natural groomed brows: her own brow shape kept, stray hairs tidied, sparse areas gently filled with fine hair-like strokes in her own hair colour'],
    ['lam',     'Ламинирование', 'laminated brows: every hair brushed upward and set in place, a fluffy feathered look, slightly fuller and wider than now, soft natural colour, a healthy sheen'],
    ['arch',    'С изломом',     'defined arched brows: a soft angled arch above the outer edge of the iris, a clean tapered tail, filled with powder in a shade that matches her hair'],
    ['straight','Прямые',        'straight brows: a soft straight shape with almost no arch, even thickness that tapers only at the tail, fresh and youthful'],
    ['henna',   'Окрашивание',   'tinted brows: her own shape, tinted a shade richer, the skin under the brow lightly stained so the brow looks denser, a soft gradient that is lighter at the head and darker toward the tail'],
    ['bold',    'Густые',        'bold full brows: thicker and denser, the heads brushed up, natural hair texture clearly visible, a shade deeper than now']
  ];
  const BCOL = [['keep',''],
    ['light','Светлее','one shade lighter than her current brows, still in harmony with her hair'],
    ['dark','Темнее','one shade darker than her current brows, still in harmony with her hair']];

  /* ---------- ресницы: от туши до наращивания, схема — как у лэшмейкера ---------- */
  const LASHES = [
    ['mascara', 'Тушь',          'her own lashes with two coats of black mascara: curled from the root, lengthened and separated, no clumps, no extensions'],
    ['lift',    'Ламинирование', 'a lash lift and tint: her own natural lashes lifted in a smooth curl from the root and tinted deep brown-black, natural length, no extensions'],
    ['classic', 'Классика',      'classic eyelash extensions, one extension per natural lash: C curl, 9–11 mm, natural density, slightly longer toward the outer corner'],
    ['volume',  'Объём 2D–3D',   'light volume eyelash extensions (2D–3D fans): C curl, 10–12 mm, a softly fuller, darker lash line that still looks wearable'],
    ['fox',     'Лисий взгляд',  'a fox-eye extension map: short at the inner corner and gradually longer toward the outer corner, lifting the outer corner of the eye, CC curl'],
    ['doll',    'Кукольный',     'a doll-eye extension map: longest in the centre of the eye above the pupil, D curl, opens the eye into a rounder shape']
  ];

  const G = {
    tab: 'nails',
    nails: { face:'', ref:'', design:'nude', shape:'keep', len:'keep', note:'', busy:false, res:[] },
    makeup:{ face:'', ref:'', look:'nude', int:'mid', note:'', busy:false, res:[] },
    brows: { face:'', ref:'', style:'natural', col:'keep', note:'', busy:false, res:[] },
    lashes:{ face:'', ref:'', style:'classic', note:'', busy:false, res:[] }
  };
  /* вкладки: ключ · подпись · значок · куда ведёт «найти мастера» · какой курс «как сделать самой» */
  const TABS = [
    ['nails',  'Маникюр', '✧', 'nail', 'nail_free', 'Найти мастера маникюра'],
    ['makeup', 'Макияж',  '◐', 'mk',   '',          'Найти визажиста рядом'],
    ['brows',  'Брови',   '⌒', 'brow', 'brow_free', 'Найти бровиста рядом'],
    ['lashes', 'Ресницы', '◡', 'lash', 'lash_free', 'Найти лэшмейкера рядом']];
  const TAB = () => TABS.filter(t => t[0] === G.tab)[0] || TABS[0];
  const FACE_TABS = ['makeup', 'brows', 'lashes'];

  function chips(list, cur, fn, keepLabel){
    return list.map(x => '<button type="button" class="' + (cur === x[0] ? 'on' : '') + '" onclick="' + fn + '(\'' + x[0] + '\')">' + esc(x[0] === 'keep' ? keepLabel : x[1]) + '</button>').join('');
  }
  const TIPS = {
    nails: ['Тыльная сторона ладони, пальцы чуть врозь', 'Дневной свет у окна, без вспышки', 'Ногти без лака — цвет выйдет точнее'],
    makeup:['Лицо анфас, камера на уровне глаз', 'Без макияжа, фильтров и бьюти-режима', 'Волосы убраны от лица, ровный свет'],
    brows: ['Лицо анфас, лоб и брови открыты', 'Брови без карандаша и теней', 'Дневной свет, без фильтров'],
    lashes:['Крупно, глаза открыты, взгляд в камеру', 'Ресницы без туши', 'Дневной свет, без фильтров']
  };
  function photoCard(n, st, title, hint, glyph, fn, sq){
    return '<div class="pt-card"><div class="pt-n">' + n + '</div><h3>' + title + '</h3>' +
      (st.face ? '<div class="pt-face' + (sq ? ' sq' : '') + '"><img src="data:image/jpeg;base64,' + st.face + '" alt="ваше фото"><button type="button" class="pt-chg" onclick="' + fn + '()">Другое фото</button></div>'
               : '<button type="button" class="pt-drop" onclick="' + fn + '()"><i>' + glyph + '</i><b>Загрузить фото</b><span>' + hint + '</span></button>') +
      (st.face ? '' : '<ul class="gl-tips">' + TIPS[G.tab].map(t => '<li>' + t + '</li>').join('') + '</ul>') +
      '<p class="pt-tip">Фото нужно только на время примерки и нигде не хранится.</p></div>';
  }
  function refBlock(st, what){
    return '<div class="gl-ref">' + (st.ref
      ? '<div class="gl-ref-on"><img src="data:image/jpeg;base64,' + st.ref + '" alt="пример"><div><b>Повторю ' + what + ' с этого фото</b><span>Варианты выше не учитываются</span></div><button type="button" onclick="glRefDel()" aria-label="Убрать пример">✕</button></div>'
      : '<button type="button" class="pt-shot" onclick="glRef()">или загрузить свой пример — из Pinterest, от мастера, скриншот</button>') + '</div>';
  }
  function noteField(st, ph){
    return '<label class="gl-note"><span>Уточнить — по желанию</span><input maxlength="140" value="' + esc(st.note) + '" placeholder="' + esc(ph) + '" oninput="glNote(this.value)"></label>';
  }
  function results(st, what){
    if(!st.res.length) return '';
    return '<div class="pt-res"><h3>Ваши примерки</h3><div class="pt-grid gl-grid">' + st.res.map((r, i) =>
      '<figure><div class="gl-ba"><img src="' + (r.before ? 'data:image/jpeg;base64,' + r.face : r.src) + '" alt="' + esc(r.t) + '">' +
        '<span class="gl-tag">' + (r.before ? 'до' : 'после') + '</span></div>' +
      '<figcaption><b>' + esc(r.t) + '</b>' +
        '<button type="button" onclick="glBA(' + i + ')">' + (r.before ? 'После' : 'До / после') + '</button>' +
        '<button type="button" onclick="ptShare(GL_SRC(' + i + '),\'looka-' + G.tab + '-' + (i + 1) + '.png\')">Сохранить</button></figcaption></figure>').join('') + '</div>' +
      '<div class="gl-after"><button type="button" class="btn ghost" onclick="glGo(1)"' + (st.busy ? ' disabled' : '') + '>Ещё вариант ' + what + '</button>' +
      (G.tab === 'makeup' ? '<button type="button" class="btn ghost" onclick="closePage();setTimeout(function(){if(window.openMakeup)openMakeup();else openPage(\'makeupPage\')},120)">Схема под ваши глаза</button>'
        : TAB()[4] && window.openCourses ? '<button type="button" class="btn ghost" onclick="openCourses(\'' + TAB()[4] + '\')">Курс: как сделать самой</button>' : '') +
      (window.openMasters ? '<button type="button" class="btn ghost gl-mst" onclick="openMasters(\'' + TAB()[3] + '\')">' + TAB()[5] + '</button>' : '') + '</div>' +
      '<p class="pt-note">' + ({
        nails: 'Сохраните картинку и покажите мастеру — так проще объяснить, чего хочется. Цвет на экране может немного отличаться от лака.',
        makeup: 'Это ориентир, как образ сядет на ваше лицо. Оттенки на экране могут отличаться от косметики — сверяйте при дневном свете.',
        brows: 'Это ориентир формы и цвета. Покажите картинку бровисту: он сверит форму с вашими пропорциями и подберёт оттенок вживую.',
        lashes: 'Это ориентир эффекта. Длину и изгиб мастер подберёт по вашим ресницам: слишком длинные и тяжёлые ресницы своим вредят.'
      })[G.tab] + '</p></div>';
  }

  function render(){
    const box = document.getElementById('glBox'); if(!box) return;
    const signed = !!tok();
    const nl = G.tab === 'nails', st = G[G.tab];
    let html = '<div class="gl-tabs" role="tablist">' + TABS.map(t =>
      '<button type="button" role="tab" aria-selected="' + (G.tab === t[0]) + '" class="' + (G.tab === t[0] ? 'on' : '') + '" onclick="glTab(\'' + t[0] + '\')"><i>' + t[2] + '</i>' + t[1] + '</button>').join('') + '</div>';
    html += '<div class="pt-steps">';
    if(G.tab === 'brows'){
      html += photoCard(1, st, 'Селфи, брови открыты', 'с телефона или из галереи', '⌒', 'glFace', true);
      html += '<div class="pt-card"><div class="pt-n">2</div><h3>Какие брови</h3>' +
        '<div class="pt-bg gl-ch gl-opts' + (st.ref ? ' off' : '') + '">' + BROWS.map(b => '<button type="button" class="' + (st.style === b[0] ? 'on' : '') + '" onclick="glSet(\'style\',\'' + b[0] + '\')">' + b[1] + '</button>').join('') + '</div>' +
        refBlock(st, 'брови') +
        '<div class="gl-lb">Цвет</div><div class="pt-bg gl-ch">' + chips(BCOL, st.col, 'glCol', st.ref ? 'Как на фото' : 'Как у меня') + '</div>' +
        noteField(st, 'например: чуть тоньше хвостик') + '</div>';
    } else if(G.tab === 'lashes'){
      html += photoCard(1, st, 'Селфи крупно, глаза открыты', 'с телефона или из галереи', '◡', 'glFace', true);
      html += '<div class="pt-card"><div class="pt-n">2</div><h3>Какие ресницы</h3>' +
        '<div class="pt-bg gl-ch gl-opts' + (st.ref ? ' off' : '') + '">' + LASHES.map(b => '<button type="button" class="' + (st.style === b[0] ? 'on' : '') + '" onclick="glSet(\'style\',\'' + b[0] + '\')">' + b[1] + '</button>').join('') + '</div>' +
        refBlock(st, 'ресницы') +
        noteField(st, 'например: без нижних ресниц, чуть короче') + '</div>';
    } else if(nl){
      html += photoCard(1, st, 'Фото вашей руки', 'с телефона или из галереи', '✋', 'glFace', false);
      html += '<div class="pt-card"><div class="pt-n">2</div><h3>Какой маникюр</h3>' +
        '<div class="gl-sw' + (st.ref ? ' off' : '') + '">' + NAILS.map(d => '<button type="button" class="' + (st.design === d[0] ? 'on' : '') + '" onclick="glSet(\'design\',\'' + d[0] + '\')"><i style="background:' + d[2] + '"></i><span>' + d[1] + '</span></button>').join('') + '</div>' +
        refBlock(st, 'дизайн') +
        '<div class="gl-lb">Форма</div><div class="pt-bg gl-ch">' + chips(SHAPES, st.shape, 'glShape', st.ref ? 'Как на фото' : 'Как у меня') + '</div>' +
        '<div class="gl-lb">Длина</div><div class="pt-bg gl-ch">' + chips(LENS, st.len, 'glLen', st.ref ? 'Как на фото' : 'Как у меня') + '</div>' +
        noteField(st, 'например: блёстки на безымянном') + '</div>';
    } else {
      html += photoCard(1, st, 'Селфи без макияжа', 'с телефона или из галереи', '◉', 'glFace', true);
      html += '<div class="pt-card"><div class="pt-n">2</div><h3>Какой образ</h3>' +
        '<div class="sh-packs gl-looks' + (st.ref ? ' off' : '') + '">' + LOOKS.map(l => '<button type="button" class="sh-pk' + (st.look === l[0] ? ' on' : '') + '" style="--c:242,166,198" onclick="glSet(\'look\',\'' + l[0] + '\')"><b>' + l[1] + '</b><em class="gl-pal">' + l[3].map(c => '<i style="background:' + c + '"></i>').join('') + '</em></button>').join('') + '</div>' +
        refBlock(st, 'макияж') +
        '<div class="gl-lb">Насыщенность</div><div class="pt-bg gl-ch">' + chips(INT, st.int, 'glInt', '') + '</div>' +
        noteField(st, 'например: без стрелок') + '</div>';
    }
    html += '</div>';
    const ready = !!st.face;
    const GO = { nails:'✦ Примерить маникюр', makeup:'✦ Примерить макияж', brows:'✦ Примерить брови', lashes:'✦ Примерить ресницы' };
    html += '<div class="pt-card pt-go"><div class="pt-n">3</div><h3>' + (nl ? 'Посмотреть на своей руке' : 'Посмотреть на своём лице') + '</h3>' +
      (signed ? '<button type="button" class="btn primary pt-big" onclick="' + (ready ? 'glGo()' : 'glFace()') + '"' + (st.busy ? ' disabled' : '') + '>' +
          (st.busy ? 'Рисую… 20–40 секунд' : !ready ? (nl ? '✋ Сначала фото руки' : '◉ Сначала селфи') : GO[G.tab]) + '</button><div class="pt-q">' + esc(qLine()) + '</div>'
        : '<div class="pt-login"><b>Сначала вход — 20 секунд</b><span>Примерки сохраняются за аккаунтом, а первая — бесплатно.</span>' +
          '<button type="button" class="btn primary" onclick="openAuth(\'Войдите, чтобы примерять на себе\')">Войти или создать аккаунт</button></div>') +
      '</div>';
    if(st.busy) html += '<div class="pt-wait"><i></i><span>' + ({
      nails:'Делаю маникюр на вашей руке — форма, цвет и блеск как в салоне',
      makeup:'Наношу макияж под форму ваших глаз и губ',
      brows:'Рисую брови по вашим пропорциям — волосок к волоску',
      lashes:'Подбираю ресницы под разрез ваших глаз' })[G.tab] + '</span></div>';
    html += results(st, ({ nails:'маникюра', makeup:'макияжа', brows:'бровей', lashes:'ресниц' })[G.tab]);
    box.innerHTML = html;
  }

  window.GL_SRC = i => (G[G.tab].res[i] || {}).src;
  const tabOf = t => TABS.some(x => x[0] === t) ? t : 'nails';
  window.glTab = t => { G.tab = tabOf(t); render(); };
  /* одно селфи на макияж, брови и ресницы: не заставляем загружать его трижды */
  window.glFace = () => pickFile(async f => { try{
    const d = await shrink(f, 1100); G[G.tab].face = d;
    if(FACE_TABS.indexOf(G.tab) >= 0) FACE_TABS.forEach(t => { if(!G[t].face) G[t].face = d; });
    render(); }catch(e){ toast('Фото не принято: ' + plain(e)); } });
  window.glCol = v => { G.brows.col = v; render(); };
  window.glRef = () => pickFile(async f => { try{ G[G.tab].ref = await shrink(f, 900); render(); }catch(e){ toast('Фото не принято: ' + plain(e)); } });
  window.glRefDel = () => { G[G.tab].ref = ''; render(); };
  window.glSet = (k, v) => { const st = G[G.tab]; st[k] = v; if(st.ref){ st.ref = ''; toast('Убрала свой пример — беру выбранный вариант'); } render(); };
  window.glShape = v => { G.nails.shape = v; render(); };
  window.glLen = v => { G.nails.len = v; render(); };
  window.glInt = v => { G.makeup.int = v; render(); };
  window.glNote = v => { G[G.tab].note = String(v || '').slice(0, 140); };
  window.glBA = i => { const r = G[G.tab].res[i]; if(r){ r.before = !r.before; render(); } };

  /* Инструкции написаны по правилам для моделей, которые редактируют фото:
     задача → что именно менять (по пунктам) → правила качества → что не трогать → какой нужен результат.
     Отдельно перечислены типичные ошибки ИИ: лишние пальцы, лак на коже, разные ногти, «пластиковое» лицо. */
  const wish = st => st.note ? 'CLIENT WISH (written in Russian, follow it if it is about the nails or makeup): "' + st.note.replace(/"/g, '\'') + '". ' : '';
  function nailsPrompt(st){
    const d = NAILS.find(x => x[0] === st.design) || NAILS[0];
    const sh = SHAPES.find(x => x[0] === st.shape), ln = LENS.find(x => x[0] === st.len);
    const shape = st.shape === 'keep' ? (st.ref ? 'copy the nail shape from the reference photo' : 'keep her current natural nail shape') : sh[2];
    const len = st.len === 'keep' ? (st.ref ? 'copy the nail length from the reference photo' : 'keep her current nail length') : ln[2];
    return 'Professional manicure try-on, photo edit. ' +
      'TASK: edit IMAGE 1, a photo of the client\'s hand, so it shows the result of a fresh salon gel manicure. Change ONLY the nail plates; everything else stays exactly as photographed. ' +
      'DESIGN: ' + (st.ref ? 'recreate the nail design from the reference photo — the same colours, finish, nail art and its placement on each finger' : d[3]) + '. ' +
      'SHAPE: ' + shape + '. LENGTH: ' + len + '. Every nail on the hand has the same shape and length; the thumb nail follows its wider nail bed. ' +
      wish(st) +
      'QUALITY: remove any existing polish, gel or nail art first. The polish covers the whole nail plate from the cuticle to the free edge, with a thin neat margin at the cuticle and side walls and no polish on the skin; clean, pushed-back cuticles; even thickness, no streaks, bubbles or chips. Gloss highlights and reflections follow the real light direction in the photo. If both hands are visible, do the same manicure on both. ' +
      'ANATOMY: the same number of fingers, in the same positions and the same pose; each nail sits naturally on its finger and keeps the natural curvature of the nail plate. ' +
      'OUTPUT: one photorealistic photo that looks like a nail-salon portfolio shot taken with the same camera — same framing, crop, background, white balance and sharpness as IMAGE 1. No collage, no before-and-after, no text, no watermark.';
  }
  function makeupPrompt(st){
    const l = LOOKS.find(x => x[0] === st.look) || LOOKS[0];
    const it = INT.find(x => x[0] === st.int) || INT[1];
    return 'Professional makeup try-on, photo edit. ' +
      'TASK: edit IMAGE 1 so this exact person is wearing professionally applied makeup. Change ONLY the makeup; she must stay instantly recognisable as herself. ' +
      'LOOK: ' + (st.ref ? 'recreate the makeup from the reference photo — the same colours, finish, intensity and placement on eyes, brows, cheeks and lips — adapted to her features' : l[2]) + '. ' +
      'INTENSITY: ' + it[2] + '. ' +
      wish(st) +
      'ARTISTRY: choose foundation and concealer that exactly match her skin tone and undertone (no grey, orange or pale cast, no visible edge at the jaw or hairline); choose blush and lip shades that flatter her colouring. Adapt placement to her own anatomy like a skilled makeup artist: follow her real eye shape (hooded, monolid, deep-set or round), her brow shape and her natural lip line; both sides of the face symmetrical. Everything is blended, with no harsh patches. ' +
      'KEEP UNCHANGED: face shape, jaw, nose, lips shape and size, eye shape and size, eye colour, brow position, skin texture with pores, freckles, moles and fine lines, age, teeth, expression, hair, glasses, jewellery, clothes, background, head position, framing and lighting. No face slimming, no skin smoothing beyond what makeup does, no beauty filter, no coloured contacts. ' +
      'OUTPUT: one photorealistic photo, as if taken right after the makeup artist finished, with the same camera and light as IMAGE 1. No collage, no before-and-after, no text, no watermark.';
  }
  const KEEP_FACE = 'KEEP UNCHANGED: face shape, eye shape and size, eye colour, eyelids, skin texture with pores, freckles, moles and fine lines, age, expression, any makeup she already wears, hair, glasses, jewellery, clothes, background, head position, framing and lighting. No face slimming, no skin smoothing, no beauty filter. ' +
    'OUTPUT: one photorealistic photo with the same camera and light as IMAGE 1. No collage, no before-and-after, no text, no watermark.';
  function browsPrompt(st){
    const b = BROWS.find(x => x[0] === st.style) || BROWS[0], c = BCOL.find(x => x[0] === st.col);
    return 'Professional eyebrow try-on, photo edit. ' +
      'TASK: edit IMAGE 1 so this exact person has professionally styled eyebrows. Change ONLY the eyebrows; she must stay instantly recognisable as herself. ' +
      'BROWS: ' + (st.ref ? 'recreate the eyebrows from the reference photo — the same shape, thickness, arch and colour — adapted to her face' : b[2]) + '. ' +
      'COLOUR: ' + (st.col === 'keep' ? (st.ref ? 'as in the reference photo, in harmony with her hair' : 'her current brow colour') : c[2]) + '. ' +
      wish(st) +
      'ARTISTRY: map the shape to her face like a skilled brow artist: the brow starts above the inner corner of the eye, the highest point sits above the outer edge of the iris, the tail ends on the line from the nostril through the outer corner of the eye; both brows symmetrical and at their natural height on the brow bone. The brows look like real hair: individual hairs with natural direction and texture, no painted block, no tattoo look, no hard outline. ' +
      KEEP_FACE.replace('eyelids, ', 'eyelids, eyelashes, ');
  }
  function lashesPrompt(st){
    const l = LASHES.find(x => x[0] === st.style) || LASHES[0];
    return 'Professional eyelash try-on, photo edit. ' +
      'TASK: edit IMAGE 1 so this exact person has the eyelashes described below. Change ONLY the eyelashes; she must stay instantly recognisable as herself. ' +
      'LASHES: ' + (st.ref ? 'recreate the lashes from the reference photo — the same length, curl, density and lash map — adapted to her eyes' : l[2]) + '. ' +
      wish(st) +
      'ARTISTRY: the lashes grow from her own upper lash line in natural fans, each lash tapering to a fine tip; they follow her real eye shape and keep a little light between lashes; both eyes symmetrical; no lashes on the skin of the eyelid, no visible glue or strip, no eyeliner added; lower lashes stay natural. ' +
      KEEP_FACE.replace('eyelids, ', 'eyelids, eyebrows, ');
  }
  const PROMPT = { nails: nailsPrompt, makeup: makeupPrompt, brows: browsPrompt, lashes: lashesPrompt };
  const title = st => st.ref ? 'Ваш пример' + (G.tab === 'brows' && st.col !== 'keep' ? ' · ' + BCOL.find(x => x[0] === st.col)[1].toLowerCase() : '')
    : G.tab === 'nails' ? (NAILS.find(x => x[0] === st.design) || NAILS[0])[1] + (st.shape !== 'keep' ? ' · ' + SHAPES.find(x => x[0] === st.shape)[1].toLowerCase() : '')
    : G.tab === 'brows' ? (BROWS.find(x => x[0] === st.style) || BROWS[0])[1] + (st.col !== 'keep' ? ' · ' + BCOL.find(x => x[0] === st.col)[1].toLowerCase() : '')
    : G.tab === 'lashes' ? (LASHES.find(x => x[0] === st.style) || LASHES[0])[1]
    : (LOOKS.find(x => x[0] === st.look) || LOOKS[0])[1] + ' · ' + (INT.find(x => x[0] === st.int) || INT[1])[1].toLowerCase();

  window.glGo = async fresh => {
    const tab = G.tab, st = G[tab];
    if(!st.face) return toast('Сначала загрузите фото');
    if(st.busy) return;
    st.busy = true; render();
    const body = { face: st.face, mode: tab, prompt: PROMPT[tab](st), desc: title(st), cache: fresh ? 0 : 1 };
    if(st.ref) body.refs = [st.ref];
    try{
      const r = await (window.imgFetch || fetch)(API() + '/tryon', { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify(body) }, 110000);
      let j = {}; try{ j = await r.json(); }catch(e){}
      if(r.status === 401){ if(window.openAuth) openAuth('Войдите, чтобы примерять на себе'); throw 0; }
      if(r.status === 402) throw 0;   /* окно оплаты открывает общая обёртка запросов */
      if(!r.ok || !j.image) throw new Error((j.error || 'генератор не ответил') + (j.detail ? ' · ' + j.detail : ''));
      st.res.unshift({ src: 'data:' + (j.mime || 'image/png') + ';base64,' + j.image, face: st.face, t: title(st), before: false });
      st.res = st.res.slice(0, 8);
      if(window.lkGoal) try{ lkGoal('try_' + tab); }catch(e){}
    }catch(e){ if(e) toast(window.failTxt ? failTxt(e) : 'Не получилось: ' + plain(e)); }
    st.busy = false;
    if(G.tab === tab){ render(); const g = document.querySelector('#glBox .pt-res'); if(g && st.res.length) g.scrollIntoView({ behavior:'smooth', block:'start' }); }
  };

  window.openGlam = tab => { if(tab) G.tab = tabOf(tab); if(window.openPage) openPage('glamPage'); setTimeout(render, 60); };
  window.glRender = render;
  /* страницу могут открыть прямой ссылкой (#glamPage, #nails) или из меню — рисуем, как только она видна */
  const HASH_TAB = { nails:'nails', manicure:'nails', brows:'brows', lashes:'lashes' };
  const boot = () => { const h = HASH_TAB[location.hash.replace('#', '')]; if(h) G.tab = h;
    if(h || /glamPage|#glam$/.test(location.hash) || document.querySelector('#glamPage.active-page')) render(); };
  setInterval(() => { const b = document.getElementById('glBox'); if(b && !b.firstChild && document.querySelector('#glamPage.active-page')) render(); }, 700);
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 300)); else setTimeout(boot, 300);
  addEventListener('hashchange', boot);
  addEventListener('storage', e => { if(e.key === 'looka_session') boot(); });
  setInterval(() => { const s = !!tok(); if(s !== window.__glSigned){ window.__glSigned = s; boot(); } }, 1500);
})();
