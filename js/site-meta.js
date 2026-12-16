/* ================= ЗАГОЛОВОК ВКЛАДКИ, АНАЛИТИКА, СОГЛАСИЕ НА COOKIE =================
   Заголовок вкладки следует за открытым разделом — в истории браузера и закладках
   видно, какой раздел открыт, а не всегда «LOOKA — твой ИИ-стилист».
   Яндекс Метрика загружается только после согласия в баннере. */
(function(){
'use strict';

const YM_ID = 114776424;    /* номер счётчика Яндекс Метрики; 0 — аналитика выключена, баннера нет */
const CONSENT_KEY = 'looka_cookie';
const HOME_TITLE = document.title;

/* ---------- заголовок вкладки ---------- */
const titleOf = page => {
  const h = page.querySelector('h2.big') || page.querySelector('h2') || page.querySelector('h1');
  const t = h ? h.textContent.replace(/\s+/g, ' ').trim() : '';
  return t ? t.slice(0, 70) + ' — LOOKA' : HOME_TITLE;
};
let lastPage = null;
function syncTitle(){
  const page = document.querySelector('.pageview.active-page');
  const id = page ? page.id : '';
  if(id === lastPage) return;
  const first = lastPage === null;
  lastPage = id;
  document.title = page ? titleOf(page) : HOME_TITLE;
  if(!first) hit();   /* первый просмотр Метрика засчитывает сама при init */
}
new MutationObserver(syncTitle).observe(document.body, { subtree:true, attributes:true, attributeFilter:['class'] });

/* ---------- Метрика ---------- */
const consent = ()=>{ try{ return localStorage.getItem(CONSENT_KEY) || ''; }catch(e){ return ''; } };
const setConsent = v=>{ try{ localStorage.setItem(CONSENT_KEY, v); }catch(e){} };
let ymOn = false;

function loadYm(){
  if(ymOn || !YM_ID) return;
  ymOn = true;
  (function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();
    k=e.createElement(t);a=e.getElementsByTagName(t)[0];k.async=1;k.src=r;a.parentNode.insertBefore(k,a);
  })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js?id=' + YM_ID, 'ym');
  window.ym(YM_ID, 'init', { clickmap:true, trackLinks:true, accurateTrackBounce:true, webvisor:false, trackHash:true,
    referrer: document.referrer, url: location.href });
}
function hit(){ if(ymOn && window.ym) window.ym(YM_ID, 'hit', location.href, { title: document.title }); }

/* Цели воронки для Яндекс Метрики. Без согласия reachGoal не вызывается.
   В счётчике создайте цели типа «JavaScript-событие» с этими идентификаторами:
   try_start        — начат подбор, примерка, фотосессия или проверка вещи
   result_received  — получен результат подбора или примерки
   share_result     — поделилась результатом, стиль-паспортом, цветотипом или карточкой стиля
   signup           — регистрация (уже уходит из формы аккаунта)
   pay_start        — открыто окно оплаты
   Рядом по-прежнему уходят частные события: quiz_start, pay_open, pay_click, paid,
   tryon_link, photoshoot, item_check, cart_check, try_nails, try_makeup, try_brows,
   try_lashes, style_share, style_link, story_share. */
const RESULT_ALSO = { tryon_link:1, photoshoot:1, item_check:1, cart_check:1, try_nails:1, try_makeup:1, try_brows:1, try_lashes:1 };
const SHARE_ALSO = { style_share:1, style_link:1, story_share:1 };
function reach(name){ if(ymOn && window.ym) try{ window.ym(YM_ID, 'reachGoal', name); }catch(e){} }
window.lkGoal = name => { reach(name); if(RESULT_ALSO[name]) reach('result_received'); if(SHARE_ALSO[name]) reach('share_result'); };

const wrapGoal = (fn, goals)=>{
  const o = window[fn];
  if(typeof o !== 'function') return;
  const list = Array.isArray(goals) ? goals : [goals];
  window[fn] = function(){ list.forEach(lkGoal); return o.apply(this, arguments); };
};
wrapGoal('openPay', ['pay_start', 'pay_open']);
wrapGoal('payOnline', 'pay_click');
wrapGoal('goQuiz', 'quiz_start');

/* try_start — в момент вызова. Если не хватило фото или ссылки, событие тоже может уйти:
   это клик «начать», ещё до проверки полей. result_received для подбора — когда образы нарисованы. */
let lkTry = 0;
function wrapStart(fn){
  const o = window[fn];
  if(typeof o !== 'function') return;
  window[fn] = function(){
    lkGoal('try_start');
    if(fn === 'generate') lkTry = 1;
    const p = o.apply(this, arguments);
    if(fn === 'generate' && p && typeof p.then === 'function') p.then(()=>{ lkTry = 0; }, ()=>{ lkTry = 0; });
    return p;
  };
}
['generate', 'tlGo', 'glGo', 'shGo', 'ckGo'].forEach(wrapStart);
if(typeof window.renderLooks === 'function'){
  const _rl = window.renderLooks;
  window.renderLooks = function(){
    if(lkTry){ lkTry = 0; lkGoal('result_received'); }
    return _rl.apply(this, arguments);
  };
}
['sharePassport', 'shareProfile', 'ctShare', 'ptShare', 'storyLink'].forEach(fn=>{
  const o = window[fn];
  if(typeof o !== 'function') return;
  window[fn] = function(){ lkGoal('share_result'); return o.apply(this, arguments); };
});

/* ---------- баннер согласия ----------
   На телефоне он живёт сверху: вместе с нижней панелью старый баннер закрывал
   «Дальше» в анкете. Если полоска всё же наезжает на главную кнопку или на окно
   («Это была бесплатная попытка», вход, оплата) — переезжает на другой край,
   а если и там мешает, прячется, пока кнопка не уйдёт. Согласие при этом то же. */
function banner(){
  if(!YM_ID || consent() || document.getElementById('ckBar')) return;
  const b = document.createElement('div');
  b.id = 'ckBar';
  b.setAttribute('role', 'dialog');
  b.setAttribute('aria-label', 'Согласие на cookie');
  b.innerHTML = `<p>Cookie и Яндекс Метрика — только с вашего согласия. <a href="#docsPage" onclick="event.preventDefault();openDocFromModal('privacy')">Подробнее</a></p>
    <div><button class="btn primary" data-v="yes">Принять</button><button class="btn ghost" data-v="no">Нет</button></div>`;
  b.addEventListener('click', e=>{
    const v = e.target.closest('button') && e.target.closest('button').dataset.v;
    if(!v) return;
    setConsent(v); b.remove();
    document.body.classList.remove('has-ck', 'ck-bar-bottom', 'ck-under-tb');
    if(v === 'yes') loadYm();
  });
  document.body.appendChild(b);
  document.body.classList.add('has-ck');
  place();
}
window.lkCookieReset = ()=>{
  try{ localStorage.removeItem(CONSENT_KEY); }catch(e){}
  if(ymOn){ location.reload(); return; }
  banner();
};

function mobile(){ return window.matchMedia('(max-width:767px)').matches; }
function blocked(){
  return document.body.classList.contains('ov-open') || !!document.querySelector('#fbAsk.on, .pay-ov.on, .au-ov.open, .lk-ov.open');
}
function hitsButton(bar){
  const br = bar.getBoundingClientRect();
  if(br.width < 2 || br.height < 2) return false;
  const nodes = document.querySelectorAll('#next, .btn.primary, .h2n-a, #fbAsk.on button');
  for(let i = 0; i < nodes.length; i++){
    const el = nodes[i];
    if(el.closest && el.closest('#ckBar')) continue;
    const r = el.getBoundingClientRect();
    if(r.width < 8 || r.height < 8) continue;
    if(r.bottom < 4 || r.top > window.innerHeight - 4) continue;
    if(!(r.right < br.left + 2 || r.left > br.right - 2 || r.bottom < br.top + 2 || r.top > br.bottom - 2)) return true;
  }
  return false;
}
let placing = false;
function place(){
  const b = document.getElementById('ckBar');
  if(!b){ document.body.classList.remove('has-ck', 'ck-bar-bottom', 'ck-under-tb'); return; }
  if(placing) return;
  placing = true;
  document.body.classList.add('has-ck');
  const tb = document.getElementById('topbar');
  const under = !!(mobile() && tb && tb.classList.contains('on'));
  document.body.classList.toggle('ck-under-tb', under);
  if(under) document.documentElement.style.setProperty('--tb-h', Math.round(tb.getBoundingClientRect().height) + 'px');
  if(blocked()){ b.classList.add('ck-hold'); placing = false; return; }
  b.classList.remove('ck-hold');
  const preferBottom = !mobile();
  const apply = bottom => { document.body.classList.toggle('ck-bar-bottom', !!bottom); };
  apply(preferBottom);
  /* два кадра: класс успевает сменить top/bottom до замера */
  requestAnimationFrame(()=>{
    const bar = document.getElementById('ckBar');
    if(!bar){ placing = false; return; }
    if(hitsButton(bar)){
      apply(!preferBottom);
      requestAnimationFrame(()=>{
        const bar2 = document.getElementById('ckBar');
        if(bar2) bar2.classList.toggle('ck-hold', hitsButton(bar2));
        if(bar2 && !bar2.classList.contains('ck-hold')) document.documentElement.style.setProperty('--ck-h', bar2.offsetHeight + 'px');
        placing = false;
      });
      return;
    }
    bar.classList.remove('ck-hold');
    document.documentElement.style.setProperty('--ck-h', bar.offsetHeight + 'px');
    placing = false;
  });
}
let placeWait = 0;
function placeSoon(){ if(placeWait) return; placeWait = requestAnimationFrame(()=>{ placeWait = 0; place(); }); }

const css = document.createElement('style');
css.textContent = `#ckBar{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:1200;
  max-width:520px;margin:0 auto;display:flex;gap:10px;align-items:center;flex-wrap:nowrap;
  padding:8px 8px 8px 14px;border-radius:14px;background:rgba(20,18,34,.96);border:1px solid rgba(200,170,255,.35);
  box-shadow:0 12px 32px -12px rgba(0,0,0,.75);color:#ECE8FF;font:12.5px/1.35 'Golos Text',system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif}
#ckBar p{margin:0;flex:1 1 auto;min-width:0}#ckBar a{color:#E2C9FF;text-decoration:underline}
#ckBar div{display:flex;gap:6px;flex:none}#ckBar .btn{padding:8px 12px;font-size:12.5px;white-space:nowrap}
#ckBar.ck-hold{display:none!important}
@media (max-width:767px){
  #ckBar{top:calc(8px + env(safe-area-inset-top,0px));bottom:auto;left:8px;right:8px;max-width:none;padding:7px 7px 7px 12px}
  body.ck-bar-bottom #ckBar{top:auto;bottom:calc(78px + env(safe-area-inset-bottom,0px))}
  body.ck-under-tb:not(.ck-bar-bottom) #ckBar{top:calc(var(--tb-h, 52px) + 6px)}
  body.has-ck:not(.ck-bar-bottom){padding-top:calc(var(--ck-h, 48px) + 12px + env(safe-area-inset-top,0px))}
}
@media (min-width:768px){
  body:not(.ck-bar-bottom) #ckBar{top:calc(12px + env(safe-area-inset-top,0px));bottom:auto}
}`;
document.head.appendChild(css);

window.addEventListener('scroll', placeSoon, { passive:true });
window.addEventListener('resize', placeSoon);
try{
  const watch = new MutationObserver(()=>{ arm(); placeSoon(); });
  watch.observe(document.body, { attributes:true, attributeFilter:['class'], childList:true });
  const tb = document.getElementById('topbar');
  if(tb) watch.observe(tb, { attributes:true, attributeFilter:['class'] });
}catch(e){}
let fbWatched = false;
function arm(){
  const fb = document.getElementById('fbAsk');
  if(!fb || fbWatched) return;
  fbWatched = true;
  try{ new MutationObserver(placeSoon).observe(fb, { attributes:true, attributeFilter:['class'] }); }catch(e){}
}

if(consent() === 'yes') loadYm();
const start = ()=>{ syncTitle(); setTimeout(banner, 1200); };
if(document.readyState !== 'loading') start(); else document.addEventListener('DOMContentLoaded', start);
})();

/* ===== «Что дальше»: в конце раздела — куда идти следующим шагом, чтобы не было тупиков ===== */
(function(){
  const N = {
    braPage:   [['▦','Капсула сезона','14 вещей — 30 образов',"openCapsule()"],['❊','Уход за бельём и вещами','как стирать, чтобы служило годами',"openCare()"],['✦','Три образа','под фигуру и бюджет',"goQuiz()"]],
    carePage:  [['✓','Ревизия гардероба','что есть → чего не хватает',"openTool('revision')"],['▣','Шкаф, который сам одевает','образ на сегодня из ваших вещей',"openWardrobe()"],['◠','Размер бра','две мерки — точный размер',"openBra()"]],
    skinPage:  [['◉','Макияж по вашей схеме','14 шагов под ваши черты',"openMakeup()"],['✧','Красота на годы','что доказано работает, а что миф',"openGlow()"],['✆','Спросить консилиум','ответ по правилам профессионалов',"openPage('askPage')"]],
    studioPage:[['✦','Три образа','готовые комплекты со ссылками',"goQuiz()"],['◐','Ваши 24 цвета','цветотип за 60 секунд',"openColor()"],['◇','Увидела — хочу так же','фото из Pinterest → под вас',"openLookRef()"]],
    artPage:   [['◐','Ваши 24 цвета','какой нюд и какие оттенки ваши',"openColor()"],['◉','Макияж по вашей схеме','применить прочитанное на себе',"openMakeup()"],['▦','Курсы','брови, макияж, укладка — по шагам',"openCourses()"]],
    coursePage:[['◉','Макияж по вашей схеме','отработать на своих чертах',"openMakeup()"],['✂','Стрижка и укладки','что идёт вашему лицу',"openHair()"],['❍','Статьи-разборы','как решают профессионалы',"openArts()"]],
    glowPage:  [['☾','Кожа утро и вечер','рутина под ваш тип',"openSkin()"],['✂','Стрижка и укладки','по форме лица',"openHair()"],['✆','Спросить консилиум','любой вопрос о коже и волосах',"openPage('askPage')"]],
    framesPage:[['✂','Стрижка под форму лица','и шесть укладок по схемам',"openHair()"],['◐','Ваши 24 цвета','металл и оправа в вашу палитру',"openColor()"],['◉','Макияж по вашей схеме','под форму глаз и лица',"openMakeup()"]]
  };
  const draw = ()=>{
    document.querySelectorAll('.lk-next[data-next]').forEach(box=>{
      if(box.dataset.done) return; const L = N[box.dataset.next]; if(!L) return;
      box.innerHTML = '<div class="eyebrow">что дальше</div><div class="lk-next-row">' + L.map((x,i)=>
        '<button class="lk-nx" style="--nx:' + ['#FF3EA5','#19D3F7','#A47BFF'][i%3] + '" onclick="' + x[3].replace(/"/g,'&quot;') + '"><i>' + x[0] + '</i><b>' + x[1] + '</b><span>' + x[2] + '</span><em>открыть →</em></button>').join('') + '</div>';
      box.dataset.done = '1';
    });
  };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', draw); else draw();
})();
