/* ═══════════════════════════════════════════════════════════════
   CAMPUSROOM — TER PERSONALISATION (phase 1)
   • TER is public: every signed-in user loads all shared files
   • "For you" tab ranks/filters by role (Aspirant / Student / Alumni
     / Lecturer) and, for students, by level (own level first, then
     earlier levels) and department
   • "All files" tab shows everything
   • Upload sheet tags each file with an audience and levels
   • Students confirm their level once per academic session
   Loaded with <script src="ter-personal.js" defer></script>
═══════════════════════════════════════════════════════════════ */
(function(){
"use strict";
if(window.__crTerPersonal) return;

var LEVELS = ["100","200","300","400","500","Postgraduate"];
var AUD = [["Aspirant","🎓 Aspirants"],["Student","📚 Students"],["Alumni","🏅 Alumni"],["Lecturer","👨‍🏫 Lecturers"]];
var TYPES = ["Past Question","Note","JAMB"];

/* ───────── helpers ───────── */
function $(id){ return document.getElementById(id); }
function S(v){
  v = String(v == null ? "" : v);
  if(typeof esc === "function") return esc(v);
  return v.replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; });
}
function toast(m){ if(typeof showToast === "function") showToast(m); else console.log(m); }
function me(){ try{ if(typeof CU !== "undefined" && CU) return CU; }catch(e){} return window.CU || null; }
function fdb(){ return window.db || null; }
function same(a, b){
  a = String(a || "").trim().toLowerCase(); b = String(b || "").trim().toLowerCase();
  return !!a && a === b;
}
function ts(f){
  try{ var c = f && f.createdAt; return c && c.toDate ? c.toDate().getTime() : (c ? +new Date(c) : 0); }catch(e){ return 0; }
}
/* "100", "100L", "200 level", "Postgraduate" → 1..5, 6 for postgraduate, 0 unknown */
function lvlNum(v){
  var s = String(v || "");
  if(/post|msc|phd|pgd|master/i.test(s)) return 6;
  var m = s.match(/([1-9])\s*00/);
  return m ? +m[1] : 0;
}
function lvlLabel(n){ return n === 6 ? "Postgraduate" : (n ? n + "00L" : ""); }
/* BIO102 → 1, CSC 201 → 2 */
function courseLevel(c){
  var m = String(c || "").match(/(\d)\d{2}/);
  var n = m ? +m[1] : 0;
  return n >= 1 && n <= 5 ? n : 0;
}
/* Nigerian sessions start around September */
function curSession(){
  var d = new Date(), y = d.getFullYear(), s = d.getMonth() >= 8 ? y : y - 1;
  return s + "/" + (s + 1);
}

/* ───────── what a file is for ───────── */
function fileMeta(f){
  var aud = Array.isArray(f.audience) && f.audience.length ? f.audience.slice() : null;
  var lv = Array.isArray(f.levels) ? f.levels.map(String) : [];
  if(!aud) aud = f.type === "JAMB" ? ["Aspirant"] : ["Student"];     // older files had no tag
  if(!lv.length && aud.indexOf("Student") >= 0){
    var n = courseLevel(f.course);
    if(n) lv = [String(n * 100)];
  }
  return { aud: aud, lv: lv };
}

/* −1 = not for this person; higher = more relevant */
function score(f, u){
  var role = u.role || "Student", m = fileMeta(f);
  if(m.aud.indexOf(role) < 0) return -1;
  var s = 1;
  if(same(f.inst, u.inst)) s += 2;
  if(role === "Student"){
    var mine = lvlNum(u.level), nums = m.lv.map(lvlNum).filter(Boolean);
    if(mine && nums.length){
      if(mine === 6){ if(nums.indexOf(6) >= 0) s += 6; else return -1; }
      else if(nums.indexOf(mine) >= 0) s += 6;                              // my level
      else if(nums.some(function(n){ return n < mine; })) s += 3;           // earlier level
      else return -1;                                                       // above my level
    }
    if(same(f.dept, u.dept)) s += 4; else if(same(f.faculty, u.faculty)) s += 1;
  }else if(role === "Aspirant"){
    if(f.type === "JAMB") s += 4;
  }else{
    if(same(f.faculty, u.faculty)) s += 1;
  }
  return s;
}

/* ───────── styles ───────── */
function injectStyles(){
  if($("cr-ter-style")) return;
  var st = document.createElement("style"); st.id = "cr-ter-style";
  st.textContent =
".cr-tseg{display:flex;gap:8px;margin:0 0 calc(8px * var(--sp,1))}" +
".cr-tseg button{flex:1;padding:calc(9px * var(--sp,1)) 10px;border-radius:12px;border:1px solid var(--border);background:var(--card);color:var(--off);font-weight:700;font-size:calc(13px * var(--fs,1))}" +
".cr-tseg button.on{background:rgba(var(--pr),.35);border-color:var(--plight);color:#fff}" +
".cr-thint{font-size:calc(12px * var(--fs,1));color:var(--muted);margin:0 2px calc(10px * var(--sp,1));line-height:1.45}" +
".cr-thint a{color:var(--plight);font-weight:700;margin-left:6px;cursor:pointer;text-decoration:none}" +
".cr-tbg{position:fixed;inset:0;z-index:4000;background:rgba(0,0,0,.62);display:flex;align-items:flex-end;justify-content:center}" +
".cr-tsheet{width:100%;max-width:520px;max-height:92vh;overflow-y:auto;background:var(--bg);border:1px solid var(--border);border-radius:20px 20px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom,0px));color:var(--off);box-sizing:border-box}" +
".cr-th{font-family:var(--fd);font-weight:800;font-size:calc(17px * var(--fs,1));margin-bottom:4px}" +
".cr-tsub{font-size:calc(12.5px * var(--fs,1));color:var(--muted);margin-bottom:10px;line-height:1.45}" +
".cr-tl{display:block;font-size:calc(11px * var(--fs,1));font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:var(--muted);margin:14px 0 6px}" +
".cr-tin{width:100%;box-sizing:border-box;padding:12px;border-radius:12px;border:1px solid var(--border);background:var(--card);color:var(--off);font-size:16px;font-family:inherit;outline:none}" +
".cr-trow{display:flex;flex-wrap:wrap;gap:8px}" +
".cr-tch{padding:8px 14px;border-radius:18px;border:1px solid var(--border);background:var(--card);color:var(--off);font-size:calc(13px * var(--fs,1));font-weight:600}" +
".cr-tch.on{background:rgba(var(--pr),.35);border-color:var(--plight);color:#fff}" +
".cr-tfile{font-size:calc(12.5px * var(--fs,1));color:var(--muted);margin-top:6px;word-break:break-all}" +
".cr-tnote{font-size:calc(11.5px * var(--fs,1));color:var(--muted);margin-top:6px}" +
".cr-tbtns{display:flex;gap:10px;margin-top:18px}" +
".cr-tbtns .btn{flex:1;justify-content:center}";
  document.head.appendChild(st);
}

/* ───────── For you / All switch ───────── */
var VIEW = "you";
try{ if(localStorage.getItem("cr-ter-view") === "all") VIEW = "all"; }catch(e){}

function injectUI(){
  var tp = $("tp-ter"); if(!tp || $("cr-tseg")) return;
  injectStyles();
  var seg = document.createElement("div"); seg.className = "cr-tseg"; seg.id = "cr-tseg";
  seg.innerHTML = '<button type="button" data-v="you">✨ For you</button><button type="button" data-v="all">🌍 All files</button>';
  var hint = document.createElement("div"); hint.className = "cr-thint"; hint.id = "cr-thint";
  tp.insertBefore(hint, tp.firstChild);
  tp.insertBefore(seg, hint);
}
function hintHtml(){
  var u = me() || {}, role = u.role || "Student";
  if(VIEW === "all") return "Showing every file shared on CampusRoom.";
  if(role === "Aspirant") return "🎯 JAMB past questions and admission prep for aspirants.<br><button class='btn btn-p' data-jamb-open='1' style='margin-top:8px'>🎓 Practice JAMB questions</button>";
  if(role === "Alumni") return "🏅 Career, skills and professional materials for alumni.";
  if(role === "Lecturer") return "👨‍🏫 Teaching and academic materials for lecturers.";
  var n = lvlNum(u.level);
  if(!n) return "📚 Set your level to see the right past questions. <a id=\"cr-lvl-link\">Set level</a>";
  return "📚 " + S(lvlLabel(n)) + " first, then earlier levels, with your department on top. <a id=\"cr-lvl-link\">Change level</a>";
}
function updateHint(){
  injectUI();
  var seg = $("cr-tseg"), h = $("cr-thint"); if(!seg || !h) return;
  seg.querySelectorAll("button").forEach(function(b){ b.classList.toggle("on", b.dataset.v === VIEW); });
  h.innerHTML = hintHtml();
}
function setView(v){
  VIEW = v === "all" ? "all" : "you";
  try{ localStorage.setItem("cr-ter-view", VIEW); }catch(e){}
  window.buildTERList(window.__terFilter || "All");
}

/* ───────── list rendering (wraps the existing renderer) ───────── */
var origBuild = window.buildTERList;
function emptyYou(f){
  var u = me() || {}, role = u.role || "Student";
  var what = f && f !== "All" ? S(f) + " files" : "files";
  return '<div class="cr-empty"><b>🔎</b>No ' + what + ' tagged for ' + S(role.toLowerCase()) + 's yet.<br>' +
         'Be the first to upload one, or look at everything.<br><br>' +
         '<button type="button" class="btn btn-g" id="cr-tshowall">🌍 Show all files</button></div>';
}
function decorate(list, all){
  var byId = {}; all.forEach(function(x){ byId[x.id] = x; });
  list.querySelectorAll(".fcd[data-fid]").forEach(function(card){
    if(card.dataset.crd) return; card.dataset.crd = "1";
    var f = byId[card.dataset.fid], tg = card.querySelector(".ftgs"); if(!f || !tg) return;
    var extra = [];
    if(Array.isArray(f.levels) && f.levels.length){
      extra.push(f.levels.map(function(l){ return l === "Postgraduate" ? "PG" : l + "L"; }).join("/"));
    }
    if(Array.isArray(f.audience) && f.audience.length && f.audience.length < 4 &&
       !(f.audience.length === 1 && f.audience[0] === "Student")){
      extra.push(f.audience.map(function(a){ return a === "Aspirant" ? "🎓" : a === "Alumni" ? "🏅" : a === "Lecturer" ? "👨‍🏫" : "📚"; }).join(""));
    }
    extra.forEach(function(t){
      var p = document.createElement("span"); p.className = "pill"; p.textContent = t; tg.appendChild(p);
    });
  });
}
window.buildTERList = function(f){
  var list = $("file-list"); if(!list) return;
  injectUI(); updateHint();
  f = f || window.__terFilter || "All";
  var all = Array.isArray(window.TER_FILES) ? window.TER_FILES : [];
  var pool = all, u = me() || {};
  if(VIEW === "you" && all.length){
    pool = all.map(function(x){ return { x: x, s: score(x, u) }; })
      .filter(function(r){ return r.s >= 0; })
      .sort(function(a, b){ return b.s - a.s || ts(b.x) - ts(a.x); })
      .map(function(r){ return r.x; });
    var typed = f === "All" ? pool : pool.filter(function(x){ return x.type === f; });
    if(!typed.length){ list.innerHTML = emptyYou(f); return; }
  }
  var keep = window.TER_FILES;
  window.TER_FILES = pool;
  try{ if(origBuild) origBuild.call(this, f); }finally{ window.TER_FILES = keep; }
  decorate(list, all);
};

/* ───────── public loading ───────── */
var origLoad = window.crLoadTERFiles;
window.crLoadTERFiles = async function(){
  var d = fdb(), u = me();
  if(!d || !u || !u.uid) return;
  var snap = null;
  try{ snap = await d.collection("terFiles").orderBy("createdAt", "desc").limit(300).get(); }
  catch(e){ console.log("TER public load failed, using school-only list", e); }
  if(!snap){ if(origLoad) return origLoad.apply(this, arguments); return; }
  var files = snap.docs.map(function(x){ var o = x.data(); o.id = x.id; return o; });
  if(!files.length && snap.metadata && snap.metadata.fromCache && (window.TER_FILES || []).length) return;   // offline: keep what is on screen
  window.TER_FILES = files; window.__terErr = null; window.__terPartial = false; window.__terLoaded = true;
  window.buildTERList(window.__terFilter || "All");
  var st = $("stat-ter"); if(st) st.textContent = files.length;
};

/* ───────── sheet plumbing ───────── */
function chips(items, isOn, attr){
  return items.map(function(it){
    var v = Array.isArray(it) ? it[0] : it, label = Array.isArray(it) ? it[1] : (it === "Postgraduate" ? "Postgraduate" : it + "L");
    return '<button type="button" class="cr-tch' + (isOn(v) ? " on" : "") + '" data-' + attr + '="' + S(v) + '">' + S(label) + '</button>';
  }).join("");
}
function toggle(arr, v){ var i = arr.indexOf(v); if(i >= 0) arr.splice(i, 1); else arr.push(v); }

/* ───────── upload sheet ───────── */
function openUpload(){
  var u = me(); if(!u || !u.uid){ toast("Sign in first"); return; }
  if($("cr-tup")) return;
  injectStyles();
  var role = u.role || "Student", mineN = lvlNum(u.level);
  var st = {
    file: null, type: "Note", busy: false, audTouched: false, lvTouched: false,
    aud: [role === "Aspirant" ? "Aspirant" : role === "Alumni" ? "Alumni" : "Student"],
    lv: mineN >= 1 && mineN <= 5 && role === "Student" ? [String(mineN * 100)] : []
  };
  var bg = document.createElement("div"); bg.className = "cr-tbg"; bg.id = "cr-tup";
  bg.innerHTML =
    '<div class="cr-tsheet">' +
      '<div class="cr-th">📤 Upload to TER</div>' +
      '<div class="cr-tsub">Tag it so the right people see it first.</div>' +
      '<button type="button" class="btn btn-g" id="cr-tup-pick">📄 Choose PDF</button>' +
      '<div class="cr-tfile" id="cr-tup-fn">No file chosen (PDF, up to 25MB)</div>' +
      '<input type="file" id="cr-tup-file" accept="application/pdf,.pdf" style="display:none">' +
      '<label class="cr-tl">Title</label><input class="cr-tin" id="cr-tup-title" maxlength="120" placeholder="e.g. BIO102 2024 past questions">' +
      '<label class="cr-tl">Course code (optional)</label><input class="cr-tin" id="cr-tup-course" maxlength="20" placeholder="e.g. BIO 102">' +
      '<label class="cr-tl">Type</label><div class="cr-trow" id="cr-tup-type"></div>' +
      '<label class="cr-tl">Who is this for?</label><div class="cr-trow" id="cr-tup-aud"></div>' +
      '<div id="cr-tup-lvwrap"><label class="cr-tl">Levels</label><div class="cr-trow" id="cr-tup-lv"></div><div class="cr-tnote">Leave empty if it suits every level.</div></div>' +
      '<div class="cr-tbtns"><button type="button" class="btn btn-g" id="cr-tup-x">Cancel</button><button type="button" class="btn btn-p" id="cr-tup-go">Upload</button></div>' +
    '</div>';
  document.body.appendChild(bg);

  function draw(){
    $("cr-tup-type").innerHTML = chips(TYPES.map(function(t){ return [t, t === "Past Question" ? "Past Question" : t]; }), function(v){ return st.type === v; }, "t");
    $("cr-tup-aud").innerHTML = chips(AUD, function(v){ return st.aud.indexOf(v) >= 0; }, "a");
    $("cr-tup-lv").innerHTML = chips(LEVELS, function(v){ return st.lv.indexOf(v) >= 0; }, "l");
    $("cr-tup-lvwrap").style.display = st.aud.indexOf("Student") >= 0 ? "" : "none";
  }
  function close(){ if(bg.parentNode) bg.parentNode.removeChild(bg); }
  draw();

  bg.addEventListener("click", function(e){
    if(e.target === bg && !st.busy){ close(); return; }
    var t = e.target.closest ? e.target.closest("button") : null; if(!t) return;
    if(t.dataset.t){
      st.type = t.dataset.t;
      if(!st.audTouched){ st.aud = st.type === "JAMB" ? ["Aspirant"] : [role === "Alumni" ? "Alumni" : "Student"]; }
      draw();
    }else if(t.dataset.a){ st.audTouched = true; toggle(st.aud, t.dataset.a); draw(); }
    else if(t.dataset.l){ st.lvTouched = true; toggle(st.lv, t.dataset.l); draw(); }
    else if(t.id === "cr-tup-pick"){ $("cr-tup-file").click(); }
    else if(t.id === "cr-tup-x" && !st.busy){ close(); }
    else if(t.id === "cr-tup-go"){ go(); }
  });
  $("cr-tup-file").onchange = function(){
    var file = this.files && this.files[0]; this.value = ""; if(!file) return;
    if(file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)){ toast("❌ Select a PDF file"); return; }
    if(file.size > 25 * 1024 * 1024){ toast("❌ PDF must be 25MB or smaller"); return; }
    st.file = file; $("cr-tup-fn").textContent = "📄 " + file.name;
    if(!$("cr-tup-title").value) $("cr-tup-title").value = file.name.replace(/\.pdf$/i, "");
  };
  $("cr-tup-course").addEventListener("input", function(){
    var n = courseLevel(this.value);
    if(n && !st.lvTouched){ st.lv = [String(n * 100)]; draw(); }
  });

  async function go(){
    if(st.busy) return;
    var title = $("cr-tup-title").value.trim();
    var course = ($("cr-tup-course").value || "").trim().slice(0, 20) || "General";
    if(!st.file){ toast("❌ Choose a PDF first"); return; }
    if(!title){ toast("❌ Add a title"); return; }
    if(!st.aud.length){ toast("❌ Pick who this is for"); return; }
    if(typeof CLOUD_NAME === "undefined" || typeof UPLOAD_PRESET === "undefined" || !fdb()){ toast("❌ Upload isn't ready yet"); return; }
    var btn = $("cr-tup-go"); st.busy = true; btn.disabled = true; btn.textContent = "Uploading…";
    try{
      var fd = new FormData();
      fd.append("file", st.file); fd.append("upload_preset", UPLOAD_PRESET); fd.append("folder", "ter-pdfs");
      var res = await fetch("https://api.cloudinary.com/v1_1/" + CLOUD_NAME + "/raw/upload", { method: "POST", body: fd });
      var data = await res.json();
      if(!res.ok || !data.secure_url) throw new Error("upload failed");
      var doc = {
        title: title, type: st.type, course: course, year: String(new Date().getFullYear()),
        upl: u.name || "User", username: (window.crUsernameFor ? window.crUsernameFor(u) : (u.username || "")),
        uid: u.uid, inst: u.inst || "", dept: u.dept || "", faculty: u.faculty || "",
        audience: st.aud.slice(), levels: st.aud.indexOf("Student") >= 0 ? st.lv.slice() : [], url: data.secure_url
      };
      var ref = await fdb().collection("terFiles").add(Object.assign({}, doc, { createdAt: firebase.firestore.FieldValue.serverTimestamp() }));
      close();
      if(window.crTerAdded) window.crTerAdded(ref.id, doc);
      toast(score(doc, u) < 0 ? "✅ Added — find it under All files" : "✅ Added to TER");
    }catch(e){
      console.log(e); toast("❌ Upload failed — try again");
      st.busy = false; btn.disabled = false; btn.textContent = "Upload";
    }
  }
}
/* the old Upload button used prompt() boxes — hand it to the new sheet */
document.addEventListener("click", function(e){
  var b = e.target.closest ? e.target.closest("#up-btn") : null;
  if(!b) return;
  e.preventDefault(); e.stopPropagation(); if(e.stopImmediatePropagation) e.stopImmediatePropagation();
  openUpload();
}, true);

/* ───────── level confirmation ───────── */
function openLevel(){
  var u = me(); if(!u || !u.uid || $("cr-tlv")) return;
  injectStyles();
  var n = lvlNum(u.level), sel = n === 6 ? "Postgraduate" : (n ? String(n * 100) : "");
  var bg = document.createElement("div"); bg.className = "cr-tbg"; bg.id = "cr-tlv";
  bg.innerHTML =
    '<div class="cr-tsheet">' +
      '<div class="cr-th">🎓 Confirm your level</div>' +
      '<div class="cr-tsub">Which level are you in for the ' + S(curSession()) + ' session? TER uses it to show the right past questions.</div>' +
      '<div class="cr-trow" id="cr-tlv-chips"></div>' +
      '<div class="cr-tbtns"><button type="button" class="btn btn-g" id="cr-tlv-x">Not now</button><button type="button" class="btn btn-p" id="cr-tlv-go">Save</button></div>' +
    '</div>';
  document.body.appendChild(bg);
  function draw(){ $("cr-tlv-chips").innerHTML = chips(LEVELS, function(v){ return sel === v; }, "l"); }
  function close(){ if(bg.parentNode) bg.parentNode.removeChild(bg); }
  draw();
  bg.addEventListener("click", async function(e){
    var t = e.target.closest ? e.target.closest("button") : null;
    if(e.target === bg){ close(); return; }
    if(!t) return;
    if(t.dataset.l){ sel = t.dataset.l; draw(); }
    else if(t.id === "cr-tlv-x"){
      try{ localStorage.setItem("cr-lvl-snooze", String(Date.now() + 24 * 3600 * 1000)); }catch(err){}
      close();
    }else if(t.id === "cr-tlv-go"){
      if(!sel){ toast("Pick your level first"); return; }
      t.disabled = true;
      try{
        await fdb().collection("users").doc(u.uid).set({ level: sel, levelSession: curSession() }, { merge: true });
        u.level = sel; u.levelSession = curSession();
        try{ if(typeof crSessionSave === "function") crSessionSave(u); }catch(err){}
        var el = $("edit-level"); if(el) el.value = sel;
        close(); toast("✅ Level saved");
        window.buildTERList(window.__terFilter || "All");
      }catch(err){ console.log(err); toast("❌ Couldn't save — check your connection"); t.disabled = false; }
    }
  });
}
var asked = false;
function snoozed(){ try{ return +localStorage.getItem("cr-lvl-snooze") > Date.now(); }catch(e){ return false; } }
function tick(){
  if(asked) return;
  var a = $("pg-app"); if(!(a && a.classList.contains("show"))) return;
  var u = me(); if(!u || !u.uid || (u.role || "Student") !== "Student") return;
  if(navigator.onLine === false) return;
  if(u.levelSession === curSession() && lvlNum(u.level)) return;
  if(snoozed()) return;
  asked = true; setTimeout(openLevel, 1500);
}
setInterval(tick, 3000);

/* ───────── delegated clicks ───────── */
document.addEventListener("click", function(e){
  var t = e.target; if(!t || !t.closest) return;
  var seg = t.closest("#cr-tseg button"); if(seg){ setView(seg.dataset.v); return; }
  if(t.closest("#cr-lvl-link")){ openLevel(); return; }
  if(t.closest("#cr-tshowall")){ setView("all"); return; }
});

/* ───────── start ───────── */
window.__crTerPersonal = { score: score, fileMeta: fileMeta, lvlNum: lvlNum, courseLevel: courseLevel, curSession: curSession };
injectStyles(); injectUI(); updateHint();
if(me() && me().uid) window.crLoadTERFiles();
})();
