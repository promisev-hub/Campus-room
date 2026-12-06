(function(){
function whenUser(cb){
  if(typeof firebase==="undefined")return;
  var u=firebase.auth().currentUser;
  if(u){cb(u);return}
  var un=firebase.auth().onAuthStateChanged(function(x){if(x){un();cb(x)}});
}
function authFetch(body){
  return firebase.auth().currentUser.getIdToken().then(function(t){
    return fetch("/api/jamb",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+t},body:JSON.stringify(body)});
  }).then(function(r){return r.json()});
}
function openJamb(){
  var o=document.getElementById("jamb-overlay");
  if(!o){
    o=document.createElement("div");
    o.id="jamb-overlay";
    o.style.cssText="position:fixed;top:0;left:0;right:0;bottom:0;z-index:99999;background:#070b16;display:none;flex-direction:column;padding-top:env(safe-area-inset-top)";
    o.innerHTML='<div style="display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid #1f2a47"><button id="jamb-close" style="background:none;border:0;color:#6ea8ff;font-size:16px;padding:6px">&larr; Back</button><b style="color:#e8ecf5">JAMB Practice</b></div><iframe id="jamb-frame" style="flex:1;width:100%;border:0;background:#070b16"></iframe>';
    document.body.appendChild(o);
    document.getElementById("jamb-close").onclick=closeJamb;
  }
  document.getElementById("jamb-frame").src="/jamb-practice.html?embed=1&t="+Date.now();
  o.style.display="flex";
}
function closeJamb(){var o=document.getElementById("jamb-overlay");if(o)o.style.display="none";}
window.crOpenJamb=openJamb;
(window.crBackHandlers=window.crBackHandlers||[]).push(function(){
  var o=document.getElementById("jamb-overlay");
  if(o&&o.style.display==="flex"){closeJamb();return true}
  return false;
});
document.addEventListener("click",function(e){
  var t=e.target&&e.target.closest?e.target.closest("[data-jamb-open]"):null;
  if(t){e.preventDefault();openJamb();}
});
var adminState=null,checking=false;
function addSettings(){
  var tab=document.getElementById("tab-settings");
  if(!tab||adminState===false)return;
  var first=tab.querySelector(".settings-item");
  if(!first||tab.querySelector("#st-jamb"))return;
  if(adminState===null){
    if(checking)return;
    checking=true;
    whenUser(function(){
      authFetch({action:"status"}).then(function(j){adminState=!!j.admin;checking=false;if(adminState)addSettings();}).catch(function(){checking=false});
    });
    return;
  }
  var el=document.createElement("div");
  el.className="settings-item";
  el.id="st-jamb";
  el.setAttribute("onclick","crOpenJamb()");
  el.innerHTML='<div class="sico">💳</div><div><div class="stxt">JAMB payments</div><div class="ssub" id="st-jamb-sub">Approve student payments</div></div><span class="sarr">&rsaquo;</span>';
  first.parentNode.insertBefore(el,first);
  authFetch({action:"list"}).then(function(j){
    var n=(j.data||[]).length,s=document.getElementById("st-jamb-sub");
    if(s)s.textContent=n?n+" payment"+(n>1?"s":"")+" waiting for approval":"No payments waiting";
  }).catch(function(){});
}
var tries=0;
var iv=setInterval(function(){
  var tab=document.getElementById("tab-settings");
  if(tab){
    clearInterval(iv);
    new MutationObserver(function(){addSettings()}).observe(tab,{childList:true,subtree:true});
    addSettings();
  }else if(++tries>120)clearInterval(iv);
},500);
})();
