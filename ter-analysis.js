(function(){
var watched=false;
function draw(){try{if(window.CRStudy)window.CRStudy.renderAnalytics()}catch(e){console.log(e)}}
setInterval(function(){
  var tp=document.getElementById("tp-ter"),a=document.querySelector(".analytics");
  if(!tp||!a)return;
  if(a.parentNode!==tp){tp.insertBefore(a,tp.firstChild);draw()}
  if(!watched){watched=true;
    new MutationObserver(function(){if(tp.classList.contains("on"))draw()}).observe(tp,{attributes:true,attributeFilter:["class"]})}
},1000);
})();
