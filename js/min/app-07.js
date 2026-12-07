(function(){
'use strict';
if(window.__histOn) return; window.__histOn = true;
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
const _open = window.openPage;
const _close = window.closePage;
const _home = window.goHome;
if(typeof _open !== 'function') return;
let silent = false;
let stack = [];
try{ history.scrollRestoration = 'manual'; }catch(e){}
const KEY = 'looka_scrollpos';
let POS = {};
try{ POS = JSON.parse(sessionStorage.getItem(KEY) || '{}') || {}; }catch(e){}
const viewId = ()=>curPage() || '';
const scrollY = ()=>window.pageYOffset || document.documentElement.scrollTop || 0;
function savePos(){
POS[viewId()] = scrollY();
try{ sessionStorage.setItem(KEY, JSON.stringify(POS)); }catch(e){}
}
function restorePos(id, tries){
const want = POS[id] || 0;
if(!want){ window.scrollTo(0, 0); return; }
let n = tries || 0;
const go = ()=>{
const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
if(want > max && n < 12){ n++; return setTimeout(go, 70); }
window.scrollTo({ top: Math.min(want, max), behavior: 'auto' });
};
requestAnimationFrame(()=>requestAnimationFrame(go));
}
let st = null;
window.addEventListener('scroll', ()=>{ clearTimeout(st); st = setTimeout(savePos, 260); }, { passive:true });
window.addEventListener('beforeunload', savePos);
stack = [curPage()];
try{ history.replaceState({ looka:1, page: curPage() }, '', location.href); }catch(e){}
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
toHome(()=>_close.call(self, true));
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
setTimeout(()=>{ silent = false; }, 120);
}
});
function fromHash(){
let id = location.hash.slice(1);
const slash = id.indexOf('/');
if(slash > 0) id = id.slice(0, slash);
const real = pageOf(id);
if(real && curPage() !== real){
silent = true;
try{ _open.call(window, real); } finally { setTimeout(()=>{ silent = false; }, 120); }
}
}
function fromHashBeauty(){
if(location.hash.slice(1) !== 'beauty') return false;
if(window.openBeauty){ openBeauty(); return true; }
return false;
}
if(document.readyState !== 'loading') setTimeout(()=>{ if(!fromHashBeauty()) fromHash(); }, 350);
else document.addEventListener('DOMContentLoaded', ()=>setTimeout(()=>{ if(!fromHashBeauty()) fromHash(); }, 350));
})();
