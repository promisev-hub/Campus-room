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
var CATS=[["Food","🍔"],["Fashion","👗"],["Electronics","📱"],["Books","📚"],["Services","🛠️"],["Beauty","💄"],["Other","📦"]];
function catIcon(c){for(var i=0;i<CATS.length;i++)if(CATS[i][0]===c)return CATS[i][1];return "📦"}
function themeBtn(){
  try{
    var t=document.createElement("button");
    t.className="btn btn-p";
    t.style.cssText="position:absolute;left:-9999px;top:0";
    document.body.appendChild(t);
    var c=getComputedStyle(t),r=document.documentElement.style;
    var bg=(c.backgroundImage&&c.backgroundImage!=="none")?c.backgroundImage:c.backgroundColor;
    r.setProperty("--btn-bg",bg);
    r.setProperty("--btn-fg",c.color);
    r.setProperty("--btn-sh",(c.boxShadow&&c.boxShadow!=="none")?c.boxShadow:"none");
    r.setProperty("--btn-rad",c.borderRadius);
    t.remove();
  }catch(e){}
}
window.crThemeBtn=themeBtn;
function css(){
  if(document.getElementById("cr-ads-css"))return;
  themeBtn();
  var st=document.createElement("style");
  st.id="cr-ads-css";
  st.textContent=`
.cr-ad{margin:12px 0;border:1px solid var(--border);border-radius:18px;background:var(--card);overflow:hidden;box-shadow:0 6px 22px rgba(0,0,0,.18)}
.cr-ad-h{display:flex;align-items:center;gap:10px;padding:12px 14px}
.cr-ad-av{width:38px;height:38px;border-radius:50%;overflow:hidden;flex-shrink:0;background:linear-gradient(135deg,var(--purple),var(--p2));display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700}
.cr-ad-av img{width:100%;height:100%;object-fit:cover}
.cr-ad-nm{font-weight:700;font-size:calc(14px * var(--fs,1));line-height:1.2}
.cr-ad-sub{font-size:calc(11.5px * var(--fs,1));color:var(--muted)}
.cr-ad-tag{margin-left:auto;font-size:calc(10.5px * var(--fs,1));font-weight:700;letter-spacing:.8px;text-transform:uppercase;padding:4px 10px;border-radius:999px;background:var(--glass);background:rgba(var(--pr),.18);color:var(--plight)}
.cr-ad-img{width:100%;aspect-ratio:16/10;object-fit:cover;display:block;background:var(--glass)}
.cr-ad-b{padding:12px 14px 14px}
.cr-ad-t{font-family:var(--fd);font-weight:700;font-size:calc(17px * var(--fs,1));line-height:1.25}
.cr-ad-p{margin-top:4px;font-weight:800;font-size:calc(17px * var(--fs,1));color:var(--plight)}
.cr-ad-d{margin-top:6px;font-size:calc(13px * var(--fs,1));color:var(--muted);line-height:1.45}
.cr-ad-cat{display:inline-block;margin-top:8px;font-size:calc(11.5px * var(--fs,1));padding:3px 10px;border-radius:999px;border:1px solid var(--border);color:var(--muted)}
.cr-ad-btn{display:block;margin-top:12px;width:100%;border:0;border-radius:var(--btn-rad,14px);padding:13px;font-weight:700;font-size:calc(15px * var(--fs,1));color:var(--btn-fg,#fff);background:var(--btn-bg,linear-gradient(135deg,var(--purple),var(--p2)));box-shadow:var(--btn-sh,none);cursor:pointer;font-family:inherit}
.cr-ad-btn.g{background:transparent;box-shadow:none;border:1px solid var(--border);color:inherit}
.cr-ad-btn:disabled{opacity:.6}
.cr-ad-ban{display:flex;align-items:center;gap:12px;margin:10px 0;padding:14px;border-radius:18px;color:#fff;background:linear-gradient(135deg,var(--purple),var(--p2))}
.cr-ad-ban .tx{flex:1;min-width:0}
.cr-ad-ban b{display:block;font-family:var(--fd);font-size:calc(16px * var(--fs,1))}
.cr-ad-ban small{opacity:.9;font-size:calc(12px * var(--fs,1))}
.cr-ad-ban button{flex:0 0 auto;border:0;border-radius:12px;padding:10px 14px;background:#fff;color:#111;font-weight:700;font-family:inherit;font-size:calc(14px * var(--fs,1))}
.cr-ads-h{font-size:calc(11.5px * var(--fs,1));font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:var(--muted);margin:14px 2px 2px}
#cr-adform{position:fixed;top:0;left:0;right:0;bottom:0;z-index:99999;background:var(--bg);color:var(--off);overflow:auto;padding-top:env(safe-area-inset-top)}
.cr-af-top{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:10px;padding:12px 14px;background:var(--bg);border-bottom:1px solid var(--border)}
.cr-af-top .lg{width:30px;height:30px;border-radius:8px}
.cr-af-top b{font-family:var(--fd)}
.cr-af-sub{color:var(--muted)}
.cr-af-back{background:none;border:0;color:var(--plight);font-size:22px;padding:4px 6px}
.cr-af-wrap{max-width:560px;margin:auto;padding:16px 16px 130px}
.cr-af-hero{border-radius:20px;padding:18px;background:linear-gradient(135deg,var(--purple),var(--p2));color:#fff;margin-bottom:16px;box-shadow:0 10px 30px rgba(0,0,0,.25)}
.cr-af-hero h2{margin:0 0 4px;font-family:var(--fd);font-size:calc(22px * var(--fs,1))}
.cr-af-hero p{margin:0;opacity:.92;font-size:calc(13px * var(--fs,1));line-height:1.45}
.cr-af-pills{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}
.cr-af-pills span{background:rgba(255,255,255,.2);padding:4px 10px;border-radius:999px;font-size:calc(11.5px * var(--fs,1));font-weight:700}
.cr-af-photo{position:relative;border:2px dashed var(--border);border-radius:18px;aspect-ratio:16/10;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:var(--muted);cursor:pointer;overflow:hidden;background:var(--card);text-align:center}
.cr-af-photo img{position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover}
.cr-af-photo .ph{font-size:36px}
.cr-af-photo b{color:var(--off)}
.cr-af-photo .chg{position:absolute;right:10px;bottom:10px;background:rgba(0,0,0,.65);color:#fff;padding:6px 12px;border-radius:999px;font-size:12px}
.cr-af-lbl{display:block;font-size:calc(11.5px * var(--fs,1));font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:var(--muted);margin:18px 2px 6px}
.cr-af-in{width:100%;box-sizing:border-box;padding:13px 14px;border-radius:14px;border:1px solid var(--border);background:var(--card);color:var(--off);font-size:16px;font-family:inherit;outline:none}
.cr-af-in:focus{border-color:var(--plight)}
.cr-af-row{display:flex;gap:8px;align-items:center}
.cr-af-cur{font-weight:800;color:var(--plight);font-size:20px;padding:0 4px}
.cr-af-chips{display:flex;flex-wrap:wrap;gap:8px}
.cr-af-chip{padding:9px 14px;border-radius:999px;border:1px solid var(--border);background:var(--card);color:var(--off);font-size:calc(13.5px * var(--fs,1));font-family:inherit;cursor:pointer}
.cr-af-chip.on{background:linear-gradient(135deg,var(--purple),var(--p2));border-color:transparent;color:#fff}
.cr-af-count{text-align:right;font-size:11px;color:var(--muted);margin-top:4px}
.cr-af-bar{position:fixed;left:0;right:0;bottom:0;padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:var(--bg);border-top:1px solid var(--border);z-index:3}
.cr-af-bar .cr-ad-btn{max-width:560px;margin:0 auto}
`;
  document.head.appendChild(st);
}
window.crAdCard=function(a,preview){
  css();
  var mine=false;
  try{mine=!preview&&typeof CU!=="undefined"&&CU&&CU.uid===a.uid}catch(e){}
  var days=Math.max(1,Math.ceil((a.expiresAt-Date.now())/86400000));
  var nm=a.name||"Seller";
  var av=a.photo?'<img src="'+esc(a.photo)+'" alt="">':esc(nm.charAt(0).toUpperCase());
  var btn;
  if(preview)btn='<button type="button" class="cr-ad-btn" disabled>💬 Message seller</button>';
  else if(mine)btn='<div class="cr-ad-sub" style="margin-top:10px">Your ad · '+days+' day'+(days>1?'s':'')+' left</div><button type="button" class="cr-ad-btn g" data-ad-rm="'+esc(a.id)+'">Remove ad</button>';
  else btn='<button type="button" class="cr-ad-btn" data-ad-msg="'+esc(a.uid)+'" data-ad-name="'+esc(nm)+'" data-ad-photo="'+esc(a.photo||"")+'">💬 Message seller</button>';
  return '<div class="cr-ad">'+
    '<div class="cr-ad-h"><div class="cr-ad-av">'+av+'</div><div><div class="cr-ad-nm">'+esc(nm)+'</div><div class="cr-ad-sub">Sponsored</div></div><span class="cr-ad-tag">Ad</span></div>'+
    (a.img?'<img class="cr-ad-img" src="'+esc(a.img)+'" alt="">':'')+
    '<div class="cr-ad-b"><div class="cr-ad-t">'+esc(a.title||"Your title")+'</div>'+
    (a.price?'<div class="cr-ad-p">'+esc(a.price)+'</div>':'')+
    (a.desc?'<div class="cr-ad-d">'+esc(a.desc)+'</div>':'')+
    '<span class="cr-ad-cat">'+catIcon(a.cat)+' '+esc(a.cat||"Other")+'</span>'+btn+'</div></div>';
};
var cache={at:0,rows:null};
window.crAdsFetch=function(force){
  if(!force&&cache.rows&&Date.now()-cache.at<60000)return Promise.resolve(cache.rows);
  return call({action:"ads_list"}).then(function(j){cache.rows=j.data||[];cache.at=Date.now();return cache.rows}).catch(function(){return cache.rows||[]});
};
function refreshMarket(force){
  var box=document.getElementById("cr-ads-box");
  if(!box)return;
  window.crAdsFetch(force).then(function(rows){
    var l=box.querySelector(".cr-ads-list");
    if(!l)return;
    l.innerHTML=rows.length?rows.slice(0,20).map(function(a){return window.crAdCard(a)}).join(""):'<div style="color:var(--muted);font-size:13px;padding:6px 2px">No ads yet. Be the first to advertise.</div>';
  });
}
function addToMarket(){
  var s=document.querySelector(".cs-search");
  if(!s||document.getElementById("cr-ads-box"))return;
  css();
  var d=document.createElement("div");
  d.id="cr-ads-box";
  d.innerHTML='<div class="cr-ad-ban"><div class="tx"><b>Advertise your goods or services</b><small>Free for now · shown in everyone\'s Home feed</small></div><button type="button" id="cr-postad">📣 Post an ad</button></div><div class="cr-ads-h">Ads</div><div class="cr-ads-list"></div>';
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
(window.crBackHandlers=window.crBackHandlers||[]).push(function(){
  if(document.getElementById("cr-adform")){closeForm();return true}
  return false;
});
function priceStr(v){v=String(v||"").trim();if(!v)return "";return /^[0-9]/.test(v)?"₦"+v:v}
function openForm(){
  css();
  closeForm();
  var selCat="Food",file=null,imgUrl="";
  var o=document.createElement("div");
  o.id="cr-adform";
  var chips=CATS.map(function(c,i){return '<button type="button" class="cr-af-chip'+(i===0?' on':'')+'" data-cat="'+c[0]+'">'+c[1]+' '+c[0]+'</button>'}).join("");
  o.innerHTML='<div class="cr-af-top"><button type="button" id="cr-adx" class="cr-af-back">&larr;</button><img class="lg" src="/icon-192.png" alt=""><b>CampusRoom</b><span class="cr-af-sub">Post an ad</span></div>'+
  '<div class="cr-af-wrap">'+
  '<div class="cr-af-hero"><h2>Advertise to everyone</h2><p>Your ad shows in Market Square and in everyone\'s Home feed.</p><div class="cr-af-pills"><span>Free for now</span><span>Runs 7 days</span><span>Seen by all students</span></div></div>'+
  '<input id="cr-ad-photo" type="file" accept="image/*" hidden>'+
  '<div class="cr-af-photo" id="cr-ad-pick"><span class="ph">📷</span><b>Add a photo</b><small>A clear photo gets more messages</small></div>'+
  '<label class="cr-af-lbl">Title</label><input class="cr-af-in" id="cr-ad-title" maxlength="80" placeholder="e.g. Jollof rice and chicken">'+
  '<label class="cr-af-lbl">Price</label><div class="cr-af-row"><span class="cr-af-cur">₦</span><input class="cr-af-in" id="cr-ad-price" maxlength="30" placeholder="3,500"></div>'+
  '<label class="cr-af-lbl">Category</label><div class="cr-af-chips" id="cr-ad-cats">'+chips+'</div>'+
  '<label class="cr-af-lbl">Description</label><textarea class="cr-af-in" id="cr-ad-desc" maxlength="300" placeholder="What is it, and where can people find you?" style="min-height:96px"></textarea><div class="cr-af-count" id="cr-ad-count">0/300</div>'+
  '<label class="cr-af-lbl">Preview</label><div id="cr-ad-prev"></div></div>'+
  '<div class="cr-af-bar"><button type="button" id="cr-ad-go" class="cr-ad-btn" style="margin-top:0">Post ad</button></div>';
  document.body.appendChild(o);
  function $(id){return document.getElementById(id)}
  function prev(){
    var me={};
    try{me=CU||{}}catch(e){}
    $("cr-ad-prev").innerHTML=window.crAdCard({id:"p",uid:"",name:me.name||"You",photo:me.photoURL||"",title:$("cr-ad-title").value.trim(),price:priceStr($("cr-ad-price").value),desc:$("cr-ad-desc").value.trim(),cat:selCat,img:imgUrl,expiresAt:Date.now()+7*86400000},true);
    $("cr-ad-count").textContent=$("cr-ad-desc").value.length+"/300";
  }
  $("cr-adx").onclick=closeForm;
  $("cr-ad-pick").onclick=function(){$("cr-ad-photo").click()};
  $("cr-ad-photo").onchange=function(){
    file=this.files[0]||null;
    if(!file)return;
    imgUrl=URL.createObjectURL(file);
    $("cr-ad-pick").innerHTML='<img src="'+imgUrl+'" alt=""><span class="chg">Change photo</span>';
    prev();
  };
  $("cr-ad-cats").onclick=function(e){
    var b=e.target.closest("[data-cat]");
    if(!b)return;
    selCat=b.getAttribute("data-cat");
    var all=this.querySelectorAll(".cr-af-chip");
    for(var i=0;i<all.length;i++)all[i].classList.toggle("on",all[i]===b);
    prev();
  };
  ["cr-ad-title","cr-ad-price","cr-ad-desc"].forEach(function(id){$(id).addEventListener("input",prev)});
  $("cr-ad-go").onclick=async function(){
    var btn=this;
    var title=$("cr-ad-title").value.trim();
    if(title.length<3){toast("Add a title for your ad");return}
    btn.disabled=true;
    btn.textContent="Posting…";
    try{
      var img="";
      if(file){
        if(typeof uploadPicToCloudinary!=="function")throw new Error("Photo upload not available");
        img=await uploadPicToCloudinary(file,"ads");
      }
      var j=await call({action:"ads_create",title:title,price:priceStr($("cr-ad-price").value),cat:selCat,desc:$("cr-ad-desc").value,img:img});
      if(j.ok){toast("✅ Your ad is live for 7 days");closeForm();cache.rows=null;refreshMarket(true)}
      else{toast("❌ "+(j.error||"Could not post"));btn.disabled=false;btn.textContent="Post ad"}
    }catch(e){toast("❌ "+(e.message||"Could not post"));btn.disabled=false;btn.textContent="Post ad"}
  };
  prev();
}
document.addEventListener("click",function(e){
  var t=e.target;
  if(!t||!t.closest)return;
  if(t.closest("#cr-postad")){openForm();return}
  var m=t.closest("[data-ad-msg]");
  if(m){
    var uid=m.getAttribute("data-ad-msg"),name=m.getAttribute("data-ad-name"),photo=m.getAttribute("data-ad-photo");
    if(!uid)return;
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
setTimeout(themeBtn,2000);
})();
