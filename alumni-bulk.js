(function(){
var CATS=["Inspiring","Religion","Romance","Career","Business","Free reads"];
var START=[
["As a Man Thinketh","James Allen","Inspiring",4507],
["Up from Slavery","Booker T. Washington","Inspiring",2376],
["Acres of Diamonds","Russell Conwell","Inspiring",368],
["An Iron Will","Orison Swett Marden","Inspiring",13160],
["Pushing to the Front","Orison Swett Marden","Inspiring",21291],
["The Art of Public Speaking","Carnagey and Esenwein","Inspiring",16317],
["Essays: First Series","Ralph Waldo Emerson","Inspiring",2944],
["Self-Help","Samuel Smiles","Inspiring",935],
["Character","Samuel Smiles","Inspiring",2541],
["The Pilgrim's Progress","John Bunyan","Religion",131],
["The Confessions of Al Ghazzali","Al Ghazzali","Religion",58977],
["Pride and Prejudice","Jane Austen","Romance",1342],
["Jane Eyre","Charlotte Bronte","Romance",1260],
["Autobiography of Benjamin Franklin","Benjamin Franklin","Career",20203],
["The Art of Money Getting","P. T. Barnum","Business",8581],
["The Science of Getting Rich","Wallace Wattles","Business",59844]
].map(function(b){return [b[0],b[1],b[2],"Free","https://www.gutenberg.org/ebooks/"+b[3]].join(" | ")}).join("\n");

async function run(box,btn){
  var col=(window.db||firebase.firestore()).collection("books"),n=0,bad=0;
  btn.disabled=true;btn.textContent="Adding...";
  try{
    var have={};(await col.get()).forEach(function(d){have[d.data().url]=1});
    var lines=box.value.split("\n");
    for(var i=0;i<lines.length;i++){
      var p=lines[i].split("|").map(function(s){return s.trim()});
      if(!lines[i].trim())continue;
      if(p.length<5||!p[0]||!/^https:\/\//i.test(p[4])){bad++;continue}
      if(have[p[4]])continue;
      var g=p[4].match(/gutenberg\.org\/ebooks\/(\d+)/);
      await col.add({title:p[0],author:p[1],category:CATS.indexOf(p[2])>=0?p[2]:"Inspiring",price:p[3],url:p[4],
        cover:g?"https://www.gutenberg.org/cache/epub/"+g[1]+"/pg"+g[1]+".cover.medium.jpg":"",
        createdBy:firebase.auth().currentUser.uid,createdAt:firebase.firestore.FieldValue.serverTimestamp()});
      have[p[4]]=1;n++;
    }
    alert("Added "+n+" books"+(bad?", "+bad+" lines had a mistake":""));
    document.getElementById("ab-x").click();document.getElementById("ab-open").click();
  }catch(e){console.log(e);alert("Stopped after "+n+" books. Check your connection and try again.");btn.disabled=false;btn.textContent="Add all"}
}
setInterval(function(){
  var page=document.getElementById("ab-page"),form=page&&page.querySelector("details");
  if(!form||document.getElementById("ab-bulk"))return;
  var d=document.createElement("details");d.id="ab-bulk";d.style.marginBottom="12px";
  d.innerHTML='<summary>📥 Add many books</summary><p style="font-size:13px">One book per line: Title | Author | Category | Price | Link</p><textarea rows="10" style="width:100%;box-sizing:border-box;background:none;color:inherit;border:1px solid #8886;border-radius:10px;padding:8px;font-size:12px"></textarea><button type="button" style="padding:10px 14px;border-radius:12px;border:0;background:#2563eb;color:#fff">Add all</button>';
  var box=d.querySelector("textarea"),btn=d.querySelector("button");box.value=START;
  btn.onclick=function(){run(box,btn)};
  form.parentNode.insertBefore(d,form.nextSibling);
},800);
})();
