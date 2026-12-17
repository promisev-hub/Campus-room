(function(){
if(window.__crLightFix||window.CR_LIGHT_FIX===false)return;window.__crLightFix=1;
var root=document.documentElement,KEY="cr_mode",light=false,timer=0,last=0,gap=700,varsEl=null,varsTxt="",accHex="#7B00FF";

/* ---- colour helpers ---- */
function hex2rgb(h){h=String(h||"").trim().replace("#","");if(h.length===3)h=h.replace(/./g,"$&$&");if(!/^[0-9a-f]{6}$/i.test(h))return null;var n=parseInt(h,16);return[n>>16&255,n>>8&255,n&255]}
function rgb2hex(c){return"#"+c.map(function(v){return("0"+Math.round(v).toString(16)).slice(-2)}).join("")}
function rgb2hsl(c){var r=c[0]/255,g=c[1]/255,b=c[2]/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),h=0,s=0,l=(mx+mn)/2;if(mx!==mn){var d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h*=60}return[h,s*100,l*100]}
function hsl2rgb(h,s,l){h/=360;s/=100;l/=100;var r,g,b;if(!s){r=g=b=l}else{var q=l<.5?l*(1+s):l+s-l*s,p=2*l-q,f=function(t){if(t<0)t+=1;if(t>1)t-=1;return t<1/6?p+(q-p)*6*t:t<.5?q:t<2/3?p+(q-p)*(2/3-t)*6:p};r=f(h+1/3);g=f(h);b=f(h-1/3)}return[r*255,g*255,b*255]}
function lum(c){var a=c.map(function(v){v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*a[0]+.7152*a[1]+.0722*a[2]}
function ratio(a,b){var x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
function css(s){var m=String(s||"").match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s\/]+([\d.]+%?))?\s*\)/);if(!m)return null;var a=m[4]===undefined?1:parseFloat(m[4])/(/%/.test(m[4])?100:1);return[+m[1],+m[2],+m[3],a]}
function mix(t,b){var a=t[3];return[t[0]*a+b[0]*(1-a),t[1]*a+b[1]*(1-a),t[2]*a+b[2]*(1-a)]}

/* darkest-needed shade of the chosen app colour that still reads on light pages */
function acc(){
 var cur=(window.crTheme&&crTheme.current&&crTheme.current())||"#7B00FF",c=hex2rgb(cur)||[123,0,255],h=rgb2hsl(c),S=Math.max(55,Math.min(100,h[1])),L=Math.min(46,Math.max(26,h[2])),paper=[248,246,255];
 for(var l=L;l>=20;l-=2){var x=hsl2rgb(h[0],S,l);if(ratio(x,paper)>=5)return rgb2hex(x)}
 return rgb2hex(hsl2rgb(h[0],S,20));
}
function ink(){return hex2rgb(getComputedStyle(root).getPropertyValue("--off"))||[26,0,48]}

/* ---- static light-mode rules (all scoped, so dark mode is untouched) ---- */
function P(sels,body){return sels.map(function(s){return":root[data-cr-light] "+s}).join(",")+"{"+body+"}"}
var RULES=[
 P(["body"],"color:var(--off)"),
 P(["#topbar"],"background:rgba(255,255,255,.94)"),
 P([".bw"],"color:var(--off)"),
 P([".cwh",".mir",".status-bar"],"background:var(--bg2)"),
 P([".acard"],"background:rgba(255,255,255,.92);box-shadow:0 10px 30px rgba(40,20,90,.10)"),
 P(["#botnav"],"box-shadow:0 -4px 18px rgba(40,20,90,.10)"),
 P([".nb:hover",".nb.on"],"color:var(--plight)"),
 P([".otp-box",".field input",".field select",".field textarea"],"background:#fff"),
 P([".otp-box"],"color:var(--off)"),
 P([".field select option"],"background:#fff;color:var(--off)"),
 P([".qz-gn.done",".qh-seg button.on",".st-ch.on",".gs-tabs button.on"],"color:var(--plight)"),
 P([".aiset .on"],"color:var(--plight)!important"),
 P([".land-h .gw"],"background:linear-gradient(135deg,var(--p2),var(--plight));-webkit-background-clip:text;background-clip:text"),
 P(["#cr-brand","#cr-brand small"],"color:var(--muted)"),
 P([".status-viewer",".reel-modal",".rd-view",".vv-top",".hv-top",".toast"],"color:#F0EEFF"),
 P(["[data-cr-fx=\"a\"]"],"color:var(--cr-acc)!important"),
 P(["[data-cr-fx=\"d\"]"],"color:var(--off)!important"),
 P(["[data-cr-fx=\"l\"]"],"color:#F0EEFF!important")
].join("\n");

/* ---- safety net: finds text that is still unreadable and fixes just that text ---- */
var SKIP=/(^|[\s_-])(reels?|rg|hv|vv|rd|viewer|story|stories|toast|loading|cr-fx)([\s_-]|$)/i;
function skipped(el,cache){
 for(var n=el,i=0;n&&n!==document.body&&i<14;n=n.parentElement,i++){
  var c=cache.get(n);
  if(c===undefined){
   c=false;
   var s=(n.id||"")+" "+(n.getAttribute&&n.getAttribute("class")||"");
   if(SKIP.test(s))c=true;
   else if(n.firstElementChild&&n.querySelector(":scope > video, :scope > canvas"))c=true;
   cache.set(n,c);
  }
  if(c)return true;
 }
 return false;
}
function bgOf(n,cache){
 if(cache.has(n))return cache.get(n);
 var cs=getComputedStyle(n),res;
 if(cs.backgroundImage&&cs.backgroundImage!=="none")res=null;
 else{
  var c=css(cs.backgroundColor);
  if(c&&c[3]>=.98)res=[c[0],c[1],c[2]];
  else{
   var par=n.parentElement?bgOf(n.parentElement,cache):[255,255,255];
   res=par?(c&&c[3]>0?mix(c,par):par):null;
  }
 }
 cache.set(n,res);return res;
}
function decide(p,bgc,skc,D,A){
 if(skipped(p,skc))return null;
 var cs=getComputedStyle(p),tf=css(cs.webkitTextFillColor);
 if(tf&&tf[3]===0)return null;
 var tc=css(cs.color);if(!tc)return null;
 var bg=bgOf(p,bgc);if(!bg)return null;
 var fg=tc[3]<1?mix(tc,bg):tc;
 if(ratio(fg,bg)>=3)return null;
 var chroma=Math.max(tc[0],tc[1],tc[2])-Math.min(tc[0],tc[1],tc[2]);
 if(chroma>=45&&ratio(A,bg)>=4)return"a";
 return ratio(D,bg)>=ratio([240,238,255],bg)?"d":"l";
}
function collect(){
 var out=[],seen=new Set(),w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,null),n;
 while((n=w.nextNode())){
  if(!n.nodeValue||!/\S/.test(n.nodeValue))continue;
  var p=n.parentElement;if(!p||seen.has(p))continue;seen.add(p);
  var t=p.tagName;if(t==="SCRIPT"||t==="STYLE"||t==="NOSCRIPT"||t==="TEXTAREA"||t==="OPTION"||t==="TITLE")continue;
  if(p.closest("svg")||!p.getClientRects().length)continue;
  out.push(p);if(out.length>=3000)break;
 }
 return out;
}
function clearMarks(){var o=document.querySelectorAll("[data-cr-fx]");for(var i=0;i<o.length;i++)o[i].removeAttribute("data-cr-fx")}
function scan(){
 timer=0;if(!light||!document.body)return;
 var t0=performance.now(),i;
 clearMarks();
 accHex=acc();
 var els=collect(),bgc=new Map(),skc=new Map(),res=[],D=ink(),A=hex2rgb(accHex);
 for(i=0;i<els.length;i++){var k=null;try{k=decide(els[i],bgc,skc,D,A)}catch(e){}if(k)res.push([els[i],k])}
 for(i=0;i<res.length;i++)res[i][0].setAttribute("data-cr-fx",res[i][1]);
 var dt=performance.now()-t0;gap=dt>40?Math.min(5000,gap*2):Math.max(700,gap/2);last=performance.now();
}
function schedule(now){
 if(!light||timer)return;
 timer=setTimeout(scan,now?30:Math.max(300,gap-(performance.now()-last)));
}

/* ---- light / dark detection, saving and restoring the choice ---- */
function detect(){var v=(root.style.getPropertyValue("--bg")||"").trim(),c=hex2rgb(v)||css(v);return!!c&&lum(c)>.5}
function writeVars(){
 var a=acc(),t=":root[data-cr-light]{--plight:"+a+" !important;--p3:"+a+" !important;--cr-acc:"+a+"}";
 if(t!==varsTxt&&varsEl){varsTxt=t;varsEl.textContent=t}
}
function sync(){
 var on=detect();
 if(on!==light){
  light=on;
  if(on)root.setAttribute("data-cr-light","");
  else{root.removeAttribute("data-cr-light");clearMarks()}
 }
 if(light){writeVars();schedule(true)}
}
function wrap(){
 var sm=window.setMode;
 if(typeof sm!=="function"||sm.__crw)return;
 var w=function(mode){var r=sm.apply(this,arguments);try{if(mode==="light"||mode==="dark")localStorage.setItem(KEY,mode)}catch(e){}sync();return r};
 w.__crw=1;window.setMode=w;
}
function restore(){
 var m=null;try{m=localStorage.getItem(KEY)}catch(e){}
 if(m!=="light"||!document.getElementById("mode-light")||typeof window.setMode!=="function")return;
 var st=window.showToast;window.showToast=function(){};
 try{window.setMode("light")}catch(e){}
 window.showToast=st;
}
function boot(){
 var s=document.createElement("style");s.id="cr-light-rules";s.textContent=RULES;document.head.appendChild(s);
 varsEl=document.createElement("style");varsEl.id="cr-light-vars";document.head.appendChild(varsEl);
 wrap();
 new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:["style"]});
 new MutationObserver(function(){schedule(false)}).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["class"]});
 setInterval(function(){if(light&&!document.hidden)schedule(false)},2500);
 restore();sync();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
})();
