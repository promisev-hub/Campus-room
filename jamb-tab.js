(function(){
var SUBJ=[["english","English","📖"],["mathematics","Mathematics","➗"],["physics","Physics","⚛️"],["chemistry","Chemistry","🧪"],["biology","Biology","🧬"],["government","Government","🏛️"],["economics","Economics","📈"],["novels","Literature novels","📚"],["crk","CRK","✝️"],["irk","IRK","☪️"],["geography","Geography","🌍"],["commerce","Commerce","🛒"],["accounting","Accounting","🧾"],["agriculture","Agriculture","🌾"],["civiledu","Civic Education","🤝"],["history","History","📜"]];
function css(){
  if(document.getElementById("cr-jt-css"))return;
  var s=document.createElement("style");
  s.id="cr-jt-css";
  s.textContent=`
#jamb-overlay{position:fixed;top:0;left:0;right:0;bottom:0;z-index:99999;background:var(--bg,#070b16);display:none;flex-direction:column;padding-top:env(safe-area-inset-top)}
.cr-jo-top{display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid var(--border,#1f2a47);color:var(--off,#e8ecf5)}
.cr-jo-top img{width:28px;height:28px;border-radius:8px}
.cr-jo-top b{font-family:var(--fd,inherit)}
.cr-jo-top span{color:var(--muted,#9fb0d6)}
#jamb-close{background:none;border:0;color:var(--plight,#6ea8ff);font-size:22px;padding:4px 6px}
#jamb-frame{flex:1;width:100%;border:0;background:var(--bg,#070b16)}
.cr-jh{margin:6px 0 4px}
.cr-jh .t{font-family:var(--fd,inherit);font-weight:700;font-size:calc(18px * var(--fs,1))}
.cr-jh .s{font-size:calc(12.5px * var(--fs,1));color:var(--muted);margin-top:2px}
.cr-jrow{display:flex;align-items:center;gap:12px;padding:11px 2px;border-bottom:1px solid var(--border);cursor:pointer}
.cr-jrow .ic{width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:20px;background:var(--glass);background:rgba(var(--pr),.16)}
.cr-jrow .nm{flex:1;font-size:calc(15px * var(--fs,1))}
.cr-jrow .ar{color:var(--muted);font-size:20px}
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
  if(has){if(tp.lastElementChild!==has)tp.appendChild(has);return}
  css();
  var rows=SUBJ.map(function(s){
    return '<div class="cr-jrow" data-jamb-open="1" data-subject="'+s[0]+'"><span class="ic">'+s[2]+'</span><span class="nm">'+s[1]+'</span><span class="ar">&rsaquo;</span></div>';
  }).join("");
  rows+='<div class="cr-jrow" data-jamb-open="1" data-subject=""><span class="ic">➕</span><span class="nm">More subjects</span><span class="ar">&rsaquo;</span></div>';
  var el=document.createElement("div");
  el.id="jamb-sec";
  el.style.cssText="margin:22px 0 90px";
  el.innerHTML='<div class="cr-jh"><div class="t">🎓 JAMB Practice</div><div class="s">Pick a subject for a timed test of past questions.</div></div>'+rows;
  tp.appendChild(el);
}
setInterval(aspSection,1000);
})();
