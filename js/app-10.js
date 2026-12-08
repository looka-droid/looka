
/* ===================== СБОРЫ В ПОЕЗДКУ =====================
   Клиентка говорит страну, месяц и число дней — LOOKA собирает чемодан из её
   гардероба и расписывает образы по дням. Отдельно — местные правила одежды:
   не «менталитет» вообще, а то, что реально мешает: храмы, рестораны, пляж, погода. */
(function(){
  const TK = 'looka_trip';
  const T = (()=>{ try{ return JSON.parse(localStorage.getItem(TK)||'null') || {}; }catch(e){ return {}; } })();
  const save = ()=>{ try{ localStorage.setItem(TK, JSON.stringify(T)); }catch(e){} };
  const esc = v => String(v==null?'':v).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const say = t => { if(window.myToast) myToast(t); };
  /* api() объявлен внутри соседних модулей и сюда не виден — обращаемся к воркеру сами */
  const aiCall = async (body, _try)=>{
    const base = String(typeof LOOKA_API!=='undefined' ? LOOKA_API : (window.LOOKA_API||'')).replace(/\/$/,'');
    if(!base) throw new Error('сервер ИИ не подключён');
    let tok = ''; try{ tok = (JSON.parse(localStorage.getItem('looka_session')||'{}')||{}).token||''; }catch(e){}
    const ac = new AbortController(); const tm = setTimeout(()=>ac.abort(), 75000);
    try{
      const r = await fetch(base+'/ai', { method:'POST', signal:ac.signal,
        headers: Object.assign({'Content-Type':'application/json'}, tok?{Authorization:'Bearer '+tok}:{}),
        body: JSON.stringify(body) });
      const j = await r.json().catch(()=>({}));
      if(!r.ok){
        const msg = JSON.stringify(j.error||j).slice(0,200);
        const n = (_try||0) + 1;
        /* модель перегружена — это временно, ждём и повторяем вместо красной ошибки */
        if(n <= 2 && (r.status >= 500 || (window.AI_BUSY_RE && window.AI_BUSY_RE.test(msg)))){
          clearTimeout(tm);
          if(window.aiWaitNote) aiWaitNote(n);
          await new Promise(s=>setTimeout(s, n * 4000));
          return aiCall(body, n);
        }
        throw new Error('сервер ответил: ' + msg);
      }
      return j;
    }catch(e){
      throw new Error(/abort/i.test(String(window.humanErr ? humanErr(e) : (e.message||e))) ? 'сервер не ответил за 75 секунд' : (e.message||e));
    }finally{ clearTimeout(tm); }
  };

  /* Подсказки направлений. DaData знает только российские адреса, поэтому для заграницы
     держим свой список популярных направлений: ищет по городу и по стране, латиницей тоже. */
  const DEST = [
    ['Турция','Стамбул','istanbul'],['Турция','Анталия','antalya'],['Турция','Каппадокия','kapadokya'],
    ['ОАЭ','Дубай','dubai'],['ОАЭ','Абу-Даби','abu dhabi'],['ОАЭ','Шарджа','sharjah'],
    ['Таиланд','Бангкок','bangkok'],['Таиланд','Пхукет','phuket'],['Таиланд','Паттайя','pattaya'],['Таиланд','Самуи','samui'],
    ['Вьетнам','Нячанг','nha trang'],['Вьетнам','Фукуок','phu quoc'],['Вьетнам','Ханой','hanoi'],['Вьетнам','Дананг','da nang'],
    ['Малайзия','Куала-Лумпур','kuala lumpur'],['Малайзия','Лангкави','langkawi'],['Малайзия','Пенанг','penang'],
    ['Индонезия','Бали','bali'],['Индонезия','Джакарта','jakarta'],
    ['Египет','Хургада','hurghada'],['Египет','Шарм-эль-Шейх','sharm'],['Египет','Каир','cairo'],
    ['Грузия','Тбилиси','tbilisi'],['Грузия','Батуми','batumi'],['Грузия','Кутаиси','kutaisi'],
    ['Армения','Ереван','yerevan'],['Азербайджан','Баку','baku'],
    ['Казахстан','Алматы','almaty'],['Казахстан','Астана','astana'],['Узбекистан','Ташкент','tashkent'],
    ['Узбекистан','Самарканд','samarkand'],['Киргизия','Бишкек','bishkek'],
    ['Беларусь','Минск','minsk'],['Молдова','Кишинёв','chisinau'],
    ['Сербия','Белград','belgrade'],['Черногория','Будва','budva'],['Черногория','Тиват','tivat'],
    ['Италия','Рим','rome'],['Италия','Милан','milan'],['Италия','Венеция','venice'],['Италия','Флоренция','florence'],
    ['Испания','Барселона','barcelona'],['Испания','Мадрид','madrid'],['Испания','Тенерифе','tenerife'],
    ['Франция','Париж','paris'],['Франция','Ницца','nice'],
    ['Германия','Берлин','berlin'],['Германия','Мюнхен','munich'],
    ['Чехия','Прага','prague'],['Австрия','Вена','vienna'],['Венгрия','Будапешт','budapest'],
    ['Греция','Афины','athens'],['Греция','Крит','crete'],['Греция','Родос','rhodes'],
    ['Кипр','Ларнака','larnaca'],['Кипр','Пафос','paphos'],
    ['Португалия','Лиссабон','lisbon'],['Нидерланды','Амстердам','amsterdam'],
    ['Великобритания','Лондон','london'],['Польша','Варшава','warsaw'],
    ['Израиль','Тель-Авив','tel aviv'],['Израиль','Иерусалим','jerusalem'],
    ['Марокко','Марракеш','marrakesh'],['Тунис','Хаммамет','hammamet'],
    ['Мальдивы','Мале','male'],['Шри-Ланка','Коломбо','colombo'],['Индия','Гоа','goa'],
    ['Китай','Пекин','beijing'],['Китай','Шанхай','shanghai'],['Китай','Хайнань','hainan'],
    ['Япония','Токио','tokyo'],['Южная Корея','Сеул','seoul'],
    ['США','Нью-Йорк','new york'],['США','Майами','miami'],['США','Лос-Анджелес','los angeles'],
    ['Мексика','Канкун','cancun'],['Куба','Варадеро','varadero'],['Доминикана','Пунта-Кана','punta cana'],
    ['Бразилия','Рио-де-Жанейро','rio'],['Аргентина','Буэнос-Айрес','buenos aires'],
    ['Россия','Сочи','sochi'],['Россия','Санкт-Петербург','spb'],['Россия','Калининград','kaliningrad'],
    ['Россия','Казань','kazan'],['Россия','Москва','moscow'],['Россия','Мурманск','murmansk'],
    ['Россия','Владивосток','vladivostok'],['Россия','Минеральные Воды','mineralnye vody']
  ];
  const norm = v => String(v||'').toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]+/g,' ').trim();
  window.tripFind = q=>{
    const n = norm(q); if(n.length < 2) return [];
    const hit = [];
    for(const d of DEST){
      const city = norm(d[1]), land = norm(d[0]), lat = norm(d[2]);
      let rank = -1;
      if(city.startsWith(n) || lat.startsWith(n)) rank = 0;          /* город с начала — выше всех */
      else if(land.startsWith(n)) rank = 1;                           /* страна с начала */
      else if(city.includes(n) || lat.includes(n) || land.includes(n)) rank = 2;
      if(rank >= 0) hit.push([rank, d]);
    }
    hit.sort((a,b)=>a[0]-b[0] || a[1][1].localeCompare(b[1][1],'ru'));
    return hit.slice(0,8).map(x=>x[1]);
  };
  window.tripSug = v=>{
    const box = document.getElementById('trSug'); if(!box) return;
    const list = tripFind(v);
    if(!list.length){ box.classList.remove('on'); box.innerHTML=''; return; }
    box.innerHTML = list.map(d=>`<button type="button" onmousedown="event.preventDefault()"
      onclick="tripPickDest('${esc(d[0])}','${esc(d[1])}')">${esc(d[1])}<em>${esc(d[0])}</em></button>`).join('');
    box.classList.add('on');
    /* если снизу мало места — раскрываем вверх */
    const wrap = box.parentElement;
    if(wrap){ const r = wrap.getBoundingClientRect();
      wrap.classList.toggle('up', (window.innerHeight - r.bottom) < 230); }
  };
  window.tripPickDest = (land, city)=>{
    const inp = document.getElementById('trPlace');
    T.place = land + ', ' + city; save();
    if(inp) inp.value = T.place;
    const box = document.getElementById('trSug'); if(box){ box.classList.remove('on'); box.innerHTML=''; }
  };
  window.tripSugHide = ()=>{ setTimeout(()=>{ const b=document.getElementById('trSug'); if(b){ b.classList.remove('on'); } }, 160); };

  const MONTHS = ['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];
  const PURPOSE = [
    ['море','Море и пляж'], ['город','Город и музеи'], ['вечер','Вечерняя городская жизнь'],
    ['еда','Рестораны и гастрономия'], ['шопинг','Шопинг'], ['спа','Спа и ничего не делать'],
    ['работа','Работа, конференция'], ['горы','Горы и походы'], ['лыжи','Лыжи, сноуборд'],
    ['сёрф','Сёрф и активный спорт'], ['событие','Свадьба или событие'],
    ['фото','Фотосессия, съёмки'], ['роадтрип','Роад-трип, переезды'], ['родные','К родным, в гости']
  ];
  /* что из этого реально меняет чемодан — подсказываем ИИ, а не оставляем ему догадываться */
  const PURP_HINT = {
    'море':'пляж и вода: купальники, парео, то, что быстро сохнет',
    'город':'много ходит пешком — обувь на весь день важнее красоты',
    'вечер':'вечерние выходы в барах и ресторанах: нужен образ, который не выглядит дневным',
    'еда':'рестораны с дресс-кодом: хотя бы один ужинный образ и аккуратная обувь',
    'шопинг':'примерочные весь день: вещи, которые легко снимать и надевать',
    'спа':'отдых без планов: мягкие ткани, халат-замена, шлёпанцы, минимум сложного',
    'работа':'деловые встречи: собранный образ, который не мнётся в чемодане',
    'горы':'тропы и перепад высот: слои, ветрозащита, обувь с протектором',
    'лыжи':'снег и мороз: термослой, а после склона — одежда для апре-ски',
    'сёрф':'спорт и вода: быстросохнущее, запасной комплект, защита от солнца',
    'событие':'торжество: один сильный образ плюс обувь, в которой можно простоять вечер',
    'фото':'съёмки: цвета, которые хорошо смотрятся на фоне, без мелкой ряби и логотипов',
    'роадтрип':'долго в дороге: ничего давящего, верх снимается слоями',
    'родные':'гости и дом: уютное и простое, плюс один образ на случай застолья'
  };
  /* целей может быть несколько: днём музеи, вечером бары — это разная одежда */
  const purpArr = ()=> Array.isArray(T.purpose) ? T.purpose : (T.purpose ? [T.purpose] : []);
  const BAG = [['ручная','Только ручная кладь'], ['чемодан','Чемодан'], ['много','Багаж не ограничен']];

  const wd = ()=>{ try{ return (JSON.parse(localStorage.getItem('looka_wardrobe')||'null')||{}).items||[]; }catch(e){ return []; } };
  const prof = ()=>{ try{ return JSON.parse(localStorage.getItem('looka_profile')||'{}')||{}; }catch(e){ return {}; } };
  const season = ()=>{ try{ const c=JSON.parse(localStorage.getItem('looka_cs')||'null'); return (c&&c.season)||''; }catch(e){ return ''; } };

  window.tripSet = (k,v)=>{ T[k] = (T[k]===v && k!=='days') ? '' : v; save(); drawTrip(); };
  /* стиль берём из Стиль-ДНК, но даём переопределить: в отпуске одеваются иначе, чем дома */
  const stArr = ()=>{
    if(Array.isArray(T.styles) && T.styles.length) return T.styles;
    try{ return (window.dnaStyles ? dnaStyles() : []).slice(0,6); }catch(e){ return []; }
  };
  const stFromDna = ()=> !(Array.isArray(T.styles) && T.styles.length);
  window.tripStyle = v=>{
    const a = stFromDna() ? [] : stArr().slice(); const i = a.indexOf(v);
    if(i >= 0) a.splice(i,1); else { if(a.length >= 3) a.shift(); a.push(v); }
    T.styles = a; save(); drawTrip();
  };
  /* Цвет кружка — по названию. Не назван — ищем ту же вещь в чемодане или гардеробе;
     не нашли — кружка нет: серый вместо настоящего цвета только путает. */
  const trSw = (txt, take)=>{
    const dot = v=>{ try{ return window.wtDot ? wtDot(v) : null; }catch(e){ return null; } };
    let c = dot(txt);
    if(!c){
      const w = wNorm(txt).split(' ').filter(x=>x.length > 3).map(x=>x.slice(0,5));
      const same = v=>{ const n = wNorm(v); return w.length && w.every(x=>n.indexOf(x) >= 0); };
      const pool = (take||[]).map(x=>String((x && x.n)||'')).concat(wd().map(x=>(x.name||'') + ' ' + (x.color||'')));
      const f = pool.find(v=>same(v) && dot(v));
      if(f) c = dot(f);
    }
    return c ? 'background:' + c : 'display:none';
  };
  /* Просить ИИ «не клади косуху в жару» бесполезно: он всё равно кладёт и оправдывает
     «прохладными вечерами». Поэтому проверяем сами — по числу градусов, которое он же и назвал. */
  const HOT_NO  = /тренч|пальто|плащ|пухов|шуб|парк|косух|экокож|кожан(?!ые сандал)|дублён|дублен|свитер|джемпер|водолазк|сапог|ботин|угг|шерстян|кашемир|термо|флис/i;
  const COLD_NO = /\bлён\b|льнян|шифон|сандал|вьетнамк|шлёпанц|шлепанц|купальник|парео|майк|шорт|сарафан|босоножк|балетк|лодочк|\bмюл|слипон|панам|соломен|сетчат|ажурн/i;
  /* те же правила, но доступные всему сайту — ими пользуется и SOS */
  window.WEAR_HOT  = HOT_NO;
  window.WEAR_COLD = COLD_NO;
  window.wearBad = (name, t)=>{ if(!isFinite(Number(t))) return false;
    const n = String(name||''); const td = Number(t);
    if(td >= 22) return HOT_NO.test(n);
    if(td <= 9)  return COLD_NO.test(n);
    return false; };
  /* вещи из гардероба: отдаём нормализованные названия */
  window.myWardrobe = ()=>{ try{ const w = JSON.parse(localStorage.getItem('looka_wardrobe')||'null');
    return (w && w.items ? w.items : []).map(i=>({ n:String(i.name||''), c:String(i.color||'') })); }catch(e){ return []; } };
  const wNorm = v => String(v||'').toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9 ]/g,' ').replace(/\s+/g,' ').trim();
  /* «алое платье-футляр» засчитываем за «платье-футляр»: сравниваем по значимым словам */
  window.haveIt = name=>{
    const mine = window.myWardrobe(); if(!mine.length) return null;   /* гардероба нет — не отмечаем вовсе */
    const want = wNorm(name).split(' ').filter(w=>w.length>3);
    if(!want.length) return false;
    return mine.some(it=>{ const h = wNorm(it.n) + ' ' + wNorm(it.c);
      const hit = want.filter(w=>h.indexOf(w) >= 0).length;
      return hit >= Math.max(1, Math.ceil(want.length * 0.5)); });
  };
  window.tripWeatherFix = d=>{
    const td = Number(d && d.tday);
    if(!isFinite(td)) return d;
    const bad = td >= 22 ? HOT_NO : (td <= 9 ? COLD_NO : null);
    if(!bad) return d;
    const hit = n => bad.test(String(n||''));
    const cut = (d.take||[]).filter(x=>hit(x.n)).map(x=>x.n);
    if(!cut.length) return d;
    /* если вырезать пришлось почти всё, значит ошиблись мы, а не ИИ — ничего не трогаем */
    if(cut.length > Math.max(2, Math.floor((d.take||[]).length * 0.4))) return d;
    d.take = (d.take||[]).filter(x=>!hit(x.n));
    (d.looks||[]).forEach(L=>{ L.items = (L.items||[]).filter(n=>!hit(n)); });
    d.looks = (d.looks||[]).filter(L=>(L.items||[]).length >= 2);
    d._cut = cut;
    d._cutWhy = td >= 22 ? ('днём +' + td + ' — в этом там не походишь')
                         : ('днём ' + (td > 0 ? '+' : '') + td + ' — это слишком легко');
    return d;
  };
  window.tripStyleReset = ()=>{ T.styles = []; save(); drawTrip(); };
  /* Эстетик почти четыре десятка, и новичку «Office siren» ничего не говорит.
     Поэтому сначала шесть понятных вариантов с фото, а весь список — по кнопке. */
  const ST_EASY = [
    ['Casual базовый','Просто и удобно','джинсы, футболки, кеды'],
    ['Спорт-шик','Спортивно','шорты, худи, кроссовки'],
    ['Романтика','Нежно','юбки, светлые тона, мягкие ткани'],
    ['Quiet luxury','Спокойно и дорого','бежевое, хороший крой, без логотипов'],
    ['Классика / офис','Строго','жакет, брюки, рубашка'],
    ['Glam / вечерний','Нарядно','атлас, блеск, каблуки']
  ];
  const stName = n=>{ const e = ST_EASY.find(x=>x[0]===n); return e ? e[1] : n; };
  let stAll = false;
  window.tripStyleAll = ()=>{ stAll = !stAll; drawTrip();
    /* раскрыли — сразу пролистываем к новым, иначе не видно, что что-то появилось */
    const el = document.getElementById('trLks'), c = el && el.children[stAll ? ST_EASY.length : 0];
    if(c) el.scrollLeft = c.offsetLeft - el.offsetLeft - (stAll ? 40 : 0);
    tripStArr(); };
  window.tripStMove = k=>{ const el = document.getElementById('trLks'); if(!el) return;
    const x = el.scrollLeft + k * el.clientWidth * .8;
    try{ el.scrollTo({ left:x, behavior:'smooth' }); }catch(e){ el.scrollLeft = x; } };
  window.tripStArr = ()=>{ const el = document.getElementById('trLks'); if(!el) return;
    const w = el.parentElement, max = el.scrollWidth - el.clientWidth;
    w.classList.toggle('can-l', el.scrollLeft > 4);
    w.classList.toggle('can-r', el.scrollLeft < max - 4); };
  window.addEventListener('resize', ()=>tripStArr());
  const stCard = (n, title, desc)=>{
    const on = !stFromDna() && stArr().indexOf(n) >= 0;
    const f = window.aestFile ? aestFile(n) : '';
    const p = window.aestPal ? aestPal(n) : ['#888','#aaa','#444'];
    return `<button type="button" class="tr-lk ${on?'on':''}" aria-pressed="${on}" onclick="tripStyle('${n.replace(/'/g,'’')}')">
      <i style="background:linear-gradient(135deg,${p[0]},${p[1]} 55%,${p[2]})">${f?`<img src="${f}" alt="" loading="lazy" decoding="async">`:''}</i>
      <b>${esc(title)}</b><span>${esc(desc)}</span><u>✓</u></button>`;
  };
  const stRest = ()=> (window.AESTH||[]).filter(a=>!ST_EASY.some(x=>x[0]===a[0]));
  window.tripPurp = v=>{
    const a = purpArr(); const i = a.indexOf(v);
    if(i >= 0) a.splice(i,1); else a.push(v);
    T.purpose = a; save(); drawTrip();
  };
  window.tripText = (k,v)=>{ T[k]=v; save(); };
  window.tripDays = v=>{ T.days = Math.max(1, Math.min(30, +v||1)); save(); };

  function drawTrip(){
    const box = document.getElementById('tripBox'); if(!box) return;
    const lks0 = document.getElementById('trLks'), sx = lks0 ? lks0.scrollLeft : 0;
    const items = wd();
    box.innerHTML = `
      <div class="look badv mk-wide"><div class="look-in">
        <span class="wd-eyebrow">чемодан · ${items.length?('из ваших '+items.length+' '+plural(items.length,'вещи','вещей','вещей')):'список с нуля'}</span>
        <h3>Куда и когда</h3>
        <div class="tr-grid">
          <label class="tr-f"><span>Страна и город</span>
            <span class="ac-wrap"><input class="acc-in" id="trPlace" placeholder="начните вводить: Куала, Стамбул, Бали…"
              autocomplete="off" value="${esc(T.place||'')}"
              oninput="tripSug(this.value)" onfocus="tripSug(this.value)" onblur="tripSugHide()"
              onchange="tripText('place',this.value)">
            <div class="wm-sug ac-sug" id="trSug"></div></span></label>
          <label class="tr-f"><span>Сколько дней</span>
            <input class="acc-in" type="number" min="1" max="30" id="trDays"
              value="${T.days||7}" onchange="tripDays(this.value);drawTripSoft()"></label>
        </div>
        <div class="grp"><label class="t">Месяц поездки</label>
          <div class="chips">${MONTHS.map(m=>`<button class="chip ${T.month===m?'on':''}" onclick="tripSet('month','${m}')">${m}</button>`).join('')}</div></div>
        <div class="grp"><label class="t">Зачем едете</label>
          <div class="chips">${PURPOSE.map(x=>`<button class="chip ${purpArr().indexOf(x[0])>=0?'on':''}" onclick="tripPurp('${x[0]}')">${x[1]}</button>`).join('')}</div>
          <div class="tr-hint">можно отметить несколько — чемодан соберётся сразу под все цели</div></div>
        <div class="grp"><label class="t">В каком стиле собирать</label>
          <button type="button" class="tr-au ${stFromDna()?'on':''}" aria-pressed="${stFromDna()}" onclick="tripStyleReset()">
            <i>✦</i><span><b>${stFromDna()&&stArr().length ? 'Как я обычно одеваюсь' : 'Решите за меня'}</b><em>${stFromDna()&&stArr().length
              ? 'возьмём стиль из вашего Стиль-ДНК'
              : 'подберём под страну, погоду и планы'}</em></span><u>✓</u></button>
          <div class="tr-or">или выберите, что ближе, — до трёх</div>
          <div class="tr-strip">
            <button type="button" class="tr-ar l" aria-label="Назад" onclick="tripStMove(-1)">‹</button>
            <div class="tr-lks" id="trLks" tabindex="0" role="group" aria-label="Стили, листается вбок" onscroll="tripStArr()">${ST_EASY.map(x=>stCard(x[0],x[1],x[2])).join('')}${stAll ? stRest().map(a=>stCard(a[0],a[0],(a[1]||'').split(':').slice(-1)[0].trim())).join('') : ''}</div>
            <button type="button" class="tr-ar r" aria-label="Дальше" onclick="tripStMove(1)">›</button>
          </div>
          <button type="button" class="tr-st-more" onclick="tripStyleAll()">${stAll ? 'Оставить только основные' : 'Показать ещё '+stRest().length+' стилей'}</button>
          ${stFromDna() ? '' : `<div class="tr-hint">Выбрано: ${stArr().map(n=>esc(stName(n))).join(', ')}</div>`}</div>
        <div class="grp"><label class="t">Сколько влезает</label>
          <div class="chips">${BAG.map(x=>`<button class="chip ${T.bag===x[0]?'on':''}" onclick="tripSet('bag','${x[0]}')">${x[1]}</button>`).join('')}</div></div>
        <label class="tr-f"><span>Что планируете делать</span>
          <input class="acc-in" placeholder="прыжок с парашютом, зиплайн, аттракционы, ужин в ресторане"
            value="${esc(T.plan||'')}" onchange="tripText('plan',this.value)"></label>
        <div class="tr-hint">на каждое занятие соберу отдельный образ — иначе ехать не в чем</div>
        <label class="tr-f"><span>Что обязательно хочу взять</span>
          <input class="acc-in" placeholder="любимое платье, белые кроссовки — через запятую"
            value="${esc(T.must||'')}" onchange="tripText('must',this.value)"></label>
        <div class="tr-go">
          <button class="btn primary" id="trGo" onclick="genTrip()">✦ Собрать чемодан</button>
          ${T.last?`<button class="btn ghost" onclick="tripShowLast()">Показать прошлый сбор</button>`:''}
        </div>
        <div class="tip" style="margin-top:12px">Про погоду в месяце и местные правила одежды LOOKA знает приблизительно — перед вылетом сверьтесь с прогнозом.</div>
      </div></div>`;
    /* выбор стиля перерисовывает форму — лента не должна отпрыгивать в начало */
    const lks = document.getElementById('trLks'); if(lks && sx) lks.scrollLeft = sx;
    tripStArr();
  }
  window.drawTripSoft = ()=>{};   /* число дней не требует перерисовки */

  window.tripShowLast = ()=>{ if(T.last) renderTrip(T.last); };

  window.genTrip = async ()=>{
    const btn = document.getElementById('trGo');
    const out = document.getElementById('trOut');
    const place = (document.getElementById('trPlace')||{}).value || T.place || '';
    if(!place.trim()){ say('Напишите страну и город'); return; }
    T.place = place.trim(); T.days = +((document.getElementById('trDays')||{}).value) || T.days || 7; save();
    if(!T.month){ say('Выберите месяц — от него зависит всё'); return; }

    const items = wd();
    const list = items.slice(0,70).map(it=>'- '+[it.name, it.color, it.cat].filter(Boolean).join(', ')).join('\n');
    const P = prof();
    const who = ['фигура '+(P.figure||'—'), 'рост '+(P.height||'—'), 'размер одежды '+(P.clothSize||'—'),
                 'размер обуви '+(P.shoeSize||'—'), season()?('цветотип '+season()):''].filter(Boolean).join(', ');
    const bagTxt = T.bag==='ручная' ? 'только ручная кладь: вещей минимум, всё должно сочетаться между собой'
                 : T.bag==='много' ? 'багаж не ограничен, но лишнего всё равно не нужно'
                 : 'обычный чемодан';
    const purTxt = (()=>{
      const names = purpArr().map(k=>(PURPOSE.find(x=>x[0]===k)||['',''])[1]).filter(Boolean);
      return names.length ? names.join(' + ') : 'поездка';
    })();
    const purHint = (()=>{
      const h = purpArr().map(k=>PURP_HINT[k]).filter(Boolean);
      if(!h.length) return '';
      return 'ЧТО ЭТО ЗНАЧИТ ДЛЯ ЧЕМОДАНА: '+h.join('; ')+'.'+
        (h.length>1 ? ' Целей несколько — чемодан должен закрыть все, но одними и теми же вещами, а не отдельным набором на каждую.' : '')+'\n';
    })();

    const prompt =
      'Ты — стилист, который много ездит и собирает чемоданы. Собери гардероб на поездку.\n'+
      'КУДА: '+T.place+'. КОГДА: '+T.month+'. СКОЛЬКО ДНЕЙ: '+T.days+'. ЗАЧЕМ: '+purTxt+'. БАГАЖ: '+bagTxt+'.\n'+
      purHint+
      (()=>{
        const st = stArr();
        if(!st.length) return '';
        const full = st.map(n=>{ const a=(window.AESTH||[]).find(x=>x[0]===n); return a ? (a[0]+' ('+a[1]+')') : n; });
        return 'ЕЁ СТИЛЬ: '+full.join('; ')+'.\n'+
          'Собирай чемодан в этом стиле: силуэты, ткани и палитра должны читаться как он, '+
          'а не как универсальный набор туриста. Если местные правила противоречат стилю, '+
          'оставь стиль, но адаптируй — например, тот же силуэт, но с закрытыми плечами.\n';
      })()+
      'КЛИЕНТКА: '+who+'.\n'+
      (T.plan?('ЧТО ОНА ТАМ БУДЕТ ДЕЛАТЬ: '+T.plan+'.\n'+
        'На КАЖДОЕ из этих занятий обязан быть свой образ в looks и нужные вещи в take. '+
        'Активности вроде парашюта, зиплайна, квадроциклов и аттракционов требуют своего: '+
        'закрытая обувь со шнуровкой, плотные брюки или леггинсы, верх без свисающих деталей, '+
        'волосы под резинку или кепку, никаких юбок, платьев, каблуков и длинных шарфов. '+
        'Если такого образа нет — чемодан собран зря.\n'):'')+
      (T.must?('ОБЯЗАТЕЛЬНО ВЗЯТЬ, она просила: '+T.must+'.\n'):'')+
      (items.length>=4 ? ('ЕЁ ГАРДЕРОБ:\n'+list+'\nСобирай ПРЕИМУЩЕСТВЕННО из этих вещей, названия переписывай точно.\n')
                       : 'Гардероб не заполнен — просто назови вещи, которые стоит взять или купить.\n')+
      'ПОГОДА: исходи из типичной погоды этого места в этом месяце — дневная и ночная температура, дожди, ветер, влажность. '+
      'Если в это время там бывает резкий перепад день-ночь или сезон дождей, скажи об этом прямо.\n'+
      'МЕСТНЫЕ ПРАВИЛА ОДЕЖДЫ: напиши только практичное и проверяемое — где требуют закрытые плечи и колени (храмы, мечети, церкви), '+
      'есть ли дресс-код в ресторанах, принято ли ходить в пляжной одежде по городу, насколько формально одеваются на работу. '+
      'НЕ пиши рассуждений о характере народа и не давай оценок культуре: только то, что влияет на выбор вещей.\n'+
      'ГЛАВНОЕ ПРО ПОГОДУ: сначала определи дневную температуру, и каждая вещь в чемодане обязана ей подходить. '+
      'Если днём теплее +22, НЕ клади тренч, пальто, плащ, косуху, экокожу, плотный трикотаж, сапоги и ботинки — '+
      'в них там невозможно ходить. На прохладный вечер хватит одного лёгкого слоя: рубашка, кардиган или джинсовка. '+
      'Если днём холоднее +10, наоборот — не предлагай лён, шифон, сандалии и открытые платья. '+
      'В поле why у каждой вещи должно быть видно, что она подходит именно этой температуре.\n'+
      'ПРИНЦИП КАПСУЛЫ: вещи должны сочетаться между собой, чтобы из небольшого набора вышло много образов. '+
      'Обувь — не больше трёх пар, и одна обязательно разношенная, в которой можно ходить весь день.\n'+
      'ЦВЕТ: у каждой вещи в take, buy и items называй цвет: «синие джинсы», «белые кроссовки», «тельняшка бело-синяя». '+
      'Вещи из её гардероба переписывай точно, вместе с их цветом.\n'+
      'Ответь ТОЛЬКО валидным JSON без markdown:\n'+
      '{"climate":"погода там в этом месяце, 1-2 фразы с цифрами",'+
      '"tday":число_градусов_днём,"tnight":число_градусов_ночью,'+
      '"rules":["правило одежды 1","правило 2","правило 3"],'+
      '"take":[{"n":"вещь","own":true,"why":"зачем она в чемодане"}],'+
      '"buy":[{"n":"вещь","q":"поисковый запрос для маркетплейса","p":"цена ₽","why":"зачем она именно там"}],'+
      '"looks":[{"d":"День 1 · прилёт","t":"название образа","items":["вещь","вещь"],"why":"почему так"}],'+
      '"avoid":["что там лучше не надевать и почему"],'+
      '"note":"пустая строка или честное замечание"}\n'+
      'Образов сделай '+Math.max(4, Math.min(T.days + 2, 12))+'. '+
      'Если образов больше, чем дней, дай на некоторые дни по два варианта — в поле d пиши «День 2 · вариант 1» и «День 2 · вариант 2», '+
      'чтобы было из чего выбрать по настроению и погоде. Если дней больше двенадцати, покажи самые разные дни и скажи в note, что остальные собираются из тех же вещей.\n'+
      'buy — '+(T.days <= 4 ? 'от четырёх до шести' : T.days <= 9 ? 'от шести до восьми' : 'от восьми до десяти')+' вещей, которых у неё НЕТ и которые стоит докупить именно под эту страну и эту погоду: '+
      'то, без чего там будет неудобно (лёгкая ткань в жару и влажность, дождевик в сезон дождей, тёплый слой на перепад день-ночь, '+
      'закрытые плечи и колени там, где этого требуют, обувь под рельеф и покрытие улиц). '+
      'Не предлагай то, что уже есть в её гардеробе, и не предлагай абстрактное «базовую футболку» — пиши конкретную вещь с тканью или кроем. '+
      'ОБЯЗАТЕЛЬНО: минимум половина списка — красивая одежда, а не снаряжение. '+
      'Платья, юбки, нарядные верха, лёгкие костюмы — то, в чём идут на ужин, гуляют по городу и фотографируются. '+
      'Опиши ткань, крой и длину так, чтобы вещь было видно: «шёлковое платье-комбинация миди», а не «платье». '+
      'Дождевики, термобельё и прочее практичное — не больше половины и только если погода и программа их правда требуют. '+
      'q — короткий поисковый запрос, как его вбивают на Wildberries или Ozon, 2-4 слова по-русски, без брендов и без слова «купить». '+
      'p — реалистичная вилка в рублях, например «1 500–3 000 ₽». '+
      'take — весь чемодан, с обувью и верхней одеждой. '+
      'tday и tnight — обычные целые числа без значка градуса, по ним я проверю каждую вещь.\n'+
      'Не растекайся: каждое пояснение — одна короткая фраза, не абзац. Лучше меньше слов, но весь список целиком.\n'+
      'ПИШИ КОРОТКО: climate до 160 знаков, каждое правило до 110, why до 90, t до 40. По-русски, на «вы». Ничего вне JSON.';

    const t0 = Date.now(); let tick = null;
    if(btn){ btn.disabled = true;
      tick = setInterval(()=>{ btn.textContent = 'Собираю чемодан… ' + Math.round((Date.now()-t0)/1000) + ' с'; }, 500); }
    if(out) out.innerHTML = '<div class="tip">LOOKA смотрит погоду в '+esc(T.place)+' в '+esc(T.month)+' и перебирает ваши вещи…</div>';
    try{
      /* Чемодан — самый длинный ответ на сайте: до 12 образов, до 10 покупок,
         весь список вещей и местные правила. На 2200 он обрывался на середине
         ВСЕГДА, поэтому и «попробовать ещё раз» не помогало. */
      const need = Math.min(8000, 3000 + Math.max(4, Math.min(T.days + 2, 12)) * 260 + (T.days > 9 ? 1200 : 600));
      const r = await aiCall({ max_tokens: need, messages:[{ role:'user', content: prompt }] });
      const txt = (r.content||[]).map(c=>c.text||'').join('');
      const clean = txt.replace(/```json|```/g,'').trim();
      /* ИИ иногда возвращает JSON с лишней запятой или обрывает его на середине.
         Разбираем бережно, а не роняем всё с технической ошибкой. */
      const d = window.safeJson ? safeJson(clean) : JSON.parse(clean);
      /* Даже если ответ оборвался, показываем то, что успело прийти:
         половина чемодана полезнее красной плашки. */
      d.take  = Array.isArray(d.take)  ? d.take.filter(x=>x && x.n)  : [];
      d.buy   = Array.isArray(d.buy)   ? d.buy.filter(x=>x && x.n)   : [];
      d.looks = Array.isArray(d.looks) ? d.looks.filter(x=>x && (x.items||[]).length) : [];
      d.rules = Array.isArray(d.rules) ? d.rules : [];
      d.avoid = Array.isArray(d.avoid) ? d.avoid : [];
      d.climate = d.climate || '';
      if(!d.take.length && !d.looks.length) throw new Error('ответ пришёл неполным');
      if(!d.looks.length || !d.take.length) d._part = true;
      tripWeatherFix(d);
      T.last = d; T.lastAt = Date.now(); save();
      renderTrip(d);
    }catch(e){
      /* «Expected property name or '}' in JSON at position 2368» клиентке
         ничего не говорит — переводим на человеческий. */
      const raw = String(window.humanErr ? humanErr(e) : (e.message||e));
      const human = /JSON|position \d+|Unexpected/i.test(raw)
        ? 'Ответ пришёл с помехами и собрался не до конца. Это бывает, когда ИИ перегружен — нажмите «Попробовать ещё раз», обычно со второго раза всё получается.'
        : /перегруж|503|500|высок/i.test(raw)
          ? 'Модель сейчас перегружена — это временно и не из-за вас.'
          : raw;
      if(out) out.innerHTML = '<div class="wt-err"><b>Не получилось собрать чемодан</b><p>'+esc(human)+'</p>'+
        '<button class="btn primary" onclick="genTrip()">↻ Попробовать ещё раз</button></div>';
      const err = out && out.querySelector('.wt-err');
      if(err && window.wkVerdict) wkVerdict(err);
    }finally{
      clearInterval(tick);
      if(btn){ btn.disabled = false; btn.textContent = '✦ Собрать чемодан'; }
    }
  };

  function renderTrip(d){
    const out = document.getElementById('trOut'); if(!out) return;
    const sb = it => (window.shopButtons ? shopButtons({ n: it.n, q: it.q || it.n }) : '');
    out.innerHTML = `
      <div class="look badv mk-wide"><div class="look-in">
        <span class="wd-eyebrow">${esc(T.place)} · ${esc(T.month)} · ${T.days} дн.</span>
        <h3>Что там с погодой</h3>
        <p class="lead" style="margin:4px 0 0;max-width:70ch">${esc(d.climate||'')}</p>
        ${(d.rules||[]).length?`<div class="tr-rules"><b>Что там носят, а что нет</b>
          <ul class="tp-list">${d.rules.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:''}
        ${(d.avoid||[]).length?`<div class="wt-warn" style="margin-top:12px"><i>!</i><div>
          <b>Лучше не брать</b>${d.avoid.map(x=>`<span>${esc(x)}</span>`).join('')}</div></div>`:''}
        ${d.note?`<div class="wt-care" style="margin-top:12px">${esc(d.note)}</div>`:''}
      </div></div>

      ${(d.take||[]).length?`<div class="look badv mk-wide"><div class="look-in">
        <h3>Чемодан · ${d.take.length} ${(window.plural?plural(d.take.length,'вещь','вещи','вещей'):'вещей')}</h3>
        ${d._part?`<div class="tr-cut"><b>Ответ пришёл не целиком.</b> Показываю, что успело собраться — нажмите «собрать заново», чтобы получить полный чемодан.</div>`:''}
        ${(d._cut&&d._cut.length)?`<div class="tr-cut"><b>Убрала из чемодана:</b> ${esc(d._cut.join(', '))} — ${esc(d._cutWhy||'')}.</div>`:''}
        <div class="tr-take">${d.take.map((x,i)=>`<label class="tr-tk">
          <input type="checkbox" onchange="this.closest('.tr-tk').classList.toggle('done',this.checked)">
          <i class="tr-dot" style="${trSw(x.n, d.take)}"></i>
          <span><b>${esc(x.n)}</b>${x.why?`<em>${esc(x.why)}</em>`:''}</span>
          ${x.own===false?'<i class="tr-new">купить</i>':''}</label>`).join('')}</div>
      </div></div>`:''}

      ${(d.buy||[]).length?`<div class="look badv mk-wide"><div class="look-in">
        <h3>Докупить под ${esc(T.place)}</h3>
        <p class="tr-hint" style="margin:-4px 0 12px">вещи под тамошнюю погоду и правила — ссылки ведут в поиск маркетплейсов</p>
        ${d.buy.map(x=>`<div class="wt-miss"><div class="wt-miss-h"><i>+</i><div><b>${esc(x.n)}</b>
          <span>${esc(x.why||'')}</span></div>${x.p?`<em>${esc(x.p)}</em>`:''}</div>${sb(x)}</div>`).join('')}
      </div></div>`:''}

      ${(d.looks||[]).map(L=>`<div class="look badv mk-wide" style="margin-bottom:14px"><div class="look-in">
        <div class="wt-head"><span class="wt-no">${esc((L.d||'').replace(/^День\s*/i,'').split('·')[0].trim()||'·')}</span><div>
          <div class="wt-where">${esc(L.d||'')}</div><h3>${esc(L.t||'Образ')}</h3></div></div>
        <div class="wt-items">${(L.items||[]).map(n=>`<div class="wt-it">
          <i class="wt-sw" style="${trSw(n, d.take)}"></i>
          <span class="wt-nm">${esc(n)}</span><em class="wt-ok">✓</em></div>`).join('')}</div>
        ${L.why?`<p class="wt-why">${esc(L.why)}</p>`:''}
        ${window.picBtn?picBtn(L.t, L.items):''}
      </div></div>`).join('')}`;
    try{ out.scrollIntoView({behavior:'smooth', block:'start'}); }catch(e){}
  }

  window.openTrip = ()=>{ mountTrip(); if(window.openPage) openPage('tripPage'); setTimeout(drawTrip, 60); };

  function mountTrip(){
    if(document.getElementById('tripPage')) return;
    const host = document.getElementById('wantPage') || document.getElementById('clubPage') || document.querySelector('.pageview');
    if(!host) return;
    const sec = document.createElement('section');
    sec.className = 'sec pageview'; sec.id = 'tripPage';
    sec.innerHTML = `
      <button class="btn ghost pg-back" onclick="closePage()">← Вернуться на главную</button>
      <div class="mk-hero"><i class="pg-spark a">✦</i><i class="pg-spark b">✦</i><i class="pg-spark c">✧</i>
        <div class="eyebrow">чемодан · погода, дни и местные правила</div>
        <h2 class="big">Собрать чемодан <span class="holo">в другую страну</span></h2>
        <p class="lead">Скажите страну, месяц и сколько дней — LOOKA соберёт чемодан из ваших вещей, распишет образы по дням и предупредит, что там носить не принято: закрытые плечи в храмах, дресс-код в ресторанах, пляжная одежда в городе.</p>
      </div>
      <div id="tripBox"></div>
      <div id="trOut" style="margin-top:18px"></div>`;
    host.parentNode.insertBefore(sec, host.nextSibling);

    const dd = document.querySelector('header #navDDw');
    if(dd && !dd.querySelector('[data-trip]')){
      const b = document.createElement('button');
      b.dataset.trip = '1';
      b.innerHTML = '<i>✈</i>Собрать чемодан<em>поездка в другую страну</em>';
      b.onclick = ()=>openTrip();
      dd.insertBefore(b, dd.firstChild);
    }
    document.querySelectorAll('footer .f-grid > div').forEach(col=>{
      const h = col.querySelector('b');
      if(h && /каждый день/i.test(h.textContent) && !col.querySelector('[data-trip]')){
        const a = document.createElement('a'); a.href='#trip'; a.dataset.trip='1'; a.textContent='Собрать чемодан';
        a.onclick = e=>{ e.preventDefault(); openTrip(); };
        col.appendChild(a);
      }
    });
  }
  if(document.readyState!=='loading') mountTrip(); else document.addEventListener('DOMContentLoaded', mountTrip);

  /* На страницу попадают не только кнопкой «Собрать чемодан»: из меню, по ссылке из каталога,
     по прямому адресу с #tripPage. Форма живёт в отдельном #tripBox и рисуется вручную —
     без этого перехвата при любом другом входе видно только заголовок, а дальше сразу подвал. */
  (function hookTripPage(){
    const draw = ()=>{
      try{ mountTrip(); }catch(e){}
      const box = document.getElementById('tripBox');
      if(box && !box.children.length){ try{ drawTrip(); }catch(e){} }
    };
    const orig = window.openPage;
    if(typeof orig === 'function'){
      window.openPage = function(id){
        const r = orig.apply(this, arguments);
        if(id === 'tripPage') setTimeout(draw, 40);
        return r;
      };
    }
    const byHash = ()=>{ if(/^#tripPage/.test(location.hash||'')) setTimeout(draw, 40); };
    window.addEventListener('hashchange', byHash);
    byHash();
    /* страховка: страница могла стать активной мимо обоих путей */
    setTimeout(()=>{ const pg = document.getElementById('tripPage');
      if(pg && pg.classList.contains('active')) draw(); }, 700);
  })();
  setTimeout(mountTrip, 1000);
})();

/* ===== Возврат на страницу: ответы и результат не должны пропадать =====
   Разделы рисуются только своей кнопкой. Если открыть ссылку вида #glowPage
   или просто обновить страницу, раздел открывался пустым, хотя все ответы
   лежат в памяти браузера. Прогоняем ту же отрисовку, что делает кнопка. */
(function(){
  /* [анкета, результат, узел результата] — зовём отрисовку напрямую, а не кнопку:
     кнопка заодно переоткрывает страницу и стирает уже нарисованное. */
  const MAP = {
    glowPage:   ['renderGlowForm',   'renderGlow',    'glOut'],
    skinPage:   ['renderSkinForm',   'renderSkin',    'skOut'],
    hairPage:   ['renderHairForm',   'renderHair',    'hrOut'],
    makeupPage: ['renderMakeupForm', 'renderMakeup',  'mkOut'],
    colorPage:  ['renderColorForm',  'renderColor',   'csOut'],
    eventPage:  ['renderEventForm',  'renderEvent',   'evOut'],
    capsulePage:['renderCapsuleForm','renderCapsule', 'cpOut'],
    braPage:    ['renderBra',         null,           'brOut']
  };
  const busy = {};
  const call = n => { const f = n && window[n]; if(typeof f === 'function'){ try{ f(); }catch(e){} } };
  const restore = id=>{
    const m = MAP[id]; if(!m || busy[id]) return;
    busy[id] = true;
    call(m[0]);
    /* результат пересобираем только если на анкету вообще отвечали —
       иначе новому человеку показался бы разбор из пустоты */
    setTimeout(()=>{
      const page = document.getElementById(id);
      const answered = page && page.querySelector('.chip.on, .dna-st.on, .cs-opt.on');
      const out = m[2] && document.getElementById(m[2]);
      if(answered && (!out || out.innerHTML.length < 200)) call(m[1]);
      busy[id] = false;
    }, 90);
  };

  const hook = ()=>{
    const real = window.openPage;
    if(typeof real === 'function'){
      window.openPage = function(id){
        const r = real.apply(this, arguments);
        if(MAP[id]) setTimeout(()=>restore(id), 60);
        return r;
      };
    }
    const byHash = ()=>{
      const id = (location.hash||'').replace(/^#/, '').split('/')[0];
      if(MAP[id]) setTimeout(()=>restore(id), 60);
    };
    addEventListener('hashchange', byHash);
    byHash();
    /* страница могла стать активной мимо обоих путей */
    setTimeout(()=>{
      Object.keys(MAP).forEach(id=>{
        const el = document.getElementById(id);
        if(el && (el.classList.contains('active') || getComputedStyle(el).display !== 'none')) restore(id);
      });
    }, 900);
  };
  if(document.readyState !== 'loading') setTimeout(hook, 500);
  else document.addEventListener('DOMContentLoaded', ()=>setTimeout(hook, 500));
})();
