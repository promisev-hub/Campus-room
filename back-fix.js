/* Campus Room — back-fix.js
   The phone's back button now closes things that used to be missed (and so closed the whole app):
   picture viewers, tools/overlays and any other full-screen box that is open. Works with back-nav.js. */
(function(){
if(window.__crBackFix)return;window.__crBackFix=1;
function vis(el){try{var r=el.getBoundingClientRect(),cs=getComputedStyle(el);return cs.display!=="none"&&cs.visibility!=="hidden"&&r.width>0&&r.height>0}catch(e){return false}}
function closeEl(el){
  var b=el.querySelector('.lb-x,[data-close],[aria-label="Close"],[aria-label="close"],button.x,.close,[id$="-x"],[class*="-x"],[id$="close"],[class*="close"]');
  if(b&&vis(b)){try{b.click();return true}catch(e){}}
  var done=false;["open","show","on","active"].forEach(function(c){if(el.classList.contains(c)){el.classList.remove(c);done=true}});
  if(done)return true;
  if(/^cr-/.test(el.id||"")&&el.parentNode){el.parentNode.removeChild(el);return true}
  return false;
}
var KNOWN=["#cr-alert-box","#cr-mig","#cr-ph-ov"];
function handler(){
  try{ if(window.crTopPage&&window.crTopPage())return false; }catch(e){}   /* the normal page stack deals with it */
  for(var i=0;i<KNOWN.length;i++){var k=document.querySelector(KNOWN[i]);if(k&&vis(k)&&closeEl(k))return true}
  var best=null,bz=-1,vw=window.innerWidth,vh=window.innerHeight;
  var list=document.querySelectorAll(".open,.show,[id^='cr-']");
  for(var j=0;j<list.length;j++){
    var el=list[j];
    if(!el.id&&!el.className)continue;
    if(/^pg-/.test(el.id||"")||el===document.body||el===document.documentElement)continue;
    var cs;try{cs=getComputedStyle(el)}catch(e){continue}
    if(cs.position!=="fixed")continue;
    var z=parseInt(cs.zIndex,10);if(isNaN(z)||z<50)continue;
    if(!vis(el))continue;
    var r=el.getBoundingClientRect();
    if(r.width<vw*0.6||r.height<vh*0.4)continue;
    if(z>=bz){best=el;bz=z}
  }
  return best?closeEl(best):false;
}
(window.crBackHandlers=window.crBackHandlers||[]).push(handler);
})();
try{["cr_bd_log","cr_bd_on","cr_bd_off"].forEach(function(k){localStorage.removeItem(k)})}catch(e){}
