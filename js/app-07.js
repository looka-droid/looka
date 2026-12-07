
/* ================= КНОПКА «НАЗАД» В БРАУЗЕРЕ =================
   Сайт одностраничный: разделы переключаются скриптом, а не загрузкой новой страницы.
   Поэтому историю браузера ведём сами — иначе «назад» уносит сразу на главную
   (или вообще с сайта), что и происходило. */
(function(){
'use strict';
if(window.__histOn) return; window.__histOn = true;

/* В меню и подвале ссылки короткие: #my, #pass, #gift. Кликом они работали через
   onclick, но по самому адресу не открывали ничего — присланная подруге ссылка
   или обновление страницы возвращали на главную. Сопоставляем их с разделами. */
const PAGE_ALIAS = window.PAGE_ALIAS = {
  my:'myPage', pass:'passPage', wardrobe:'wardrobePage', about:'aboutPage',
  articles:'artPage', club:'clubPage', gift:'giftPage', payment:'termsPage', price:'termsPage',
  pro:'proPage', how:'howPage', ask:'askPage', morning:'morningPage',
  courses:'coursePage', lazy:'lazyPage', diag:'lookCheckPage', blog:'bloggersPage',
  learn:'hubPage', reviews:'askPage', beauty:'hubPage', trip:'tripPage',
  check:'lookCheckPage', tools:'toolsPage', terms:'termsPage', docs:'docsPage',
  contacts:'contactsPage', method:'methodPage', care:'carePage', studio:'studioPage',
  shops:'shopsPage', shoes:'shoesPage', glow:'glowPage', skin:'skinPage',
  hair:'hairPage', makeup:'makeupPage', color:'colorPage', dna:'dnaPage',
  msg:'msgPage', glam:'glamPage', nails:'glamPage', manicure:'glamPage', brows:'glamPage', lashes:'glamPage',
  pf:'pfPage', cert:'pfPage', portfolio:'pfPage',
  masters:'mastersPage', mastera:'mastersPage',
  style:'findPage', findstyle:'findPage', mystyle:'findPage'
};
const pageOf = id => {
  if(!id) return '';
  if(isPageRaw(id)) return id;
  const a = PAGE_ALIAS[id];
  return (a && isPageRaw(a)) ? a : '';
};
const isPageRaw = id => { const e = id && document.getElementById(id); return !!(e && e.classList.contains('pageview')); };
const isPage = id => !!pageOf(id);
const curPage = ()=>{ const a = document.querySelector('.pageview.active-page'); return a ? a.id : ''; };

const _open  = window.openPage;
const _close = window.closePage;
const _home  = window.goHome;
if(typeof _open !== 'function') return;

let silent = false;   /* true, когда переход вызвала сама история — тогда не пишем в неё */
let stack  = [];      /* наш след в истории: '' — это главная */

/* ---- где человек был на каждом разделе: возвращаем его туда же ---- */
try{ history.scrollRestoration = 'manual'; }catch(e){}
const KEY = 'looka_scrollpos';
let POS = {};
try{ POS = JSON.parse(sessionStorage.getItem(KEY) || '{}') || {}; }catch(e){}
const viewId  = ()=>curPage() || '';
const scrollY = ()=>window.pageYOffset || document.documentElement.scrollTop || 0;
function savePos(){
  POS[viewId()] = scrollY();
  try{ sessionStorage.setItem(KEY, JSON.stringify(POS)); }catch(e){}
}
/* вернуть прокрутку: ждём, пока раздел отрисуется, иначе прыгать будет некуда */
function restorePos(id, tries){
  const want = POS[id] || 0;
  if(!want){ window.scrollTo(0, 0); return; }
  let n = tries || 0;
  const go = ()=>{
    const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if(want > max && n < 12){ n++; return setTimeout(go, 70); }   /* содержимое ещё не выросло */
    window.scrollTo({ top: Math.min(want, max), behavior: 'auto' });
  };
  requestAnimationFrame(()=>requestAnimationFrame(go));
}
/* запоминаем и на обычной прокрутке — на случай закрытия вкладки */
let st = null;
window.addEventListener('scroll', ()=>{ clearTimeout(st); st = setTimeout(savePos, 260); }, { passive:true });
window.addEventListener('beforeunload', savePos);

/* первая запись: то, что открыто сейчас */
stack = [curPage()];
try{ history.replaceState({ looka:1, page: curPage() }, '', location.href); }catch(e){}

/* кнопка «на главную» ведёт именно на главную, а не на предыдущий раздел */
function toHome(render){
  savePos();
  render();
  if(!history.state || !history.state.looka || history.state.page !== ''){
    try{ history.pushState({ looka:1, page:'' }, '', location.pathname + location.search); }catch(e){}
  }
  restorePos('');
}

window.openPage = function(id, anchor){
  const was = curPage();
  if(!silent) savePos();
  const r = _open.apply(this, arguments);
  if(silent || was === id) return r;
  try{
    history.pushState({ looka:1, page:id }, '', '#' + id);
    stack.push(id);
  }catch(e){}
  return r;
};

window.closePage = function(noScroll){
  if(silent) return _close.apply(this, arguments);
  const self = this;
  toHome(()=>_close.call(self, true));   /* true = не прыгать наверх, вернём на прежнее место */
};

if(typeof _home === 'function'){
  window.goHome = function(){
    if(silent) return _home.apply(this, arguments);
    const args = arguments, self = this;
    toHome(()=>_home.apply(self, args));
  };
}

window.addEventListener('popstate', function(e){
  const st = e.state || {};
  const hashId = (location.hash.slice(1).split('/')[0] || '');
  const want = st.looka ? (st.page || '') : pageOf(hashId);
  if(stack.length > 1) stack.pop();
  savePos();
  silent = true;
  try{
    if(want && isPage(want)){
      if(curPage() !== want) _open.call(window, want);
    } else {
      _close.call(window, true);
      document.body.classList.remove('subpage','beauty-mode');
      document.querySelectorAll('.pageview').forEach(p=>p.classList.remove('active-page'));
    }
    restorePos(want || '');
  } finally {
    /* снимаем флаг после того, как отработают все обёртки openPage */
    setTimeout(()=>{ silent = false; }, 120);
  }
});

/* прямая ссылка вида looka.ru/#methodPage открывает нужный раздел */
function fromHash(){
  let id = location.hash.slice(1);
  const slash = id.indexOf('/');
  if(slash > 0) id = id.slice(0, slash);   /* #myPage/share — вкладку восстановит сама страница */
  /* Короткое имя из адреса нужно сперва превратить в настоящий номер раздела.
     Раньше сюда уходило само имя: по ссылке #docs браузер находил в разметке
     якорь с таким же id внутри другой страницы — и не открывалось ничего,
     человек попадал на главную. */
  const real = pageOf(id);
  if(real && curPage() !== real){
    silent = true;
    try{ _open.call(window, real); } finally { setTimeout(()=>{ silent = false; }, 120); }
  }
}
/* #beauty — это не обычная страница, а режим: восстанавливаем его отдельно */
function fromHashBeauty(){
  if(location.hash.slice(1) !== 'beauty') return false;
  if(window.openBeauty){ openBeauty(); return true; }
  return false;
}
if(document.readyState !== 'loading') setTimeout(()=>{ if(!fromHashBeauty()) fromHash(); }, 350);
else document.addEventListener('DOMContentLoaded', ()=>setTimeout(()=>{ if(!fromHashBeauty()) fromHash(); }, 350));
})();
