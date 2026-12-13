(function(){
var EVERY=5,MAXADS=4,SEL=".lbtn,.fp-acts,.hv-b,.cr-share";
var scroll=null,mo=null,pending=false,rows=null,offset=Math.floor(Math.random()*50);
function posts(s){
  return Array.prototype.filter.call(s.children,function(c){
    return c.nodeType===1&&!c.classList.contains("cr-ad-slot")&&c.querySelector(SEL);
  });
}
function place(){
  if(!scroll||!rows||!rows.length||typeof window.crAdCard!=="function")return;
  var old=scroll.querySelectorAll(":scope > .cr-ad-slot");
  for(var i=0;i<old.length;i++)old[i].remove();
  var ps=posts(scroll);
  if(!ps.length)return;
  var pos=[];
  for(var p=EVERY-1;p<ps.length&&pos.length<MAXADS;p+=EVERY)pos.push(p);
  if(!pos.length)pos.push(ps.length-1);
  pos.forEach(function(p,k){
    var a=rows[(offset+k)%rows.length];
    var w=document.createElement("div");
    w.className="cr-ad-slot";
    w.innerHTML=window.crAdCard(a,false,"feed");
    ps[p].insertAdjacentElement("afterend",w);
  });
}
function run(){
  pending=false;
  if(!scroll)return;
  if(mo)mo.disconnect();
  try{place()}catch(e){}
  if(mo){mo.takeRecords();mo.observe(scroll,{childList:true})}
}
function schedule(){
  if(pending)return;
  pending=true;
  requestAnimationFrame(run);
}
function attach(){
  var s=document.getElementById("feed-scroll");
  if(!s||s===scroll)return;
  scroll=s;
  if(mo)mo.disconnect();
  mo=new MutationObserver(schedule);
  mo.observe(scroll,{childList:true});
  schedule();
}
function load(force){
  if(typeof window.crAdsFetch!=="function")return;
  window.crAdsFetch(force).then(function(r){rows=r||[];schedule()}).catch(function(){});
}
setInterval(attach,1500);
setInterval(function(){if(document.visibilityState==="visible")load(true)},90000);
setTimeout(function(){load(false)},2500);
setTimeout(function(){load(false)},8000);
})();
