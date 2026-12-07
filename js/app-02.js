
/* ================================================================
   LOOKA · добавления от 24.10.2026
   1) страховка видимости  2) аккаунт по почте  3) попап заявки
   4) «Секретики»  5) фото с сиянием  6) ход мысли консилиума
   ================================================================ */
(function(){
'use strict';
const API = ()=>String(typeof LOOKA_API!=='undefined' ? LOOKA_API : (window.LOOKA_API||'')).replace(/\/$/,'');
const tokenOf = ()=>{ try{ return (JSON.parse(localStorage.getItem('looka_session')||'null')||{}).token || null; }catch(e){ return null; } };
const toast = m => (window.myToast ? myToast(m) : 0);
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- 0. шапка: на телефоне поиск и «Войти» живут вне ленты меню ---------- */
(function(){
  const hdr = document.querySelector('header'); if(!hdr) return;
  const nav = hdr.querySelector('.topnav'); if(!nav) return;
  let box = null;
  /* Когда страницу прокручивают, большая шапка уезжает вверх, а сверху
     появляется узкая полоска #topbar. В ней был только логотип: бургер и
     значки оставались в уехавшей шапке, и человек терял и меню, и поиск,
     и вход. Поэтому переносим их туда, где они сейчас видны, — в полоску
     при прокрутке и обратно в шапку, когда вернулись наверх. */
  const burger = hdr.querySelector('.nav-burger');
  const place = ()=>{
    if(window.innerWidth > 1100) return;   /* до 1100: планшет тоже получает компактную шапку */
    const tb = document.getElementById('topbar');
    const inn = tb && tb.querySelector('.tb-in');
    const scrolled = !!(tb && tb.classList.contains('on') && inn);
    const host = scrolled ? inn : hdr;
    if(burger && burger.parentElement !== host) host.appendChild(burger);
    if(box && box.parentElement !== host) host.appendChild(box);
  };

  const fit = ()=>{
    const small = window.innerWidth <= 1100;
    document.body.classList.toggle('hdr-m', small);
    if(small){
      if(!box){ box = document.createElement('div'); box.id = 'hdrRight'; }
      if(!box.parentElement) hdr.appendChild(box);
      const f = nav.querySelector('.nav-find') || box.querySelector('.nav-find');
      const m = nav.querySelector('.nav-msg')  || box.querySelector('.nav-msg');
      const a = nav.querySelector('.nav-acc')  || box.querySelector('.nav-acc');
      if(f && f.parentElement !== box) box.appendChild(f);
      if(m && m.parentElement !== box) box.appendChild(m);
      if(a && a.parentElement !== box) box.appendChild(a);
      place();
    } else if(box && box.parentElement){
      if(burger && burger.parentElement !== hdr) hdr.insertBefore(burger, nav);
      const f = box.querySelector('.nav-find'), a = box.querySelector('.nav-acc');
      if(f) nav.appendChild(f); if(a) nav.appendChild(a);
      box.remove();
    }
  };
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', ()=>setTimeout(fit, 150));
  /* полоска появляется и исчезает при прокрутке — следим за этим */
  try{
    const tb = document.getElementById('topbar');
    if(tb) new MutationObserver(place).observe(tb, { attributes:true, attributeFilter:['class'] });
  }catch(e){}
  window.addEventListener('scroll', ()=>{ if(window.innerWidth<=760) place(); }, {passive:true});
  /* если меню перерисовали — вернуть кнопки на место */
  try{ new MutationObserver(()=>{ if(window.innerWidth<=760) fit(); }).observe(nav, {childList:true}); }catch(e){}
  /* раньше меню перемерялось каждые 2 секунды без причины — теперь только при повороте и смене размера */
  window.addEventListener('resize', ()=>{ if(window.innerWidth<=760) fit(); });
})();

/* ---------- 1. страховка: через 3 с на открытой подстранице всё видно ---------- */
const lkShow = ()=>document.documentElement.classList.add('lk-show');
setTimeout(lkShow, 3000);
document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) setTimeout(lkShow, 600); });

/* ================= 2. АККАУНТ ПО ПОЧТЕ ================= */
const ovHTML = (inner)=>`<div class="lk-win"><button class="lk-x" onclick="lkClose()">✕</button>${inner}</div>`;
function ov(){
  let o = document.getElementById('lkOv');
  if(!o){ o = document.createElement('div'); o.className='lk-ov'; o.id='lkOv';
    o.addEventListener('click', e=>{ if(e.target===o) lkClose(); });
    document.body.appendChild(o); }
  return o;
}
window.lkClose = ()=>{ const o=document.getElementById('lkOv'); if(o){ o.classList.remove('open'); document.body.style.overflow=''; } };
function lkOpen(inner){ const o=ov(); o.innerHTML = ovHTML(inner); o.classList.add('open'); document.body.style.overflow='hidden';
  setTimeout(()=>{ const f=o.querySelector('input,textarea'); if(f) f.focus(); }, 60); }
document.addEventListener('keydown', e=>{ if(e.key==='Escape') lkClose(); });

const errBox = m => { const e=document.getElementById('lkErr'); if(e){ m=String(m||''); e.textContent=m.charAt(0).toUpperCase()+m.slice(1); e.classList.add('on'); } };
const busy = (b, t)=>{ const x=document.getElementById('lkGo'); if(x){ x.disabled=b; x.textContent = b ? (t||'Минуту…') : x.dataset.t; } };

async function post(p, body, auth){
  const h = { 'Content-Type':'application/json' };
  if(auth){ const t = tokenOf(); if(t) h.Authorization = 'Bearer ' + t; }
  const r = await fetch(API()+p, { method:'POST', headers:h, body: JSON.stringify(body||{}) });
  let j = {}; try{ j = await r.json(); }catch(e){}
  if(!r.ok) throw new Error(j.error || ('сервер ответил ' + r.status));
  return j;
}
function saveSession(j){
  try{
    const prev = JSON.parse(localStorage.getItem('looka_session')||'{}');
    localStorage.setItem('looka_session', JSON.stringify(Object.assign(prev, {
      token:j.token, email:j.email||prev.email||'', sync:true, paid: !!(j.access&&j.access.paid),
      bal: j.access ? (+j.access.bal||0) : prev.bal, unlimUntil: j.access ? (+j.access.unlimUntil||0) : (prev.unlimUntil||0)
    })));
    if(j.access && j.access.paid && window.unlockAccess) unlockAccess();
    const acc = JSON.parse(localStorage.getItem('looka_acc')||'{}');
    if(j.profile && j.profile.name && !acc.name){ acc.name = j.profile.name; localStorage.setItem('looka_acc', JSON.stringify(acc)); }
  }catch(e){}
}

const pwField = (id, ph)=>`<div class="lk-pw"><input class="lk-in" id="${id}" type="password" placeholder="${ph}" autocomplete="current-password">
  <button class="eye" type="button" onclick="(function(i){i.type=i.type==='password'?'text':'password'})(document.getElementById('${id}'))">◉</button></div>`;

/* ================= РЕГИОН И ВХОД ЧЕРЕЗ ВКОНТАКТЕ =================
   Страну определяем только чтобы выбрать ПОРЯДОК кнопок. Под ВПН она покажет
   страну выхода — поэтому ВК доступен всем, у кого он есть: кнопка просто
   прячется под «другие способы входа». Никого не ограничиваем. */
window.VK_CLIENT_ID = '';            /* ← сюда ID приложения из кабинета VK ID */
const CIS_TZ = /^(Europe\/(Moscow|Samara|Saratov|Volgograd|Kaliningrad|Kirov|Ulyanovsk|Astrakhan|Minsk|Kiev|Kyiv|Chisinau)|Asia\/(Yekaterinburg|Omsk|Novosibirsk|Krasnoyarsk|Irkutsk|Yakutsk|Vladivostok|Magadan|Kamchatka|Almaty|Tashkent|Bishkek|Baku|Yerevan|Tbilisi|Dushanbe|Ashgabat|Barnaul|Tomsk|Novokuznetsk|Khandyga|Ust-Nera|Sakhalin|Srednekolymsk|Anadyr|Chita|Qostanay|Aqtobe|Atyrau|Oral|Qyzylorda)|Asia\/Yekaterinburg)$/;
window.lkRegion = ()=>{
  /* сохранённый ответ сервера — он точнее всего, когда ВПН не включён */
  let saved = null; try{ saved = JSON.parse(sessionStorage.getItem('looka_geo')||'null'); }catch(e){}
  if(saved && typeof saved.cis === 'boolean') return saved.cis;
  /* до ответа сервера судим по часовому поясу и языку браузера */
  let tz = ''; try{ tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; }catch(e){}
  const lang = (navigator.language || '') + ' ' + (navigator.languages||[]).join(' ');
  return CIS_TZ.test(tz) || /\b(ru|be|kk|uk|hy|az|uz|ky|tg|mo)\b/i.test(lang);
};
/* спрашиваем страну у воркера один раз за сессию */
(function geoOnce(){
  try{ if(sessionStorage.getItem('looka_geo')) return; }catch(e){}
  const base = String(typeof LOOKA_API!=='undefined' ? LOOKA_API : (window.LOOKA_API||'')).replace(/\/$/,'');
  if(!base) return;
  setTimeout(()=>{ fetch(base+'/geo').then(r=>r.json()).then(j=>{
    try{ sessionStorage.setItem('looka_geo', JSON.stringify(j)); }catch(e){}
  }).catch(()=>{}); }, 1200);
})();

const vkSvg = '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path fill="currentColor" d="M13.2 18.1c-5.5 0-8.9-3.9-9-10.3h2.8c.1 4.8 2.3 6.8 3.9 7.2V7.8h2.6v4c1.6-.2 3.3-2 3.9-4h2.6c-.4 2.5-2.1 4.3-3.3 5 1.2.6 3.1 2.2 3.8 5.3h-2.9c-.6-1.8-2.1-3.3-4.1-3.5v3.5h-.3z"/></svg>';
/* блок «войти через ВКонтакте» — порядок зависит от региона, доступен всем */
window.vkBlock = ()=>{
  if(!window.VK_CLIENT_ID) return '';   /* не подключён — не показываем кнопку, которая ничего не делает */
  const first = lkRegion();
  const btn = '<button class="btn primary lk-vk" onclick="authVk()">' + vkSvg + 'Войти через ВКонтакте</button>'
    + '<div class="lk-tgn">Вход в один тап. ВКонтакте передаёт имя, фото и дату рождения — ни переписку, ни друзей мы не видим.</div>';
  return first ? btn
    : '<details class="lk-more"><summary>Другие способы входа</summary>' + btn + '</details>';
};
window.authVk = async ()=>{
  if(!window.VK_CLIENT_ID){
    const e = document.getElementById('lkErr');
    if(e) e.textContent = 'Вход через ВКонтакте ещё не подключён — скоро появится.';
    else if(window.myToast) myToast('Вход через ВКонтакте ещё не подключён');
    return;
  }
  /* PKCE: секрет остаётся в браузере, по сети уходит только его отпечаток */
  const rnd = n=>{ const a=new Uint8Array(n); crypto.getRandomValues(a);
    return btoa(String.fromCharCode(...a)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); };
  const verifier = rnd(48), state = rnd(16);
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  const challenge = btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  try{ sessionStorage.setItem('vk_pkce', JSON.stringify({ verifier, state })); }catch(e){}
  const redirect = location.origin + location.pathname;
  const u = new URL('https://id.vk.ru/authorize');
  u.searchParams.set('response_type','code');
  u.searchParams.set('client_id', window.VK_CLIENT_ID);
  u.searchParams.set('redirect_uri', redirect);
  u.searchParams.set('state', state);
  u.searchParams.set('code_challenge', challenge);
  u.searchParams.set('code_challenge_method','S256');
  u.searchParams.set('scope','vkid.personal_info email');
  location.href = u.toString();
};
/* возврат от ВКонтакте: в адресе появляются code, state и device_id */
window.vkReturn = async ()=>{
  const q = new URLSearchParams(location.search);
  const code = q.get('code'); if(!code) return false;
  let saved = null; try{ saved = JSON.parse(sessionStorage.getItem('vk_pkce')||'null'); }catch(e){}
  const clean = ()=>{ try{ sessionStorage.removeItem('vk_pkce'); }catch(e){}
    ['code','state','device_id','type','expires_in','ext_id'].forEach(k=>q.delete(k));
    const rest = q.toString();
    history.replaceState(null,'',location.pathname + (rest?'?'+rest:'') + location.hash); };
  if(!saved || saved.state !== q.get('state')){ clean(); return false; }
  try{
    const base = String(typeof LOOKA_API!=='undefined' ? LOOKA_API : '').replace(/\/$/,'');
    const r = await fetch(base + '/auth/vk', { method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ code, code_verifier: saved.verifier, device_id: q.get('device_id')||'',
        redirect_uri: location.origin + location.pathname, state: saved.state }) });
    const j = await r.json();
    if(!r.ok || !j.token) throw new Error(j.error || 'вход не состоялся');
    /* принимаем сессию тем же путём, что Google и Telegram: профиль и анкеты подтянутся */
    if(window.authApply) await authApply(j, 'вашему ВКонтакте');
    else { try{ localStorage.setItem('looka_session', JSON.stringify({ token:j.token, in:true, email:j.email||'' })); }catch(e){} location.reload(); }
  }catch(e){ if(window.myToast) myToast('Не получилось войти через ВКонтакте: ' + (e.message||e)); }
  clean(); return true;
};
if(document.readyState !== 'loading') setTimeout(vkReturn, 300);
else document.addEventListener('DOMContentLoaded', ()=>setTimeout(vkReturn, 300));

/* ---------- вход по коду из письма ----------
   Включается сам, когда на сервере подключена почта (GET /auth/code → on:true).
   Пока не подключена — работает прежний вход с паролем. */
let codeOn = null, codeMail = '', codeT = 0;
try{ if(sessionStorage.getItem('lk_code') === '1') codeOn = true; }catch(e){}
const codeAsk = ()=>new Promise(done=>{
  const end = v => { if(codeOn === null){ codeOn = v; try{ if(v) sessionStorage.setItem('lk_code','1'); }catch(e){} } done(); };
  setTimeout(()=>{ done(); }, 2500);
  if(!API()) return end(false);
  fetch(API()+'/auth/code').then(r=>r.json()).then(j=>end(!!j.on)).catch(()=>done());
});
const mailGood = m => /^[^\s@]+@[^\s@]+\.[a-zA-Zа-яА-ЯёЁ]{2,}$/.test(m);
window.lkCodeSend = async (again)=>{
  if(again && Date.now() < codeT) return errBox('Новый код можно запросить через ' + Math.ceil((codeT-Date.now())/1000) + ' с');
  if(!again){
    codeMail = (document.getElementById('lkMail').value||'').trim();
    if(!mailGood(codeMail)) return errBox('Проверьте адрес почты — кажется, в нём опечатка');
    if(!(document.getElementById('lkConsent')||{}).checked) return errBox('Отметьте согласие с офертой и на обработку персональных данных');
  }
  busy(true, 'Отправляю код…');
  try{ await post('/auth/code/start', {email: codeMail}); codeT = Date.now()+45000; lkAuth('code2'); if(again) toast('Отправили новый код'); }
  catch(e){ busy(false); errBox(e.message); }
};
let codeBusy = false;
window.lkCodeGo = async ()=>{
  const f = document.getElementById('lkCode'); const code = (f && f.value || '').replace(/\D/g,'');
  if(codeBusy) return;
  if(code.length < 6) return errBox('Введите шесть цифр из письма');
  codeBusy = true; busy(true, 'Проверяю…');
  try{
    const j = await post('/auth/code/check', {email: codeMail, code});
    saveSession(j);
    if(j.isNew && window.lkGoal) lkGoal('signup');
    if(!j.isNew) toast('С возвращением!');
    if(window.authApply){ await authApply(j, 'вашей почте'); lkClose(); }
    else { lkClose(); setTimeout(()=>location.reload(), 500); }
  }catch(e){ busy(false); if(f) f.value=''; errBox(e.message); }
  codeBusy = false;
};
const otherWays = ()=>`<details class="lk-more"><summary>Другие способы входа</summary>
    <button class="btn ghost lk-tg" onclick="authTg()">Войти через Telegram</button>
    <div id="tgLogin"></div>
    ${vkBlock()}
    <div id="gBtn" class="g-slot"></div></details>`;

window.lkAuth = (mode, reason)=>{
  mode = mode || 'reg';
  if(mode === 'pw') mode = 'in';
  else if(mode === 'reg' || mode === 'in'){
    if(codeOn === null){ codeAsk().then(()=>{ if(codeOn === null) codeOn = false; lkAuth(mode, reason); if(!codeOn) codeOn = null; }); return; }
    if(codeOn) mode = 'code';
  }
  if(mode === 'code') lkOpen(`
    <h3>${esc(reason && reason !== 'Создайте аккаунт LOOKA' ? reason : 'Вход или регистрация').replace(/ ₽/g,' ₽')}</h3>
    <p>Пришлём код на почту — пароль придумывать не нужно. Если аккаунта ещё нет, он создастся сам.</p>
    <label class="lk-lb" for="lkMail">Электронная почта</label>
    <input class="lk-in" id="lkMail" type="email" placeholder="you@mail.ru" autocomplete="email" inputmode="email" value="${esc(codeMail)}">
    <label class="lk-tgn lk-cons"><input type="checkbox" id="lkConsent">
      <span>Принимаю <a href="#" onclick="event.preventDefault();openDocFromModal('offer')">оферту</a> и даю <a href="#" onclick="event.preventDefault();openDocFromModal('consent')">согласие на обработку персональных данных</a></span></label>
    <div class="lk-err" id="lkErr" role="alert"></div>
    <button class="btn primary" id="lkGo" data-t="Получить код" onclick="lkCodeSend()">Получить код</button>
    <div class="lk-alt"><button class="lk-link" onclick="lkAuth('pw')">У меня есть пароль</button></div>
    ${otherWays()}`);
  else if(mode === 'code2') lkOpen(`
    <h3>Введите код</h3>
    <p>Отправили шесть цифр на <b>${esc(codeMail)}</b>. Письма нет минуту-две? Загляните в «Спам».</p>
    <label class="lk-lb" for="lkCode">Код из письма</label>
    <input class="lk-in lk-code" id="lkCode" maxlength="6" inputmode="numeric" autocomplete="one-time-code" placeholder="000000" oninput="this.value=this.value.replace(/[^0-9]/g,'');if(this.value.length===6)lkCodeGo()">
    <div class="lk-err" id="lkErr" role="alert"></div>
    <button class="btn primary" id="lkGo" data-t="Войти" onclick="lkCodeGo()">Войти</button>
    <div class="lk-alt"><button class="lk-link" onclick="lkCodeSend(true)">Прислать ещё раз</button><button class="lk-link" onclick="lkAuth('code')">Другая почта</button></div>`);
  else if(mode === 'reg') lkOpen(`
    <h3>${esc(reason||'Создайте аккаунт LOOKA')}</h3>
    <p>Доступ открывается сразу после регистрации — ничего ждать не нужно. Почта нужна, чтобы вы могли вернуть пароль, если забудете его.</p>
    <label class="lk-lb">Как к вам обращаться</label>
    <input class="lk-in" id="lkName" placeholder="Имя" autocomplete="given-name">
    <label class="lk-lb">Электронная почта</label>
    <input class="lk-in" id="lkMail" type="email" placeholder="you@mail.ru" autocomplete="email" inputmode="email">
    <label class="lk-lb">Пароль — от 6 символов</label>
    ${pwField('lkPw','Придумайте пароль')}
    <label class="lk-tgn" style="display:flex;gap:8px;align-items:flex-start;cursor:pointer;text-align:left;margin:10px 0 4px"><input type="checkbox" id="lkConsent" style="margin-top:3px;flex:none">
      <span>Принимаю <a href="#" onclick="event.preventDefault();openDocFromModal('offer')" style="color:inherit;text-decoration:underline">оферту</a> и даю <a href="#" onclick="event.preventDefault();openDocFromModal('consent')" style="color:inherit;text-decoration:underline">согласие на обработку персональных данных</a></span></label>
    <div class="lk-err" id="lkErr"></div>
    <button class="btn primary" id="lkGo" data-t="✦ Создать аккаунт" onclick="lkDoReg()">✦ Создать аккаунт</button>
    <div class="lk-alt"><button class="lk-link" onclick="lkAuth('in')">Уже есть аккаунт — войти</button></div>
        <div class="lk-or">или</div>
    <button class="btn primary lk-tg" onclick="authTg()"><svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18"><path d="M21.6 4.2 3.3 11.3c-1 .4-1 1.8.1 2.1l4.6 1.4 1.8 5.4c.3.9 1.4 1.1 2 .4l2.5-2.5 4.7 3.5c.8.6 2 .1 2.2-.9l3-14c.2-1-.8-1.9-1.6-1.5Z" fill="currentColor"/></svg>Войти через Telegram</button>
    <div id="tgLogin"></div>
    <div class="lk-tgn">Вход в один тап, пароль придумывать не надо. Telegram передаёт нам только имя — ни телефон, ни переписку мы не видим.</div>
    ${vkBlock()}
    <div id="gBtn" class="g-slot"></div>
    <div class="lk-foot">Пароль хранится у нас только в зашифрованном виде — восстановить его нельзя, можно только задать новый. Входя через Telegram, VK или Google, вы также принимаете оферту и даёте согласие на обработку персональных данных.</div>`);
  else if(mode === 'in') lkOpen(`
    <h3>Вход в LOOKA</h3>
    <p>Войдите — и анкеты, гардероб, палитра и планы откроются на любом устройстве.</p>
    <label class="lk-lb">Электронная почта</label>
    <input class="lk-in" id="lkMail" type="email" placeholder="you@mail.ru" autocomplete="email" inputmode="email">
    <label class="lk-lb">Пароль</label>
    ${pwField('lkPw','Ваш пароль')}
    <div class="lk-err" id="lkErr"></div>
    <button class="btn primary" id="lkGo" data-t="Войти" onclick="lkDoIn()">Войти</button>
    <div class="lk-alt">
      <button class="lk-link" onclick="lkAuth('reg')">Создать аккаунт</button>
      <button class="lk-link" onclick="lkAuth('forgot')">Забыли пароль?</button>
    </div>
    <div class="lk-or">или</div>
    <button class="btn primary lk-tg" onclick="authTg()"><svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18"><path d="M21.6 4.2 3.3 11.3c-1 .4-1 1.8.1 2.1l4.6 1.4 1.8 5.4c.3.9 1.4 1.1 2 .4l2.5-2.5 4.7 3.5c.8.6 2 .1 2.2-.9l3-14c.2-1-.8-1.9-1.6-1.5Z" fill="currentColor"/></svg>Войти через Telegram</button>
    <div id="tgLogin"></div>
    <div class="lk-tgn">Вход в один тап, пароль придумывать не надо. Telegram передаёт нам только имя — ни телефон, ни переписку мы не видим.</div>
    ${vkBlock()}
    <div id="gBtn" class="g-slot"></div>`);
  else if(mode === 'forgot') lkOpen(`
    <h3>Вернуть доступ</h3>
    <p>Укажите почту, на которую регистрировались. Пришлём код — по нему зададите новый пароль.</p>
    <label class="lk-lb">Электронная почта</label>
    <input class="lk-in" id="lkMail" type="email" placeholder="you@mail.ru" autocomplete="email" inputmode="email">
    <div class="lk-err" id="lkErr"></div>
    <button class="btn primary" id="lkGo" data-t="Прислать код" onclick="lkDoForgot()">Прислать код</button>
    <div class="lk-alt"><button class="lk-link" onclick="lkAuth('in')">← Вернуться к входу</button></div>`);
  else if(mode === 'reset') lkOpen(`
    <h3>Новый пароль</h3>
    <p>${(()=>{ let v=''; try{ v=sessionStorage.getItem('lk_reset_via')||''; }catch(e){}
      return v==='telegram' ? 'Код отправлен вам в Telegram. Действует 30 минут.'
           : v==='email'    ? 'Код отправлен на вашу почту. Действует 30 минут — если письма нет, загляните в «Спам».'
           : 'Если аккаунт с такой почтой есть, код уже отправлен — в Telegram, если он привязан, иначе на почту. Код действует 30 минут. Ничего не пришло — напишите в поддержку, вернём доступ вручную.'; })()}</p>
    <label class="lk-lb">Код восстановления</label>
    <input class="lk-in lk-code" id="lkCode" maxlength="6" inputmode="numeric" placeholder="000000">
    <label class="lk-lb">Новый пароль</label>
    ${pwField('lkPw','От 6 символов')}
    <div class="lk-err" id="lkErr"></div>
    <button class="btn primary" id="lkGo" data-t="Задать пароль" onclick="lkDoReset()">Задать пароль</button>
    <div class="lk-alt"><button class="lk-link" onclick="lkAuth('forgot')">Прислать код заново</button></div>`);
  setTimeout(()=>{ if(window.authMount) try{ authMount(); }catch(e){} }, 50);
  const o = document.getElementById('lkOv');
  if(o) o.querySelectorAll('input').forEach(i=>i.addEventListener('keydown', e=>{
    if(e.key==='Enter'){ e.preventDefault(); const g=document.getElementById('lkGo'); if(g && !g.disabled) g.click(); } }));
};

const okScreen = (title, text, extra)=>lkOpen(`<div class="lk-ok"><div class="tick">✓</div><b>${esc(title)}</b><p>${text}</p></div>${extra||''}
  <button class="btn ${extra?'ghost':'primary'}" onclick="lkClose();location.reload()">${extra?'Потом':'Продолжить'}</button>`);

window.lkDoReg = async ()=>{
  const name=(document.getElementById('lkName').value||'').trim();
  const email=(document.getElementById('lkMail').value||'').trim();
  const pw=document.getElementById('lkPw').value||'';
  if(!name) return errBox('Напишите, как к вам обращаться');
  if(!/^[^\s@]+@[^\s@]+\.[a-zA-Zа-яА-ЯёЁ]{2,}$/.test(email)) return errBox('Проверьте адрес почты — кажется, в нём опечатка');
  if(pw.length<6) return errBox('Пароль должен быть не короче 6 символов');
  if(!(document.getElementById('lkConsent')||{}).checked) return errBox('Отметьте согласие с офертой и на обработку персональных данных');
  if(!API()) return errBox('Сервер LOOKA не подключён — вход пока недоступен');
  busy(true,'Создаю аккаунт…');
  try{
    const j = await post('/auth/register', {name, email, pw});
    saveSession(j);
    if(window.lkGoal) lkGoal('signup');
    if(window.authApply) await authApply(j, 'вашей почте');
    const tgBtn = `<button class="btn primary" style="margin-top:16px" onclick="lkBindTg()">✈ Привязать Telegram — чтобы вернуть пароль</button>`;
    okScreen('Аккаунт создан', j.mail
      ? 'Доступ уже открыт. На почту ушло письмо с кодом подтверждения — он понадобится, если забудете пароль.'
      : 'Доступ уже открыт. Чтобы не потерять пароль, привяжите Telegram — код восстановления будет приходить туда. Это занимает одно нажатие.',
      j.mail ? '' : tgBtn);
  }catch(e){ busy(false); errBox(e.message); }
};
window.lkDoIn = async ()=>{
  const email=(document.getElementById('lkMail').value||'').trim(), pw=document.getElementById('lkPw').value||'';
  if(!email || !pw) return errBox('Заполните почту и пароль');
  busy(true,'Проверяю…');
  try{ const j = await post('/auth/login', {email, pw}); saveSession(j);
    toast('С возвращением!');
    /* ВАЖНО: токен сохранён, но данные аккаунта так и лежали бы в облаке —
       старый модуль синхронизации об этом входе не знает. authApply поднимает
       его состояние и забирает профиль, курсы и образы. */
    if(window.authApply){ await authApply(j, 'вашей почте'); lkClose(); }
    else { lkClose(); setTimeout(()=>location.reload(), 500); }
  }catch(e){ busy(false); errBox(e.message); }
};
window.lkDoForgot = async ()=>{
  const email=(document.getElementById('lkMail').value||'').trim();
  if(!/^[^\s@]+@[^\s@]+\.[a-zA-Zа-яА-ЯёЁ]{2,}$/.test(email)) return errBox('Проверьте адрес почты');
  busy(true,'Отправляю…');
  try{ const j = await post('/auth/forgot', {email});
    try{ sessionStorage.setItem('lk_reset_mail', email); }catch(e){}
    try{ sessionStorage.setItem('lk_reset_via', j.via||''); }catch(e){}
    lkAuth('reset');
  }catch(e){ busy(false); errBox(e.message); }
};
window.lkDoReset = async ()=>{
  let email=''; try{ email = sessionStorage.getItem('lk_reset_mail')||''; }catch(e){}
  const code=(document.getElementById('lkCode').value||'').trim(), pw=document.getElementById('lkPw').value||'';
  if(code.length<6) return errBox('Введите шестизначный код из письма');
  if(pw.length<6) return errBox('Пароль — минимум 6 символов');
  busy(true,'Меняю пароль…');
  try{ const j = await post('/auth/reset', {email, code, pw}); saveSession(j);
    if(window.authApply) await authApply(j, 'вашей почте');
    okScreen('Пароль обновлён', 'Вы вошли под новым паролем. Старый больше не действует.');
  }catch(e){ busy(false); errBox(e.message); }
};

/* ---------- привязка Telegram: восстановление пароля без почты ---------- */
window.lkBindTg = async ()=>{
  const t = tokenOf();
  if(!t){ lkAuth('in'); return; }
  const o = document.getElementById('lkOv');
  try{
    const j = await post('/auth/tg/bind', {}, true);
    window.open('https://t.me/'+j.bot+'?start='+j.code, '_blank');
    if(o) o.innerHTML = `<div class="lk-win"><button class="lk-x" onclick="lkClose()">✕</button>
      <h3>Откройте бота и нажмите Start</h3>
      <p>Мы открыли переписку с ботом LOOKA в новой вкладке. Нажмите там <b>Start</b> — привязка произойдёт сама, возвращаться сюда не нужно.</p>
      <div class="lk-tick">код ${esc(j.code)}</div>
      <div class="lk-err" id="lkErr"></div>
      <div id="lkTgSt" class="lk-foot">Жду подтверждения…</div>
      <button class="btn ghost" onclick="lkClose()">Закрыть</button></div>`;
    let n = 0;
    const poll = setInterval(async ()=>{
      n++;
      if(n > 60){ clearInterval(poll); const st=document.getElementById('lkTgSt'); if(st) st.textContent = 'Не дождалась. Нажмите «Привязать Telegram» ещё раз.'; return; }
      try{
        const r = await fetch(API()+'/auth/tg/bound', { headers:{ Authorization:'Bearer '+tokenOf() } });
        const q = await r.json();
        if(q.bound){
          clearInterval(poll);
          const w = document.getElementById('lkOv');
          if(w) w.innerHTML = `<div class="lk-win"><button class="lk-x" onclick="lkClose()">✕</button>
            <div class="lk-ok"><div class="tick">✓</div><b>Telegram привязан</b>
            <p>Теперь, если забудете пароль, код восстановления придёт вам в Telegram — почта для этого не нужна.</p></div>
            <button class="btn primary" onclick="lkClose();location.reload()">Готово</button></div>`;
        }
      }catch(e){}
    }, 2000);
  }catch(e){ const el=document.getElementById('lkErr'); if(el){ el.textContent = e.message; el.classList.add('on'); } else toast('Не получилось: '+e.message); }
};

/* ---------- доступ подтягивается с сервера при каждом открытии ---------- */
window.lkRefreshAccess = async ()=>{
  const t = tokenOf(); if(!t || !API()) return;
  try{
    const r = await fetch(API()+'/auth/state', { headers:{ Authorization:'Bearer '+t } });
    if(!r.ok) return;
    const j = await r.json();
    const paid = !!(j.access && j.access.paid);
    const prev = JSON.parse(localStorage.getItem('looka_session')||'{}');
    const was = !!prev.paid;
    prev.paid = paid; prev.bal = +(j.access && j.access.bal) || 0; prev.unlimUntil = +(j.access && j.access.unlimUntil) || 0;
    localStorage.setItem('looka_session', JSON.stringify(prev));
    try{ if(window.updFree) updFree(); }catch(e){}
    if(paid){ if(window.unlockAccess) unlockAccess(); if(!was) toast('Оплата прошла — доступ открыт ✦'); }
    else { try{ if(!localStorage.getItem('looka_owner')) localStorage.removeItem('looka_access'); }catch(e){} }
    try{ if(window.pgDraw) pgDraw(); }catch(e){}
  }catch(e){}
};
setTimeout(lkRefreshAccess, 1500);
/* если клиентка оплатила в соседней вкладке — доступ догонит сам */
setInterval(()=>{ if(!document.hidden && tokenOf()) lkRefreshAccess(); }, 60000);
document.addEventListener('visibilitychange', ()=>{ if(!document.hidden && tokenOf()) lkRefreshAccess(); });

/* окно входа теперь начинается с почты */
const _openAuth = window.openAuth;
window.openAuth = (reason)=>{ lkAuth('reg', reason || 'Создайте аккаунт LOOKA'); };
})();
