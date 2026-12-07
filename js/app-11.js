
/* Затемнение у края прокручиваемых вкладок: убираем, когда долистали до конца,
   иначе последняя вкладка остаётся приглушённой и выглядит неактивной. */
/* ===== СПИСОК РАЗДЕЛОВ НА ТЕЛЕФОНЕ =====
   Список не дублируем: собираем его из той же навигации, что и на компьютере.
   Значит, добавите раздел в шапку — он сам появится и здесь. */

/* длинное вступление страницы на телефоне: сворачиваем до пяти строк */
(function(){
  function cut(){
    document.querySelectorAll('.mk-hero .lead').forEach(function(el){
      if(el.dataset.cut) return;
      el.dataset.cut = '1';
      el.classList.add('lead-cut');
      var b = document.createElement('button');
      b.className = 'lead-more';
      b.type = 'button';
      b.textContent = 'Читать дальше ↓';
      b.addEventListener('click', function(){
        var open = el.classList.toggle('lead-cut');
        b.textContent = open ? 'Читать дальше ↓' : 'Свернуть ↑';
      });
      el.parentNode.insertBefore(b, el.nextSibling);
    });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', cut);
  else cut();
})();

/* ===== МЕНЮ НА ТЕЛЕФОНЕ И ПЛАНШЕТЕ =====
   Было: длинный столбец из 27 одинаковых строк — люди терялись и не понимали, с чего начать.
   Стало: сверху поиск и четыре крупные плитки «с чего начать», ниже группы-гармошки
   с плитками в две колонки (на планшете — в три), внизу — аккаунт и тарифы.
   Пункты берутся из той же шапки, что и на компьютере: добавите раздел в шапку —
   он сам появится и здесь. Нажатие пересылается настоящей кнопке шапки, поэтому
   работают и кнопки без onclick (у них обработчик навешан отдельно). */
(function(){
  /* цвет группы — тройкой RGB: rgba(var(--c),.14) понимают и старые телефоны, color-mix — нет */
  const COLORS = ['25,198,247','199,157,242','242,166,198','124,240,178','255,196,107','143,180,255','255,157,176'];
  const GL = [[/мой|кабинет|профил/i,'◉'],[/паспорт/i,'▤'],[/о looka|о нас/i,'✦'],[/контакт|связ/i,'✉'],
              [/помощник/i,'⚙'],[/курс|академ/i,'▤'],[/стат/i,'❏']];
  const KEY = 'looka_nv_open';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  let SRC = [];   /* настоящие кнопки шапки по номерам */

  function parts(src){
    const el = src.cloneNode(true);
    const ic = el.querySelector('i');
    const sub = el.querySelector('em');
    let glyph = ic ? ic.textContent.trim() : '';
    if(ic) ic.remove();
    const subTx = sub ? sub.textContent.replace(/\s+/g,' ').trim() : '';
    if(sub) sub.remove();
    el.querySelectorAll('span,.dd-arr').forEach(x => x.remove());
    let txt = el.textContent.replace(/[▾]/g,'').replace(/\s+/g,' ').trim();
    if(!txt) txt = (src.getAttribute('aria-label') || src.getAttribute('title') || '').trim();
    if(!glyph){ for(const g of GL){ if(g[0].test(txt)){ glyph = g[1]; break; } } }
    return { txt, sub: subTx, glyph: glyph || '◆' };
  }
  function reg(src){ SRC.push(src); return SRC.length - 1; }
  const tile = (src, cls) => {
    const p = parts(src); if(!p.txt) return '';
    return '<button type="button" class="nv2-t ' + (cls||'') + '" data-i="' + reg(src) + '">' +
      '<i>' + esc(p.glyph) + '</i><b>' + esc(p.txt) + '</b>' + (p.sub ? '<em>' + esc(p.sub) + '</em>' : '') + '</button>';
  };

  /* «С чего начать» — четыре главных действия, ради которых приходят */
  const START = [
    { g:'◐', t:'Подобрать образ', s:'3 минуты · под фигуру и бюджет', a:'goQuiz()', c:'25,198,247' },
    { g:'✓', t:'Брать или ширпотреб?', s:'проверка вещи до заказа', a:'openCheck()', c:'255,184,76' },
    { g:'◉', t:'Примерить на себе', s:'вещь из любого магазина', a:'openTryLink()', c:'242,166,198' },
    { g:'✦', t:'ИИ-фотосессия', s:'6 портретов из селфи', a:'openShoot()', c:'199,157,242' }
  ];

  const START_RE = /(goQuiz|openCheck|openTryLink|openShoot)\(/;
  const BUY_RE = /(openCart|openShops|openBra|openCare)\(/;
  function build(){
    SRC = [];
    const nav = document.querySelector('header .topnav');
    /* по умолчанию все группы свёрнуты — сначала видно четыре главных действия */
    let opened = -1; try{ const v = localStorage.getItem(KEY); if(v !== null) opened = +v; }catch(e){}
    let html = '<div class="nv2" role="dialog" aria-label="Разделы LOOKA"><div class="nv-grab"></div>' +
      '<div class="nv2-head"><b>LOO<em>KA</em></b><button type="button" class="nv2-x" onclick="navSheetClose()" aria-label="Закрыть">✕</button></div>' +
      '<button type="button" class="nv2-find" onclick="navSheetClose();setTimeout(function(){if(window.openFind)openFind()},80)">' +
        '<svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="7.8" cy="7.8" r="5.4"/><path d="M11.9 11.9 16 16"/></svg>' +
        '<span>Найти раздел или ответ…</span></button>' +
      '<div class="nv2-k">С чего начать</div><div class="nv2-start">' +
      START.map(x => '<button type="button" class="nv2-s" style="--c:' + x.c + '" data-a="' + esc(x.a) + '"><i>' + x.g + '</i><b>' + x.t + '</b><em>' + x.s + '</em></button>').join('') +
      '</div>';
    let gi = 0; const loose = [];
    const group = (title, items) => {
      if(!items.length) return;
      const c = COLORS[gi % COLORS.length];
      const open = opened === gi;
      html += '<section class="nv2-g' + (open ? ' open' : '') + '" style="--c:' + c + '" data-g="' + gi + '">' +
        '<button type="button" class="nv2-gh" aria-expanded="' + open + '"><span class="nv2-dot"></span><b>' + esc(title) + '</b>' +
        '<small>' + items.length + '</small><i><svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true"><path d="M3 5l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></i></button>' +
        '<div class="nv2-grid">' + items.map(it => tile(it)).join('') + '</div></section>';
      gi++;
    };
    if(nav){
      [...nav.children].forEach(node => {
        const dd = node.querySelector && node.querySelector('.dd');
        if(dd){
          const head = node.querySelector('a,button');
          const title = parts(head).txt.replace(/NEW$/,'').trim();
          /* то, что уже стоит в «С чего начать», в группах не повторяем */
          const items = [...dd.querySelectorAll('button,a')].filter(it => !START_RE.test(it.getAttribute('onclick') || ''));
          if(title === 'Гардероб'){
            /* 14 пунктов в одной группе — много: покупки выносим отдельно */
            const buy = items.filter(it => BUY_RE.test(it.getAttribute('onclick') || ''));
            group('Гардероб', items.filter(it => buy.indexOf(it) < 0));
            group('Покупки', buy);
          } else group(title, items);
        } else if(node.matches && !node.matches('.nav-find,.nav-acc')){
          /* «Мой LOOKA» и «Паспорт» видны только после входа — как и в шапке */
          if(node.classList.contains('only-in') && getComputedStyle(node).display === 'none') return;
          loose.push(node);
        }
      });
    }
    if(loose.length) html += '<div class="nv2-k">Ещё</div><div class="nv2-more">' + loose.map(n => tile(n, 'sm')).join('') + '</div>';
    const unl = window.lkUnlimUntil && lkUnlimUntil();
    html += '<div class="nv2-foot">' +
      '<button type="button" class="nv2-acc" data-a="navSheetClose();var b=document.getElementById(\'navAcc\');if(b)b.click()">' +
        '<i>◉</i><span>' + esc((document.querySelector('#navAcc span')||{}).textContent || 'Войти') + '</span></button>' +
      (unl ? '<span class="nv2-unl">∞ безлимит до ' + new Date(unl).toLocaleDateString('ru-RU',{day:'numeric',month:'long'}) + '</span>'
           : '<button type="button" class="nv2-pay" data-a="pickPlan(\'unlim\');openPay()"><b>∞ Безлимит</b><span>990 ₽ · 30 дней</span></button>') +
      '</div></div>';
    return html;
  }

  window.navSheet = ()=>{
    let ov = document.getElementById('nvOv');
    if(!ov){
      ov = document.createElement('div'); ov.id = 'nvOv'; ov.className = 'nv-ov';
      ov.addEventListener('click', e => {
        if(e.target === ov){ navSheetClose(); return; }
        const gh = e.target.closest('.nv2-gh');
        if(gh){ const g = gh.parentNode; const on = !g.classList.contains('open');
          ov.querySelectorAll('.nv2-g.open').forEach(x => { x.classList.remove('open'); x.querySelector('.nv2-gh').setAttribute('aria-expanded','false'); });
          if(on){ g.classList.add('open'); gh.setAttribute('aria-expanded','true');
            setTimeout(() => { try{ g.scrollIntoView({ block:'nearest', behavior:'smooth' }); }catch(_){} }, 60); }
          try{ localStorage.setItem(KEY, on ? g.dataset.g : '-1'); }catch(_){}
          return; }
        const t = e.target.closest('[data-i]');
        if(t){ const src = SRC[+t.dataset.i]; navSheetClose(); if(src) setTimeout(() => src.click(), 60); return; }
        const a = e.target.closest('[data-a]');
        if(a){ const code = a.getAttribute('data-a'); navSheetClose();
          setTimeout(() => { try{ (new Function(code))(); }catch(_){} }, 60); }
      });
      document.body.appendChild(ov);
    }
    ov.innerHTML = build();
    ov.classList.add('on');
    document.body.style.overflow = 'hidden';
    document.body.classList.add('nv-open');
  };
  window.navSheetClose = ()=>{
    const o = document.getElementById('nvOv');
    if(o) o.classList.remove('on');
    document.body.style.overflow = '';
    document.body.classList.remove('nv-open');
  };
  document.addEventListener('keydown', e => { if(e.key === 'Escape') navSheetClose(); });

  /* ===== НИЖНЯЯ ПАНЕЛЬ НА ТЕЛЕФОНЕ =====
     Пять главных кнопок всегда под большим пальцем: не нужно листать наверх к меню,
     чтобы перейти из курса в примерку. На планшете и компьютере её нет — там есть шапка. */
  const TABS = [
    { g:'⌂', t:'Главная', a:()=>window.goHome && goHome(), k:'home' },
    { g:'✦', t:'Образ',   a:()=>window.goQuiz && goQuiz(), k:'quiz' },
    { g:'◉', t:'Примерка', a:()=>window.openTryLink && openTryLink(), k:'try' },
    { g:'▤', t:'Курсы',   a:()=>window.openCourses && openCourses(), k:'learn' },
    { g:'☰', t:'Меню',    a:()=>navSheet(), k:'menu' }
  ];
  function bar(){
    if(document.getElementById('tabBar')) return;
    const b = document.createElement('nav');
    b.id = 'tabBar'; b.setAttribute('aria-label', 'Главные разделы');
    b.innerHTML = TABS.map((x, i) => '<button type="button" data-k="' + x.k + '" data-t="' + i + '"><i>' + x.g + '</i><span>' + x.t + '</span></button>').join('');
    b.addEventListener('click', e => {
      const t = e.target.closest('[data-t]'); if(!t) return;
      if(t.dataset.k !== 'menu') navSheetClose();
      try{ TABS[+t.dataset.t].a(); }catch(_){}
      mark(t.dataset.k);
    });
    document.body.appendChild(b);
    document.body.classList.add('has-tabbar');
    mark('home');
  }
  function mark(k){
    const b = document.getElementById('tabBar'); if(!b) return;
    b.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.k === k && k !== 'menu'));
  }
  /* подсветка следует за тем, какая страница открыта */
  const sync = () => {
    /* точные id разделов: «res» раньше ловил любое слово с этими буквами, а фотосессия подсвечивала «Примерку» */
    const id = (location.hash || '').replace(/^#/, '').split(/[/?=]/)[0];
    const TRY = { tryLinkPage:1, studioPage:1, lookrefPage:1 }, LEARN = { coursePage:1, artPage:1, proPage:1 }, QUIZ = { quiz:1, results:1, quizPage:1 };
    mark(!id ? 'home' : LEARN[id] ? 'learn' : TRY[id] ? 'try' : QUIZ[id] ? 'quiz' : '');
  };
  addEventListener('hashchange', sync);
  addEventListener('popstate', sync);
  /* страницы открываются через openPage/goHome и меняют адрес без события hashchange */
  setTimeout(() => {
    ['openPage','goHome','closePage'].forEach(n => { const f = window[n]; if(typeof f !== 'function' || f.__tb) return;
      const w = function(){ const r = f.apply(this, arguments); setTimeout(sync, 80); return r; }; w.__tb = 1; window[n] = w; });
  }, 1500);
  /* в нашем Android-приложении панель тоже нужна, а при печати и в окне документа — нет */
  if(!/print=/.test(location.search)){
    if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bar); else bar();
  }
})();
(function(){
  /* пока идёт прокрутка — убираем плавающую кнопку с глаз */
  let st = null;
  window.addEventListener('scroll', ()=>{
    document.body.classList.add('scrolling');
    clearTimeout(st); st = setTimeout(()=>document.body.classList.remove('scrolling'), 520);
  }, {passive:true});
})();
(function(){
  const upd = el => { try{ el.classList.toggle('at-end', el.scrollLeft + el.clientWidth >= el.scrollWidth - 2); }catch(e){} };
  const bind = () => document.querySelectorAll('.ab-tabs, .my-tabs, header .topnav').forEach(el=>{
    if(el.dataset.fade) return; el.dataset.fade='1';
    upd(el); el.addEventListener('scroll', ()=>upd(el), {passive:true});
    /* открыли раздел — его вкладка видна целиком, а не спрятана за правым краем */
    if('IntersectionObserver' in window) new IntersectionObserver(es=>{
      if(!es[es.length-1].isIntersecting) return;
      const t = el.querySelector('.on');
      if(t && el.scrollWidth > el.clientWidth + 2){ const a = t.getBoundingClientRect(), b = el.getBoundingClientRect(); el.scrollLeft += a.left - b.left - (b.width - a.width)/2; }
      upd(el);
    }).observe(el);
  });
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind); else bind();
  setInterval(bind, 1500);   /* вкладки появляются вместе со страницами разделов */
})();

/* ===== открытое окно (вход, оплата, профиль, нужна оплата) поверх всего =====
   Пока окно открыто: нижняя панель и баннер cookies прячутся (они его перекрывали),
   фон не прокручивается, Esc закрывает окно оплаты и профиля. */
(function(){
  'use strict';
  var SEL = '.pay-ov.on, .au-ov.open, .lk-ov.open';
  var check = function(){
    var on = !!document.querySelector(SEL);
    /* меняем, только если правда поменялось: любая запись класса — это событие для наблюдателя,
       и без этой проверки он запускал сам себя на каждом кадре */
    if(document.body.classList.contains('ov-open') === on) return;
    if(on) document.body.classList.add('ov-open'); else document.body.classList.remove('ov-open');
    document.documentElement.style.overflow = on ? 'hidden' : '';
  };
  var t = 0;
  var go = function(){ if(t) return; t = (window.requestAnimationFrame || setTimeout)(function(){ t = 0; check(); }); };
  var start = function(){ try{ new MutationObserver(go).observe(document.body, { attributes:true, attributeFilter:['class'], subtree:true, childList:true }); }catch(e){} check(); };
  if(document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  document.addEventListener('keydown', function(e){
    if(e.key !== 'Escape') return;
    var p = document.querySelector('#payOv.on'); if(p && window.closePay){ closePay(); return; }
    var f = document.querySelector('#profOv.on'); if(f && window.closeProfile){ closeProfile(); }
  });
})();

/* ===== бесконечные анимации — только на экране =====
   На сайте одновременно крутилось ~140 декоративных анимаций (переливы, свечения, частицы),
   большинство — далеко за краем экрана. Средний телефон тратил на них до половины каждой секунды.
   Теперь каждая бесконечная анимация ставится на паузу, когда её элемент не виден, и продолжается,
   когда он появляется. На экране всё выглядит как раньше. */
(function(){
  'use strict';
  if(typeof document.getAnimations !== 'function' || typeof IntersectionObserver !== 'function') return;
  var byEl = typeof WeakMap === 'function' ? new WeakMap() : null; if(!byEl) return;
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){
      var list = byEl.get(e.target) || [];
      list.forEach(function(a){ try{ if(e.isIntersecting && !document.hidden){ if(a.playState === 'paused') a.play(); } else if(a.playState === 'running') a.pause(); }catch(x){} });
    });
  }, { rootMargin: '120px' });
  var seen = typeof WeakSet === 'function' ? new WeakSet() : null;
  var scan = function(){
    var as; try{ as = document.getAnimations(); }catch(e){ return; }
    as.forEach(function(a){
      try{
        if(!seen || seen.has(a)) return;
        var t = a.effect && a.effect.getTiming ? a.effect.getTiming() : null;
        if(!t || t.iterations !== Infinity) return;
        var el = a.effect.target; if(!el || el.nodeType !== 1) return;
        seen.add(a);
        var list = byEl.get(el); if(!list){ list = []; byEl.set(el, list); io.observe(el); }
        list.push(a);
      }catch(e){}
    });
  };
  var t = 0; var later = function(){ clearTimeout(t); t = setTimeout(scan, 700); };
  if(document.readyState === 'complete') later(); else window.addEventListener('load', later);
  /* новые разделы и карточки приносят новые анимации — пересматриваем после переходов */
  ['openPage','goHome','closePage'].forEach(function(n){ setTimeout(function(){ var f = window[n]; if(typeof f !== 'function' || f.__anim) return;
    var w = function(){ var r = f.apply(this, arguments); later(); return r; }; w.__anim = 1; w.__tb = f.__tb; window[n] = w; }, 1800); });
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) later(); });
  setTimeout(later, 4000);
})();
