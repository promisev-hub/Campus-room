/* Campus Room — call-push.js
   - crCallPush(callId, "ring"|"missed"): asks the server to send a real push to the person being called
   - turns on-notification prompt (once every 3 days) so call alerts can reach a closed app
   - tapping a missed-call alert (or a missed call in the bell) opens the right place
   Switch off: window.CR_CALL_PUSH=false before this file loads. */
(function(){
if(window.__crCallPush||window.CR_CALL_PUSH===false)return;window.__crCallPush=1;

function authUser(){try{return firebase.auth().currentUser}catch(e){return null}}
function ready(){return !!(window.CU&&window.CU.uid&&window.db)}

/* ---- ask the server to push (server checks the call is really yours) ---- */
window.crCallPush=function(callId,kind){
  try{
    var u=authUser();if(!u||!callId)return;
    u.getIdToken().then(function(t){
      fetch("/api/pushevent",{method:"POST",keepalive:true,headers:{"Content-Type":"application/json",Authorization:"Bearer "+t},body:JSON.stringify({action:"callpush",callId:String(callId),kind:kind==="missed"?"missed":"ring"})}).catch(function(){});
    }).catch(function(){});
  }catch(e){}
};

/* ---- open the chat with the person who called ---- */
function openChatWith(uid,name,photo){
  try{
    if(typeof goTab==="function")goTab("chat");
    if(typeof openRealChat==="function")openRealChat(uid,name||"Friend",(name||"F").charAt(0).toUpperCase(),photo||"",false);
  }catch(e){}
}
document.addEventListener("click",function(e){
  var it=e.target.closest&&e.target.closest("#nt-page .nt-item[data-n]");if(!it)return;
  var id=it.getAttribute("data-n")||"";if(id.indexOf("missed_")!==0)return;
  if(!ready())return;
  window.db.collection("notifications").doc(id).get().then(function(d){
    if(!d.exists)return;var n=d.data();
    var pg=document.getElementById("nt-page");if(pg)pg.classList.remove("open");
    openChatWith(n.fromUid,n.fromName,n.fromPhoto);
  }).catch(function(){});
},true);

/* ---- tapping a push while the app is already open ---- */
function handleUrl(url){
  try{
    var q=String(url||"");
    if(q.indexOf("missed=")>-1&&typeof window.crOpenNotifications==="function")window.crOpenNotifications();
  }catch(e){}
}
if(navigator.serviceWorker){
  navigator.serviceWorker.addEventListener("message",function(e){if(e.data&&e.data.type==="crNotifClick")handleUrl(e.data.url)});
}
/* ---- opened from a push (app was closed) ---- */
(function(){
  var p=new URLSearchParams(location.search);
  if(!p.get("missed"))return;
  var n=0,iv=setInterval(function(){n++;
    if(ready()&&typeof window.crOpenNotifications==="function"){clearInterval(iv);setTimeout(function(){window.crOpenNotifications()},600);try{history.replaceState(null,"",location.pathname)}catch(e){}}
    else if(n>60)clearInterval(iv);
  },1000);
})();

/* ---- "turn on call alerts" prompt ---- */
function nudge(){
  try{
    if(!("Notification" in window)||Notification.permission!=="default")return;
    var K="cr_callalert_ask",last=+localStorage.getItem(K)||0;
    if(Date.now()-last<3*86400000)return;
    if(document.getElementById("cr-callalert"))return;
    var d=document.createElement("div");d.id="cr-callalert";
    d.style.cssText="position:fixed;left:12px;right:12px;bottom:92px;z-index:9000;background:var(--card,#1a1230);color:var(--text,#fff);border:1px solid rgba(255,255,255,.14);border-radius:18px;padding:14px 14px 12px;box-shadow:0 12px 40px rgba(0,0,0,.5);font:14px/1.4 inherit";
    d.innerHTML='<div style="font-weight:800;font-size:15px;margin-bottom:4px">🔔 Don\u2019t miss calls</div><div style="opacity:.8;margin-bottom:12px">Turn on notifications so you get call alerts and missed calls, even when CampusRoom is closed.</div><div style="display:flex;gap:8px"><button id="cr-ca-yes" type="button" style="flex:1;border:0;border-radius:12px;padding:11px;font-weight:800;color:#fff;background:linear-gradient(135deg,var(--purple,#7B00FF),var(--p2,#a02cff));cursor:pointer">Turn on</button><button id="cr-ca-no" type="button" style="border:0;border-radius:12px;padding:11px 16px;background:rgba(255,255,255,.1);color:inherit;cursor:pointer">Later</button></div>';
    document.body.appendChild(d);
    function done(){try{localStorage.setItem(K,String(Date.now()))}catch(e){}d.remove()}
    d.querySelector("#cr-ca-no").onclick=done;
    d.querySelector("#cr-ca-yes").onclick=function(){done();try{if(typeof requestNotificationPermission==="function")requestNotificationPermission();else Notification.requestPermission()}catch(e){}};
  }catch(e){}
}
var t=0,iv2=setInterval(function(){t++;if(ready()){clearInterval(iv2);setTimeout(nudge,6000)}else if(t>300)clearInterval(iv2)},1000);
})();
