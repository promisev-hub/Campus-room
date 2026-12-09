var RP=null;
function reportsView(v){
  v.innerHTML='<div id="rcount" class="sm">Loading...</div><div id="rlist"></div>';
  adm({action:'rep_list'}).then(function(j){
    if(!j.data){var c=document.getElementById('rcount');if(c)c.textContent=j.error||'Could not load';return}
    RP=j.data;renderReports();
  }).catch(function(){var c=document.getElementById('rcount');if(c)c.textContent='Network error'});
}
function renderReports(){
  var c=document.getElementById('rcount'),l=document.getElementById('rlist');
  if(!RP||!c||!l)return;
  c.textContent=RP.length?RP.length+' open reports':'No open reports';
  l.innerHTML=RP.map(function(r){
    return '<div class="card"><b>'+esc(r.reason)+'</b><span class="chip">'+esc(r.kind)+'</span><div class="sm" style="margin:6px 0">'+esc(r.preview||'')+'</div>'+(r.note?'<div class="sm">Note: '+esc(r.note)+'</div>':'')+'<div class="sm">'+esc(new Date(r.createdAt).toLocaleString())+'</div><div class="row" style="margin-top:10px"><button class="g" data-rp="'+esc(r.id)+'" data-rd="dismiss">Dismiss</button>'+(r.kind==='post'?'<button class="p" data-rp="'+esc(r.id)+'" data-rd="remove">Remove post</button>':'<button class="p" data-rp="'+esc(r.id)+'" data-rd="disable">Disable account</button>')+'</div></div>';
  }).join('');
}
document.addEventListener('click',function(e){
  var b=e.target&&e.target.closest?e.target.closest('[data-rp]'):null;
  if(!b)return;
  var id=b.getAttribute('data-rp'),d=b.getAttribute('data-rd');
  if(d!=='dismiss'&&!confirm(d==='remove'?'Remove this post? Its owner will be told.':'Disable this account? They will not be able to sign in.'))return;
  adm({action:'rep_resolve',id:id,decision:d}).then(function(j){
    if(j.ok){RP=(RP||[]).filter(function(x){return x.id!==id});renderReports()}
    else alert(j.error||'Failed');
  }).catch(function(){alert('Network error')});
});
