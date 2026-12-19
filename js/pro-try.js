/* ================= ПЛАТНЫЕ РАЗДЕЛЫ: «Примерка по ссылке» и «ИИ-фотосессия» =================
   Обе страницы — там, где человек видит себя. Это и есть то, за что платят:
   советы и схемы на сайте бесплатные, а картинка на вашем фото стоит денег (~7 ₽ генерация).
   Списание и лимиты решает воркер (/tryon): первая примерка бесплатно, дальше подбор
   из пакета или безлимит. Кончились — сервер отвечает 402, и общая обёртка запросов
   сама открывает окно оплаты с безлимитом (app-01.js, note). */
(function(){
  'use strict';
  const API = () => String((typeof LOOKA_API !== 'undefined' && LOOKA_API) || window.LOOKA_API || '').replace(/\/$/, '');
  const tok = () => { try{ return (JSON.parse(localStorage.getItem('looka_session') || 'null') || {}).token || ''; }catch(e){ return ''; } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const toast = t => { if(window.myToast) myToast(t); };
  const plain = e => window.errPlain ? errPlain(e) : String((e && e.message) || e);
  const myPhoto = () => { try{ return (typeof S !== 'undefined' && S && S.photo) || ''; }catch(e){ return ''; } };
  const pickFile = (accept, cb) => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept || 'image/*';
    i.onchange = () => { if(i.files && i.files[0]) cb(i.files[0]); }; i.click(); };
  const shrink = (f, max) => window.shrinkImage(f, max).then(d => (d && d.data) ? d.data : String(d).split(',').pop());
  const quota = () => (window.srvQuota && srvQuota() && window.quotaLine) ? quotaLine() : 'первая примерка — бесплатно';
  /* после входа страница перерисуется сама */
  const needLogin = why => '<div class="pt-login"><b>Сначала вход — 20 секунд</b><span>' + esc(why) + '</span>' +
    '<button type="button" class="btn primary" onclick="openAuth(\'Войдите, чтобы примерять на себе\')">Войти или создать аккаунт</button></div>';

  /* запрос генерации: общая точка для обеих страниц */
  async function gen(body){
    const r = await (window.imgFetch || fetch)(API() + '/tryon', { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify(body) }, 110000);
    let j = {}; try{ j = await r.json(); }catch(e){}
    if(r.status === 401) { const e = new Error(j.error || 'нужен вход'); e.login = true; throw e; }
    if(r.status === 402) { const e = new Error(j.error || 'подборы закончились'); e.pay = true; throw e; }
    if(r.ok && !j.image && /^https:\/\/([a-z0-9-]+\.)*polza\.ai\//.test(String(j.url || ''))) return j.url;
    if(!r.ok || !j.image){ const e = new Error((j.error || 'генератор не ответил') + (j.detail ? ' · ' + j.detail : '')); e.srv = !!j.error; throw e; }
    return 'data:' + (j.mime || 'image/png') + ';base64,' + j.image;
  }
  /* сохранить или поделиться: на телефоне — системное «Поделиться», иначе скачивание */
  window.ptShare = async (src, name) => {
    try{
      if(navigator.canShare){ const b = await (await fetch(src)).blob(); const f = new File([b], name, { type: b.type || 'image/png' });
        if(navigator.canShare({ files:[f] })){ await navigator.share({ files:[f], title:'LOOKA' }); return; } }
    }catch(e){ if(e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = src; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  };

  /* ========================= ПРИМЕРКА ПО ССЫЛКЕ ========================= */
  const T = { face:'', items:[], bg:'studio', busy:false, res:[], err:'', fail:'', adding:false };
  const BG = [
    ['studio','Студия','clean light-grey photo studio backdrop, soft even light'],
    ['street','Улица','city street on a bright day, soft natural light, shallow depth of field'],
    ['mirror','Зеркало','mirror selfie in a cozy bright fitting room, phone partly visible'],
    ['evening','Вечер','warm evening interior, restaurant lights bokeh, flattering light']
  ];
  function tlRender(){
    const box = document.getElementById('tlBox'); if(!box) return;
    const face = T.face || myPhoto();
    const signed = !!tok();
    box.innerHTML =
      '<div class="pt-steps">' +
      '<div class="pt-card"><div class="pt-n">1</div><h3>Ваше фото в полный рост</h3>' +
        (face ? '<div class="pt-face"><img src="data:image/jpeg;base64,' + face + '" alt="ваше фото"><button type="button" class="pt-chg" onclick="tlFace()">Другое фото</button></div>'
              : '<button type="button" class="pt-drop" onclick="tlFace()"><i>◉</i><b>Загрузить фото</b><span>в полный рост, прямо, при хорошем свете</span></button>') +
        '<p class="pt-tip">Фото нужно только на время примерки, LOOKA его не хранит.</p></div>' +
      '<div class="pt-card"><div class="pt-n">2</div><h3>Вещи или целый образ</h3>' +
        '<div class="pt-url"><input id="tlUrl" type="url" inputmode="url" placeholder="Ссылка на товар: wildberries.ru/catalog/…" onkeydown="if(event.key===\'Enter\')tlAdd()">' +
        '<button type="button" class="btn primary" onclick="tlAdd()"' + (T.adding ? ' disabled' : '') + '>' + (T.adding ? '…' : 'Добавить') + '</button></div>' +
        '<div class="pt-pics"><button type="button" onclick="tlShot()"><b>Скриншот вещи</b><span>одна вещь: с Ozon, из Pinterest, откуда угодно</span></button>' +
          '<button type="button" onclick="tlOutfit()"><b>Весь образ картинкой</b><span>подборка или лук целиком — наденем всё сразу</span></button></div>' +
        (T.err ? '<div class="pt-err">' + esc(T.err) + '</div>' : '') +
        '<div class="pt-items">' + T.items.map((it, i) => '<div class="pt-it"><img src="data:' + it.mime + ';base64,' + it.b64 + '" alt=""><span>' + esc(it.name || (it.kind === 'outfit' ? 'весь образ' : 'вещь ' + (i + 1))) + '</span><button type="button" onclick="tlDel(' + i + ')" aria-label="Убрать">✕</button></div>').join('') +
        (T.items.length < 3 && T.items.length ? '<div class="pt-it pt-more">+ ещё вещь: верх, низ, обувь</div>' : '') + '</div>' +
        '<div class="pt-shops">По ссылке — Wildberries, Lamoda, Pinterest и большинство магазинов. Ozon — по скриншоту: сам магазин не отдаёт фото по ссылке. Картинку можно и просто вставить: Ctrl + V.</div></div>' +
      '</div>' +
      '<div class="pt-card pt-go"><div class="pt-n">3</div><h3>Где показать</h3>' +
        '<div class="pt-bg">' + BG.map(b => '<button type="button" class="' + (T.bg === b[0] ? 'on' : '') + '" onclick="tlBg(\'' + b[0] + '\')">' + b[1] + '</button>').join('') + '</div>' +
        (signed ? '<button type="button" class="btn primary pt-big" onclick="tlGo()"' + ((!face || !T.items.length || T.busy) ? ' disabled' : '') + '>' +
            (T.busy ? 'Примеряю… 20–40 секунд' : '✦ Примерить на себе') + '</button><div class="pt-q">' + esc(quota()) + '</div>'
          : needLogin('Примерки сохраняются за аккаунтом, а первая — бесплатно.')) +
        (T.fail && !T.busy ? '<div class="pt-err pt-fail" role="alert"><b>Картинка не получилась</b><span>' + esc(T.fail) + '</span></div>' : '') +
      '</div>' +
      (T.busy ? '<div class="pt-wait"><i></i><span>Переношу вещи на ваше фото: цвет, ткань и длина — как на снимке товара</span></div>' : '') +
      (T.res.length ? '<div class="pt-res"><h3>Ваши примерки</h3><div class="pt-grid tl-grid">' + T.res.map((src, i) =>
          '<figure><img src="' + src + '" alt="примерка ' + (i + 1) + '"><figcaption>' +
          '<button type="button" onclick="ptShare(T_RES(' + i + '),\'looka-primerka-' + (i + 1) + '.png\')">Сохранить</button>' +
          (i === 0 ? '<button type="button" onclick="tlGo(1)">Ещё вариант</button>' : '') + '</figcaption></figure>').join('') + '</div>' +
          '<p class="pt-note">Это ориентир по цвету, длине и сочетанию — не замер. Размер сверяйте по таблице магазина: в «Помощниках» есть «Мой размер везде».</p></div>' : '');
  }
  window.T_RES = i => T.res[i];
  window.tlFace = () => pickFile('image/*', async f => { try{ T.face = await shrink(f, 1100); tlRender(); }catch(e){ toast('Фото не принято: ' + plain(e)); } });
  const addPic = async (f, kind) => {
    if(T.items.length >= 3) return toast('Уже три картинки — уберите одну');
    try{ const b = await shrink(f, kind ? 1200 : 900); T.items.push({ b64:b, mime:'image/jpeg', name:'', kind: kind || '' }); T.err = ''; tlRender(); }
    catch(e){ toast('Не вышло: ' + plain(e)); } };
  window.tlShot = () => pickFile('image/*', f => addPic(f));
  window.tlOutfit = () => pickFile('image/*', f => addPic(f, 'outfit'));
  /* скопировали картинку — вставляем прямо на страницу */
  document.addEventListener('paste', e => {
    const pg = document.getElementById('tryLinkPage'), box = document.getElementById('tlBox');
    if(!pg || !box || !box.offsetHeight || document.querySelector('#payOv.on')) return;
    const it = Array.prototype.find.call((e.clipboardData && e.clipboardData.items) || [], x => x.kind === 'file' && /^image\//.test(x.type));
    const f = it && it.getAsFile(); if(f){ e.preventDefault(); addPic(f); } });
  /* магазины отдают WebP и крупные файлы — приводим к обычному JPEG, чтобы нейросеть точно открыла */
  const toJpeg = (b64, mime) => new Promise(ok => {
    const im = new Image();
    im.onload = () => { try{ const k = Math.min(1, 1000 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
      ok({ b64: c.toDataURL('image/jpeg', .9).split(',')[1], mime:'image/jpeg' }); }catch(e){ ok({ b64, mime }); } };
    im.onerror = () => ok({ b64, mime });
    im.src = 'data:' + mime + ';base64,' + b64; });
  window.tlDel = i => { T.items.splice(i, 1); tlRender(); };
  window.tlBg = k => { T.bg = k; tlRender(); };
  window.tlAdd = async () => {
    const el = document.getElementById('tlUrl'); const u = (el && el.value || '').trim();
    if(!u) return toast('Вставьте ссылку на товар');
    if(T.items.length >= 3) return toast('Уже три вещи — уберите одну');
    T.adding = true; T.err = ''; tlRender();
    try{
      const r = await fetch(API() + '/img', { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify({ url: u }) });
      const j = await r.json().catch(() => ({}));
      if(!r.ok || !j.b64) throw new Error(j.error || 'не удалось взять фото по ссылке');
      const pic = await toJpeg(j.b64, j.mime || 'image/jpeg');
      T.items.push({ b64: pic.b64, mime: pic.mime, name: j.name || '' });
    }catch(e){ T.err = plain(e); }
    T.adding = false; tlRender();
  };
  /* ---- чтобы на картинке была клиентка, а не модель с фото товара ----
     Сервер находит лица и описывает вещи; лица моделей закрываем, лицо клиентки вырезаем крупно.
     Не вышло — примеряем как есть: подготовка не должна ломать примерку. */
  const asImg = b64 => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = 'data:image/jpeg;base64,' + b64; });
  const px = (b, im) => ({ y: b[0] / 1000 * im.height, x: b[1] / 1000 * im.width, h: (b[2] - b[0]) / 1000 * im.height, w: (b[3] - b[1]) / 1000 * im.width });
  async function hideFaces(b64, boxes){
    const im = await asImg(b64), c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    boxes.forEach(b => { const r = px(b, im);
      /* «лицо» во всю картинку — ошибка разметки: вещь не закрываем */
      if(r.w * r.h > im.width * im.height * .3) return;
      const d = g.getImageData(Math.max(0, r.x | 0), Math.max(0, r.y | 0), Math.max(1, r.w | 0), Math.max(1, r.h | 0)).data;
      let R = 0, G = 0, B = 0, n = 0; for(let i = 0; i < d.length; i += 64){ R += d[i]; G += d[i+1]; B += d[i+2]; n++; }
      g.fillStyle = 'rgb(' + [R, G, B].map(v => Math.round(v / n)).join(',') + ')';
      g.beginPath(); g.ellipse(r.x + r.w / 2, r.y + r.h / 2, r.w * .54, r.h * .54, 0, 0, 7); g.fill(); });
    return c.toDataURL('image/jpeg', .9).split(',')[1];
  }
  async function faceClose(b64, box){
    const im = await asImg(b64), r = px(box, im), k = Math.max(r.w, r.h) * 1.7;
    if(k < 40 || k > Math.max(im.width, im.height)) return '';
    const x = Math.max(0, Math.min(im.width - 1, r.x + r.w / 2 - k / 2)), y = Math.max(0, Math.min(im.height - 1, r.y + r.h / 2 - k / 2));
    const w = Math.min(k, im.width - x), h = Math.min(k, im.height - y), z = 640 / Math.max(w, h);
    const c = document.createElement('canvas'); c.width = Math.round(w * z); c.height = Math.round(h * z);
    c.getContext('2d').drawImage(im, x, y, w, h, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', .92).split(',')[1];
  }
  const PREP = { key:'', val:null };
  async function tryPrep(face, items){
    const key = [face].concat(items.map(x => x.b64)).map(v => v.length + v.slice(-60)).join('|');
    if(PREP.key === key) return PREP.val;
    try{
      const r = await window.imgFetch(API() + '/tryon/prep', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer ' + tok() },
        body: JSON.stringify({ face, refs: items.map(x => x.b64) }) }, 30000);
      const j = await r.json(); if(!r.ok || !Array.isArray(j.items)) return null;
      const refs = await Promise.all(items.map((x, i) => (j.items[i].faces || []).length ? hideFaces(x.b64, j.items[i].faces) : x.b64));
      const val = { refs, descs: j.items.map(x => x.desc || ''), closeup: j.client ? await faceClose(face, j.client).catch(() => '') : '' };
      PREP.key = key; PREP.val = val; return val;
    }catch(e){ return null; }
  }
  window.tlGo = async fresh => {
    const face = T.face || myPhoto();
    if(!face) return toast('Сначала ваше фото');
    if(!T.items.length) return toast('Добавьте хотя бы одну вещь');
    if(T.busy) return;
    T.busy = true; T.fail = ''; tlRender();
    const bg = (BG.find(b => b[0] === T.bg) || BG[0])[2];
    const pre = await tryPrep(face, T.items);
    const descs = pre ? pre.descs.map((d, i) => d ? 'IMAGE ' + (i + 2) + ': ' + d : '').filter(Boolean).join(' ') : '';
    const names = T.items.map(x => x.name).filter(Boolean).join('; ');
    const many = T.items.length > 1;
    const outfit = T.items.some(x => x.kind === 'outfit');
    const sets = T.items.map((x, i) => x.kind === 'outfit' ? 'IMAGE ' + (i + 2) : '').filter(Boolean).join(' and ');
    /* Запрос собран так, чтобы модель РЕДАКТИРОВАЛА ваше фото, а не рисовала нового человека:
       та же поза и ракурс, меняются только одежда и фон. Вещи — строго как на фото товара. */
    const prompt = 'Virtual try-on. Edit IMAGE 1: dress this exact person in the ' + (many ? T.items.length + ' garments' : 'garment') + ' from the product photo' + (many ? 's' : '') + (names ? ' (' + names + ')' : '') + '. ' +
      (outfit ? 'WHOLE OUTFIT: ' + sets + ' shows a complete look made of several items. Put on ALL of its wearable items together — every clothing layer, shoes, bag, jewellery and accessories; each item in its natural place. Do not skip layers; a vest or jacket goes open over the top. Ignore app buttons, prices and any other person in that picture. ' : '') +
      'GARMENTS: copy each item exactly — colour and shade, print and its scale, fabric texture and sheen, length, neckline, sleeves, buttons, zips and other details; fit it naturally to this body with realistic folds and drape, in the size that fits this person. ' +
      'Every detail stays where it is on the real item: heels, zips and fastenings at the back stay at the back and are not moved to the front; a logo or a decoration is never relocated, enlarged or duplicated. Shoes keep their exact toe shape, straps, heel shape and height, seen from the camera angle of this photo. ' +
      (descs ? 'WHAT THE ITEMS ARE — ' + descs + ' ' : '') +
      'If the items do not cover the whole body, add plain neutral basics and simple shoes that do not draw attention. Whatever the person wears where a new item goes is replaced by that item. ' +
      'PERSON: same face, expression, skin tone, hair, height, weight and body proportions as in IMAGE 1 — do not slim, lengthen the legs, enlarge or retouch. ' +
      'FRAME: one single full-body photo, head to toe in frame, the same pose and camera angle as IMAGE 1 where possible. Setting: ' + bg + '; lighting and shadows consistent with it. ' +
      'Looks like a real photo from a good camera. No collage, no split screen, no text, no logos, no watermark.';
    try{
      const src = await gen({ face, refs: pre ? pre.refs : T.items.map(x => x.b64), closeup: pre ? pre.closeup : '', kinds: T.items.map(x => x.kind || ''), desc: names || 'clothing items from the photos', prompt, cache: fresh ? 0 : 1 });
      T.res.unshift(src); T.res = T.res.slice(0, 6);
      if(window.lkGoal) try{ lkGoal('tryon_link'); }catch(e){}
    }catch(e){
      if(e.login && window.openAuth) openAuth('Войдите, чтобы примерять на себе');
      else if(!e.pay){
        /* всплывашка гаснет за секунды, а человек ждал полминуты — причину оставляем на странице */
        T.fail = plain(e) + (/подбор/i.test(plain(e)) ? '' : (e.srv ? ' Подбор за это не списан.' : ' Если подбор списался, он вернётся на счёт.'));
        window.__aiLeft = null;
      }
    }
    T.busy = false; tlRender();
    const g = document.querySelector(T.fail ? '#tlBox .pt-fail' : '#tlBox .pt-res'); if(g && T.fail) g.scrollIntoView({ behavior:'smooth', block:'center' });
    else if(g && T.res.length) g.scrollIntoView({ behavior:'smooth', block:'start' });
  };
  /* ========================= ОБРАЗ КАРТИНКОЙ ========================= */
  /* Раскладка вещей образа, как подборки в Pinterest. Рисуем только по нажатию: картинка стоит денег. */
  let picBusy = false;
  /* Кнопка под готовым образом у любого помощника. Вещи — строки или объекты {n} / {name, color}. */
  const cut = t => String(t == null ? '' : t).replace(/<[^>]*>/g, '').trim();
  const attr = t => cut(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  window.picBtn = (title, items) => {
    const list = (items || []).map(x => typeof x === 'string' ? x : (x && (x.n || [x.name, x.color].filter(Boolean).join(' '))) || '').map(cut).filter(Boolean);
    if(list.length < 2) return '';
    return '<div class="lk-wrap" data-t="' + attr(title || 'Образ') + '" data-n="' + attr(list.join('|')) + '">' +
      '<button type="button" class="btn ghost to-btn lk-go" onclick="outfitPic(this)">▦ Показать картинкой · 1 подбор</button>' +
      '<button type="button" class="lk-story" onclick="lookStory(this)">📲 Образ в сторис</button>' +
      '<button type="button" class="lk-own" onclick="lkOwn(this)">＋ Нашли вещи сами? Вставьте ссылки — нарисую из них</button>' +
      '<div class="lk-refs"></div><div class="lk-pic"></div></div>';
  };
  const wrapOf = btn => btn && btn.closest ? btn.closest('.lk-wrap') : null;
  const lookOf = w => ({ t: w.dataset.t, items: String(w.dataset.n || '').split('|').filter(Boolean).map(n => ({ n })) });
  window.outfitPic = btn => { const w = wrapOf(btn); if(w) drawPic(lookOf(w), w); };
  window.lookPic = (i, btn) => { const w = wrapOf(btn); const l = (window._lastLooks || [])[i]; if(w && l) drawPic(l, w); };

  /* ---- свои вещи по ссылке: настоящие фото товаров вместо нарисованных ---- */
  const OWN_MAX = 4;
  function ownRender(w){
    const box = w.querySelector('.lk-refs'); if(!box) return;
    const it = w._own || [];
    box.innerHTML = '<div class="lk-panel"><b>Настоящие вещи на картинке</b>' +
      '<span>Откройте вещь на Wildberries или Lamoda, скопируйте ссылку и вставьте сюда. Ozon ссылки не отдаёт — для него добавьте скриншот товара. До ' + OWN_MAX + ' вещей, остальное дорисую по описанию.</span>' +
      (it.length ? '<div class="lk-thumbs">' + it.map((x, i) => '<figure><img src="data:' + x.mime + ';base64,' + x.b64 + '" alt="Вещь ' + (i + 1) + '"><button type="button" aria-label="Убрать вещь" onclick="lkDel(this,' + i + ')">✕</button>' + (x.name ? '<figcaption>' + esc(x.name.slice(0, 60)) + '</figcaption>' : '') + '</figure>').join('') + '</div>' : '') +
      (it.length < OWN_MAX ? '<div class="lk-add"><input type="url" inputmode="url" placeholder="https://www.wildberries.ru/catalog/…" aria-label="Ссылка на вещь" onkeydown="if(event.key===\'Enter\')lkAdd(this)">' +
        '<button type="button" class="btn primary" onclick="lkAdd(this)">' + (w._adding ? 'Беру фото…' : 'Добавить') + '</button>' +
        '<button type="button" class="btn ghost" onclick="lkShot(this)">Скриншот</button></div>' : '') +
      (w._err ? '<div class="pt-err" role="alert">' + esc(w._err) + '</div>' : '') +
      (it.length ? '<button type="button" class="btn primary lk-draw" onclick="outfitPic(this)">▦ Нарисовать из этих вещей · 1 подбор</button>' : '') + '</div>';
  }
  window.lkOwn = btn => { const w = wrapOf(btn); if(!w) return; w._own = w._own || []; btn.style.display = 'none'; ownRender(w);
    const i = w.querySelector('.lk-add input'); if(i) try{ i.focus({ preventScroll:true }); }catch(e){} };
  window.lkDel = (btn, i) => { const w = wrapOf(btn); if(!w) return; w._own.splice(i, 1); ownRender(w); };
  window.lkAdd = async btn => {
    const w = wrapOf(btn); if(!w || w._adding) return;
    const inp = w.querySelector('.lk-add input'); const u = (inp && inp.value || '').trim();
    if(!/^https?:\/\//i.test(u)){ w._err = 'Вставьте ссылку целиком — она начинается с https://'; ownRender(w); return; }
    w._adding = true; w._err = ''; ownRender(w);
    try{
      const r = await fetch(API() + '/img', { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify({ url: u }) });
      const j = await r.json().catch(() => ({}));
      if(!r.ok || !j.b64) throw new Error(j.error || 'не удалось взять фото по ссылке');
      const pic = await toJpeg(j.b64, j.mime || 'image/jpeg');
      w._own.push({ b64: pic.b64, mime: pic.mime, name: j.name || '' });
    }catch(e){ w._err = plain(e).replace(/[.\s]+$/, '') + '. Можно добавить скриншот товара.'; }
    w._adding = false; ownRender(w);
  };
  window.lkShot = btn => { const w = wrapOf(btn); if(!w) return;
    pickFile('image/*', async f => { try{ const b = await shrink(f, 900); w._own.push({ b64: b, mime: 'image/jpeg', name: '' }); w._err = ''; }catch(e){ w._err = 'Фото не принято: ' + plain(e); } ownRender(w); }); };

  async function drawPic(l, w){
    if(!l || !w) return;
    if(picBusy) return toast('Уже рисую — подождите полминуты');
    if(!tok()) return window.openAuth && openAuth('Войдите, чтобы увидеть образ картинкой');
    const box = w.querySelector('.lk-pic'), go = w.querySelector('.lk-go'), draw = w.querySelector('.lk-draw');
    if(!box) return;
    const own = (w._own || []).slice(0, OWN_MAX);
    const btns = [go, draw].filter(Boolean), was = btns.map(b => b.textContent);
    picBusy = true; btns.forEach(b => { b.disabled = true; b.textContent = 'Рисую… 15–40 секунд'; });
    box.innerHTML = '<div class="pt-wait"><i></i><span>' + (own.length ? 'Раскладываю ваши вещи и дорисовываю остальное' : 'Раскладываю вещи образа на одной картинке') + '</span></div>';
    const man = typeof S !== 'undefined' && S && /муж/i.test(String(S.gender || ''));
    const real = own.length
      ? (own.length === 1 ? 'IMAGE 1 is a photo of a REAL product she chose' : 'IMAGES 1-' + own.length + ' are photos of REAL products she chose') +
        ': put exactly these garments into the collage as clean cut-outs — the same colour, fabric, cut, print and details, not similar ones. They replace the matching items from the list; draw only the remaining items. '
      : '';
    const prompt = 'Pinterest outfit board in the style of a Polyvore fashion collage, vertical 3:4, for one complete ' + (man ? "men's" : "women's") + ' look: ' +
      l.items.map(x => x.n).join('; ') + '. ' + real +
      'Layout like the most-saved Pinterest outfit collages: product cut-outs of DIFFERENT sizes in an artful asymmetric composition, the main piece (coat, dress or jacket) the largest, items slightly overlapping with soft natural drop shadows, generous breathing space, warm off-white or light cream background. ' +
      'Add 2-3 small styling accents that suit the mood of this look — sunglasses, delicate gold jewellery, a lipstick or perfume bottle — placed between the items, never covering them. ' +
      'Every listed item appears exactly once, whole and not cropped, as a realistic premium e-commerce product photo of modern, current-season fashion with true colours and rich fabric texture; cohesive colour story, editorial and expensive-looking. ' +
      'No people, no mannequins, no hangers, no text, no words, no prices, no brand logos, no watermark.';
    let ok = false;
    try{
      const src = await gen(Object.assign({ prompt, desc: l.t, board: true, cache: 1 }, own.length ? { refs: own.map(x => x.b64) } : {}));
      box.innerHTML = '';
      const fig = document.createElement('figure'), im = document.createElement('img'), cap = document.createElement('figcaption'), sv = document.createElement('button');
      im.src = src; im.alt = 'Образ: ' + l.t;
      im.onerror = () => { cap.textContent = 'Картинка готова, но браузер не смог её открыть. Обновите страницу и попробуйте ещё раз — подбор повторно не спишется.'; };
      sv.type = 'button'; sv.className = 'btn ghost'; sv.textContent = 'Сохранить'; sv.onclick = () => ptShare(src, 'looka-obraz.png');
      const sb = document.createElement('button'); sb.type = 'button'; sb.className = 'btn primary'; sb.textContent = '📲 В сторис'; sb.onclick = () => window.lookStory && lookStory(sb);
      cap.textContent = own.length ? 'Ваши вещи — с фото магазина, остальное нарисовано по описанию.' : 'Нарисовано по описанию: вещи в магазине могут немного отличаться.';
      fig.appendChild(im); fig.appendChild(cap); const fb = document.createElement('div'); fb.className = 'lk-fb'; fb.appendChild(sb); fb.appendChild(sv); fig.appendChild(fb); box.appendChild(fig);
      ok = true;
    }catch(e){
      box.innerHTML = '';
      if(e.login && window.openAuth) openAuth('Войдите, чтобы увидеть образ картинкой');
      else if(!e.pay) box.innerHTML = '<div class="pt-err pt-fail" role="alert"><b>Картинка не получилась</b><span>' + esc(plain(e)) + '</span></div>';
    }
    picBusy = false;
    btns.forEach((b, i) => { b.disabled = false; b.textContent = was[i]; });
    if(ok && go) go.style.display = 'none';
  }
  window.openTryLink = () => { if(window.openPage) openPage('tryLinkPage'); setTimeout(tlRender, 60); };
  window.tlRender = tlRender;

  /* ========================= ИИ-ФОТОСЕССИЯ ========================= */
  /* Фотосессия — новая сцена, поэтому сходство держим подробно: перечисляем, что именно
     должно совпасть, и запрещаем «улучшайзинг», от которого человек перестаёт быть собой. */
  const ID = 'Portrait session. IMAGE 1 shows the person — use it as the only identity reference and create a NEW photograph of exactly this person, not a lookalike. ' +
    'Must match IMAGE 1: face shape, eye shape and colour, eyebrows, nose, lips and smile, teeth, skin tone, freckles and moles, hairline and natural hair colour, age and body type. ' +
    'Hair may be styled for the scene but keeps its natural colour and roughly its length. Do not beautify, slim, de-age or change ethnicity; only light natural retouching. ' +
    'Real camera photograph: natural skin texture, correct anatomy and hands, sharp focus on the eyes, one single image, no text, no watermark, no frame. Scene: ';
  const PACKS = {
    avatar:{ t:'Аватарка', s:'для мессенджеров и соцсетей', c:'25,198,247', shots:[
      ['Студия, цветной фон','Head-and-shoulders portrait on a seamless saturated teal studio backdrop, soft beauty-dish light, slight smile, looking at the camera.'],
      ['Золотой час','Portrait outdoors at golden hour, warm backlight in the hair, soft bokeh of trees, relaxed natural smile.'],
      ['Чёрно-белый','Elegant black-and-white portrait, soft window light, calm confident look, timeless film grain.'],
      ['Журнальный','Fashion-editorial close portrait, minimal styling, sculpted soft light, muted beige background.'],
      ['Кафе','Candid portrait in a cozy bright café by the window, holding a cup, natural daylight.'],
      ['Ночной город','Portrait on a city street at night, neon and warm shop lights bokeh behind, cinematic colours.']]},
    cv:{ t:'Резюме и hh', s:'деловой портрет без фотографа', c:'124,240,178', shots:[
      ['Классика','Professional corporate headshot, light grey backdrop, wearing a tailored dark blazer over a plain top, soft even light, friendly confident expression.'],
      ['Офис','Business portrait in a modern bright office with blurred background, smart-casual outfit, natural light.'],
      ['Тёплый','Approachable business headshot, warm neutral backdrop, light knit top and blazer, gentle smile.'],
      ['Строгий','Executive portrait, deep navy backdrop, structured blazer, composed expression, studio light.'],
      ['Креативный','Portrait for a creative profession, textured plaster wall, stylish minimal outfit, natural light.'],
      ['Конференция','Speaker-style portrait at a conference venue, soft stage bokeh behind, smart outfit.']]},
    date:{ t:'Для знакомств', s:'живые фото без позы', c:'242,166,198', shots:[
      ['Прогулка','Candid half-body photo walking in a park in autumn sunlight, laughing naturally, casual stylish outfit.'],
      ['Кофе','Candid photo at a café table, chin resting on hand, soft daylight, warm tones.'],
      ['Море','Photo by the sea at sunset, wind in the hair, light summer outfit, joyful.'],
      ['Музей','Photo in an art gallery looking at a painting over the shoulder towards the camera, elegant casual outfit.'],
      ['Дома','Cozy photo at home on a sofa with a book and a blanket, warm lamp light, relaxed smile.'],
      ['Вечер','Evening photo at a rooftop terrace with city lights, stylish outfit, soft flash.']]},
    insta:{ t:'Для Instagram', s:'эстетика, как у блогеров', c:'199,157,242', shots:[
      ['Old money','Old-money aesthetic photo: cream knit, tailored trousers, sunlit European street, film colours.'],
      ['Минимализм','Minimal aesthetic portrait, all-white interior, linen outfit, soft diffused light.'],
      ['Плёнка','35mm film photo look, slight grain and warm cast, candid street moment.'],
      ['Y2K','Y2K aesthetic flash photo, glossy lips, metallic accessories, playful pose, night party light.'],
      ['Цветы','Portrait among blooming flowers in a garden, pastel colours, dreamy soft light.'],
      ['Зеркало','Stylish mirror selfie in a chic hotel room, outfit of the day, phone in hand.']]},
    ny:{ t:'Новогодняя', s:'зима, огни, праздник', c:'255,196,107', shots:[
      ['Огни','Portrait with warm Christmas fairy lights bokeh, cozy knit sweater, soft smile.'],
      ['Снег','Outdoor portrait in falling snow, elegant winter coat and scarf, snowflakes in the hair.'],
      ['Ёлка','Photo next to a decorated Christmas tree at home, festive outfit, warm golden light.'],
      ['Бал','Glamorous New Year party portrait in a sparkling evening dress, champagne glass, bokeh.'],
      ['Каток','Photo at an outdoor ice rink at night with garlands, cosy hat and mittens, joyful.'],
      ['Какао','Close portrait holding a mug of cocoa by a frosty window, soft morning light.']]}
  };
  const F = { face:'', pack:'avatar', out:[], busy:false, stop:false, paywall:false, ran:{} };
  function shRender(){
    const box = document.getElementById('psBox'); if(!box) return;
    const face = F.face || myPhoto();
    const P = PACKS[F.pack];
    const signed = !!tok();
    const n = P.shots.length;
    box.innerHTML =
      '<div class="pt-steps">' +
      '<div class="pt-card"><div class="pt-n">1</div><h3>Одно селфи</h3>' +
        (face ? '<div class="pt-face sq"><img src="data:image/jpeg;base64,' + face + '" alt="ваше селфи"><button type="button" class="pt-chg" onclick="shFace()">Другое фото</button></div>'
              : '<button type="button" class="pt-drop" onclick="shFace()"><i>✦</i><b>Загрузить селфи</b><span>лицо крупно, без очков и фильтров, ровный свет</span></button>') +
        '<p class="pt-tip">Чем чётче лицо, тем больше похоже. Фото не хранится.</p></div>' +
      '<div class="pt-card"><div class="pt-n">2</div><h3>Тема фотосессии</h3><div class="sh-packs">' +
        Object.keys(PACKS).map(k => { const p = PACKS[k]; return '<button type="button" class="sh-pk' + (F.pack === k ? ' on' : '') + '" style="--c:' + p.c + '" onclick="shPack(\'' + k + '\')"><b>' + p.t + '</b><span>' + p.s + '</span></button>'; }).join('') +
      '</div></div></div>' +
      '<div class="pt-card pt-go"><div class="pt-n">3</div><h3>' + n + ' кадров: ' + P.shots.map(x => x[0]).join(' · ') + '</h3>' +
        (signed ? '<button type="button" class="btn primary pt-big" onclick="' + (F.busy ? 'shStop()' : 'shGo()') + '"' + (!face ? ' disabled' : '') + '>' +
            (F.busy ? 'Остановить' : '✦ Создать фотосессию') + '</button><div class="pt-q">' + n + ' фото = ' + n + ' подборов · или по безлимиту · ' + esc(quota()) + '</div>'
          : needLogin('Первый кадр — бесплатно, чтобы вы увидели качество.')) +
      '</div>' +
      (F.out.length ? '<div class="pt-res"><h3>Ваша фотосессия</h3><div class="pt-grid ps-grid">' + F.out.map((o, i) =>
          '<figure class="' + (o.src ? '' : o.err === 'lock' ? 'err lock' : o.err ? 'err' : 'load') + '">' +
          (o.src ? '<img src="' + o.src + '" alt="' + esc(o.t) + '">'
            : o.err === 'lock' ? '<div class="sh-e"><i>🔒</i><b>' + esc(o.t) + '</b><span>откроется с пакетом или безлимитом</span><button type="button" onclick="shOne(' + i + ')">Открыть кадр</button></div>'
            : o.err ? '<div class="sh-e"><b>' + esc(o.t) + '</b><span>' + esc(o.err) + '</span><button type="button" onclick="shOne(' + i + ')">' + (o.err === 'остановлено' || o.err === 'ждёт повтора' ? 'Создать' : 'Повторить') + '</button></div>'
            : '<div class="sh-l"><i></i><span>' + esc(o.t) + '</span></div>') +
          (o.src ? '<figcaption><b>' + esc(o.t) + '</b><button type="button" onclick="ptShare(SH_SRC(' + i + '),\'looka-photo-' + (i + 1) + '.png\')">Сохранить</button></figcaption>' : '') + '</figure>').join('') + '</div>' +
          (F.netErr && !F.busy ? '<div class="sh-pay sh-net"><b>Связь прервалась — остальные кадры не тратились</b><span>' + esc(F.netErr) + '</span><button type="button" class="btn primary" onclick="shGo()">Повторить фотосессию</button></div>' : '') +
          (F.paywall ? '<div class="sh-pay"><b>Понравилось? Остальные кадры — с пакетом или безлимитом</b><span>Безлимит 990 ₽ на 30 дней: до 10 фото в день, любые темы, примерки вещей по ссылке.</span>' +
            '<button type="button" class="btn primary" onclick="pickPlan(\'unlim\');openPay()">∞ Взять безлимит</button><button type="button" class="btn ghost" onclick="pickPlan(\'big\');openPay()">Пакет 30 подборов · 690 ₽</button></div>' : '') +
          '</div>' : '');
  }
  window.SH_SRC = i => (F.out[i] || {}).src;
  window.shFace = () => pickFile('image/*', async f => { try{ F.face = await shrink(f, 1000); shRender(); }catch(e){ toast('Фото не принято: ' + plain(e)); } });
  window.shPack = k => { if(F.busy) return; F.pack = k; shRender(); };
  window.shStop = () => { F.stop = true; toast('Остановлю после текущего кадра'); };
  async function one(i){
    const face = F.face || myPhoto(); const o = F.out[i]; if(!o) return false;
    o.err = ''; o.src = ''; shRender();
    try{
      o.src = await gen({ face, prompt: ID + o.p, desc: o.t, cache: F.fresh ? 0 : 1 });
      return true;
    }catch(e){
      if(e.pay){ F.paywall = true; F.stop = true; o.err = 'lock'; }
      else if(e.login){ F.stop = true; o.err = 'нужен вход'; if(window.openAuth) openAuth('Войдите, чтобы сделать фотосессию'); }
      else { o.err = plain(e);
        /* нет связи или ИИ лёг — остальные кадры упадут так же: останавливаемся после первого */
        if(/связаться|интернет|перегруж|оборвал|лимит/i.test(o.err)){ F.stop = true; F.netErr = o.err; } }
      return false;
    }finally{ shRender(); }
  }
  window.shOne = async i => { if(F.busy) return; F.busy = true; F.stop = false; F.paywall = false; await one(i); F.busy = false; shRender(); };
  window.shGo = async () => {
    const face = F.face || myPhoto(); if(!face) return toast('Сначала селфи');
    if(F.busy) return;
    const P = PACKS[F.pack];
    F.out = P.shots.map(s => ({ t: s[0], p: s[1], src:'', err:'' }));
    /* та же тема второй раз — новые кадры, а не сохранённые */
    const fk = F.pack + ':' + face.length + ':' + face.slice(-24);
    F.fresh = !!F.ran[fk]; F.ran[fk] = 1;
    F.busy = true; F.stop = false; F.paywall = false; F.netErr = ''; shRender();
    const g = document.querySelector('#psBox .pt-res'); if(g) g.scrollIntoView({ behavior:'smooth', block:'start' });
    for(let i = 0; i < F.out.length; i++){
      if(F.stop){ F.out.slice(i).forEach(o => { if(!o.src && !o.err) o.err = F.paywall ? 'lock' : (F.netErr ? 'ждёт повтора' : 'остановлено'); }); break; }
      await one(i);
    }
    F.busy = false; shRender();
    if(window.lkGoal) try{ lkGoal('photoshoot'); }catch(e){}
  };
  window.openShoot = () => { if(window.openPage) openPage('shootPage'); setTimeout(shRender, 60); };
  window.shRender = shRender;

  /* прямые ссылки #tryLinkPage / #shootPage и возврат на страницу после входа */
  const boot = () => { if(/tryLinkPage/.test(location.hash)) tlRender(); if(/shootPage/.test(location.hash)) shRender(); };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 300)); else setTimeout(boot, 300);
  addEventListener('hashchange', boot);
  /* вошли в аккаунт — кнопки «Войти» на этих страницах меняются на «Примерить» */
  addEventListener('storage', e => { if(e.key === 'looka_session') boot(); });
  setInterval(() => { const s = !!tok(); if(s !== window.__ptSigned){ window.__ptSigned = s; boot(); } }, 1500);
})();

/* ================= «Довольны результатом?» после бесплатной попытки =================
   Бесплатная попытка засчитывается, только если результат понравился. Не понравился —
   выбираете причину, и попытка возвращается. Решает сервер (/ai/unhappy): только бесплатные,
   в течение 15 минут, не больше двух раз в месяц на аккаунт и на сеть. Причина уходит
   владелице в Telegram — так видно, что улучшать. */
(function(){
  'use strict';
  const API = () => String((typeof LOOKA_API !== 'undefined' && LOOKA_API) || window.LOOKA_API || '').replace(/\/$/, '');
  const WHY = {
    try: [['face','Не похоже на меня'],['item','Вещь не та'],['quality','Плохое качество'],['other','Другое']],
    glam:[['face','Не похоже на меня'],['item','Не тот дизайн или образ'],['quality','Плохое качество'],['other','Другое']],
    ai:  [['advice','Совет не подошёл'],['quality','Ответ слабый'],['other','Другое']]
  };
  let cur = null, hideT = 0;
  const close = () => { const b = document.getElementById('fbAsk'); if(b) b.classList.remove('on'); cur = null; clearTimeout(hideT); };
  function draw(html){
    let b = document.getElementById('fbAsk');
    if(!b){ b = document.createElement('div'); b.id = 'fbAsk'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Оценка результата'); document.body.appendChild(b); }
    b.innerHTML = '<button type="button" class="fb-x" aria-label="Закрыть" onclick="lkFreeClose()">✕</button>' + html;
    b.classList.add('on');
    clearTimeout(hideT); hideT = setTimeout(close, 90000);
  }
  window.lkFreeClose = close;
  window.lkFreeAsk = (rid, kind) => {
    if(!rid) return;
    cur = { rid, kind: kind === 'try' ? 'try' : 'ai' };
    draw('<div class="fb-t"><b>Это была бесплатная попытка</b><span>Довольны результатом? Если нет — вернём попытку.</span></div>' +
      '<div class="fb-btns"><button type="button" class="fb-yes" onclick="lkFreeYes()">Да, нравится ✦</button>' +
      '<button type="button" class="fb-no" onclick="lkFreeNo()">Нет, не то</button></div>');
  };
  window.lkFreeYes = () => { close(); if(window.myToast) myToast('Спасибо! Рада, что понравилось ✦'); };
  window.lkFreeNo = () => {
    if(!cur) return;
    draw('<div class="fb-t"><b>Что не так?</b><span>Попытка вернётся, а мы поймём, что улучшить.</span></div>' +
      '<div class="fb-why">' + (cur.kind === 'try' && document.querySelector('#glamPage.active-page') ? WHY.glam : WHY[cur.kind]).map(w => '<button type="button" onclick="lkFreeBack(\'' + w[0] + '\')">' + w[1] + '</button>').join('') + '</div>');
  };
  window.lkFreeBack = async why => {
    if(!cur) return;
    const c = cur; cur = null;
    let tok = ''; try{ tok = (JSON.parse(localStorage.getItem('looka_session') || 'null') || {}).token || ''; }catch(e){}
    let ok = false, msg = '';
    try{
      const r = await fetch(API() + '/ai/unhappy', { method:'POST', headers: Object.assign({ 'Content-Type':'application/json' }, tok ? { Authorization:'Bearer ' + tok } : {}), body: JSON.stringify({ rid: c.rid, why }) });
      const j = await r.json().catch(() => ({}));
      ok = r.ok && j.ok; msg = j.error || '';
      if(ok){
        /* возвращаем и счётчики в браузере, чтобы цифры на экране совпали с сервером */
        if(c.kind === 'ai'){ try{ if(typeof freeLeft !== 'undefined' && freeLeft < 100 && window.setFree) setFree(Math.min(5, freeLeft + 1)); }catch(e){} }
        else { try{ const n = +localStorage.getItem('looka_tries') || 0; if(n > 0) localStorage.setItem('looka_tries', String(n - 1)); }catch(e){} }
        msg = 'Попытка вернулась ✓ ' + (c.kind === 'try' ? 'Попробуйте другое фото: ровный свет, лицо и фигура целиком.' : 'Попробуйте уточнить повод или бюджет.');
      }
    }catch(e){ msg = 'нет связи — попытка пока не вернулась'; }
    draw('<div class="fb-t ' + (ok ? 'ok' : 'no') + '"><b>' + (ok ? 'Готово' : 'Не получилось') + '</b><span>' + String(msg).replace(/[<>&]/g, '') + '</span></div>');
    clearTimeout(hideT); hideT = setTimeout(close, 6000);
  };
})();

/* ===================================================================
   КАРТОЧКИ ДЛЯ СТОРИС 1080×1920 — любой результат одним красивым кадром.
   storyOpen({kind, kicker, title, color, score, sub, lines:[[mark,text]], photos:[src], labels:[], cta, hash})
   Важное держим между 250 и 1600 px: сверху и снизу сторис закрыты интерфейсом.
   =================================================================== */
(function(){
  const W = 1080, H = 1920, P = 90;
  const UNB = "Unbounded, 'Golos Text', Arial, sans-serif", MAN = "Manrope, 'Golos Text', Arial, sans-serif";
  const goal = g => { try{ if(window.lkGoal) lkGoal(g); }catch(e){} };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' })[c]);
  const ST = { url:'', blob:null, file:null, o:null };
  const load = src => new Promise(res => { if(!src) return res(null); const i = new Image();
    if(!/^(data|blob):/.test(src)) i.crossOrigin = 'anonymous';
    i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });

  async function draw(o, withPhotos){
    try{ if(document.fonts && document.fonts.load) await Promise.race([
      Promise.all(['800 80px Unbounded', '700 40px Manrope', '500 36px Manrope'].map(f => document.fonts.load(f, 'LOOKA Брать').catch(() => 0))),
      new Promise(z => setTimeout(z, 3000)) ]); }catch(e){}
    const ims = withPhotos ? (await Promise.all((o.photos || []).slice(0, 2).map(load))).filter(Boolean) : [];
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d');
    const lin = (x0, x1, cs) => { const g = x.createLinearGradient(x0, 0, x1, 0); cs.forEach((c, i) => g.addColorStop(i / (cs.length - 1), c)); return g; };
    const vg = (y0, y1, stops) => { const g = x.createLinearGradient(0, y0, 0, y1); stops.forEach(s => g.addColorStop(s[0], s[1])); return g; };
    const glow = (cx, cy, rad, hex, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad); g.addColorStop(0, hex); g.addColorStop(1, hex + '00');
      x.globalAlpha = a; x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalAlpha = 1; };
    const rr = (a, b, w, h, q) => { x.beginPath(); x.moveTo(a + q, b); x.arcTo(a + w, b, a + w, b + h, q); x.arcTo(a + w, b + h, a, b + h, q); x.arcTo(a, b + h, a, b, q); x.arcTo(a, b, a + w, b, q); x.closePath(); };
    const wrap = (t, max, lines) => { const out = []; let cur = '';
      String(t || '').split(/\s+/).forEach(w => { const n = cur ? cur + ' ' + w : w; if(x.measureText(n).width > max && cur){ out.push(cur); cur = w; } else cur = n; });
      if(cur) out.push(cur);
      /* предлог или союз не оставляем в конце строки */
      for(let i = 0; i < out.length - 1; i++){ const m = out[i].match(/^(.*)\s(\S{1,2})$/); if(m){ out[i] = m[1]; out[i + 1] = m[2] + ' ' + out[i + 1]; } }
      if(out.length > lines){ out.length = lines; let l = out[lines - 1]; while(x.measureText(l + '…').width > max && l.length > 3) l = l.slice(0, -1); out[lines - 1] = l.replace(/[\s,.;:—-]+$/, '') + '…'; }
      return out; };
    const cover = (i, a, b, w, h) => { x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip();
      const k = Math.max(w / i.width, h / i.height), iw = i.width * k, ih = i.height * k;
      x.drawImage(i, a + (w - iw) / 2, b, iw, ih); x.restore(); };
    const pill = (t, a, b, font, bgc, fg, padX, hgt, right) => { x.font = font; const tw = x.measureText(t).width, w = tw + padX * 2;
      const left = right ? a - w : a; rr(left, b, w, hgt, hgt / 2); x.fillStyle = bgc; x.fill();
      x.fillStyle = fg; x.textAlign = 'left'; x.fillText(t, left + padX, b + hgt * .66); return w; };

    /* фон: фото на весь кадр или фирменный градиент */
    if(ims.length === 1) cover(ims[0], 0, 0, W, H);
    else if(ims.length === 2){ cover(ims[0], 0, 0, W / 2 - 4, H); cover(ims[1], W / 2 + 4, 0, W / 2 - 4, H); x.fillStyle = '#fff'; x.fillRect(W / 2 - 4, 0, 8, H); }
    else { const bg = x.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#6A2BEA'); bg.addColorStop(.45, '#2B1270'); bg.addColorStop(1, '#0B4F80');
      x.fillStyle = bg; x.fillRect(0, 0, W, H); glow(W, 200, 900, '#FF2E9A', .55); glow(0, H, 900, '#00E5FF', .35); glow(W * .5, 900, 600, o.color || '#C79DF2', .2);
      x.globalAlpha = .08; x.fillStyle = '#fff'; x.font = '800 900px ' + UNB; x.textAlign = 'center'; x.fillText('✦', W / 2, 1150); x.globalAlpha = 1; }
    if(ims.length){
      x.fillStyle = vg(0, 380, [[0, 'rgba(10,6,28,.6)'], [1, 'rgba(10,6,28,0)']]); x.fillRect(0, 0, W, 380);
    }

    /* верх: логотип и подпись */
    x.textBaseline = 'alphabetic';
    rr(P - 6, 130, 250, 84, 42); x.fillStyle = 'rgba(255,255,255,.16)'; x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.35)'; x.stroke();
    x.textAlign = 'left'; x.font = '800 44px ' + UNB; x.fillStyle = '#fff'; x.fillText('LOO', P + 26, 188);
    const lw = x.measureText('LOO').width; x.fillStyle = '#7FE6FF'; x.fillText('KA', P + 26 + lw, 188);
    if(o.kicker) pill(o.kicker, W - P + 6, 138, '700 30px ' + MAN, 'rgba(255,255,255,.92)', '#1B1238', 28, 68, true);
    if(ims.length === 2 && o.labels){ ['l', 'r'].forEach((s, k) => { if(o.labels[k]) pill(o.labels[k], k ? W / 2 + 34 : 34, 250, '800 34px ' + MAN, k ? (o.color || '#7FE6FF') : 'rgba(255,255,255,.92)', '#1B1238', 30, 70); }); }

    /* низ: считаем высоту блока и ставим его над кнопкой */
    const CW = W - P * 2, hasScore = o.score != null && o.score !== '';
    x.font = '800 104px ' + UNB; let tfs = 104;
    while(tfs > 56){ x.font = '800 ' + tfs + 'px ' + UNB; const tl0 = wrap(o.title, CW, 9); if(tl0.length <= 2 && tl0.every(l => x.measureText(l).width <= CW)) break; tfs -= 4; }
    const tl = wrap(o.title, CW, 2);
    x.font = '600 40px ' + MAN; const sl = o.sub ? wrap(o.sub, CW, 3) : [];
    x.font = '500 38px ' + MAN; const LL = (o.lines || []).slice(0, 4).map(li => [li[0], wrap(li[1], CW - 66, 2)]);
    const chipH = hasScore ? 96 : 0;
    const linesH = l => l.reduce((s, li) => s + li[1].length * 48 + 18, 0);
    let use = LL.slice(), hTot;
    const calc = () => (chipH ? chipH + 28 : 0) + tl.length * tfs * 1.04 + (sl.length ? 18 + sl.length * 52 : 0) + (use.length ? 34 + linesH(use) : 0);
    hTot = calc(); while(hTot > 1460 - 560 && use.length){ use.pop(); hTot = calc(); }
    let y = ims.length ? 1470 - hTot : Math.max(420, (380 + 1470 - hTot) / 2);

    if(ims.length){ const y0 = Math.max(300, y - 380);
      x.fillStyle = vg(y0, H, [[0, 'rgba(14,8,40,0)'], [.3, 'rgba(14,8,40,.72)'], [.5, 'rgba(14,8,40,.9)'], [1, 'rgba(14,8,40,.97)']]); x.fillRect(0, y0, W, H - y0);
      /* надписи сверху снова поверх затемнения */
    }
    if(hasScore){
      x.font = '800 50px ' + UNB; const st = o.score + ' / 10', sw = x.measureText(st).width;
      rr(P, y, sw + 200, chipH, chipH / 2); x.fillStyle = o.color || '#7FE6FF'; x.fill();
      x.fillStyle = '#1B1238'; x.textAlign = 'left'; x.font = '700 30px ' + MAN; x.fillText('оценка', P + 34, y + 60);
      x.font = '800 50px ' + UNB; x.fillText(st, P + 160, y + 66);
      y += chipH + 28;
    }
    x.textAlign = 'left'; x.font = '800 ' + tfs + 'px ' + UNB;
    tl.forEach((l, i) => { x.fillStyle = i === 0 && o.color && !hasScore ? lin(P, P + x.measureText(l).width + 1, [o.color, '#FFFFFF']) : (hasScore && o.color ? o.color : '#fff');
      x.fillText(l, P, y + tfs * .86 + i * tfs * 1.04); });
    y += tl.length * tfs * 1.04;
    if(sl.length){ y += 18; x.font = '600 40px ' + MAN; x.fillStyle = '#FFFFFF'; sl.forEach(l => { y += 52; x.fillText(l, P, y - 10); }); }
    if(use.length){ y += 34;
      rr(P - 2, y - 14, CW + 4, linesH(use) + 14, 26); x.fillStyle = 'rgba(255,255,255,.1)'; x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.2)'; x.stroke();
      use.forEach(li => { const mk = li[0];
        x.fillStyle = mk === '✕' ? '#FF8FA8' : mk === '!' ? '#FFC768' : mk === '✦' ? '#7FE6FF' : '#5BEFA7'; x.font = '800 38px ' + MAN; x.fillText(mk, P + 24, y + 38);
        x.font = '500 38px ' + MAN; x.fillStyle = '#fff'; li[1].forEach((l, i) => x.fillText(l, P + 72, y + 38 + i * 48)); y += li[1].length * 48 + 18; });
    }

    /* кнопка-призыв */
    rr(P, 1512, CW, 100, 50); x.fillStyle = lin(P, W - P, ['#FF3EA5', '#8A5BFF', '#19C6F7']); x.fill();
    const ct = o.cta || 'А вам? lookastyle.ru';
    x.textAlign = 'center'; let cfs = 36; x.font = '700 ' + cfs + 'px ' + UNB; while(x.measureText(ct).width > CW - 80 && cfs > 24){ cfs -= 2; x.font = '700 ' + cfs + 'px ' + UNB; }
    x.fillStyle = '#fff'; x.fillText(ct, W / 2, 1574);
    return cv;
  }
  const blobOf = cv => new Promise((res, rej) => { try{ cv.toBlob(b => b ? res(b) : rej(new Error('blob')), 'image/png'); }catch(e){ rej(e); } });

  function ov(){
    let el = document.getElementById('stOv');
    if(!el){ el = document.createElement('div'); el.id = 'stOv'; el.className = 'st-ov';
      el.onclick = e => { if(e.target === el) window.storyClose(); };
      document.body.appendChild(el); }
    return el;
  }
  const link = o => 'https://lookastyle.ru/style/?utm_source=story&utm_medium=' + encodeURIComponent(o.kind || 'card') + (o.hash ? '#' + o.hash : '');
  const inApp = () => /; wv\)/.test(navigator.userAgent);
  function paint(state){
    const o = ST.o || {}, el = ov();
    el.innerHTML = '<div class="st-box" role="dialog" aria-modal="true" aria-label="Карточка для сторис"><button type="button" class="st-x" onclick="storyClose()" aria-label="Закрыть">✕</button>' +
      '<div class="st-pic">' + (ST.url ? '<img src="' + ST.url + '" alt="Карточка для сторис">' : '<span>' + (state === 'err' ? 'Не получилось нарисовать карточку' : 'Рисую карточку…') + '</span>') + '</div>' +
      '<div class="st-side"><b>Карточка для сторис</b><span>' + (inApp() ? 'Нажмите и удерживайте картинку, чтобы сохранить, или сделайте скриншот.' : 'Выложите в сторис или отправьте подруге. Ссылка на сайт уже на карточке.') + '</span>' +
      (ST.url ? (ST.file ? '<button type="button" class="btn primary" onclick="storyShare()">Поделиться</button>' : '') +
        '<button type="button" class="btn ' + (ST.file ? 'ghost' : 'primary') + '" onclick="storySave()">Скачать картинку</button>' : '') +
      '<button type="button" class="btn ghost" onclick="storyLink()">Скопировать ссылку</button></div></div>';
  }
  window.storyOpen = async o => {
    ST.o = o; if(ST.url) URL.revokeObjectURL(ST.url); ST.url = ''; ST.file = null; ST.blob = null;
    const el = ov(); el.classList.add('on'); document.body.classList.add('st-open'); paint('busy');
    let blob = null;
    try{ blob = await blobOf(await draw(o, true)); }catch(e){ try{ blob = await blobOf(await draw(o, false)); }catch(e2){} }
    if(ST.o !== o) return;
    if(!blob){ paint('err'); return; }
    ST.blob = blob; ST.url = URL.createObjectURL(blob);
    try{ const f = new File([blob], 'LOOKA-' + (o.kind || 'card') + '.png', { type:'image/png' });
      if(navigator.share && navigator.canShare && navigator.canShare({ files:[f] })) ST.file = f; }catch(e){}
    paint('ok'); goal('story_' + (o.kind || 'card'));
  };
  window.storyClose = () => { const el = document.getElementById('stOv'); if(el) el.classList.remove('on'); document.body.classList.remove('st-open'); };
  window.storySave = () => { if(!ST.url) return; const a = document.createElement('a'); a.href = ST.url; a.download = 'LOOKA-' + ((ST.o || {}).kind || 'card') + '.png';
    document.body.appendChild(a); a.click(); a.remove(); goal('story_save'); };
  window.storyShare = async () => { if(!ST.file) return;
    try{ await navigator.share({ files:[ST.file], text:((ST.o || {}).text || 'Смотрите, что мне подсказала LOOKA') + ' ' + link(ST.o || {}) }); goal('story_share'); }
    catch(e){ if(!e || e.name !== 'AbortError') window.storySave(); } };
  window.storyLink = async () => { const u = link(ST.o || {}); let ok = false;
    try{ await navigator.clipboard.writeText(u); ok = true; }catch(e){}
    if(window.myToast) myToast(ok ? 'Ссылка скопирована' : u); };

  /* образ: из блока картинки (.lk-wrap) — берём нарисованную картинку, если она уже есть */
  window.lookStory = btn => {
    const w = btn && btn.closest ? btn.closest('.lk-wrap') : null; if(!w) return;
    const im = w.querySelector('.lk-pic img'), items = String(w.dataset.n || '').split('|').filter(Boolean);
    storyOpen({ kind:'look', kicker:'мой образ от ИИ-стилиста', title: w.dataset.t || 'Мой образ', color:'#FF7AC6',
      photos: im ? [im.src] : [], lines: items.slice(0, im ? 4 : 6).map(n => ['✦', n]),
      cta:'Собрать свой образ: lookastyle.ru', hash:'', text:'Мой образ: ' + (w.dataset.t || '') + '. Соберите свой —' });
  };

  /* челлендж «7 дней без сравнения»: бот в конце даёт ссылку lookastyle.ru/#ch7-<сколько сделано> — рисуем карточку */
  window.chStory = n => {
    n = Math.max(0, Math.min(7, Number(n) || 0));
    storyOpen({ kind:'challenge', kicker: n ? n + ' из 7 заданий' : 'челлендж пройден', title:'7 дней без сравнения', color:'#7CF0B2',
      sub:'Я сравнивала себя только с собой — вчерашней. И мне понравилось.',
      lines:[['✓', 'Нашла три вещи, которые мне в себе нравятся'], ['✓', 'Надела вещь «на особый случай»'], ['✓', 'Почистила ленту от чужих идеалов'], ['✓', 'Составила список: что идёт мне']],
      cta:'Попробуй: lookastyle.ru', hash:'challenge', text:'Я прошла челлендж «7 дней без сравнения» от LOOKA. Попробуй тоже —' });
  };
  const chm = location.hash.match(/^#ch7-([0-7])$/);
  if(chm) setTimeout(() => { try{ history.replaceState(null, '', location.pathname + location.search); }catch(e){} chStory(chm[1]); }, 1200);
  /* ссылка из сторис: lookastyle.ru/#challenge — к кнопке челленджа */
  if(location.hash === '#challenge') setTimeout(() => { const c = document.getElementById('chCta'); if(c) c.scrollIntoView({ block:'center', behavior:'smooth' }); }, 1500);
})();
