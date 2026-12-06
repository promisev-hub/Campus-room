/* ═══════════════════════════════════════════════════════════════
   CAMPUSROOM — PHONE BACK BUTTON
   The phone's back button / edge swipe now walks back through the
   places you've been (Home → TER → Chat …) and closes sheets,
   instead of closing the app. At the very start of the app it asks
   you to press back twice to exit.
   Pages that stack on top (chats, profiles, posts…) are still closed
   by the existing Telegram-style back code; this adds the rest.
   Loaded with <script src="back-nav.js" defer></script>
═══════════════════════════════════════════════════════════════ */
(function(){
"use strict";
if(window.__crBackNav) return;

function $(id){ return document.getElementById(id); }
function toast(m){ try{ if(typeof showToast === "function") showToast(m); }catch(e){} }
function appShown(){ var a = $("pg-app"); return !!(a && a.classList.contains("show")); }

var stack = [], cur = null, restoring = false, qt = null;
var exitArmed = false, exitTimer = null, armed = false;

/* ───────── where am I? (tab + TER sub-tab) ───────── */
function readState(){
  var t = document.querySelector(".tab.on"); if(!t || !t.id) return null;
  var tab = t.id.replace(/^tab-/, ""), sub = null;
  if(tab === "ter"){ var s = document.querySelector(".stb.on"); if(s && s.id) sub = s.id.replace(/^stb-/, ""); }
  return { tab: tab, sub: sub, at: Date.now() };
}
function same(a, b){ return !!a && !!b && a.tab === b.tab && (a.sub || "") === (b.sub || ""); }
function observe(){
  if(restoring || !appShown()) return;
  var s = readState(); if(!s) return;
  if(!cur){ cur = s; stack = [s]; return; }
  if(same(s, cur)) return;
  var top = stack[stack.length - 1], prev = stack[stack.length - 2];
  cur = s;
  if(prev && same(prev, s)) stack.pop();                                   // went back by tapping: don't pile up
  else if(top && top.tab === s.tab) stack[stack.length - 1] = s;           // another sub-tab of the same tab is not a new page
  else stack.push(s);
  if(stack.length > 25) stack.shift();
}
function queue(){ if(qt) return; qt = setTimeout(function(){ qt = null; observe(); }, 60); }
new MutationObserver(queue).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
setInterval(observe, 1500);

function go(st){
  restoring = true;
  try{
    if(typeof goTab === "function") goTab(st.tab);
    if(st.tab === "ter" && st.sub && typeof switchTER === "function") switchTER(st.sub);
  }catch(e){ console.log("back-nav", e); }
  cur = { tab: st.tab, sub: st.sub, at: Date.now() };
  setTimeout(function(){ restoring = false; }, 220);
}

/* ───────── the history entry that catches the back press ───────── */
function pushSentinel(){
  try{ if(history.state && history.state.crroot) return; history.pushState({ crroot: 1 }, "", location.href); }catch(e){}
}
function overlayOpen(){ try{ return !!(window.crTopPage && window.crTopPage()); }catch(e){ return false; } }

/* Android only keeps an entry added after a real tap (touchend / click count, touchstart does not),
   so the entry is added on taps — and put back on later taps if it was used up. */
function ensureSentinel(){
  if(exitArmed || overlayOpen()) return;
  var s = history.state;
  if(s && (s.crroot || s.crp)) return;
  pushSentinel();
}
["touchend", "pointerup", "click", "keydown"].forEach(function(ev){
  document.addEventListener(ev, function(){ armed = true; ensureSentinel(); }, true);
});

function rootBack(){
  var sh = document.querySelector(".cr-tbg");                              // our upload / level / status sheets
  if(sh){ if(sh.parentNode) sh.parentNode.removeChild(sh); pushSentinel(); return; }
  var hs = window.crBackHandlers || [];                                    // other scripts can add: function(){ …; return true }
  for(var i = 0; i < hs.length; i++){ try{ if(hs[i]()){ pushSentinel(); return; } }catch(e){} }
  if(overlayOpen()){ try{ window.crBack(); }catch(e){} pushSentinel(); return; }
  if(appShown()){
    if(stack.length > 1){ stack.pop(); go(stack[stack.length - 1]); pushSentinel(); return; }
    if(cur && cur.tab && cur.tab !== "home"){ stack = [{ tab: "home", sub: null, at: Date.now() }]; go(stack[0]); pushSentinel(); return; }
  }
  if(exitArmed) return;                                                    // second press: let the app close
  exitArmed = true; toast("Press back again to exit");
  clearTimeout(exitTimer);
  var tries = 0;
  exitTimer = setTimeout(function again(){
    if(overlayOpen() && tries++ < 20){ exitTimer = setTimeout(again, 1000); return; }
    exitArmed = false; pushSentinel();
  }, 2000);
}
window.addEventListener("popstate", function(e){
  var s = e.state;
  if(s && (s.crp || s.crroot)) return;                                     // the page-stack code's own entries
  rootBack();
});

window.__crBackNav = { observe: observe, stack: function(){ return stack.slice(); } };
})();
