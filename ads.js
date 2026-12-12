(function(){
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}
function toast(m){try{showToast(m)}catch(e){alert(m)}}
function call(body){
  var u=firebase.auth().currentUser;
  if(!u)return Promise.reject(new Error("Please sign in"));
  return u.getIdToken().then(function(t){
    return fetch("/api/pushevent",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+t},body:JSON.stringify(body)});
  }).then(function(r){return r.json()});
}
var cache={at:0,rows:null};
window.crAdsFetch=function(force){
  if(!force&&cache.rows&&Date.now()-cache.at<60000)return Promise.resolve(cache.rows);
  return call({action:"ads_list"}).then(function(j){cache.rows=j.data||[];cache.at=Date.now();return cache.rows}).catch(function(){return cache.rows||[]});
};
window.crAdCard=function(a){
  var mine=false;
  try{mine=typeof CU!=="undefined"&&CU&&CU.uid===a.uid}catch(e){}
  var days=Math.max(1,Math.ceil((a.expiresAt-Date.now())/86400000));
  return '<div class="cr-ad" style="margin:10px 0;border:1px solid var(--border);border-radius:16px;background:var(--card);overflow:hidden">'+
    '<div style="display:flex;align-items:center;gap:8px;padding:10px 12px"><div style="font-weight:600;flex:1;font-size:14px">'+esc(a.name||"Seller")+'</div><span style="font-size:11px;padding:2px 8px;border-radius:10px;border:1px solid var(--border);color:var(--muted)">Ad</span></div>'+
    (a.img?'<img src="'+esc(a.img)+'" alt="" style="width:100%;max-height:320px;object-fit:cover;display:block">':'')+
    '<div style="padding:12px"><div style="font-weight:700;font-size:16px">'+esc(a.title)+'</div>'+
    (a.price?'<div style="margin:4px 0;font-weight:600">'+esc(a.price)+'</div>':'')+
    (a.desc?'<div style="font-size:13px;color:var(--muted);margin:4px 0 10px">'+esc(a.desc)+'</div>':'')+
    (mine?'<div style="font-size:12px;color:var(--muted);margin-bottom:8px">Your ad · '+days+' day'+(days>1?'s':'')+' left</div><button type="button" class="btn btn-g" data-ad-rm="'+esc(a.id)+'" style="width:100%;justify-content:center">Remove ad</button>':
    '<button type="button" class="btn btn-p" data-ad-msg="'+esc(a.uid)+'" data-ad-name="'+esc(a.name||"Seller")+'" data-ad-photo="'+esc(a.photo||"")+'" style="width:100%;justify-content:center">💬 Message seller</button>')+
    '</div></div>';
};
function refreshMarket(force){
  var box=document.getElementById("cr-ads-box");
  if(!box)return;
  window.crAdsFetch(force).then(function(rows){
    var l=box.querySelector(".cr-ads-list");
    if(!l)return;
    l.innerHTML=rows.length?rows.slice(0,20).map(window.crAdCard).join(""):'<div style="color:var(--muted);font-size:13px;padding:6px 0">No ads yet. Be the first to advertise.</div>';
  });
}
function addToMarket(){
  var s=document.querySelector(".cs-search");
  if(!s||document.getElementById("cr-ads-box"))return;
  var d=document.createElement("div");
  d.id="cr-ads-box";
  d.innerHTML='<button type="button" id="cr-postad" class="btn btn-p" style="width:100%;justify-content:center;margin:8px 0">📣 Post an ad</button><div class="cr-ads-list"></div>';
  s.parentNode.insertBefore(d,s);
  refreshMarket(false);
}
var flag=false;
new MutationObserver(function(){
  if(flag)return;
  flag=true;
  requestAnimationFrame(function(){flag=false;addToMarket()});
}).observe(document.body,{childList:true,subtree:true});
function closeForm(){var o=document.getElementById("cr-adform");if(o)o.remove()}
function openForm(){
  closeForm();
  var o=document.createElement("div");
  o.id="cr-adform";
  o.style.cssText="position:fixed;top:0;left:0;right:0;bottom:0;z-index:99999;background:var(--bg,#070b16);overflow:auto;padding-top:env(safe-area-inset-top)";
  var F="display:block;width:100%;box-sizing:border-box;padding:12px;margin:6px 0;border-radius:10px;border:1px solid var(--border);background:var(--card);color:inherit;font-size:16px;font-family:inherit";
  o.innerHTML='<div style="display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid var(--border)"><button type="button" id="cr-adx" style="background:none;border:0;color:var(--plight,#6ea8ff);font-size:16px;padding:6px">&larr; Back</button><img src="/icon-192.png" alt="" style="width:26px;height:26px;border-radius:7px"><b>CampusRoom · Post an ad</b></div>'+
  '<div style="padding:14px;max-width:560px;margin:auto">'+
  '<div style="font-size:13px;color:var(--muted);margin-bottom:8px">Your ad shows in Market Square and in everyone\'s Home feed for 7 days. It is free for now.</div>'+
  '<input id="cr-ad-photo" type="file" accept="image/*" style="'+F+'">'+
  '<input id="cr-ad-title" maxlength="80" placeholder="What are you selling? (title)" style="'+F+'">'+
  '<input id="cr-ad-price" maxlength="40" placeholder="Price (e.g. ₦3,500)" style="'+F+'">'+
  '<select id="cr-ad-cat" style="'+F+'"><option>Food</option><option>Fashion</option><option>Electronics</option><option>Books</option><option>Services</option><option>Beauty</option><option>Other</option></select>'+
  '<textarea id="cr-ad-desc" maxlength="300" placeholder="Describe it (up to 300 characters)" style="'+F+';min-height:90px"></textarea>'+
  '<button type="button" id="cr-ad-go" class="btn btn-p" style="width:100%;justify-content:center;margin-top:8px">Post ad</button></div>';
  document.body.appendChild(o);
  document.getElementById("cr-adx").onclick=closeForm;
  document.getElementById("cr-ad-go").onclick=submit;
}
async function submit(){
  var btn=document.getElementById("cr-ad-go");
  var title=document.getElementById("cr-ad-title").value.trim();
  if(title.length<3){toast("Add a title for your ad");return}
  btn.disabled=true;
  toast("⏳ Posting your ad...");
  try{
    var img="";
    var f=document.getElementById("cr-ad-photo").files[0];
    if(f){
      if(typeof uploadPicToCloudinary!=="function")throw new Error("Photo upload not available");
      img=await uploadPicToCloudinary(f,"ads");
    }
    var j=await call({action:"ads_create",title:title,price:document.getElementById("cr-ad-price").value,cat:document.getElementById("cr-ad-cat").value,desc:document.getElementById("cr-ad-desc").value,img:img});
    if(j.ok){toast("✅ Your ad is live for 7 days");closeForm();cache.rows=null;refreshMarket(true)}
    else toast("❌ "+(j.error||"Could not post"));
  }catch(e){toast("❌ "+(e.message||"Could not post"))}
  var b2=document.getElementById("cr-ad-go");if(b2)b2.disabled=false;
}
document.addEventListener("click",function(e){
  var t=e.target;
  if(!t||!t.closest)return;
  if(t.closest("#cr-postad")){openForm();return}
  var m=t.closest("[data-ad-msg]");
  if(m){
    var uid=m.getAttribute("data-ad-msg"),name=m.getAttribute("data-ad-name"),photo=m.getAttribute("data-ad-photo");
    try{
      if(typeof closeAll==="function")closeAll();
      if(typeof goTab==="function")goTab("chat");
      openRealChat(uid,name||"Seller","👤",photo||"",false);
    }catch(x){toast("Could not open the chat")}
    return;
  }
  var r=t.closest("[data-ad-rm]");
  if(r){
    if(!confirm("Remove this ad?"))return;
    call({action:"ads_remove",id:r.getAttribute("data-ad-rm")}).then(function(j){
      toast(j.ok?"Ad removed":"Could not remove it");
      cache.rows=null;refreshMarket(true);
    }).catch(function(){toast("Could not remove it")});
  }
});
})();
