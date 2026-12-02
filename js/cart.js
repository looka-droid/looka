/* ================= «Разбор корзины»: что брать, что подождать, что удалить =================
   Привычка «закинуть в корзину, чтобы успокоиться» — а назавтра «фу, зачем мне это».
   Раздел разбирает корзину WB/Ozon/любого магазина на три кучки и считает экономию в рублях.
   Вход: 1–4 скриншота корзины и/или ссылки (по одной в строке). Привязки аккаунта маркетплейса
   нет и не будет: у WB и Ozon нет для этого официального входа, а пароль от чужого аккаунта мы не берём.
   Ссылки → бесплатные факты через /item (как в «Проверке вещи»). Разбор ИИ — 1 подбор (/ai).
   Учитываем гардероб (looka_wardrobe), цветотип (looka_cs), фигуру и бюджет из анкеты.
   «Подождать 48 часов» — список looka_cool: через двое суток сайт спросит «всё ещё хотите?».
   Только ES2018. */
(function(){
  'use strict';
  var API = function(){ return String((typeof LOOKA_API !== 'undefined' && LOOKA_API) || window.LOOKA_API || '').replace(/\/$/, ''); };
  var esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); };
  var toast = function(t){ if(window.myToast) myToast(t); };
  var rub = function(n){ n = Math.round(+n || 0); return n.toLocaleString('ru-RU') + ' ₽'; };
  var signed = function(){ return !!(window.srvQuota && srvQuota()); };
  var K = { shots:[], links:'', budget:'', loading:'', res:null, err:null };
  var COOL = 'looka_cool', H48 = 48 * 3600 * 1000;
  var getCool = function(){ try{ return JSON.parse(localStorage.getItem(COOL) || '[]') || []; }catch(e){ return []; } };
  var setCool = function(a){ try{ localStorage.setItem(COOL, JSON.stringify(a.slice(-40))); }catch(e){} };

  function profile(){
    var p = {};
    try{ if(typeof S !== 'undefined' && S){ p.figure = S.figure || ''; p.height = (S.age || S.figure) ? S.height : ''; p.style = S.style || ''; p.budget = S.budget || ''; p.size = S.clothSize || ''; } }catch(e){}
    try{ var cs = JSON.parse(localStorage.getItem('looka_cs') || 'null'); if(cs && cs.season) p.colors = cs.season; }catch(e){}
    try{ var w = (JSON.parse(localStorage.getItem('looka_wardrobe') || 'null') || {}).items || [];
      p.wardrobe = w.slice(0, 60).map(function(i){ return [i.cat, i.name, i.color].filter(Boolean).join(' · '); }); }catch(e){ p.wardrobe = []; }
    return p;
  }

  var COLS = [['take','Брать','✓','вам идёт и есть с чем носить'],['wait','Подождать 48 часов','⏳','нравится, но «вау» быстро пройдёт'],['drop','Удалить','✕','не ваше или ширпотреб']];
  function resHtml(R){
    var items = (R.items || []).filter(function(x){ return x && x.name; });
    var sum = function(k){ return items.filter(function(x){ return x.verdict === k; }).reduce(function(a, x){ return a + (+x.price || 0); }, 0); };
    var all = items.reduce(function(a, x){ return a + (+x.price || 0); }, 0), take = sum('take'), saved = all - take;
    var n = function(k){ return items.filter(function(x){ return x.verdict === k; }).length; };
    var col = function(c){
      var list = items.filter(function(x){ return x.verdict === c[0]; }); if(!list.length) return '';
      return '<div class="kt-col ' + c[0] + '"><div class="kt-ch"><i>' + c[2] + '</i><b>' + c[1] + ' · ' + list.length + '</b><span>' + c[3] + '</span></div>' +
        list.map(function(x){ var idx = items.indexOf(x);
          return '<div class="kt-it"><div class="kt-it-h"><b>' + esc(x.name) + '</b>' + (x.price ? '<em>' + rub(x.price) + '</em>' : '') + '</div><p>' + esc(x.why || '') + '</p>' +
            (x.pair ? '<p class="kt-pair">с чем носить: ' + esc(x.pair) + '</p>' : '') +
            '<div class="kt-acts">' + (x.url ? '<button type="button" onclick="openCheck(' + JSON.stringify(x.url).replace(/"/g, '&quot;') + ')">Проверить подробно</button>' : '') +
            (c[0] === 'wait' ? '<button type="button" onclick="ktCool(' + idx + ', this)">Напомнить через 48 ч</button>' : '') + '</div></div>'; }).join('') + '</div>';
    };
    return '<div class="kt-res">' +
      '<div class="kt-sum"><span class="ck-k">итог разбора</span>' +
        '<h3>' + (saved > 0 ? 'Сэкономите ' + rub(saved) : 'Корзина в порядке') + '</h3>' +
        '<p>Из ' + items.length + ' ' + (window.plural ? plural(items.length, 'вещи', 'вещей', 'вещей') : 'вещей') + (all ? ' на ' + rub(all) : '') + ' брать ' + n('take') + (take ? ' на ' + rub(take) : '') + ', подождать ' + n('wait') + ', удалить ' + n('drop') + '.</p>' +
        (R.summary ? '<p class="kt-say">' + esc(R.summary) + '</p>' : '') +
        '<button type="button" class="btn ghost" onclick="ktShare(' + saved + ',' + items.length + ')">Поделиться итогом</button></div>' +
      '<div class="kt-cols">' + COLS.map(col).join('') + '</div>' +
      (R.missing ? '<div class="ck-alt"><span>чего на самом деле не хватает в гардеробе</span><p>' + esc(R.missing) + '</p></div>' : '') +
      '<div class="ck-next"><button type="button" class="btn primary" onclick="openTryLink()">Примерить «брать» на себе →</button><button type="button" class="btn ghost" onclick="ktReset()">Разобрать другую корзину</button></div></div>';
  }

  function render(){
    var box = document.getElementById('ktBox'); if(!box) return;
    var has = K.shots.length || K.links.trim();
    var p = profile();
    box.innerHTML = '<div class="pt-steps">' +
      '<div class="pt-card"><div class="pt-n">1</div><h3>Скриншоты корзины</h3>' +
        '<button type="button" class="pt-drop" onclick="ktShots()"><i>▦</i><b>Загрузить скриншоты</b><span>1–4 экрана корзины WB, Ozon или другого магазина — с ценами</span></button>' +
        (K.shots.length ? '<div class="ck-shots">' + K.shots.map(function(s, i){ return '<figure><img src="data:' + s.type + ';base64,' + s.data + '" alt=""><button type="button" onclick="ktDel(' + i + ')" aria-label="Убрать">✕</button></figure>'; }).join('') + '</div>' : '') +
        '<p class="pt-tip">Привязать аккаунт WB или Ozon нельзя: у маркетплейсов нет такого входа для покупателей, а пароль от своего аккаунта никому давать не стоит. Скриншот — быстрее и безопаснее.</p></div>' +
      '<div class="pt-card"><div class="pt-n">2</div><h3>Или ссылки <span class="to-opt">по желанию</span></h3>' +
        '<textarea id="ktLinks" class="kt-links" rows="3" placeholder="По одной ссылке в строке — из «Поделиться» в приложении магазина" oninput="ktSet(\'links\',this.value)">' + esc(K.links) + '</textarea>' +
        '<div class="ck-two" style="margin-top:10px"><label>Сколько готовы потратить, ₽<input type="number" inputmode="numeric" placeholder="10 000" value="' + esc(K.budget) + '" oninput="ktSet(\'budget\',this.value)"></label>' +
        '<label>Что LOOKA знает о вас<span class="kt-know">' + esc([p.figure ? 'фигура' : '', p.colors ? 'цветотип' : '', p.wardrobe && p.wardrobe.length ? p.wardrobe.length + ' вещей в гардеробе' : ''].filter(Boolean).join(' · ') || 'пока ничего — разбор будет общим') + '</span></label></div></div>' +
      '<div class="pt-card pt-go"><div class="pt-n">3</div><h3>Разобрать: брать, подождать, удалить</h3>' +
        '<button type="button" class="btn primary pt-big"' + (has && K.loading !== 'ai' ? '' : ' disabled') + ' onclick="ktGo()">' + (K.loading === 'ai' ? (K.loading2 || 'Разбираю корзину…') : 'Разобрать корзину →') + '</button>' +
        '<div class="ai-cost">' + (signed() ? '1 подбор за всю корзину · ' + (window.quotaLine ? quotaLine() : '') : '1 подбор за всю корзину · первая попытка бесплатно после входа') + '</div>' +
        (!(p.wardrobe && p.wardrobe.length) ? '<p class="pt-tip">Совет: добавьте пару вещей в <a href="#" onclick="event.preventDefault();openWardrobe()">гардероб</a> — тогда LOOKA скажет, с чем носить и что у вас уже есть похожее.</p>' : '') +
      '</div></div>' +
      (K.err ? (window.aiErrBox ? aiErrBox(K.err, 'ktGo()') : '<div class="pt-err">' + esc(String(K.err.message || K.err)) + '</div>') : '') +
      (K.res ? resHtml(K.res) : '');
  }

  window.ktSet = function(k, v){ K[k] = String(v || ''); var b = document.querySelector('#ktBox .pt-big'); if(b && K.loading !== 'ai') b.disabled = !(K.shots.length || K.links.trim()); };
  window.ktDel = function(i){ K.shots.splice(i, 1); render(); };
  window.ktReset = function(){ K.shots = []; K.links = ''; K.res = null; K.err = null; render(); var b = document.getElementById('ktBox'); if(b) b.scrollIntoView({ block:'start' }); };
  window.ktShots = function(){
    var i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = true;
    i.onchange = function(){ var fs = [].slice.call(i.files || []); var left = 4 - K.shots.length; if(left <= 0) return toast('Хватит четырёх скриншотов');
      Promise.all(fs.slice(0, left).map(function(f){ return window.shrinkImage(f, 1500, .85); })).then(function(ds){
        ds.forEach(function(d){ if(d && d.data) K.shots.push({ data: d.data, type: d.type || 'image/jpeg' }); }); render(); }).catch(function(){ toast('Не получилось прочитать картинку'); }); };
    i.click();
  };

  window.ktGo = async function(){
    var links = K.links.split(/\s+/).filter(function(u){ return /^https?:\/\//i.test(u); }).slice(0, 10);
    if(!K.shots.length && !links.length) return toast('Загрузите скриншот корзины или вставьте ссылки');
    K.loading = 'ai'; K.loading2 = links.length ? 'Смотрю карточки…' : ''; K.err = null; K.res = null; render();
    /* факты по ссылкам — параллельно и бесплатно */
    var facts = await Promise.all(links.map(function(u){
      return fetch(API() + '/item', { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify({ url: u }) })
        .then(function(r){ return r.json(); }).then(function(j){ j = j || {}; return { url: u, shop: j.shop, name: j.name, brand: j.brand, composition: j.composition, country: j.country, rating: j.rating, reviews: j.reviews, price: j.price, complaints: (j.bad || []).slice(0, 4), blocked: !!j.blocked }; })
        .catch(function(){ return { url: u, blocked: true }; });
    }));
    K.loading2 = 'Разбираю корзину…'; render();
    var p = profile();
    var prompt = 'Ты — честный стилист и подруга. Покупательница закинула вещи в корзину маркетплейса «чтобы успокоиться», а назавтра часто думает «зачем мне это». Помоги решить, что из корзины правда стоит купить. ' +
      (K.shots.length ? 'На скриншотах — корзина: прочитай с них КАЖДУЮ вещь (название, цену, размер если есть). ' : '') +
      (facts.length ? 'Карточки по ссылкам (факты могут быть неполными): ' + JSON.stringify(facts) + '. ' : '') +
      'О ней: ' + JSON.stringify(p) + '. ' + (K.budget ? 'Готова потратить до ' + K.budget + ' ₽. ' : '') +
      'Для каждой вещи реши: "take" — брать (идёт по фигуре и цвету, сочетается с гардеробом, нормальное качество, укладывается в бюджет), "wait" — подождать 48 часов (нравится, но похожее уже есть, не с чем носить, импульс), "drop" — удалить (не её цвет/фасон, ширпотреб по составу и отзывам, явный лишний дубль). ' +
      'Не суди о качестве по стране производства. Если бюджет задан — в "take" оставь не больше бюджета, лучшее по ценности. Не выдумывай вещей, которых нет. Пиши по-русски, коротко, по-дружески, без канцелярита. ' +
      'Ответь ТОЛЬКО JSON: {"items":[{"name":"короткое название","price":число или 0,"verdict":"take|wait|drop","why":"одна фраза — почему","pair":"с чем из её гардероба или каким типом вещей носить (только для take)","url":"ссылка, если вещь из ссылок"}],"summary":"одна-две фразы итога по-дружески","missing":"чего на самом деле не хватает в гардеробе, если видно; иначе пусто"}';
    var content = K.shots.map(function(s){ return { type:'image', source:{ type:'base64', media_type: s.type, data: s.data } }; });
    content.push({ type:'text', text: prompt });
    try{
      var r = await (window.aiFetch || fetch)({ body: JSON.stringify({ model:'claude-sonnet-4-6', max_tokens:2200, messages:[{ role:'user', content: content }] }) });
      var j = await r.json().catch(function(){ return {}; });
      if(!r.ok || j.error){ var e = new Error((j.error && (j.error.message || j.error)) || ('ошибка ' + r.status)); if(r.status === 402) e.message += ' (402)'; throw e; }
      var txt = (j.content || []).map(function(c){ return c.text || ''; }).join('');
      var a = txt.indexOf('{'), b = txt.lastIndexOf('}');
      var R = null; try{ R = JSON.parse(txt.slice(a, b + 1)); }catch(e2){ R = window.safeJson ? safeJson(txt) : null; }
      if(!R || !(R.items || []).length) throw new Error('не получилось прочитать корзину — попробуйте скриншот почётче или ссылки');
      R.items.forEach(function(x){ if(!/^(take|wait|drop)$/.test(x.verdict)) x.verdict = 'wait'; });
      K.res = R;
      if(window.lkGoal) try{ lkGoal('cart_check'); }catch(e3){}
    }catch(e){ K.err = e; }
    K.loading = ''; render();
    var out = document.querySelector('#ktBox .kt-res, #ktBox .ai-err'); if(out) out.scrollIntoView({ behavior:'smooth', block:'start' });
  };

  /* «Подождать 48 часов»: запоминаем вещь и через двое суток спрашиваем, хочется ли ещё */
  /* Напоминание живёт в браузере (окно при следующем заходе) и, если вошли и подключили бота, — в Telegram:
     воркер /remind хранит его и через 48 часов бот пишет сам, даже если на сайт больше не заходить. */
  var tokOf = function(){ try{ return (JSON.parse(localStorage.getItem('looka_session') || 'null') || {}).token || null; }catch(e){ return null; } };
  window.ktCool = function(i, btn){
    var x = K.res && K.res.items && K.res.items[i]; if(!x) return;
    var a = getCool(); if(!a.some(function(y){ return y.name === x.name; })) a.push({ name: x.name, price: +x.price || 0, url: x.url || '', at: Date.now() });
    setCool(a);
    if(btn){ btn.disabled = true; btn.textContent = '✓ Напомню'; }
    var local = 'Напомню через 48 часов здесь, на сайте. Если тогда всё ещё захочется — значит, вещь правда ваша.';
    var t = tokOf();
    if(!t){ toast(local + ' Войдите и подключите Telegram — напишу туда.'); return; }
    fetch(API() + '/remind', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + t },
      body: JSON.stringify({ name: x.name, price: +x.price || 0, url: x.url || '' }) })
      .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){ return { ok: r.ok, j: j }; }); })
      .then(function(o){
        if(o.ok){ toast('Напишу вам в Telegram через 48 часов ✦ Если тогда всё ещё захочется — вещь правда ваша.'); return; }
        if(o.j && o.j.tg === false){ if(btn){ btn.disabled = false; btn.textContent = 'Напомнить в Telegram'; } ktTgAsk(); return; }
        toast(local);
      })
      .catch(function(){ toast(local); });
  };
  /* Telegram не подключён — предлагаем подключить, не теряя напоминание на сайте */
  function ktTgAsk(){
    if(document.getElementById('ktTgAsk')) return;
    var b = document.createElement('div'); b.id = 'ktTgAsk'; b.className = 'kt-ask'; b.setAttribute('role', 'dialog');
    b.innerHTML = '<button type="button" class="fb-x" aria-label="Закрыть" onclick="this.parentNode.remove()">✕</button><b>Напомнить в Telegram?</b>' +
      '<span>На сайте напомню в любом случае. А если подключить бота LOOKA, через 48 часов он напишет сам — даже если вы не зайдёте. После подключения нажмите «Напомнить» ещё раз.</span>' +
      '<div class="fb-btns"><button type="button" class="fb-yes" onclick="ktTgGo(true)">Подключить Telegram</button><button type="button" class="fb-no" onclick="ktTgGo(false)">Не сейчас</button></div>';
    document.body.appendChild(b); setTimeout(function(){ b.classList.add('on'); }, 50);
  }
  window.ktTgGo = function(yes){
    var b = document.getElementById('ktTgAsk'); if(b) b.remove();
    if(yes && window.findsLinkTg) findsLinkTg();
  };
  window.ktShare = async function(saved, n){
    var t = saved > 0 ? 'LOOKA разобрала мою корзину из ' + n + ' вещей: сэкономлю ' + rub(saved) + ' на том, что мне не нужно 😅' : 'LOOKA разобрала мою корзину — всё по делу ✦';
    var url = location.origin + '/#cartPage';
    try{ if(navigator.share){ await navigator.share({ title:'LOOKA', text: t, url: url }); return; } }catch(e){ if(e && e.name === 'AbortError') return; }
    try{ await navigator.clipboard.writeText(t + ' ' + url); toast('Текст скопирован — вставьте подругам'); }catch(e){ toast(t); }
  };
  function coolAsk(){
    var a = getCool(), now = Date.now(), due = a.filter(function(x){ return !x.asked && now - x.at >= H48; });
    if(!due.length || document.getElementById('ktCoolAsk')) return;
    var b = document.createElement('div'); b.id = 'ktCoolAsk'; b.className = 'kt-ask'; b.setAttribute('role', 'dialog');
    b.innerHTML = '<button type="button" class="fb-x" aria-label="Закрыть" onclick="ktCoolDone(false)">✕</button><b>Прошло 48 часов ✦</b><span>Вы откладывали: ' + due.slice(0, 3).map(function(x){ return esc(x.name); }).join(', ') + (due.length > 3 ? ' и ещё ' + (due.length - 3) : '') + '. Всё ещё хочется?</span>' +
      '<div class="fb-btns"><button type="button" class="fb-yes" onclick="ktCoolDone(true)">Да, беру</button><button type="button" class="fb-no" onclick="ktCoolDone(false)">Уже нет 🙂</button></div>';
    document.body.appendChild(b); setTimeout(function(){ b.classList.add('on'); }, 50);
  }
  window.ktCoolDone = function(yes){
    var a = getCool(), now = Date.now(), saved = 0;
    a.forEach(function(x){ if(!x.asked && now - x.at >= H48){ x.asked = 1; x.want = !!yes; if(!yes) saved += x.price || 0; } });
    setCool(a);
    var b = document.getElementById('ktCoolAsk'); if(b) b.remove();
    toast(yes ? 'Отлично — значит, это правда ваше. Проверьте вещь перед заказом в «Брать или ширпотреб?»' : (saved ? 'Вы только что сэкономили ' + rub(saved) + ' ✦' : 'Хорошее решение ✦'));
  };

  window.openCart = function(){ if(window.openPage) openPage('cartPage'); setTimeout(render, 60); };
  var boot = function(){ if(/cartPage/.test(location.hash)) render(); setTimeout(coolAsk, 6000); };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  try{ var o = window.openPage; if(typeof o === 'function') window.openPage = function(id){ var r = o.apply(this, arguments); if(id === 'cartPage') setTimeout(render, 60); return r; }; }catch(e){}
})();
