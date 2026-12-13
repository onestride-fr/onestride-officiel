/* OneStride auth UI; no OAuth or database implementation in the view. */
(function(){
'use strict';
window.makeOneStrideAccountUI = function({begin, finish, current, configure, applyRestore, attach, enableFull, signUpPassword, signInPassword, requestReset, completeReset}){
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
  if(signUpPassword&&signInPassword)button(pane.actions,intent==='recover'?'Se connecter par e-mail':'Continuer par e-mail',()=>emailForm(intent,ov,intent!=='recover'),true);
  button(pane.actions,'Retour',remove);
 }
 function emailForm(intent,ov,signup){
  const pane=panel(signup?'Créer un compte par e-mail':'Connexion par e-mail',signup?'Tu recevras un lien pour confirmer ton adresse.':'Utilise l’adresse et le mot de passe de ton compte OneStride.');
  const form=document.createElement('form');
  const field=(title,type,auto)=>{
   const label=document.createElement('label'),input=document.createElement('input');
   label.textContent=title;input.type=type;input.autocomplete=auto;input.required=true;
   label.append(input);form.append(label);return input;
  };
  const email=field('Adresse e-mail','email','email');
  const pass=field('Mot de passe','password',signup?'new-password':'current-password');
  const again=signup?field('Confirme ton mot de passe','password','new-password'):null;
  if(signup){pass.minLength=12;again.minLength=12;}
  const eye=button(form,'Afficher le mot de passe',()=>{
   const visible=pass.type==='password';pass.type=visible?'text':'password';
   if(again)again.type=pass.type;
   eye.textContent=visible?'Masquer le mot de passe':'Afficher le mot de passe';
   eye.setAttribute('aria-pressed',String(visible));
  });
  eye.setAttribute('aria-pressed','false');
  const submit=button(form,signup?'Envoyer la confirmation':'Se connecter',()=>{},true);
  submit.type='submit';pane.actions.append(form);
  form.addEventListener('submit',async e=>{
   e.preventDefault();if(submit.disabled)return;
   submit.disabled=true;pane.state.textContent='Un instant…';
   try{
    const args={intent,localId:intent==='attach'?ov?.id:null};
    if(signup){
     await signUpPassword(args,email.value,pass.value,again.value);
     if(live(pane)){
      const waiting=panel('Vérifie tes e-mails','Ouvre le lien de confirmation reçu. Si tu le fais sur un autre appareil, reviens ici puis connecte-toi avec ton mot de passe.');
      button(waiting.actions,'Continuer avec mon mot de passe',()=>emailForm(intent,ov,false),true);
      button(waiting.actions,'Retour',()=>show(intent));
     }
    }else{
     const r=await signInPassword(args,email.value,pass.value);
     if(live(pane))resultView(r);
    }
   }catch(error){if(live(pane))pane.state.textContent=error.message||'Impossible de continuer.'}
   finally{pass.value='';if(again)again.value='';if(live(pane))submit.disabled=false}
  });
  if(signup)button(pane.actions,'J’ai déjà un compte',()=>emailForm(intent,ov,false));
  if(!signup&&requestReset)button(pane.actions,'Mot de passe oublié ?',()=>resetRequest(intent,ov,email.value));
  button(pane.actions,'Retour',()=>show(intent));
 }
 function resetRequest(intent,ov,prefill){
  const pane=panel('Mot de passe oublié','Renseigne ton adresse pour demander un lien de réinitialisation.');
  const email=document.createElement('input');email.type='email';email.autocomplete='email';email.value=prefill;
  email.setAttribute('aria-label','Adresse e-mail');pane.actions.append(email);
  const send=button(pane.actions,'Envoyer un lien',()=>{},true);
  send.addEventListener('click',handle(pane,send,async()=>{
   try{await requestReset(email.value);if(live(pane))pane.state.textContent='Si cette adresse est associée à un compte, tu recevras un lien. Ouvre-le dans le même navigateur.';}
   catch(error){if(live(pane))pane.state.textContent=error.message}
  }));
  button(pane.actions,'Retour',()=>emailForm(intent,ov,false));
 }
 function updatePasswordView(){
  const pane=panel('Choisir un nouveau mot de passe','Au moins 12 caractères.');
  const field=title=>{const label=document.createElement('label'),input=document.createElement('input');label.textContent=title;input.type='password';input.autocomplete='new-password';label.append(input);pane.actions.append(label);return input;};
  const pass=field('Nouveau mot de passe'),confirm=field('Confirme ton mot de passe');
  const save=button(pane.actions,'Enregistrer le mot de passe',()=>{},true);
  save.addEventListener('click',handle(pane,save,async()=>{
   try{
    await completeReset(pass.value,confirm.value);
    if(live(pane)){const done=panel('Mot de passe modifié','Tu peux maintenant te reconnecter avec ton nouveau mot de passe.');button(done.actions,'Se connecter',()=>emailForm('recover',null,false),true);}
   }catch(error){if(live(pane))pane.state.textContent=error.message}
   finally{pass.value='';confirm.value=''}
  }));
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
   restore.addEventListener('click',handle(pane,restore,async()=>{
    try{await applyRestore(r);if(live(pane))remove()}
    catch(e){if(live(pane))pane.state.textContent=e.message||'La reconnexion a échoué. Tes profils restent sur cet appareil.'}
   }));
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
 return {show,fullPanel,updatePasswordView, async resume(){const r=await finish();if(r)resultView(r)}};
};
})();
