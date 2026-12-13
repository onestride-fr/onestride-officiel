/* OneStride Official: immutable shared workout plans; private exercise logs stay local to each profile. */
const strideSharing={id:null,rows:[],pending:false,repeat:false,stamp:0,prompted:new Set()};
function strideShareAccount(){const id=profiles.current;return id&&profiles.items[id]?.accountId?id:null;}
function strideShareRpc(name,args={},form=null){
 const rpc=window.OneStrideAccount?.sharing;
 if(!rpc)throw Error('La connexion est encore en cours. Réessaie dans un instant.');
 return rpc(name,args,form);
}
function strideShareIssue(node,e){if(node?.isConnected)node.textContent=e?.message||'Réessaie dans un instant.';}
async function strideSaveIdentifier(field,form){
 if(!window.OneStrideAssociationRequired)return true;
 const label=field?.value.trim();
 if(!form?.isConnected||!field||!label)return false;
 let status=form.querySelector('[data-stride-identity-status]');
 if(!status){status=document.createElement('p');status.dataset.strideIdentityStatus='';status.setAttribute('role','status');field.closest('label').after(status);}
 if(status.dataset.wait==='1')return false;
 status.dataset.wait='1';status.textContent='Vérification de l’identifiant…';
 try{
  const canonical=await strideShareRpc('onestride_identifiant',{t:label},form);
  if(!form.isConnected||field.value.trim()!==label)return false;
  field.value=canonical;status.textContent='';return true;
 }catch(e){strideShareIssue(status,e);return false;}
 finally{delete status.dataset.wait;}
}
function strideShareState(){
 const id=strideShareAccount();
 if(id!==strideSharing.id)Object.assign(strideSharing,{id,rows:[],stamp:0,pending:false,repeat:false,prompted:new Set()});
 return id;
}
function strideSharedRows(state){
 if(!strideShareState())return [];
 const consumed=new Set([...(d.strideSharedConsumed||[]),...(d.history||[]).map(h=>h.sharedInviteId),d.active?.sharedInviteId]);
 return strideSharing.rows.filter(x=>x.state===state&&(state!=='accepted'||!consumed.has(x.id)));
}
function strideSharedEntry(id){return strideShareState()?strideSharing.rows.find(x=>x.id===id):null;}
function strideShareSide(q){
 const recipients=Array.isArray(q?.shareRecipients)?q.shareRecipients.filter(x=>typeof x==='string').slice(0,12):[];
 return recipients.length?'Séance ponctuelle partagée avec '+recipients.join(', '):'';
}
function strideShareHome(){
 if(!strideShareAccount())return '';
 const cards=strideSharedRows('accepted').map(x=>'<section class="stride-shared-card"><small>Séance ponctuelle partagée avec '+esc(x.sender)+'</small><h3>'+esc(strideOnceGoals[x.plan.focus]||'Séance de renforcement')+'</h3><p>≈ '+x.plan.minutes+' min</p>'+
 btn('Voir les exercices','strideSharedPreview('+JSON.stringify(x.id)+')')+
 (!d.active?btn('Commencer la séance partagée','strideSharedBegin('+JSON.stringify(x.id)+')',true):'')+'</section>').join('');
 return cards?'<div id="strideSharedHome">'+cards+'</div>':'';
}
function strideShareJournal(){
 const rows=strideSharedRows('refused');
 return rows.map(x=>'<div class="stride-shared-refusal"><button type="button" class="sessiontile compactjournal" data-stride-refused="'+esc(x.id)+'" onclick="strideSharedPreview(\''+esc(x.id)+'\')"><small>Séance ponctuelle partagée avec '+esc(x.sender)+'</small><strong>'+esc(strideOnceGoals[x.plan.focus]||'Séance')+'</strong><span>Refusée · proposée par '+esc(x.sender)+'</span></button>'+
 '<div class="stride-shared-swipe" hidden>'+btn('Accepter','strideSharedAnswer('+JSON.stringify(x.id)+',"accepted")')+
 '<button type="button" aria-label="Retirer cette invitation" onclick="strideSharedAnswer(\''+esc(x.id)+'\',\'removed\')">🗑</button></div></div>').join('');
}
function strideShareSwipes(){
 for(const tile of app.querySelectorAll('[data-stride-refused]')){
  let point=null,skip=false;
  tile.addEventListener('pointerdown',e=>{point={x:e.clientX,y:e.clientY};skip=false;});
  tile.addEventListener('pointercancel',()=>{point=null;});
  tile.addEventListener('pointerup',e=>{
   if(point&&point.x-e.clientX>35&&Math.abs(point.y-e.clientY)<25){
    tile.nextElementSibling.hidden=false;skip=true;
   }
   point=null;
  });
  tile.addEventListener('click',e=>{if(skip){e.preventDefault();e.stopImmediatePropagation();skip=false;}},true);
 }
}
function strideSharedDialog(id,heading,body){
 document.getElementById(id)?.remove();
 const dlg=document.createElement('dialog');dlg.id=id;
 dlg.setAttribute('aria-labelledby',id+'Title');
 dlg.innerHTML='<h2 id="'+id+'Title">'+esc(heading)+'</h2>'+body;
 document.body.appendChild(dlg);dlg.showModal();return dlg;
}
function strideSharedPreview(id){
 const x=strideSharedEntry(id);if(!x)return;
 const items=x.plan.steps.map(z=>{
  if(!Object.hasOwn(E,z.k))return '';
  const label=isTimed(z.k)?journalDuration(z.minutes*60):z.sets+' série'+(z.sets>1?'s':'')+(strideTimedSeries(z.k)?' × '+strideHoldSeconds(z)+' s':z.reps?' × '+(z.reps.endsWith(' par côté')?z.reps.replace(' par côté',' rép. par côté'):z.reps+' rép.'):'');
  return stridePreviewExercise(z.k,label);
 }).join('');
 const js=JSON.stringify(id);
 const actions=x.state==='refused'?btn('Accepter','strideSharedAnswer('+js+',"accepted")',true)+btn('Retirer du Journal','strideSharedAnswer('+js+',"removed")'):(!d.active?btn('Commencer la séance partagée','strideSharedBegin('+js+')',true):'');
 return strideSharedDialog('strideSharingPreview','Séance ponctuelle partagée','<p>Proposée par '+esc(x.sender)+' · ≈ '+x.plan.minutes+' min</p>'+items+actions+btn('Fermer','this.closest("dialog").remove()'));
}
function strideSharedPrompt(){
 if(!strideShareAccount()||d.active||!['home','journey','history'].includes(page)||document.querySelector('dialog[open]'))return;
 const x=strideSharedRows('pending').find(x=>!strideSharing.prompted.has(x.id));if(!x)return;
 strideSharing.prompted.add(x.id);
 const js=JSON.stringify(x.id);
 const dlg=strideSharedDialog('strideSharingPrompt','Invitation OneStride','<p>'+esc(x.sender)+' voudrait partager une séance ponctuelle avec toi.</p><p>'+esc(strideOnceGoals[x.plan.focus]||'Séance')+' · ≈ '+x.plan.minutes+' min</p><p data-stride-shared-error role="status"></p>'+btn('Accepter','strideSharedAnswer('+js+',"accepted")',true)+btn('Refuser','strideSharedAnswer('+js+',"refused")'));
 dlg.addEventListener('cancel',e=>e.preventDefault());
}
async function strideSharePoll(force=false){
 const id=strideShareState();
 if(!id||!window.OneStrideAccount?.sharing||d.active||!['home','journey','history'].includes(page)||document.visibilityState==='hidden')return;
 if(strideSharing.pending){if(force)strideSharing.repeat=true;strideSharedPrompt();return;}
 if(!force&&Date.now()-strideSharing.stamp<6000){strideSharedPrompt();return;}
 strideSharing.pending=true;strideSharing.stamp=Date.now();
 try{
  const rows=await strideShareRpc('onestride_workout_inbox');
  if(strideShareState()!==id||!Array.isArray(rows))return;
  const sane=rows.filter(x=>/^[a-f0-9-]{36}$/i.test(x.id)&&x.plan&&Array.isArray(x.plan.steps)&&typeof x.sender==='string');
  if(JSON.stringify(strideSharing.rows)!==JSON.stringify(sane)){strideSharing.rows=sane;if(!document.querySelector('dialog[open]')&&!d.active)render();}
  strideSharedPrompt();
 }catch{/* Never interrupt a normal workout because invitations are unavailable. */}
 finally{if(strideSharing.id===id){
   strideSharing.pending=false;
   if(strideSharing.repeat){strideSharing.repeat=false;queueMicrotask(()=>strideSharePoll(true));}
  }}
}
async function strideSharedAnswer(id,decision){
 const profile=strideShareAccount(),row=strideSharedEntry(id);
 if(!profile||!row||strideSharing.answering)return;
 if(decision==='removed'&&!confirm('Retirer cette invitation refusée du Journal ?'))return;
 strideSharing.answering=true;
 try{
  const state=await strideShareRpc('onestride_answer_workout',{invite:id,decision});
  if(strideShareAccount()!==profile)return;
  if(state!==decision)throw Error('Ce choix n’a pas été confirmé.');
  row.state=state;
  document.getElementById('strideSharingPrompt')?.remove();document.getElementById('strideSharingPreview')?.remove();
  if(!d.active){if(state==='accepted')show('home');else render();}
 }catch(e){
  const err=document.querySelector('[data-stride-shared-error]');
  if(err)strideShareIssue(err,e);else alert(e.message);
 }finally{strideSharing.answering=false;}
}
function strideShareFrozenSpec(snapshot,opts={}){
 const gym=gymName(),ready=readinessState(),event=eventContext(d.program||{focus:snapshot.focus,secondary:[]},Date.now());
 const reason=typeof snapshot==='object'&&coachScreenAllows(d.coachScreen)&&!strideJunior()&&
   ready.level!=='stop'?(ready.factor<1||hardFatigue()||externalExposure(Date.now()).hard||event.factor<1?'Ta récupération ne permet pas de lancer exactement cette séance aujourd’hui.':null):'Ce profil ne peut pas commencer cette séance.';
 if(reason)return {valid:false,plan:[],details:{},warnings:[reason]};
 const unavailable=snapshot.steps.find(z=>!safeAvailable(z.k)||(!opts.receiver&&!strideOnceAllowed(z.k,opts.original)));
 if(unavailable)return {valid:false,plan:[],details:{},warnings:['Exercice incompatible avec la salle ou tes restrictions : '+strideExerciseTitle(unavailable.k)+'.']};
 const same=snapshot.steps.map(z=>{
   const last=(!opts.receiver&&strideOnceEffort(opts.original)==='easy')?null:stridePrefillLastSet(z.k);
   return [z.k,{...z,onceKg:Math.max(0,Number(last?.kg)||0),intensity:'Commence avec une charge adaptée, sans forcer.'}];
 });
 return {valid:true,plan:snapshot.steps.map(z=>z.k),details:Object.fromEntries(same),duration:snapshot.minutes,remaining:0,effortApplied:opts.original?strideOnceEffort(opts.original):'normal',kind:'guided',warnings:[]};
}
function strideSharedBegin(id){
 const row=strideSharedEntry(id);if(!row||row.state!=='accepted'||d.active||!strideSharedRows('accepted').includes(row))return;
 const x=strideShareFrozenSpec(row.plan,{receiver:true});
 if(!x.valid){alert(x.warnings[0]);return;}
 if(!confirmInitialCoachScreen())return;
 document.getElementById('strideSharingPreview')?.remove();
 d.active={sharedInviteId:id,sharedPeer:row.sender,isSharedWorkout:true,once:{focus:row.plan.focus,effort:'normal',effortApplied:'normal'},supplemental:true,
  plan:[...x.plan],originalPlan:[...x.plan],prescription:x.details,originalPrescription:structuredClone(x.details),
  sessionKind:'guided',sessionName:strideOnceGoals[row.plan.focus]||'Séance partagée',i:0,s:0,logs:[],start:Date.now(),mins:x.duration,targetMinutes:x.duration,plannedMinutes:x.duration,gym:gymName(),rest:0,skips:[],deferred:[],programId:null,sets:2};
 save();show('train');
}
function strideSharedOffer(){
 if(!strideShareAccount()||!d.strideOnce||d.strideOnce.done||d.active)return;
 const id=profiles.current,q=d.strideOnce,requested=Number(q.duration)||Number(d.lastDuration)||strideDefaultDuration();
 const spec=strideOncePrescription(requested,q,true);
 if(!spec.valid){alert(spec.warnings?.[0]||'Prépare une séance compatible avant le partage.');return;}
 if(Object.keys(spec.videoMeta||{}).length){alert('Le partage est disponible pour les exercices guidés, pas encore pour les séances vidéo.');return;}
 let snapshot=q.shareSnapshot||{
  focus:q.focus,minutes:Math.round(spec.duration),
  steps:spec.plan.map(k=>{const z=spec.details[k];return {k,sets:z.sets,rest:z.rest,reps:String(z.reps||''),minutes:Number(z.minutes.toFixed(3)),...(strideTimedSeries(k)?{holdSeconds:strideHoldSeconds(z)}:{})};})
 };
 const dlg=strideSharedDialog('strideSharingOffer','Partager avec un utilisateur','<label>Rechercher un identifiant<input id="strideShareNeedle" type="search" maxlength="40" placeholder="Ex. Claire" autocomplete="off"></label><p data-share-status role="status">Tape le début de son identifiant.</p><div data-share-results></div>'+btn('Fermer','this.closest("dialog").remove()'));
 const input=dlg.querySelector('input'),status=dlg.querySelector('[role=status]'),results=dlg.querySelector('[data-share-results]');
 const current=()=>dlg.isConnected&&profiles.current===id&&d.strideOnce===q&&!d.active;
 let timer;
 input.addEventListener('input',()=>{
  clearTimeout(timer);const t=input.value.trim();results.replaceChildren();
  if(t.length<2){status.textContent='Tape au moins deux caractères.';return;}
  timer=setTimeout(async()=>{
   if(!current())return;status.textContent='Recherche…';
   try{
    const hits=await strideShareRpc('onestride_find_identifiants',{t});
    if(!current()||input.value.trim()!==t)return;
    status.textContent=hits.length?'Choisis la bonne personne.':'Aucun identifiant ne commence par ce texte.';
    for(const hit of hits){
     const b=document.createElement('button');b.type='button';b.textContent=hit.handle;
     b.onclick=async()=>{
      if(!current()||b.disabled)return;
      if(!confirm('Partager cette séance avec '+hit.handle+' ?'))return;
      b.disabled=true;input.disabled=true;
      for(const peer of results.querySelectorAll('button'))peer.disabled=true;
      status.textContent='Envoi de l’invitation…';
      try{
       q.shareKey??=crypto.randomUUID();
       const sent=await strideShareRpc('onestride_invite_workout',{target:hit.id,source:q.shareKey,payload:snapshot});
       if(!sent||!current())return;
       q.shareSnapshot=snapshot;q.shareRecipients=[...new Set([...(q.shareRecipients||[]),hit.handle])];save();
       results.replaceChildren();status.textContent='Invitation envoyée à '+hit.handle+'. Tu peux commencer sans attendre.';
      }catch(e){if(current()){strideShareIssue(status,e);input.disabled=false;for(const peer of results.querySelectorAll('button'))peer.disabled=false;}}
     };
     results.append(b);
    }
   }catch(e){if(current()&&input.value.trim()===t)strideShareIssue(status,e);}
  },350);
 });
 dlg.addEventListener('close',()=>{clearTimeout(timer);dlg.remove();},{once:true});
}
function strideShareAfterRender(){
 if(!window.OneStrideAssociationRequired)return;
 if(page==='home'&&!document.getElementById('strideSharedHome')){
  const cards=strideShareHome();if(cards)app.insertAdjacentHTML('beforeend',cards);
 }
 strideShareSwipes();
 queueMicrotask(strideSharePoll);
 queueMicrotask(()=>window.OneStrideAccount?.listenInvites());
}
window.addEventListener('onestride:inbox-changed',()=>strideSharePoll(true));
setInterval(()=>{if(!document.querySelector('dialog[open]'))strideSharePoll();},6000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')strideSharePoll(true);});
