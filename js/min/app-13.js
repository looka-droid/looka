(function(){
var FIT = 'row-fit', MAXW = 820, rng = null;
function shaped(el){
var k = el.children;
if(k.length < 2 || k.length > 4) return false;
var ic = k[0];
if(ic.tagName !== 'I' && ic.tagName !== 'EM') return false;
if(ic.children.length) return false;
if((ic.textContent || '').trim().length > 3) return false;
for(var n = 1; n < k.length; n++){
var t = k[n].tagName;
if(t !== 'B' && t !== 'STRONG' && t !== 'SPAN' && t !== 'EM' && t !== 'P') return false;
if(k[n].children.length) return false;
}
return true;
}
function textWidth(el){
if(!rng) rng = document.createRange();
var max = 0;
for(var n = 1; n < el.children.length; n++){
var c = el.children[n];
if(!(c.textContent || '').trim()) continue;
rng.selectNodeContents(c);
var rs = rng.getClientRects();
if(rs.length > 1) return -1;
if(rs.length) max = Math.max(max, rs[0].width);
}
return max;
}
function scope(){
var act = document.querySelector('.pageview.active-page');
return (document.body.classList.contains('subpage') && act) ? act : document;
}
function pass(){
if(document.hidden) return;
var want = [], el, i, r, cs, inner, w;
if(window.innerWidth <= MAXW){
var all = scope().querySelectorAll('div,button,a,li,figure');
for(i = 0; i < all.length; i++){
el = all[i];
if(!shaped(el)) continue;
r = el.getBoundingClientRect();
if(r.width < 300 || r.height < 44) continue;
cs = getComputedStyle(el);
if(cs.display === 'none' || cs.visibility === 'hidden') continue;
inner = r.width - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
if(inner < 220) continue;
if(!el.classList.contains(FIT)){ w = textWidth(el); if(w < 0 || w > inner * 0.66) continue; }
want.push(el);
}
var seen = [], g, par, kids, m, c, rc;
for(g = 0; g < want.length; g++){
par = want[g].parentElement;
if(!par || seen.indexOf(par) >= 0) continue;
seen.push(par);
kids = par.children;
for(m = 0; m < kids.length; m++){
c = kids[m];
if(want.indexOf(c) >= 0 || !shaped(c)) continue;
rc = c.getBoundingClientRect();
if(rc.width < 300 || rc.height < 44) continue;
want.push(c);
}
}
}
var had = document.querySelectorAll('.' + FIT);
for(i = 0; i < had.length; i++) if(want.indexOf(had[i]) < 0 && (scope() === document || scope().contains(had[i]))) had[i].classList.remove(FIT);
for(i = 0; i < want.length; i++) if(!want[i].classList.contains(FIT)) want[i].classList.add(FIT);
}
var t = null;
function later(){ clearTimeout(t); t = setTimeout(pass, 300); }
function worth(n){ return n && n.nodeType === 1 && n.children && n.children.length > 0 && !/^(I|B|SPAN|EM|SVG)$/i.test(n.tagName); }
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', later);
else later();
window.addEventListener('load', later);
window.addEventListener('resize', later);
window.addEventListener('orientationchange', later);
try{
new MutationObserver(function(ms){
for(var i = 0; i < ms.length; i++){
var an = ms[i].addedNodes; if(an && an.length){ for(var q = 0; q < an.length; q++){ if(worth(an[q])){ later(); return; } } }
}
}).observe(document.body, {childList:true, subtree:true});
}catch(e){}
try{
var cw = new MutationObserver(later);
cw.observe(document.body, {attributes:true, attributeFilter:['class']});
var pv = document.querySelectorAll('.pageview,.my-pane,.tp-card,#toolPanel');
for(var j = 0; j < pv.length; j++) cw.observe(pv[j], {attributes:true, attributeFilter:['class','style']});
}catch(e){}
document.addEventListener('click', later, true);
})();
