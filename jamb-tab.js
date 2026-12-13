(function(){
var SUBJ=[["english","English","📖"],["mathematics","Mathematics","➗"],["physics","Physics","⚛️"],["chemistry","Chemistry","🧪"],["biology","Biology","🧬"],["government","Government","🏛️"],["economics","Economics","📈"],["novels","Literature novels","📚"],["crk","CRK","✝️"],["irk","IRK","☪️"],["geography","Geography","🌍"],["commerce","Commerce","🛒"],["accounting","Accounting","🧾"],["agriculture","Agriculture","🌾"],["civiledu","Civic Education","🤝"],["history","History","📜"]];
var SHOW=8;
function css(){
  if(document.getElementById("cr-jt-css3"))return;
  var old=document.getElementById("cr-jt-css");
  if(old)old.remove();
  var s=document.createElement("style");
  s.id="cr-jt-css3";
  s.textContent=`
#jamb-overlay,#jamb-sec{--j-bg:var(--bg,#070b16);--j-card:var(--card,#0d1426);--j-bd:var(--border,#1f2a47);--j-mut:var(--muted,#9fb0d6);--j-off:var(--off,#e8ecf5);--j-pl:var(--plight,#6ea8ff);--j-g:linear-gradient(135deg,var(--purple,#6d5dfc),var(--p2,#3b82f6));--j-tint:rgba(var(--pr,59,130,246),.16)}
#jamb-overlay{position:fixed;top:0;left:0;right:0;bottom:0;z-index:99999;background:var(--j-bg);display:none;flex-direction:column;padding-top:env(safe-area-inset-top)}
.cr-jo-top{display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid var(--j-bd);color:var(--j-off)}
.cr-jo-top img{width:28px;height:28px;border-radius:8px}
.cr-jo-top b{font-family:var(--fd,inherit)}
.cr-jo-top span{color:var(--j-mut)}
#jamb-close{background:none;border:0;color:var(--j-pl);font-size:22px;padding:4px 6px}
#jamb-frame{flex:1;width:100%;border:0;background:var(--j-bg)}
#jamb-sec{margin:4px 0 18px;color:var(--j-off)}
.cr-jt-hero{display:flex;align-items:center;gap:12px;padding:16px;border-radius:20px;color:#fff;background:var(--j-g);box-shadow:0 10px 28px rgba(0,0,0,.25)}
.cr-jt-hero .tx{flex:1;min-width:0}
.cr-jt-hero b{display:block;font-family:var(--fd,inherit);font-size:calc(19px * var(--fs,1));line-height:1.2}
.cr-jt-hero small{display:block;margin-top:3px;opacity:.92;font-size:calc(12.5px * var(--fs,1));line-height:1.4}
.cr-jt-hero button{flex:0 0 auto;border:0;border-radius:12px;padding:11px 16px;background:#fff;color:#111;font-weight:700;font-family:inherit;font-size:calc(14px * var(--fs,1));cursor:pointer}
.cr-jt-lbl{margin:16px 2px 8px;font-size:calc(11.5px * var(--fs,1));font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:var(--j-mut)}
.cr-jt-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
.cr-jt-tile{display:flex;align-items:center;gap:10px;padding:12px;border-radius:14px;border:1px solid var(--j-bd);background:var(--j-card);color:var(--j-off);cursor:pointer;font-size:calc(14px * var(--fs,1));min-width:0}
.cr-jt-tile .ic{flex:0 0 auto;width:34px;height:34px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:18px;background:var(--j-tint)}
.cr-jt-tile .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
`;
  document.head.appendChild(s);
}
function openJamb(subject){
  css();
  try{if(window.crThemeBtn)window.crThemeBtn()}catch(e){}
  var o=document.getElementById("jamb-overlay");
  if(!o){
    o=document.createElement("div");
    o.id="jamb-overlay";
    o.innerHTML='<div class="cr-jo-top"><button type="button" id="jamb-close">&larr;</button><img src="/icon-192.png" alt=""><b>CampusRoom</b><span>JAMB Practice</span></div><iframe id="jamb-frame"></iframe>';
    document.body.appendChild(o);
    document.getElementById("jamb-close").onclick=closeJamb;
  }
  var q="/jamb-practice.html?embed=1&t="+Date.now();
  if(subject)q+="&subject="+encodeURIComponent(subject);
  document.getElementById("jamb-frame").src=q;
  o.style.display="flex";
}
function closeJamb(){
  var o=document.getElementById("jamb-overlay");
  if(o){o.style.display="none";document.getElementById("jamb-frame").src="about:blank"}
}
window.crOpenJamb=openJamb;
(window.crBackHandlers=window.crBackHandlers||[]).push(function(){
  var o=document.getElementById("jamb-overlay");
  if(o&&o.style.display==="flex"){closeJamb();return true}
  return false;
});
document.addEventListener("click",function(e){
  var t=e.target&&e.target.closest?e.target.closest("[data-jamb-open]"):null;
  if(t){e.preventDefault();openJamb(t.getAttribute("data-subject")||"")}
});
function isAsp(){try{return typeof CU!=="undefined"&&CU&&CU.role==="Aspirant"}catch(e){return false}}
function aspSection(){
  var tp=document.getElementById("tp-ter"),has=document.getElementById("jamb-sec");
  if(!tp)return;
  if(!isAsp()){if(has)has.remove();return}
  if(has){if(tp.firstElementChild!==has)tp.insertBefore(has,tp.firstChild);return}
  css();
  var tiles=SUBJ.slice(0,SHOW).map(function(s){
    return '<div class="cr-jt-tile" data-jamb-open="1" data-subject="'+s[0]+'"><span class="ic">'+s[2]+'</span><span class="nm">'+s[1]+'</span></div>';
  }).join("");
  tiles+='<div class="cr-jt-tile" data-jamb-open="1" data-subject=""><span class="ic">➕</span><span class="nm">All subjects</span></div>';
  var el=document.createElement("div");
  el.id="jamb-sec";
  el.innerHTML='<div class="cr-jt-hero"><div class="tx"><b>🎓 JAMB Practice</b><small>Timed tests from real past questions. Pick a subject and go.</small></div><button type="button" data-jamb-open="1" data-subject="">Start</button></div><div class="cr-jt-lbl">Quick start</div><div class="cr-jt-grid">'+tiles+'</div>';
  tp.insertBefore(el,tp.firstChild);
}
setInterval(aspSection,1000);
})();
