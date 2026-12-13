from pathlib import Path
import gzip, re, shutil, sys
from once_preview import once_preview
from regular_series import regular_series
from once_level import once_level
from finish_bonus import finish_bonus
from official_sharing import official_sharing
from route_preview import route_preview
from occupied_group import occupied_group
from route_muscle_labels import route_muscle_labels
from release_faq import publish_faq
base=Path(__file__).resolve().parent
out=Path(sys.argv[1]).resolve()
key=(base/'public-key.txt').read_text().strip()
assert re.fullmatch(r'sb_publishable_[A-Za-z0-9_-]+',key)
h=(out/'index.html').read_text()
def once(a,b):
 global h
 assert h.count(a)==1,a
 h=h.replace(a,b)
# Shared locations only. Keep the existing equipment-report source and private Maison inventory.
once("const remote=await gymAPI('stride_v1_gyms?select=name,display_name,archived');", "const remote=await strideOfficialCatalogue('stride_v1_gyms?select=name,display_name,archived');")
once("const rows=await gymAPI('stride_v1_equipment?select=gym,exercise,status');", "const rows=await strideOfficialCatalogue('stride_v1_equipment?select=gym,exercise,status');")
once("function syncGyms(){", """async function strideOfficialCatalogue(path){
 const r=await fetch('https://vaosrcohhrootixqugoi.supabase.co/rest/v1/'+path,{signal:AbortSignal.timeout(8000),headers:{apikey:document.querySelector('meta[name=onestride-auth-public]').content}});
 if(!r.ok)throw Error('Catalogue unavailable');
 return r.json();
}
const strideGymSubmissions=new WeakSet();
async function stridePickOfficialGym(prefix,dialog){
 if(!dialog?.isConnected||strideGymSubmissions.has(dialog))return '';
 const field=document.getElementById(prefix+'gym');
 const isNew=!field||field.value==='__new__';
 const label=strideGymInput(prefix);
 if(!label||label===strideHome||!isNew)return label?strideResolveGym(prefix):'';
 const known=strideGymFind(label);
 if(known&&gyms[known]?.shared){strideUnhideGym(known);return known;}
 const localProfile=profiles.current;
 let status=dialog.querySelector('[data-onestride-gym-write]');
 if(!status){status=document.createElement('p');status.dataset.onestrideGymWrite='';status.setAttribute('role','status');document.getElementById(prefix+'gymcity')?.closest('label')?.after(status);}
 status.textContent='Enregistrement dans le catalogue commun…';
 strideGymSubmissions.add(dialog);
 try{
  if(!window.OneStrideAccount)throw Error('La connexion est encore en cours. Réessaie dans un instant.');
  const saved=await window.OneStrideAccount.shareGym(label,dialog);
  if(!dialog.isConnected||profiles.current!==localProfile)return '';
  const old=Object.hasOwn(gyms,saved)?gyms[saved]:null;
  Object.defineProperty(gyms,saved,{value:{...(old||{absent:[],present:[]}),displayName:saved,archived:false,shared:true},enumerable:true,writable:true,configurable:true});
  strideUnhideGym(saved);
  // A concurrent read may have started before this write; a later refresh can merge it.
  status.textContent='';
  return saved;
 }catch(e){status.textContent=e.message||'La salle n’a pas été ajoutée. Réessaie.';return '';}
 finally{strideGymSubmissions.delete(dialog);}
}
let strideGymCatchUpBusy=false;
async function strideSharePendingGym(write,owner){
 const id=profiles.current,g=d.gym;
 const pending=()=>id===profiles.current&&d.gym===g&&profiles.items[id]?.accountId===owner&&g!==strideHome&&
  Object.hasOwn(gyms,g)&&!gyms[g]?.shared&&!gyms[g]?.archived&&gymQueue.some(q=>q.name===g&&!q.k);
 if(strideGymCatchUpBusy||!pending())return;
 strideGymCatchUpBusy=true;
 try{
  await syncGyms();
  if(!pending())return;
  const label=strideGymLabel(g);
  if(!label.includes(' — '))return;
  const known=Object.keys(gyms).find(id=>gyms[id]?.shared&&!gyms[id].archived&&strideGymKey(strideGymLabel(id))===strideGymKey(label));
  const saved=known||await write(label,()=>pending()?owner:null);
  if(!pending())return;
  // Retain the local ID used by sessions and machine settings, even if server spelling differs.
  if(!Object.hasOwn(gyms,saved))Object.defineProperty(gyms,saved,{value:{absent:[],present:[],displayName:saved,shared:true},enumerable:true,writable:true,configurable:true});
  Object.assign(gyms[g],{shared:true,displayName:saved,sharedName:saved});
  persistProfiles();
 }catch{/* Leave the original queued request intact for the next reconnect. */}
 finally{strideGymCatchUpBusy=false;}
}
function syncGyms(){""")
once("const hidden=strideHiddenGyms();return Object.keys(gyms).filter(k=>k!==strideHome", """const hidden=strideHiddenGyms();const list=Object.keys(gyms);
  return list.filter(k=>{
   const peer=gyms[k]?.sharedName;
   if(peer&&peer!==k&&Object.hasOwn(gyms,peer)&&!gyms[peer]?.archived)return includeCurrent&&k===gymName();
   return !(includeCurrent&&gymName()!==k&&gyms[gymName()]?.sharedName===k);
  }).filter(k=>k!==strideHome""")

once("async function createNamedProfile(){let name=", "async function createNamedProfile(){const form=document.getElementById('createprofile');if(!form?.isConnected||strideGymSubmissions.has(form))return;let name=")
once("let gym=strideResolveGym('new');", "let gym=await stridePickOfficialGym('new',form);")
once("const name=strideResolveGym('add');", "const name=await stridePickOfficialGym('add',dlg);")
once("const gym=strideResolveGym('confirm');", "const gym=await stridePickOfficialGym('confirm',dialog);")
once("Les équipements Maison restent privés dans ton profil sur cet appareil.", "Ton matériel Maison reste privé et tu le retrouves quand tu récupères ton profil.")
once("Les salles ajoutées et les corrections d’équipement restent sur cet appareil.", "Les nouvelles salles de sport sont partagées. Les réglages d’équipement personnels restent sur cet appareil.")
once("Les salles déjà enregistrées sont réutilisées si le nom correspond.", "Ce nom de salle sera visible par tous. N’indique aucune donnée personnelle.")
once("function strideDemoAccountCreate(){return window.StrideBackupPreview?window.StrideBackupPreview.show('create'):newProfile()}","function strideDemoAccountCreate(){return window.OneStrideAccount?OneStrideAccount.show('create'):newProfile()}")
once("function enterHome(){show('home');","function enterHome(){if(strideRequireAssociation())return;show('home');")
once("function bootProfile(){applyProfileTheme();","function bootProfile(){applyProfileTheme();if(strideRequireAssociation())return;")
once("function show(p){page=p;","function show(p){if(window.OneStrideAssociationRequired&&strideRequireAssociation())return;page=p;")

once("+strideRestoreMarkup('welcomeRestore')+'</div>'","+(window.OneStrideAccount?btn('Récupérer mon profil',\"OneStrideAccount.show('recover')\"):'')+strideRestoreMarkup('welcomeRestore')+'</div>'")
once("+strideRestoreMarkup('welcomeRestore')+'</div>'","+(window.OneStrideAssociationRequired?'':strideRestoreMarkup('welcomeRestore'))+'</div>'")
once("profiles.items[id]=p;document.getElementById('createprofile').remove();if(first)","profiles.items[id]=p;const createdForm=document.getElementById('createprofile');createdForm.remove();if(first)")
once("enterHome()}else switchProfile(id)}","if(!window.OneStrideAssociationRequired)enterHome()}else if(window.OneStrideAssociationRequired&&window.OneStrideAccount?.ownsForm(createdForm)){persistProfiles();profiles.current=id;d=p.data;save()}else await switchProfile(id);if(window.OneStrideAssociationRequired&&window.OneStrideAccount?.ownsForm(createdForm))strideFirstSaveScreen();await window.OneStrideAccount?.formCreated(id,createdForm);if(window.OneStrideAssociationRequired&&!profiles.items[id]?.accountId&&!document.getElementById('onestride-first-save'))bootProfile()}")
once("Bienvenue dans STRIDE':'Ajouter un profil","Bienvenue dans OneStride':'Ajouter un profil")
once('<b>stride<span>.</span></b>','<b>OneStride<span aria-hidden="true">.</span></b>')
once('Apparence de STRIDE','Apparence de OneStride')
once("return heading+'<button class=\"sessiontile compactjournal\" onclick=\"sessionDetail('+i+')\">", "return heading+'<button class=\"sessiontile compactjournal\" '+(x.once&&!x.progressionAdvanced&&!d.active?'data-stride-once-remove=\"'+[i,Number(x.start),Number(x.end)].join(',')+'\" ':'')+'onclick=\"sessionDetail('+i+')\">")
once("||'<section>Aucune séance enregistrée.</section>'} function journalDuration", "||'<section>Aucune séance enregistrée.</section>';window.strideMountJournalSwipe?.(el,strideDeleteOnceFromJournal)} function journalDuration")
once("function sessionDetail(i){", """function strideDeleteOnceFromJournal(index,start,end){
 const row=d.history?.[index],id=profiles.current;
 if(!row?.once||!id||d.active||row.start!==start||row.end!==end||row.progressionAdvanced)return;
 if(!confirm('Supprimer cette séance ponctuelle du journal et des statistiques ? La progression de ton programme ne changera pas.'))return;
 if(profiles.current!==id||d.history?.[index]!==row||d.active)return;
 const nextData={...d,history:d.history.filter((_,i)=>i!==index)};
 if(nextData.strideOnce?.done&&nextData.strideOnce.start===start)delete nextData.strideOnce;
 const next={...profiles,items:{...profiles.items,[id]:{...profiles.items[id],data:nextData}}};
 try{localStorage.setItem(profileKey,JSON.stringify(next))}
 catch{alert('La séance n’a pas été supprimée. Le stockage de cet appareil est indisponible.');return;}
 profiles=next;d=nextData;
 window.StrideBackupPilot?.queue();window.StrideGooglePilot?.queue();window.OneStrideAccount?.queue();
 sessionPage();
}
function sessionDetail(i){""")
once("}).join('')+'</div>'}function statPage()","}).join('')+(x.once&&!x.progressionAdvanced&&!d.active?btn('Supprimer cette séance ponctuelle','strideDeleteOnceFromJournal('+[i,Number(x.start),Number(x.end)].join(',')+')'):'')+'</div>'}function statPage()")


once("Le coach adapte les séances à ton âge. Cette donnée reste sur ton appareil.","Le coach adapte les séances à ton âge. Si ton profil est sauvegardé en ligne, ta date de naissance l’est aussi.")
once('Date de naissance<input type="date"', 'Date de naissance<span class="onestride-birth-control"><input type="date"')
once('"></label><small>Le coach adapte les séances à ton âge.', '"></span></label><small>Le coach adapte les séances à ton âge.')
once("window.StrideGooglePilot?.queue();if(profiles.current==='initial')","window.StrideGooglePilot?.queue();window.OneStrideAccount?.queue();if(profiles.current==='initial')")
# Keep recommendations, machine adjustments and ordinary profiles unchanged.
once("function last(k){", """function stridePrefillLastSet(k){
 if(!window.OneStridePilotEnabled)return last(k).at(-1);
 let latest,stamp=-Infinity;
 for(const session of d.history||[]){
  for(const entry of session.logs||[]){
   if(entry.k!==k||!Number.isFinite(entry.kg)||entry.kg<0||!(entry.reps>0)||entry.feel==='pain'||entry.status==='partial')continue;
   const at=[entry.date,entry.at,session.end,session.start].find(Number.isFinite)??0;
   if(at>=stamp){latest=entry;stamp=at;}
  }
 }
 return latest;
}
function last(k){""")
once("a.once?{kg:exerciseDose(k).onceKg||0}:last(k).at(-1)","a.once?{kg:exerciseDose(k).onceKg||0}:stridePrefillLastSet(k)")
h=h.replace("btn('Modifier mon profil','editLocalProfile()')+","btn('Modifier mon profil','editLocalProfile()')+(window.OneStrideAccount?btn('Récupérer un autre profil',\"document.getElementById('profilepicker').remove();OneStrideAccount.show('recover')\"):'')+(window.OneStrideAccount&&!window.OneStrideAssociationRequired&&!profiles.items[profiles.current].accountId?btn('Sauvegarder ce profil',\"document.getElementById('profilepicker').remove();OneStrideAccount.show('attach')\"):'')+(window.OneStrideAccount&&profiles.items[profiles.current].accountId&&!profiles.items[profiles.current].fullBackup?btn('Compléter la sauvegarde',\"document.getElementById('profilepicker').remove();OneStrideAccount.fullPanel()\"):'')+",1)
once("Object.entries(profiles.items).map(([id,p])=>'<button class=\"profiletile ","Object.entries(profiles.items).filter(([,p])=>!window.OneStrideAssociationRequired||p.accountId&&Number.isSafeInteger(p.backupRevision)&&p.backupRevision>0).map(([id,p])=>'<button class=\"profiletile ")
a="""
function strideFirstSaveScreen(message='Ton profil est créé. On enregistre la première sauvegarde…',retry=false){
 clearInterval(tick);
 document.querySelector('nav').style.visibility='hidden';
 document.body.dataset.page='welcome';
 app.innerHTML='<section id="onestride-first-save"><h2>Finalisons ton profil</h2><p role="status">'+esc(message)+'</p>'+
 (retry?btn('Réessayer la sauvegarde','OneStrideAccount.retryFirstSave()',true):'')+'</section>';
}
function strideRequireAssociation(){
 if(!window.OneStrideAssociationRequired||!profiles.current)return false;
 const p=profiles.items[profiles.current];
 if(!p||p.accountId&&Number.isSafeInteger(p.backupRevision)&&p.backupRevision>0)return false;
 // Launch as a fresh start: leave any old local entry intact but don't present a migration.
 clearInterval(tick);
 welcomeScreen(false);
 return true;
}
window.OneStrideConnectedBridge={
 active(){return profiles.current},
 sharePendingGym:strideSharePendingGym,
 all(){return profiles.items},
 current(){const id=profiles.current;return id?{id,isLocked:!!profiles.items[id]?.credential}:null},
 configure(){return newProfile()},
 reconnect(id,account,previous){
  const target=profiles.items[id];
  if(!target||target.accountId!==account||profiles.current!==previous)throw Error('Le profil actif a changé. Relance la reconnexion.');
  if(previous===id)return;
  if(d.active)throw Error('Mets fin à la séance en cours avant de changer de profil.');
  const next={...profiles,current:id};
  localStorage.setItem(profileKey,JSON.stringify(next));profiles=next;d=target.data;
  window.OneStrideAccount.disarm();
  document.getElementById('onestride-account-status')?.remove();
  document.getElementById('onestride-recovery-open')?.remove();
  document.getElementById('onestride-recovery-draft')?.remove();
  bootProfile();
 },
 grantFull(id){
  const before=profiles.items[id];
  if(!before||profiles.current!==id)throw Error('Profil changé.');
  const next={...profiles,items:{...profiles.items,[id]:{...before,fullBackup:true}}};
  localStorage.setItem(profileKey,JSON.stringify(next));profiles=next;
 },
 mark(id,account,rev){
  const before=profiles.items[id];if(!before||before.accountId&&before.accountId!==account)throw Error('Profil changé');
  const next={...profiles,items:{...profiles.items,[id]:{...before,accountId:account,backupRevision:rev}}};
  localStorage.setItem(profileKey,JSON.stringify(next));profiles=next;
 },
 restore({account,backup,localId}){
  if((d.active&&(!window.OneStrideAssociationRequired||profiles.items[profiles.current]?.accountId))||localId||Object.values(profiles.items).some(p=>p.accountId===account))throw Error('Ce profil est déjà sur cet appareil.');
  const id=crypto.randomUUID();
  const data=strideBackupData(structuredClone(backup.profile.data));
  const next={...profiles,current:id,items:{...profiles.items,[id]:{name:backup.profile.name,accountId:account,backupRevision:backup.revision,...(backup.profile.fullBackup?{fullBackup:true}:{}),data}}};
  localStorage.setItem(profileKey,JSON.stringify(next));profiles=next;d=next.items[id].data;bootProfile();
 },
 offerDraft(id,read){
  if(profiles.current!==id||d.active||!d.strideBackupRecovery)return;
  document.getElementById('onestride-recovery-draft')?.remove();
  let open=document.getElementById('onestride-recovery-open');
  if(!open){open=document.createElement('button');open.id='onestride-recovery-open';open.type='button';app.before(open);}
  open.textContent='Une séance est en pause · voir la reprise';
  open.onclick=()=>{if(profiles.current===id&&!d.active&&!g.open)g.showModal();};
  const g=document.createElement('dialog');g.id='onestride-recovery-draft';
  const heading=document.createElement('h2');heading.textContent='Séance en pause';
  const hint=document.createElement('p');hint.textContent='Une séance était en cours lors de la dernière sauvegarde. Ne la poursuis pas en même temps sur l’autre appareil.';
  const primary=document.createElement('button');primary.className='primary';primary.textContent='Reprendre la séance ici';
  primary.onclick=()=>{
   if(profiles.current!==id||d.active||!d.strideBackupRecovery)return;
   const a=read();
   if(!a||!coachScreenAllows(d.coachScreen)||readinessState().level==='stop'||a.partial||a.feedback?.stopReason==='pain'||a.logs.some(x=>x.feel==='pain')||a.plan.slice(a.i).some(k=>!safeAvailable(k))){
    hint.textContent='Cette séance ne peut pas être reprise telle quelle. La copie a été conservée.';return;
   }
   d.active=a;delete d.strideBackupRecovery;save();g.remove();open.remove();show('train');
  };
  const cancel=document.createElement('button');cancel.textContent='Garder en pause';cancel.onclick=()=>g.close();
  g.append(heading,hint,primary,cancel);document.body.appendChild(g);if(!document.querySelector('dialog[open]'))g.showModal();
 },
 status(id,state){
  if(profiles.current!==id)return;
  const labels={saved:'Sauvegarde en ligne mise à jour',saving:'Sauvegarde en cours…','not-saved':'Sauvegarde non confirmée. Tes données restent sur cet appareil.','needs-review':'Reconnecte ce profil pour vérifier la sauvegarde.','conflict':'Une autre version existe en ligne. Aucune séance locale n’a été écrasée.'};
  if(!labels[state])return;
  let p=document.getElementById('onestride-account-status');if(!p){p=document.createElement('p');p.id='onestride-account-status';p.setAttribute('role','status');app.before(p);}
  p.textContent=labels[state];
  if(state==='not-saved'&&document.getElementById('onestride-first-save')){
   strideFirstSaveScreen('Ton profil est enregistré ici. La sauvegarde en ligne n’a pas abouti. Tu n’as rien à ressaisir.',true);
  }else if((state==='not-saved'||state==='needs-review')&&profiles.items[id]?.accountId){
   const b=document.createElement('button');b.type='button';
   b.textContent=state==='not-saved'?'Réessayer la sauvegarde':'Reconnecter ce profil';
   b.addEventListener('click',()=>{if(profiles.current!==id)return;if(state==='not-saved')OneStrideAccount.queue();else OneStrideAccount.show('recover')});
   p.append(' ',b);
  }
 },
 emailReturn(title,line){
  document.getElementById('onestride-email-return')?.remove();
  const g=document.createElement('dialog');g.id='onestride-email-return';
  const brand=document.createElement('small');brand.textContent='OneStride';
  const h=document.createElement('h2');h.textContent=title;h.tabIndex=-1;h.autofocus=true;h.id='onestride-email-return-heading';
  const text=document.createElement('p');text.textContent=line;
  g.setAttribute('aria-labelledby',h.id);g.append(brand,h,text);document.body.appendChild(g);g.showModal();
 },
 problem(message){
  const p=document.createElement('p');p.setAttribute('role','alert');p.textContent=message;app.prepend(p);
 },
 firstSave(){strideFirstSaveScreen()},
 paint(force=false){if(force||!profiles.current||window.OneStrideAssociationRequired)bootProfile()}
};
"""
once('strideInstallStockCoach();strideInstallExerciseGallery();strideBindWakeEvents();',a+'strideInstallStockCoach();strideInstallExerciseGallery();strideBindWakeEvents();')
once('</head>','<meta name="referrer" content="no-referrer"><meta name="robots" content="noindex"><meta name="onestride-auth-public" content="'+key+'"><style>.stride-home-brand b{font-size:clamp(24px,7.3vw,40px)!important;letter-spacing:-.05em}#createprofile{box-sizing:border-box;width:100%;max-inline-size:100%;padding-inline:max(12px,env(safe-area-inset-left)) max(12px,env(safe-area-inset-right))}#createprofile label:has(>input[type=date]){display:block;width:100%;min-width:0}.onestride-birth-control{box-sizing:border-box;display:flex;align-items:center;width:100%;min-width:0;max-width:100%;min-height:44px;overflow:hidden;isolation:isolate;border:1px solid color-mix(in srgb,currentColor 17%,transparent);border-radius:24px;background:color-mix(in srgb,currentColor 7%,transparent);padding:0 12px;margin:6px 0 0}body .onestride-birth-control>input[type=date]{box-sizing:border-box!important;display:inline-flex!important;flex:1 1 0%!important;width:100%!important;min-width:0!important;max-width:100%!important;min-height:42px;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;outline:none!important}.onestride-birth-control>input[type=date]::-webkit-date-and-time-value{min-width:0;text-align:left}.onestride-birth-control:focus-within{border-color:var(--accent,#79BBA4)}#onestride-account:focus,#onestride-account-title:focus,#onestride-email-return:focus,#onestride-email-return-heading:focus{outline:none!important}#onestride-email-return>small{color:var(--accent,#79BBA4);font-weight:800}#onestride-account button:focus-visible{outline:2px solid var(--accent,#79BBA4);outline-offset:3px}</style><script src="./onestride-journal-swipe.js?v=3"></script><script src="./account-ui.js?v=20261213-8" defer></script><script type="module" src="./connected-entry.bundle.mjs"></script></head>')
(out/'index.html').write_text(finish_bonus(once_level(regular_series(once_preview(h)))))
h=(out/'index.html').read_text()
assert h.count("const strideStorageKey='stride-officiel-web-v1';")==1
h=h.replace("const strideStorageKey='stride-officiel-web-v1';","const strideStorageKey=window.OneStridePilotEnabled&&!window.OneStrideAssociationRequired?'onestride-officiel-pilote-v1':'stride-officiel-web-v1';")
inline="""<script>
window.OneStridePilotEnabled=location.origin==='https://onestride.fr';
window.OneStrideAssociationRequired=window.OneStridePilotEnabled;
try{
 if(window.OneStridePilotEnabled){
  const url=new URL(location.href),key='onestride-officiel-pilote-actif-v1';
  if(url.searchParams.get('essai-compte')==='google') sessionStorage.setItem(key,'1');
  // Existing test tabs keep their own storage and can finish an in-flight return.
  window.OneStrideAssociationRequired=sessionStorage.getItem(key)!=='1';
 }
}catch{}
</script>"""
assert h.count('<meta name="robots" content="noindex">')==1
h=h.replace('<meta name="robots" content="noindex">',inline)
h=h.replace('<script type="module" src="./connected-entry.bundle.mjs"></script>',"""<script type="module">
if(window.OneStridePilotEnabled) import('./connected-entry.bundle.mjs?v=20261213-17').catch(()=>{
 const p=document.createElement('p');p.setAttribute('role','alert');p.textContent='Connexion temporairement indisponible. Réessaie sans effacer tes données.';document.getElementById('app')?.prepend(p);
});
</script>""")
h=h.replace("OneStrideAccount.show('create'):newProfile()", "OneStrideAccount.show('create'):window.OneStridePilotEnabled?alert('Connexion en cours de chargement. Réessaie dans un instant.'):newProfile()")
(out/'index.html').write_text(publish_faq(route_muscle_labels(occupied_group(route_preview(official_sharing(h)))),out,False))
w=(out/'sw.js').read_text().replace("stride-officiel-shell-v1.1.2-","stride-officiel-shell-v1.2.0-")
w=w.replace("-catalogue-5-accueil-1';","-catalogue-5-accueil-1-officiel-compte-v26';",1)
w=w.replace("'./index.html',","'./index.html','./onestride-journal-swipe.js?v=3','./account-ui.js?v=20261213-8','./connected-entry.bundle.mjs?v=20261213-17',",1)
(out/'sw.js').write_text(w)

(out/'connected-entry.bundle.mjs').write_bytes(gzip.decompress((base/'connected-entry.bundle.mjs.gz').read_bytes()))
shutil.copy(base/'account-ui.js',out/'account-ui.js')
shutil.copy(base/'onestride-journal-swipe.js',out/'onestride-journal-swipe.js')
assert not (out/'preview-only.js').exists()
