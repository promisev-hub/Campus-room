/* Campus Room — back-debug.js  (diagnostic only)
   Turn on:  open  /?backdebug=1  once.   Turn off:  /?backdebug=0
   It records what the back button does (even when the app closes) and shows the record the next time you open the app. */
(function(){
var KEY="cr_bd_on",LOG="cr_bd_log";
try{
  if(/[?&]backdebug=1/.test(location.search))localStorage.setItem(KEY,"1");
  if(/[?&]backdebug=0/.test(location.search)){localStorage.setItem("cr_bd_off","1");localStorage.removeItem(LOG)}
  if(localStorage.getItem("cr_bd_off")==="1")return;
}catch(e){return}
var t0=Date.now();
function rd(){try{return JSON.parse(localStorage.getItem(LOG)||"[]")}catch(e){return[]}}
function wr(a){try{localStorage.setItem(LOG,JSON.stringify(a.slice(-90)))}catch(e){}}
function st(){try{return JSON.stringify(history.state)}catch(e){return"?"}}
function log(m){var a=rd();a.push(((Date.now()-t0)/1000).toFixed(1)+"s "+m+" [len "+history.length+", state "+st()+"]");wr(a)}
var prev=rd();
var a0=prev.slice();var dm=[];["standalone","minimal-ui","fullscreen","browser"].forEach(function(m){try{if(matchMedia("(display-mode: "+m+")").matches)dm.push(m)}catch(e){}});
a0.push("=== NEW OPEN "+new Date().toLocaleTimeString()+" mode="+dm.join(",")+" standalone="+(window.matchMedia&&matchMedia("(display-mode: standalone)").matches)+" ===");
a0.push("ref="+(document.referrer||"(none)")+" navStandalone="+navigator.standalone);
a0.push("ua="+navigator.userAgent.replace(/\s+/g," ").slice(0,150));
wr(a0);
log("loaded "+location.pathname+location.search);
function act(){try{var u=navigator.userActivation;return u?("active="+u.isActive+" everActive="+u.hasBeenActive):"n/a"}catch(e){return"?"}}
["pushState","replaceState"].forEach(function(n){var o=history[n];history[n]=function(s){log(n+" "+JSON.stringify(s)+" "+act());return o.apply(this,arguments)}});
["go","back"].forEach(function(n){var o=history[n];history[n]=function(x){log("history."+n+"("+(x===undefined?"":x)+")");return o.apply(this,arguments)}});
window.addEventListener("popstate",function(e){log("POPSTATE -> "+JSON.stringify(e.state))});
window.addEventListener("pagehide",function(){log("PAGEHIDE (app closed or hidden)")});
document.addEventListener("visibilitychange",function(){log("visibility "+document.visibilityState)});
var taps=0;document.addEventListener("touchend",function(){taps++;if(taps<=4||taps%10===0)log("tap #"+taps)},true);
window.addEventListener("error",function(e){log("ERROR "+String(e.message).slice(0,80))});
function show(){
  var b=document.createElement("div");b.id="cr-bd-view";b.style.cssText="position:fixed;inset:0;z-index:2147483600;background:#000;color:#9f9;font:11px/1.35 monospace;overflow:auto;padding:10px;white-space:pre-wrap";
  b.textContent="BACK DEBUG (screenshot this; scroll for more)\n\n"+rd().join("\n");
  var x=document.createElement("button");x.textContent="Close";x.style.cssText="position:fixed;top:8px;right:8px;padding:10px 16px;z-index:2147483601";x.onclick=function(){b.remove();x.remove()};
  document.body.appendChild(b);document.body.appendChild(x);
}
function btn(){
  var d=document.createElement("button");d.textContent="BD";d.style.cssText="position:fixed;left:6px;bottom:90px;z-index:2147483500;width:40px;height:40px;border-radius:50%;border:0;background:#c00;color:#fff;font-weight:700";
  d.onclick=show;document.body.appendChild(d);
}
var tt=[];document.addEventListener("touchend",function(e){
  var t=e.changedTouches&&e.changedTouches[0];if(!t||t.clientY>90)return;
  var n=Date.now();tt.push(n);tt=tt.filter(function(x){return n-x<3000});
  if(tt.length>=5&&!document.getElementById("cr-bd-view")){tt=[];show()}
},true);
function ready(){var on=false;try{on=localStorage.getItem(KEY)==="1"}catch(e){}if(on){btn();if(prev.length)setTimeout(show,1500)}}
if(document.body)ready();else document.addEventListener("DOMContentLoaded",ready);
})();
