
/* ================= СООБЩЕНИЯ, ПОДПИСКИ И ПРОФИЛИ ================= */
(function(){
'use strict';
const API = ()=>String(typeof LOOKA_API!=='undefined' ? LOOKA_API : (window.LOOKA_API||'')).replace(/\/$/,'');
const tok = ()=>{ try{ return (JSON.parse(localStorage.getItem('looka_session')||'null')||{}).token || null; }catch(e){ return null; } };
const toast = m => (window.myToast ? myToast(m) : 0);
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LOOKA_UID = 'looka:anna';

/* Перегрузка модели на стороне Google — самая частая причина «не собирается образ».
   Это временно и почти всегда проходит за несколько секунд, поэтому не показываем
   ошибку сразу, а молча ждём и пробуем ещё раз. */
window.AI_BUSY_RE = /перегруж|высок(ая|ий) спрос|high demand|overload|UNAVAILABLE|503|500|502/i;
window.aiWaitNote = n=>{
  const t = n === 1 ? 'Модель занята — пробую ещё раз…' : 'Всё ещё занята — последняя попытка…';
  const st = document.getElementById('wtStage'); if(st) st.textContent = t;
  const se = document.getElementById('wtWaitS'); if(se) se.textContent = 'ждём освобождения модели';
  const tip = document.querySelector('#trOut .tip'); if(tip) tip.textContent = t;
  try{ if(window.myToast) myToast(t); }catch(e){}
};
async function api(p, body, _try){
  const t = tok(); if(!t) throw new Error('нужен вход');
  const o = { headers:{ Authorization:'Bearer '+t } };
  if(body){ o.method='POST'; o.headers['Content-Type']='application/json'; o.body=JSON.stringify(body); }
  const r = await fetch(API()+p, o);
  let j={}; try{ j = await r.json(); }catch(e){}
  if(!r.ok){
    const msg = (j && j.error) ? (typeof j.error === 'string' ? j.error : JSON.stringify(j.error)) : ('сервер ответил '+r.status);
    const n = (_try||0) + 1;
    if(n <= 2 && (r.status >= 500 || window.AI_BUSY_RE.test(msg))){
      aiWaitNote(n);
      await new Promise(s=>setTimeout(s, n * 4000));
      return api(p, body, n);
    }
    throw new Error(msg);
  }
  return j;
}

/* ---- оформление переписки: блёстки ---- */
/* [название, фон, цвет блёсток, кружок в выборе, цвет пятна 1, цвет пятна 2] */
const THEMES = {
  glam:  ['Гламур',  'radial-gradient(120% 90% at 50% 0%,rgba(255,95,176,.22),transparent 62%),linear-gradient(180deg,rgba(255,95,176,.1),rgba(10,11,16,0))', 'rgba(255,170,215,.95)', 'linear-gradient(135deg,#FF5FB0,#FFB6DD)', 'rgba(255,95,176,.5)','rgba(255,182,221,.4)'],
  gold:  ['Золото',  'radial-gradient(120% 90% at 50% 0%,rgba(255,214,120,.2),transparent 62%),linear-gradient(180deg,rgba(255,180,80,.09),rgba(10,11,16,0))',  'rgba(255,224,150,.95)', 'linear-gradient(135deg,#FFD678,#FFA94D)', 'rgba(255,214,120,.42)','rgba(255,138,46,.32)'],
  ice:   ['Лёд',     'radial-gradient(120% 90% at 50% 0%,rgba(25,198,247,.2),transparent 62%),linear-gradient(180deg,rgba(25,198,247,.08),rgba(10,11,16,0))',   'rgba(170,230,255,.95)', 'linear-gradient(135deg,#19C6F7,#9BE8FF)', 'rgba(25,198,247,.45)','rgba(155,232,255,.35)'],
  lilac: ['Сирень',  'radial-gradient(120% 90% at 50% 0%,rgba(199,157,242,.22),transparent 62%),linear-gradient(180deg,rgba(199,157,242,.09),rgba(10,11,16,0))','rgba(221,196,255,.95)', 'linear-gradient(135deg,#C79DF2,#E6D4FF)', 'rgba(199,157,242,.45)','rgba(230,212,255,.35)'],
  mint:  ['Мята',    'radial-gradient(120% 90% at 50% 0%,rgba(124,240,178,.18),transparent 62%),linear-gradient(180deg,rgba(124,240,178,.07),rgba(10,11,16,0))','rgba(180,250,215,.95)', 'linear-gradient(135deg,#7CF0B2,#C8FFE4)', 'rgba(124,240,178,.38)','rgba(200,255,228,.3)'],
  night: ['Ночь',    'none', 'rgba(255,255,255,.7)', 'linear-gradient(135deg,#2B2F42,#555B78)', 'rgba(90,100,135,.42)','rgba(40,46,66,.5)'],
  /* оформления в духе названных эстетик — рисунки свои, без чужих логотипов и персонажей */
  runway:  ['Подиум',          'radial-gradient(130% 100% at 50% 0%,rgba(255,74,146,.3),transparent 60%),linear-gradient(180deg,rgba(255,158,196,.14),rgba(10,11,16,0) 70%)', 'rgba(255,214,232,.95)', 'linear-gradient(135deg,#FF4A92,#FFCBA4)', 'rgba(255,74,146,.55)','rgba(255,203,164,.42)'],
  doll:    ['Кукольный Y2K',   'radial-gradient(120% 95% at 50% 0%,rgba(226,66,214,.3),transparent 58%),linear-gradient(180deg,rgba(150,80,255,.16),rgba(10,11,16,0) 72%)',  'rgba(255,196,255,.95)', 'linear-gradient(135deg,#E242D6,#8A5CFF)', 'rgba(226,66,214,.55)','rgba(138,92,255,.45)'],
  fairy:   ['Фея',             'radial-gradient(130% 100% at 50% 0%,rgba(90,226,220,.26),transparent 58%),linear-gradient(200deg,rgba(176,122,255,.18),rgba(10,11,16,0) 70%)','rgba(206,255,250,.95)', 'linear-gradient(135deg,#5AE2DC,#B07AFF)', 'rgba(90,226,220,.5)','rgba(176,122,255,.45)'],
  plastic: ['Розовый пластик', 'radial-gradient(120% 90% at 50% 0%,rgba(255,105,180,.34),transparent 62%),linear-gradient(180deg,rgba(255,140,200,.18),rgba(10,11,16,0) 68%)','rgba(255,220,238,.95)', 'linear-gradient(135deg,#FF69B4,#FFA7D6)', 'rgba(255,105,180,.55)','rgba(255,167,214,.42)'],
  money:   ['Старые деньги',   'radial-gradient(130% 100% at 50% 0%,rgba(198,170,118,.2),transparent 60%),linear-gradient(180deg,rgba(28,42,64,.4),rgba(10,11,16,0) 74%)',   'rgba(232,214,176,.9)',  'linear-gradient(135deg,#C6AA76,#1C2A40)', 'rgba(198,170,118,.35)','rgba(28,42,64,.6)'],
  chrome:  ['Хром',            'radial-gradient(120% 90% at 50% 0%,rgba(150,166,190,.24),transparent 58%),linear-gradient(180deg,rgba(255,138,46,.12),rgba(10,11,16,0) 70%)','rgba(214,228,248,.9)',  'linear-gradient(135deg,#96A6BE,#FF8A2E)', 'rgba(150,166,190,.4)','rgba(255,138,46,.3)'],
  kawaii:  ['Каваи',           'radial-gradient(120% 95% at 50% 0%,rgba(255,183,206,.3),transparent 60%),linear-gradient(180deg,rgba(255,236,224,.16),rgba(10,11,16,0) 72%)','rgba(255,232,240,.95)', 'linear-gradient(135deg,#FFB7CE,#FFF0DC)', 'rgba(255,183,206,.5)','rgba(255,240,220,.4)'],
  /* ——— космическое семейство: глубина даётся несколькими слоями звёзд,
         которые плывут с разной скоростью, — отсюда ощущение расстояния ——— */
  cosmos:  ['Космос',          'radial-gradient(130% 100% at 50% 0%,rgba(84,66,196,.28),transparent 58%),linear-gradient(180deg,rgba(10,10,28,.6),rgba(6,6,16,0) 72%)', 'rgba(220,226,255,.95)', 'radial-gradient(circle at 32% 30%,#8E7CF5,#140F33 72%)', 'rgba(110,86,230,.42)','rgba(36,180,220,.3)'],
  nebula:  ['Туманность',      'radial-gradient(120% 95% at 42% 10%,rgba(226,66,150,.26),transparent 56%),radial-gradient(110% 90% at 70% 60%,rgba(56,120,255,.22),transparent 60%)', 'rgba(255,214,240,.95)', 'radial-gradient(circle at 34% 28%,#FF6FC8,#2A1152 74%)', 'rgba(226,66,150,.45)','rgba(56,120,255,.38)'],
  aurora:  ['Северное сияние', 'radial-gradient(130% 100% at 50% 100%,rgba(60,240,180,.24),transparent 58%),linear-gradient(180deg,rgba(8,14,32,.55),rgba(6,10,22,0) 70%)', 'rgba(206,255,236,.95)', 'linear-gradient(160deg,#3CF0B4,#2A6CF0 70%)', 'rgba(60,240,180,.4)','rgba(42,108,240,.4)'],
  press:   ['Редакция',        'radial-gradient(130% 100% at 50% 0%,rgba(255,255,255,.12),transparent 58%),linear-gradient(180deg,rgba(214,32,52,.14),rgba(10,11,16,0) 68%)','rgba(255,255,255,.85)', 'linear-gradient(135deg,#F2F3F7 55%,#D62034 55%)', 'rgba(214,32,52,.22)','rgba(126,146,182,.34)']
};
/* у этих оформлений блёсток нет — характер держится на цвете и контрасте */
const THEME_NOSPARK = ['night','money','chrome','press'];
/* у космических оформлений свой набор слоёв: звёздные планы и падающие звёзды */
const THEME_SPACE = ['cosmos','nebula','aurora'];
const sparkles = ()=>{
  let h = '';
  for(let i=0;i<26;i++){
    const x = (i*37 % 97) + 1, y = (i*53 % 93) + 2, sz = 2 + (i % 4);
    h += `<i style="left:${x}%;top:${y}%;width:${sz}px;height:${sz}px;--d:${(3.4+(i%5)*.7).toFixed(1)}s;--dl:${(i*.21).toFixed(2)}s"></i>`;
  }
  return h;
};
/* крупные мягкие пятна, которые медленно плавают — именно они дают ощущение живого фона */
/* Фон откликается на разговор: пришло или ушло сообщение — по нему проходит волна,
   частицы на мгновение оживают. Это превращает фон из обоев в часть переписки. */
window.msPulse = (mine)=>{
  const main = document.getElementById('msgMain'); if(!main) return;
  const w = main.querySelector('.ms-wave'); if(!w) return;
  w.classList.toggle('me', !!mine);
  w.classList.remove('go'); void w.offsetWidth; w.classList.add('go');
  main.classList.remove('lively'); void main.offsetWidth; main.classList.add('lively');
  setTimeout(()=>main.classList.remove('lively'), 2600);
};
const auraHtml = (space)=>'<span class="ms-ab a1"></span><span class="ms-ab a2"></span>'
  + '<span class="ms-pat"></span><span class="ms-pat p2"></span><span class="ms-pat p3"></span>'
  + (space ? '<span class="ms-shoot"></span><span class="ms-shoot s2"></span>' : '')
  + '<span class="ms-gl"></span><span class="ms-veil"></span><span class="ms-wave"></span>';
/* парящие вверх шарики-боке: заметнее блёсток и не мельтешат */
/* частицы: форма и повадка свои у каждого оформления */
const motes = (n)=>{
  let h = '';
  const cnt = n || 16;
  for(let i=0;i<cnt;i++){
    const x = (i*61 % 94) + 3, sz = 7 + (i % 5) * 6, rot = (i*53) % 360;
    h += `<span class="ms-mo" style="left:${x}%;width:${sz}px;height:${sz}px;--d:${(12+(i%6)*4).toFixed(1)}s;--dl:${(i*1.1).toFixed(2)}s;--o:${(0.3+(i%4)*0.17).toFixed(2)};--r:${rot}deg;--sw:${((i%5)-2)*34}px"></span>`;
  }
  return h;
};
/* оформление и обои хранятся на каждого человека отдельно */
const TBKEY = 'looka_msg_theme_by', WKEY = 'looka_msg_wall';
const lsMap = k => { try{ return JSON.parse(localStorage.getItem(k)||'{}') || {}; }catch(e){ return {}; } };
const lsMapSave = (k, v)=>{ try{ localStorage.setItem(k, JSON.stringify(v)); return true; }catch(e){ return false; } };
const themeFor = uid => (uid && lsMap(TBKEY)[uid]) || M.theme;
const wallFor  = uid => (uid && lsMap(WKEY)[uid]) || '';

const applyTheme = (el, key, uid)=>{
  const t = THEMES[key] || THEMES.glam;
  const wall = wallFor(uid);
  /* своё фото: поверх него затемнение, иначе текст сообщений не читается */
  el.style.setProperty('--msg-bg', wall
    ? 'linear-gradient(180deg,rgba(8,9,14,.62),rgba(8,9,14,.86)), url("'+wall+'")'
    : t[1]);
  el.style.setProperty('--msg-spark', t[2]);
  el.style.setProperty('--msg-a1', t[4] || 'rgba(255,95,176,.45)');
  el.style.setProperty('--msg-a2', t[5] || 'rgba(199,157,242,.35)');
  el.classList.toggle('has-wall', !!wall);
  el.classList.toggle('calm', THEME_NOSPARK.indexOf(key) >= 0);
  el.dataset.theme = key;            /* узор выбирается по этому признаку в стилях */
  const bg = el.querySelector('.ms-bg');
  if(bg) bg.innerHTML = auraHtml(THEME_SPACE.indexOf(key) >= 0) + (wall ? '' : motes());
};

/* уменьшаем картинку перед сохранением: в браузере мало места, оригинал туда не влезет */
function wallShrink(file, max){
  return new Promise((res, rej)=>{
    const fr = new FileReader();
    fr.onerror = ()=>rej(new Error('не удалось прочитать файл'));
    fr.onload = ()=>{
      const im = new Image();
      im.onerror = ()=>rej(new Error('это не похоже на картинку'));
      im.onload = ()=>{
        const k = Math.min(1, max / Math.max(im.width, im.height));
        const c = document.createElement('canvas');
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        res(c.toDataURL('image/jpeg', 0.72));
      };
      im.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

let M = { tab:'ok', open:null, items:[], threads:[], card:null, theme:'glam', busy:false, poll:null };
const THKEY = 'looka_msg_theme';
try{ M.theme = localStorage.getItem(THKEY) || 'glam'; }catch(e){}

const initial = c => esc(String((c&&c.name)||'Г')[0].toUpperCase());
/* страна в профиле: код → флаг и название */
const CTRY = [['RU','🇷🇺','Россия'],['KZ','🇰🇿','Казахстан'],['BY','🇧🇾','Беларусь'],['UZ','🇺🇿','Узбекистан'],['AM','🇦🇲','Армения'],
  ['GE','🇬🇪','Грузия'],['AZ','🇦🇿','Азербайджан'],['KG','🇰🇬','Киргизия'],['DE','🇩🇪','Германия'],['PL','🇵🇱','Польша'],['RS','🇷🇸','Сербия'],
  ['CZ','🇨🇿','Чехия'],['ES','🇪🇸','Испания'],['FR','🇫🇷','Франция'],['IT','🇮🇹','Италия'],['GB','🇬🇧','Великобритания'],['NL','🇳🇱','Нидерланды'],
  ['PT','🇵🇹','Португалия'],['CY','🇨🇾','Кипр'],['TR','🇹🇷','Турция'],['AE','🇦🇪','ОАЭ'],['IL','🇮🇱','Израиль'],['TH','🇹🇭','Таиланд'],
  ['VN','🇻🇳','Вьетнам'],['CN','🇨🇳','Китай'],['ID','🇮🇩','Индонезия'],['US','🇺🇸','США'],['CA','🇨🇦','Канада'],['AR','🇦🇷','Аргентина'],
  ['BR','🇧🇷','Бразилия'],['AU','🇦🇺','Австралия']];
const ctryName = k => { const c = CTRY.find(x=>x[0]===k); return c ? c[1]+' '+c[2] : ''; };
/* Фото людей: только у тех, кто сам разрешил, и только для вошедших. Каждое качаем один раз за визит. */
const AVA = new Map();
function avaGet(pid){
  if(!pid || !tok() || !API()) return Promise.resolve('');
  if(!AVA.has(pid)) AVA.set(pid, api('/soc/ava?uid='+encodeURIComponent(pid))
    .then(j => /^data:image\/(jpeg|png|webp);base64,/.test(j.d||'') ? j.d : '').catch(()=>''));
  return AVA.get(pid);
}
const avAttr = c => (c && c.ava && c.uid) ? ` data-ava="${esc(c.uid)}"` : '';
window.socAvaFill = root => {
  (root||document).querySelectorAll('[data-ava]').forEach(el=>{
    const p = el.getAttribute('data-ava'); el.removeAttribute('data-ava');
    avaGet(p).then(d=>{ if(!d || !el.isConnected) return; el.textContent = ''; const im = new Image(); im.alt = ''; im.src = d; el.appendChild(im); el.classList.add('ph'); });
  });
};
const agoOf = ts => { const d = Math.floor((Date.now()-ts)/1000);
  if(d < 90) return 'только что'; if(d < 3600) return Math.floor(d/60)+' мин назад';
  if(d < 86400) return Math.floor(d/3600)+' ч назад';
  return new Date(ts).toLocaleDateString('ru-RU',{day:'numeric',month:'short'}); };
const timeOf = ts => { const d = new Date(ts||0);
  const now = new Date(); const sameDay = d.toDateString() === now.toDateString();
  return sameDay ? d.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})
                 : d.toLocaleDateString('ru-RU',{day:'numeric',month:'short'}) + ' ' + d.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}); };

/* ---------- страница ---------- */
window.openMsg = (withUid)=>{
  if(!tok()){ if(window.lkAuth) lkAuth('reg','Войдите, чтобы писать и получать сообщения'); return; }
  if(window.openPage) openPage('msgPage');
  M.open = withUid || M.open;
  setTimeout(()=>{ msgDraw(); msgLoad(); if(M.open) msgOpen(M.open); }, 60);
};

/* Диалог с основателем — постоянный: он не должен исчезать после обновления страницы
   только потому, что в нём ещё нет сообщений или сервер не отдал его в списке. */
function pinFounder(list){
  const arr = Array.isArray(list) ? list.slice() : [];
  const i = arr.findIndex(t => t && t.u === LOOKA_UID);
  if(i > 0){ arr.unshift(arr.splice(i,1)[0]); return arr; }
  if(i === 0) return arr;
  arr.unshift({ u: LOOKA_UID, card: { uid: LOOKA_UID, name: 'Анна', handle: 'anna', founder: true },
                last: 'Напишите мне напрямую — отвечаю лично', at: 0, unread: 0 });
  return arr;
}
async function msgLoad(){
  try{
    if(M.tab === 'follow'){ const j = await api('/soc/requests'); M.threads = j.items||[]; }
    else if(M.tab === 'ntf'){
      const j = await api('/soc/ntf'); M.ntf = j.items||[]; M.ntfSeen = j.seen||0;
      if(j.unread && window.__socCounts) window.__socCounts.ntf = 0;   /* вкладка открыта — значит, прочитано */
      if(j.unread){ api('/soc/ntf/seen', {}).then(()=>{ const C = window.__socCounts; if(C){ C.ntf = 0; paintBadge((C.unread||0)+(C.msgReq||0)+(C.followReq||0)); } }).catch(()=>{}); }
    }
    else { const j = await api('/soc/threads?kind=' + (M.tab==='req'?'req':'ok'));
           M.threads = (M.tab==='req') ? (j.items||[]) : pinFounder(j.items); }
  }catch(e){ M.threads = (M.tab === 'ok') ? pinFounder([]) : []; }
  msgDraw();
}
window.msgTab = k => { M.tab = k; M.open = null; M.items = []; msgDraw(); msgLoad(); };

function msgDraw(){
  const box = document.getElementById('msgBox'); if(!box) return;
  const C = window.__socCounts || {};
  const side = M.tab === 'follow'
    ? (M.threads.length ? M.threads.map(c=>`
        <div class="rq-it">
          <div class="ms-av ${c.founder?'fnd':''}"${avAttr(c)}>${initial(c)}</div>
          <div class="ms-tx"><b>${esc(c.name)}</b><span>${c.handle?'@'+esc(c.handle):''}${c.country?' · '+esc(ctryName(c.country)||c.country):''}</span></div>
          <div class="rq-b">
            <button class="ok" onclick="msgRespond('${esc(c.uid)}','ok')">Принять</button>
            <button onclick="msgRespond('${esc(c.uid)}','no')">Отклонить</button>
            <button class="sp" onclick="msgRespond('${esc(c.uid)}','spam')">В спам</button>
          </div>
        </div>`).join('')
        : `<div class="ms-empty"><div class="ic">✦</div><b>Заявок нет</b><p>Когда кто-то захочет подписаться на вас, запрос появится здесь — вы решите, принять или нет.</p></div>`)
    : M.tab === 'ntf' ? ntfList()
    : (M.threads.length ? M.threads.map(t=>{ const tc = t.card || { name: t.name || 'Собеседница' }; return `
        <button class="ms-it ${M.open===t.u?'on':''}" onclick="msgOpen('${esc(t.u)}')">
          <div class="ms-av ${tc.founder?'fnd':''}"${avAttr(tc)}>${initial(tc)}</div>
          <div class="ms-tx"><b>${esc(tc.name)}${tc.founder?' · основатель':''}</b><span>${esc(t.last||'')}</span></div>
          ${t.unread?`<span class="ms-un">${t.unread}</span>`:''}
        </button>`; }).join('')
        : `<div class="ms-empty"><div class="ic">${M.tab==='req'?'✉':'◍'}</div><b>${M.tab==='req'?'Запросов нет':'Пока тихо'}</b><p>${M.tab==='req'?'Сюда попадают первые сообщения от незнакомых людей — вы сами решаете, отвечать или нет.':'Загляните в «Секретики», нажмите на имя автора совета — и напишите ей.'}</p></div>`);

  const fa = document.activeElement && document.activeElement.id === 'msFindIn';
  box.innerHTML = `
    <div class="ms-wrap ${M.open?'open':''}">
      <div class="ms-side">
        <div class="ms-tabs">
          <button class="ms-tab ${M.tab==='ok'?'on':''}" onclick="msgTab('ok')">Чаты${C.unread?`<b>${C.unread}</b>`:''}</button>
          <button class="ms-tab ${M.tab==='req'?'on':''}" onclick="msgTab('req')">Запросы${C.msgReq?`<b>${C.msgReq}</b>`:''}</button>
          <button class="ms-tab ${M.tab==='follow'?'on':''}" onclick="msgTab('follow')">Подписки${C.followReq?`<b>${C.followReq}</b>`:''}</button>
          <button class="ms-tab ms-tab-n ${M.tab==='ntf'?'on':''}" onclick="msgTab('ntf')" title="Уведомления" aria-label="Уведомления">🔔${C.ntf?`<b>${C.ntf}</b>`:''}</button>
        </div>
        ${M.tab==='ok' ? `<div class="ms-find"><input id="msFindIn" type="search" maxlength="21" placeholder="Найти по @нику" value="${esc(M.q||'')}" oninput="msgFind(this.value)" autocomplete="off"><div id="msFindOut">${findHtml()}</div></div>` : ''}
        <div class="ms-list">${side}</div>
      </div>
      <div class="ms-main" id="msgMain">
        <div class="ms-bg"></div>
        <div class="ms-empty"><div class="ic">✧</div><b>Выберите собеседницу</b><p>Слева — ваши диалоги. Диалог с Анной есть у всех: напишите, если что-то не работает или хочется что-то предложить.</p></div>
      </div>
    </div>`;
  const main = document.getElementById('msgMain'); if(main) applyTheme(main, themeFor(M.open), M.open);
  /* перерисовка не должна выбивать курсор из поиска */
  if(fa){ const i = document.getElementById('msFindIn'); if(i){ i.focus(); const n = i.value.length; try{ i.setSelectionRange(n, n); }catch(e){} } }
  socAvaFill(box);
}

/* ---------- уведомления ---------- */
function ntfList(){
  const L = M.ntf || [];
  if(!L.length) return `<div class="ms-empty"><div class="ic">🔔</div><b>Пока ничего</b><p>Здесь появятся ответы на ваши комментарии, принятые заявки и опубликованные советы.</p></div>`;
  return L.map(n=>{
    const nw = n.at > (M.ntfSeen||0) ? ' new' : '';
    const when = `<span class="nt-t">${esc(agoOf(n.at))}</span>`;
    if(n.k === 'reply') return `<button class="nt-it${nw}" onclick="ntfGo('${esc(n.id)}')"><i>💬</i><div><b>${esc(n.name||'Кто-то')}</b> ответила на ваш комментарий<p>«${esc(n.t||'')}»</p>${when}</div></button>`;
    if(n.k === 'accept') return `<button class="nt-it${nw}" onclick="ntfGo('${esc(n.id)}')"><i>✓</i><div><b>${esc(n.name||'Кто-то')}</b>${n.handle?' @'+esc(n.handle):''} приняла вашу заявку — теперь можно переписываться${when}</div></button>`;
    if(n.k === 'tip') return `<button class="nt-it${nw}" onclick="ntfGo('${esc(n.id)}')"><i>✦</i><div>Ваш совет опубликован в «Секретиках»<p>«${esc(n.t||'')}…»</p>${when}</div></button>`;
    return '';
  }).join('');
}
window.ntfGo = id =>{
  const n = (M.ntf||[]).find(x=>x.id === id); if(!n) return;
  if(n.k === 'accept'){ if(n.by) socCard(n.by); return; }
  if((n.k === 'reply' || n.k === 'tip') && window.clubGo) clubGo(n.room, n.country, n.tip);
};

/* ---------- поиск людей по нику ---------- */
let findT = null, findN = 0;
function findHtml(){
  if(!M.q || M.q.replace(/^@/,'').length < 2) return '';
  if(M.finding) return '<div class="ms-fd-n">Ищу…</div>';
  const L = M.found || [];
  if(!L.length) return '<div class="ms-fd-n">Никого с таким ником. Ник можно узнать у человека или в её профиле.</div>';
  return L.map(c=>`<button class="ms-it ms-fd" onclick="socCard('${esc(c.uid)}')">
      <div class="ms-av"${avAttr(c)}>${initial(c)}</div>
      <div class="ms-tx"><b>${esc(c.name)}${c.me?' · это вы':''}</b><span>@${esc(c.handle)}${c.country?' · '+esc(ctryName(c.country)):''}</span></div></button>`).join('');
}
window.msgFind = v =>{
  M.q = String(v||'').trim(); clearTimeout(findT);
  const out = document.getElementById('msFindOut');
  if(M.q.replace(/^@/,'').length < 2){ M.found = []; M.finding = false; if(out) out.innerHTML = ''; return; }
  M.finding = true; if(out) out.innerHTML = findHtml();
  findT = setTimeout(async ()=>{
    const my = ++findN;
    let L = [];
    try{ L = (await api('/soc/find?q='+encodeURIComponent(M.q))).items || []; }catch(e){ toast(e.message); }
    if(my !== findN) return;                         /* пришёл ответ на старый запрос — пропускаем */
    M.found = L; M.finding = false;
    const o = document.getElementById('msFindOut'); if(o){ o.innerHTML = findHtml(); socAvaFill(o); }
  }, 350);
};

window.msgRespond = async (uid, act)=>{
  try{ await api('/soc/respond', { uid, act });
    toast(act==='ok' ? 'Подписка принята' : act==='spam' ? 'Отправлено в спам' : 'Отклонено');
    msgLoad(); socCounts();
  }catch(e){ toast(e.message); }
};

window.msgOpen = async (uid)=>{
  M.open = uid;
  const main = document.getElementById('msgMain');
  if(main) main.innerHTML = `<div class="ms-bg"></div><div class="ms-empty"><div class="ic">◌</div><b>Открываю…</b><p></p></div>`;
  try{
    const j = await api('/soc/thread?uid=' + encodeURIComponent(uid));
    M.items = j.items||[]; M.card = j.card||{}; M.v = j.v||0;
    /* тема, сохранённая на сервере, принадлежит этой переписке, а не всем сразу */
    if(j.theme && THEMES[j.theme] && !lsMap(TBKEY)[uid]){ const t = lsMap(TBKEY); t[uid] = j.theme; lsMapSave(TBKEY, t); }
    drawThread();
    socCounts();
    clearInterval(M.poll);
    M.poll = setInterval(async ()=>{
      if(document.hidden || !M.open) return;
      try{ const was = M.open, q = await api('/soc/thread?uid=' + encodeURIComponent(was));
        if(M.open !== was) return;               /* пока ждали ответ, открыли другой диалог */
        /* сравниваем и число, и версию: правку или удаление собеседницы раньше не было видно до перезахода */
        const n = (q.items||[]).length, v = q.v||0;
        if(n !== M.items.length || v !== M.v){
          const grew = n > M.items.length;
          M.items = q.items||[]; M.v = v; drawThread(true);
          if(grew) msPulse(false);                 /* пришло новое — фон откликается */
        } }catch(e){}
    }, 8000);
  }catch(e){ toast(e.message); }
};

function drawThread(keepScroll){
  const main = document.getElementById('msgMain'); if(!main) return;
  const me = M.card || {};
  const isReq = (M.threads.find(t=>t.u===M.open)||{}).state === 'req' || M.tab === 'req';
  const ask = isReq ? `<div class="ms-ask">
      <p><b>${esc(me.name)}</b> пишет вам впервые. Пока вы не ответили, она не узнает, прочитали ли вы сообщение.</p>
      <div class="to-row">
        <button class="ok" onclick="msgInbox('ok')">Принять и ответить</button>
        <button onclick="msgInbox('hide')">Скрыть</button>
        <button class="sp" onclick="msgInbox('spam')">В спам</button>
      </div></div>` : '';
  const curTheme = themeFor(M.open), curWall = wallFor(M.open);
  main.innerHTML = `
    <div class="ms-bg"></div>
    <div class="ms-head">
      <button class="ms-hb" style="display:none"></button>
      <div class="ms-av ${me.founder?'fnd':''}"${avAttr(me)} style="cursor:pointer" onclick="socCard('${esc(M.open)}')">${initial(me)}</div>
      <div class="ms-tx" style="cursor:pointer" onclick="socCard('${esc(M.open)}')">
        <b>${esc(me.name)}${me.founder?' · основатель LOOKA':''}</b>
        <span>${me.handle?'@'+esc(me.handle):''}</span></div>
      <div class="ms-hb">
        <button onclick="socCard('${esc(M.open)}')">Профиль</button>
        ${me.founder?'':`<button class="dang" onclick="msgReport('${esc(M.open)}')">Пожаловаться</button>`}
        <button onclick="msgBack()">← Диалоги</button>
      </div>
    </div>
    <div class="ms-body" id="msgBody">${ask}${
      M.items.length ? M.items.map(m=>`
        <div class="ms-row ${m.f!==M.open?'me':''}" data-id="${esc(m.id||'')}">
          <div class="ms-b" onclick="msgTap(event,'${esc(m.id||'')}')">
            ${m.r ? `<div class="ms-q" onclick="event.stopPropagation();msgGoTo('${esc(m.r.id)}')">
                <b>${m.r.f===M.open ? esc((M.card||{}).name||'Собеседница') : 'Вы'}</b>
                <span>${esc(m.r.t)}</span></div>` : ''}
            ${m.p ? `<img class="ms-img" data-p="${esc(m.p)}" alt="Фото"
                onclick="event.stopPropagation();msgImgBig('${esc(m.p)}')">` : ''}
            ${esc(m.t).replace(/\n/g,'<br>')}<span class="ms-t">${m.e?'изменено · ':''}${timeOf(m.at)}</span></div>
        </div>`).join('')
      : `<div class="ms-empty"><div class="ic">✦</div><b>${me.founder?'Напишите мне напрямую':'Начните разговор'}</b><p>${me.founder?'Это прямой диалог со мной. Что-то не работает, не пришёл доступ, есть идея — пишите сюда, я отвечаю лично.':'Первое сообщение попадёт к ней в «Запросы» — так устроено у всех, чтобы никто не получал спам.'}</p></div>`
    }</div>
    <div class="ms-pre" id="msgPre" style="display:none"></div>
    <div class="ms-foot">
      <button class="ms-clip" id="msgClip" onclick="msgImgPick()" aria-label="Прикрепить фото" title="Прикрепить фото">📎</button>
      <input type="file" id="msgImgInp" accept="image/*" style="display:none" onchange="msgImgSet(this.files[0]);this.value=''">
      <textarea class="ms-inp" id="msgInp" rows="1" placeholder="Написать сообщение…"></textarea>
      <button class="ms-go" id="msgGo" onclick="msgSend()">➤</button>
    </div>
    <div class="ms-pick"><b>оформление</b>${Object.entries(THEMES).map(([k,v])=>
      `<button class="ms-th ${k===curTheme?'on':''}" style="background:${v[3]}" title="${v[0]}" onclick="msgTheme('${k}')"></button>`).join('')}
      <button class="ms-th ms-wallb ${curWall?'on':''}" title="Своё фото" onclick="msgWallPick()">${curWall?`<img src="${curWall}" alt="">`:'<i>+</i>'}</button>
      ${curWall?`<button class="ms-wallx" onclick="msgWallDel()" title="Убрать фото">убрать фото</button>`:''}
      <input type="file" id="msgWallInp" accept="image/*" style="display:none" onchange="msgWallSet(this.files[0]);this.value=''">
      <span class="ms-pick-n">${esc(me.name||'')} · оформление только этой переписки</span></div>`;
  applyTheme(main, curTheme, M.open);
  if(window.msgPre) msgPre();
  const body = document.getElementById('msgBody');
  if(body) body.scrollTop = body.scrollHeight;
  if(window.msgImgFill) msgImgFill();
  const inp = document.getElementById('msgInp');
  if(inp){
    let _typeT = null;
    inp.addEventListener('input', ()=>{
      inp.style.height='auto'; inp.style.height = Math.min(130, inp.scrollHeight)+'px';
      main.classList.add('typing');
      clearTimeout(_typeT); _typeT = setTimeout(()=>main.classList.remove('typing'), 1600);
    });
    inp.addEventListener('blur', ()=>main.classList.remove('typing'));
    inp.addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.shiftKey){ e.preventDefault(); msgSend(); } });
    if(!keepScroll) inp.focus();
  }
}
window.msgBack = ()=>{ M.open = null; clearInterval(M.poll); msgDraw(); msgLoad(); };
window.msgTheme = async k=>{
  if(M.open){ const m = lsMap(TBKEY); m[M.open] = k; lsMapSave(TBKEY, m); }
  else { M.theme = k; try{ localStorage.setItem(THKEY, k); }catch(e){} }
  const main = document.getElementById('msgMain'); if(main) applyTheme(main, k, M.open);
  document.querySelectorAll('.ms-th').forEach(b=>b.classList.toggle('on', b.title === (THEMES[k]||[])[0]));
  try{ await api('/soc/theme', { uid:M.open, theme:k }); }catch(e){}
};
window.msgWallPick = ()=>{ const i = document.getElementById('msgWallInp'); if(i) i.click(); };
window.msgWallSet = async file=>{
  if(!file || !M.open) return;
  if(!/^image\//.test(file.type)){ toast('Нужна картинка'); return; }
  try{
    const data = await wallShrink(file, 900);
    const m = lsMap(WKEY); m[M.open] = data;
    if(!lsMapSave(WKEY, m)){
      /* в браузере кончилось место — освобождаем самые старые обои и пробуем ещё раз */
      const keys = Object.keys(m).filter(k=>k!==M.open);
      while(keys.length && !lsMapSave(WKEY, m)) delete m[keys.shift()];
      if(!lsMapSave(WKEY, m)){ toast('Не хватило места в браузере — попробуйте фото полегче'); return; }
      toast('Старые обои пришлось убрать: в браузере кончилось место');
    }
    drawThread(true);
    toast('Фото поставлено — только в этой переписке');
  }catch(e){ toast('Не получилось: ' + (e.message||e)); }
};
window.msgWallDel = ()=>{
  if(!M.open) return;
  const m = lsMap(WKEY); delete m[M.open]; lsMapSave(WKEY, m);
  drawThread(true);
  toast('Фото убрано');
};
window.msgInbox = async act=>{
  try{ await api('/soc/inbox-act', { uid:M.open, act });
    if(act === 'ok'){ M.tab='ok'; toast('Принято — теперь это обычный диалог'); msgOpen(M.open); }
    else { toast(act==='spam'?'В спам':'Скрыто'); msgBack(); }
    socCounts();
  }catch(e){ toast(e.message); }
};
/* ===== ДЕЙСТВИЯ НАД СООБЩЕНИЕМ: ответить, изменить, копировать, удалить =====
   Открывается удержанием пальца (как в мессенджерах) либо правой кнопкой на компьютере. */
let MACT = null;          /* сообщение, с которым работаем */
let MREPLY = null;        /* на какое отвечаем */
let MEDIT = null;         /* какое правим */
const MDAY = 24*60*60*1000;

const msgById = id => (M.items||[]).find(x => x.id === id);

window.msgTap = (e, id)=>{ /* обычный тап по пузырю ничего не делает — меню по удержанию */ };

window.msgGoTo = id=>{
  const row = document.querySelector('#msgBody .ms-row[data-id="'+id+'"]');
  if(!row) return toast('Это сообщение уже не загружено');
  row.scrollIntoView({behavior:'smooth', block:'center'});
  row.classList.add('ms-flash');
  setTimeout(()=>row.classList.remove('ms-flash'), 1200);
};

window.msgMenu = id=>{
  const m = msgById(id); if(!m) return;
  MACT = m;
  const mine = m.f !== M.open;                 /* в этой переписке «не от собеседника» значит моё */
  const fresh = (Date.now() - (m.at||0)) < MDAY;
  let ov = document.getElementById('msActOv');
  if(!ov){ ov = document.createElement('div'); ov.id='msActOv'; ov.className='ms-act-ov';
    ov.addEventListener('click', e=>{ if(e.target===ov) msgActClose(); });
    document.body.appendChild(ov); }
  ov.innerHTML = `<div class="ms-act">
    <div class="ms-act-q">${esc(String(m.t||'').slice(0,120))}</div>
    <button onclick="msgReply('${esc(id)}')"><i>↩</i>Ответить</button>
    <button onclick="msgCopy('${esc(id)}')"><i>⧉</i>Копировать текст</button>
    ${mine && fresh && m.t ? `<button onclick="msgEdit('${esc(id)}')"><i>✎</i>Изменить</button>` : ''}
    <button class="dang" onclick="msgDel('${esc(id)}','me')"><i>✕</i>Удалить у себя</button>
    ${mine && fresh ? `<button class="dang" onclick="msgDel('${esc(id)}','all')"><i>⌫</i>Удалить у всех</button>` : ''}
    <button class="ms-act-x" onclick="msgActClose()">Отмена</button>
  </div>`;
  ov.classList.add('on');
};
window.msgActClose = ()=>{ const o=document.getElementById('msActOv'); if(o) o.classList.remove('on'); MACT=null; };

window.msgCopy = id=>{
  const m = msgById(id); if(!m) return;
  try{ navigator.clipboard.writeText(m.t||''); toast('Скопировано'); }
  catch(e){ toast('Не получилось скопировать'); }
  msgActClose();
};

window.msgReply = id=>{
  const m = msgById(id); if(!m) return;
  MREPLY = m; MEDIT = null; msgActClose(); msgPre();
};
window.msgEdit = id=>{
  const m = msgById(id); if(!m) return;
  MEDIT = m; MREPLY = null; msgActClose(); msgPre();
  const inp = document.getElementById('msgInp');
  if(inp){ inp.value = m.t || ''; inp.focus(); inp.style.height='auto'; inp.style.height=Math.min(130,inp.scrollHeight)+'px'; }
};
window.msgPreX = ()=>{
  const wasEdit = !!MEDIT;
  MREPLY = null; MEDIT = null; msgPre();
  if(wasEdit){ const inp=document.getElementById('msgInp'); if(inp){ inp.value=''; inp.style.height='auto'; } }
};
function msgPre(){
  const box = document.getElementById('msgPre'); if(!box) return;
  if(MPIC && !MEDIT){
    box.style.display='flex';
    box.innerHTML = `<img class="ms-pre-pic" src="${MPIC}" alt="">`
      + `<div><b>Фото прикреплено</b><span>Можно добавить подпись и отправить</span></div>`
      + `<button onclick="msgPicX()" aria-label="Убрать фото">✕</button>`;
    return;
  }
  const m = MEDIT || MREPLY;
  if(!m){ box.style.display='none'; box.innerHTML=''; return; }
  const who = MEDIT ? 'Изменение сообщения' : (m.f===M.open ? esc((M.card||{}).name||'Ответ') : 'Ответ себе');
  box.style.display='flex';
  box.innerHTML = `<i>${MEDIT?'✎':'↩'}</i><div><b>${who}</b><span>${esc(String(m.t||'').slice(0,80))}</span></div>
    <button onclick="msgPreX()" aria-label="Отменить">✕</button>`;
}

window.msgDel = async (id, mode)=>{
  const m = msgById(id); if(!m) return;
  msgActClose();
  if(mode === 'all' && !confirm('Удалить сообщение у обеих? Отменить будет нельзя.')) return;
  try{
    await api('/soc/del', { uid: M.open, id, mode });
    M.items = (M.items||[]).filter(x => x.id !== id);
    drawThread(true);
    toast(mode==='all' ? 'Удалено у обеих' : 'Удалено у вас');
  }catch(e){ toast(e.message || 'Не получилось удалить'); }
};

/* удержание пальца — как в мессенджерах; на компьютере правая кнопка */
(function(){
  let t = null, moved = false;
  const idOf = el => { const r = el.closest && el.closest('.ms-row'); return r ? r.getAttribute('data-id') : null; };
  document.addEventListener('touchstart', e=>{
    const id = idOf(e.target); if(!id) return;
    moved = false;
    t = setTimeout(()=>{ if(!moved){ try{ navigator.vibrate && navigator.vibrate(12); }catch(_){}
      msgMenu(id); } }, 480);
  }, {passive:true});
  document.addEventListener('touchmove', ()=>{ moved = true; clearTimeout(t); }, {passive:true});
  document.addEventListener('touchend', ()=>clearTimeout(t), {passive:true});
  document.addEventListener('contextmenu', e=>{
    const id = idOf(e.target); if(!id) return;
    e.preventDefault(); msgMenu(id);
  });
})();


/* ===== ФОТО В СООБЩЕНИЯХ =====
   Телефонный снимок весит 3–6 МБ — столько слать нельзя и не нужно.
   Перед отправкой уменьшаем до 1280 точек по длинной стороне и ужимаем,
   пока не влезет в лимит. На экране разница не видна, а уходит ~100 КБ. */
const MIMG = new Map();        /* номер картинки -> уже загруженная картинка */
let MPIC = null;               /* что прикреплено к следующему сообщению */

window.msgImgPick = ()=>{ const i = document.getElementById('msgImgInp'); if(i) i.click(); };

function msgShrink(file){
  return new Promise((ok, no)=>{
    if(!file || !/^image\//.test(file.type||'')) return no(new Error('Это не картинка'));
    if(file.size > 25*1024*1024) return no(new Error('Файл слишком большой'));
    const fr = new FileReader();
    fr.onerror = ()=>no(new Error('Не получилось прочитать файл'));
    fr.onload = ()=>{
      const im = new Image();
      im.onerror = ()=>no(new Error('Не получилось открыть картинку'));
      im.onload = ()=>{
        const M = 1280, sc = Math.min(1, M / Math.max(im.width, im.height));
        const w = Math.max(1, Math.round(im.width * sc)), h = Math.max(1, Math.round(im.height * sc));
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        const x = cv.getContext('2d');
        x.fillStyle = '#0B0D14'; x.fillRect(0, 0, w, h);   /* под прозрачные png */
        x.drawImage(im, 0, 0, w, h);
        let q = 0.78, d = '';
        for(let i = 0; i < 6; i++){
          d = cv.toDataURL('image/jpeg', q);
          if(d.length <= 190000) break;
          q -= 0.11;
        }
        if(d.length > 190000) return no(new Error('Картинка слишком тяжёлая — попробуйте другую'));
        ok(d);
      };
      im.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

window.msgImgSet = async file=>{
  try{
    toast('Готовлю фото…');
    const d = await msgShrink(file);
    MPIC = d; MEDIT = null;      /* с фото правка не смешивается */
    msgPre();
  }catch(e){ toast(e.message || 'Не получилось'); }
};
window.msgPicX = ()=>{ MPIC = null; msgPre(); };

/* картинка на весь экран по нажатию */
window.msgImgBig = async pid=>{
  let ov = document.getElementById('msImgOv');
  if(!ov){ ov = document.createElement('div'); ov.id = 'msImgOv'; ov.className = 'ms-img-ov';
    ov.addEventListener('click', ()=>{ ov.classList.remove('on'); document.body.style.overflow=''; });
    document.body.appendChild(ov); }
  ov.innerHTML = '<button class="ms-img-x" aria-label="Закрыть">✕</button><div class="ms-img-wait">Открываю…</div>';
  ov.classList.add('on'); document.body.style.overflow = 'hidden';
  try{
    const d = await msgImgGet(pid);
    ov.innerHTML = '<button class="ms-img-x" aria-label="Закрыть">✕</button>';
    const im = document.createElement('img'); im.src = d; im.alt = 'Фото';
    ov.appendChild(im);
  }catch(e){
    ov.innerHTML = '<button class="ms-img-x" aria-label="Закрыть">✕</button><div class="ms-img-wait">'
      + esc(e.message || 'Картинка недоступна') + '</div>';
  }
};

async function msgImgGet(pid){
  if(MIMG.has(pid)) return MIMG.get(pid);
  const t = tok(); if(!t) throw new Error('нужен вход');
  const r = await fetch(API() + '/soc/img?id=' + encodeURIComponent(pid), { headers:{ Authorization:'Bearer ' + t } });
  let j = {}; try{ j = await r.json(); }catch(e){}
  if(!r.ok || !j.d) throw new Error((j && j.error) || 'картинка недоступна');
  MIMG.set(pid, j.d);
  return j.d;
}

/* подставляем картинки после отрисовки переписки — по одной, чтобы не грузить всё разом */
window.msgImgFill = ()=>{
  document.querySelectorAll('#msgBody .ms-img[data-p]').forEach(async el=>{
    if(el.dataset.on) return;
    el.dataset.on = '1';
    try{ el.src = await msgImgGet(el.getAttribute('data-p')); }
    catch(e){ el.replaceWith(Object.assign(document.createElement('div'),
      { className:'ms-img-no', textContent:'Фото недоступно' })); }
  });
};

window.msgSend = async ()=>{
  const inp = document.getElementById('msgInp'); if(!inp || M.busy) return;
  const text = inp.value.trim(); if(!text && !MPIC) return;
  M.busy = true; const go = document.getElementById('msgGo'); if(go) go.disabled = true;
  try{
    if(MEDIT){
      const j = await api('/soc/edit', { uid: M.open, id: MEDIT.id, text });
      const it = M.items.find(x=>x.id === MEDIT.id);
      if(it){ it.t = j.item ? j.item.t : text; it.e = Date.now(); }
      MEDIT = null; msgPre();
      inp.value=''; inp.style.height='auto';
      drawThread(true);
      toast('Изменено');
    } else {
      let pid = '';
      if(MPIC){ const u = await api('/soc/img', { d: MPIC }); pid = u.id; }
      const j = await api('/soc/send', { uid: M.open, text, pid, rid: MREPLY ? MREPLY.id : '' });
      if(pid && MPIC) MIMG.set(pid, MPIC);   /* своё фото уже у нас — второй раз не качаем */
      M.items.push(j.item); inp.value=''; inp.style.height='auto';
      MREPLY = null; MPIC = null; msgPre();
      drawThread(true);
      msPulse(true);           /* после перерисовки: иначе волну смывает новым разметкой */
    }
  }catch(e){ toast(e.message); }
  M.busy = false; if(go) go.disabled = false;
};
window.msgReport = async uid=>{
  if(!window.lkClose) return;
  const o = document.getElementById('lkOv') || (()=>{ const d=document.createElement('div'); d.className='lk-ov'; d.id='lkOv';
      d.addEventListener('click', e=>{ if(e.target===d) lkClose(); }); document.body.appendChild(d); return d; })();
  o.innerHTML = `<div class="lk-win"><button class="lk-x" onclick="lkClose()">✕</button>
    <h3>Пожаловаться</h3>
    <p>Расскажите коротко, что не так. Человек сразу перестанет вам писать, а жалоба уйдёт на разбор Анне.</p>
    <label class="lk-lb">Что произошло</label>
    <textarea class="lk-in" id="rpWhy" rows="3" placeholder="Например: шлёт рекламу своих услуг"></textarea>
    <button class="btn primary" onclick="msgReportGo('${esc(uid)}')">Отправить жалобу и закрыть переписку</button>
    <div class="lk-foot">Мы не показываем человеку, что на него пожаловались.</div></div>`;
  o.classList.add('open'); document.body.style.overflow='hidden';
};
window.msgReportGo = async uid=>{
  const why = (document.getElementById('rpWhy')||{}).value || '';
  try{ await api('/soc/report', { uid, why }); lkClose(); toast('Жалоба отправлена, переписка закрыта'); msgBack(); }
  catch(e){ toast(e.message); }
};

/* ---------- карточка профиля ---------- */
window.socCard = async (uid)=>{
  if(!API()) return;
  let j;
  try{ const t = tok();
    const r = await fetch(API()+'/soc/card?uid='+encodeURIComponent(uid), t?{headers:{Authorization:'Bearer '+t}}:undefined);
    j = await r.json(); if(!r.ok) throw new Error(j.error||'профиль не найден');
  }catch(e){ toast(e.message); return; }
  const c = j.card || {};
  const o = document.getElementById('lkOv') || (()=>{ const d=document.createElement('div'); d.className='lk-ov'; d.id='lkOv';
      d.addEventListener('click', e=>{ if(e.target===d) lkClose(); }); document.body.appendChild(d); return d; })();
  const btn = c.me ? `<div class="lk-foot">Это вы. Так вас видят другие: имя, ник${c.bio?', описание':''}${c.ava?' и фото':''} — ни почты, ни анкеты, ни города. Настроить — в «Личном кабинете», блок «Публичный профиль».</div>`
    : !tok() ? `<button class="btn primary" onclick="lkClose();lkAuth('reg','Войдите, чтобы подписываться и писать')">Войти, чтобы подписаться</button>`
    : `<div class="pf-act">
        ${c.following ? `<button class="btn ghost" onclick="socFollow('${esc(uid)}',1)">✓ Вы подписаны</button>`
          : c.pending ? `<button class="btn ghost" disabled>Заявка отправлена</button>`
          : `<button class="btn primary" onclick="socFollow('${esc(uid)}',0)">+ Подписаться</button>`}
        <button class="btn ghost" onclick="lkClose();openMsg('${esc(uid)}')">✉ Написать</button>
      </div>
      <div class="pf-note">${c.founder
        ? 'Это прямой диалог с основателем LOOKA — пишите свободно.'
        : c.following || c.followsMe
          ? 'Ваши сообщения придут ей сразу в «Чаты».'
          : 'Первое сообщение попадёт к ней в «Запросы» — она сама решит, отвечать ли. Так устроено у всех.'}</div>`;
  o.innerHTML = `<div class="lk-win"><button class="lk-x" onclick="lkClose()">✕</button>
    <div class="pf-top">
      <div class="pf-av ${c.founder?'fnd':''}"${avAttr(c)}>${initial(c)}</div>
      <div><div class="pf-nm">${esc(c.name)}</div>
        ${c.handle?`<div class="pf-hd">@${esc(c.handle)}</div>`:''}
        ${c.founder?'<div class="pf-co">основатель LOOKA</div>':(c.country?`<div class="pf-co">${esc(ctryName(c.country)||c.country)}</div>`:'')}</div>
    </div>
    ${c.bio?`<div class="pf-bio">${esc(c.bio)}</div>`:''}
    ${btn}</div>`;
  o.classList.add('open'); document.body.style.overflow='hidden';
  socAvaFill(o);   /* фото — только если человек сам разрешил его показывать */
};
window.socFollow = async (uid, off)=>{
  try{
    if(off){ await api('/soc/unfollow', { uid }); toast('Вы отписались'); }
    else { const j = await api('/soc/follow', { uid }); toast(j.following ? 'Вы подписаны' : 'Заявка отправлена — она решит, принять ли'); }
    lkClose();
  }catch(e){ toast(e.message); }
};

/* ---------- публичный профиль: что видят другие ---------- */
const PUB = { set:null, me:null, blocked:[], busy:false };
window.accPubDraw = async (reload)=>{
  const box = document.getElementById('accPub'); if(!box) return;
  if(!tok() || !API()){ box.style.display = 'none'; return; }
  box.style.display = '';
  if(reload !== false || !PUB.set){
    box.innerHTML = '<div class="look-in"><h3>Публичный профиль</h3><div class="tip">Загружаю…</div></div>';
    try{ const j = await api('/soc/me'); PUB.set = j.set || null; PUB.me = j.me || {}; }
    catch(e){ box.innerHTML = `<div class="look-in"><h3>Публичный профиль</h3><div class="tip">${esc(e.message)}</div></div>`; return; }
    try{ PUB.blocked = (await api('/soc/blocked')).items || []; }catch(e){ PUB.blocked = []; }
  }
  const s = PUB.set, me = PUB.me || {};
  if(!s){ box.innerHTML = '<div class="look-in"><h3>Публичный профиль</h3><div class="tip">Настройки появятся после обновления сервера.</div></div>'; return; }
  const tg = s.tg ? '' : `<div class="pp-off">Telegram пока не подключён — без него уведомления не придут.
    ${window.findsLinkTg ? '<button class="btn ghost pp-tg" onclick="findsLinkTg()">Подключить Telegram</button>' : ''}</div>`;
  box.innerHTML = `<div class="look-in">
    <h3>Публичный профиль</h3>
    <div class="tip">Так вас видят в «Секретиках» и в сообщениях: имя, ник ${me.handle?'<b>@'+esc(me.handle)+'</b>':''}, описание, страна и — если разрешите — фото. По нику вас могут найти в «Сообщениях». Почта, город, дата рождения и анкеты не видны никому.</div>
    <label class="t" for="ppBio">О себе · до 160 знаков</label>
    <textarea class="acc-in pp-bio" id="ppBio" maxlength="160" rows="2" placeholder="Например: собираю капсулу из 30 вещей, люблю тёплые оттенки">${esc(s.bio||'')}</textarea>
    <div class="pp-n" id="ppN">${(s.bio||'').length}/160</div>
    <label class="t" for="ppCo">Страна в профиле</label>
    <select class="acc-in pp-co" id="ppCo" onchange="accPubSet('country',this.value)">
      <option value="">не показывать</option>${CTRY.map(c=>`<option value="${c[0]}" ${s.country===c[0]?'selected':''}>${c[1]} ${esc(c[2])}</option>`).join('')}
    </select>
    <label class="acc-toggle"><input type="checkbox" id="ppAva" ${s.avaPub?'checked':''} onchange="accPubSet('avaPub',this.checked)"><span>Показывать моё фото в профиле${s.hasAva?'':' <em class="pp-off">— сначала добавьте фото выше и включите синхронизацию</em>'}</span></label>
    <label class="acc-toggle"><input type="checkbox" ${s.dmTg?'checked':''} onchange="accPubSet('dmTg',this.checked)"><span>Сообщать в Telegram о новых сообщениях и принятых заявках (без текста письма)</span></label>
    <label class="acc-toggle"><input type="checkbox" ${s.cmtTg?'checked':''} onchange="accPubSet('cmtTg',this.checked)"><span>Сообщать в Telegram, когда отвечают на мой комментарий</span></label>
    ${tg}
    <div class="act-row">
      <button class="btn primary" id="ppSave" onclick="accPubSave()">✓ Сохранить описание</button>
      <button class="btn ghost" onclick="socCard('${esc(me.uid||'')}')">👁 Как меня видят</button>
    </div>
    <div class="pp-bl">
      <div class="act-dk">Заблокированные · ${PUB.blocked.length}</div>
      ${PUB.blocked.length ? PUB.blocked.map(b=>`<div class="pp-row"><b>${esc(b.name||'Гостья')}</b>${b.handle?`<span>@${esc(b.handle)}</span>`:''}
        <button class="btn ghost" onclick="accPubUnblock('${esc(b.uid)}')">Разблокировать</button></div>`).join('')
        : '<p>Никого. Заблокировать можно из переписки или кнопкой «в спам» в запросах.</p>'}
    </div>
  </div>`;
  const ta = document.getElementById('ppBio');
  if(ta) ta.addEventListener('input', ()=>{ const n = document.getElementById('ppN'); if(n) n.textContent = ta.value.length + '/160'; });
};
window.accPubSet = async (k, v)=>{
  try{
    if(k === 'country'){ await api('/soc/profile', { country: v || '' }); if(PUB.set) PUB.set.country = v || ''; toast(v ? 'Страна: '+ctryName(v) : 'Страна скрыта'); return; }
    const b = {}; b[k] = !!v; await api('/soc/profile', b); if(PUB.set) PUB.set[k] = !!v;
    toast(k==='avaPub' ? (v?'Фото видно в профиле':'Фото скрыто') : (v?'Уведомления включены':'Уведомления выключены')); }
  catch(e){ toast(e.message); accPubDraw(); }
};
window.accPubSave = async ()=>{
  if(PUB.busy) return;
  const ta = document.getElementById('ppBio'), g = document.getElementById('ppSave');
  PUB.busy = true; if(g) g.disabled = true;
  try{ const j = await api('/soc/profile', { bio: (ta && ta.value) || '' });
    if(PUB.set) PUB.set.bio = (j.me && j.me.bio) || ''; if(ta) ta.value = PUB.set ? PUB.set.bio : ta.value;
    toast('Описание сохранено'); }
  catch(e){ toast(e.message); }
  PUB.busy = false; if(g) g.disabled = false;
};
window.accPubUnblock = async uid=>{
  try{ await api('/soc/block', { uid, off:true }); PUB.blocked = PUB.blocked.filter(b=>b.uid !== uid); toast('Разблокирована'); accPubDraw(false); }
  catch(e){ toast(e.message); }
};

/* ---------- счётчик в шапке ---------- */
async function socCounts(){
  if(!tok() || !API()) { paintBadge(0); return; }
  try{
    const j = await api('/soc/me');
    window.__socCounts = j;
    paintBadge((j.unread||0) + (j.msgReq||0) + (j.followReq||0) + (j.ntf||0));
    if(document.getElementById('msgBox') && !M.open) msgDraw();
  }catch(e){ paintBadge(0); }
}
function paintBadge(n){
  let b = document.getElementById('navMsg');
  if(!b){
    const hdr = document.querySelector('header .topnav'); if(!hdr) return;
    const acc = hdr.querySelector('.nav-acc');
    b = document.createElement('button');
    b.id = 'navMsg'; b.className = 'nav-msg'; b.title = 'Сообщения';
    b.innerHTML = '<i>✉</i>';
    b.onclick = ()=>openMsg();
    if(acc) hdr.insertBefore(b, acc); else hdr.appendChild(b);
  }
  b.style.display = tok() ? '' : 'none';
  const old = b.querySelector('b'); if(old) old.remove();
  if(n > 0){ const e = document.createElement('b'); e.textContent = n > 99 ? '99+' : n; b.appendChild(e); }
}
setTimeout(socCounts, 2000);
setInterval(()=>{ if(!document.hidden) socCounts(); }, 45000);
document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) socCounts(); });

/* ---------- страница в разметку ---------- */
function mountMsg(){
  if(document.getElementById('msgPage')) return;
  const host = document.getElementById('clubPage') || document.getElementById('askPage') || document.querySelector('.pageview');
  if(!host) return;
  const sec = document.createElement('section');
  sec.className = 'sec pageview'; sec.id = 'msgPage';
  sec.innerHTML = `
    <button class="btn ghost pg-back" onclick="closePage()">← Вернуться на главную</button>
    <div class="eyebrow">сообщения · подписки · запросы</div>
    <h2 class="big" style="margin:8px 0 10px">Ваша переписка</h2>
    <p class="lead" style="max-width:760px">Нашли дельный совет в «Секретиках» — напишите автору. Первое сообщение от незнакомого человека всегда попадает в «Запросы»: вы сами решаете, отвечать или нет. И диалог со мной есть у вас с первого дня.</p>
    <div id="msgBox" style="margin-top:22px"></div>`;
  host.parentNode.insertBefore(sec, host.nextSibling);
  /* в подвал ссылку не ставим — сообщения живут значком в шапке */
  document.querySelectorAll('footer a[data-msg]').forEach(a=>a.remove());
}
if(document.readyState!=='loading') mountMsg(); else document.addEventListener('DOMContentLoaded', mountMsg);
setTimeout(mountMsg, 900);

/* Страницу сообщений открывают не только кнопкой: перезагрузка на #msgPage, кнопка «назад»,
   прямая ссылка. Раньше в этих случаях список диалогов никто не загружал — и чат пропадал. */
(function hookMsgPage(){
  const bind = ()=>{
    if(typeof window.openPage !== 'function' || window.openPage.__msg) return false;
    const prev = window.openPage;
    const wrapped = function(id){
      const r = prev.apply(this, arguments);
      if(id === 'msgPage'){ setTimeout(()=>{ try{ msgDraw(); msgLoad(); }catch(e){} }, 40); }
      return r;
    };
    wrapped.__msg = true;
    window.openPage = wrapped;
    return true;
  };
  if(!bind()){ let n = 0; const t = setInterval(()=>{ if(bind() || ++n > 40) clearInterval(t); }, 150); }
  /* страница уже открыта на момент загрузки — например, перезагрузили прямо на ней */
  setTimeout(()=>{ const el = document.getElementById('msgPage');
    if(el && el.classList.contains('active-page')){ try{ msgDraw(); msgLoad(); }catch(e){} } }, 700);
})();

/* ---------- в «Секретиках» имя автора открывает профиль ---------- */
document.addEventListener('click', e=>{
  const who = e.target.closest('.sf-tip .sf-who'); if(!who) return;
  const tip = who.closest('.sf-tip');
  if(tip && tip.classList.contains('ed')){ socCard(LOOKA_UID); return; }
  const uid = tip && tip.dataset.uid;
  if(uid) socCard(uid);
});
})();
