(function(){
var totalFor="";
function $(i){return document.getElementById(i)}
function fmt(s){var h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?h+"h "+m+"m":m+"m "+(s%60)+"s"}
function logs(){var u=firebase.auth().currentUser;return (window.db||firebase.firestore()).collection("users").doc(u.uid).collection("bookLog")}
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){}}

async function reader(id,title){
  if($("br"))return;
  var total=0,pending=0,session=0,last=Date.now(),size=+store("br-size")||18,doc=null,ready=false,fresh=true;
  var p=document.createElement("div");p.id="br";
  p.style.cssText="position:fixed;inset:0;z-index:100000;background:#0b0010;color:#eee;display:flex;flex-direction:column";
  var b="padding:8px 12px;border-radius:10px;border:1px solid #8886;background:none;color:#eee";
  p.innerHTML='<div style="display:flex;gap:8px;align-items:center;padding:10px"><button id="br-x" style="'+b+'">←</button><div id="br-time" style="flex:1;font-size:13px">⏱ 0m 0s</div><button id="br-minus" style="'+b+'">A-</button><button id="br-plus" style="'+b+'">A+</button></div><div id="br-msg" style="padding:16px">Opening book...</div><iframe id="br-frame" sandbox="allow-same-origin" style="flex:1;border:0;width:100%;display:none"></iframe>';
  p.className="cs-pg cr-ov open";document.body.appendChild(p);
  new MutationObserver(function(){if(!p.classList.contains("open")&&p.isConnected)$("br-x").click()}).observe(p,{attributes:true,attributeFilter:["class"]});
  function active(){last=Date.now()}
  function flush(){
    if(!pending)return;var n=pending;pending=0;if(window.crAddRead)window.crAddRead({fileId:"book_"+id,seconds:n,title:title,course:"Books",newSession:fresh});fresh=false;
    logs().doc(id).set({title:title,seconds:firebase.firestore.FieldValue.increment(n),updatedAt:firebase.firestore.FieldValue.serverTimestamp()},{merge:true}).catch(function(e){console.log(e)});
  }
  function setSize(){if(doc)doc.body.style.setProperty("font-size",size+"px","important");store("br-size",size)}
  var tick=setInterval(function(){
    if(!ready||document.visibilityState!=="visible"||Date.now()-last>300000)return;
    session++;pending++;$("br-time").textContent="⏱ "+fmt(session)+" now · "+fmt(total+session)+" total";
    if(pending>=30)flush();
  },1000);
  document.addEventListener("visibilitychange",flush);
  $("br-x").onclick=function(){clearInterval(tick);document.removeEventListener("visibilitychange",flush);flush();p.remove();totalFor=""};
  $("br-plus").onclick=function(){size=Math.min(30,size+2);setSize();active()};
  $("br-minus").onclick=function(){size=Math.max(12,size-2);setSize();active()};
  logs().doc(id).get().then(function(d){total=(d.exists&&d.data().seconds)||0}).catch(function(){});
  try{
    var r=await fetch("/api/book?id="+id);if(!r.ok)throw new Error(r.status);
    var html=await r.text(),f=$("br-frame");if(!f)return;
    f.onload=function(){
      doc=f.contentDocument;ready=true;active();setSize();
      var w=f.contentWindow,pos=+store("br-pos-"+id)||0;
      w.scrollTo(0,pos);
      doc.addEventListener("scroll",function(){active();store("br-pos-"+id,Math.round(w.scrollY))});
      doc.addEventListener("touchstart",active);
      doc.addEventListener("click",function(e){
        var a=e.target.closest("a");if(!a)return;e.preventDefault();
        var h=a.getAttribute("href")||"";if(h.charAt(0)!=="#")return;
        var t=doc.getElementById(h.slice(1))||doc.getElementsByName(h.slice(1))[0];if(t)t.scrollIntoView();
      });
    };
    f.style.display="block";$("br-msg").style.display="none";
    f.srcdoc=html+"<style>html,body{background:#0b0010!important;color:#eee!important}body{margin:0 auto!important;padding:16px!important;max-width:700px;line-height:1.7}a{color:#8ab4ff!important}img{max-width:100%;height:auto}pre{white-space:pre-wrap}</style>";
  }catch(e){console.log(e);if($("br-msg"))$("br-msg").textContent="Could not open this book. Check your connection."}
}

document.addEventListener("click",function(e){
  var a=e.target.closest&&e.target.closest("#ab-list a");if(!a)return;
  var m=a.href.match(/gutenberg\.org\/ebooks\/(\d+)/);if(!m)return;
  e.preventDefault();e.stopPropagation();
  reader(m[1],a.parentNode.querySelector("b").textContent);
},true);

setInterval(function(){
  var cats=$("ab-cats");
  if(!cats){totalFor="";return}
  document.querySelectorAll('#ab-list a[href*="gutenberg.org"]').forEach(function(a){if(a.textContent!=="Read")a.textContent="Read"});
  if($("ab-total")&&totalFor)return;
  var el=$("ab-total");if(!el){el=document.createElement("p");el.id="ab-total";cats.parentNode.insertBefore(el,cats)}
  totalFor="1";
  logs().get().then(function(s){var n=0;s.forEach(function(d){n+=d.data().seconds||0});el.textContent="⏱ Your total reading time: "+fmt(n)}).catch(function(){el.textContent=""});
},700);
})();
