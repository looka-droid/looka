/* ================= КУРСЫ КАК ИГРА: опыт, уровни, серия дней, значки =================
   Учиться хочется, когда видно продвижение. Поэтому каждый урок, день программы
   и пройденный тест дают опыт, опыт складывается в уровни с именами, дни подряд —
   в серию, а важные шаги — в значки. Всё считается из того же прогресса курсов
   (looka_course), ничего нового человеку заполнять не нужно, работает без входа.
   Свой у модуля только журнал дней и уже показанных значков: looka_game. */
(function(){
  'use strict';
  const LEVELS = [
    [0,'Новичок'],[60,'Любопытная'],[160,'Ученица'],[320,'Практик'],[520,'Уверенная'],
    [780,'Знаток'],[1100,'Эксперт'],[1500,'Мастер'],[2000,'Профи'],[2700,'Икона стиля']
  ];
  const XP_LESSON = 20, XP_DAY = 15, XP_QUIZ = 30, XP_PERFECT = 20;
  const BADGES = [
    ['first','◆','Первый шаг','первый урок пройден'],
    ['five','✦','Разогрелась','5 уроков'],
    ['twenty','✸','Не остановить','20 уроков'],
    ['quiz','✓','Отличница','тест без ошибок'],
    ['s3','🔥','Три дня подряд','учились 3 дня подряд'],
    ['s7','⚡','Неделя силы','7 дней подряд'],
    ['grad','🎓','Выпускница','курс пройден целиком'],
    ['pro','PRO','Профессия','первый урок профкурса']
  ];
  const ls = (k, d) => { try{ return JSON.parse(localStorage.getItem(k) || 'null') || d; }catch(e){ return d; } };
  const G = () => { const g = ls('looka_game', null) || {}; g.days = g.days || []; g.seen = g.seen || {}; return g; };
  const saveG = g => { try{ localStorage.setItem('looka_game', JSON.stringify(g)); }catch(e){} };
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function stats(){
    const P = ls('looka_course', {});
    const done = P.done || {}, qz = P.qz || {};
    let lessons = 0, days = 0, quiz = 0, perfect = 0, proL = 0;
    Object.keys(done).forEach(k => { if(!done[k]) return;
      if(/:d\d+$/.test(k)) days++; else { lessons++; if(/_pro:/.test(k)) proL++; } });
    Object.keys(qz).forEach(k => { const r = qz[k]; if(!r) return;
      if(r.best >= 2) quiz++; if(r.total && r.best >= r.total) perfect++; });
    const xp = lessons * XP_LESSON + days * XP_DAY + quiz * XP_QUIZ + perfect * XP_PERFECT;
    /* пройденные курсы целиком: у каждого курса все уроки отмечены */
    let grads = 0;
    try{ (window.CR_COURSES || []).forEach(c => { let all = true, n = 0;
      c.mods.forEach((m, mi) => m.ls.forEach((_, li) => { n++; if(!done[c.k + ':' + mi + ':' + li]) all = false; }));
      if(n && all) grads++; }); }catch(e){}
    return { xp, lessons, days, quiz, perfect, proL, grads, P };
  }
  function level(xp){
    let i = 0; while(i + 1 < LEVELS.length && xp >= LEVELS[i + 1][0]) i++;
    const cur = LEVELS[i][0], next = LEVELS[i + 1] ? LEVELS[i + 1][0] : null;
    return { n: i + 1, name: LEVELS[i][1], cur, next, pct: next ? Math.round((xp - cur) / (next - cur) * 100) : 100,
      left: next ? next - xp : 0, nextName: LEVELS[i + 1] ? LEVELS[i + 1][1] : '' };
  }
  function streakOf(days){
    const set = {}; days.forEach(d => set[d] = 1);
    let s = 0; const d = new Date();
    /* сегодня ещё не учились — серия не сгорает до конца дня, считаем со вчера */
    if(!set[today()]) d.setDate(d.getDate() - 1);
    for(;;){ const k = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); if(!set[k]) break; s++; d.setDate(d.getDate() - 1); }
    return s;
  }
  function earned(st, streak){
    return { first: st.lessons >= 1, five: st.lessons >= 5, twenty: st.lessons >= 20, quiz: st.perfect >= 1,
      s3: streak >= 3, s7: streak >= 7, grad: st.grads >= 1, pro: st.proL >= 1 };
  }

  /* ---------- праздник ---------- */
  function confetti(){
    if(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = document.createElement('div'); box.className = 'gm-conf';
    const cols = ['#19C6F7','#C79DF2','#F2A6C6','#7CF0B2','#FFC46B','#fff'];
    for(let i = 0; i < 70; i++){ const s = document.createElement('i');
      s.style.left = Math.random() * 100 + '%'; s.style.background = cols[i % cols.length];
      s.style.animationDelay = (Math.random() * .5) + 's'; s.style.animationDuration = (1.4 + Math.random()) + 's';
      s.style.transform = 'rotate(' + (Math.random() * 360) + 'deg)'; box.appendChild(s); }
    document.body.appendChild(box); setTimeout(() => box.remove(), 2800);
  }
  function floatXp(n){
    const el = document.createElement('div'); el.className = 'gm-float'; el.textContent = '+' + n + ' опыта';
    document.body.appendChild(el); setTimeout(() => el.remove(), 1900);
  }
  function levelUp(L){
    confetti();
    let ov = document.getElementById('gmLv');
    if(!ov){ ov = document.createElement('div'); ov.id = 'gmLv'; ov.className = 'gm-lv';
      ov.addEventListener('click', e => { if(e.target === ov || e.target.closest('.gm-lv-ok')) ov.classList.remove('on'); });
      document.body.appendChild(ov); }
    ov.innerHTML = '<div class="gm-lv-card"><div class="gm-lv-k">новый уровень</div><div class="gm-lv-n">' + L.n + '</div>' +
      '<h3>' + esc(L.name) + '</h3><p>' + (L.next ? 'До уровня «' + esc(L.nextName) + '» — ' + L.left + ' опыта. Так держать!' : 'Вы на вершине. Это редкость.') + '</p>' +
      '<button type="button" class="btn primary gm-lv-ok">Ура, дальше ✦</button></div>';
    ov.classList.add('on');
  }

  /* ---------- панель игрока над курсами ---------- */
  function panel(st, L, streak, got, g){
    const P = st.P;
    const C = (window.CR_COURSES || []).find(c => c.k === P.open) ||
              (window.CR_COURSES || []).find(c => c.mods.some((m, mi) => m.ls.some((_, li) => (P.done || {})[c.k + ':' + mi + ':' + li]))) ||
              (window.CR_COURSES || [])[0];
    let next = null;
    if(C) C.mods.some((m, mi) => m.ls.some((l, li) => { if(!(P.done || {})[C.k + ':' + mi + ':' + li]){ next = { t: l.t, k: C.k, c: C.t }; return true; } return false; }));
    const learnedToday = g.days.indexOf(today()) >= 0;
    return '<section class="gm-p">' +
      '<div class="gm-me"><div class="gm-ring" style="--p:' + L.pct + '"><b>' + L.n + '</b><small>ур.</small></div>' +
        '<div class="gm-me-t"><span class="gm-k">ваш уровень</span><h3>' + esc(L.name) + '</h3>' +
        '<div class="gm-bar"><i style="width:' + L.pct + '%"></i></div>' +
        '<p>' + st.xp + ' опыта' + (L.next ? ' · до «' + esc(L.nextName) + '» ещё ' + L.left : ' · максимум') + '</p>' +
        /* счётчики — строкой под уровнем, а не тремя большими плитками */
        '<div class="gm-mini"><span class="' + (streak ? 'hot' : '') + '">🔥 <b>' + streak + '</b> ' + (window.plural ? plural(streak, 'день', 'дня', 'дней') : 'дн.') + ' подряд</span>' +
          '<span>✓ <b>' + st.lessons + '</b> ' + (window.plural ? plural(st.lessons, 'урок', 'урока', 'уроков') : 'уроков') + '</span>' +
          '<span>★ <b>' + st.quiz + '</b> ' + (window.plural ? plural(st.quiz, 'тест', 'теста', 'тестов') : 'тестов') + '</span></div>' +
      '</div></div>' +
      (next ? '<button type="button" class="gm-next" onclick="crOpen(\'' + next.k + '\')"><span class="gm-k">' + (learnedToday ? 'ещё один — и серия крепче' : 'задание на сегодня · +' + XP_LESSON + ' опыта') + '</span>' +
        '<b>' + esc(next.t) + '</b><em>' + esc(next.c) + ' →</em></button>' : '') +
      /* значки и правила — свёрнуты: на телефоне они занимали полтора экрана до первого курса */
      '<details class="gm-bdw"' + (window.__gmBdOpen ? ' open' : '') + ' ontoggle="window.__gmBdOpen=this.open">' +
        '<summary>Значки <em>' + BADGES.filter(b => got[b[0]]).length + ' из ' + BADGES.length + '</em><span>' + BADGES.map(b => '<i class="' + (got[b[0]] ? 'on' : '') + '">' + b[1] + '</i>').join('') + '</span></summary>' +
        '<div class="gm-bd">' + BADGES.map(b => '<div class="gm-b' + (got[b[0]] ? ' on' : '') + '" title="' + esc(b[3]) + '"><i>' + b[1] + '</i><b>' + esc(b[2]) + '</b><span>' + esc(b[3]) + '</span></div>').join('') + '</div>' +
        '<p class="gm-how">Урок — +' + XP_LESSON + ' опыта, день программы — +' + XP_DAY + ', тест — +' + XP_QUIZ + ', без ошибок — ещё +' + XP_PERFECT + '. Пропустили день — серия начнётся заново, уровни и значки останутся.</p>' +
      '</details>' +
      '</section>';
  }

  function render(){
    const box = document.getElementById('crBox'); if(!box) return;
    const st = stats(), L = level(st.xp), g = G();
    /* опыт вырос — запоминаем день для серии и празднуем */
    if(typeof g.xp === 'number' && st.xp > g.xp){
      if(g.days.indexOf(today()) < 0) g.days.push(today());
      g.days = g.days.slice(-120);
      floatXp(st.xp - g.xp);
      if(level(g.xp).n < L.n) setTimeout(() => levelUp(L), 400);
    }
    g.xp = st.xp;
    const streak = streakOf(g.days);
    const got = earned(st, streak);
    const fresh = BADGES.filter(b => got[b[0]] && !g.seen[b[0]]);
    fresh.forEach(b => g.seen[b[0]] = Date.now());
    saveG(g);
    if(fresh.length && st.xp > 0) setTimeout(() => { if(window.myToast) myToast('Новый значок: ' + fresh[0][2] + ' ' + fresh[0][1]); }, 900);
    const old = box.querySelector('.gm-p'); if(old) old.remove();
    box.insertAdjacentHTML('afterbegin', panel(st, L, streak, got, g));
  }
  window.gameRender = render;

  function hook(){
    if(typeof window.renderCourses !== 'function' || window.renderCourses.__gm) return false;
    const orig = window.renderCourses;
    const wrapped = function(){ const r = orig.apply(this, arguments); try{ render(); }catch(e){} return r; };
    wrapped.__gm = 1; window.renderCourses = wrapped;
    /* тест сохраняет результат и рисует своё окно, не перерисовывая страницу — догоняем при закрытии */
    document.addEventListener('click', e => { if(e.target.closest && e.target.closest('.prz-card, .qz-card, #crView')) setTimeout(() => { try{ render(); }catch(_){} }, 350); }, true);
    return true;
  }
  if(!hook()){ const t = setInterval(() => { if(hook()) clearInterval(t); }, 300); setTimeout(() => clearInterval(t), 15000); }
})();
