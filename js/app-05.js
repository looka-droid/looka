
/* ================= 5. ФОТО С СИЯНИЕМ В «КАК ЭТО РАБОТАЕТ» ================= */
(function(){
'use strict';
/* ВТОРОЙ загрузчик фото — отдельный от аватарки. Он тоже тянул настоящее фото
   с хостинга, поэтому оно осталось на экране. Теперь берём ту же вшитую картинку. */
const SRC = window.AVA_EMBED ? [window.AVA_EMBED] : [];
function build(){
  const svg = document.querySelector('.tc-svg'); if(!svg) return;
  const host = svg.parentElement; if(!host || host.dataset.ph) return;
  host.dataset.ph = '1';
  const sp = (x,y,s,d,dl,g)=>`<span class="tcp-sp" style="left:${x}%;top:${y}%;--s:${s}px;--d:${d}s;--dl:${dl}s">${g}</span>`;
  const wrap = document.createElement('div');
  wrap.className = 'tcp';
  wrap.innerHTML = `
    <div class="tcp-glow"></div>
    <div class="tcp-dust"></div>
    <div class="tcp-ph"><img alt="Анна — автор LOOKA" id="tcpImg"></div>
    <div class="tcp-ring"></div>
    ${sp(8,20,15,3.2,0,'✦')}${sp(88,16,12,3.8,.5,'✧')}${sp(94,58,16,3.4,1.1,'✦')}
    ${sp(4,66,13,4.2,.8,'✧')}${sp(50,2,14,3.6,1.6,'✦')}${sp(78,92,12,3.9,2.1,'✧')}
    ${sp(20,92,15,3.3,1.3,'✦')}${sp(66,8,11,4.1,2.4,'✧')}`;
  const img = wrap.querySelector('#tcpImg');
  let i = 0;
  const tryNext = ()=>{ if(i >= SRC.length){ wrap.remove(); svg.style.display=''; host.dataset.ph=''; return; } img.src = SRC[i++]; };
  img.onerror = tryNext;
  img.onload = ()=>{ svg.style.display = 'none'; const bg = host.querySelector('.tc-bg'); if(bg) bg.remove(); };
  host.insertBefore(wrap, svg);
  tryNext();
}
if(document.readyState!=='loading') build(); else document.addEventListener('DOMContentLoaded', build);
setTimeout(build, 600);
})();

/* ================= 6. КОНСИЛИУМ: видно, что он делает ================= */
(function(){
'use strict';
/* Раньше список был один на все вопросы — и на вопрос про цветотип
   консилиум «звал дерматолога и трихолога». Теперь шаги подбираются
   под тему вопроса, и называются только те специалисты, которые к ней
   действительно имеют отношение. */
const ASK_TOPICS = [
  { k:'makeup', re:/макияж|накрас|помад|тушь|тональн|консилер|румян|тени|бров|стрелк|нюд|хайлайт|пудр|блеск для губ/i,
    st:[['✶','Визажист разбирает, что именно не складывается', 3800],
        ['❈','Подбираю под черты вашего лица', 3800]] },
  { k:'color', re:/цветотип|подтон|палитр|какой цвет|какие цвета|идут ли мне|идёт ли мне|колорист|холодн|тёпл|тепл|контраст/i,
    st:[['❋','Смотрю на подтон кожи, глаза и волосы', 3800],
        ['❈','Колорист подбирает палитру', 4000]] },
  { k:'hair', re:/волос|причёск|причес|укладк|локон|кудр|седин|выпаден|перхот|окрашив|мелирован|блонд|отраст|сечен|каре|чёлк|челк/i,
    st:[['✶','Трихолог смотрит на причину', 4000],
        ['❈','Стилист по волосам подбирает решение', 4000]] },
  { k:'skin', re:/кожа|кожи|лицо|лица|прыщ|акне|пор[ыа]|чёрные точки|черные точки|морщин|сух(ост|ая)|жирн|шелуш|покраснен|уход|крем|сыворотк|пигмент|купероз/i,
    st:[['✶','Дерматолог-косметолог смотрит на причину', 4200],
        ['❈','Косметолог подбирает уход', 3800]] },
  { k:'nails', re:/ногт|маникюр|педикюр|лак для ногтей|гель-лак|кутикул/i,
    st:[['✶','Мастер по ногтям смотрит на причину', 3600],
        ['❈','Подбираю форму и покрытие', 3600]] },
  { k:'cloth', re:/одежд|образ|платье|джинс|брюк|юбк|рубашк|пальто|обув|фигур|силуэт|гардероб|что надеть|во что|стиль|лук|сумк|каблук|размер/i,
    st:[['✶','Стилист разбирает фигуру и повод', 4000],
        ['❈','Подбираю силуэт и вещи', 4000]] }
];
/* Если тема не опознана — не называем никого поимённо, чтобы не обещать лишнего */
const ASK_ANY = [['✶','Поднимаю профессиональные правила по теме', 4000],
                 ['❈','Проверяю, что из этого подходит именно вам', 4000]];

function askSteps(q){
  const t = ASK_TOPICS.find(x => x.re.test(q || ''));
  return [['◉','Разбираю вопрос', 1200]]
    .concat(t ? t.st : ASK_ANY)
    .concat([['◈','Сверяю с вашим профилем', 3200],
             ['✦','Собираю ответ по шагам', 3600]]);
}
window.askTopic = q => (ASK_TOPICS.find(x => x.re.test(q || '')) || {}).k || '';
let T = [];
function clear(){ T.forEach(clearTimeout); T = []; const p = document.getElementById('askProg'); if(p) p.remove(); }
function start(){
  clear();
  const out = document.getElementById('askOut'); if(!out) return;
  const inp = document.getElementById('askInp');
  const STEPS = askSteps(inp ? inp.value : '');
  const box = document.createElement('div');
  box.id = 'askProg'; box.className = 'ask-prog';
  box.innerHTML = `<div class="ap-h"><span class="ap-spin"></span><b>Консилиум совещается</b><em id="apT">0 с</em></div>
    ${STEPS.map((s,i)=>`<div class="ap-step${i===0?' on':''}" id="apS${i}"><i>${s[0]}</i><span>${s[1]}</span></div>`).join('')}
    <div class="ap-bar"><i id="apB"></i></div>
    <div class="ap-step" style="padding-top:12px;color:#636A80;font-size:12.5px"><span>Обычно это занимает 15–25 секунд. Ответ появится здесь же.</span></div>`;
  out.parentNode.insertBefore(box, out);
  box.scrollIntoView({ behavior:'smooth', block:'center' });
  const t0 = Date.now();
  const tick = setInterval(()=>{ const el=document.getElementById('apT'); if(!el){ clearInterval(tick); return; }
    el.textContent = Math.round((Date.now()-t0)/1000)+' с'; }, 500);
  T.push(tick);
  let acc = 0;
  STEPS.forEach((s,i)=>{
    acc += s[2];
    T.push(setTimeout(()=>{
      const cur = document.getElementById('apS'+i), nx = document.getElementById('apS'+(i+1));
      if(cur){ cur.classList.remove('on'); cur.classList.add('done'); cur.querySelector('i').textContent='✓'; }
      if(nx) nx.classList.add('on');
      const b = document.getElementById('apB'); if(b) b.style.width = Math.min(96, (i+1)/STEPS.length*100)+'%';
    }, acc));
  });
}
const wrap = ()=>{
  if(!window.askGo || window.askGo.__wrapped) return;
  const orig = window.askGo;
  const fn = async function(){
    start();
    try{ return await orig.apply(this, arguments); }
    finally{ clear(); }
  };
  fn.__wrapped = true;
  window.askGo = fn;
};
if(document.readyState!=='loading') wrap(); else document.addEventListener('DOMContentLoaded', wrap);
setTimeout(wrap, 500);
})();
