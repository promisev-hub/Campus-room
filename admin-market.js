var MK=null;
function marketView(v){
  v.innerHTML='<div id="mcount" class="sm">Loading...</div><input id="ms" placeholder="Search business, owner or place" oninput="renderMarket()"><div id="mlist"></div>';
  if(MK){renderMarket();return}
  adm({action:'biz_list'}).then(function(j){
    if(!j.data){var c=document.getElementById('mcount');if(c)c.textContent=j.error||'Could not load';return}
    MK=j.data;renderMarket();
  }).catch(function(){var c=document.getElementById('mcount');if(c)c.textContent='Network error'});
}
function renderMarket(){
  var c=document.getElementById('mcount'),l=document.getElementById('mlist');
  if(!MK||!c||!l)return;
  c.textContent=MK.length+' businesses in Market Square';
  var q=(document.getElementById('ms').value||'').toLowerCase();
  var rows=MK.filter(function(b){return !q||(b.bizName+' '+b.owner+' '+b.username+' '+b.bizPlace+' '+b.bizType+' '+b.school).toLowerCase().indexOf(q)>-1});
  l.innerHTML=rows.slice(0,100).map(function(b){
    return '<div class="card"><b>'+esc(b.bizName)+'</b><span class="chip">'+esc(b.bizType||'Other')+'</span><div class="sm">'+esc(b.bizDesc||'')+'<br>'+(b.bizPlace?esc(b.bizPlace)+'<br>':'')+'Owner: '+esc(b.owner||'(no name)')+(b.username?' · @'+esc(b.username):'')+' · '+esc(b.school||'no school')+'</div><button class="g" data-rm="'+esc(b.uid)+'" style="margin-top:8px">Remove from Market Square</button></div>';
  }).join('')+(rows.length>100?'<p class="sm">Showing 100 of '+rows.length+'. Search to narrow.</p>':'');
}
document.addEventListener('click',function(e){
  var b=e.target&&e.target.closest?e.target.closest('[data-rm]'):null;
  if(!b)return;
  var uid=b.getAttribute('data-rm');
  var why=prompt('Why are you removing this business? The owner will be told.','');
  if(why===null)return;
  adm({action:'biz_remove',uid:uid,reason:why}).then(function(j){
    if(j.ok){MK=(MK||[]).filter(function(x){return x.uid!==uid});renderMarket()}
    else alert(j.error||'Failed');
  }).catch(function(){alert('Network error')});
});
