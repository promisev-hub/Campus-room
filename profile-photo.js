/* Campus Room — profile-photo.js
   1) Users with no photo see an "Add photo" circle instead of the role icon (Settings, Profile, Edit Profile).
   2) After login, users with no photo are asked to add one (max 3 asks, never twice in one session).
   3) The picture shows everywhere as soon as it uploads (uses your existing upload + update code).
   Switch off: window.CR_PROFILE_PHOTO=false before this file loads. */
(function(){
if(window.__crPhoto||window.CR_PROFILE_PHOTO===false)return;window.__crPhoto=1;

var css=document.createElement('style');
css.textContent=
'.cr-nophoto{position:relative;cursor:pointer;font-size:0!important}'
+'.cr-nophoto>*:not(.cr-addph){display:none!important}'
+'.cr-addph{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;width:100%;height:100%;color:#fff;font-size:26px;line-height:1;text-align:center;border-radius:50%;background:rgba(255,255,255,.06);border:2px dashed rgba(255,255,255,.55);box-sizing:border-box;-webkit-tap-highlight-color:transparent}'
+'.cr-addph small{font-size:11px;font-weight:600;letter-spacing:.2px;opacity:.95}'
+'#cr-ph-ov{position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:20px;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}'
+'#cr-ph-card{width:100%;max-width:340px;background:var(--card,#16102a);color:var(--text,#fff);border:1px solid rgba(255,255,255,.12);border-radius:22px;padding:26px 22px 20px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.5)}'
+'#cr-ph-card h3{margin:0 0 6px;font-size:20px}'
+'#cr-ph-card p{margin:0 0 18px;font-size:14px;opacity:.75;line-height:1.45}'
+'#cr-ph-av{width:120px;height:120px;border-radius:50%;margin:0 auto 18px;overflow:hidden;background:linear-gradient(135deg,var(--purple,#7B00FF),var(--p2,#a02cff));display:flex;align-items:center;justify-content:center;cursor:pointer}'
+'#cr-ph-av img{width:100%;height:100%;object-fit:cover}'
+'#cr-ph-av .cr-addph{font-size:38px;background:transparent}'
+'#cr-ph-card button{display:block;width:100%;border:0;border-radius:14px;padding:13px;font-size:15px;font-weight:700;cursor:pointer;font-family:inherit}'
+'#cr-ph-go{background:linear-gradient(135deg,var(--purple,#7B00FF),var(--p2,#a02cff));color:#fff;margin-bottom:8px}'
+'#cr-ph-skip{background:transparent;color:inherit;opacity:.65}'
+'#cr-v{position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.94);display:flex;flex-direction:column;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}'
+'#cr-v-top{display:flex;justify-content:space-between;align-items:center;padding:14px 16px;color:#fff;font-size:15px;font-weight:600}'
+'#cr-v-x{background:rgba(255,255,255,.14);border:0;color:#fff;width:42px;height:42px;border-radius:50%;font-size:20px;cursor:pointer;display:flex;align-items:center;justify-content:center}'
+'#cr-v-wrap{flex:1;overflow:auto;display:flex;align-items:center;justify-content:center;-webkit-overflow-scrolling:touch}'
+'#cr-v-img{max-width:100%;max-height:100%;object-fit:contain;transition:width .2s;cursor:zoom-in;border-radius:6px}'
+'#cr-v-wrap.z{align-items:flex-start;justify-content:flex-start}'
+'#cr-v-wrap.z #cr-v-img{max-width:none;max-height:none;width:230%;cursor:zoom-out}'
+'#cr-v-bar{padding:12px 16px calc(16px + env(safe-area-inset-bottom));display:flex;gap:10px;justify-content:center}'
+'#cr-v-bar button{background:rgba(255,255,255,.14);color:#fff;border:0;border-radius:14px;padding:12px 20px;font-size:15px;font-weight:700;cursor:pointer;font-family:inherit}'
+'#cr-ph-card button[disabled]{opacity:.6}';
document.head.appendChild(css);

function me(){try{return window.CU||(typeof CU!=='undefined'?CU:null)}catch(e){return null}}
function toast(m){try{(window.showToast||window.toast||function(){})(m)}catch(e){}}

var file=document.createElement('input');
file.type='file';file.accept='image/*';file.style.display='none';document.body.appendChild(file);
var onPick=null;
file.addEventListener('change',function(){var f=file.files&&file.files[0];file.value='';if(f&&onPick)onPick(f)});
function choose(cb){onPick=cb;file.click()}

async function upload(f,ui){
  var u=me();if(!u||!u.uid)return false;
  try{if(window.validateMediaFile&&!validateMediaFile(f,'image',10))return false}catch(e){}
  if(ui&&ui.start)ui.start(f);
  try{
    var url=await uploadPicToCloudinary(f,'profilePics');
    await db.collection('users').doc(u.uid).update({photoURL:url});
    u.photoURL=url;
    try{updateAllProfilePicsNow(url)}catch(e){}
    var cs=document.getElementById('cs-av');if(cs)cs.innerHTML='<img src="'+url+'" alt="">';
    toast('✅ Profile picture updated!');
    sync();return true;
  }catch(e){toast('❌ Upload failed. Try again.');if(ui&&ui.fail)ui.fail();return false}
}

/* ---- placeholder on avatar circles ---- */
var TARGETS=['#cs-av','#prof-av-wrap','#settings-pic'];
function placeholder(){var d=document.createElement('div');d.className='cr-addph';d.innerHTML='<span>📷</span><small>Add photo</small>';return d}
function sync(){
  var u=me(),has=!!(u&&u.photoURL);
  TARGETS.forEach(function(sel){
    var el=document.querySelector(sel);if(!el)return;
    var ph=el.querySelector(':scope>.cr-addph');
    if(u&&!has){
      if(!ph){el.appendChild(placeholder())}
      el.classList.add('cr-nophoto');
    }else{
      if(ph)ph.remove();
      el.classList.remove('cr-nophoto');
    }
  });
  if(has){var ov=document.getElementById('cr-ph-ov');if(ov)ov.remove()}
}
setInterval(sync,700);

/* tap on the placeholder -> choose a photo (never opens "View profile") */
document.addEventListener('click',function(e){
  var t=e.target.closest&&e.target.closest('.cr-addph');
  if(!t||t.closest('#cr-ph-ov'))return;
  e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
  choose(function(f){upload(f)});
},true);


/* ---- tap a profile picture to view it full size ---- */
var VSEL='#prof-av-img,#settings-pic-img,.cr-up-av img,#cw-av img';
function closeV(){var v=document.getElementById('cr-v');if(v)v.remove()}
function openV(src,own){
  closeV();
  var v=document.createElement('div');v.id='cr-v';v.setAttribute('data-noswipe','');
  v.innerHTML='<div id="cr-v-top"><span>Profile picture</span><button id="cr-v-x" type="button" aria-label="Close">✕</button></div><div id="cr-v-wrap"><img id="cr-v-img" alt=""></div><div id="cr-v-bar"></div>';
  v.querySelector('#cr-v-img').src=src;
  document.body.appendChild(v);
  var wrap=v.querySelector('#cr-v-wrap');
  v.querySelector('#cr-v-img').onclick=function(e){e.stopPropagation();wrap.classList.toggle('z')};
  wrap.onclick=function(e){if(e.target===wrap&&!wrap.classList.contains('z'))closeV()};
  v.querySelector('#cr-v-x').onclick=closeV;
  if(own){
    var b=document.createElement('button');b.type='button';b.textContent='📷 Change photo';
    b.onclick=function(){choose(function(f){upload(f).then(function(ok){if(ok)closeV()})})};
    v.querySelector('#cr-v-bar').appendChild(b);
  }
}
document.addEventListener('keydown',function(e){if(e.key==='Escape')closeV()});
document.addEventListener('click',function(e){
  var im=e.target.closest&&e.target.closest(VSEL);
  if(!im||im.tagName!=='IMG'||!im.src||im.style.display==='none')return;
  var u=me(),own=!!(u&&u.photoURL&&im.src===u.photoURL)||im.id==='prof-av-img'||im.id==='settings-pic-img';
  e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
  openV(im.currentSrc||im.src,own);
},true);

/* ---- ask after login ---- */
var asked=false;
function ask(){
  var u=me();if(asked||!u||!u.uid||u.photoURL)return;
  var key='cr_ph_ask_'+u.uid,n=0;try{n=+localStorage.getItem(key)||0}catch(e){}
  if(n>=3)return;
  asked=true;try{localStorage.setItem(key,String(n+1))}catch(e){}
  var ov=document.createElement('div');ov.id='cr-ph-ov';
  ov.innerHTML='<div id="cr-ph-card"><div id="cr-ph-av"></div><h3>Add your profile picture</h3><p>So friends, classmates and lecturers can recognise you. It will show on your profile and posts.</p><button id="cr-ph-go" type="button">Choose photo</button><button id="cr-ph-skip" type="button">Maybe later</button></div>';
  document.body.appendChild(ov);
  var av=ov.querySelector('#cr-ph-av'),go=ov.querySelector('#cr-ph-go'),skip=ov.querySelector('#cr-ph-skip');
  av.appendChild(placeholder());
  function pick(){choose(function(f){
    upload(f,{
      start:function(file){av.innerHTML='';var im=document.createElement('img');im.src=URL.createObjectURL(file);av.appendChild(im);go.disabled=true;go.textContent='Uploading…'},
      fail:function(){go.disabled=false;go.textContent='Try again'}
    }).then(function(ok){if(ok){var o=document.getElementById('cr-ph-ov');if(o)o.remove()}});
  })}
  av.onclick=pick;go.onclick=pick;skip.onclick=function(){ov.remove()};
}
var tries=0,iv=setInterval(function(){
  tries++;var u=me();
  if(u&&u.uid){clearInterval(iv);setTimeout(ask,2500)}
  else if(tries>600)clearInterval(iv);
},1000);
})();
