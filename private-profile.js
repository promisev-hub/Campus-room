/* Campus Room — private-profile.js
   Keeps each person's email address and phone number OFF the public profile.
   - anything the app tries to save as email / emailLower / phone / phoneKey on your own profile goes to userPrivate/<you> instead (only you can read that)
   - on login: moves any old public copy into userPrivate and deletes it from the public profile
   - admin only:  open  /?migrateprivate=1  to move EVERYONE's details in one go
   Switch off: window.CR_PRIVATE=false before this file loads. */
(function(){
if(window.__crPriv||window.CR_PRIVATE===false)return;window.__crPriv=1;
var SENS=["email","emailLower","phone","phoneKey","dob"];
var loaded=false,origSet=null,origUpdate=null;
function digits(p){var d=String(p||"").replace(/\D/g,"");return d.length<7?"":d.slice(-10)}
function myUid(){try{var u=firebase.auth().currentUser;return u?u.uid:""}catch(e){return ""}}
function sleep(ms){return new Promise(function(r){setTimeout(r,ms)})}

/* ---- 1. redirect sensitive writes on my own profile ---- */
try{
  var DR=firebase.firestore.DocumentReference;
  origSet=DR.prototype.set;origUpdate=DR.prototype.update;
  [["set",origSet],["update",origUpdate]].forEach(function(pair){
    var name=pair[0],orig=pair[1];
    if(orig._crp)return;
    var w=function(data){
      try{
        var uid=myUid();
        if(uid&&this.path==="users/"+uid&&data&&typeof data==="object"&&!Array.isArray(data)){
          var priv={},pub={},has=false;
          Object.keys(data).forEach(function(k){if(SENS.indexOf(k)>-1){priv[k]=data[k];has=true}else pub[k]=data[k]});
          if(has){
            /* never wipe a saved phone before we have loaded it */
            if(!loaded&&("phone" in priv)&&String(priv.phone||"")===""){delete priv.phone;delete priv.phoneKey}
            if("phone" in priv)priv.phoneKey=digits(priv.phone);
            if("email" in priv&&priv.email)priv.emailLower=String(priv.email).trim().toLowerCase();
            var self=this,args=[].slice.call(arguments);
            var pr=Object.keys(priv).length?this.firestore.doc("userPrivate/"+uid).set(priv,{merge:true}):Promise.resolve();
            if(!Object.keys(pub).length)return pr;
            args[0]=pub;
            return pr.then(function(){return orig.apply(self,args)});
          }
        }
      }catch(e){}
      return orig.apply(this,arguments);
    };
    w._crp=1;DR.prototype[name]=w;
  });
}catch(e){console.log("private-profile: write guard off",e)}

/* ---- 2. on login: read my private details, move any public copy ---- */
async function onLogin(u){
  try{
    var d=firebase.firestore(),FD=firebase.firestore.FieldValue;
    var ps=await d.doc("userPrivate/"+u.uid).get(),priv=ps.exists?ps.data():{};
    var pubRef=d.doc("users/"+u.uid),ms=await pubRef.get(),pub=ms.exists?ms.data():{};
    var want={},mail=String(u.email||pub.email||"").trim();
    if(mail){if(priv.email!==mail.toLowerCase())want.email=mail.toLowerCase();if(priv.emailLower!==mail.toLowerCase())want.emailLower=mail.toLowerCase()}
    var ph=pub.phone!=null&&pub.phone!==""?String(pub.phone):(priv.phone||"");
    if(ph&&priv.phone!==ph)want.phone=ph;
    var pk=digits(ph)||pub.phoneKey||"";if(pk&&priv.phoneKey!==pk)want.phoneKey=pk;
    if(pub.dob)want.dob=pub.dob;if(Object.keys(want).length){await d.doc("userPrivate/"+u.uid).set(want,{merge:true});Object.assign(priv,want)}
    /* only after the private copy is safely saved, remove the public one */
    var del={},any=false;SENS.forEach(function(k){if(k in pub){del[k]=FD.delete();any=true}});
    if(any)await origUpdate.call(pubRef,del);
    var n=0;while(!(window.CU&&window.CU.uid===u.uid)&&n<60){await sleep(500);n++}
    if(window.CU&&window.CU.uid===u.uid){
      if(priv.phone!=null)window.CU.phone=priv.phone;
      if(priv.phoneKey)window.CU.phoneKey=priv.phoneKey;if(priv.dob)window.CU.dob=priv.dob;
      if(priv.emailLower)window.CU.emailLower=priv.emailLower;
    }
    loaded=true;
  }catch(e){console.log("private-profile",e&&e.message)}
}
try{var did="";firebase.auth().onAuthStateChanged(function(u){if(u&&did!==u.uid){did=u.uid;setTimeout(function(){onLogin(u)},1500)}})}catch(e){}

/* ---- 3. admin tool: /?migrateprivate=1 ---- */
function el(t,css,txt){var e=document.createElement(t);if(css)e.style.cssText=css;if(txt!=null)e.textContent=txt;return e}
window.crMigratePrivate=function(){
  if(document.getElementById("cr-mig"))return;
  var box=el("div","position:fixed;inset:0;z-index:2147483000;background:#0b1020;color:#fff;overflow:auto;padding:18px 16px 40px;font-family:system-ui,sans-serif");box.id="cr-mig";
  box.appendChild(el("h2","margin:6px 0 4px;font-size:20px","Move private details"));
  box.appendChild(el("div","opacity:.7;font-size:13px;margin-bottom:10px","Admin only. Moves every student's email and phone number off the public profile into a private record."));
  var out=el("div","padding:10px 12px;margin:8px 0;border-radius:12px;background:rgba(255,255,255,.07);font-size:14px;line-height:1.5","Ready.");
  function btn(label,fn){var b=el("button","display:block;width:100%;margin:8px 0;padding:13px;border:0;border-radius:12px;background:#2563eb;color:#fff;font-weight:700;font-size:15px",label);b.onclick=fn;box.appendChild(b)}
  async function go(dry){
    out.textContent="Working...";var after="",scanned=0,moved=0;
    try{
      var t=await firebase.auth().currentUser.getIdToken();
      for(var i=0;i<400;i++){
        var r=await fetch("/api/migrate-private",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+t},body:JSON.stringify({after:after,dry:!!dry})});
        var j=await r.json().catch(function(){return{}});
        if(r.status===403){out.textContent="This account is not the admin account.";return}
        if(!r.ok){out.textContent="Server error "+r.status+": "+String(j.error||"").slice(0,120);return}
        scanned+=j.scanned;moved+=j.moved;out.textContent=(dry?"Counting... ":"Moving... ")+scanned+" profiles checked, "+moved+(dry?" have":" moved")+" private details";
        if(!j.next)break;after=j.next;
      }
      out.textContent=(dry?"Done counting: ":"Finished: ")+scanned+" profiles checked, "+moved+(dry?" still show private details publicly.":" moved to private.");
    }catch(e){out.textContent="Failed: "+String(e&&e.message||e)}
  }
  btn("1. Count profiles that show private details",function(){go(true)});
  btn("2. Move them now",function(){go(false)});
  btn("Close",function(){box.remove()});
  box.insertBefore(out,box.children[2]);document.body.appendChild(box);
};
if(/[?&]migrateprivate=/.test(location.search)){var n=0,iv=setInterval(function(){n++;try{if(firebase.auth().currentUser||n>40){clearInterval(iv);window.crMigratePrivate()}}catch(e){if(n>40)clearInterval(iv)}},500)}
})();
