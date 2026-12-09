(function(){
var REASONS=["Spam","Harassment or abuse","Scam or fake","Inappropriate content","Other"];
function toast(m){try{if(typeof showToast==="function")showToast(m);else alert(m)}catch(e){}}
function send(id,reason){
  var u=firebase.auth().currentUser;
  if(!u){toast("Please sign in");return}
  u.getIdToken().then(function(t){
    return fetch("/api/pushevent",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+t},body:JSON.stringify({action:"report",kind:"post",targetId:id,reason:reason})});
  }).then(function(r){return r.json()}).then(function(j){
    toast(j&&j.ok?"✅ Thanks, we will review this post":"❌ "+((j&&j.error)||"Could not send"));
  }).catch(function(){toast("❌ Could not send")});
}
function sheet(id){
  var old=document.getElementById("cr-rep-sheet");if(old)old.remove();
  var o=document.createElement("div");
  o.id="cr-rep-sheet";
  o.style.cssText="position:fixed;top:0;left:0;right:0;bottom:0;z-index:99999;background:rgba(0,0,0,.55);display:flex;align-items:flex-end";
  var h='<div style="width:100%;background:var(--card,#0d1426);border-top-left-radius:18px;border-top-right-radius:18px;padding:16px 16px 28px"><div style="font-weight:700;font-size:16px;margin-bottom:10px">Report this post</div>';
  REASONS.forEach(function(r){h+='<button type="button" data-reason="'+r+'" style="display:block;width:100%;text-align:left;padding:13px;margin:6px 0;border-radius:12px;border:1px solid var(--border,#26314d);background:transparent;color:inherit;font-size:15px">'+r+'</button>'});
  h+='<button type="button" data-cancel="1" style="display:block;width:100%;padding:13px;margin-top:8px;border:0;background:transparent;color:var(--muted,#9fb0d6);font-size:15px">Cancel</button></div>';
  o.innerHTML=h;
  o.addEventListener("click",function(e){
    var r=e.target.closest("[data-reason]");
    if(r){o.remove();send(id,r.getAttribute("data-reason"));return}
    if(e.target===o||e.target.closest("[data-cancel]"))o.remove();
  });
  document.body.appendChild(o);
}
var pending=false;
function addButtons(){
  pending=false;
  document.querySelectorAll(".cr-share[data-id]").forEach(function(b){
    var n=b.nextElementSibling;
    if(n&&n.classList.contains("cr-report"))return;
    var id=String(b.getAttribute("data-id")).replace(/"/g,"");
    b.insertAdjacentHTML("afterend",'<button type="button" class="cr-report hv-b" data-id="'+id+'"><span class="hv-ic">🚩</span><span class="hv-lbl">Report</span></button>');
  });
}
new MutationObserver(function(){if(!pending){pending=true;requestAnimationFrame(addButtons)}}).observe(document.body,{childList:true,subtree:true});
addButtons();
document.addEventListener("click",function(e){
  var b=e.target&&e.target.closest?e.target.closest(".cr-report"):null;
  if(!b)return;
  e.stopPropagation();e.preventDefault();
  sheet(b.getAttribute("data-id"));
},true);
})();
