/* OneStride auth UI; no OAuth or database implementation in the view. */
(function(){
'use strict';
window.makeOneStrideAccountUI = function({begin, finish, current, configure, applyRestore, attach, enableFull}){
 let dlg, serial=0;
 const remove=()=>{dlg?.remove();dlg=null;serial++};
 const button=(area,title,fn,primary=false)=>{
  const el=document.createElement('button'); el.type='button'; el.textContent=title;
  if(primary)el.className='primary';
  el.addEventListener('click',fn);area.append(el);return el;
 };
 function panel(title,line){
  remove();dlg=document.createElement('dialog');dlg.id='onestride-account';
  const heading=document.createElement('h2');heading.textContent=title;
  heading.id='onestride-account-title';heading.tabIndex=-1;heading.autofocus=true;
  dlg.setAttribute('aria-labelledby',heading.id);
  const intro=document.createElement('p');intro.textContent=line;
  const actions=document.createElement('div');actions.className='onestride-account-actions';
  const state=document.createElement('p');state.setAttribute('role','status');
  dlg.append(heading,intro,actions,state);document.body.append(dlg);dlg.showModal();
  dlg.addEventListener('cancel',e=>{e.preventDefault();remove()});
  return {actions,state,token:serial};
 }
 function live(v){return v.token===serial&&dlg?.isConnected}
 function handle(pane,el,task){
  return async()=>{
   el.disabled=true;pane.state.textContent='Un instant…';
   try{await task()}catch{if(live(pane))pane.state.textContent='Impossible de continuer. Tes profils sur cet appareil sont conservés.'}
   finally{if(live(pane))el.disabled=false}
  };
 }
 function show(intent){
  if(!['create','recover','attach'].includes(intent))return;
  const ov=current();
  if(intent==='attach'&&(!ov||ov.isLocked))return;
  const pane=panel(intent==='create'?'Créer ton compte':intent==='recover'?'Récupérer ton profil':'Sauvegarder ce profil',
   'Connecte-toi pour sauvegarder ou récupérer ton profil. Les photos restent sur cet appareil.');
  const google=button(pane.actions,'Continuer avec Google',()=>{},true);
  google.addEventListener('click',handle(pane,google,async()=>{
   const result=await begin({intent,localId:intent==='attach'?ov.id:null});
   if(live(pane)&&result)resultView(result);
  }));
  button(pane.actions,'Retour',remove);
 }
 const detail='OneStride sauvegardera sur ton compte privé ton programme, tes séances, tes statistiques, tes réglages et tes mesures, dont le poids et les mensurations. Les photos restent sur cet appareil.';
 function fullPanel(){
  const pane=panel('Sauvegarder toutes mes données',detail);
  const allow=button(pane.actions,'J’accepte la sauvegarde complète',()=>{},true);
  allow.addEventListener('click',handle(pane,allow,async()=>{await enableFull();if(live(pane))remove()}));
  button(pane.actions,'Retour',remove);
 }
 function resultView(r){
  if(r.action==='configure-new'){
   const pane=panel('Compte connecté',detail);
   const next=button(pane.actions,'J’accepte et je configure mon profil',()=>{},true);
   next.addEventListener('click',handle(pane,next,async()=>{await configure(r);if(live(pane))remove()}));
   button(pane.actions,'Retour',remove);
  }else if(r.action==='offer-restore'){
   const pane=panel('Profil sauvegardé','Retrouve '+r.backup.profile.name+' et sa progression sur cet appareil.');
   const restore=button(pane.actions,r.localId?'Reconnecter ce profil':'Récupérer ce profil',()=>{},true);
   restore.addEventListener('click',handle(pane,restore,async()=>{await applyRestore(r);if(live(pane))remove()}));
   button(pane.actions,'Retour',remove);
  }else if(r.action==='offer-initial-backup'){
   const pane=panel('Activer la sauvegarde de ce profil',detail);
   const activate=button(pane.actions,'J’accepte et j’active la sauvegarde',()=>{},true);
   activate.addEventListener('click',handle(pane,activate,async()=>{await attach(r);if(live(pane))remove()}));
   button(pane.actions,'Retour',remove);
  }else if(r.action==='no-backup'){
   const pane=panel('Aucun profil à récupérer','Ce compte ne contient pas encore de sauvegarde.');
   button(pane.actions,'Retour',remove,true);
  }else{
   const pane=panel('Profil non associé','Les profils de cet appareil n’ont pas été modifiés.');
   button(pane.actions,'Retour',remove,true);
  }
 }
 return {show,fullPanel, async resume(){const r=await finish();if(r)resultView(r)}};
};
})();
