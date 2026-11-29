
(function(){
'use strict';
const API = ()=>String(typeof LOOKA_API!=='undefined' ? LOOKA_API : (window.LOOKA_API||'')).replace(/\/$/,'');
const tokenOf = ()=>{ try{ return (JSON.parse(localStorage.getItem('looka_session')||'null')||{}).token || null; }catch(e){ return null; } };
const toast = m => (window.myToast ? myToast(m) : 0);
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* куда писать клиентке, если она выбрала не Telegram и не почту.
   Заполните, когда будут аккаунты — кнопка «открыть чат» появится сама. */
window.LOOKA_WA = window.LOOKA_WA || '';      /* например '79991234567' */
window.LOOKA_IG = window.LOOKA_IG || '';      /* например 'looka.style' */
const TG = (typeof PAY_TG!=='undefined' ? PAY_TG : 'looka_style_bot');

/* ================= 3. ПОПАП ЗАЯВКИ ================= */
const CHAN = [
  ['telegram','Telegram','✈','#2AABEE'],
  ['whatsapp','WhatsApp','✆','#25D366'],
  ['instagram','Instagram','◎','#E1306C'],
  ['email','Почта','✉','#19C6F7']
];
const PH = { telegram:'@ваш_ник или телефон', whatsapp:'+7 999 123-45-67', instagram:'@ваш_ник', email:'you@mail.ru' };
let LEAD = { channel:'telegram', topic:'Заявка' };

window.lkLead = (topic, title, text)=>{
  LEAD = { channel:'telegram', topic: topic || 'Заявка' };
  if(!window.lkClose) return;
  const inner = `
    <h3>${esc(title||'Оставьте заявку')}</h3>
    <p>${text||'Напишите, как к вам обращаться и где вам удобно отвечать. Заявка приходит Анне лично — отвечает она же, не бот.'}</p>
    <label class="lk-lb">Как вас зовут</label>
    <input class="lk-in" id="ldName" placeholder="Имя" autocomplete="given-name">
    <label class="lk-lb">Где вам удобно отвечать</label>
    <div class="lk-ch" id="ldCh">${CHAN.map(c=>`<button type="button" style="--c:${c[3]}" class="${c[0]==='telegram'?'on':''}" data-k="${c[0]}" onclick="lkLeadCh('${c[0]}')"><i>${c[2]}</i>${c[1]}</button>`).join('')}</div>
    <label class="lk-lb" id="ldLb">Ваш Telegram</label>
    <input class="lk-in" id="ldTo" placeholder="${PH.telegram}">
    <label class="lk-lb">Коротко о себе — по желанию</label>
    <textarea class="lk-in" id="ldNote" rows="2" placeholder="Например: веду блог о стиле, 4 000 подписчиц"></textarea>
    <div class="lk-err" id="lkErr"></div>
    <button class="btn primary" id="lkGo" data-t="Отправить заявку" onclick="lkLeadGo()">Отправить заявку</button>
    <div class="lk-foot">Контакт нужен только чтобы ответить вам. Мы не передаём его третьим лицам и не делаем рассылок.</div>`;
  const o = document.getElementById('lkOv') || (()=>{ const d=document.createElement('div'); d.className='lk-ov'; d.id='lkOv';
      d.addEventListener('click', e=>{ if(e.target===d) lkClose(); }); document.body.appendChild(d); return d; })();
  o.innerHTML = `<div class="lk-win"><button class="lk-x" onclick="lkClose()">✕</button>${inner}</div>`;
  o.classList.add('open'); document.body.style.overflow='hidden';
  setTimeout(()=>{ const f=document.getElementById('ldName'); if(f) f.focus(); }, 60);
  /* подставим имя, если оно уже известно */
  try{ const acc=JSON.parse(localStorage.getItem('looka_acc')||'{}'); if(acc.name) document.getElementById('ldName').value = acc.name; }catch(e){}
};
window.lkLeadCh = k=>{
  LEAD.channel = k;
  document.querySelectorAll('#ldCh button').forEach(b=>b.classList.toggle('on', b.dataset.k===k));
  const lb = document.getElementById('ldLb'), to = document.getElementById('ldTo');
  lb.textContent = k==='email' ? 'Ваша почта' : k==='whatsapp' ? 'Номер WhatsApp' : k==='instagram' ? 'Ваш Instagram' : 'Ваш Telegram';
  to.placeholder = PH[k]; to.type = k==='email' ? 'email' : 'text'; to.focus();
};
window.lkLeadGo = async ()=>{
  const name=(document.getElementById('ldName').value||'').trim();
  const to=(document.getElementById('ldTo').value||'').trim();
  const note=(document.getElementById('ldNote').value||'').trim();
  const e = document.getElementById('lkErr'); const err = m=>{ e.textContent=m; e.classList.add('on'); };
  if(!name) return err('Напишите, как к вам обращаться');
  if(!to) return err('Оставьте контакт — иначе ответить будет некуда');
  if(LEAD.channel==='email' && !/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(to)) return err('Проверьте адрес почты');
  const g = document.getElementById('lkGo'); g.disabled=true; g.textContent='Отправляю…';
  let id = 'L' + Date.now().toString(36).toUpperCase().slice(-6), sent=false, mail=false;
  try{
    if(API()){
      const r = await fetch(API()+'/lead', { method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ name, channel:LEAD.channel, contact:to, note, topic:LEAD.topic }) });
      const j = await r.json();
      if(!r.ok) throw new Error(j.error||'не удалось отправить');
      id = j.id || id; sent = !!j.notified; mail = !!j.mail;
    } else throw new Error('сервер не подключён');
  }catch(ex){
    /* запасной путь — открыть переписку с готовым текстом, чтобы заявка точно дошла */
    const txt = LEAD.topic+'\nИмя: '+name+'\nСвязь ('+LEAD.channel+'): '+to+(note?'\n'+note:'');
    window.open('https://t.me/'+TG+'?text='+encodeURIComponent(txt), '_blank');
    g.disabled=false; g.textContent=g.dataset.t;
    return err('Сервер не ответил — открыла переписку в Telegram, отправьте готовое сообщение оттуда.');
  }
  /* мгновенное подтверждение клиентке — там, где это правда возможно */
  let now = '', later = '';
  if(LEAD.channel==='telegram'){
    now = `<a class="btn primary" style="margin-top:16px" href="https://t.me/${TG}?text=${encodeURIComponent('Заявка '+id+' — '+name)}" target="_blank" rel="noopener">✈ Получить подтверждение в Telegram</a>`;
    later = 'Нажмите кнопку — переписка откроется с готовым сообщением, и подтверждение придёт сразу.';
  } else if(LEAD.channel==='email'){
    later = mail ? 'Подтверждение уже ушло на вашу почту. Если его нет — загляните в «Спам».'
                 : 'Заявка у нас. Подтверждение на почту придёт, как только мы закончим настройку почтовой рассылки.';
  } else if(LEAD.channel==='whatsapp' && window.LOOKA_WA){
    now = `<a class="btn primary" style="margin-top:16px" href="https://wa.me/${window.LOOKA_WA}?text=${encodeURIComponent('Заявка '+id+' — '+name)}" target="_blank" rel="noopener">✆ Открыть переписку в WhatsApp</a>`;
    later = 'Нажмите кнопку — откроется чат с готовым сообщением.';
  } else if(LEAD.channel==='instagram' && window.LOOKA_IG){
    now = `<a class="btn primary" style="margin-top:16px" href="https://instagram.com/${window.LOOKA_IG}" target="_blank" rel="noopener">◎ Открыть Instagram</a>`;
    later = 'Напишите в директ — заявка уже у нас, ответим в том же диалоге.';
  } else {
    later = 'Заявка у нас. Ответим в указанный вами канал — обычно в течение дня.';
  }
  const o = document.getElementById('lkOv');
  o.innerHTML = `<div class="lk-win"><button class="lk-x" onclick="lkClose()">✕</button>
    <div class="lk-ok"><div class="tick">✓</div><b>Заявка принята</b>
      <p>${esc(name)}, записала. ${later}</p>
      <div class="lk-tick">№ ${esc(id)}</div></div>
    ${now}
    <div class="lk-foot">${sent ? 'Анне уже пришло уведомление — заявка не потеряется.' : 'Заявка сохранена. Если не ответим в течение дня — напишите в Telegram @'+TG+'.'}</div>
    <button class="btn ghost" onclick="lkClose()">Закрыть</button>`;
};

/* кнопки «встать в список» и прочие заявки — теперь через попап */
function wireLeads(){
  document.querySelectorAll('a[href^="mailto:looka.style@mail.ru?subject=LOOKA%20Pro"], a[href*="LOOKA%20Pro"]').forEach(a=>{
    if(a.dataset.lead) return; a.dataset.lead='1';
    a.removeAttribute('href'); a.style.cursor='pointer';
    a.addEventListener('click', e=>{ e.preventDefault();
      lkLead('LOOKA Pro — список ожидания', 'LOOKA Pro — встать в список',
        'Открываем доступ по очереди. Оставьте имя и удобный канал — напишем лично, когда подойдёт ваша очередь.'); });
  });
}
if(document.readyState!=='loading') wireLeads(); else document.addEventListener('DOMContentLoaded', wireLeads);
const _op = window.openPage;
if(typeof _op === 'function') window.openPage = function(){ _op.apply(null, arguments); setTimeout(wireLeads, 60); };
})();
