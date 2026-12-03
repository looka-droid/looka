/* ================= БЬЮТИ-ПРИМЕРОЧНАЯ: маникюр и макияж на своём фото =================
   Платный раздел по тому же принципу, что «Примерка» и «Фотосессия»: человек видит себя.
   Одна картинка = один подбор (первая — бесплатно), списание и лимиты решает воркер (/tryon).
   mode:'nails' / 'makeup' говорит воркеру, как подписать картинки для ИИ: рука и дизайн ногтей
   или лицо и референс макияжа — иначе он считает вторую картинку фотографией одежды.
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
    ['nude',   'Нюд',            'linear-gradient(135deg,#E9C9B8,#D9AE9B)', 'a soft nude-beige gel polish with a glossy finish'],
    ['french', 'Френч',          'linear-gradient(180deg,#F3D9D2 62%,#FFFFFF 62%)', 'a classic French manicure: sheer pink base and a thin crisp white tip'],
    ['milk',   'Молочный',       'linear-gradient(135deg,#FBF6EF,#EFE6DA)', 'a milky white semi-sheer gel polish, glossy'],
    ['red',    'Красный',        'linear-gradient(135deg,#D3132E,#8E0A1C)', 'a classic true red gel polish, high gloss'],
    ['bordo',  'Бордо',          'linear-gradient(135deg,#6E0F25,#3E0715)', 'a deep burgundy wine gel polish, high gloss'],
    ['chrome', 'Жемчуг',         'linear-gradient(135deg,#FFF6F8,#E5D9F2 45%,#D6F0F5 80%)', 'a glazed pearl chrome finish over a sheer milky base, subtle iridescent shine'],
    ['cat',    'Кошачий глаз',   'linear-gradient(115deg,#2A1638 20%,#B79BE0 50%,#2A1638 80%)', 'a magnetic cat-eye gel polish: a dark plum base with a soft shimmering light band across each nail'],
    ['ombre',  'Омбре',          'linear-gradient(180deg,#F6D3DE,#FFFFFF)', 'a soft baby-boomer ombre fading from pink at the cuticle to white at the tip'],
    ['mini',   'Минимализм',     'linear-gradient(135deg,#F1E4DC,#E6D3C8)', 'a nude base with delicate minimalist nail art: a thin gold line on some nails and tiny dots on the ring finger'],
    ['black',  'Чёрный',         'linear-gradient(135deg,#1B1B22,#000000)', 'a glossy jet-black gel polish'],
    ['pastel', 'Пастель',        'linear-gradient(90deg,#BFE3F5,#D8C7F2,#F5C9DA,#C9F0D9)', 'each nail a different soft pastel colour: baby blue, lilac, pink and mint, glossy'],
    ['sparkle','Праздник',       'linear-gradient(135deg,#C9A24A,#F5E2A6 40%,#8A6A1E)', 'a festive manicure: champagne-gold fine glitter gel on all nails, ring finger fully sparkling'],
  ];
  const SHAPES = [['keep',''], ['almond','Миндаль','almond'], ['oval','Овал','oval'], ['square','Квадрат','square'], ['sqoval','Мягкий квадрат','soft squoval']];
  const LENS = [['keep',''], ['short','Короткие','short, just past the fingertip'], ['mid','Средние','medium'], ['long','Длинные','long']];

  /* ---------- макияж ---------- */
  const LOOKS = [
    ['nude',  'Нюд на каждый день', 'everyday no-makeup makeup: even sheer skin, groomed brows, a touch of brown mascara, soft peach blush, nude rosy lip balm', ['#B89A86','#E8A890','#C98E86']],
    ['clean', 'Clean girl',         'clean-girl makeup: dewy glowing skin, brushed-up laminated brows, cream blush high on the cheeks, glossy nude-pink lips, minimal mascara', ['#C9AE9C','#F0A08C','#E6A3A0']],
    ['office','Офис',               'polished office makeup: natural matte skin, defined brows, soft taupe eyeshadow, thin brown liner along the lash line, mascara, muted rose lipstick', ['#8E7A6E','#D99A8A','#B56F74']],
    ['date',  'Свидание',           'romantic date makeup: luminous skin, soft rosy-bronze eyeshadow, fluttery lashes, flushed pink cheeks, a juicy berry-tinted lip', ['#A8716A','#EE8C99','#A8385A']],
    ['smoky', 'Смоки',              'evening smoky eye: blended charcoal-brown smoky eyeshadow, smudged lower lash line, voluminous lashes, sculpted cheekbones, nude lip', ['#3A3438','#C98A7E','#B88C80']],
    ['liner', 'Стрелки',            'graphic winged eyeliner: a clean sharp black wing, neutral lid, lengthening mascara, soft blush, nude-pink lip', ['#15151A','#E3A08E','#D4928C']],
    ['red',   'Красная помада',     'classic red lip look: flawless satin skin, groomed brows, clean lid with mascara and a thin liner, bold matte true-red lipstick', ['#9A8378','#E29A8A','#C3122A']],
    ['glow',  'Летнее сияние',      'sun-kissed summer glow: bronzed warm skin, golden highlighter on the cheekbones, a wash of shimmery bronze on the lids, glossy peachy lips', ['#B07A45','#E89A70','#E59A7C']],
    ['party', 'Праздничный блеск',  'festive party makeup: champagne glitter on the lids, defined lashes, radiant skin, a deep wine lipstick', ['#D8B66A','#E39AA0','#6E1430']],
    ['bride', 'Свадьба и выпускной','soft glam for a wedding or prom: luminous long-wear skin, soft brown-champagne eyes, wispy lashes, rosy cheeks, a satin pink-nude lip', ['#B49480','#EFA2A0','#D79A94']],
  ];
  const INT = [['soft','Легко','sheer and subtle'], ['mid','Средне','medium, balanced'], ['bold','Ярко','bold and fully visible']];

  const G = {
    tab: 'nails',
    nails: { face:'', ref:'', design:'nude', shape:'keep', len:'keep', note:'', busy:false, res:[] },
    makeup:{ face:'', ref:'', look:'nude', int:'mid', note:'', busy:false, res:[] }
  };

  function chips(list, cur, fn, keepLabel){
    return list.map(x => '<button type="button" class="' + (cur === x[0] ? 'on' : '') + '" onclick="' + fn + '(\'' + x[0] + '\')">' + esc(x[0] === 'keep' ? keepLabel : x[1]) + '</button>').join('');
  }
  const TIPS = {
    nails: ['Тыльная сторона ладони, пальцы чуть врозь', 'Дневной свет у окна, без вспышки', 'Ногти без лака — цвет выйдет точнее'],
    makeup:['Лицо анфас, камера на уровне глаз', 'Без макияжа, фильтров и бьюти-режима', 'Волосы убраны от лица, ровный свет']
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
      '<div class="gl-after"><button type="button" class="btn ghost" onclick="glGo(1)"' + (st.busy ? ' disabled' : '') + '>Ещё вариант этого ' + what + '</button>' +
      (G.tab === 'makeup' ? '<button type="button" class="btn ghost" onclick="closePage();setTimeout(function(){if(window.openMakeup)openMakeup();else openPage(\'makeupPage\')},120)">Как повторить самой — схема под ваши глаза</button>' : '') + '</div>' +
      '<p class="pt-note">' + (G.tab === 'nails' ? 'Сохраните картинку и покажите мастеру — так проще объяснить, чего хочется. Цвет на экране может немного отличаться от лака.'
        : 'Это ориентир, как образ сядет на ваше лицо. Оттенки на экране могут отличаться от косметики — сверяйте при дневном свете.') + '</p></div>';
  }

  function render(){
    const box = document.getElementById('glBox'); if(!box) return;
    const signed = !!tok();
    const nl = G.tab === 'nails', st = G[G.tab];
    let html = '<div class="gl-tabs" role="tablist">' +
      '<button type="button" role="tab" aria-selected="' + nl + '" class="' + (nl ? 'on' : '') + '" onclick="glTab(\'nails\')"><i>✧</i>Маникюр</button>' +
      '<button type="button" role="tab" aria-selected="' + !nl + '" class="' + (!nl ? 'on' : '') + '" onclick="glTab(\'makeup\')"><i>◐</i>Макияж</button></div>';
    html += '<div class="pt-steps">';
    if(nl){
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
    html += '<div class="pt-card pt-go"><div class="pt-n">3</div><h3>' + (nl ? 'Посмотреть на своей руке' : 'Посмотреть на своём лице') + '</h3>' +
      (signed ? '<button type="button" class="btn primary pt-big" onclick="' + (ready ? 'glGo()' : 'glFace()') + '"' + (st.busy ? ' disabled' : '') + '>' +
          (st.busy ? 'Рисую… 20–40 секунд' : !ready ? (nl ? '✋ Сначала фото руки' : '◉ Сначала селфи') : nl ? '✦ Примерить маникюр' : '✦ Примерить макияж') + '</button><div class="pt-q">' + esc(qLine()) + '</div>'
        : '<div class="pt-login"><b>Сначала вход — 20 секунд</b><span>Примерки сохраняются за аккаунтом, а первая — бесплатно.</span>' +
          '<button type="button" class="btn primary" onclick="openAuth(\'Войдите, чтобы примерять на себе\')">Войти или создать аккаунт</button></div>') +
      '</div>';
    if(st.busy) html += '<div class="pt-wait"><i></i><span>' + (nl ? 'Делаю маникюр на вашей руке — форма, цвет и блеск как в салоне' : 'Наношу макияж под форму ваших глаз и губ') + '</span></div>';
    html += results(st, nl ? 'маникюра' : 'макияжа');
    box.innerHTML = html;
  }

  window.GL_SRC = i => (G[G.tab].res[i] || {}).src;
  window.glTab = t => { G.tab = t === 'makeup' ? 'makeup' : 'nails'; render(); };
  window.glFace = () => pickFile(async f => { try{ G[G.tab].face = await shrink(f, 1100); render(); }catch(e){ toast('Фото не принято: ' + plain(e)); } });
  window.glRef = () => pickFile(async f => { try{ G[G.tab].ref = await shrink(f, 900); render(); }catch(e){ toast('Фото не принято: ' + plain(e)); } });
  window.glRefDel = () => { G[G.tab].ref = ''; render(); };
  window.glSet = (k, v) => { const st = G[G.tab]; st[k] = v; if(st.ref){ st.ref = ''; toast('Убрала свой пример — беру выбранный вариант'); } render(); };
  window.glShape = v => { G.nails.shape = v; render(); };
  window.glLen = v => { G.nails.len = v; render(); };
  window.glInt = v => { G.makeup.int = v; render(); };
  window.glNote = v => { G[G.tab].note = String(v || '').slice(0, 140); };
  window.glBA = i => { const r = G[G.tab].res[i]; if(r){ r.before = !r.before; render(); } };

  function nailsPrompt(st){
    const d = NAILS.find(x => x[0] === st.design) || NAILS[0];
    const sh = SHAPES.find(x => x[0] === st.shape), ln = LENS.find(x => x[0] === st.len);
    const shape = st.shape === 'keep' ? (st.ref ? 'nail shape as in the reference photo' : 'keep the current natural nail shape') : sh[2] + ' nail shape';
    const len = st.len === 'keep' ? (st.ref ? 'length as in the reference photo' : 'keep the current nail length') : ln[2] + ' length';
    return 'Manicure try-on. Edit IMAGE 1, a photo of the client\'s hand: give her a fresh professional salon manicure. ' +
      'NAILS: ' + (st.ref ? 'the design from the reference photo' : d[3]) + '; ' + shape + '; ' + len + '. ' +
      'Gel polish with a smooth even coat, neat cuticles, polish only on the nails, the same number of fingers and nails, natural nail anatomy that follows the fingertips. ' +
      (st.note ? 'Client wish (in Russian): "' + st.note.replace(/"/g, '\'') + '". ' : '') +
      'Photorealistic close-up like a nail-salon portfolio photo. One single image, no collage, no text, no watermark.';
  }
  function makeupPrompt(st){
    const l = LOOKS.find(x => x[0] === st.look) || LOOKS[0];
    const it = INT.find(x => x[0] === st.int) || INT[1];
    return 'Makeup try-on. Edit IMAGE 1: apply a professional makeup look to this exact person. ' +
      'LOOK: ' + (st.ref ? 'the makeup from the reference photo' : l[2]) + '. INTENSITY: ' + it[2] + '. ' +
      'Adapt the placement to her own eye shape, brows, lips and face shape like a skilled makeup artist. ' +
      'Real makeup on real skin: visible skin texture, no airbrushing, no face slimming, no change to features, hair, clothes, background, pose or framing. ' +
      (st.note ? 'Client wish (in Russian): "' + st.note.replace(/"/g, '\'') + '". ' : '') +
      'Photorealistic beauty photo. One single image, no collage, no text, no watermark.';
  }
  const title = st => G.tab === 'nails'
    ? (st.ref ? 'Ваш пример' : (NAILS.find(x => x[0] === st.design) || NAILS[0])[1]) + (st.shape !== 'keep' ? ' · ' + SHAPES.find(x => x[0] === st.shape)[1].toLowerCase() : '')
    : (st.ref ? 'Ваш пример' : (LOOKS.find(x => x[0] === st.look) || LOOKS[0])[1]) + ' · ' + (INT.find(x => x[0] === st.int) || INT[1])[1].toLowerCase();

  window.glGo = async fresh => {
    const tab = G.tab, st = G[tab];
    if(!st.face) return toast('Сначала загрузите фото');
    if(st.busy) return;
    st.busy = true; render();
    const body = { face: st.face, mode: tab, prompt: tab === 'nails' ? nailsPrompt(st) : makeupPrompt(st), desc: title(st), cache: fresh ? 0 : 1 };
    if(st.ref) body.refs = [st.ref];
    try{
      const r = await (window.imgFetch || fetch)(API() + '/tryon', { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify(body) }, 110000);
      let j = {}; try{ j = await r.json(); }catch(e){}
      if(r.status === 401){ if(window.openAuth) openAuth('Войдите, чтобы примерять на себе'); throw 0; }
      if(r.status === 402) throw 0;   /* окно оплаты открывает общая обёртка запросов */
      if(!r.ok || !j.image) throw new Error((j.error || 'генератор не ответил') + (j.detail ? ' · ' + j.detail : ''));
      st.res.unshift({ src: 'data:' + (j.mime || 'image/png') + ';base64,' + j.image, face: st.face, t: title(st), before: false });
      st.res = st.res.slice(0, 8);
      if(window.lkGoal) try{ lkGoal(tab === 'nails' ? 'try_nails' : 'try_makeup'); }catch(e){}
    }catch(e){ if(e) toast(window.failTxt ? failTxt(e) : 'Не получилось: ' + plain(e)); }
    st.busy = false;
    if(G.tab === tab){ render(); const g = document.querySelector('#glBox .pt-res'); if(g && st.res.length) g.scrollIntoView({ behavior:'smooth', block:'start' }); }
  };

  window.openGlam = tab => { if(tab) G.tab = tab === 'makeup' ? 'makeup' : 'nails'; if(window.openPage) openPage('glamPage'); setTimeout(render, 60); };
  window.glRender = render;
  /* страницу могут открыть прямой ссылкой (#glamPage, #nails) или из меню — рисуем, как только она видна */
  const boot = () => { if(/glamPage/.test(location.hash) || document.querySelector('#glamPage.active-page')) render(); };
  setInterval(() => { const b = document.getElementById('glBox'); if(b && !b.firstChild && document.querySelector('#glamPage.active-page')) render(); }, 700);
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 300)); else setTimeout(boot, 300);
  addEventListener('hashchange', boot);
  addEventListener('storage', e => { if(e.key === 'looka_session') boot(); });
  setInterval(() => { const s = !!tok(); if(s !== window.__glSigned){ window.__glSigned = s; boot(); } }, 1500);
})();
