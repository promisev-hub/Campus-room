(function(){
/* phone back button closes the PDF reader (TER "Read" and My PDFs) instead of leaving the page */
(window.crBackHandlers=window.crBackHandlers||[]).push(function(){
  const m=document.getElementById("cr-reader");
  if(m&&m.classList.contains("open")&&typeof window.crCloseReader==="function"){window.crCloseReader();return true;}
  return false;
});
const DB="cr-mypdfs",STO="files";
let dbp;
function db(){if(dbp)return dbp;dbp=new Promise((res,rej)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STO,{keyPath:"id"});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});return dbp;}
function tx(mode,fn){return db().then(d=>new Promise((res,rej)=>{const t=d.transaction(STO,mode);const q=fn(t.objectStore(STO));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error);}));}
const all=()=>tx("readonly",s=>s.getAll());
const put=o=>tx("readwrite",s=>s.put(o));
const del=id=>tx("readwrite",s=>s.delete(id));
const get=id=>tx("readonly",s=>s.get(id));
function uid(){try{return firebase.auth().currentUser.uid;}catch(e){return "anon";}}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));}
function fmt(s){s=Math.round(s||0);if(s>=3600)return (s/3600).toFixed(1)+" h";if(s>=60)return Math.round(s/60)+" min";return s+" s";}
function stats(fid){
  const S=window.CRStudy&&window.CRStudy._state;
  const rows=S&&S.read?Object.keys(S.read).map(k=>S.read[k]).filter(r=>r&&r.fileId===fid):[];
  let sec=0,pg=0,np=0,at=0;
  rows.forEach(r=>{sec+=r.seconds||0;pg=Math.max(pg,r.pages||0);np=Math.max(np,r.numPages||0);at=Math.max(at,r.at||0);});
  return {sec,pg,np,at};
}
let lastUrl=null;
async function render(){
  const box=document.getElementById("my-pdfs-list");if(!box)return;
  let files=[];
  try{files=(await all()).filter(f=>f.uid===uid());}catch(e){box.innerHTML="<p>Could not open private storage.</p>";return;}
  files.sort((a,b)=>(b.opened||b.added)-(a.opened||a.added));
  let total=0;
  const html=files.map(f=>{
    const s=stats("my_"+f.id);total+=s.sec;
    const pct=s.np?Math.min(100,Math.round(s.pg/s.np*100)):0;
    const bar=s.np?`<div style="height:6px;border-radius:3px;background:rgba(127,127,127,.25);margin:6px 0"><div style="height:6px;border-radius:3px;background:var(--accent,#4f8cff);width:${pct}%"></div></div><div style="font-size:12px;color:var(--muted)">Page ${s.pg} of ${s.np}</div>`:`<div style="font-size:12px;color:var(--muted)">Not opened yet</div>`;
    const last=f.opened?new Date(f.opened).toLocaleDateString():"never";
    return `<div style="border:1px solid rgba(127,127,127,.3);border-radius:12px;padding:12px;margin-bottom:10px"><div style="font-weight:600">${esc(f.title)}</div><div style="font-size:12px;color:var(--muted)">${esc(f.course)} · ${fmt(s.sec)} read · opened ${last}</div>${bar}<div style="display:flex;gap:8px;margin-top:8px"><button class="btn btn-p" data-mp-open="${f.id}">Open</button><button class="btn btn-g" style="color:#ff7a7a;border-color:rgba(255,122,122,.45)" data-mp-del="${f.id}">🗑 Delete</button></div></div>`;
  }).join("");
  box.innerHTML=(files.length?`<div style="font-size:13px;color:var(--muted);margin-bottom:10px">${files.length} PDF${files.length>1?"s":""} · ${fmt(total)} total reading time</div>`:"")+(html||`<p style="color:var(--muted)">No PDFs yet. Tap Add PDF to start your private library. Files stay on this phone only.</p>`);
}
async function add(file){
  if(!file)return;
  const title=(prompt("Title for this PDF:",file.name.replace(/\.pdf$/i,""))||"").trim();if(!title)return;
  const course=(prompt("Course code (e.g. CSC 201):","General")||"General").trim().slice(0,20);
  const id=Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  try{await put({id,uid:uid(),title:title.slice(0,120),course,blob:file,size:file.size,added:Date.now(),opened:0});
    if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();}
  catch(e){alert("Could not save this PDF on your phone: "+(e&&e.message||e));return;}
  render();
}
async function open(id){
  const f=await get(id);if(!f)return;
  if(lastUrl){try{URL.revokeObjectURL(lastUrl);}catch(e){}}
  lastUrl=URL.createObjectURL(f.blob);
  f.opened=Date.now();put(f);
  if(window.crOpenReader)window.crOpenReader({id:"my_"+f.id,title:f.title,course:f.course,url:lastUrl});
  else window.open(lastUrl,"_blank","noopener");
}
function build(){
  const stabs=document.querySelector(".stabs"),tbody=document.querySelector(".tbody");
  if(!stabs||!tbody)return false;
  if(document.getElementById("stb-mypdfs"))return true;
  stabs.insertAdjacentHTML("beforeend",`<button class="stb" id="stb-mypdfs">📚 My PDFs</button>`);
  tbody.insertAdjacentHTML("beforeend",`<div class="tp" id="tp-mypdfs"><div class="section-lbl" style="padding-left:0">📚 My private PDFs</div><input type="file" id="mp-file" accept="application/pdf" style="display:none"><button class="btn btn-p" id="mp-add">+ Add PDF</button><div id="my-pdfs-list" style="margin-top:12px"></div></div>`);
  document.getElementById("stb-mypdfs").addEventListener("click",()=>{switchTER("mypdfs");render();});
  document.getElementById("mp-add").addEventListener("click",()=>document.getElementById("mp-file").click());
  document.getElementById("mp-file").addEventListener("change",e=>{const f=e.target.files[0];e.target.value="";add(f);});
  document.getElementById("my-pdfs-list").addEventListener("click",async e=>{
    const o=e.target.closest("[data-mp-open]"),d=e.target.closest("[data-mp-del]");
    if(o)open(o.dataset.mpOpen);
    if(d){
      const id=d.dataset.mpDel,msg="Delete this PDF from your phone?";
      const ok=typeof window.crConfirm==="function"?await window.crConfirm(msg,"Delete"):confirm(msg);
      if(ok){await del(id);render();}
    }
  });
  return true;
}
if(!build()){let n=0;const t=setInterval(()=>{if(build()||++n>40)clearInterval(t);},500);}
})();
