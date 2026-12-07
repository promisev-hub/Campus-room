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
    await fetch("/api/push",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+t},body:JSON.stringify({action:"save",token:token})});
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
