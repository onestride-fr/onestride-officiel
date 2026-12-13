/* OneStride multi-recipient picker. Switch searches without losing checked identities. */
function strideRecipientPicker(dlg,{inputId,lookup,current,sendBatch,max=12,selectedLabel='Choisis une ou plusieurs personnes.'}){
 if(!document.getElementById('stride-recipient-picker-style')){
  const style=document.createElement('style');style.id='stride-recipient-picker-style';
  style.textContent=`
   .stride-recipient-grid{display:grid;gap:.45rem;margin-block:.6rem}
   .stride-recipient-grid button{display:flex;align-items:center;justify-content:space-between;text-align:left;gap:.6rem;width:100%;margin:0}
   .stride-recipient-grid button[aria-pressed=true]{border:2px solid var(--accent,currentColor)}
   .stride-recipient-picked{display:flex;flex-wrap:wrap;gap:.35rem;margin-block:.55rem}
   .stride-recipient-picked:empty{display:none}
   .stride-recipient-picked button{width:auto;margin:0;padding:.3rem .6rem;min-height:38px;overflow-wrap:anywhere}
   .stride-recipient-check{font-weight:750;color:var(--accent,currentColor)}
   .stride-share-mode{white-space:normal!important;text-wrap:balance;min-height:52px}
  `;document.head.append(style);
 }
 const input=dlg.querySelector('#'+inputId),status=dlg.querySelector('[data-share-status]'),result=dlg.querySelector('[data-share-results]');
 const pickedNode=dlg.querySelector('[data-share-picked]'),send=dlg.querySelector('[data-share-send]'),close=dlg.querySelector('[data-share-close]');
 if(!input||!status||!result||!pickedNode||!send||!close)return;
 const picked=new Map(),sent=new Set();let timer,busy=false,hits=[],version=0;
 function animateSelected(){
  pickedNode.replaceChildren();
  for(const [id,handle] of picked){
   const b=document.createElement('button');b.type='button';b.textContent=handle+' ×';b.disabled=busy;
   b.setAttribute('aria-label','Retirer '+handle+' de la sélection');
   b.onclick=()=>{picked.delete(id);refresh();};pickedNode.append(b);
  }
  send.disabled=busy||!picked.size;
  send.textContent=busy?'Envoi en cours…':picked.size>1?'Envoyer '+picked.size+' invitations':'Envoyer l’invitation';
 }
 function refresh(){
  animateSelected();result.replaceChildren();
  for(const hit of hits){
   if(!hit||typeof hit.id!=='string'||typeof hit.handle!=='string'||sent.has(hit.id))continue;
   const b=document.createElement('button');b.type='button';b.disabled=busy;
   b.setAttribute('aria-pressed',String(picked.has(hit.id)));
   const label=document.createElement('span');label.textContent=hit.handle;
   const check=document.createElement('span');check.className='stride-recipient-check';check.setAttribute('aria-hidden','true');check.textContent=picked.has(hit.id)?'✓':'＋';
   b.append(label,check);result.append(b);
   b.onclick=()=>{
    if(!current()||busy)return;
    if(picked.has(hit.id))picked.delete(hit.id);
    else if(picked.size>=max){status.textContent='Tu peux sélectionner jusqu’à '+max+' personnes par envoi.';return;}
    else picked.set(hit.id,hit.handle);
    status.textContent=picked.size?picked.size+' sélectionné'+(picked.size>1?'s':'')+'. Tu peux continuer la recherche.':selectedLabel;
    refresh();
   };
  }
 }
 input.addEventListener('input',()=>{
  clearTimeout(timer);const request=++version,t=input.value.trim();hits=[];refresh();
  if(t.length<2){status.textContent=picked.size?'Ta sélection est gardée. Tape au moins deux caractères.':'Tape au moins deux caractères.';return;}
  timer=setTimeout(async()=>{
   if(!current()||busy||request!==version)return;status.textContent='Recherche…';
   try{
    const rows=await lookup(t);
    if(!current()||busy||request!==version)return;
    hits=Array.isArray(rows)?rows:[];refresh();
    status.textContent=hits.some(hit=>!sent.has(hit.id))?selectedLabel:'Aucun autre identifiant ne correspond.';
   }catch(e){if(current()&&request===version)status.textContent=e?.message||'Recherche indisponible.';}
  },280);
 });
 send.addEventListener('click',async()=>{
  if(!current()||busy||!picked.size)return;
  busy=true;input.disabled=true;close.disabled=true;++version;clearTimeout(timer);refresh();status.textContent='Envoi des invitations…';
  let failed=[];
  try{
   const batch=[...picked].map(([id,handle])=>({id,handle}));
   const outcomes=await sendBatch(batch);
   if(!current())return;
   const ok=[];
   for(const hit of batch){
    const x=outcomes.find(v=>v.id===hit.id);
    if(x?.ok){sent.add(hit.id);picked.delete(hit.id);ok.push(hit.handle);}
    else failed.push(hit.handle+(x?.error?' : '+x.error:''));
   }
   status.textContent=(ok.length?(ok.length===1?'Invitation envoyée à ':'Invitations envoyées à ')+ok.join(', ')+'. ':'')+
     (failed.length?'À réessayer : '+failed.join(' ; '):'Tu peux commencer sans attendre.');
  }catch(e){if(current())status.textContent=e?.message||'Les invitations n’ont pas pu être confirmées. Réessaie.';}
  finally{busy=false;if(dlg.isConnected){input.disabled=false;close.disabled=false;refresh();}}
 });
 close.addEventListener('click',()=>{if(!busy)dlg.close()});
 dlg.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
 dlg.addEventListener('close',()=>{clearTimeout(timer);dlg.remove();},{once:true});
 refresh();
}
function strideRecipientPickerMarkup(inputId){
 return '<label>Rechercher un identifiant<input id="'+inputId+'" type="search" maxlength="40" placeholder="Ex. Claire" autocomplete="off"></label>'+
  '<p data-share-status role="status">Tape le début d’un identifiant.</p><div class="stride-recipient-picked" data-share-picked aria-label="Personnes sélectionnées"></div>'+
  '<div class="stride-recipient-grid" data-share-results></div><button type="button" class="primary" data-share-send disabled>Envoyer l’invitation</button>'+
  '<button type="button" data-share-close>Fermer</button>';
}
function stridePrepareChoices(canShare){
 if(!canShare)return btn('Préparer cette séance','strideSaveOnce()',true);
 return '<button class="stride-share-mode" type="button" onclick="strideSaveOnce()"><b>Préparer pour moi</b><small>Sans invitation</small></button>'+
  '<button class="stride-share-mode" type="button" onclick="strideSaveOnce(true)"><b>Préparer et partager</b><small>Avec un ou plusieurs utilisateurs OneStride</small></button>';
}
