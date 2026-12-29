(function(){
var armed=0;
function onTop(el){
  var r=el.getBoundingClientRect();if(!r.width||r.width>140)return false;
  var t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
  return !!t&&(t===el||el.contains(t));
}
window.crBack=function(){
  var all=document.querySelectorAll('button,a,[role="button"],[onclick]');
  for(var i=all.length-1;i>=0;i--){
    var el=all[i],name=(el.id+" "+el.getAttribute("class")+" "+el.getAttribute("aria-label")).toLowerCase(),text=el.textContent.trim();
    var isBack=(/back/.test(name)&&!/backdrop|background|backup/.test(name))||/^[‹←]/.test(text)||el.id==="br-x";
    if(isBack&&onTop(el)){el.click();return true}
  }
  if(Date.now()-armed<2500)return false;
  armed=Date.now();
  var home=[].find.call(document.querySelectorAll("button,a,div,li"),function(e){
    return e.textContent.trim()==="Home"&&e.getBoundingClientRect().top>innerHeight*0.75});
  if(home)home.click();
  if(typeof showToast==="function")showToast("Press back again to leave");
  return true;
};
})();
