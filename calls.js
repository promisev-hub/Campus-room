(function(){
if(window.crCalls)return;
var TIMEOUT=45000,RING_MAX=60000;
var S={call:null,ac:null,ringT:null,warned:false,listenFor:"",unsubIn:null};
var api=window.crCalls={state:S,ui:null};

function db(){return firebase.firestore()}
function TS(){return firebase.firestore.FieldValue.serverTimestamp()}
function myUid(){try{var u=firebase.auth().currentUser;return u?u.uid:""}catch(e){return ""}}
function myName(){try{return (CU&&(CU.name||CU.displayName))||"Someone"}catch(e){return "Someone"}}
function myPhoto(){try{return (CU&&(CU.photoURL||CU.photo))||""}catch(e){return ""}}
function toast(m){try{showToast(m)}catch(e){try{alert(m)}catch(_){}}}
function log(){try{console.log.apply(console,["[calls]"].concat([].slice.call(arguments)))}catch(e){}}
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}
function fmt(sec){var m=Math.floor(sec/60),s=sec%60;return m+":"+(s<10?"0":"")+s}
function col(id,name){return db().collection("calls").doc(id).collection(name)}
function stopStream(s){try{if(s)s.getTracks().forEach(function(t){t.stop()})}catch(e){}}
function kindWord(t){return t==="video"?"video":"voice"}

/* ---------- sounds ---------- */
function tone(f,ms){
  try{
    var A=window.AudioContext||window.webkitAudioContext;
    if(!A)return;
    S.ac=S.ac||new A();
    if(S.ac.state==="suspended")S.ac.resume();
    var o=S.ac.createOscillator(),g=S.ac.createGain();
    o.type="sine";o.frequency.value=f;g.gain.value=0.12;
    o.connect(g);g.connect(S.ac.destination);
    o.start();o.stop(S.ac.currentTime+ms/1000);
  }catch(e){}
}
function stopRing(){
  if(S.ringT){clearInterval(S.ringT);S.ringT=null}
  try{if(navigator.vibrate)navigator.vibrate(0)}catch(e){}
}
function ring(kind){
  stopRing();
  if(!kind)return;
  var step=function(){
    if(kind==="in"){
      tone(880,350);setTimeout(function(){tone(660,350)},450);
      try{if(navigator.vibrate)navigator.vibrate([400,200,400])}catch(e){}
    }else tone(440,600);
  };
  step();
  S.ringT=setInterval(step,kind==="in"?2200:3200);
}
document.addEventListener("click",function(){try{if(S.ac&&S.ac.state==="suspended")S.ac.resume()}catch(e){}},true);

/* ---------- network and media ---------- */
function getIce(){
  var fallback={iceServers:[{urls:["stun:stun.l.google.com:19302","stun:stun.cloudflare.com:3478"]}]};
  var u=null;
  try{u=firebase.auth().currentUser}catch(e){}
  if(!u)return Promise.resolve(fallback);
  return u.getIdToken().then(function(t){
    return fetch("/api/push",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+t},body:JSON.stringify({action:"turn"})});
  }).then(function(r){return r.json()}).then(function(j){
    if(j&&j.iceServers&&j.iceServers.length){
      if(!j.relay&&!S.warned){S.warned=true;log("relay not ready",j.missing||j.error||"");toast("Calls may fail on some mobile networks (relay not ready)")}
      return {iceServers:j.iceServers};
    }
    return fallback;
  }).catch(function(){return fallback});
}
function getMedia(video){return window.crFx?window.crFx.wrap(getMediaRaw(video),video):getMediaRaw(video);}
function getMediaRaw(video){
  return navigator.mediaDevices.getUserMedia({
    audio:{echoCancellation:true,noiseSuppression:true},
    video:video?{facingMode:"user",width:{ideal:640},height:{ideal:480}}:false
  });
}
function mediaError(e){
  var n=e&&e.name;
  if(n==="NotAllowedError"||n==="SecurityError")return "Allow microphone and camera permission for CampusRoom, then try again";
  if(n==="NotFoundError")return "No microphone or camera found on this phone";
  if(n==="NotReadableError")return "Another app is using the microphone or camera";
  return "";
}

/* ---------- peer connection ---------- */
function addCand(c,data){
  if(!c.pc)return;
  if(c.pc.remoteDescription){
    try{c.pc.addIceCandidate(new RTCIceCandidate(data)).catch(function(){})}catch(e){}
  }else c.pending.push(data);
}
function flush(c){
  var p=c.pending;c.pending=[];
  p.forEach(function(d){addCand(c,d)});
}
function makePC(c,ice){
  var pc=new RTCPeerConnection(ice);
  c.pc=pc;
  c.remote=new MediaStream();
  c.local.getTracks().forEach(function(t){pc.addTrack(t,c.local)});
  pc.ontrack=function(e){
    var list=(e.streams&&e.streams[0])?e.streams[0].getTracks():[e.track];
    list.forEach(function(t){if(c.remote.getTracks().indexOf(t)<0)c.remote.addTrack(t)});
    api.ui.remote(c);
  };
  pc.onicecandidate=function(e){
    if(!e.candidate)return;
    var j=e.candidate.toJSON?e.candidate.toJSON():e.candidate;
    if(!c.id){c.outCands.push(j);return}
    col(c.id,c.role==="caller"?"callerCandidates":"calleeCandidates").add(j).catch(function(){});
  };
  pc.oniceconnectionstatechange=function(){
    var st=pc.iceConnectionState;
    if(c.ended)return;
    if(st==="disconnected")api.ui.status(c,"Reconnecting...");
    else if(st==="connected"||st==="completed"){if(c.started)api.ui.status(c,"")}
    else if(st==="failed"){toast("The connection was lost");endCall(c)}
  };
  return pc;
}
function listenCands(c){
  var name=c.role==="caller"?"calleeCandidates":"callerCandidates";
  c.unsubs.push(col(c.id,name).onSnapshot(function(s){
    s.docChanges().forEach(function(ch){if(ch.type==="added")addCand(c,ch.doc.data())});
  },function(e){log("candidates",e&&e.code)}));
}
function watch(c){
  c.unsubs.push(db().collection("calls").doc(c.id).onSnapshot(function(s){
    if(!s.exists||S.call!==c||c.ended)return;
    var d=s.data();
    c.status=d.status;
    if(c.role==="caller"&&d.answer&&!c.answerSet&&c.pc){
      c.answerSet=true;
      c.pc.setRemoteDescription(d.answer).then(function(){flush(c)}).catch(function(e){log("answer",e);endCall(c)});
    }
    if(d.status==="accepted"&&!c.started){
      c.started=Date.now();
      ring(null);
      api.ui.connected(c);
    }
    if(["declined","ended","busy","missed"].indexOf(d.status)>-1)finish(c,d.status,false);
  },function(e){log("watch",e&&e.code)}));
}

/* ---------- finishing ---------- */
function cleanup(c){
  c.ended=true;
  c.timers.forEach(function(t){clearTimeout(t)});
  c.unsubs.forEach(function(u){try{u()}catch(e){}});
  stopStream(c.local);
  try{if(c.pc)c.pc.close()}catch(e){}
  ring(null);
  if(S.call===c)S.call=null;
  api.ui.hide(c);
}
function logMsg(c,reason,dur){
  var id=[myUid(),c.peerId].sort().join("_");
  var w=kindWord(c.type),icon=c.type==="video"?"\uD83D\uDCF9":"\uD83D\uDCDE";
  var text;
  if(reason==="ended"&&dur>0)text=icon+" "+(w==="video"?"Video":"Voice")+" call \u00B7 "+fmt(dur);
  else if(reason==="declined")text=icon+" "+(w==="video"?"Video":"Voice")+" call declined";
  else if(reason==="busy")text=icon+" "+(w==="video"?"Video":"Voice")+" call \u00B7 busy";
  else text=icon+" Missed "+w+" call";
  try{
    db().collection("chats").doc(id).collection("messages").add({text:text,senderId:myUid(),createdAt:TS()}).catch(function(e){log("chat log",e&&e.code)});
  }catch(e){}
}
function finish(c,reason,byMe){
  if(c.ended)return;
  var dur=c.started?Math.round((Date.now()-c.started)/1000):0;
  if(c.role==="caller")logMsg(c,reason,dur);
  if(c.role==="caller"&&!c.started&&c.id&&(reason==="missed"||reason==="ended"))missedCall(c);
  if(!byMe){
    var who=c.peerName||"They";
    if(reason==="declined")api.ui.notice(who+" declined the call");
    else if(reason==="busy")api.ui.notice(who+" is on another call");
    else if(reason==="missed")api.ui.notice(c.role==="callee"?"Missed "+kindWord(c.type)+" call from "+who:"No answer");
    else if(reason==="ended")api.ui.notice(c.started?"Call ended":(c.role==="callee"?"Missed "+kindWord(c.type)+" call from "+who:"Call ended"));
  }
  cleanup(c);
}
function setStatus(c,status){
  if(!c.id)return Promise.resolve();
  var u={status:status};
  if(status==="ended"||status==="declined"||status==="missed")u.endedAt=TS();
  return db().collection("calls").doc(c.id).update(u).catch(function(e){log("status",e&&e.code)});
}
function endCall(c){
  if(!c||c.ended)return;
  var reason=(c.role==="callee"&&!c.started)?"declined":"ended";
  setStatus(c,reason);
  finish(c,reason,true);
}
function fail(c,e){
  log("fail",e&&(e.code||e.message||e));
  var m=mediaError(e);
  if(!m&&e&&e.code==="permission-denied")m="Calls are not switched on yet. Add the calls rules in Firebase.";
  if(!m)m="Could not start the call";
  toast(m);
  if(c.id)setStatus(c,c.role==="callee"?"declined":"ended");
  cleanup(c);
}

/* ---------- caller ---------- */
async function start(type,peer){
  if(S.call){toast("You are already in a call");return}
  if(!myUid()){toast("Please log in first");return}
  if(!peer||!peer.uid){toast("Open a chat first");return}
  if(!window.RTCPeerConnection||!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){toast("Calls are not supported on this device");return}
  var c={role:"caller",type:type,peerId:peer.uid,peerName:peer.name||"Friend",peerPhoto:peer.photo||"",unsubs:[],timers:[],pending:[],outCands:[],status:"ringing"};
  S.call=c;
  api.ui.outgoing(c);
  try{
    if(typeof canMessage==="function"){
      var ok=await canMessage(peer.uid);
      if(!ok){cleanup(c);toast("Only friends can call each other");return}
    }
    var r=await Promise.all([getMedia(type==="video"),getIce()]);
    if(c.ended){stopStream(r[0]);return}
    c.local=r[0];
    api.ui.local(c);
    makePC(c,r[1]);
    var offer=await c.pc.createOffer();
    await c.pc.setLocalDescription(offer);
    var ref=db().collection("calls").doc();
    await ref.set({callerId:myUid(),calleeId:c.peerId,callerName:myName(),callerPhoto:myPhoto(),type:type,status:"ringing",offer:{type:offer.type,sdp:offer.sdp},createdAt:TS()});
    if(c.ended){setStatus({id:ref.id},"ended");return}
    c.id=ref.id;
    c.outCands.forEach(function(j){col(c.id,"callerCandidates").add(j).catch(function(){})});
    c.outCands=[];
    watch(c);
    listenCands(c);
    ring("out");
    c.timers.push(setTimeout(function(){
      if(S.call===c&&!c.started){setStatus(c,"missed");finish(c,"missed",true)}
    },TIMEOUT));
    pushRing(c);
  }catch(e){fail(c,e)}
}
function pushRing(c){
  /* crcall */
  try{if(typeof window.crCallPush==="function")window.crCallPush(c.id,"ring")}catch(e){}
}
function missedCall(c){
  try{
    if(typeof window.crCallPush==="function")window.crCallPush(c.id,"missed");
    db().collection("notifications").doc("missed_"+c.id).set({toUid:c.peerId,fromUid:myUid(),fromName:myName(),fromPhoto:myPhoto(),fromUsername:"",type:c.type==="video"?"missedvideo":"missedcall",read:false,createdAt:TS()}).catch(function(e){log("missed note",e&&e.code)});
  }catch(e){}
}

/* ---------- callee ---------- */
function incoming(id,d){
  if(S.call){
    db().collection("calls").doc(id).update({status:"busy"}).catch(function(){});
    return;
  }
  var c={role:"callee",id:id,type:d.type||"audio",peerId:d.callerId,peerName:d.callerName||"Friend",peerPhoto:d.callerPhoto||"",offer:d.offer,unsubs:[],timers:[],pending:[],outCands:[],status:"ringing"};
  S.call=c;
  ring("in");
  api.ui.incoming(c);
  watch(c);
  c.timers.push(setTimeout(function(){
    if(S.call===c&&!c.started&&!c.accepting){finish(c,"missed",true)}
  },RING_MAX-5000));
}
async function accept(c){
  if(!c||c.ended||c.accepting)return;
  c.accepting=true;
  ring(null);
  api.ui.connecting(c);
  try{
    var r=await Promise.all([getMedia(c.type==="video"),getIce()]);
    if(c.ended){stopStream(r[0]);return}
    c.local=r[0];
    api.ui.local(c);
    makePC(c,r[1]);
    await c.pc.setRemoteDescription(c.offer);
    flush(c);
    var ans=await c.pc.createAnswer();
    await c.pc.setLocalDescription(ans);
    await db().collection("calls").doc(c.id).update({answer:{type:ans.type,sdp:ans.sdp},status:"accepted",startedAt:TS()});
    listenCands(c);
  }catch(e){fail(c,e)}
}
function listen(){
  var u=myUid();
  if(!u){
    if(S.unsubIn){try{S.unsubIn()}catch(e){}S.unsubIn=null}
    S.listenFor="";
    return;
  }
  if(S.listenFor===u)return;
  S.listenFor=u;
  if(S.unsubIn){try{S.unsubIn()}catch(e){}}
  S.unsubIn=db().collection("calls").where("calleeId","==",u).where("status","==","ringing").onSnapshot(function(s){
    s.docChanges().forEach(function(ch){
      if(ch.type!=="added")return;
      var d=ch.doc.data();
      var ms=(d.createdAt&&d.createdAt.toMillis)?d.createdAt.toMillis():Date.now();
      if(Date.now()-ms>RING_MAX)return;
      incoming(ch.doc.id,d);
    });
  },function(e){log("incoming listener",e&&e.code)});
}

/* ---------- in-call controls ---------- */
function toggleMute(c){
  var on=false;
  if(c.local)c.local.getAudioTracks().forEach(function(t){t.enabled=!t.enabled;on=!t.enabled});
  api.ui.flag(c,"mute",on);
}
function toggleCam(c){
  var off=false;
  if(c.local)c.local.getVideoTracks().forEach(function(t){t.enabled=!t.enabled;off=!t.enabled});
  api.ui.flag(c,"cam",off);
}
async function flip(c){
  try{
    c.facing=(c.facing==="environment")?"user":"environment";
    var ns=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:c.facing}}});
    var nt=ns.getVideoTracks()[0];if(window.crFx)nt=window.crFx.wrapTrack(nt);
    var snd=c.pc.getSenders().filter(function(s){return s.track&&s.track.kind==="video"})[0];
    if(snd)await snd.replaceTrack(nt);
    c.local.getVideoTracks().forEach(function(t){t.stop();c.local.removeTrack(t)});
    c.local.addTrack(nt);
    api.ui.local(c);
  }catch(e){toast("Could not switch the camera")}
}

/* ---------- screen ---------- */
function css(){
  if(document.getElementById("cr-call-css"))return;
  var s=document.createElement("style");
  s.id="cr-call-css";
  s.textContent="#cr-call{position:fixed;top:0;left:0;right:0;bottom:0;z-index:100000;background:#05070f;color:#fff;display:flex;flex-direction:column;align-items:center;font-family:inherit}"+
  "#cr-call .rv{position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;background:#000}"+
  "#cr-call .lv{position:absolute;right:14px;top:calc(14px + env(safe-area-inset-top));width:96px;height:136px;object-fit:cover;border-radius:14px;border:2px solid rgba(255,255,255,.4);background:#111;z-index:2;transform:scaleX(-1)}"+
  "#cr-call .cc-top{position:relative;z-index:2;margin-top:calc(80px + env(safe-area-inset-top));text-align:center;text-shadow:0 1px 6px rgba(0,0,0,.6);padding:0 20px}"+
  "#cr-call .cc-av{width:120px;height:120px;border-radius:50%;margin:0 auto 14px;background:linear-gradient(135deg,var(--purple,#6d5dfc),var(--p2,#3b82f6));display:flex;align-items:center;justify-content:center;font-size:48px;font-weight:700;overflow:hidden}"+
  "#cr-call .cc-av img{width:100%;height:100%;object-fit:cover}"+
  "#cr-call .cc-nm{font-size:24px;font-weight:700;word-break:break-word}"+
  "#cr-call .cc-st{margin-top:6px;font-size:15px;opacity:.85}"+
  "#cr-call.vid .cc-av{display:none}"+
  "#cr-call .cc-bar{position:absolute;left:0;right:0;bottom:calc(36px + env(safe-area-inset-bottom));display:flex;justify-content:center;gap:18px;z-index:3}"+
  "#cr-call .cc-b{width:62px;height:62px;border-radius:50%;border:0;background:rgba(255,255,255,.2);color:#fff;font-size:26px;cursor:pointer}"+
  "#cr-call .cc-b.on{background:#fff;color:#111}#cr-call .cc-b.red{background:#ef4444}#cr-call .cc-b.green{background:#22c55e}"+
  ".cr-cw-calls{margin-left:auto;display:flex;gap:4px;align-items:center}.cr-callbtn{background:none;border:0;font-size:22px;padding:6px 8px;cursor:pointer}";
  document.head.appendChild(s);
}
var UI={
  el:null,timer:null,
  root:function(){
    css();
    if(!UI.el){
      UI.el=document.createElement("div");
      UI.el.id="cr-call";
      document.body.appendChild(UI.el);
    }
    return UI.el;
  },
  draw:function(c,mode){
    var r=UI.root();
    var vid=c.type==="video";
    r.className=vid?"vid":"";
    var av=c.peerPhoto?'<img src="'+esc(c.peerPhoto)+'" alt="">':esc((c.peerName||"?").charAt(0).toUpperCase());
    var label=mode==="in"?"Incoming "+kindWord(c.type)+" call":(mode==="out"?"Calling...":"Connecting...");
    var bar;
    if(mode==="in")bar='<button type="button" class="cc-b red" data-cc="decline" aria-label="Decline">\u2716</button><button type="button" class="cc-b green" data-cc="accept" aria-label="Accept">\uD83D\uDCDE</button>';
    else bar='<button type="button" class="cc-b" data-cc="mute" aria-label="Mute">\uD83C\uDFA4</button>'+(vid?'<button type="button" class="cc-b" data-cc="cam" aria-label="Camera">\uD83C\uDFA5</button><button type="button" class="cc-b" data-cc="flip" aria-label="Flip camera">\uD83D\uDD04</button>':'')+'<button type="button" class="cc-b red" data-cc="end" aria-label="End call">\uD83D\uDCF5</button>';
    r.innerHTML=(vid?'<video class="rv" autoplay playsinline></video><video class="lv" autoplay playsinline muted></video>':'<audio class="rv" autoplay style="display:none"></audio>')+
      '<div class="cc-top"><div class="cc-av">'+av+'</div><div class="cc-nm">'+esc(c.peerName)+'</div><div class="cc-st" id="cc-st">'+label+'</div></div><div class="cc-bar">'+bar+'</div>';
    r.onclick=function(e){
      var b=e.target.closest?e.target.closest("[data-cc]"):null;
      if(!b||!S.call)return;
      var a=b.getAttribute("data-cc");
      if(a==="accept")accept(S.call);
      else if(a==="decline"||a==="end")endCall(S.call);
      else if(a==="mute")toggleMute(S.call);
      else if(a==="cam")toggleCam(S.call);
      else if(a==="flip")flip(S.call);
    };
  },
  outgoing:function(c){UI.draw(c,"out")},
  incoming:function(c){UI.draw(c,"in")},
  connecting:function(c){UI.draw(c,"conn")},
  connected:function(c){
    if(!UI.el)return;
    if(UI.timer)clearInterval(UI.timer);
    var tick=function(){var s=document.getElementById("cc-st");if(s&&c.started&&!c.ended&&!c.statusText)s.textContent=fmt(Math.round((Date.now()-c.started)/1000))};
    tick();UI.timer=setInterval(tick,1000);
  },
  status:function(c,t){
    c.statusText=t;
    var s=document.getElementById("cc-st");
    if(s&&t)s.textContent=t;
  },
  local:function(c){
    if(!UI.el)return;
    var v=UI.el.querySelector?UI.el.querySelector("video.lv"):null;
    if(v&&c.local){v.srcObject=c.local;try{v.play()}catch(e){}}
  },
  remote:function(c){
    if(!UI.el)return;
    var v=UI.el.querySelector?UI.el.querySelector(".rv"):null;
    if(v){v.srcObject=c.remote;try{var p=v.play();if(p&&p.catch)p.catch(function(){})}catch(e){}}
  },
  flag:function(c,k,on){
    if(!UI.el)return;
    var b=UI.el.querySelector?UI.el.querySelector('[data-cc="'+k+'"]'):null;
    if(b)b.classList.toggle("on",on);
  },
  notice:function(t){toast(t)},
  hide:function(){
    if(UI.timer){clearInterval(UI.timer);UI.timer=null}
    if(UI.el){UI.el.remove();UI.el=null}
  }
};
api.ui=UI;

/* ---------- chat buttons ---------- */
function peerFromChat(){
  var my=myUid(),id=null;
  try{id=activeChatId}catch(e){}
  var p=window.__crPeer;
  if(p&&p.uid&&id&&id.indexOf(p.uid)>-1)return p;
  if(id&&my){
    var o=String(id).replace(my,"").replace(/^_+|_+$/g,"");
    if(o){
      var nm=document.getElementById("cw-name"),im=document.querySelector("#cw-av img");
      return {uid:o,name:nm?nm.textContent:"Friend",photo:im?im.getAttribute("src"):""};
    }
  }
  return null;
}
function addButtons(){
  var h=document.querySelector("#pn-cw .cwh");
  if(!h||h.querySelector(".cr-cw-calls"))return;
  css();
  var w=document.createElement("div");
  w.className="cr-cw-calls";
  w.innerHTML='<button type="button" class="cr-callbtn" data-cr-call="audio" aria-label="Voice call">\uD83D\uDCDE</button><button type="button" class="cr-callbtn" data-cr-call="video" aria-label="Video call">\uD83D\uDCF9</button>';
  h.appendChild(w);
}
function hookChat(){
  if(window.openRealChat&&!window.openRealChat.__crw){
    var o=window.openRealChat;
    var w=function(uid,name,av,photo,online){
      window.__crPeer={uid:uid,name:name,photo:photo};
      return o.apply(this,arguments);
    };
    w.__crw=true;
    window.openRealChat=w;
  }
}
document.addEventListener("click",function(e){
  var b=e.target&&e.target.closest?e.target.closest("[data-cr-call]"):null;
  if(!b)return;
  e.preventDefault();
  var p=peerFromChat();
  if(!p){toast("Open a chat first");return}
  start(b.getAttribute("data-cr-call"),p);
});
(window.crBackHandlers=window.crBackHandlers||[]).push(function(){
  if(S.call){toast("Tap the red button to end the call");return true}
  return false;
});
try{firebase.auth().onAuthStateChanged(function(){setTimeout(listen,500)})}catch(e){}
setInterval(function(){addButtons();hookChat();listen()},1500);

api.start=start;api.accept=accept;api.end=function(){endCall(S.call)};
})();
