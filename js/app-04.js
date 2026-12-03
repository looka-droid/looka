
/* ================= 4. САРАФАН — советы девушек друг другу ================= */
(function(){
'use strict';
const API = ()=>String(typeof LOOKA_API!=='undefined' ? LOOKA_API : (window.LOOKA_API||'')).replace(/\/$/,'');
const tokenOf = ()=>{ try{ return (JSON.parse(localStorage.getItem('looka_session')||'null')||{}).token || null; }catch(e){ return null; } };
const toast = m => (window.myToast ? myToast(m) : 0);
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const ROOMS = [
  ['makeup','Макияж','✶','#FF8AC9','что реально держится и кому идёт'],
  ['hair','Волосы','❈','#C79DF2','уход, цвет, укладка без фена'],
  ['cloth','Одежда','◈','#19C6F7','фасоны, посадка, размеры брендов'],
  ['shops','Магазины','◉','#FFD678','где искать в вашей стране'],
  ['care','Уход','✿','#7CF0B2','кожа, тело, руки, процедуры']
];
const COUNTRIES = [
  ['RU','🇷🇺','Россия'],['KZ','🇰🇿','Казахстан'],['BY','🇧🇾','Беларусь'],['UZ','🇺🇿','Узбекистан'],
  ['AM','🇦🇲','Армения'],['GE','🇬🇪','Грузия'],['AZ','🇦🇿','Азербайджан'],['KG','🇰🇬','Киргизия'],
  ['DE','🇩🇪','Германия'],['PL','🇵🇱','Польша'],['RS','🇷🇸','Сербия'],['CZ','🇨🇿','Чехия'],
  ['ES','🇪🇸','Испания'],['FR','🇫🇷','Франция'],['IT','🇮🇹','Италия'],['GB','🇬🇧','Великобритания'],
  ['NL','🇳🇱','Нидерланды'],['PT','🇵🇹','Португалия'],['CY','🇨🇾','Кипр'],['TR','🇹🇷','Турция'],
  ['AE','🇦🇪','ОАЭ'],['IL','🇮🇱','Израиль'],['TH','🇹🇭','Таиланд'],['VN','🇻🇳','Вьетнам'],
  ['CN','🇨🇳','Китай'],['ID','🇮🇩','Индонезия'],['US','🇺🇸','США'],['CA','🇨🇦','Канада'],
  ['AR','🇦🇷','Аргентина'],['BR','🇧🇷','Бразилия'],['AU','🇦🇺','Австралия'],['XX','🌍','Другая страна']
];
/* где искать в каждой стране — это и есть главное, что меняется от страны к стране */
const SHOPS = {
  RU:'Wildberries, Ozon, Lamoda, Яндекс Маркет · бренды: Love Republic, Zarina, Befree, 12Storeez, Lichi · косметика: Золотое Яблоко, Letu',
  KZ:'Kaspi Магазин, Wildberries.kz, Lamoda.kz · ТРЦ Dostyk Plaza, Mega · косметика: Gold Apple KZ',
  BY:'Wildberries.by, Kufar, 21vek · косметика: Mila, Kravt',
  UZ:'Uzum Market, Wildberries.uz, Lamoda.uz · базары Чорсу и Алайский — для тканей и пошива',
  AM:'Wildberries.am, Shoppy.am · Vernissage — для серебра и ручной работы',
  GE:'Wildberries.ge, Extra.ge · Tbilisi Mall, East Point · рынок Lilo — сток европейских брендов',
  AZ:'Trendyol.az, Umico · Ganjlik Mall, 28 Mall',
  KG:'Wildberries.kg, Дордой — оптовый рынок, откуда одеваются полстраны',
  DE:'Zalando, About You, Otto · офлайн: Zara, H&M, COS, Arket · сток: TK Maxx · винтаж: Humana, Oxfam',
  PL:'Zalando.pl, Answear, Modivo, Vinted · офлайн: Reserved, Mohito, Sinsay · сток: TK Maxx',
  RS:'Zara, Reserved в Delta City · Vinted доходит · местные бренды: Mona, Luna',
  CZ:'Zalando.cz, About You · офлайн: Palladium, OC Chodov · сток: TK Maxx',
  ES:'Zara, Mango, Massimo Dutti — здесь дешевле всего · El Corte Inglés · Vinted · ребахас в январе и июле',
  FR:'Zalando.fr, Vinted, Sézane, Ba&sh · Galeries Lafayette · soldes — январь и июнь, даты назначает государство',
  IT:'Zalando.it, Vinted, Yoox · аутлеты The Mall, Serravalle · saldi — январь и июль',
  GB:'ASOS, Zalando, John Lewis, Marks & Spencer · Vinted, Depop · сток: TK Maxx',
  NL:'Zalando.nl, Wehkamp, Vinted · офлайн: Bijenkorf, De Kleine',
  PT:'Zalando.pt, Zara, Mango · Vinted · аутлет Freeport',
  CY:'Zara, Bershka в Nicosia Mall · доставка Zalando и ASOS · местные бутики в Лимассоле',
  TR:'Trendyol, Hepsiburada, LC Waikiki, Koton · Гранд-базар — для тканей и кожи · пошив на заказ дёшево',
  AE:'Namshi, Ounass, Noon · The Dubai Mall, Mall of the Emirates · Dubai Shopping Festival в январе',
  IL:'Terminal X, Factory 54, Renuar, Castro · ASOS с доставкой · шук Кармель — для базовых вещей',
  TH:'Shopee, Lazada · Chatuchak и Platinum Mall в Бангкоке · пошив на заказ за пару дней',
  VN:'Shopee, Lazada · рынки Бен Тхань и Ан Донг · пошив в Хойане — за сутки',
  CN:'Taobao, Tmall, Xiaohongshu · Poizon для кроссовок · агенты-посредники для доставки',
  ID:'Shopee, Tokopedia, Zalora · Pasar Baru · местный хлопок и батик',
  US:'Nordstrom, Macy\'s, Revolve, Everlane · сток: TJ Maxx, Nordstrom Rack · ThredUp и Poshmark — ресейл',
  CA:'Simons, Aritzia, Hudson\'s Bay · Winners — местный сток · Poshmark Canada',
  AR:'Mercado Libre · Falabella · местные бренды: Rapsodia, Jazmín Chebar · кожа в Буэнос-Айресе дешёвая',
  BR:'Shein BR, Renner, C&A, Riachuelo · Farm Rio — местный бренд с характером',
  AU:'The Iconic, Myer, Country Road · Vinnies и Salvos — винтаж',
  XX:'Расскажите, где ищете вы — ваш совет станет первым в этой комнате'
};
/* стартовые советы — от редакции LOOKA, честно подписаны. Никаких выдуманных клиенток. */
const SEED = {
  makeup:[
    ['Тональный проверяют на шее, а не на кисти','Свет в магазине всегда тёплый и всегда врёт. Нанесите три полоски на границу щеки и шеи и выйдите к окну: нужный тон исчезает, а не «подходит».','тон'],
    ['Стойкость даёт не пудра, а база','Если макияж плывёт к обеду, пудра не спасёт — она только подчеркнёт поры. Работает тонкий слой матирующей базы на Т-зону до тонального и один спрей-фиксатор после.','стойкость'],
    ['Помада держится дольше, если убрать блеск с губ','Промокните губы салфеткой, нанесите первый слой, снова промокните, потом второй. Два тонких слоя живут дольше одного плотного.','губы']
  ],
  hair:[
    ['Кондиционер — только на длину, никогда на корни','Корни жирнятся не от шампуня, а от того, что на них остаётся кондиционер. Отступайте ладонь от кожи головы — и мыть голову придётся реже.','уход'],
    ['Фен сушит не жаром, а слишком близким расстоянием','Держите фен на вытянутой ладони от волос и сушите по направлению роста, сверху вниз. Волос ляжет гладко без утюжка.','укладка'],
    ['Осветление и «холодный блонд» — разные услуги','Оттенок вымывается за 3–5 моек, и это нормально. Закладывайте тонирование в бюджет сразу, иначе через месяц блонд станет жёлтым.','цвет']
  ],
  cloth:[
    ['Размер бренда важнее вашего размера','У каждой марки своя сетка. Смотрите не на букву, а на замеры в сантиметрах в описании — и сравнивайте с вещью, которая уже хорошо сидит.','размеры'],
    ['Плечевой шов решает всё','Если шов съехал с плеча, вещь будет выглядеть чужой, как бы хорошо ни сидела в талии. Это единственное, что почти нельзя исправить у портного.','посадка'],
    ['Ателье дешевле, чем кажется','Подшить брюки или ушить талию стоит меньше, чем вернуть вещь и искать новую. Вещь по фигуре выглядит дороже вещи по размеру.','ателье']
  ],
  shops:[
    ['Отзывы читают с фильтром по вашему росту','На маркетплейсах в отзывах почти всегда пишут рост и размер. Ищите тех, у кого параметры близки к вашим — и смотрите их фото, а не студийные.','маркетплейсы'],
    ['Распродажи в каждой стране свои','В Испании и Франции даты скидок назначает государство, в ОАЭ — фестиваль в январе, в России — ноябрь. Крупные покупки планируют под эти окна.','скидки']
  ],
  care:[
    ['Новое средство вводят по одному','Если начать три новинки разом, при реакции не понять, на что именно. Одно средство — две недели — потом следующее.','правило'],
    ['SPF работает только в нужном количестве','На лицо нужно примерно два пальца продукта. Тонкий слой «для галочки» даёт не заявленную защиту, а малую её часть.','spf']
  ]
};

let CL = { room:'makeup', country:'RU', items:[], loading:false, up:{}, cmt:{}, open:{}, draft:{}, sending:'', reply:{}, pick:'' };
try{ CL.up = JSON.parse(localStorage.getItem('looka_club_up')||'{}'); }catch(e){}
try{ const c = localStorage.getItem('looka_club_c'); if(c) CL.country = c; }catch(e){}

/* страну угадываем один раз: по сохранённому городу, региону или языку браузера */
(function guess(){
  try{ if(localStorage.getItem('looka_club_c')) return; }catch(e){}
  const reg = (()=>{ try{ return localStorage.getItem('looka_region')||''; }catch(e){ return ''; } })();
  const MAP = { ru:'RU', cis:'RU', kz:'KZ', by:'BY', eu:'DE', us:'US', ae:'AE', tr:'TR' };
  if(MAP[reg]) { CL.country = MAP[reg]; return; }
  const loc = (navigator.languages||[navigator.language||'']).join(',');
  const m = loc.match(/-([A-Z]{2})/);
  if(m && COUNTRIES.some(c=>c[0]===m[1])) CL.country = m[1];
  else if(/^ru/i.test(loc)) CL.country = 'RU';
  if(/^ru(-RU)?\b/i.test(navigator.language||'')) CL.country = 'RU';
})();

const cName = k => (COUNTRIES.find(c=>c[0]===k)||['XX','🌍','Другая страна']);
const seedItems = ()=>{
  const base = (SEED[CL.room]||[]).map((t,i)=>({ id:'ed'+CL.room+i, ed:true, name:'Редакция LOOKA', text:'**'+t[0]+'**\n'+t[1], tag:t[2], up:0 }));
  if(CL.room === 'shops'){
    const c = cName(CL.country);
    base.unshift({ id:'edshop_'+CL.country, ed:true, name:'Редакция LOOKA', tag:'где искать', up:0,
      text:'**'+c[1]+' '+c[2]+' — куда смотреть в первую очередь**\n'+(SHOPS[CL.country]||SHOPS.XX) });
  }
  return base;
};
const fmt = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b style="color:#F4F5FA">$1</b>');

/* ---- обсуждения под советами ---- */
/* свой запрос: вспомогательные post/tokenOf живут в другом модуле и сюда не видны */
const cmtPost = async (p, body)=>{
  const h = { 'Content-Type':'application/json' };
  let t = ''; try{ t = (JSON.parse(localStorage.getItem('looka_session')||'null')||{}).token || ''; }catch(e){}
  if(t) h.Authorization = 'Bearer ' + t;
  const r = await fetch(API()+p, { method:'POST', headers:h, body: JSON.stringify(body||{}) });
  let j = {}; try{ j = await r.json(); }catch(e){}
  if(!r.ok) throw new Error(j.error || ('сервер ответил ' + r.status));
  return j;
};
const cmtToken = ()=>{ try{ return (JSON.parse(localStorage.getItem('looka_session')||'null')||{}).token || ''; }catch(e){ return ''; } };
const cmtSay = m => { try{ if(window.myToast) return myToast(m); }catch(e){} try{ toast(m); }catch(e){} };
/* свой публичный номер присылает сервер вместе с комментариями: внутренний номер аккаунта наружу больше не уходит */
const myUid = ()=> (cmtToken() && CL.me) || '';
const cmtWhen = t=>{
  const d = Math.floor((Date.now() - t)/1000);
  if(d < 90) return 'только что';
  if(d < 3600) return Math.floor(d/60)+' мин назад';
  if(d < 86400){ const h = Math.floor(d/3600); return h+' '+(h===1?'час':h<5?'часа':'часов')+' назад'; }
  const n = Math.floor(d/86400);
  return n < 7 ? (n+' '+(n===1?'день':n<5?'дня':'дней')+' назад')
               : new Date(t).toLocaleDateString('ru-RU', { day:'numeric', month:'long' });
};
/* порядок важен: первые — самые частые, они же первыми видны в выборе */
const CMT_EMO = ['❤️','🔥','👍','👎','😍','🥰','😅','😭','🤔','😮','👏','🙏','💯','✨','💅','💄','👗','🛍️'];
/* панель реакций: свои подсвечены, выбор открывается по «+» */
function cmtReacts(id, c, me){
  const r = c.r || {};
  const used = CMT_EMO.filter(e=>(r[e]||[]).length);
  const open = CL.pick === (id+'|'+c.id);
  const chip = e=>{
    const who = r[e] || [];
    return `<button class="sf-re ${me && who.indexOf(me)>=0 ? 'on':''}"
      onclick="clubReact('${esc(id)}','${esc(c.id)}','${e}')"><i>${e}</i>${who.length>1?('<b>'+who.length+'</b>'):''}</button>`;
  };
  return `<div class="sf-re-bar">
    ${used.map(chip).join('')}
    <button class="sf-re add ${open?'on':''}" title="поставить реакцию"
      onclick="clubPick('${esc(id)}','${esc(c.id)}')">${open?'×':'+'}</button>
    <button class="sf-re txt" onclick="clubReply('${esc(id)}','${esc(c.id)}')">ответить</button>
    ${open ? `<div class="sf-re-pop">${CMT_EMO.map(e=>`<button onclick="clubReact('${esc(id)}','${esc(c.id)}','${e}')">${e}</button>`).join('')}</div>` : ''}
  </div>`;
}
function clubThread(id){
  const list = CL.cmt[id] || [];
  const me = myUid();
  /* ветка хранится плоско: ответы собираем под их родителя, на один уровень */
  const kids = {};
  list.forEach(c=>{ if(c.to){ (kids[c.to] = kids[c.to] || []).push(c); } });
  const top = list.filter(c=>!c.to || !list.some(x=>x.id === c.to));
  const one = (c, nested)=>`
    <div class="sf-cm-row${nested?' kid':''}">
      <div class="sf-cm-av"${c.ava && c.uid ? ` data-ava="${esc(c.uid)}"` : ''}>${esc((c.name||'Г')[0].toUpperCase())}</div>
      <div class="sf-cm-b">
        <div class="sf-cm-h">${c.uid ? `<b class="sf-cm-nm" title="открыть профиль" onclick="clubWho('${esc(c.uid)}')">${esc(c.name||'Гостья')}</b>` : `<b>${esc(c.name||'Гостья')}</b>`}<span>${esc(cmtWhen(c.at))}</span>
          ${me && c.uid === me ? `<button class="sf-cm-del" title="удалить" onclick="clubCmtDel('${esc(id)}','${esc(c.id)}')">✕</button>`
            : (me && c.uid) ? `<button class="sf-cm-del sf-cm-rp" title="пожаловаться" onclick="clubCmtReport('${esc(id)}','${esc(c.id)}')">⚑</button>` : ''}</div>
        ${c.toName ? `<div class="sf-cm-to">↪ ${esc(c.toName)}</div>` : ''}
        <p>${esc(c.text)}</p>
        ${cmtReacts(id, c, me)}
      </div>
    </div>` + (kids[c.id]||[]).map(k=>one(k, true)).join('');
  const rows = list.length ? top.map(c=>one(c, false)).join('')
    : '<div class="sf-cm-no">Пока никто не написал. Будьте первой — что сработало у вас, а что нет?</div>';
  const sending = CL.sending === id;
  const rep = CL.reply[id];
  const repTo = rep ? (list.find(x=>x.id === rep) || null) : null;
  return `<div class="sf-cm-box">
    <div class="sf-cm-list">${rows}</div>
    <div class="sf-cm-new">
      ${repTo ? `<div class="sf-cm-rep">Отвечаете: <b>${esc(repTo.name||'Гостья')}</b>
        <button onclick="clubReplyOff('${esc(id)}')" title="отменить">✕</button></div>` : ''}
      <textarea class="sf-cm-in" id="cmIn_${esc(id)}" rows="2" maxlength="600"
        placeholder="${repTo ? 'Ваш ответ…' : 'Что получилось у вас?'}"
        oninput="clubDraft('${esc(id)}',this.value)">${esc(CL.draft[id]||'')}</textarea>
      <button class="btn primary sf-cm-go" ${sending?'disabled':''} onclick="clubCmtSend('${esc(id)}')">${sending?'Отправляю…':'Отправить'}</button>
    </div>
  </div>`;
}
window.clubPick = (id, cid)=>{ const k = id+'|'+cid; CL.pick = (CL.pick === k) ? '' : k; clubDraw(); };
window.clubReply = (id, cid)=>{
  CL.reply[id] = cid; CL.pick = ''; CL.open[id] = true; clubDraw();
  setTimeout(()=>{ const t = document.getElementById('cmIn_'+id); if(t){ t.focus(); t.scrollIntoView({block:'center'}); } }, 60);
};
window.clubReplyOff = id =>{ delete CL.reply[id]; clubDraw(); };
window.clubReact = async (id, cid, emo)=>{
  if(!cmtToken()){ cmtSay('Войдите, чтобы ставить реакции'); return; }
  const list = CL.cmt[id] || [];
  const c = list.find(x=>x.id === cid); if(!c) return;
  const me = myUid();
  /* ставим сразу, не дожидаясь сервера: иначе кнопка ощущается мёртвой */
  if(!c.r) c.r = {};
  const who = c.r[emo] || (c.r[emo] = []);
  const i = who.indexOf(me);
  if(i >= 0) who.splice(i, 1); else who.push(me);
  if(!who.length) delete c.r[emo];
  CL.pick = ''; clubDraw();
  try{
    const j = await cmtPost('/club/cmt/react', { room: CL.room, country: CL.country, id, cid, emo });
    if(j && j.r){ c.r = j.r; clubDraw(); }
  }catch(e){ cmtSay(e.message || 'реакция не прошла'); }
};
/* разметка живёт в глобальной области, а CL — внутри модуля: пишем черновик через функцию */
window.clubDraft = (id, v)=>{ CL.draft[id] = v; };
window.clubCmt = id =>{
  CL.open[id] = !CL.open[id];
  clubDraw();
  if(CL.open[id]) setTimeout(()=>{ const t = document.getElementById('cmIn_'+id); if(t) t.focus(); }, 60);
};
window.clubCmtSend = async id=>{
  const t = document.getElementById('cmIn_'+id);
  const text = String((t && t.value) || CL.draft[id] || '').trim();
  if(text.length < 2){ cmtSay('Напишите пару слов'); return; }
  if(!cmtToken()){ cmtSay('Войдите, чтобы комментировать'); if(window.lkAuth) lkAuth('reg','Войдите, чтобы написать комментарий'); return; }
  CL.sending = id; clubDraw();
  try{
    const j = await cmtPost('/club/cmt', { room: CL.room, country: CL.country, id, text, to: CL.reply[id] || '' });
    if(!CL.cmt[id]) CL.cmt[id] = [];
    if(j && j.item) CL.cmt[id].push(j.item);
    CL.draft[id] = ''; delete CL.reply[id];
  }catch(e){ cmtSay(e.message || 'не отправилось'); }
  CL.sending = ''; clubDraw();
};
window.clubCmtDel = async (id, cid)=>{
  if(!confirm('Удалить свой комментарий?')) return;
  try{
    await cmtPost('/club/cmt/del', { room: CL.room, country: CL.country, id, cid });
    CL.cmt[id] = (CL.cmt[id]||[]).filter(x=>x.id !== cid);
    clubDraw();
  }catch(e){ cmtSay(e.message || 'не удалилось'); }
};

window.clubWho = uid =>{ if(uid && window.socCard) socCard(uid); };
window.clubCmtReport = async (id, cid)=>{
  const why = prompt('Что не так с этим комментарием? Можно коротко — например, «реклама» или «грубость».', '');
  if(why === null) return;
  try{ await cmtPost('/club/cmt/report', { room: CL.room, country: CL.country, id, cid, why }); cmtSay('Спасибо — жалоба ушла Анне на проверку'); }
  catch(e){ cmtSay(e.message || 'жалоба не отправилась'); }
};

window.clubRoom = k => { CL.room = k; clubDraw(); clubLoad(); };
window.clubCountry = k => { CL.country = k; try{ localStorage.setItem('looka_club_c', k); }catch(e){} clubDraw(); clubLoad(); };

async function clubLoad(){
  if(!API()) { CL.items = []; clubDraw(); return; }
  CL.loading = true; clubDraw();
  try{
    const r = await fetch(API()+'/club?room='+CL.room+'&country='+CL.country);
    const j = await r.json();
    CL.items = (j.items||[]);
  }catch(e){ CL.items = []; }
  /* обсуждения приходят одним запросом на всю комнату — и счётчики, и тексты */
  try{
    const tk = cmtToken();
    const rc = await fetch(API()+'/club/cmt?room='+CL.room+'&country='+CL.country, tk ? { headers:{ Authorization:'Bearer '+tk } } : undefined);
    const jc = await rc.json();
    CL.cmt = jc.t || {};
    CL.me = jc.me || '';
  }catch(e){ CL.cmt = {}; }
  CL.loading = false; clubDraw();
}
window.clubUp = async (id)=>{
  if(!tokenOf()) { toast('Войдите, чтобы отмечать полезные советы'); if(window.lkAuth) lkAuth('reg','Войдите, чтобы отметить совет'); return; }
  if(CL.up[id]) return;
  CL.up[id] = 1; try{ localStorage.setItem('looka_club_up', JSON.stringify(CL.up)); }catch(e){}
  const it = CL.items.find(x=>x.id===id); if(it) it.up = (it.up||0)+1;
  clubDraw();
  try{ await fetch(API()+'/club/up', { method:'POST', headers:{'Content-Type':'application/json','Authorization':'Bearer '+tokenOf()},
    body: JSON.stringify({ room:CL.room, country:CL.country, id }) }); }catch(e){}
};
window.clubAdd = ()=>{
  if(!tokenOf()){ if(window.lkAuth) lkAuth('reg','Войдите, чтобы поделиться советом'); return; }
  const R = ROOMS.find(r=>r[0]===CL.room), c = cName(CL.country);
  if(window.lkClose) lkClose();
  const o = document.getElementById('lkOv') || (()=>{ const d=document.createElement('div'); d.className='lk-ov'; d.id='lkOv';
      d.addEventListener('click', e=>{ if(e.target===d) lkClose(); }); document.body.appendChild(d); return d; })();
  o.innerHTML = `<div class="lk-win"><button class="lk-x" onclick="lkClose()">✕</button>
    <h3>Совет в комнату «${esc(R[1])}»</h3>
    <p>${esc(c[1])} ${esc(c[2])}. Пишите то, что проверили на себе: что сработало, что нет и почему. Конкретика полезнее общих слов.</p>
    <label class="lk-lb">Ваш совет</label>
    <textarea class="lk-in" id="clTx" rows="5" maxlength="700" placeholder="Например: тушь перестала осыпаться, когда я перестала красить нижние ресницы и начала промакивать щёточку салфеткой перед нанесением"></textarea>
    <label class="lk-lb">Одно слово-метка — по желанию</label>
    <input class="lk-in" id="clTag" maxlength="28" placeholder="тушь">
    <div class="lk-err" id="lkErr"></div>
    <button class="btn primary" id="lkGo" data-t="Отправить совет" onclick="clubSend()">Отправить совет</button>
    <div class="lk-foot">Совет появится в комнате после короткой проверки — так раздел остаётся полезным, а не превращается в рекламную ленту. Реклама, ссылки на свои услуги и медицинские назначения не публикуются.</div>`;
  o.classList.add('open'); document.body.style.overflow='hidden';
  setTimeout(()=>{ const t=document.getElementById('clTx'); if(t) t.focus(); }, 60);
};
window.clubSend = async ()=>{
  const text=(document.getElementById('clTx').value||'').trim(), tag=(document.getElementById('clTag').value||'').trim();
  const e=document.getElementById('lkErr'); const err=m=>{ e.textContent=m; e.classList.add('on'); };
  if(text.length < 25) return err('Расскажите чуть подробнее — в двух словах совет не сработает');
  const g=document.getElementById('lkGo'); g.disabled=true; g.textContent='Отправляю…';
  try{
    await fetch(API()+'/club/add', { method:'POST', headers:{'Content-Type':'application/json','Authorization':'Bearer '+tokenOf()},
      body: JSON.stringify({ room:CL.room, country:CL.country, text, tag }) }).then(async r=>{
        const j = await r.json(); if(!r.ok) throw new Error(j.error||'не отправилось'); });
    document.getElementById('lkOv').innerHTML = `<div class="lk-win"><button class="lk-x" onclick="lkClose()">✕</button>
      <div class="lk-ok"><div class="tick">✓</div><b>Спасибо — это правда помогает</b>
      <p>Совет ушёл на проверку. Обычно она занимает несколько часов. Как только он появится в комнате, его увидят все девушки вашей страны.</p></div>
      <button class="btn primary" onclick="lkClose()">Хорошо</button></div>`;
  }catch(ex){ g.disabled=false; g.textContent=g.dataset.t; err(ex.message); }
};

function clubDraw(){
  const box = document.getElementById('clubBox'); if(!box) return;
  const R = ROOMS.find(r=>r[0]===CL.room), c = cName(CL.country);
  const all = seedItems().concat(CL.items);
  const list = CL.loading ? '<div class="sf-load">Собираю советы…</div>' : all.map(it=>`
    <article class="sf-tip ${it.ed?'ed':''}" data-uid="${esc(it.uid||'')}" data-id="${esc(it.id)}">
      <div class="sf-who" title="открыть профиль"><div class="sf-av"${!it.ed && it.ava && it.uid ? ` data-ava="${esc(it.uid)}"` : ''}>${it.ed?'✦':esc((it.name||'Г')[0].toUpperCase())}</div>
        <div><b>${esc(it.name||'Гостья')}</b><span>${it.ed?'проверено редакцией':(c[1]+' '+c[2])}</span></div></div>
      <div class="sf-txt">${fmt(it.text)}</div>
      <div class="sf-bot">${it.tag?`<span class="sf-tag">${esc(it.tag)}</span>`:''}
        <button class="sf-cm ${CL.open[it.id]?'on':''}" onclick="clubCmt('${esc(it.id)}')">
          <i>💬</i>${(CL.cmt[it.id]||[]).length ? 'обсуждение · '+(CL.cmt[it.id]||[]).length : 'обсудить'}</button>
        <button class="sf-up ${CL.up[it.id]?'on':''}" onclick="clubUp('${esc(it.id)}')">${CL.up[it.id]?'✓ помогло':'♡ помогло'}${it.up?' · '+it.up:''}</button></div>
      ${CL.open[it.id] ? clubThread(it.id) : ''}
    </article>`).join('');
  const empty = (!CL.loading && !CL.items.length) ? `
    <div class="sf-empty"><div class="ic">${R[2]}</div>
      <b>Комната «${esc(R[1])}» · ${esc(c[1])} ${esc(c[2])} только открылась</b>
      <p>Пока здесь только советы от редакции. Напишите первой — то, что вы поняли про ${esc(R[4])}, кому-то сэкономит месяцы и деньги.</p>
      <button class="btn primary" onclick="clubAdd()">✦ Написать первый совет</button></div>` : '';
  box.innerHTML = `
    <div class="sf-rooms">${ROOMS.map(r=>`<button class="sf-room ${r[0]===CL.room?'on':''}" style="--c:${r[3]}" onclick="clubRoom('${r[0]}')">
      <i style="color:${r[3]}">${r[2]}</i><b>${r[1]}</b><span>${r[4]}</span></button>`).join('')}</div>
    <div class="sf-bar">
      <span class="k">ваша страна</span>
      <select class="sf-sel" onchange="clubCountry(this.value)">${COUNTRIES.map(x=>`<option value="${x[0]}" ${x[0]===CL.country?'selected':''}>${x[1]} ${x[2]}</option>`).join('')}</select>
      <span class="sf-why">У каждой страны своя комната: разные магазины, цены, климат и состав средств на полках. Совет «купи вот это» бесполезен, если «вот этого» у вас не продают.</span>
    </div>
    <div class="sf-list">${list}${empty}</div>
    ${empty?'':'<div class="sf-add"><button class="btn primary" onclick="clubAdd()">✦ Поделиться своим советом</button></div>'}
    <div class="sf-rules"><h4>Как здесь принято</h4><ul>
      <li>Пишем то, что проверили на себе, — с подробностями, а не «мне помогло».</li>
      <li>Никакой рекламы и ссылок на свои услуги: за это совет удаляется.</li>
      <li>Диагнозы и назначения не обсуждаем — для этого есть врач, а на сайте Консилиум.</li>
      <li>Не оцениваем чужую внешность и вес. Совсем.</li>
      <li>Каждый совет проходит короткую проверку перед публикацией.</li>
    </ul></div>`;
  if(window.socAvaFill) socAvaFill(box);
}
/* из уведомления: открыть нужную комнату и страну, развернуть обсуждение совета */
window.clubGo = async (room, country, tip)=>{
  if(ROOMS.some(r=>r[0]===room)) CL.room = room;
  if(/^[A-Z]{2}$/.test(country||'')) CL.country = country;
  if(tip) CL.open[tip] = true;
  if(window.openPage) openPage('clubPage');
  clubDraw(); await clubLoad();
  const el = tip && document.querySelector('.sf-tip[data-id="'+String(tip).replace(/[^A-Za-z0-9_]/g,'')+'"]');
  /* раздел при открытии сам возвращается наверх — прокручиваем к совету уже после этого */
  if(el) setTimeout(()=>el.scrollIntoView({ behavior:'smooth', block:'start' }), 450);
};
window.openClub = ()=>{ if(window.openPage) openPage('clubPage'); setTimeout(()=>{ clubDraw(); clubLoad(); }, 60); };
/* «Секретики» тоже рисуются вручную: зайти можно из меню, из подвала и по прямому
   адресу — без перехвата по этим путям открывается пустая страница. */
(function hookClubPage(){
  let drawn = false;
  const draw = ()=>{
    const box = document.getElementById('clubBox');
    if(!box) return;
    if(box.children.length && drawn) return;
    drawn = true; clubDraw(); clubLoad();
  };
  const orig = window.openPage;
  if(typeof orig === 'function'){
    window.openPage = function(id){
      const r = orig.apply(this, arguments);
      if(id === 'clubPage') setTimeout(draw, 40);
      return r;
    };
  }
  const byHash = ()=>{ if(/^#clubPage/.test(location.hash||'')) setTimeout(draw, 40); };
  window.addEventListener('hashchange', byHash); byHash();
  setTimeout(()=>{ const pg = document.getElementById('clubPage');
    if(pg && pg.classList.contains('active')) draw(); }, 700);
})();

/* страницу добавляем в разметку рядом с остальными */
function mount(){
  if(document.getElementById('clubPage')) return;
  const host = document.getElementById('askPage') || document.querySelector('.pageview');
  if(!host) return;
  const sec = document.createElement('section');
  sec.className = 'sec pageview'; sec.id = 'clubPage';
  sec.innerHTML = `
    <button class="btn ghost pg-back" onclick="closePage()">← Вернуться на главную</button>
    <div class="sf-hero">
      <div class="eyebrow">секретики · девушки — девушкам</div>
      <h2 class="big" style="margin:8px 0 10px">Секретики — <span class="holo">то, что передают по секрету</span></h2>
      <p class="lead" style="margin:0">Помните секретики под стёклышком? Здесь так же: каждая прячет свою находку, а другая её откапывает — и экономит месяцы и деньги. Только в масштабе мира и с поправкой на вашу страну, потому что магазины, цены и даже состав средств на полках везде разные.</p>
    </div>
    <div id="clubBox"></div>`;
  host.parentNode.insertBefore(sec, host.nextSibling);
  /* ссылки: в подвал и в меню «Бьюти» */
  document.querySelectorAll('.f-col').forEach(col=>{
    const h = col.querySelector('b,.f-h,h4');
    if(h && /учиться/i.test(h.textContent) && !col.querySelector('[data-club]')){
      const a = document.createElement('a'); a.href='#'; a.dataset.club='1'; a.textContent='Секретики — советы девушек';
      a.onclick = e=>{ e.preventDefault(); openClub(); };
      col.appendChild(a);
    }
  });
}
if(document.readyState!=='loading') mount(); else document.addEventListener('DOMContentLoaded', mount);
setTimeout(mount, 800);
})();
