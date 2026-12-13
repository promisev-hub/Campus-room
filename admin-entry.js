(function(){
if(window.__crAdminEntry)return;window.__crAdminEntry=1;
var isAdm=null,checking=false,lastUid="",autoOpened=false,retryAt=0;
function css(){
  if(document.getElementById("cr-adm-css"))return;
  var s=document.createElement("style");
  s.id="cr-adm-css";
  s.textContent=`
#cr-admin-overlay{position:fixed;top:0;left:0;right:0;bottom:0;z-index:99999;background:var(--bg,#070b16);display:none;flex-direction:column;padding-top:env(safe-area-inset-top)}
.cr-ao-top{display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid var(--border,#1f2a47);color:var(--off,#e8ecf5)}
.cr-ao-top b{font-family:var(--fd,inherit)}
.cr-ao-top span{color:var(--muted,#9fb0d6)}
#cr-admin-close{background:none;border:0;color:var(--plight,#6ea8ff);font-size:22px;padding:4px 6px}
#cr-admin-frame{flex:1;width:100%;border:0;background:var(--bg,#070b16)}
`;
  document.head.appendChild(s);
}
function openAdmin(){
  css();
  try{if(window.crThemeBtn)window.crThemeBtn()}catch(e){}
  var o=document.getElementById("cr-admin-overlay");
  if(!o){
    o=document.createElement("div");
    o.id="cr-admin-overlay";
    o.innerHTML='<div class="cr-ao-top"><button type="button" id="cr-admin-close">&larr;</button><b>🛡️ Admin</b><span>CampusRoom</span></div><iframe id="cr-admin-frame"></iframe>';
    document.body.appendChild(o);
    document.getElementById("cr-admin-close").onclick=closeAdmin;
  }
  document.getElementById("cr-admin-frame").src="/admin.html?embed=1&t="+Date.now();
  o.style.display="flex";
}
function closeAdmin(){
  var o=document.getElementById("cr-admin-overlay");
  if(o){o.style.display="none";document.getElementById("cr-admin-frame").src="about:blank"}
}
window.crOpenAdmin=openAdmin;
(window.crBackHandlers=window.crBackHandlers||[]).push(function(){
  var o=document.getElementById("cr-admin-overlay");
  if(o&&o.style.display==="flex"){closeAdmin();return true}
  return false;
});
function addRow(){
  if(!isAdm)return;
  var m=document.querySelector('.cs-tile[data-a="market"]')||document.querySelector('.cs-row[data-a="market"]');
  if(!m||!m.parentNode)return;
  if(m.parentNode.querySelector("[data-cr-admin]"))return;
  var r=m.cloneNode(true);
  r.removeAttribute("id");
  r.setAttribute("data-a","cradmin");
  r.setAttribute("data-cr-admin","1");
  var ic=r.querySelector(".t-ic")||r.querySelector(".r-ic"),lb=r.querySelector(".t-lb")||r.querySelector(".r-lb"),sb=r.querySelector(".r-sub");
  if(ic)ic.textContent="🛡️";
  if(lb)lb.textContent="Admin";
  if(sb)sb.textContent="Payments, ads, reports, users";
  m.parentNode.insertBefore(r,m.nextSibling);
}
function check(){
  var u=null;
  try{u=firebase.auth().currentUser}catch(e){}
  if(!u){isAdm=null;lastUid="";return}
  if(u.uid===lastUid&&isAdm!==null)return;
  if(checking||Date.now()<retryAt)return;
  checking=true;
  lastUid=u.uid;
  u.getIdToken().then(function(t){
    return fetch("/api/jamb",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+t},body:JSON.stringify({action:"status"})});
  }).then(function(r){return r.json()}).then(function(j){
    isAdm=!!(j&&j.admin);
    addRow();
    if(isAdm&&!autoOpened&&/[?&]admin=1/.test(location.search)){autoOpened=true;openAdmin()}
  }).catch(function(){isAdm=null;lastUid="";retryAt=Date.now()+60000}).then(function(){checking=false});
}
document.addEventListener("click",function(e){
  var t=e.target&&e.target.closest?e.target.closest("[data-cr-admin]"):null;
  if(!t)return;
  e.preventDefault();
  e.stopPropagation();
  openAdmin();
},true);
var flag=false;
new MutationObserver(function(){
  if(flag)return;
  flag=true;
  requestAnimationFrame(function(){flag=false;addRow()});
}).observe(document.body,{childList:true,subtree:true});
try{firebase.auth().onAuthStateChanged(function(){isAdm=null;lastUid="";setTimeout(check,800)})}catch(e){}
setInterval(check,5000);
})();
