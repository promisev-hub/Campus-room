(function(){
var CATS=["Inspiring","Religion","Romance","Career","Business","Free reads"],card,db;
function $(i){return document.getElementById(i)}
var BOX="box-sizing:border-box;width:100%;padding:11px;margin:5px 0;border-radius:10px;border:1px solid #8886;background:none;color:inherit;font:inherit";
var GO="padding:11px;width:100%;border:0;border-radius:10px;background:#7c3aed;color:#fff;font:inherit";
function col(){return db.collection("books")}
function make(p){
  var g=p[4].match(/gutenberg\.org\/ebooks\/(\d+)/);
  return {title:p[0],author:p[1],category:CATS.indexOf(p[2])>=0?p[2]:"Inspiring",price:p[3],url:p[4],
    cover:g?"https://www.gutenberg.org/cache/epub/"+g[1]+"/pg"+g[1]+".cover.medium.jpg":"",
    createdBy:firebase.auth().currentUser.uid,createdAt:firebase.firestore.FieldValue.serverTimestamp()};
}
async function list(){
  var s=await col().get(),box=$("bk-list");box.textContent="";
  $("bk-count").textContent=s.size;
  s.forEach(function(d){
    var row=document.createElement("div"),name=document.createElement("span"),del=document.createElement("button");
    row.style.cssText="display:flex;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid #8884";
    name.style.flex="1";name.textContent=d.data().title;
    del.textContent="Delete";del.style.cssText="background:none;border:1px solid #f66;color:#f66;border-radius:8px;padding:6px 10px";
    del.onclick=function(){if(confirm("Delete "+d.data().title+"?"))col().doc(d.id).delete().then(list).catch(function(){alert("Could not delete")})};
    row.append(name,del);box.appendChild(row);
  });
}
async function cover(){
  var f=$("bk-f").files[0];if(!f)return "";
  var fd=new FormData();fd.append("file",f);fd.append("upload_preset",parent.eval("UPLOAD_PRESET"));
  var r=await(await fetch("https://api.cloudinary.com/v1_1/"+parent.eval("CLOUD_NAME")+"/image/upload",{method:"POST",body:fd})).json();
  return r.secure_url||"";
}
async function one(){
  var p=["bk-t","bk-a","bk-c","bk-p","bk-u"].map(function(i){return $(i).value.trim()});
  if(!p[0]||!/^https:\/\//i.test(p[4]))return alert("Add a title and a link starting with https://");
  if(!p[3])p[3]="Free";
  try{var b=make(p),c=await cover();if(c)b.cover=c;await col().add(b);
    ["bk-t","bk-a","bk-p","bk-u","bk-f"].forEach(function(i){$(i).value=""});alert("Book added");list()}
  catch(e){console.log(e);alert("Could not add the book")}
}
async function many(){
  var n=0,bad=0;
  try{var have={};(await col().get()).forEach(function(d){have[d.data().url]=1});
    var lines=$("bk-m").value.split("\n").filter(function(l){return l.trim()});
    for(var i=0;i<lines.length;i++){
      var p=lines[i].split("|").map(function(s){return s.trim()});
      if(p.length<5||!p[0]||!/^https:\/\//i.test(p[4])){bad++;continue}
      if(have[p[4]])continue;
      await col().add(make(p));have[p[4]]=1;n++;
    }
    alert("Added "+n+(bad?", "+bad+" lines had a mistake":""));$("bk-m").value="";list()}
  catch(e){console.log(e);alert("Stopped after "+n+" books")}
}
function build(){
  card=document.createElement("div");card.style.cssText="margin:12px;padding:14px;border:1px solid #8886;border-radius:16px";
  var input=function(i,t){return '<input id="'+i+'" placeholder="'+t+'" style="'+BOX+'">'};
  card.innerHTML='<details><summary><b>📚 Books</b> (<span id="bk-count">…</span>)</summary>'+
    '<details><summary style="padding:10px 0">Add a book</summary>'+input("bk-t","Title")+input("bk-a","Author")+
    '<select id="bk-c" style="'+BOX+';background:#fff;color:#000">'+CATS.map(function(c){return "<option>"+c+"</option>"}).join("")+'</select>'+
    input("bk-p","Price, e.g. ₦2,500")+input("bk-u","Your link (https://...)")+'Cover picture<input id="bk-f" type="file" accept="image/*" style="'+BOX+'"><button id="bk-one" style="'+GO+'">Save book</button></details>'+
    '<details><summary style="padding:10px 0">Add many books</summary><small>Title | Author | Category | Price | Link</small><textarea id="bk-m" rows="6" style="'+BOX+'"></textarea><button id="bk-many" style="'+GO+'">Add all</button></details>'+
    '<details><summary style="padding:10px 0">All books</summary><div id="bk-list"></div></details></details>';
}
var loading=false;
setInterval(function(){
  var pay=[].find.call(document.querySelectorAll("button"),function(b){return b.textContent.trim().indexOf("Payments")===0});
  if(!pay||!firebase.auth().currentUser)return;
  var bar=pay.parentNode;
  bar.style.cssText+=";display:grid;grid-template-columns:repeat(3,1fr);gap:8px;overflow:visible;white-space:normal";
  [].forEach.call(bar.children,function(b){b.style.cssText+=";width:100%;margin:0;min-height:58px;border-radius:14px;white-space:normal"});
  if(!firebase.firestore){if(!loading){loading=true;var s=document.createElement("script");s.src="https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js";document.head.appendChild(s)}return}
  if(card&&card.isConnected)return;
  db=firebase.firestore();build();bar.after(card);
  $("bk-one").onclick=one;$("bk-many").onclick=many;list().catch(function(e){console.log(e)});
},700);
})();
