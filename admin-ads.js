function adsView(v){
  v.innerHTML='<div id="adcount" class="sm">Loading...</div><div id="adlist"></div>';
  adm({action:'ads_admin_list'}).then(function(j){
    var c=document.getElementById('adcount'),l=document.getElementById('adlist');
    if(!c||!l)return;
    if(!j.data){c.textContent=j.error||'Could not load';return}
    c.textContent=j.data.length?j.data.length+' live ads':'No live ads';
    l.innerHTML=j.data.map(function(a){
      return '<div class="card">'+(a.img?'<img src="'+esc(a.img)+'" alt="" style="width:100%;max-height:200px;object-fit:cover;border-radius:10px;margin-bottom:8px">':'')+'<b>'+esc(a.title)+'</b><span class="chip">'+esc(a.cat||'')+'</span><div class="sm">'+esc(a.price||'')+' '+esc(a.desc||'')+'<br>By '+esc(a.name||'?')+' · ends '+esc(new Date(a.expiresAt).toLocaleDateString())+'</div><button class="g" data-adrm="'+esc(a.id)+'" style="margin-top:8px">Remove ad</button></div>';
    }).join('');
  }).catch(function(){var c=document.getElementById('adcount');if(c)c.textContent='Network error'});
}
document.addEventListener('click',function(e){
  var b=e.target&&e.target.closest?e.target.closest('[data-adrm]'):null;
  if(!b)return;
  var why=prompt('Why are you removing this ad? The seller will be told.','');
  if(why===null)return;
  adm({action:'ads_admin_remove',id:b.getAttribute('data-adrm'),reason:why}).then(function(j){
    if(j.ok){var v=document.getElementById('view');if(v)adsView(v)}
    else alert(j.error||'Failed');
  }).catch(function(){alert('Network error')});
});
