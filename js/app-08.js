
/* ===== сканирование фото при разборе образа ===== */
(function(){
'use strict';
const STEPS = [
  'Смотрю силуэт и пропорции',
  'Разбираю образ на вещи',
  'Определяю ткани, цвета и крой',
  'Примеряю на вашу фигуру и палитру',
  'Ищу похожее на площадках вашей страны'
];
let timers = [], alive = false;

function build(){
  const drop = document.querySelector('#lrBox .mr-drop.has, #lrBox .mr-drop');
  if(!drop || drop.querySelector('.lrs')) return false;
  const el = document.createElement('div');
  el.className = 'lrs';
  el.innerHTML = `<span class="lrs-beam"></span>
    <i class="lrs-c tl"></i><i class="lrs-c tr"></i><i class="lrs-c bl"></i><i class="lrs-c br"></i>
    <div class="lrs-found" id="lrsFound"></div>
    <div class="lrs-info"><b><span class="lrs-dot"></span>разбор образа</b>
      <div class="lrs-step" id="lrsStep">${STEPS[0]}</div>
      <div class="lrs-bar"><i id="lrsBar"></i></div></div>`;
  drop.appendChild(el);
  return true;
}
function start(){
  alive = true;
  if(!build()) return;
  STEPS.forEach((s,i)=>{
    timers.push(setTimeout(()=>{
      const st=document.getElementById('lrsStep'), bar=document.getElementById('lrsBar');
      if(st) st.textContent = s;
      if(bar) bar.style.width = Math.min(94, (i+1)/STEPS.length*100) + '%';
    }, i*3400));
  });
  /* если блок перерисовали — вернуть наложение */
  timers.push(setInterval(()=>{ if(alive) build(); }, 500));
}
function stop(found){
  alive = false;
  timers.forEach(t=>{ clearTimeout(t); clearInterval(t); }); timers = [];
  const box = document.getElementById('lrsFound');
  if(box && found && found.length){
    box.innerHTML = found.slice(0,6).map((n,i)=>
      `<span class="lrs-chip" style="animation-delay:${(i*0.12).toFixed(2)}s">${String(n).replace(/[<>&]/g,'').slice(0,26)}</span>`).join('');
    setTimeout(()=>document.querySelectorAll('#lrBox .lrs').forEach(e=>e.remove()), 1400);
  } else {
    document.querySelectorAll('#lrBox .lrs').forEach(e=>e.remove());
  }
}

function wrap(){
  if(!window.lrGo || window.lrGo.__scan) return;
  const orig = window.lrGo;
  const fn = async function(){
    const p = orig.apply(this, arguments);
    setTimeout(start, 40);
    try{ return await p; }
    finally{
      let names = [];
      try{ names = [...document.querySelectorAll('#lrOut .item .nm')].map(e=>e.textContent.trim()); }catch(e){}
      setTimeout(()=>stop(names), 80);
    }
  };
  fn.__scan = true;
  window.lrGo = fn;
}
if(document.readyState!=='loading') wrap(); else document.addEventListener('DOMContentLoaded', wrap);
setTimeout(wrap, 700);
const _op = window.openPage;
if(typeof _op==='function') window.openPage = function(){ _op.apply(this, arguments); setTimeout(wrap, 80); };
})();
