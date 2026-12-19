(function(){
if(typeof firebase==="undefined")return;
var VAPID="BHGc6DqZrcT6QL8hQwLSH1G3l5qW00c7LrdV5uPswMsvfQIHQeEGg_yb6HB4XlD1BJi9kvEpAIaP9JfLhOZlbXI";
function msgSrc(){
  var s=document.querySelector('script[src*="firebase-app"]');
  if(!s)return null;
  return s.src.replace("firebase-app-compat","firebase-messaging-compat").replace(/firebase-app(\.js)/,"firebase-messaging$1");
}
function load(src){
  return new Promise(function(res,rej){
    var s=document.createElement("script");
    s.src=src;s.onload=res;s.onerror=rej;
    document.head.appendChild(s);
  });
}
async function register(){
  try{
    if(!("Notification" in window)||Notification.permission!=="granted")return;
    if(!firebase.auth().currentUser)return;
    if(!firebase.messaging){
      var src=msgSrc();
      if(!src)return;
      await load(src);
    }
    var reg=await navigator.serviceWorker.ready;
    var token=await firebase.messaging().getToken({vapidKey:VAPID,serviceWorkerRegistration:reg});
    if(!token)return;
    var t=await firebase.auth().currentUser.getIdToken();
    var rs=await fetch("/api/push",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+t},body:JSON.stringify({action:"save",token:token})});
    var rj=await rs.json().catch(function(){return{}});
    /* crheal: Google says this phone's registration is dead -> throw it away and register fresh (once) */
    if(rj&&rj.valid===false&&!window.__crPushRetry){window.__crPushRetry=1;
      try{await firebase.messaging().deleteToken()}catch(e){}
      try{var sb=await reg.pushManager.getSubscription();if(sb)await sb.unsubscribe()}catch(e){}
      return register();
    }
  }catch(e){console.log("push setup",e)}
}
var orig=window.requestNotificationPermission;
if(typeof orig==="function"){
  window.requestNotificationPermission=async function(){
    var r=await orig.apply(this,arguments);
    register();
    return r;
  };
}
firebase.auth().onAuthStateChanged(function(u){if(u)register()});
})();
(function(){
window.crPushEvent=function(toUid,type,text){
  try{
    var u=firebase.auth().currentUser;
    if(!u)return;
    u.getIdToken().then(function(t){
      fetch("/api/pushevent",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+t},body:JSON.stringify({toUid:toUid,type:type,text:text||""})}).catch(function(){});
    });
  }catch(e){}
};
})();
(function(){
function post(body){
  var u=firebase.auth().currentUser;
  if(!u)return;
  u.getIdToken().then(function(t){
    fetch("/api/pushevent",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+t},body:JSON.stringify(body)}).catch(function(){});
  });
}
try{
  var CR=firebase.firestore.CollectionReference;
  if(CR&&!CR.prototype._pm){
    var oa=CR.prototype.add;
    CR.prototype.add=function(data){
      var p=oa.apply(this,arguments);
      try{
        var par=this.parent;
        if(this.id==="messages"&&par&&par.parent&&par.parent.id==="chats"&&data){
          var chatId=par.id;
          var text=data.text||(data.imgURL?"📷 Photo":data.vidURL?"🎬 Video":"New message");
          p.then(function(){post({action:"message",chatId:chatId,text:String(text).slice(0,100)})}).catch(function(){});
        }
      }catch(e){}
      return p;
    };
    CR.prototype._pm=1;
  }
}catch(e){}
function syncSched(){
  try{
    if(typeof CU==="undefined"||!CU||!Array.isArray(CU.mySchedule))return;
    post({action:"sched_sync",items:CU.mySchedule.map(function(x){return {day:x.day,time:x.time,course:x.course}})});
  }catch(e){}
}
function wrap(name){
  var o=window[name];
  if(typeof o!=="function"||o._w)return;
  var w=async function(){var r=await o.apply(this,arguments);setTimeout(syncSched,500);return r};
  w._w=1;
  window[name]=w;
}
wrap("addMySchedule");
wrap("removeMySchedule");
var did=false;
firebase.auth().onAuthStateChanged(function(u){if(u&&!did){did=true;setTimeout(syncSched,6000)}});
})();
