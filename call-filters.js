(function(){
if(window.crFx)return;
var F=[
["Normal","none"],
["Warm","sepia(.3) saturate(1.3) hue-rotate(-10deg) brightness(1.05)"],
["Cool","saturate(1.15) hue-rotate(14deg) brightness(1.04)"],
["B&W","grayscale(1) contrast(1.12)"],
["Soft","blur(.9px) brightness(1.08) contrast(.95) saturate(1.08)"],
["Vivid","saturate(1.7) contrast(1.1)"]
];
var cur=0,live=[],btn=null,tray=null,ok=false;
try{var sv=localStorage.getItem("cr_call_filter");for(var i=0;i<F.length;i++)if(F[i][0]===sv)cur=i}catch(e){}
try{var tc=document.createElement("canvas"),tx=tc.getContext("2d");ok=!!(tx&&"filter" in tx&&tc.captureStream)}catch(e){}
function accent(){return(window.crTheme&&crTheme.current&&crTheme.current())||"#2eb8f5"}
function ink(h){var m=/^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(h||"");if(!m)return"#fff";return(.299*parseInt(m[1],16)+.587*parseInt(m[2],16)+.114*parseInt(m[3],16))/255>.6?"#0b1020":"#fff"}
function mark(){
if(!tray)return;
var col=accent();
[].forEach.call(tray.children,function(b,i){b.style.background=i===cur?col:"";b.style.color=i===cur?ink(col):""});
}
function ui(){
if(btn||!document.body)return;
var st=document.createElement("style");
st.textContent="#cr-fx-btn{position:fixed;right:12px;top:46%;z-index:2147483000;display:none;align-items:center;padding:9px 13px;border:0;border-radius:20px;background:rgba(20,20,30,.65);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);color:#fff;font:600 13px sans-serif}#cr-fx-tray{position:fixed;left:0;right:0;bottom:calc(140px + env(safe-area-inset-bottom,0px));z-index:2147483000;display:none;gap:8px;padding:10px 12px;overflow-x:auto}#cr-fx-tray button{flex:0 0 auto;padding:8px 15px;border:0;border-radius:18px;background:rgba(20,20,30,.65);color:#fff;font:600 13px sans-serif}";
btn=document.createElement("button");btn.id="cr-fx-btn";btn.type="button";btn.textContent="\uD83C\uDFA8 Filters";
tray=document.createElement("div");tray.id="cr-fx-tray";
F.forEach(function(f,i){
var b=document.createElement("button");b.type="button";b.textContent=f[0];
b.onclick=function(){cur=i;try{localStorage.setItem("cr_call_filter",f[0])}catch(e){}mark()};
tray.appendChild(b);
});
btn.onclick=function(){tray.style.display=tray.style.display==="flex"?"none":"flex"};
document.head.appendChild(st);document.body.appendChild(tray);document.body.appendChild(btn);mark();
}
function refresh(){
ui();
if(!btn)return;
var on=live.length>0;
btn.style.display=on?"flex":"none";
if(!on)tray.style.display="none";
}
function pipe(vt){
var vid=document.createElement("video");
vid.muted=true;vid.playsInline=true;vid.setAttribute("playsinline","");
vid.srcObject=new MediaStream([vt]);
var cv=document.createElement("canvas"),cx=cv.getContext("2d"),ss=vt.getSettings?vt.getSettings():{};
cv.width=ss.width||640;cv.height=ss.height||480;
var out=cv.captureStream(30).getVideoTracks()[0],alive=true,raf=0;
function draw(){
if(!alive)return;
if(vid.readyState>=2&&vid.videoWidth){
if(cv.width!==vid.videoWidth||cv.height!==vid.videoHeight){cv.width=vid.videoWidth;cv.height=vid.videoHeight}
cx.filter=F[cur][1];
cx.drawImage(vid,0,0,cv.width,cv.height);
}
raf=requestAnimationFrame(draw);
}
var stop0=out.stop.bind(out);
out.stop=function(){
if(alive){
alive=false;cancelAnimationFrame(raf);
try{vt.stop()}catch(e){}
try{vid.srcObject=null}catch(e){}
live=live.filter(function(o){return o!==out});refresh();
}
stop0();
};
vt.addEventListener("ended",function(){out.stop()});
var pl=vid.play();if(pl&&pl.catch)pl.catch(function(){});
draw();
live.push(out);refresh();
return out;
}
window.crFx={
wrap:function(p,video){
return Promise.resolve(p).then(function(s){
if(!video||!ok||window.CR_CALL_FILTERS===false)return s;
try{
var vt=s.getVideoTracks()[0];
if(!vt)return s;
var ns=new MediaStream(s.getAudioTracks());
ns.addTrack(pipe(vt));
return ns;
}catch(e){return s}
});
},
wrapTrack:function(t){
if(!t||!ok||window.CR_CALL_FILTERS===false)return t;
try{return pipe(t)}catch(e){return t}
}
};
})();
