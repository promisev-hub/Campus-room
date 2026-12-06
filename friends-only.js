/* ═══════════════════════════════════════════════════════════════
   CAMPUSROOM — CHAT SHOWS ONLY PEOPLE YOU'VE ADDED
   The Chat list used to show strangers (with a 🔒 and an Add button).
   Now it lists only your friends. Everyone else is found through
   Search, profiles, Find Contacts or Tap to Connect.
   Loaded with <script src="friends-only.js" defer></script>
═══════════════════════════════════════════════════════════════ */
(function(){
"use strict";
if(window.__crFriendsOnly) return;
window.__crFriendsOnly = true;

function $(id){ return document.getElementById(id); }
function S(v){
  v = String(v == null ? "" : v);
  if(typeof esc === "function") return esc(v);
  return v.replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; });
}
function isFriend(uid){ try{ return typeof myFriends !== "undefined" && myFriends.has(uid); }catch(e){ return false; } }
function filterName(){ try{ return typeof chatFilter !== "undefined" ? chatFilter : "All"; }catch(e){ return "All"; } }

/* take out anyone who is not a friend (rows that have the Add button) */
function sweep(){
  if(filterName() === "Friends") return;                    // the Friends tab has its own list
  var list = $("clist"); if(!list) return;
  list.querySelectorAll(".ci[data-uid]").forEach(function(row){
    if(!row.querySelector(".friend-btn")) return;           // chats and rows without an Add button stay
    if(!isFriend(row.dataset.uid) && row.parentNode) row.parentNode.removeChild(row);
  });
}
var listEl = $("clist");
if(listEl) new MutationObserver(sweep).observe(listEl, { childList: true });

/* the old list only sampled 15 people — make sure every friend is there */
var cache = {};
function row(uid, u){
  var emo = (typeof REMO !== "undefined" && REMO[u.role]) || "👤", ph = u.photoURL || "";
  var item = document.createElement("div"); item.className = "ci"; item.dataset.uid = uid;
  item.innerHTML =
    '<div class="cav-wrap" style="overflow:hidden;">' + (ph ? '<img src="' + S(ph) + '" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">' : emo) + '</div>' +
    '<div class="cin"><div class="cn">' + S(u.name || "User") + '</div><div class="cp">' + S(u.role || "") + (u.inst ? " · " + S(String(u.inst).split(",")[0]) : "") + '</div></div>' +
    '<div class="ci-actions"><button class="msg-btn" title="Message">💬</button></div>';
  item.addEventListener("click", function(){
    if(typeof openRealChat === "function") openRealChat(uid, u.name || "User", emo, ph, false);
  });
  return item;
}
async function addFriends(){
  if(filterName() !== "All") return;
  var list = $("clist"), d = window.db; if(!list || !d) return;
  var uids = [];
  try{ uids = Array.from(myFriends); }catch(e){ return; }
  var mine = (typeof CU !== "undefined" && CU) ? CU.uid : "";
  var missing = uids.filter(function(u){ return u !== mine && !list.querySelector('[data-uid="' + u + '"]'); }).slice(0, 30);
  if(!missing.length) return;
  var need = missing.filter(function(u){ return !cache[u]; });
  for(var i = 0; i < need.length; i += 10){
    var snap = await d.collection("users").where(firebase.firestore.FieldPath.documentId(), "in", need.slice(i, i + 10)).get();
    snap.forEach(function(doc){ cache[doc.id] = doc.data(); });
  }
  if(filterName() !== "All") return;                        // they switched tab while this loaded
  missing.forEach(function(uid){
    var u = cache[uid];
    if(u && !list.querySelector('[data-uid="' + uid + '"]')) list.appendChild(row(uid, u));
  });
}

var orig = window.loadRealUsers;
if(typeof orig === "function"){
  window.loadRealUsers = async function(){
    var r = await orig.apply(this, arguments);
    try{ await addFriends(); }catch(e){ console.log("friends-only", e); }
    sweep();
    return r;
  };
}
sweep();
})();
