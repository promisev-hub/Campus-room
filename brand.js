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
