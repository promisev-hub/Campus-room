(function(){
if(window.__crBrand)return;window.__crBrand=1;
try{
  for(var i=0;i<localStorage.length;i++){
    var k=localStorage.key(i),v=localStorage.getItem(k);
    if(v&&v.indexOf("CampusRoom AI")>-1)localStorage.setItem(k,v.split("CampusRoom AI").join("AFRIK"));
  }
}catch(e){}
var st=document.createElement("style");
st.textContent="#cr-brand{position:fixed;left:0;right:0;bottom:calc(16px + env(safe-area-inset-bottom));text-align:center;z-index:40;pointer-events:none;display:none;font-family:inherit;line-height:1.3}#cr-brand small{display:block;font-size:11px;letter-spacing:1px;color:var(--muted,#9fb0d6);opacity:.8}#cr-brand i{display:block;width:110px;height:42px;margin:4px auto 0;background:var(--off,#e8ecf5);opacity:.92;-webkit-mask:url(afrikonet-logo.svg) center/contain no-repeat;mask:url(afrikonet-logo.svg) center/contain no-repeat}";
document.head.appendChild(st);
var f=document.createElement("div");
f.id="cr-brand";
f.innerHTML='<small>from</small><i role="img" aria-label="AFRIKONET"></i>';
document.body.appendChild(f);
function tick(){
  var a=document.getElementById("login-step-a");
  var show=!!a&&a.getClientRects().length>0;
  var kb=!!(window.visualViewport&&window.visualViewport.height<window.innerHeight*0.8);
  f.style.display=(show&&!kb)?"block":"none";
}
setInterval(tick,500);
tick();
})();
;(function(){
if(window.__crBrandLoad)return;window.__crBrandLoad=1;
var st=document.createElement("style");
st.textContent="#cr-load-brand{position:absolute;left:0;right:0;bottom:calc(24px + env(safe-area-inset-bottom,0px));text-align:center;pointer-events:none;z-index:5}#cr-load-brand small{display:block;margin-bottom:6px;font:11px/1 sans-serif;letter-spacing:.1em;color:rgba(255,255,255,.7)}#cr-load-brand img{display:block;margin:0 auto;width:90px;height:auto;opacity:.75;filter:invert(1)}#cr-load-brand.lt small{color:rgba(0,0,0,.6)}#cr-load-brand.lt img{filter:none}";
document.head.appendChild(st);
function put(){
var L=document.getElementById("loading");
if(!L||document.getElementById("cr-load-brand"))return;
var d=document.createElement("div");d.id="cr-load-brand";
d.innerHTML='<small>from</small><img src="afrikonet-logo.svg" alt="AFRIKONET">';
try{var m=getComputedStyle(L).backgroundColor.match(/[\d.]+/g);if(m&&m.length>=3&&(+m[0]*299+ +m[1]*587+ +m[2]*114)/1000>150&&(m[3]===undefined||+m[3]>.5))d.className="lt"}catch(e){}
L.appendChild(d);
}
put();
if(!document.getElementById("cr-load-brand"))document.addEventListener("DOMContentLoaded",put);
})();
