(function(){
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}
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
function openJamb(subject){
  var o=document.getElementById("jamb-overlay");
  if(!o){
    o=document.createElement("div");
    o.id="jamb-overlay";
    o.style.cssText="position:fixed;top:0;left:0;right:0;bottom:0;z-index:99999;background:#070b16;display:none;flex-direction:column;padding-top:env(safe-area-inset-top)";
    o.innerHTML='<div style="display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid #1f2a47"><button id="jamb-close" style="background:none;border:0;color:#6ea8ff;font-size:16px;padding:6px">&larr; Back</button><b style="color:#e8ecf5">JAMB Practice</b></div><iframe id="jamb-frame" style="flex:1;width:100%;border:0;background:#070b16"></iframe>';
    document.body.appendChild(o);
    document.getElementById("jamb-close").onclick=closeJamb;
  }
  var q="/jamb-practice.html?embed=1&t="+Date.now();
  if(subject)q+="&subject="+encodeURIComponent(subject);
  document.getElementById("jamb-frame").src=q;
  o.style.display="flex";
}
function closeJamb(){var o=document.getElementById("jamb-overlay");if(o){o.style.display="none";document.getElementById("jamb-frame").src="about:blank"}}
window.crOpenJamb=openJamb;
(window.crBackHandlers=window.crBackHandlers||[]).push(function(){
  var o=document.getElementById("jamb-overlay");
  if(o&&o.style.display==="flex"){closeJamb();return true}
  return false;
});
document.addEventListener("click",function(e){
  var t=e.target&&e.target.closest?e.target.closest("[data-jamb-open]"):null;
  if(t){e.preventDefault();openJamb(t.getAttribute("data-subject")||"");}
  var d=e.target&&e.target.closest?e.target.closest("[data-jd]"):null;
  if(d){
    d.disabled=true;
    authFetch({action:"decide",id:d.getAttribute("data-jd"),decision:d.getAttribute("data-dec")}).then(loadList).catch(loadList);
  }
  var r=e.target&&e.target.closest?e.target.closest("#jamb-admin-ref"):null;
  if(r)loadList();
});
var SUBJ=[["english","English"],["mathematics","Mathematics"],["physics","Physics"],["chemistry","Chemistry"],["biology","Biology"],["government","Government"],["economics","Economics"],["novels","Literature novels"],["crk","CRK"],["irk","IRK"],["geography","Geography"],["commerce","Commerce"],["accounting","Accounting"],["agriculture","Agriculture"],["civiledu","Civic Education"],["history","History"]];
function isAsp(){try{return typeof CU!=="undefined"&&CU&&CU.role==="Aspirant"}catch(e){return false}}
var ROW='display:flex;align-items:center;padding:14px 4px;border-bottom:1px solid var(--border);cursor:pointer';
function aspSection(){
  var tp=document.getElementById("tp-ter"),has=document.getElementById("jamb-sec");
  if(!tp)return;
  if(!isAsp()){if(has)has.remove();return}
  if(has){if(tp.lastElementChild!==has)tp.appendChild(has);return}
  var rows=SUBJ.map(function(s){
    return '<div data-jamb-open="1" data-subject="'+s[0]+'" style="'+ROW+'"><span style="flex:1;font-size:15px">'+s[1]+'</span><span style="color:var(--muted)">&rsaquo;</span></div>';
  }).join("");
  rows+='<div data-jamb-open="1" data-subject="" style="'+ROW+'"><span style="flex:1;font-size:15px">More subjects</span><span style="color:var(--muted)">&rsaquo;</span></div>';
  var el=document.createElement("div");
  el.id="jamb-sec";
  el.style.cssText="margin:22px 0 90px";
  el.innerHTML='<div class="cr-tl">🎓 JAMB Practice</div><div style="font-size:12px;color:var(--muted);margin:0 0 6px">Pick a subject for a timed test of past questions.</div>'+rows;
  tp.appendChild(el);
}
var adminState=null,checking=false,lastTry=0;
function render(list){
  var sub=document.getElementById("jamb-admin-sub"),box=document.getElementById("jamb-admin-list");
  if(!sub||!box)return;
  sub.textContent=list.length?list.length+" waiting for approval":"No payments waiting";
  box.innerHTML=list.map(function(p){
    return '<div style="border:1px solid var(--border);border-radius:12px;padding:12px;margin:8px 0;background:var(--card)"><div style="font-weight:600">'+esc(p.name)+'</div><div style="font-size:12px;color:var(--muted);margin:3px 0 10px">Ref: '+esc(p.ref)+' · '+esc(p.amount)+' · '+esc(new Date(p.createdAt).toLocaleString())+'</div><div style="display:flex;gap:8px"><button class="btn btn-p" data-jd="'+esc(p.id)+'" data-dec="approve" style="flex:1;justify-content:center">Approve</button><button class="btn btn-g" data-jd="'+esc(p.id)+'" data-dec="reject" style="flex:1;justify-content:center">Reject</button></div></div>';
  }).join("");
}
function loadList(){
  if(!document.getElementById("jamb-admin-sec"))return;
  authFetch({action:"list"}).then(function(j){render(j.data||[])}).catch(function(){});
}
function adminSection(){
  var tab=document.getElementById("tab-settings");
  if(!tab||adminState===false)return;
  if(adminState===null){
    if(checking||Date.now()-lastTry<10000)return;
    checking=true;lastTry=Date.now();
    whenUser(function(){
      authFetch({action:"status"}).then(function(j){
        checking=false;
        if(j&&typeof j.admin==="boolean")adminState=j.admin;
      }).catch(function(){checking=false});
    });
    return;
  }
  if(document.getElementById("jamb-admin-sec"))return;
  var d=document.createElement("div");
  d.innerHTML='<div id="jamb-admin-sec" style="margin:12px;padding:14px;border:1px solid var(--border);border-radius:16px;background:var(--card)"><div style="font-weight:700;font-size:16px">💳 JAMB payments</div><div style="font-size:12px;color:var(--muted);margin:4px 0 6px" id="jamb-admin-sub">Loading…</div><div id="jamb-admin-list"></div><button class="btn btn-g" id="jamb-admin-ref" style="width:100%;justify-content:center;margin-top:6px">Refresh</button></div>';
  tab.insertBefore(d.firstChild, tab.firstChild);
  loadList();
}
try{
  firebase.auth().onAuthStateChanged(function(){
    adminState=null;lastTry=0;checking=false;
    var e=document.getElementById("jamb-admin-sec");
    if(e)e.remove();
  });
}catch(e){}
setInterval(function(){aspSection();adminSection()},1000);
setInterval(function(){if(document.visibilityState==="visible")loadList()},30000);
})();
