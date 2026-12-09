/* ================= «Проверка вещи до заказа»: брать или ширпотреб =================
   Девушки устали от «китайского ширпотреба» с маркетплейсов. Этот раздел отвечает на главный
   вопрос перед заказом: стоит ли брать именно эту вещь.
   1) Ссылка (WB, Lamoda, Маркет, сайт бренда) → воркер /item бесплатно достаёт факты:
      бренд, состав, страна, оценка, «маломерит/большемерит», жалобы из отзывов.
      Ozon и закрытые магазины — 1–3 скриншота карточки, факты с них прочитает ИИ.
   2) Вердикт ИИ — «Брать / Подумать / Не брать» с причинами — стоит 1 подбор (через /ai,
      списание и пейволл решает сервер). Судим по составу, отзывам и фото, а не по стране.
   Только ES2018: сайт открывают и на старых телефонах. */
(function(){
  'use strict';
  var API = function(){ return String((typeof LOOKA_API !== 'undefined' && LOOKA_API) || window.LOOKA_API || '').replace(/\/$/, ''); };
  var esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); };
  var toast = function(t){ if(window.myToast) myToast(t); };
  var signed = function(){ return !!(window.srvQuota && srvQuota()); };
  var C = { url:'', shots:[], facts:null, factsErr:'', loading:'', res:null, err:null, price:'', wears:'' };

  var pickFile = function(cb){ var i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = true;
    i.onchange = function(){ if(i.files) cb([].slice.call(i.files)); }; i.click(); };

  function factsHtml(f){
    if(!f) return '';
    var row = function(k, v){ return v ? '<div class="ck-f"><span>' + k + '</span><b>' + esc(v) + '</b></div>' : ''; };
    var fit = '';
    if(f.sizeFit){ var s = f.sizeFit; var small = +(s.smaller || s.small || 0), ok = +(s.ok || s.normal || s.matched || 0), big = +(s.bigger || s.big || 0);
      if(small || ok || big) fit = 'в размер ' + ok + '% · маломерит ' + small + '% · большемерит ' + big + '%'; }
    return '<div class="ck-facts"><div class="ck-fh"><span>что нашли в карточке · ' + esc(f.shop || '') + '</span>' + (f.name ? '<b>' + esc(f.name) + '</b>' : '') + '</div>' +
      row('Бренд', f.brand) + row('Состав', f.composition || 'не указан — это уже повод насторожиться') + row('Страна', f.country || 'не указана') +
      row('Оценка', f.rating ? f.rating + ' из 5' + (f.reviews ? ' · ' + f.reviews + ' отзывов' : '') : '') + row('Посадка', fit) + row('Цена', f.price) +
      ((f.bad || []).length ? '<div class="ck-f"><span>Жалобы</span><b>' + f.bad.length + ' отзывов с оценкой 3 и ниже — учтём</b></div>' : '') + '</div>';
  }

  var MARK = { ok:'✓', bad:'✕', warn:'!' };
  var mark = function(v){ return v === true ? 'ok' : v === false ? 'bad' : 'warn'; };
  function resHtml(R){
    var v = String(R.verdict || '').toLowerCase();
    var cls = /не брать/.test(v) ? 'no' : /брать/.test(v) && !/подум/.test(v) ? 'yes' : 'maybe';
    var label = cls === 'yes' ? 'Брать' : cls === 'no' ? 'Не брать' : 'Подумать';
    var score = Math.max(0, Math.min(10, Math.round(+R.score || 0)));
    var card = function(k, t, o){ if(!o || !o.text) return ''; var m = mark(o.ok);
      return '<div class="ck-c ' + m + '"><i>' + MARK[m] + '</i><div><span>' + t + '</span><p>' + esc(o.text) + '</p>' +
        ((o.quotes || []).length ? '<ul>' + o.quotes.slice(0, 3).map(function(q){ return '<li>«' + esc(q) + '»</li>'; }).join('') + '</ul>' : '') + '</div></div>'; };
    var q = encodeURIComponent((R.instead && R.instead.query) || (C.facts && C.facts.kind) || 'платье');
    return '<div class="ck-res ' + cls + '">' +
      '<div class="ck-v"><div class="ck-ring" style="--p:' + (score * 10) + '"><b>' + score + '</b><span>из 10</span></div>' +
      '<div><span class="ck-k">вердикт LOOKA</span><h3>' + label + '</h3><p>' + esc(R.headline || '') + '</p></div></div>' +
      '<div class="ck-grid">' + card('fabric', 'Ткань и состав', R.fabric) + card('reviews', 'Отзывы', R.reviews) + card('quality', 'Качество по фото', R.quality) +
        card('made', 'Производство и бренд', R.made) + card('fit', 'Размер', R.fit) + card('wear', 'Сколько прослужит', R.wear) + '</div>' +
      (R.instead && R.instead.text ? '<div class="ck-alt"><span>что искать вместо</span><p>' + esc(R.instead.text) + '</p><div class="ck-shops">' +
        '<a target="_blank" rel="noopener" href="https://www.wildberries.ru/catalog/0/search.aspx?search=' + q + '">WB ↗</a>' +
        '<a target="_blank" rel="noopener" href="https://www.lamoda.ru/catalogsearch/result/?q=' + q + '">Lamoda ↗</a>' +
        '<a target="_blank" rel="noopener" href="https://www.avito.ru/rossiya?q=' + q + '">Авито: то же дешевле б/у ↗</a></div></div>' : '') +
      (R.care ? '<div class="ck-care"><span>если берёте — чтобы прослужила</span><p>' + esc(R.care) + '</p></div>' : '') +
      '<div class="ck-next"><button type="button" class="btn primary" onclick="ckStory()">📲 Вердикт в сторис</button>' + (C.url ? '<button type="button" class="btn primary" onclick="ckTry()">Примерить эту вещь на себе →</button>' : '') +
        '<button type="button" class="btn ghost" onclick="ckReset()">Проверить другую вещь</button>' +
        '<button type="button" class="btn ghost" onclick="lkCourse&&lkCourse(\'shop_free\')">Курс «Шопинг без ошибок»</button></div></div>';
  }

  /* карточка для сторис: вердикт, оценка и три главных факта */
  window.ckStory = function(){
    var R = C.res; if(!R || !window.storyOpen) return;
    var v = String(R.verdict || '').toLowerCase();
    var cls = /не брать/.test(v) ? 'no' : /брать/.test(v) && !/подум/.test(v) ? 'yes' : 'maybe';
    var label = cls === 'yes' ? 'Брать' : cls === 'no' ? 'Не брать' : 'Подумать';
    var lines = [];
    [['Ткань', R.fabric], ['Отзывы', R.reviews], ['Качество', R.quality], ['Размер', R.fit], ['Прослужит', R.wear]].forEach(function(p){
      var o = p[1]; if(!o || !o.text || lines.length >= 3) return;
      var t = (String(o.text).match(/^[^.!?]*[.!?]?/) || [''])[0];
      lines.push([o.ok === true ? '✓' : o.ok === false ? '✕' : '!', p[0] + ': ' + t.charAt(0).toLowerCase() + t.slice(1)]); });
    var f = C.facts || {}, shot = C.shots[0];
    var photo = shot ? 'data:' + shot.type + ';base64,' + shot.data : (f.image || f.img || (f.images && f.images[0]) || '');
    storyOpen({ kind:'check', kicker:'проверка вещи' + (f.shop ? ' · ' + f.shop : ''), title: label, color: cls === 'yes' ? '#37E08A' : cls === 'no' ? '#FF8FA8' : '#FFC768',
      score: Math.max(0, Math.min(10, Math.round(+R.score || 0))), sub: R.headline || '', photos: photo ? [photo] : [], lines: lines,
      cta:'Проверьте свою вещь: lookastyle.ru', hash:'check', text:'LOOKA проверила вещь: «' + label.toLowerCase() + '». Проверьте свою —' });
  };

  function render(){
    var box = document.getElementById('ckBox'); if(!box) return;
    var hasInput = !!(C.url || C.shots.length);
    box.innerHTML = '<div class="pt-steps">' +
      '<div class="pt-card"><div class="pt-n">1</div><h3>Ссылка на вещь или скриншоты</h3>' +
        '<div class="pt-url"><input id="ckUrl" type="url" inputmode="url" placeholder="Ссылка: wildberries.ru, lamoda.ru, market.yandex.ru…" value="' + esc(C.url) + '" onkeydown="if(event.key===\'Enter\')ckFacts()">' +
        '<button type="button" class="btn ghost" onclick="ckFacts()">Найти</button></div>' +
        '<button type="button" class="pt-shot" onclick="ckShots()">или загрузите 1–3 скриншота карточки: фото, «Характеристики», отзывы</button>' +
        (C.shots.length ? '<div class="ck-shots">' + C.shots.map(function(s, i){ return '<figure><img src="data:' + s.type + ';base64,' + s.data + '" alt=""><button type="button" onclick="ckDel(' + i + ')" aria-label="Убрать">✕</button></figure>'; }).join('') + '</div>' : '') +
        (C.loading === 'facts' ? '<div class="pt-tip">Смотрю карточку…</div>' : '') +
        (C.factsErr ? '<div class="pt-err">' + esc(C.factsErr) + '</div>' : '') +
        factsHtml(C.facts) +
        '<p class="pt-tip">Ozon и часть магазинов закрывают карточки от программ — для них скриншоты, ИИ прочитает состав и отзывы с картинки.</p></div>' +
      '<div class="pt-card"><div class="pt-n">2</div><h3>Чтобы посчитать цену за носку <span class="to-opt">по желанию</span></h3>' +
        '<div class="ck-two"><label>Цена, ₽<input id="ckPrice" type="number" inputmode="numeric" placeholder="2 490" value="' + esc(C.price) + '" oninput="ckSet(\'price\',this.value)"></label>' +
        '<label>Сколько раз наденете<select onchange="ckSet(\'wears\',this.value)">' +
          [['','не знаю'],['10','пару раз за сезон'],['30','раз в неделю'],['120','почти каждый день']].map(function(o){ return '<option value="' + o[0] + '"' + (C.wears === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') +
        '</select></label></div></div>' +
      '<div class="pt-card pt-go"><div class="pt-n">3</div><h3>Вердикт: брать или ширпотреб</h3>' +
        '<button type="button" class="btn primary pt-big"' + (hasInput && C.loading !== 'ai' ? '' : ' disabled') + ' onclick="ckGo()">' + (C.loading === 'ai' ? 'Проверяю состав, отзывы и фото…' : 'Проверить вещь →') + '</button>' +
        '<div class="ai-cost">' + (signed() ? '1 подбор · ' + (window.quotaLine ? quotaLine() : '') : '1 подбор · первая попытка бесплатно после входа') + '</div>' +
      '</div></div>' +
      (C.err ? (window.aiErrBox ? aiErrBox(C.err, 'ckGo()') : '<div class="pt-err">' + esc(String(C.err.message || C.err)) + '</div>') : '') +
      (C.res ? resHtml(C.res) : '');
  }

  window.ckSet = function(k, v){ C[k] = String(v || ''); };
  window.ckDel = function(i){ C.shots.splice(i, 1); render(); };
  window.ckReset = function(){ C.url = ''; C.shots = []; C.facts = null; C.factsErr = ''; C.res = null; C.err = null; render(); var b = document.getElementById('ckBox'); if(b) b.scrollIntoView({ block:'start' }); };
  window.ckShots = function(){ pickFile(function(fs){
    var left = 3 - C.shots.length; if(left <= 0) return toast('Хватит трёх скриншотов');
    Promise.all(fs.slice(0, left).map(function(f){ return window.shrinkImage(f, 1400, .85); })).then(function(ds){
      ds.forEach(function(d){ if(d && d.data) C.shots.push({ data: d.data, type: d.type || 'image/jpeg' }); }); render();
    }).catch(function(){ toast('Не получилось прочитать картинку'); });
  }); };
  window.ckFacts = async function(){
    var inp = document.getElementById('ckUrl'); var u = (inp ? inp.value : C.url).trim();
    if(!/^https?:\/\//i.test(u)){ C.factsErr = 'Нужна ссылка вида https://… — скопируйте её в приложении магазина: «Поделиться» → «Копировать ссылку».'; render(); return; }
    C.url = u; C.facts = null; C.factsErr = ''; C.res = null; C.err = null; C.loading = 'facts'; render();
    try{
      var r = await fetch(API() + '/item', { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify({ url: u }) });
      var j = await r.json().catch(function(){ return {}; });
      if(j.blocked || !r.ok){ C.factsErr = (j.error ? j.error.charAt(0).toUpperCase() + j.error.slice(1) : 'Магазин не отдал карточку') + '.'; C.facts = j.shop ? { shop: j.shop } : null; }
      else C.facts = j;
      if(j.price && !C.price) C.price = String(parseInt(j.price, 10) || '');
    }catch(e){ C.factsErr = window.failTxt ? failTxt(e) : 'Нет связи — попробуйте ещё раз или загрузите скриншот.'; }
    C.loading = ''; render();
  };

  window.ckGo = async function(){
    if(C.url && !C.facts && !C.factsErr) await ckFacts();
    if(!C.url && !C.shots.length) return toast('Вставьте ссылку или загрузите скриншот');
    C.loading = 'ai'; C.err = null; C.res = null; render();
    var f = C.facts || {};
    var lite = { shop: f.shop, name: f.name, kind: f.kind, brand: f.brand, composition: f.composition, country: f.country, rating: f.rating, reviews: f.reviews,
      sizeFit: f.sizeFit, complaints: (f.bad || []).slice(0, 10), praise: (f.good || []).slice(0, 3), options: (f.options || []).slice(0, 12), price: f.price || C.price, desc: f.desc };
    var wears = +C.wears || 0, price = +C.price || 0;
    var prompt = 'Ты — честный эксперт по качеству одежды, обуви и аксессуаров. Покупательница в России боится «ширпотреба» с маркетплейсов и спрашивает: брать ли эту вещь. ' +
      'Факты из карточки магазина (могут быть неполными): ' + JSON.stringify(lite) + '. ' +
      (C.shots.length ? 'Ещё есть скриншоты карточки — прочитай с них название, состав, страну, оценку, отзывы и оцени качество по фото (швы, фактура, посадка). ' : '') +
      (price ? 'Цена: ' + price + ' ₽. ' : '') + (wears ? 'Планирует надеть примерно ' + wears + ' раз за год. ' : '') +
      'Правила: судишь по составу, отзывам, фото и цене — НЕ делай вывод «плохо», только потому что страна Китай: в Китае шьют и хорошие вещи. ' +
      'Признаки ширпотреба: 100% полиэстер/акрил там, где нужна натуральная ткань; жалобы «катышки», «села», «линяет», «нитки торчат», «не как на фото», «запах»; много размерных жалоб; цена сильно ниже нормальной для такого состава. ' +
      'Ничего не выдумывай: если данных мало — так и скажи и ставь вердикт «подумать». Пиши по-русски, коротко, по-дружески, без канцелярита. ' +
      'Ответь ТОЛЬКО JSON: {"verdict":"брать|подумать|не брать","score":0-10,"headline":"одна фраза — главное","fabric":{"ok":true|false|null,"text":""},' +
      '"reviews":{"ok":true|false|null,"text":"","quotes":["до 3 коротких цитат жалоб или похвал"]},"quality":{"ok":true|false|null,"text":"по фото"},' +
      '"made":{"ok":true|false|null,"text":"бренд и производство"},"fit":{"ok":null,"text":"какой размер брать"},"wear":{"ok":null,"text":"сколько прослужит' + (price && wears ? ' и цена за одну носку' : '') + '"},' +
      '"instead":{"text":"что искать вместо: состав, тип, на что смотреть","query":"короткий поисковый запрос для маркетплейса"},"care":"как ухаживать, чтобы прослужила"}';
    var content = C.shots.map(function(s){ return { type:'image', source:{ type:'base64', media_type: s.type, data: s.data } }; });
    content.push({ type:'text', text: prompt });
    try{
      var r = await (window.aiFetch || fetch)({ body: JSON.stringify({ model:'claude-sonnet-4-6', max_tokens:1400, messages:[{ role:'user', content: content }] }) });
      var j = await r.json().catch(function(){ return {}; });
      if(!r.ok || j.error){ var e = new Error((j.error && (j.error.message || j.error)) || ('ошибка ' + r.status)); if(r.status === 402) e.message += ' (402)'; throw e; }
      var txt = (j.content || []).map(function(c){ return c.text || ''; }).join('');
      var a = txt.indexOf('{'), b = txt.lastIndexOf('}');
      var R = null; try{ R = JSON.parse(txt.slice(a, b + 1)); }catch(e2){ R = window.safeJson ? safeJson(txt) : null; }
      if(!R || !R.verdict) throw new Error('ответ пришёл неполным — нажмите «ещё раз»');
      C.res = R;
      if(window.lkGoal) try{ lkGoal('item_check'); }catch(e3){}
    }catch(e){ C.err = e; }
    C.loading = ''; render();
    var out = document.querySelector('#ckBox .ck-res, #ckBox .ai-err'); if(out) out.scrollIntoView({ behavior:'smooth', block:'start' });
  };
  /* из вердикта — сразу в примерку той же вещи */
  window.ckTry = function(){ var u = C.url; if(window.openTryLink) openTryLink();
    setTimeout(function(){ var i = document.getElementById('tlUrl'); if(i){ i.value = u; if(window.tlAdd) tlAdd(); } }, 500); };
  window.openCheck = function(url){ if(url) C.url = url; if(window.openPage) openPage('checkPage'); setTimeout(render, 60); };
  var boot = function(){ if(/checkPage/.test(location.hash)) render(); };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  try{ var o = window.openPage; if(typeof o === 'function') window.openPage = function(id){ var r = o.apply(this, arguments); if(id === 'checkPage') setTimeout(render, 60); return r; }; }catch(e){}
})();
