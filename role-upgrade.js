/* ═══════════════════════════════════════════════════════════════
   CAMPUSROOM — UPDATE MY STATUS
   Aspirant → Student → Alumni (and Lecturer, or back to Student for
   a new programme). Changes the role + school details, moves the
   person out of their old auto-groups and into the right ones, and
   TER switches to the new role's materials.
   Found in: Settings (YOUR STATUS), Profile list, TER hint for
   aspirants, and the "Confirm your level" box for students.
   Loaded with <script src="role-upgrade.js" defer></script>
═══════════════════════════════════════════════════════════════ */
(function(){
"use strict";
if(window.__crRoleUp) return;

var ROLES = [
  ["Aspirant", "🎓", "Preparing for JAMB / admission"],
  ["Student",  "📚", "Currently in school"],
  ["Alumni",   "🏅", "Graduated"],
  ["Lecturer", "👨‍🏫", "Teaching staff"]
];
var LEVELS = ["100", "200", "300", "400", "500", "Postgraduate"];
var ITYPES = ["University", "Polytechnic", "College"];

function $(id){ return document.getElementById(id); }
function S(v){
  v = String(v == null ? "" : v);
  if(typeof esc === "function") return esc(v);
  return v.replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; });
}
function toast(m){ if(typeof showToast === "function") showToast(m); else console.log(m); }
function me(){ try{ if(typeof CU !== "undefined" && CU) return CU; }catch(e){} return window.CU || null; }
function fdb(){ return window.db || null; }
function curSession(){
  var d = new Date(), y = d.getFullYear(), s = d.getMonth() >= 8 ? y : y - 1;
  return s + "/" + (s + 1);
}
function itypeOf(inst){
  try{ if(typeof INST === "undefined") return ""; for(var k in INST){ if((INST[k] || []).indexOf(inst) >= 0) return k; } }catch(e){}
  return "";
}
function roleIcon(r){ for(var i = 0; i < ROLES.length; i++) if(ROLES[i][0] === r) return ROLES[i][1]; return "👤"; }
function opts(list, sel, ph){
  return '<option value="">' + S(ph) + '</option>' + list.map(function(x){
    return '<option value="' + S(x) + '"' + (x === sel ? " selected" : "") + '>' + S(x) + '</option>';
  }).join("");
}

/* ───────── the sheet ───────── */
function openSheet(preset){
  var u = me(); if(!u || !u.uid){ toast("Sign in first"); return; }
  if($("cr-ru")) return;
  var from = u.role || "Student";
  var st = {
    to: typeof preset === "string" && preset !== from ? preset : "", busy: false,
    itype: u.itype || itypeOf(u.inst) || "University", inst: u.inst || "", faculty: u.faculty || "", dept: u.dept || "",
    level: "", grad: "", staff: ""
  };
  var bg = document.createElement("div"); bg.className = "cr-tbg"; bg.id = "cr-ru";
  bg.innerHTML = '<div class="cr-tsheet"><div class="cr-th">🔄 Update my status</div>' +
    '<div class="cr-tsub">You are now ' + roleIcon(from) + ' <b>' + S(from) + '</b>. What has changed?</div>' +
    '<div class="cr-trow" id="cr-ru-roles"></div><div id="cr-ru-form"></div></div>';
  document.body.appendChild(bg);

  function close(){ if(bg.parentNode) bg.parentNode.removeChild(bg); }
  function drawRoles(){
    $("cr-ru-roles").innerHTML = ROLES.filter(function(r){ return r[0] !== from; }).map(function(r){
      return '<button type="button" class="cr-tch' + (st.to === r[0] ? " on" : "") + '" data-to="' + r[0] + '">' + r[1] + ' ' + r[0] + '</button>';
    }).join("");
  }
  function drawForm(){
    var f = $("cr-ru-form");
    if(!st.to){ f.innerHTML = '<div class="cr-tnote">Pick what you are now. Your groups and TER materials will switch to match.</div>'; return; }
    var insts = (typeof INST !== "undefined" && INST[st.itype]) || [];
    var facs = (typeof FACULTIES !== "undefined") ? Object.keys(FACULTIES) : [];
    var depts = (typeof FACULTIES !== "undefined" && FACULTIES[st.faculty]) || [];
    var why = { Aspirant: "Still preparing for admission.", Student: "Pick the school and level you are in now.",
                Alumni: "Pick the school you graduated from.", Lecturer: "Pick the school where you teach." }[st.to];
    var h = '<div class="cr-tsub" style="margin-top:12px">' + S(why) + '</div>' +
      '<label class="cr-tl">Institution type</label><div class="cr-trow">' + ITYPES.map(function(t){
        return '<button type="button" class="cr-tch' + (st.itype === t ? " on" : "") + '" data-it="' + t + '">' + t + '</button>'; }).join("") + '</div>' +
      '<label class="cr-tl">Institution</label><select class="cr-tin" id="cr-ru-inst">' + opts(insts, st.inst, "-- Select institution --") + '</select>' +
      '<label class="cr-tl">Faculty / School</label><select class="cr-tin" id="cr-ru-fac">' + opts(facs, st.faculty, "-- Select faculty --") + '</select>' +
      '<label class="cr-tl">Department</label><select class="cr-tin" id="cr-ru-dept">' + opts(depts, st.dept, "-- Select department --") + '</select>';
    if(st.to === "Student"){
      h += '<label class="cr-tl">Level</label><div class="cr-trow">' + LEVELS.map(function(l){
        return '<button type="button" class="cr-tch' + (st.level === l ? " on" : "") + '" data-lv="' + l + '">' + (l === "Postgraduate" ? l : l + "L") + '</button>'; }).join("") + '</div>';
    }
    if(st.to === "Alumni"){
      var y = new Date().getFullYear(), years = [];
      for(var i = y; i >= 1990; i--) years.push(String(i));
      h += '<label class="cr-tl">Graduation year</label><select class="cr-tin" id="cr-ru-grad">' + opts(years, st.grad, "-- Select year --") + '</select>';
    }
    if(st.to === "Lecturer"){
      h += '<label class="cr-tl">Staff ID</label><input class="cr-tin" id="cr-ru-staff" maxlength="40" placeholder="STAFF/0012" value="' + S(st.staff) + '">' +
           '<div class="cr-tnote">Kept private. Only people who teach should pick Lecturer.</div>';
    }
    h += '<div class="cr-tnote" style="margin-top:12px">Your groups will switch to ' + S(st.to) + ' groups and TER will show ' + S(st.to.toLowerCase()) + ' materials. You can change this again later.</div>' +
         '<div class="cr-tbtns"><button type="button" class="btn btn-g" id="cr-ru-x">Cancel</button><button type="button" class="btn btn-p" id="cr-ru-go">Confirm</button></div>';
    f.innerHTML = h;
  }
  function draw(){ drawRoles(); drawForm(); }
  draw();

  bg.addEventListener("click", function(e){
    if(e.target === bg && !st.busy){ close(); return; }
    var t = e.target.closest ? e.target.closest("button") : null; if(!t) return;
    if(t.dataset.to){ st.to = t.dataset.to; if(st.to === "Student" && !st.level) st.level = from === "Aspirant" ? "100" : ""; draw(); }
    else if(t.dataset.it){ st.itype = t.dataset.it; st.inst = ""; draw(); }
    else if(t.dataset.lv){ st.level = t.dataset.lv; draw(); }
    else if(t.id === "cr-ru-x" && !st.busy){ close(); }
    else if(t.id === "cr-ru-go"){ go(); }
  });
  bg.addEventListener("change", function(e){
    var el = e.target;
    if(el.id === "cr-ru-inst") st.inst = el.value;
    else if(el.id === "cr-ru-fac"){ st.faculty = el.value; st.dept = ""; drawForm(); }
    else if(el.id === "cr-ru-dept") st.dept = el.value;
    else if(el.id === "cr-ru-grad") st.grad = el.value;
  });
  bg.addEventListener("input", function(e){ if(e.target.id === "cr-ru-staff") st.staff = e.target.value; });

  async function go(){
    if(st.busy) return;
    if(!st.to){ toast("Pick what you are now"); return; }
    if(!st.inst){ toast("❌ Choose your institution"); return; }
    if(!st.faculty){ toast("❌ Choose your faculty"); return; }
    if(!st.dept){ toast("❌ Choose your department"); return; }
    if(st.to === "Student" && !st.level){ toast("❌ Choose your level"); return; }
    if(st.to === "Alumni" && !st.grad){ toast("❌ Choose your graduation year"); return; }
    if(st.to === "Lecturer" && !st.staff.trim()){ toast("❌ Enter your staff ID"); return; }
    if(!fdb()){ toast("❌ Not ready — try again"); return; }
    var btn = $("cr-ru-go"); st.busy = true; btn.disabled = true; btn.textContent = "Updating…";
    try{
      var before = [];
      try{ if(typeof crAutoGroupList === "function") before = crAutoGroupList().map(function(g){ return g.id; }); }catch(e){}
      var upd = {
        role: st.to, inst: st.inst, faculty: st.faculty, dept: st.dept, itype: st.itype,
        level: st.to === "Student" ? st.level : "", levelSession: st.to === "Student" ? curSession() : "",
        gradYear: st.to === "Alumni" ? st.grad : "", prevRole: from
      };
      await fdb().collection("users").doc(u.uid).update(Object.assign({}, upd, { roleChangedAt: firebase.firestore.FieldValue.serverTimestamp() }));
      if(st.to === "Lecturer"){
        try{ await fdb().collection("userPrivate").doc(u.uid).set({ staffId: st.staff.trim() }, { merge: true }); }catch(e){ console.log("staff id not saved", e && e.code); }
      }
      Object.assign(u, upd);                                              // CU is updated in place
      try{
        var after = typeof crAutoGroupList === "function" ? crAutoGroupList().map(function(g){ return g.id; }) : [];
        var drop = before.filter(function(id){ return after.indexOf(id) < 0; });
        for(var i = 0; i < drop.length; i++){
          try{
            var ref = fdb().collection("groups").doc(drop[i]), s = await ref.get();
            if(s.exists && s.data().type === "auto") await ref.update({ members: firebase.firestore.FieldValue.arrayRemove(u.uid) });
          }catch(e){ console.log("left group", drop[i], e && e.code); }
        }
        if(typeof createAndJoinAutoGroups === "function") await createAndJoinAutoGroups();
      }catch(e){ console.log("groups", e); }
      try{ if(typeof crSessionSave === "function") crSessionSave(u); }catch(e){}
      close(); toast("✅ You're now " + st.to + " — refreshing…");
      setTimeout(function(){ location.reload(); }, 1000);
    }catch(e){
      console.log(e);
      toast(e && e.code === "permission-denied" ? "❌ Not allowed yet — the Firestore rules need updating" : "❌ Couldn't update — check your connection");
      st.busy = false; btn.disabled = false; btn.textContent = "Confirm";
    }
  }
}
window.crOpenStatus = openSheet;

/* ───────── where people find it ───────── */
function statusText(){
  var u = me() || {}, r = u.role || "Student", extra = "";
  if(r === "Student" && u.level) extra = " · " + (u.level === "Postgraduate" ? u.level : u.level + "L");
  if(r === "Alumni" && u.gradYear) extra = " · " + u.gradYear;
  return roleIcon(r) + " " + r + extra;
}
function injectSettings(){
  var body = document.querySelector("#tab-settings .cs-body"); if(!body) return;
  var card = $("cr-ru-card");
  if(card){ var sm = card.querySelector("small"); var tx = statusText(); if(sm && sm.textContent !== tx) sm.textContent = tx; return; }
  var wrap = document.createElement("div");
  wrap.innerHTML = '<div class="cs-sec">YOUR STATUS</div>' +
    '<button type="button" class="cc-card" id="cr-ru-card"><span class="cc-ic">🔄</span><div><b>Update my status</b><small>' + S(statusText()) + '</small></div><span class="cc-go">›</span></button>';
  var anchor = Array.prototype.slice.call(body.querySelectorAll(".cs-sec")).filter(function(s){ return /ACCOUNTS/i.test(s.textContent); })[0];
  while(wrap.firstChild){ if(anchor) body.insertBefore(wrap.firstChild, anchor); else body.appendChild(wrap.firstChild); }
}
function injectProfile(){
  var list = document.querySelector("#tab-profile .ml"); if(!list || $("cr-ru-pi")) return;
  var d = document.createElement("div"); d.className = "card mi"; d.id = "cr-ru-pi";
  d.innerHTML = '<span class="mii">🔄</span><span class="mln">Update my status</span><span class="chv">›</span>';
  list.insertBefore(d, list.firstChild);
}
function injectHint(){
  var h = $("cr-thint"); if(!h || $("cr-up-link")) return;
  var u = me() || {};
  if((u.role || "Student") === "Aspirant" && h.textContent.indexOf("JAMB") >= 0){
    h.insertAdjacentHTML("beforeend", ' <a id="cr-up-link">Got admission? Update status</a>');
  }
}
function injectLevelLink(){
  var sheet = document.querySelector("#cr-tlv .cr-tsheet"); if(!sheet || $("cr-up-link2")) return;
  sheet.insertAdjacentHTML("beforeend", '<button type="button" class="btn btn-g" id="cr-up-link2" style="width:100%;margin-top:10px;justify-content:center">🔄 Graduated or changed school? Update status</button>');
}
function watch(el, fn, deep){ if(el) new MutationObserver(fn).observe(el, { childList: true, subtree: !!deep }); }
function all(){ try{ injectSettings(); injectProfile(); injectHint(); injectLevelLink(); }catch(e){ console.log("status inject", e); } }
watch($("tab-settings"), injectSettings, true);
watch($("tab-profile"), injectProfile, true);
watch($("cr-thint"), injectHint, false);
watch(document.body, injectLevelLink, false);
setInterval(all, 4000);
all();

document.addEventListener("click", function(e){
  var t = e.target; if(!t || !t.closest) return;
  if(t.closest("#cr-ru-card") || t.closest("#cr-ru-pi") || t.closest("#cr-up-link")){ e.preventDefault(); openSheet(); return; }
  if(t.closest("#cr-up-link2")){
    var lv = $("cr-tlv"); if(lv && lv.parentNode) lv.parentNode.removeChild(lv);
    openSheet();
  }
});

window.__crRoleUp = true;
})();
