/* Campus Room — alert-test.js
   Open  https://<your-site>/?alerttest=1  to check, step by step, why call alerts do or don't arrive on THIS phone.
   Also: window.crAlertTest() from the console. Safe: it only ever pushes to your own account. */
(function(){
if(window.__crAlertTest)return;window.__crAlertTest=1;
var VAPID="BHGc6DqZrcT6QL8hQwLSH1G3l5qW00c7LrdV5uPswMsvfQIHQeEGg_yb6HB4XlD1BJi9kvEpAIaP9JfLhOZlbXI";
var box,list;
function el(t,css,txt){var e=document.createElement(t);if(css)e.style.cssText=css;if(txt!=null)e.textContent=txt;return e}
function row(ok,title,detail){
  var r=el("div","padding:10px 12px;margin:8px 0;border-radius:12px;background:rgba(255,255,255,.07);font-size:14px;line-height:1.45");
  r.appendChild(el("b","display:block;color:"+(ok===true?"#4ade80":ok===false?"#f87171":"#fbbf24"),(ok===true?"OK  ":ok===false?"PROBLEM  ":"NOTE  ")+title));
  if(detail)r.appendChild(el("span","opacity:.85",detail));
  list.appendChild(r);return r;
}
function btn(label,fn){var b=el("button","display:block;width:100%;margin:8px 0;padding:13px;border:0;border-radius:12px;background:#2563eb;color:#fff;font-weight:700;font-size:15px",label);b.onclick=fn;list.appendChild(b);return b}
function token(){var u=firebase.auth().currentUser;return u?u.getIdToken():Promise.reject(new Error("not signed in"))}
function msgSrc(){var s=document.querySelector('script[src*="firebase-app"]');return s?s.src.replace("firebase-app-compat","firebase-messaging-compat").replace(/firebase-app(\.js)/,"firebase-messaging$1"):null}
function load(src){return new Promise(function(res,rej){var s=document.createElement("script");s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s)})}
async function registerPhone(){
  if(!firebase.messaging){var src=msgSrc();if(!src)throw new Error("messaging library not found");await load(src)}
  var reg=await navigator.serviceWorker.ready;
  /* throw away any old, dead registration first so Google hands out a brand-new one */
  try{await firebase.messaging().deleteToken()}catch(e){}
  try{var sub=await reg.pushManager.getSubscription();if(sub)await sub.unsubscribe()}catch(e){}
  var tk=await firebase.messaging().getToken({vapidKey:VAPID,serviceWorkerRegistration:reg});
  if(!tk)throw new Error("no token returned");
  var t=await token();
  var r=await fetch("/api/push",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+t},body:JSON.stringify({action:"save",token:tk})});
  if(!r.ok)throw new Error("server said "+r.status);
}
async function sendTest(){
  var t=await token();
  var r=await fetch("/api/pushevent",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+t},body:JSON.stringify({action:"alerttest"})});
  var j=await r.json().catch(function(){return{}});
  return {status:r.status,j:j};
}
async function run(){
  list.textContent="";
  var perm="unsupported";try{perm=Notification.permission}catch(e){}
  row(perm==="granted",
    "Notifications are "+perm+" for this site",
    perm==="granted"?"":perm==="denied"?"Blocked. In Chrome tap the lock icon next to the address, then Permissions, then Notifications, then Allow. Also check Android Settings, Apps, Chrome, Notifications.":"Tap the button below, then choose Allow.");
  if(perm==="default")btn("Turn on notifications",async function(){try{await Notification.requestPermission()}catch(e){}run()});
  var reg=null;try{reg=await navigator.serviceWorker.getRegistration()}catch(e){}
  row(!!(reg&&reg.active),"Background service is "+(reg&&reg.active?"running":"not running"),reg&&reg.active?"":"Close the app fully and open it again while online.");
  try{
    var sw=await (await fetch("/sw.js",{cache:"no-store"})).text();
    var v=/VERSION\s*=\s*'([^']+)'/.exec(sw);
    row(sw.indexOf("missedcall")>-1,"Server has the call-alert version of the service worker","Version: "+(v?v[1]:"?"));
    var cs=await (await fetch("/calls.js",{cache:"no-store"})).text();
    row(cs.indexOf("crCallPush")>-1,"Server has the latest calls.js","");
  }catch(e){row(null,"Couldn't read site files",String(e&&e.message||e))}
  row(typeof window.crCallPush==="function","This open page is running the new call code",typeof window.crCallPush==="function"?"":"This phone is running an OLD copy. Close the app completely (swipe it away) and open it again. Do this on BOTH phones.");
  var signed=false;try{signed=!!firebase.auth().currentUser}catch(e){}
  if(!signed){row(false,"Not signed in","Sign in first, then open this page again.");return}
  if(perm==="granted"){
    btn("Reset and register this phone",async function(b){try{await registerPhone();row(true,"This phone is registered","")}catch(e){row(false,"Registering failed",String(e&&e.message||e))}});
    btn("Send me a test call alert",async function(){
      try{
        var o=await sendTest(),j=o.j||{};
        if(o.status===429)return row(null,"Too many tests","Wait an hour.");
        if(o.status!==200)return row(false,"Server error "+o.status,JSON.stringify(j).slice(0,160));
        var s=j.sent||{};
        var mine="";try{mine=firebase.app().options.projectId}catch(e){}
        row(!j.serverProject||j.serverProject===mine?true:false,"Project match","Server sends from: "+(j.serverProject||"?")+" | This app is: "+mine+(j.serverProject&&j.serverProject!==mine?"  -> these must be the same project":""));
        if(!s.tokens)row(false,"The server has NO registered phone for you","Tap 'Reset and register this phone' above, then test again.");
        else if(s.ok>0)row(true,"Server sent the alert to "+s.ok+" of "+s.tokens+" device(s)","Now look at your notification bar. If nothing shows, check Android battery settings for Chrome (set to Unrestricted) and that Do Not Disturb is off.");
        else row(false,"Google refused the alert","Details: "+(s.codes||[]).join(" | "));
      }catch(e){row(false,"Test failed",String(e&&e.message||e))}
    });
  }
  btn("Run the checks again",run);
  btn("Close",function(){box.remove();box=null});
}
window.crAlertTest=function(){
  if(box)return;
  box=el("div","position:fixed;inset:0;z-index:2147483000;background:#0b1020;color:#fff;overflow:auto;padding:18px 16px 40px;font-family:system-ui,sans-serif");
  box.appendChild(el("h2","margin:6px 0 4px;font-size:20px","Call alert check"));
  box.appendChild(el("div","opacity:.7;font-size:13px","Run this on the phone that should RECEIVE calls."));
  box.id="cr-alert-box";list=el("div","");box.appendChild(list);document.body.appendChild(box);run();
};
if(/[?&]alerttest=/.test(location.search)){
  var n=0,iv=setInterval(function(){n++;try{if(firebase.auth().currentUser||n>40){clearInterval(iv);window.crAlertTest()}}catch(e){if(n>40)clearInterval(iv)}},500);
}
})();
