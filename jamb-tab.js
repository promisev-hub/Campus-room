(function(){
function build(){
  const stabs=document.querySelector(".stabs"),tbody=document.querySelector(".tbody");
  if(!stabs||!tbody)return false;
  if(document.getElementById("stb-jamb"))return true;
  stabs.insertAdjacentHTML("beforeend",'<button class="stb" id="stb-jamb">🎓 JAMB Practice</button>');
  tbody.insertAdjacentHTML("beforeend",'<div class="tp" id="tp-jamb"><div id="jamb-box"></div></div>');
  document.getElementById("stb-jamb").addEventListener("click",function(){
    switchTER("jamb");
    const box=document.getElementById("jamb-box");
    if(box&&!box.firstChild){
      box.innerHTML='<iframe src="/jamb-practice.html?embed=1" style="width:100%;height:calc(100vh - 230px);min-height:480px;border:0;border-radius:12px;background:#070b16"></iframe>';
    }
  });
  return true;
}
if(!build()){let n=0;const t=setInterval(function(){if(build()||++n>40)clearInterval(t);},500);}
})();
