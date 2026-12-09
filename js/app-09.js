
/* ===== самодиагностика воркера: почему именно не ответил ИИ ===== */
window.WK_VERSION = 'fast-2026-11-25i';   /* версия, которую должен отдавать актуальный воркер */
window.wkCheck = async ()=>{
  const base = String(typeof LOOKA_API!=='undefined' ? LOOKA_API : (window.LOOKA_API||'')).replace(/\/$/,'');
  if(!base) return { state:'none' };
  const ac = new AbortController(); const tm = setTimeout(()=>ac.abort(), 7000);
  try{
    const r = await fetch(base+'/health', { signal: ac.signal }); clearTimeout(tm);
    if(!r.ok) return { state:'bad', code:r.status };
    let j = null; try{ j = await r.json(); }catch(e){}
    const v = j && j.version;
    if(!v) return { state:'old' };
    return v === window.WK_VERSION ? { state:'fresh', version:v } : { state:'old', version:v };
  }catch(e){ clearTimeout(tm); return { state:'dead' }; }
};
/* дописывает в карточку ошибки честный вывод, что именно сломано */
window.wkVerdict = async (el, errText)=>{
  if(!el) return;
  /* перегрузку Google видно прямо по тексту ошибки — воркер тут ни при чём */
  if(/503|high demand|перегружен/i.test(String(errText||el.textContent||''))){
    const box = document.createElement('div'); box.className = 'wk-vd ok';
    box.innerHTML = '<b>Модель перегружена, и это не ваша вина</b><span>Так отвечает сам Google, когда к модели обращается слишком много людей разом. '
      + 'Обычно проходит за пару минут — нажмите «Попробовать ещё раз».</span>';
    el.appendChild(box); return;
  }
  const box = document.createElement('div'); box.className='wk-vd';
  box.innerHTML = '<i class="wk-dot"></i>проверяю ваш сервер…'; el.appendChild(box);
  const c = await wkCheck();
  const T = {
    none : ['warn','Сервер ИИ не подключён', 'В настройках сайта не указан адрес воркера.'],
    dead : ['warn','Воркер не отвечает совсем', 'Проверьте, что он опубликован в Cloudflare и адрес верный. Если всё на месте — запрос режет провайдер или антивирус, попробуйте с мобильного интернета.'],
    bad  : ['warn','Воркер отвечает ошибкой ' + (c.code||''), 'Чаще всего это не задан или исчерпан ключ ИИ в настройках Cloudflare.'],
    old  : ['old','На Cloudflare старая версия воркера', 'Именно поэтому ответ ждёт больше минуты. Загрузите в Cloudflare новый файл looka-worker.js и нажмите Deploy — ожидание станет несколько секунд.'],
    busy : ['ok','Модель перегружена, и это не ваша вина', 'Так отвечает сам Google, когда к модели обращается слишком много людей разом. Проходит само за несколько минут — просто нажмите «Попробовать ещё раз».'],
    fresh: ['ok','Воркер свежий, дело не в нём', 'Значит упирается в ключ ИИ: он не задан, исчерпан лимит или модель отвечает дольше обычного. Откройте /ai-test — там видно по каждой модели.']
  };
  const t = T[c.state] || T.dead;
  box.className = 'wk-vd ' + t[0];
  box.innerHTML = '<b>' + t[1] + '</b><span>' + t[2] + '</span>'
    + (c.state==='fresh' || c.state==='bad' ? '<a href="' + String(typeof LOOKA_API!=='undefined'?LOOKA_API:'').replace(/\/$/,'') + '/ai-test" target="_blank" rel="noopener">Проверить модели →</a>' : '');
};

/* ===== запрос к ИИ не должен висеть вечно: ставим предел ожидания ===== */
(function(){
  if(!window.aiFetch || window.aiFetch.__tmo) return;
  const orig = window.aiFetch;
  const LIMIT = 75000;   /* одна попытка — не дольше 75 секунд: воркер иногда отвечает на 60-й */
  const fn = function(opts){
    opts = opts || {};
    const ac = new AbortController();
    const tm = setTimeout(()=>ac.abort(), LIMIT);
    const o = Object.assign({}, opts, { signal: ac.signal });
    return orig.call(this, o)
      .then(r=>{ clearTimeout(tm); return r; })
      .catch(e=>{
        clearTimeout(tm);
        if(e && (e.name==='AbortError' || /abort/i.test(String(e.message||''))))
          throw new Error('сервер не ответил за 75 секунд');
        throw e;
      });
  };
  fn.__tmo = true;
  window.aiFetch = fn;
  try{ aiFetch = fn; }catch(e){}
})();

/* ================= ХОЧУ ВЫГЛЯДЕТЬ… — образ под намерение и настроение ================= */
(function(){
'use strict';
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* [ключ, иконка, заголовок, подпись, цвет, бриф для стилиста] */
const LOUD = [
  ['day','☀','Просто на сегодня','обычный день, по погоде','#8FD6FF',
   'Обычный день: удобно, уместно и собранно, без образа «на выход». Вещи, в которых комфортно несколько часов подряд. Отдавай предпочтение тому, что давно не надевали, и учитывай погоду в первую очередь.'],
  ['bright','✦','Яркой','чтобы оборачивались','#FF5FB0',
   'Яркость через цвет и контраст: один насыщенный оттенок из её палитры на верх, остальное спокойное. Не «всё разом», а один громкий цвет и чистый силуэт.'],
  ['queen','♛','Королевой','все взгляды — на вас','#FFD678',
   'Королева внимания сегодня, а не дворцовый протокол: современный дорогой образ, как у самых стильных девушек в городе и в модных журналах этого сезона. Выразительный силуэт — сильное плечо, подчёркнутая талия, разрез, длинное оверсайз-пальто или кожаный тренч. Роскошные фактуры: гладкая кожа, атлас, бархат, кашемир, мех. Модные детали: сапоги-чулки или ботфорты, крупное золото, тёмные очки, маленькая сумка-статус. Монохром или смелое сочетание, но один главный акцент, который видно с другого конца зала. ЗАПРЕЩЕНО: чопорная классика, «как у учительницы», платье-футляр с пальто в тон, длина «миди для приёма», перчатки и шляпки в стиле королевской семьи.'],
  ['star','◉','Центром внимания','одна вещь говорит за всё','#19C6F7',
   'Одна громкая вещь — остальное молчит. Яркий или фактурный элемент (жакет, юбка, пальто, обувь), всё прочее нейтральное и простое, чтобы акцент читался с другого конца зала.'],
  ['quiet','◈','Дорого и тихо','без единого логотипа','#C9CEDC',
   'Тихая роскошь: нейтральная гамма, качество ткани вместо декора, безупречная посадка, длины и пропорции выверены. Ни логотипов, ни блеска. Дороговизна считывается кроем.'],
  ['strong','▲','Уверенной','переговоры, собеседование','#7CF0B2',
   'Структура: жакет с ясной линией плеча, прямые брюки или юбка-карандаш, закрытый верх, устойчивый каблук или плоская подошва. Палитра сдержанная, один контрастный акцент у лица.'],
  ['soft','❋','Женственной','свидание, вечер','#FF8AC9',
   'Мягкая линия: ткани в движении, открытая шея и ключицы, пояс или запáх, тёплый оттенок у лица. Без вульгарности — акцент один, либо верх, либо низ.'],
  ['own','◍','Своей','встреча, тусовка, город','#C79DF2',
   'Расслабленный силуэт без небрежности: любимые джинсы или прямые брюки, интересная деталь (обувь, сумка, фактура), в чём удобно сидеть и ходить несколько часов.']
];
const SOFT = [
  ['tired','◐','Нет сил','три вещи, ноль решений','#8E95AB',
   'Экономия сил: максимум три вещи плюс обувь, всё сочетается между собой без раздумий, ничего тесного, ничего требующего глажки. Задача — выйти из дома и выглядеть собранно, а не впечатлить.'],
  ['sad','☁','Грустно','мягко и без требований','#9BB7E8',
   'Поддерживающий, а не бодрящий образ: мягкие ткани у кожи, тёплые приглушённые оттенки, свободная посадка. Никаких «встряхнись» и ярких пятен через силу. Одна вещь, в которой ей хорошо физически.'],
  ['anx','◌','Тревожно','привычное и закрытое','#A9A2E8',
   'Безопасность: закрытый силуэт, привычные вещи, плотный трикотаж, ничего нового и ничего, что надо поправлять. Руки заняты сумкой с длинной ручкой, карманы есть.'],
  ['hide','◼','Хочу спрятаться','объём и слои','#6E7690',
   'Укрытие без неряшливости: объём, слои, длина, высокий ворот или капюшон, тёмная или глухая гамма. Никакой открытости. Образ должен выглядеть осознанным, а не «что попало».'],
  ['after','❍','После тяжёлого дня','домашнее, но не халат','#B7A6D8',
   'Домашний образ с достоинством: мягкий трикотаж, который не стыдно открыть курьеру, тёплые носки, свободные брюки. Уют как решение, а не как сдача позиций.'],
  ['auto','↻','Не думать вообще','вчерашнее плюс одна замена','#7FA8C9',
   'Минимум решений: базовый комплект, который работает почти везде, и одна сменная деталь. Объясни коротко, почему это сочетается, чтобы в следующий раз не думать.']
];
const ALL = LOUD.concat(SOFT);
const SOFT_KEYS = SOFT.map(x=>x[0]);
const HEAVY = ['sad','anx','hide','tired'];

const W = { key:null, busy:false, outId:'wtOut' };
/* цвет вещи — точкой, как на полке */
const WT_COL = {'чёрный':'#15151a','черный':'#15151a','белый':'#F2F2F0','серый':'#8C8C8C','бежевый':'#D8C3A5',
 'коричневый':'#6B4B33','синий':'#2B4C8C','голубой':'#7FB5E6','бирюзовый':'#2FB9AE','зелёный':'#3E7D54','зеленый':'#3E7D54',
 'оливковый':'#6B7042','жёлтый':'#E8C35A','желтый':'#E8C35A','оранжевый':'#E08A3C','красный':'#B5323C','бордовый':'#6E1F2B',
 'розовый':'#E6A0B8','пудровый':'#E8C9C9','сиреневый':'#A78BC4','фиолетовый':'#6E4C9E','золотой':'#C9A227','серебряный':'#B9BDC4',
 'молочный':'#F0E9DC','кремовый':'#EFE3CE','хаки':'#7A7A52','джинсовый':'#3C5A80'};
/* «белые», «тёмно-синяя», «бордовым» — цвет узнаём по корню, в любом роде и числе */
const WT_RE = [
 ['т[её]мно[- ]?син|navy','#1B2A4F'],['т[её]мно[- ]?зел|изумруд','#1F5A41'],['т[её]мно[- ]?сер|графит|антрацит','#4A4D55'],['светло[- ]?сер','#C2C5CB'],
 ['т[её]мно[- ]?корич|шоколад','#4A2F20'],['светло[- ]?беж|песочн','#E3D2B4'],['светло[- ]?роз|нежно[- ]?роз|пыльно[- ]?роз','#E9C1CB'],['нежно[- ]?голуб|светло[- ]?голуб','#B5D6F2'],
 ['ч[её]рн','#15151a'],['бел(?:ый|ая|ое|ые|ого|ой|ую|ом|ым|осн|о-)','#F2F2F0'],['сер(?:ый|ая|ое|ые|ого|ой|ую|ом|ым|о-)','#8C8C8C'],
 ['беж|телесн|нюд','#D8C3A5'],['молочн|айвори|экрю|слонов','#F0E9DC'],['крем(?:ов|о-)|сливочн|ванильн','#EFE3CE'],['коричн|кофейн|каштан','#6B4B33'],
 ['карамел|кэмел|camel|рыж','#B5763C'],['терракот|кирпичн','#B5583C'],['горчич','#C99A2E'],['соломен|плет[её]н','#D9B778'],
 ['син(?:ий|яя|ее|ие|его|ей|юю|им|ем)|кобальт|индиго','#2B4C8C'],['голуб','#7FB5E6'],['бирюз|тиффани','#2FB9AE'],['мятн','#A9DCC3'],
 ['зел[её]н','#3E7D54'],['оливк','#6B7042'],['хаки','#7A7A52'],['ж[её]лт|лимон','#E8C35A'],['оранж','#E08A3C'],['персик','#F3BE9B'],['коралл','#F0776A'],
 ['красн|алый|алая|алое|алые','#B5323C'],['бордо|винн|марсал|вишн','#6E1F2B'],['фукси|малинов','#D6287E'],['розов','#E6A0B8'],['пудр','#E8C9C9'],
 ['сирен|лаванд|лилов','#A78BC4'],['фиолет|баклажан|сливов','#6E4C9E'],['золот','#C9A227'],['серебр|стальн','#B9BDC4'],
 ['леопард','radial-gradient(circle at 30% 35%,#3a2416 18%,transparent 20%),radial-gradient(circle at 70% 60%,#3a2416 18%,transparent 20%),#C79255']
].map(x=>[new RegExp('(?:^|[^а-яёa-z])(?:' + x[0] + ')'), x[1]]);
/* цвет не назван, но у самой вещи он очевиден */
const WT_OBV = [[/тельняш/,'repeating-linear-gradient(0deg,#F2F2F0 0 4px,#22305A 4px 7px)'],[/джинс|деним/,'#3C5A80'],[/косух/,'#15151a']];
const wtDot = txt=>{
  const t = String(txt||'').toLowerCase();
  let hit = null, at = 1e9;
  /* в названии два цвета — берём тот, что назван первым; «тёмно-синий» важнее «синего» */
  WT_RE.forEach(x=>{ const m = x[0].exec(t); if(m && m.index < at){ at = m.index; hit = x[1]; } });
  const ob = WT_OBV.find(x=>x[0].test(t));
  return (ob && ob === WT_OBV[0]) ? ob[1] : hit || (ob ? ob[1] : null);
};
window.wtDot = wtDot;   /* цвет по названию нужен и в «Собрать чемодан» — модули разные */
const wtCap = t=>{ const x = String(t||'').trim(); return x ? x[0].toUpperCase() + x.slice(1) : x; };
/* «Пиджак, бордовый, Верхняя одежда» → имя, цвет, категория — чтобы карточка не была строкой текста */
/* и единственное, и множественное число: в гардеробе «Платье», в старых списках «платья» */
const WT_CATS = ['верхняя одежда','верх','низ','обувь','платье','платья','аксессуар','аксессуары',
                 'сумка','сумки','украшение','украшения','бельё','белье'];
const wtNorm = v => String(v||'').toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ').trim();
/* вещи гардероба — чтобы узнавать их по названию, а не гадать по запятым */
const wtWd = ()=>{ try{ return (JSON.parse(localStorage.getItem('looka_wardrobe')||'null')||{}).items||[]; }catch(e){ return []; } };
const wtSplit = raw=>{
  const txt = String(raw||'').trim();
  /* 1. вещь из гардероба узнаём целиком: цвет и категорию берём из её карточки, а не из строки */
  const items = wtWd();
  const key = wtNorm(txt);
  /* Вещей с одним названием может быть несколько — белая кепка и чёрная.
     Выбираем ту, чей цвет назван в строке; если цвет не назван, берём первую. */
  const pickBest = list=>{
    if(list.length <= 1) return list[0];
    const want = list.find(it => it.color && key.indexOf(wtNorm(it.color)) >= 0);
    return want || list[0];
  };
  let hit = pickBest(items.filter(it => wtNorm(it.name) === key));
  if(!hit){
    /* ИИ мог дописать цвет и категорию через запятую — сверяем по первой части */
    const head = wtNorm(txt.split(',')[0]);
    if(head.length >= 3) hit = pickBest(items.filter(it => wtNorm(it.name) === head));
  }
  if(!hit && key.length >= 4){
    /* строка вида «Спортивный костюм из хлопка, чёрный, Платье» — ищем вещь внутри неё */
    hit = pickBest(items.filter(it => { const n = wtNorm(it.name); return n.length >= 4 && key.indexOf(n) === 0; }));
  }
  if(hit) return { n: wtCap(hit.name), col: hit.color || '', cat: hit.cat || '' };

  /* 2. вещи в гардеробе нет — разбираем строку как раньше */
  const parts = txt.split(',').map(x=>x.trim()).filter(Boolean);
  let cat = '';
  while(parts.length > 1 && WT_CATS.indexOf(wtNorm(parts[parts.length-1])) >= 0) cat = parts.pop();
  let col = '';
  while(parts.length > 1 && WT_COL[wtNorm(parts[parts.length-1])]) col = parts.pop();
  return { n: wtCap(parts.join(', ')) || wtCap(txt), col: col, cat: cat };
};

/* ответ модели иногда обрывается на середине — достаём из него всё, что успело прийти */
/* Любая техническая ошибка, показанная клиентке, — это потерянный человек.
   «Expected property name or '}' in JSON at position 2368» ей ничего не говорит. */
window.humanErr = raw=>{
  const t = String((raw && raw.message) || raw || '');
  if(/JSON|position \d+|Unexpected token|неполным/i.test(t))
    return 'Ответ пришёл с помехами и собрался не до конца. Нажмите «ещё раз» — обычно со второго раза всё получается.';
  if(/перегруж|высок(ая|ий)|503|502|500|overload|UNAVAILABLE/i.test(t))
    return 'Модель сейчас перегружена — это временно и не из-за вас. Попробуйте через минуту.';
  if(/429|квот|лимит/i.test(t))
    return 'На сегодня дневной лимит ИИ исчерпан. Подборы снова заработают завтра.';
  if(/нужен вход|401/i.test(t)) return 'Нужно войти в аккаунт.';
  if(/Failed to fetch|NetworkError|network/i.test(t))
    return 'Не получилось связаться с сервером — проверьте интернет и попробуйте ещё раз.';
  if(/abort|timeout|таймаут/i.test(t))
    return 'Ответ шёл слишком долго и оборвался. Попробуйте ещё раз.';
  return t || 'Что-то пошло не так.';
};
function safeJson(raw){
  const t = String(raw||'');
  const i = t.indexOf('{');
  if(i < 0) throw new Error('ответ не похож на JSON');
  const body = t.slice(i);
  try{ return JSON.parse(body); }catch(e){}
  /* 1) обрезать до последней полностью закрытой скобки */
  let depth = 0, inStr = false, esc = false, lastGood = -1;
  for(let k = 0; k < body.length; k++){
    const c = body[k];
    if(inStr){ if(esc) esc = false; else if(c === '\\') esc = true; else if(c === '"') inStr = false; continue; }
    if(c === '"') inStr = true;
    else if(c === '{' || c === '[') depth++;
    else if(c === '}' || c === ']'){ depth--; if(depth === 0) lastGood = k; }
  }
  if(lastGood > 0){ try{ return JSON.parse(body.slice(0, lastGood + 1)); }catch(e){} }
  /* 1б) убрать лишние запятые перед закрывающей скобкой — ИИ ставит их чаще всего */
  const noTrail = x => x.replace(/,(\s*[}\]])/g, '$1');
  try{ return JSON.parse(noTrail(body)); }catch(e){}
  if(lastGood > 0){ try{ return JSON.parse(noTrail(body.slice(0, lastGood + 1))); }catch(e){} }
  /* 2) достроить недостающие закрывающие скобки */
  /* достраиваем закрывающие скобки для любого куска */
  const closeAll = frag=>{
    const open2 = []; let st = false, es = false;
    for(let k = 0; k < frag.length; k++){
      const c = frag[k];
      if(st){ if(es) es = false; else if(c === '\\') es = true; else if(c === '"') st = false; continue; }
      if(c === '"') st = true;
      else if(c === '{') open2.push('}');
      else if(c === '[') open2.push(']');
      else if(c === '}' || c === ']') open2.pop();
    }
    let out = frag.replace(/,\s*$/, '');
    if(st) out += '"';
    while(open2.length) out += open2.pop();
    return out;
  };
  try{ return JSON.parse(closeAll(body)); }catch(e){}
  try{ return JSON.parse(noTrail(closeAll(body))); }catch(e){}
  /* 3) ответ оборвался на середине значения: отрезаем незаконченный хвост
     до предыдущей завершённой пары и пробуем снова, пока не получится */
  let cut = body;
  for(let tries = 0; tries < 12; tries++){
    const p2 = Math.max(cut.lastIndexOf(','), cut.lastIndexOf('{'), cut.lastIndexOf('['));
    if(p2 <= 0) break;
    cut = cut.slice(0, p2);
    try{ return JSON.parse(noTrail(closeAll(cut))); }catch(e){}
  }
  throw new Error('ответ пришёл неполным');
}
window.safeJson = safeJson;   /* нужен и в «Собрать чемодан» — модули не видят друг друга */
/* на странице «Хочу выглядеть…» и в гардеробе разные контейнеры под результат */
/* было: `|| outEl()` — функция звала саму себя и подвешивала вкладку,
   если нужного блока нет на экране. Берём запасной, иначе возвращаем null. */
const outEl = ()=>document.getElementById(W.outId)
  || document.getElementById('wtOut')
  || document.getElementById('wtWdOut')
  || null;

window.wtPick = async key=>{
  const m = ALL.find(x=>x[0]===key); if(!m || W.busy) return;
  W.key = key; renderWant();
  const out = outEl(); if(!out) return;

  if(typeof LOOKA_API==='undefined' && !window.LOOKA_API && typeof GEMINI_KEY==='undefined'){
    out.innerHTML = '<div class="tip">Подбор включится вместе с ИИ-мостом.</div>'; return;
  }
  W.busy = true; renderWant();
  const out2 = outEl();
  out2.innerHTML = `<div class="wt-wait">
      <span class="wt-ring"><svg viewBox="0 0 44 44" aria-hidden="true">
        <circle class="wr-bg" cx="22" cy="22" r="19"/>
        <circle class="wr-fg" id="wtRing" cx="22" cy="22" r="19"/></svg>
        <b id="wtPct">0%</b></span>
      <div><b id="wtWaitT">Собираю образы под запрос «${esc(m[2])}»</b>
      <span id="wtWaitS">обычно 20–40 секунд</span>
      <i class="wt-stage" id="wtStage">смотрю, что уже есть в вашем шкафу</i></div></div>`;
  try{ out2.scrollIntoView({behavior:'smooth', block:'center'}); }catch(e){}
  const STAGES = ['смотрю, что уже есть в вашем шкафу','подбираю сочетания под запрос',
                  'проверяю по фигуре и палитре','считаю, чего не хватает','собираю варианты'];
  const t0 = Date.now(), EXP = 32000, LEN = 2 * Math.PI * 19;
  clearInterval(W.tick);
  const tick = W.tick = setInterval(()=>{
    const ring = document.getElementById('wtRing'); if(!ring){ clearInterval(tick); return; }
    const ms = Date.now() - t0, sec = Math.round(ms/1000);
    /* до 95% идём по ожидаемому времени, последние проценты — когда ответ придёт */
    const pct = Math.min(95, Math.round(100 * (1 - Math.exp(-ms / (EXP * 0.55)))));
    ring.style.strokeDasharray = LEN;
    ring.style.strokeDashoffset = LEN * (1 - pct/100);
    const pe = document.getElementById('wtPct'); if(pe) pe.textContent = pct + '%';
    const se = document.getElementById('wtWaitS');
    if(se) se.textContent = sec < 45 ? ('идёт '+sec+' секунд · обычно 20–40')
                                     : ('идёт '+sec+' секунд · дольше обычного, ещё жду');
    const st = document.getElementById('wtStage');
    if(st) st.textContent = STAGES[Math.min(STAGES.length-1, Math.floor(pct/20))];
  }, 200);
  const fill100 = ()=>{
    const ring = document.getElementById('wtRing'), pe = document.getElementById('wtPct');
    if(ring) ring.style.strokeDashoffset = 0;
    if(pe) pe.textContent = '100%';
  };

  const S2 = window.S || {};
  /* что уже висит в шкафу — образ собираем в первую очередь из этого */
  let WD = [];
  try{ WD = (JSON.parse(localStorage.getItem('looka_wardrobe')||'null')||{}).items || []; }catch(e){}
  /* вещи в стирке на время выпадают из подбора */
  const washNow = (window.washList ? washList() : []).map(x=>x.n.toLowerCase());
  if(washNow.length) WD = WD.filter(it=>!washNow.includes(String(it.name||'').toLowerCase()));
  /* прогноз нужен прямо сейчас — иначе фильтр ниже увидит пустоту и пропустит косуху в мороз */
  try{ if(window.wtWx) await wtWx(); }catch(e){}
  /* По-настоящему холодная погода: тонкий верх и лёгкие брюки не должны даже попадать в подбор.
     Фильтруем ДО отправки — иначе ИИ всё равно их возьмёт, как бы мы его ни просили. */
  let coldOut = [];
  {
    const feelNow = (()=>{ const o = window.WX_LAST_OBJ;
      if(!o || typeof o.t !== 'number') return null;
      return (typeof o.f === 'number') ? o.f : o.t; })();
    if(feelNow !== null && feelNow < 5){
      const THIN = /косух|джинсовк|бомбер|ветровк|анорак|плащ|тренч(?!ков)|брюки классическ|классические брюки|льнян|\bлён\b|шифон|сетчат|прозрачн/i;
      const keep = WD.filter(it=>!THIN.test(String(it.name||'')+' '+String(it.cat||'')));
      /* если после отсева одеть почти не во что — оставляем всё и честно предупредим */
      if(keep.length >= 4 && keep.length >= Math.ceil(WD.length * 0.4)){
        coldOut = WD.filter(it=>THIN.test(String(it.name||'')+' '+String(it.cat||'')));
        WD = keep;
      }
    }
  }
  const fromWd = WD.length >= 4;
  /* Название, цвет и категорию разносим по полям: раньше они шли через запятую, и ИИ
     копировал строку целиком — в образе появлялось «Костюм, чёрный, Платье». */
  const wdList = WD.slice(0, 60).map(it=>{
    const extra = [it.color ? ('цвет: '+it.color) : '', it.cat ? ('это '+String(it.cat).toLowerCase()) : '']
      .filter(Boolean).join('; ');
    return '- ' + it.name + (extra ? ('  [' + extra + ']') : '');
  }).join('\n');
  /* вещи, которые клиентка хочет надеть сегодня: образ собирается вокруг них */
  const pickItems = (window.pickNames ? pickNames() : []);
  const pickTxt = pickItems.map(it=>[it.name, it.color, it.cat].filter(Boolean).join(', '));
  const pickRule = pickTxt.length
    ? ('\nКЛИЕНТКА ХОЧЕТ НАДЕТЬ СЕГОДНЯ ИМЕННО ЭТО:\n' + pickTxt.map(x=>'- '+x).join('\n') + '\n'+
       'Это главное условие. КАЖДЫЙ из трёх образов обязан включать ' +
       (pickTxt.length===1 ? 'эту вещь' : 'эти вещи') + ', название переписывай точно. '+
       'Остальное подбирай вокруг — так, чтобы по погоде было можно и чтобы три образа всё равно вышли разными. '+
       'Если с какой-то из этих вещей образ по погоде не собрать, НЕ ЗАМЕНЯЙ её молча: собери как получится и честно напиши об этом в note.\n')
    : '';
  /* погода за окном: без неё образ может оказаться не по сезону */
  try{ if(window.wtWx) await wtWx(); }catch(e){}
  const wxNow = (()=>{
    const o = window.WX_LAST_OBJ;
    if(o && typeof o.t === 'number'){
      const f = (typeof o.f === 'number') ? o.f : o.t;          /* ощущается как */
      const diff = Math.abs(f - o.t) >= 2;
      return { city:o.city||'', t:o.t, f, wind:o.wind||0, w:o.w||'',
        txt:(o.city?o.city+', ':'')+(o.t>0?'+':'')+o.t+'°'
            + (diff ? ', ощущается как '+(f>0?'+':'')+f+'°' : '')
            + (o.w?', '+o.w:'')
            + (o.wind>=20?', ветер '+o.wind+' км/ч':'') };
    }
    let city = null; try{ city = JSON.parse(localStorage.getItem('looka_city')||'null'); }catch(e){}
    if(window.WX_LAST && city) return { city:city.n, t:null, w:'', txt: city.n+', '+window.WX_LAST };
    if(city) return { city:city.n, t:null, w:'', txt: city.n };
    return null;
  })();
  const OUTER_RE = /пальто|тренч|куртк|пуховик|парк|шуб|дублён|дублен|плащ|анорак|бомбер|косух|ветровк|полупальто|шинел|пончо|кейп/i;
  const OPEN_RE  = /босонож|сандал|шлёпан|шлепан|мюли|вьетнам|слайд/i;
  /* в шкафу «верхней одеждой» часто помечен пиджак или кардиган — на улицу в них не выходят */
  const NOT_OUTER_RE = /пиджак|жакет|блейзер|кардиган|жилет|болеро|худи|свитшот|толстовк|джемпер|свитер|пуловер|водолазк|рубашк|блуз|кофт/i;
  /* По-настоящему тёплый верх. Косуха, джинсовка, бомбер и ветровка — это верхняя одежда,
     но не зимняя: в минус в них мёрзнут, особенно на долгой прогулке. */
  const WARM_RE  = /пухов|шуб|дублён|дублен|парк|аляск|пальто|полупальто|шинел|утеплённ|утеплен|стёган|стеган|зимн|термо|флис|овчин|шерстян/i;
  const THIN_RE  = /косух|джинсовк|ветровк|бомбер|анорак|плащ|тренч|кожан/i;
  const HAT_RE   = /шапк|берет|ушанк|капюшон|балаклав|бини|платок|шарф|снуд|перчатк|варежк|митенк/i;
  /* Платье и комбинезон закрывают и верх, и низ: второй верх рядом с ними — ошибка подбора.
     Спортивный костюм сюда не включён: лонгслив под олимпийку — нормальный слой в холод. */
  const ONEPIECE_RE = /платье|сарафан|комбинезон|боди(?!\s*лосьон)/i;
  const TOPPIECE_RE = /лонгслив|футболк|свитер|джемпер|пуловер|водолазк|рубашк|блуз|топ\b|худи|свитшот|толстовк|кофт/i;
  const WARMSHOE_RE = /угг|дутик|сапог|ботин|берц|челси|тимберленд|зимн|утеплённ|утеплен|мартинс|хайкинг|треккинг/i;
  const isOuter = it => !NOT_OUTER_RE.test(String(it.name||''))
                     && (String(it.cat||'') === 'Верхняя одежда' || OUTER_RE.test(String(it.name||'')));
  const wdOuter  = WD.filter(isOuter);
  const wxFeel = (wxNow && typeof wxNow.f === 'number') ? wxNow.f : (wxNow && typeof wxNow.t === 'number' ? wxNow.t : null);
  const needOuter = wxFeel !== null && wxFeel < 16;
  const needClosed = wxFeel !== null && wxFeel < 12;
  const windy = !!(wxNow && wxNow.wind >= 20);

  const wxRule = wxFeel !== null
    ? ('ПОГОДА СЕЙЧАС: '+wxNow.txt+' — это улица, а не помещение. '+
       'ОДЕВАЙ ПО ОЩУЩАЕМОЙ ТЕМПЕРАТУРЕ ('+(wxFeel>0?'+':'')+wxFeel+'°), А НЕ ПО ГРАДУСНИКУ: ветер и влажность забирают несколько градусов, и в тонкой куртке при такой погоде холодно. '+
       (windy ? 'Ветрено: нужен плотный, непродуваемый верхний слой — тонкая кожанка и вязаное пальто ветер пропускают. ' : '')+
       (wxFeel >= 23 ? 'Жарко: лёгкие ткани, открытые модели, никаких слоёв и верхней одежды.'
        : wxFeel >= 16 ? 'Тепло: верхняя одежда не нужна, достаточно лёгкого жакета или кардигана.'
        : wxFeel >= 6  ? 'ПРОХЛАДНО. В КАЖДОМ образе ОБЯЗАТЕЛЬНА верхняя одежда: пальто, тренч, плащ, куртка или бомбер. '+
                          'Пиджак, жакет, кардиган и жилет верхней одеждой НЕ СЧИТАЮТСЯ — в них на улицу при такой температуре не выходят. '+
                          'Обувь закрытая: никаких босоножек, сандалий и мюлей.'
        : wxFeel >= -5 ? 'ХОЛОДНО. В КАЖДОМ образе ОБЯЗАТЕЛЬНА ТЁПЛАЯ верхняя одежда: пуховик, утеплённая куртка, зимнее или шерстяное пальто, парка. '+
                          'НЕ СЧИТАЮТСЯ тёплыми: кожаная косуха, джинсовка, бомбер, ветровка, тонкий тренч и плащ — в них при минусе мёрзнут. '+
                          'Пиджак и кардиган тем более. Обувь закрытая и утеплённая: ботинки, сапоги, угги. '+
                          'Хлопковый спортивный костюм как единственный слой под курткой не греет — нужен свитер, флис или шерсть. '+
                          'Добавь шапку и перчатки или шарф.'
        : 'МОРОЗ. Обязателен пуховик, шуба или зимнее пальто, утеплённая зимняя обувь, шапка, перчатки и шарф. '+
          'Косуха, джинсовка, бомбер, плащ и тренч исключены полностью. Тонкие ткани и открытая обувь тоже.')+
       (needOuter
          ? (wdOuter.length
              ? ('\nВЕРХНЯЯ ОДЕЖДА, КОТОРАЯ ЕСТЬ В ЕЁ ШКАФУ: '+wdOuter.map(x=>x.name+(x.color?', '+x.color:'')).join('; ')+
                 '. Бери верхний слой ИЗ ЭТОГО СПИСКА и ставь его первым пунктом образа.')
              : '\nВ ШКАФУ НЕТ ВЕРХНЕЙ ОДЕЖДЫ. Поставь её недостающей вещью (поле add) в КАЖДОМ образе и напиши об этом в note.')
          : '')+
       (wxFeel < 6
          ? '\nПРО ЧЕСТНОСТЬ: не пиши, что образ «спасает от холода» или «согреет», если в нём нет по-настоящему тёплого слоя. '
            + 'Лучше честно сказать, чего не хватает, чем выдать холодный образ за тёплый.'
          : '')+
       '\n')
    : (wxNow ? ('ГОРОД КЛИЕНТКИ: '+wxNow.txt+'. Учитывай типичную погоду этого места и текущий сезон.\n') : '');
  /* если анкету проходили в прошлый раз, window.S мог ещё не загрузиться — берём из профиля */
  const PR = (()=>{ try{ return JSON.parse(localStorage.getItem('looka_profile')||'{}')||{}; }catch(e){ return {}; } })();
  ['figure','height','clothSize','shoeSize','hair','eyes','skin','budget','gender'].forEach(k=>{ if(!S2[k] && PR[k]) S2[k]=PR[k]; });
  const me = ['Клиентка:', S2.gender||'женщина',
    S2.figure?('тип фигуры '+S2.figure):null,
    S2.height?('рост '+S2.height):null,
    S2.clothSize?('размер одежды RU '+S2.clothSize):null,
    S2.shoeSize?('размер обуви '+S2.shoeSize):null,
    S2.hair?('волосы '+S2.hair):null, S2.eyes?('глаза '+S2.eyes):null, S2.skin?('кожа '+S2.skin):null,
    S2.budget?('бюджет '+S2.budget):null,
    (window.currentSeason&&currentSeason())?('сезон '+currentSeason()):null
  ].filter(Boolean).join(', ');

  /* Раньше сюда уходили только физические данные: ИИ знал размер, но не знал вкус и палитру —
     и собирал «вообще правильные», но чужие образы. Теперь добавляем Стиль-ДНК и цветотип. */
  const dna = (window.dnaSummary && dnaSummary()) ? ('ЕЁ СТИЛЬ-ДНК (это её вкус, опирайся на него): ' + dnaSummary() + '\n') : '';
  const colr = (()=>{
    try{
      const C  = JSON.parse(localStorage.getItem('looka_color')||'null');
      const CS = JSON.parse(localStorage.getItem('looka_cs')||'null');
      /* результат цветотипа сохраняется в looka_cs; looka_color — это ответы анкеты */
      const seas = (CS && CS.season) || (C && C.season) || null;
      const P = (window.PAL && PAL()) || null;
      const bits = [];
      if(seas) bits.push('цветотип «'+seas+'»');
      if(P && P.accents && P.accents.length) bits.push('её цвета: '+P.accents.slice(0,4).join(', '));
      if(P && P.neutrals && P.neutrals.length) bits.push('нейтральная база: '+P.neutrals.slice(0,3).join(', '));
      return bits.length ? ('ЦВЕТ: '+bits.join('; ')+'. Цвета вне этого списка у лица не ставь.\n') : '';
    }catch(e){ return ''; }
  })();
  const life = (window.lifeText && lifeText()) ? (lifeText() + '\n') : '';
  /* честно считаем, чего не хватает — чтобы сказать об этом ей, а не выдумывать за неё */
  const gaps = [];
  const figure = S2.figure || (()=>{ try{ return (JSON.parse(localStorage.getItem('looka_profile')||'{}')||{}).figure||null; }catch(e){ return null; } })();
  if(!figure) gaps.push(['тип фигуры','openProfile()']);
  if(!dna) gaps.push(['Стиль-ДНК','openDna()']);
  if(!colr) gaps.push(['цветотип','openColor()']);
  W.gaps = gaps;

  const gentle = SOFT_KEYS.includes(key);
  const rules = gentle
    ? 'ВАЖНО: это запрос из состояния усталости или подавленности. Не бодри, не воспитывай, не предлагай «выйти из зоны комфорта», не обещай, что одежда улучшит настроение. Цель — меньше решений и физический комфорт. Никаких комментариев о весе, теле и внешности.'
    : 'Никаких комментариев о весе, теле и фигуре как о недостатке — только про крой и пропорции. Не обещай чужих реакций, говори о том, как вещь работает.';

  /* без этого нейросеть тянет в «правильную» классику, которая выглядит старомодно */
  const fresh = gentle ? '' : 'АКТУАЛЬНОСТЬ: образы современные, модные в этом сезоне, вещи выглядят дороже своей цены — благородные фактуры, хорошая посадка, интересная обувь и сумка. Никакой старомодности, «офиса из нулевых» и образов, которые носила бы её бабушка. Если вещь можно назвать по-модному точнее (сапоги-чулки, кожаный тренч, юбка-слип, брюки-палаццо) — так и называй, и поисковый запрос q делай таким же точным.\n';
  const prompt = fromWd
    ? ('Ты — опытный стилист. '+me+'.\n'+
       'Запрос клиентки: «'+m[2]+'» — '+m[3]+'.\n'+
       'Подход: '+m[5]+'\n'+fresh+dna+colr+life+wxRule+rules+'\n'+(window.nopeRule?nopeRule():'')+
       'ВОТ ЧТО УЖЕ ЕСТЬ В ЕЁ ШКАФУ:\n'+wdList+'\n'+pickRule+
       (coldOut.length
         ? ('\nЭТИ ВЕЩИ СЕГОДНЯ НЕ ПРЕДЛАГАТЬ — для такой погоды они холодные: '+
            coldOut.map(x=>x.name).join('; ')+'. Не называй их и не придумывай им замену того же типа.\n')
         : '')+'\n'+
       'В списке выше название вещи стоит ПЕРЕД квадратными скобками, а в скобках — её цвет и категория. '+
       'В поле own пиши ТОЛЬКО НАЗВАНИЕ, без цвета и без категории: «Спортивный костюм из хлопка», а не «Спортивный костюм из хлопка, чёрный, Платье».\n'+
       'Собери ТРИ образа ПРЕИМУЩЕСТВЕННО ИЗ ЭТИХ ВЕЩЕЙ. Названия переписывай ТОЧНО так, как они указаны до скобок.\n'+
       'КОМПЛЕКТ ЗАКРЫВАЕТ И ВЕРХ, И НИЗ. Спортивный костюм, платье, комбинезон и двойка — это уже целый образ: '+
       'не добавляй к ним второй верх (лонгслив, свитер, рубашку) и второй низ. '+
       'Верхняя одежда, обувь и аксессуары к комплекту добавляются, а вторая футболка под костюм — нет.\n'+
       'ЭТО ДОЛЖНЫ БЫТЬ ТРИ ОБРАЗА ПОД РАЗНЫЕ ЗАНЯТИЯ ДНЯ, А НЕ ТРИ ПЕРЕСТАНОВКИ ОДНОГО И ТОГО ЖЕ. '+
       'Она ещё не решила, как пройдёт день, поэтому дай ей выбор. Строго по одному образу каждого типа, в этом порядке:\n'+
       '1) dir="по делам" — работа, встречи, учёба, город по делам. Собранный вид.\n'+
       '2) dir="прогулка" — кофе, подруга, магазины, кино. Удобно и красиво, без офисности.\n'+
       '3) dir="актив" — спорт, долгая ходьба, активный день. Если спортивной одежды в шкафу нет, честно скажи об этом в why и собери самый удобный вариант из того, что есть. '+
       'ЭТО САМЫЙ ТРЕБОВАТЕЛЬНЫЙ ОБРАЗ ПО ПОГОДЕ: на улице проводят не десять минут, а час и больше, поэтому слой должен быть по-настоящему тёплым и непродуваемым, обувь — утеплённой и устойчивой, а шапка и перчатки обязательны в минус. Красота здесь уступает тому, чтобы человек не замёрз.\n'+
       'В поле where пиши коротко, куда именно: «встреча», «кофе с подругой», «зал», «долгая прогулка».\n'+
       'ОБУВЬ И ВЕРХНИЙ СЛОЙ В ТРЁХ ОБРАЗАХ ДОЛЖНЫ БЫТЬ РАЗНЫМИ, если в шкафу есть из чего выбрать. '+
       'В поле why объясни выбор ОДНОЙ фразой и, если уместно, скажи, чем этот вариант отличается от предыдущего. '+
       'Если для запроса в шкафу чего-то не хватает — добавь не больше одной недостающей вещи на образ и объясни, что именно она меняет. '+
       'Если из её вещей этот запрос не собрать совсем — честно скажи об этом в поле note.\n'+
       'Ответь ТОЛЬКО валидным JSON без markdown:\n'+
       '{"intro":"одна фраза о том, как этот образ работает","note":"пустая строка или честное замечание","looks":[{"t":"короткое название","dir":"строгий","where":"куда надеть","own":["точное название вещи из шкафа"],"add":{"n":"чего не хватает","q":"поисковый запрос","p":"цена ₽"},"why":"почему именно так"}]}\n'+
       'Поле add можно опустить, если всё собралось из своих вещей. По-русски, на «вы».\n'+
       'ПИШИ КОРОТКО, это важнее красоты: intro — до 90 знаков, t — до 40, where — до 30, why — до 100, note — до 90. '+
       'В каждом образе не больше 5 вещей. Никаких вступлений, повторов и пояснений вне JSON.')
    : ('Ты — опытный стилист. '+me+'.\n'+
       'Запрос клиентки: «'+m[2]+'» — '+m[3]+'.\n'+
       'Подход: '+m[5]+'\n'+fresh+dna+colr+life+wxRule+rules+'\n'+(window.nopeRule?nopeRule():'')+
       'Собери ТРИ разных варианта образа под этот запрос. Вещи должны реально продаваться на маркетплейсах.\n'+
       'ПИШИ КОРОТКО, это важнее красоты: intro — до 90 знаков, t — до 40, where — до 30, why — до 100, n — до 50. '+
       'Никаких вступлений и пояснений вне JSON.\n'+
       'Ответь ТОЛЬКО валидным JSON без markdown:\n'+
       '{"intro":"одна фраза о том, как этот образ работает","looks":[{"t":"короткое название образа","where":"куда это надеть","items":[{"n":"вещь с цветом и кроем","q":"поисковый запрос","p":"цена ₽"}],"why":"почему именно так — одно-два предложения"}]}\n'+
       'В каждом образе 4-5 вещей включая обувь. Цены под её бюджет. По-русски, на «вы».');

  const ac = (typeof AbortController!=='undefined') ? new AbortController() : null;
  W.ac = ac;
  const bell = setTimeout(()=>{ if(ac) try{ ac.abort(); }catch(e){} }, 75000);
  try{
    const r = await aiFetch({ body: JSON.stringify({ model:'claude-sonnet-4-6', max_tokens:1600, messages:[{role:'user', content:prompt}] }), signal: ac ? ac.signal : undefined });
    let j;
    try{ j = await r.json(); }
    catch(e){ throw new Error('сервер вернул не ответ, а страницу (код '+r.status+')'); }
    if(j.error){
      const E = j.error;
      const txt = typeof E === 'string' ? E : (E.message || E.type || JSON.stringify(E).slice(0,200));
      throw new Error('сервер ответил: ' + txt);
    }
    if(!r.ok) throw new Error('сервер ответил кодом ' + r.status);
    if(!(j.content||[]).length) throw new Error('ответ пришёл пустым');
    const t = (j.content||[]).filter(c=>c.type==='text').map(c=>c.text).join('').replace(/```json|```/g,'').trim();
    let d;
    try{ d = safeJson(t); }
    catch(e2){ throw new Error('ответ пришёл обрезанным — нажмите «попробовать ещё раз»'); }
    /* выбрасываем образ, который не успел дописаться */
    d.looks = (d.looks||[]).filter(L => L && L.t && ((L.own||[]).length || (L.items||[]).length));
    if(!d.looks.length) throw new Error('ответ пришёл обрезанным — нажмите «попробовать ещё раз»');
    if(j.truncated) d.note = (d.note ? d.note + ' ' : '') + 'Показываю то, что успело прийти: ответ оказался длиннее лимита.';
    /* последняя проверка: в прохладу образ без верхней одежды — это не образ */
    if(!needOuter && pickTxt.length){
      d.looks.forEach(L=>{
        const all = ((L.own||[]).join(' ') + ' ' + ((L.add&&L.add.n)||'') + ' ' + (L.items||[]).map(i=>i.n).join(' ')).toLowerCase();
        L._missPick = pickItems.filter(it=>all.indexOf(String(it.name||'').toLowerCase()) < 0)
                               .map(it=>it.name).filter(Boolean);
      });
    }
    if(needOuter){
      d.looks.forEach(L=>{
        const all = ((L.own||[]).join(' ') + ' ' + ((L.add&&L.add.n)||'') + ' ' + (L.items||[]).map(i=>i.n).join(' '));
        L._noOuter = !OUTER_RE.test(all.replace(NOT_OUTER_RE, ' '));
        L._openShoe = needClosed && OPEN_RE.test(all);
        /* платье и комбинезон не носят поверх второго верха */
        {
          const names = ((L.own||[]).concat((L.items||[]).map(i=>i.n), [(L.add&&L.add.n)||''])).filter(Boolean);
          const one = names.filter(n=>ONEPIECE_RE.test(n));
          const top = names.filter(n=>TOPPIECE_RE.test(n) && !ONEPIECE_RE.test(n));
          if(one.length && top.length) L._clash = [one[0], top[0]];
        }
        /* проверяем, что пожелание учли: ИИ иногда «забывает» заданную вещь */
        if(pickTxt.length){
          const low = all.toLowerCase();
          L._missPick = pickItems.filter(it=>low.indexOf(String(it.name||'').toLowerCase()) < 0)
                                 .map(it=>it.name).filter(Boolean);
        }
        /* в минус мало просто «куртки»: косуха и бомбер зимой не греют */
        if(wxFeel !== null && wxFeel < 5 && !L._noOuter){
          L._notWarm  = !WARM_RE.test(all) && THIN_RE.test(all);
          L._noHat    = !HAT_RE.test(all);
          L._coldShoe = !WARMSHOE_RE.test(all);
        }
      });
    }
    W.busy = false; W.last = d.looks || []; renderWant();
    const sb = it => (window.shopButtons ? shopButtons({ n: it.n, q: it.q || it.n }) : '');
    const _wtOut = outEl() || {};
    _wtOut.innerHTML =
      (d.intro?`<p class="lead" style="margin:4px 0 16px;max-width:72ch">${esc(d.intro)}</p>`:'') +
      (window.pickBar?pickBar():'') +
      `<div class="wt-tags">${fromWd?`<span class="wt-src">◍ из вашего гардероба · ${WD.length} ${WD.length%10===1&&WD.length%100!==11?'вещь':'вещей'}</span>`:''}${wxNow?`<span class="wt-wx">☀ по погоде · ${esc(wxNow.txt)}</span>`:''}${(W.gaps||[]).length?`<span class="wt-gap">⚠ без ${W.gaps.map(g=>g[0]).join(' и ')}</span>`:''}</div>` +
      ((W.gaps||[]).length?`<div class="wt-gapbox"><b>Подбор сделан без части ваших данных</b>
        <span>Не хватает: ${W.gaps.map(g=>esc(g[0])).join(', ')}. Без них LOOKA знает ваш размер, но не знает ваш вкус и палитру — образы выходят «правильными вообще», а не вашими.</span>
        <div class="wt-gapb">${W.gaps.map(g=>`<button class="btn ghost" onclick="${g[1]}">${esc(g[0])} — заполнить →</button>`).join('')}</div></div>`:'') +
      (d.note?`<div class="wt-care" style="margin:0 0 14px">${esc(d.note)}</div>`:'') +
      (d.looks||[]).map((L,i)=>`
        <div class="look badv mk-wide" style="margin-bottom:14px"><div class="look-in">
          <div class="wt-head"><span class="wt-no">${i+1}</span><div>
            ${(L.dir||L.where)?`<div class="wt-where">${L.dir?`<b class="wt-dir d${i%3}">${esc(L.dir)}</b>`:''}${L.where?esc(L.where):''}</div>`:''}
            <h3>${esc(L.t||'Образ')}</h3></div></div>
          ${(L.own||[]).length?`<div class="wt-sec"><span>Из вашего гардероба</span><b>${(L.own||[]).length}</b><i></i></div>
          <div class="wt-items">${(L.own||[]).map(n=>{
            const c = wtDot(n), q = wtSplit(n);
            return `<div class="wt-it"><i class="wt-sw" style="${c?('background:'+c):'display:none'}"></i>
              <span class="wt-nm">${esc(q.n)}<em>${esc([q.col, q.cat].filter(Boolean).join(' · '))}</em></span>
              <button class="wt-wash" title="В стирке — пересобрать без неё" aria-label="В стирке" onclick="washAdd('${esc(q.n).replace(/'/g,'&#39;')}')">⌁</button>
              <em class="wt-ok">✓</em></div>`;
          }).join('')}</div>`:''}
          ${L.add&&L.add.n?`<div class="wt-miss">
              <div class="wt-miss-h"><i>+</i><div><b>${esc(wtCap(L.add.n))}</b><span>этого в шкафу нет — без него образ не собрать</span></div>${L.add.p?`<em>${esc(L.add.p)}</em>`:''}</div>
              ${sb(L.add)}</div>`:''}
          ${(L.items||[]).map(it=>`<div class="item"><div class="nm">${esc(it.n)}</div>${it.p?`<div class="pr">${esc(it.p)}</div>`:''}${sb(it)}</div>`).join('')}
          ${window.picBtn?picBtn(L.t, (L.own||[]).map(n=>{ const q = wtSplit(n); return [q.n, q.col].filter(Boolean).join(' '); }).concat(L.add||[], L.items||[])):''}
          ${L._clash?`<div class="wt-warn"><i>!</i><div>
            <b>Похоже на ошибку подбора: ${esc(wtSplit(L._clash[0]).n)} и ${esc(wtSplit(L._clash[1]).n)} в одном образе.</b>
            <span>Платье и комбинезон закрывают и верх, и низ — второй верх к ним не надевают. Если у вещи в гардеробе указана не та категория, поправьте её, и подбор станет точнее.</span>
          </div></div>`:''}
          ${(L._missPick&&L._missPick.length)?`<div class="wt-warn"><i>★</i><div>
            <b>Не получилось вписать: ${esc(L._missPick.join(', '))}.</b>
            <span>С этой вещью образ не сложился — по погоде или по сочетанию. Остальные варианты посмотрите ниже, или снимите отметку в гардеробе.</span>
          </div></div>`:''}
          ${(L._notWarm||L._noHat||L._coldShoe)?`<div class="wt-warn"><i>❄</i><div>
            ${L._notWarm?`<b>Для ${(wxFeel>0?'+':'')+wxFeel}° этот верх холодный.</b><span>Косуха, джинсовка и бомбер — не зимняя одежда: на долгой прогулке в них замерзают. ${(()=>{
              /* две одинаковые «Пальто» давали «пальто или пальто» — отбираем по уникальному названию */
              const warm = wdOuter.filter(x=>/пухов|пальто|парк|шуб|дублён|утеплён|стёган|шерстян/i.test(x.name));
              const seen = new Set(); const uniq = [];
              warm.forEach(x=>{ const k = (String(x.name||'')+'|'+String(x.color||'')).toLowerCase().trim();
                if(k && !seen.has(k)){ seen.add(k); uniq.push(x.color ? (x.name+', '+x.color) : x.name); } });
              return uniq.length ? ('Возьмите из шкафа: '+esc(uniq.slice(0,2).join(' или '))+'.')
                                 : 'Тёплой верхней одежды в гардеробе не нашлось — это первая покупка на сезон.';
            })()}</span>`:''}
            ${L._coldShoe?`<span>Обувь не утеплённая — для такой погоды нужны ботинки или сапоги.</span>`:''}
            ${L._noHat?`<span>Нет шапки и перчаток: на улице ${(wxFeel>0?'+':'')+wxFeel}°, за час прогулки это чувствуется.</span>`:''}
          </div></div>`:''}
          ${(L._noOuter||L._openShoe)?`<div class="wt-warn"><i>!</i><div>
            ${L._noOuter?`<b>На улице ${esc(wxNow?wxNow.txt:'прохладно')}${(wxNow&&typeof wxNow.f==='number'&&typeof wxNow.t==='number'&&wxNow.f<wxNow.t-1)?' — по ощущениям это '+((wxNow.f>0?'+':'')+wxNow.f)+'°':''} — без верхней одежды не выходите.</b>
              <span>${wdOuter.length?('Накиньте сверху: '+esc(wdOuter.slice(0,3).map(x=>x.name).join(' · '))):'В гардеробе нет верхней одежды на эту погоду — её стоит добавить.'}</span>`:''}
            ${L._openShoe?`<span>Обувь в этом образе открытая — для такой температуры замените на закрытую.</span>`:''}
          </div></div>`:''}
          ${L.why?`<div class="tip" style="margin-top:10px">${esc(L.why)}</div>`:''}
          <div class="wt-fb" id="wtFb${i}"><span class="wt-fbk">Как вам?</span><button class="wt-nope" onclick="nopeOpen(${i})"><i>✕</i>Не моё</button></div>
        </div></div>`).join('') +
      (HEAVY.includes(key)
        ? `<div class="wt-care" id="wtCare"><b>И ещё одно.</b> Одежда не лечит настроение — она просто может перестать мешать. Если тяжело не первый день и не первую неделю, об этом стоит сказать тому, кому вы доверяете, или специалисту. Это не слабость и не повод стесняться.</div>`
        : '');
    /* запоминаем готовый результат — вернёмся к нему кнопкой после ухода на другую страницу */
    if(_wtOut.innerHTML) wtSave(key, _wtOut.innerHTML);
    renderWant();
    fill100(); clearInterval(tick); clearTimeout(bell); W.ac = null;
    try{ const _o=outEl(); if(_o) _o.scrollIntoView({behavior:'smooth', block:'start'}); }catch(e){}
  }catch(e){
    clearInterval(tick); clearTimeout(bell);
    W.busy = false; W.ac = null; renderWant();
    if(e && (e.name==='AbortError' || /abort/i.test(e.message||''))){
      const o1 = outEl();
      if(o1) o1.innerHTML = `<div class="wt-err"><b>Сервер не ответил за минуту</b>
        <p>Так бывает, когда воркер просыпается после простоя или запрос режет сеть.</p>
        <p class="sm">Нажмите ещё раз — со второй попытки обычно собирается.</p>
        <button class="btn primary" style="margin-top:12px" onclick="wtPick('${key}')">↻ Попробовать ещё раз</button></div>`;
      if(window.wkVerdict) wkVerdict(o1.querySelector('.wt-err'));
      return;
    }
    const _o = outEl();
    if(_o){
      _o.innerHTML =
      `<div class="wt-err"><b>Не получилось собрать образ</b>
        <p>${esc(e.message)}.</p>
        <button class="btn primary" onclick="wtPick('${esc(key)}')">↻ Попробовать ещё раз</button></div>`;
      if(window.wkVerdict) wkVerdict(_o.querySelector('.wt-err'));
    }
  }
};
/* Собранные образы живут только в разметке: ушла на «Гардероб» — и они пропали,
   а подсвеченная кнопка осталась. Запоминаем результат на сутки и возвращаем по кнопке. */
const WTK = 'looka_want_last';
const wtSave = (key, html)=>{
  try{
    if(html.length > 400000) return;                /* слишком большой — не занимаем хранилище */
    localStorage.setItem(WTK, JSON.stringify({ key, html, ts: Date.now() }));
  }catch(e){}
};
window.wtCached = ()=>{
  try{
    const o = JSON.parse(localStorage.getItem(WTK)||'null');
    if(!o || !o.html) return null;
    if(Date.now() - (o.ts||0) > 86400000) return null;   /* вчерашние образы не предлагаем */
    return o;
  }catch(e){ return null; }
};
window.wtShowCached = ()=>{
  const o = wtCached(); if(!o) return;
  const out = outEl(); if(!out) return;
  W.key = o.key;
  out.innerHTML = o.html;
  renderWant();
  try{ out.scrollIntoView({behavior:'smooth', block:'start'}); }catch(e){}
};
window.wtForget = ()=>{ try{ localStorage.removeItem(WTK); }catch(e){} W.key = null; const o = outEl(); if(o) o.innerHTML=''; renderWant(); };
window.wtToday = ()=>{
  const n = document.getElementById('nightSec');
  if(!n){ if(window.myToast) myToast('Образы на сегодня появятся после анкеты'); return; }
  if(window.closePage && document.body.classList.contains('subpage')) closePage();
  setTimeout(()=>{ if(window.glide) glide(n, 110, 800); else n.scrollIntoView({behavior:'smooth'}); }, 320);
};

window.wtReset = ()=>{
  if(W.ac){ try{ W.ac.abort(); }catch(e){} W.ac = null; }
  clearInterval(W.tick); W.tick = null;
  W.key = null; W.busy = false;          /* без этого карточки оставались заблокированными */
  try{ localStorage.removeItem(WTK); }catch(e){}
  renderWant();
  const o = outEl(); if(o) o.innerHTML = '';
};

/* подсветка выбранного запроса в блоке гардероба — без перерисовки результата */
window.wtSyncChips = ()=>{
  document.querySelectorAll('#wtWdBox .wt-chip').forEach(b=>{
    b.classList.toggle('on', W.key === b.dataset.k);
    b.disabled = !!W.busy;
  });
};
window.renderWant = ()=>{
  wtSyncChips();
  const box = document.getElementById('wtBox'); if(!box) return;
  const card = m => `<button class="wt-c ${W.key===m[0]?'on':''}" style="--c:${m[4]}" ${W.busy?'disabled':''} onclick="wtPick('${m[0]}')">
      <i>${m[1]}</i><b>${esc(m[2])}</b><span>${esc(m[3])}</span></button>`;
  const picked = ALL.find(x=>x[0]===W.key);
  /* есть ли уже собранные образы, которых сейчас не видно на экране */
  const cached = (window.wtCached && wtCached()) || null;
  const outNow = outEl();
  const shown  = !!(outNow && outNow.innerHTML.trim());
  const back   = (cached && !shown && !W.busy) ? ALL.find(x=>x[0]===cached.key) : null;
  box.innerHTML = `
    ${picked && (shown || W.busy) ?`<div class="wt-bar"><span class="k">${W.busy?'собираю под запрос':'образы под запрос'}</span><b>${esc(picked[2])}</b>
      <button class="x" onclick="wtReset()">выбрать другое</button></div>`:''}
    ${back?`<div class="wt-back"><div class="wt-back-t"><b>Образы под запрос «${esc(back[2])}» уже собраны</b>
        <span>Вы уходили на другую страницу — результат сохранён.</span></div>
      <div class="wt-back-b"><button class="btn primary" onclick="wtShowCached()">Показать образы</button>
        <button class="btn ghost" onclick="wtToday()">☀ Образы на сегодня</button>
        <button class="btn ghost" onclick="wtForget()">Собрать заново</button></div></div>`:''}
    <div class="wt-group">
      <div class="wt-ttl">Хочу, чтобы увидели</div>
      <p class="wt-note">Здесь образ работает на впечатление: цвет, силуэт и один точный акцент.</p>
      <div class="wt-grid">${LOUD.map(card).join('')}</div>
    </div>
    <div class="wt-group">
      <div class="wt-ttl soft">Хочу, чтобы было легче</div>
      <p class="wt-note">Бывают дни, когда сил нет совсем. Тогда задача другая — не впечатлить, а выйти из дома без борьбы с собой. Эти образы собираются по принципу «меньше решений, мягче ткани, ничего тесного».</p>
      <div class="wt-grid">${SOFT.map(card).join('')}</div>
    </div>
    ${W.busy?'<div class="st-load" style="margin-top:18px"><i></i><i></i><i></i></div>':''}`;
};

window.openWant = ()=>{ if(window.openPage) openPage('wantPage'); setTimeout(renderWant, 60); };

/* ================= «НЕ МОЁ»: образы, которые ей не подошли =================
   Отказ без причины бесполезен — модель просто переставит вещи местами. Поэтому каждый отказ
   сохраняется вместе с причиной и составом, и уходит в следующий запрос как явный запрет. */
const plObraz = n=>{ const a=n%10, b=n%100;
  return (a===1&&b!==11) ? 'образ' : (a>=2&&a<=4&&(b<12||b>14)) ? 'образа' : 'образов'; };
const NOPE_KEY = 'looka_nope';
const NOPE_WHY = [
  ['strict','слишком строго'], ['fem','не женственно'], ['plain','слишком просто'],
  ['color','не мой цвет'], ['item','эту вещь не ношу'], ['mix','вещи не сочетаются']
];
const nopeLoad = ()=>{ try{ const a = JSON.parse(localStorage.getItem(NOPE_KEY)||'[]'); return Array.isArray(a)?a:[]; }catch(e){ return []; } };
const nopeSave = a=>{ try{ localStorage.setItem(NOPE_KEY, JSON.stringify(a.slice(-40))); }catch(e){} };
window.nopeCount = ()=>nopeLoad().length;
window.nopeRule = ()=>{
  const a = nopeLoad(); if(!a.length) return '';
  return '\nЧТО ЕЙ УЖЕ НЕ ПОДОШЛО — НЕ ПОВТОРЯЙ НИ ЭТИ СОЧЕТАНИЯ, НИ ИХ ЛОГИКУ:\n'
    + a.slice(-8).map(x=>'— «'+x.t+'»'+(x.own&&x.own.length?' ('+x.own.join(' + ')+')':'')+' — причина: '+x.r).join('\n')
    + '\nЭто её прямая обратная связь. Меняй подход по существу, а не переставляй те же вещи местами.'
    + (a.filter(x=>x.r==='не женственно').length>=2 ? ' Ей не хватает женственности: мягкая линия, ткань в движении, открытая шея или щиколотка, пояс или запáх, один тёплый акцент у лица.' : '')
    + (a.filter(x=>x.r==='слишком строго').length>=2 ? ' Ей не нужен офисный вид: меньше жакетов и прямых костюмов, больше фактуры и расслабленного силуэта.' : '')
    + '\n';
};
window.nopeOpen = i=>{
  const row = document.getElementById('wtFb'+i); if(!row) return;
  row.innerHTML = '<b>Что именно не так?</b>'
    + NOPE_WHY.map(w=>`<button class="wt-why" onclick="nopeAdd(${i},'${w[1]}')">${w[1]}</button>`).join('')
    + `<button class="wt-why x" onclick="nopeCancel(${i})">отмена</button>`;
};
window.nopeCancel = i=>{
  const row = document.getElementById('wtFb'+i); if(!row) return;
  row.innerHTML = `<button class="wt-nope" onclick="nopeOpen(${i})">✕ Не моё</button>`;
};
window.nopeAdd = (i, why)=>{
  const L = (W.last||[])[i]; if(!L) return;
  const a = nopeLoad();
  a.push({ t:L.t||'образ', own:(L.own||[]).slice(0,5), dir:L.dir||'', r:why, ts:Date.now() });
  nopeSave(a);
  const row = document.getElementById('wtFb'+i);
  if(row) row.innerHTML = '<span class="wt-done">✓ Запомнила: больше так собирать не буду</span>';
  const card = row && row.closest('.look'); if(card) card.classList.add('nope');
  if(window.myToast) myToast('Учту при следующем подборе');
  nopeMem();            /* только счётчик: renderWantWd() стёр бы показанный результат */
};
window.nopeMem = ()=>{
  const el = document.querySelector('#wtWdBox .wt-mem'); const n = nopeCount();
  if(el){
    if(!n) el.remove();
    else el.innerHTML = `✓ Учитываю ${n} ${plObraz(n)}, которые вы отметили как «не моё» · <a href="#" onclick="event.preventDefault();nopeClear()">сбросить</a>`;
  } else if(n && window.renderWantWd && !document.getElementById('wtWdOut').innerHTML.trim()){ renderWantWd(); }
};
window.nopeClear = ()=>{
  try{ localStorage.removeItem(NOPE_KEY); }catch(e){}
  if(window.myToast) myToast('Список «не моё» очищен');
  nopeMem();
  document.querySelectorAll('#wtWdOut .look.nope').forEach(c=>{
    c.classList.remove('nope');
    const row = c.querySelector('.wt-fb'); const i = row ? row.id.replace('wtFb','') : null;
    if(row && i!==null) row.innerHTML = `<button class="wt-nope" onclick="nopeOpen(${i})">✕ Не моё</button>`;
  });
};

/* погода нужна здесь, а не только в попапе «образ дня»: тянем сами и кладём в общий WX_LAST_OBJ */
window.wtWx = async ()=>{
  const o = window.WX_LAST_OBJ;
  if(o && typeof o.t === 'number') return o;
  let c = null; try{ c = JSON.parse(localStorage.getItem('looka_city')||'null'); }catch(e){}
  if(!c || c.lat == null || c.lon == null) return null;
  try{
    /* через wxGet: он сам выберет путь — напрямую или через воркер, если провайдер режет сервис */
    const _u = 'https://api.open-meteo.com/v1/forecast?latitude='+c.lat+'&longitude='+c.lon+'&current=temperature_2m,apparent_temperature,wind_speed_10m,weather_code&timezone=auto';
    const j = window.wxGet ? await wxGet(_u) : await (await fetch(_u)).json();
    const t = Math.round(j.current.temperature_2m), k = j.current.weather_code;
    /* одеваются по ОЩУЩАЕМОЙ температуре: +11 при ветре ощущается как +4, и в кожанке холодно */
    const f = (typeof j.current.apparent_temperature === 'number') ? Math.round(j.current.apparent_temperature) : t;
    const wind = Math.round(j.current.wind_speed_10m || 0);
    const w = k<=1?'ясно': k<=3?'облачно': k<=48?'туман': k<=57?'морось': k<=67?'дождь': k<=77?'снег': k<=82?'ливень': k<=86?'снегопад':'гроза';
    window.WX_LAST_OBJ = { t, f, wind, w, city:c.n };
    window.WX_LAST = (t>0?'+':'') + t + '° ' + w;
    return window.WX_LAST_OBJ;
  }catch(e){ return null; }
};

/* короткий блок в «Моём гардеробе»: выбрала запрос — образ собрался тут же, из своих вещей */
window.renderWantWd = ()=>{
  const box = document.getElementById('wtWdBox'); if(!box) return;
  if(!(window.WX_LAST_OBJ && typeof window.WX_LAST_OBJ.t === 'number') && window.wtWx && !W.busy){
    wtWx().then(o=>{ if(o && !W.busy) renderWantWd(); });
  }
  let n = 0; try{ n = ((JSON.parse(localStorage.getItem('looka_wardrobe')||'null')||{}).items||[]).length; }catch(e){}
  /* погода больше не отдельная функция — просто строка под заголовком */
  const nope = window.nopeCount ? nopeCount() : 0;
  let wxl = ''; try{ const o = window.WX_LAST_OBJ;
    if(o && typeof o.t === 'number') wxl = (o.city?o.city+', ':'') + (o.t>0?'+':'') + Math.round(o.t) + '°' + (o.w?', '+o.w:'');
  }catch(e){}
  /* город уже выбран (его показывают часы в шапке) — не писать «город не указан» */
  if(!wxl){ try{ const c = JSON.parse(localStorage.getItem('looka_city')||'null');
    if(c && c.n){
      wxl = c.n + (typeof c.temp === 'number' ? ', ' + (c.temp>0?'+':'') + Math.round(c.temp) + '°' : '');
      if(window.wtWx) setTimeout(()=>{ wtWx().then(()=>{ if(window.renderWardrobe) renderWardrobe(); }).catch(()=>{}); }, 50);
    }
  }catch(e){} }
  const chip = m => `<button class="wt-chip ${W.key===m[0]?'on':''}" data-k="${m[0]}" style="--c:${m[4]}"
      ${W.busy?'disabled':''} onclick="wtFromWd('${m[0]}')"><i>${m[1]}</i>${esc(m[2])}</button>`;
  /* блёстки как в темах переписки: 30 искр по сетке, без случайных прыжков при перерисовке */
  let spk = '';
  for(let i=0;i<30;i++){
    const x=(i*37%97)+1, y=(i*53%93)+2, sz=2+(i%4);
    spk += `<i style="left:${x}%;top:${y}%;width:${sz+1}px;height:${sz+1}px;--d:${(3.2+(i%5)*.7).toFixed(1)}s;--dl:${(i*.19).toFixed(2)}s"></i>`;
  }
  box.innerHTML = `
    <div class="look badv mk-wide wt-glam"><div class="wt-glit">${spk}</div><div class="look-in">
      <div class="cs-k">ОБРАЗ ПОД НАСТРОЕНИЕ · ИЗ ВАШИХ ВЕЩЕЙ</div>
      <h3>Какой вы хотите быть сегодня?</h3>
      ${(window.washBar?washBar():'')}
      <div class="wt-tags" style="margin:8px 0 2px">${wxl
        ? `<span class="wt-wx">☀ ${esc(wxl)} · учитываю сама</span><button class="btn ghost wt-geo" onclick="openRegion()">Сменить город</button>`
        : `<span class="wt-wx nocity">☀ город не указан — образ собирается без погоды</span><button class="btn ghost wt-geo" onclick="wdGeo()">Определить город</button>`}</div>
      <p class="tip" style="margin:4px 0 12px">${n>=4
        ? 'Нажмите — и LOOKA соберёт образ из того, что уже висит в шкафу, с поправкой на погоду за окном. Если чего-то не хватает, скажет, какой одной вещи.'
        : 'Добавьте в гардероб хотя бы четыре вещи — и образы начнут собираться из них, а не из магазина.'}</p>
      <div class="wt-chips">${LOUD.map(chip).join('')}</div>
      <div class="wt-chips soft">${SOFT.map(chip).join('')}</div>
      ${nope?`<div class="wt-mem">✓ Учитываю ${nope} ${plObraz(nope)}, которые вы отметили как «не моё» · <a href="#" onclick="event.preventDefault();nopeClear()">сбросить</a></div>`:''}
      <div id="wtWdOut" style="margin-top:14px"></div>
    </div></div>`;
};
window.wtFromWd = key=>{
  W.outId = 'wtWdOut';                       /* пишем результат в блок гардероба */
  const host = document.getElementById('wtWdOut');
  if(host) host.innerHTML = '';
  wtPick(key);
};
const _openWant0 = window.openWant;
window.openWant = ()=>{ W.outId = 'wtOut'; _openWant0(); };
/* Страница открывается не только кнопкой: после обновления, по ссылке #wantPage, кнопкой «назад».
   Форма рисуется вручную — без этого виден только заголовок, а дальше сразу подвал. */
(function(){
  const draw = ()=>{ const b = document.getElementById('wtBox'); if(b && !b.children.length){ W.outId = 'wtOut'; try{ renderWant(); }catch(e){} } };
  const isOn = ()=>{ const p = document.getElementById('wantPage'); return !!(p && p.classList.contains('active-page')); };
  const orig = window.openPage;
  if(typeof orig === 'function') window.openPage = function(id){ const r = orig.apply(this, arguments); if(id === 'wantPage') setTimeout(draw, 60); return r; };
  const byHash = ()=>{ if(/^#wantPage/.test(location.hash || '')) setTimeout(draw, 60); };
  window.addEventListener('hashchange', byHash); window.addEventListener('popstate', ()=>setTimeout(()=>{ if(isOn()) draw(); }, 200));
  byHash();
  [700, 1800].forEach(t=>setTimeout(()=>{ if(isOn()) draw(); }, t));
})();

function mount(){
  if(document.getElementById('wantPage')) return;
  const host = document.getElementById('clubPage') || document.getElementById('askPage') || document.querySelector('.pageview');
  if(!host) return;
  const sec = document.createElement('section');
  sec.className = 'sec pageview'; sec.id = 'wantPage';
  sec.innerHTML = `
    <button class="btn ghost pg-back" onclick="closePage()">← Вернуться на главную</button>
    <div class="mk-hero"><i class="pg-spark a">✦</i><i class="pg-spark b">✦</i><i class="pg-spark c">✧</i>
      <div class="eyebrow">образ под настроение · от «королевой» до «нет сил»</div>
      <h2 class="big">Хочу выглядеть <span class="holo">сегодня вот так</span></h2>
      <p class="lead">Не «что надеть», а <b>зачем</b>. Скажите, какой вы хотите быть сегодня — остальное соберётся под вашу фигуру, цветотип и бюджет. И да, «никакой» — это тоже ответ, под него здесь есть отдельные образы.</p>
    </div>
    <div id="wtBox"></div>
    <div id="wtOut" style="margin-top:18px"></div>`;
  host.parentNode.insertBefore(sec, host.nextSibling);
  /* ссылка в меню «Гардероб» */
  const dd = document.querySelector('header #navDDw');
  if(dd && !dd.querySelector('[data-want]')){
    const b = document.createElement('button');
    b.dataset.want = '1';
    b.innerHTML = '<i>☼</i>Хочу выглядеть…<em>образ под настроение</em>';
    b.onclick = ()=>openWant();
    dd.insertBefore(b, dd.firstChild);
  }
  /* и в подвал */
  document.querySelectorAll('footer .f-grid > div').forEach(col=>{
    const h = col.querySelector('b');
    if(h && /каждый день/i.test(h.textContent) && !col.querySelector('[data-want]')){
      const a = document.createElement('a'); a.href='#want'; a.dataset.want='1'; a.textContent='Хочу выглядеть…';
      a.onclick = e=>{ e.preventDefault(); openWant(); };
      col.appendChild(a);
    }
  });
}
if(document.readyState!=='loading') mount(); else document.addEventListener('DOMContentLoaded', mount);
setTimeout(mount, 900);
})();
