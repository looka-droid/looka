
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

window.navSheet = ()=>{
  let ov = document.getElementById('nvOv');
  if(!ov){ ov = document.createElement('div'); ov.id='nvOv'; ov.className='nv-ov';
    ov.addEventListener('click', e=>{ if(e.target===ov) navSheetClose(); });
    document.body.appendChild(ov); }
  const nav = document.querySelector('header .topnav');
  /* У каждой группы свой цвет: по длинному одноцветному списку глаз скользит
     и не цепляется, а цвет сразу показывает, где кончился один раздел
     и начался другой. */
  const NVC = ['#19C6F7','#C79DF2','#F2A6C6','#7CF0B2','#FFC46B','#8FB4FF','#FF9DB0'];

  /* Ссылка из шапки устроена так: значок, затем текст названия, затем
     иногда пояснение. Текст лежит голым — заворачиваем его в свой span,
     иначе название и пояснение невозможно разложить по строкам ровно. */
  const item = (src, c)=>{
    const el = src.cloneNode(true);
    el.className = 'nv-item';
    el.setAttribute('data-nv','1');
    const ic = el.querySelector('i');
    let txt = '';
    [...el.childNodes].forEach(n=>{
      if(n.nodeType === 3){ txt += n.nodeValue; n.remove(); }
    });
    txt = txt.replace(/[▾]/g,'').trim();
    /* у кнопок шапки подпись живёт в aria-label, а не в тексте: без этого
       строка в списке получалась пустой — один значок и стрелка */
    if(!txt) txt = (src.getAttribute('aria-label') || src.getAttribute('title') || '').trim();
    if(!txt) return '';
    const sub = el.querySelector('em,small');
    if(sub) sub.remove();
    /* у одиночных ссылок шапки значка нет — подбираем по смыслу названия,
       иначе внизу списка выстраивается столбик одинаковых ромбиков */
    const GL = [[/мой|кабинет|профил/i,'◉'],[/паспорт/i,'▤'],[/о looka|о нас|о сервис/i,'✦'],
                [/контакт|связ|написать/i,'✉'],[/цен|тариф|оплат|подпис/i,'₽'],
                [/курс|академ|учеб/i,'▤'],[/стат|журнал|блог/i,'❑'],[/поиск|найти/i,'⌕'],
                [/сообщен|чат/i,'✉'],[/клуб|сообщест/i,'❈'],[/помощ|как работ|метод/i,'◈']];
    let glyph = ic && ic.textContent.trim() ? ic.textContent : '';
    if(!glyph){ for(let g = 0; g < GL.length; g++){ if(GL[g][0].test(txt)){ glyph = GL[g][1]; break; } } }
    el.innerHTML = '<i class="nv-ic">' + (glyph || '◆') + '</i>' +
      '<span class="nv-tx"><b>' + txt + '</b>' +
      (sub ? '<em>' + sub.textContent.trim() + '</em>' : '') + '</span>' +
      '<span class="nv-ar">→</span>';
    return el.outerHTML;
  };

  let html = '<div class="nv-sheet"><div class="nv-grab"></div>' +
    '<div class="nv-head"><b>Разделы</b><button onclick="navSheetClose()" aria-label="Закрыть">✕</button></div>';
  let loose = '', gi = 0;
  if(nav){
    [...nav.children].forEach(node=>{
      const dd = node.querySelector && node.querySelector('.dd');
      const head = node.querySelector && node.querySelector('a,button');
      const title = ((head && head.textContent) || node.textContent || '').replace(/[▾]/g,'').trim();
      if(dd){
        const col = NVC[gi++ % NVC.length];
        html += '<section class="nv-sec" style="--nvc:' + col + '">' +
          '<div class="nv-g"><span class="nv-dot"></span><b>' +
          title.replace(/NEW$/,'').trim() + '</b></div><div class="nv-list">';
        [...dd.querySelectorAll('a,button')].forEach(it=>{ html += item(it, col); });
        html += '</div></section>';
      } else if(head || node.tagName === 'A') {
        loose += item(head || node);
      }
    });
  }
  /* одиночные ссылки шапки собираем в одну группу в конце, а не рассыпаем
     по списку безымянными строчками */
  if(loose){
    html += '<section class="nv-sec nv-more" style="--nvc:#9AA3BC">' +
      '<div class="nv-g"><span class="nv-dot"></span><b>Ещё</b></div>' +
      '<div class="nv-list">' + loose + '</div></section>';
  }
  html += '</div>';
  ov.innerHTML = html;
  /* любой выбор закрывает список — иначе он остаётся поверх открытой страницы */
  ov.querySelectorAll('[data-nv]').forEach(el=>el.addEventListener('click', ()=>setTimeout(navSheetClose, 60)));
  ov.classList.add('on');
  document.body.style.overflow = 'hidden';
};
window.navSheetClose = ()=>{
  const o = document.getElementById('nvOv');
  if(o) o.classList.remove('on');
  document.body.style.overflow = '';
};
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
  });
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind); else bind();
  setInterval(bind, 1500);   /* вкладки появляются вместе со страницами разделов */
})();
