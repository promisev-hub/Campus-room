(function(){
"use strict";
var CATS=["Inspiring","Religion","Romance","Career","Business","Free reads"];
var books=[],cat="All",admin=false,checked="";
function me(){try{if(typeof CU!=="undefined"&&CU)return CU}catch(e){}return window.CU||null}
function db(){return window.db||firebase.firestore()}
function $(i){return document.getElementById(i)}
function esc(v){return String(v||"").replace(/[&<>"']/g,function(c){return "&#"+c.charCodeAt(0)+";"})}
function say(m){if(typeof showToast==="function")showToast(m);else alert(m)}
var BTN="padding:10px 14px;border-radius:12px;border:1px solid #8886;background:none;color:inherit;margin:0 6px 8px 0";
var MAIN="padding:10px 14px;border-radius:12px;border:0;background:#2563eb;color:#fff;text-decoration:none;display:inline-block";
var IN="display:block;width:100%;box-sizing:border-box;padding:11px;margin:6px 0;border-radius:10px;border:1px solid #8886;background:none;color:inherit";

function draw(){
  var box=$("ab-list");if(!box)return;
  $("ab-cats").innerHTML=["All"].concat(CATS).map(function(c){return '<button data-cat="'+c+'" style="'+(c===cat?MAIN+";margin:0 6px 8px 0":BTN)+'">'+c+'</button>'}).join("");
  var list=books.filter(function(b){return cat==="All"||b.category===cat});
  box.innerHTML=list.map(function(b){
    var url=/^https:\/\//i.test(b.url||"")?b.url:"";
    return '<div style="display:flex;gap:12px;padding:12px 0;border-bottom:1px solid #8884">'+
      (b.cover?'<img src="'+esc(b.cover)+'" style="width:72px;height:104px;object-fit:cover;border-radius:8px">':'<div style="width:72px;font-size:44px;text-align:center">📘</div>')+
      '<div style="flex:1"><b>'+esc(b.title)+'</b><div style="opacity:.7">'+esc(b.author)+'</div><div style="margin:4px 0 8px">'+esc(b.price||"Free")+'</div>'+
      (url?'<a href="'+esc(url)+'" target="_blank" rel="noopener" style="'+MAIN+'">Get book</a>':'')+
      (false?' <button data-del="'+esc(b.id)+'" style="'+BTN+'">Delete</button>':'')+'</div></div>';
  }).join("")||'<p style="opacity:.7">No books here yet.</p>';
}
async function load(){
  try{var s=await db().collection("books").orderBy("createdAt","desc").limit(300).get();
    books=s.docs.map(function(d){var o=d.data();o.id=d.id;return o});draw()}
  catch(e){console.log(e);$("ab-list").innerHTML="<p>Could not load books. Check your connection.</p>"}
}
async function add(){
  var t=$("ab-t").value.trim(),url=$("ab-u").value.trim(),f=$("ab-f").files[0],btn=$("ab-add");
  if(!t||!/^https:\/\//i.test(url))return say("Add a title and a link starting with https://");
  btn.disabled=true;
  try{
    var cover="";
    if(f){var fd=new FormData();fd.append("file",f);fd.append("upload_preset",UPLOAD_PRESET);
      var r=await(await fetch("https://api.cloudinary.com/v1_1/"+CLOUD_NAME+"/image/upload",{method:"POST",body:fd})).json();
      cover=r.secure_url||""}
    await db().collection("books").add({title:t,author:$("ab-a").value.trim(),price:$("ab-p").value.trim(),category:$("ab-c").value,url:url,cover:cover,createdBy:me().uid,createdAt:firebase.firestore.FieldValue.serverTimestamp()});
    ["ab-t","ab-a","ab-p","ab-u","ab-f"].forEach(function(i){$(i).value=""});say("Book added");await load();
  }catch(e){console.log(e);say("Could not add the book")}
  btn.disabled=false;
}
function open(){
  if($("ab-page"))return;
  var p=document.createElement("div");p.id="ab-page";p.className="cs-pg cr-ov";p.style.zIndex=(window.crZ=(window.crZ||650)+1);
  p.innerHTML='<div class="cs-top"><button id="ab-x" class="cs-back" aria-label="Back">‹</button><div class="cs-ttl">Alumni Books</div></div><div class="cs-body"><p style="opacity:.7;font-size:13px">CampusRoom may earn a commission when you buy through these links.</p>'+
    (false?'<details style="margin-bottom:12px"><summary>➕ Add a book</summary><input id="ab-t" placeholder="Title" style="'+IN+'"><input id="ab-a" placeholder="Author" style="'+IN+'"><input id="ab-p" placeholder="Price, e.g. ₦2,500" style="'+IN+'"><select id="ab-c" style="'+IN+';background:#fff;color:#000">'+CATS.map(function(c){return "<option>"+c+"</option>"}).join("")+'</select><input id="ab-u" placeholder="Your affiliate link (https://...)" style="'+IN+'">Cover picture<input id="ab-f" type="file" accept="image/*" style="'+IN+'"><button id="ab-add" style="'+MAIN+'">Save book</button></details>':'')+
    '<div id="ab-cats"></div><div id="ab-list">Loading...</div></div>';
  document.body.appendChild(p);p.classList.add("open");
  new MutationObserver(function(){if(!p.classList.contains("open"))setTimeout(function(){p.remove()},300)}).observe(p,{attributes:true,attributeFilter:["class"]});
  p.addEventListener("click",async function(e){
    var t=e.target;
    if(t.closest("#ab-x"))p.remove();
    else if(t.id==="ab-add")add();
    else if(t.dataset.cat){cat=t.dataset.cat;draw()}
    else if(t.dataset.del&&confirm("Delete this book?")){
      try{await db().collection("books").doc(t.dataset.del).delete();await load()}catch(x){say("Could not delete")}}
  });
  draw();load();
}
setInterval(function(){
  var u=me(),list=$("file-list");if(!u||!u.uid||!list)return;
  if(checked!==u.uid){checked=u.uid;admin=false;
    db().collection("admins").doc(u.uid).get().then(function(d){admin=d.exists}).catch(function(){})}
  var old=$("ab-open"),show=u.role==="Alumni"||admin;
  if(!show){if(old)old.remove();return}
  if(old)return;
  var b=document.createElement("button");b.id="ab-open";b.textContent="📚 Books";
  b.style.cssText=MAIN+";width:100%;margin:8px 0";b.onclick=open;
  list.parentNode.insertBefore(b,list);
},1500);
})();
