from pathlib import Path
import json
import sys
common="""
const strideSharedHomeSelection={profile:null,choice:null};
function strideSharedChoice(rows){
 const owner=profiles.current;
 if(strideSharedHomeSelection.profile!==owner)Object.assign(strideSharedHomeSelection,{profile:owner,choice:null});
 if(!rows.length){strideSharedHomeSelection.choice=null;return null;}
 if(strideSharedHomeSelection.choice==='program')return null;
 return rows.find(x=>x.id===strideSharedHomeSelection.choice)||rows[0];
}
function strideSharedHomeSet(id){
 strideSharedHomeSelection.profile=profiles.current;strideSharedHomeSelection.choice=id;show('home');
}
function strideSharedCompactCard(id,focus,peer,target,estimated,preview){
 return '<button class="routejourney routeprogram stride-once-program" data-stride-shared-ready type="button" onclick="'+preview+'(&quot;'+esc(id)+'&quot;)">'+
 '<span><span class="programtop"><small>SÉANCE PONCTUELLE PARTAGÉE</small><strong>↗</strong></span><b>'+esc(strideOnceGoals[focus]||'Séance de renforcement')+'</b>'+
 '<small>Avec '+esc(peer)+' · Voir les exercices</small></span></button>';
}
function strideSharedLaunchHome(id,target,estimate,launch,own){
 return '<p class="stride-duration-preview" data-stride-shared-duration>'+esc(strideSharedDurationText(target,estimate))+'</p>'+
 btn('C’est parti →',launch+'(&quot;'+esc(id)+'&quot;)',true)+
 (own?btn('Revenir à '+(d.strideOnce&&!d.strideOnce.done?'ma séance':'mon programme'),'strideSharedHomeSet(&quot;program&quot;)'):btn('Voir mon parcours','show(&quot;journey&quot;)'));
}
function strideSharedDurationText(target,estimate){
 return Number.isInteger(target)&&target>=5&&target<=120?target+' min choisies'+(target===estimate?'':' · ≈ '+estimate+' min prévues'):'≈ '+estimate+' min prévues';
}
"""

def improve_home(s):
 def one(a,b):
  nonlocal s
  assert s.count(a)==1,(a,s.count(a))
  s=s.replace(a,b)
 one('function strideRouteFixed(k){',common+'\nfunction strideRouteFixed(k){')
 identification='const once=d.strideOnce,onceFocus'
 pick="strideSharedChoice(strideSharedRows('accepted'))"
 one(identification,'const selectedShare=!a&&!d.strideBackupRecovery?'+pick+':null;'+identification)
 one("d.strideOnce=q;dlg.remove();save();show('home');if(share)", "d.strideOnce=q;strideSharedHomeSelection.profile=profiles.current;strideSharedHomeSelection.choice='program';dlg.remove();save();show('home');if(share)")
 args="selectedShare.id,selectedShare.plan.focus,selectedShare.sender,selectedShare.plan.targetMinutes,selectedShare.plan.minutes,'strideSharedPreview'"
 one("${once?'<button class=\"routejourney routeprogram stride-once-program\"","${selectedShare?strideSharedCompactCard("+args+") : once?'<button class=\"routejourney routeprogram stride-once-program\"")
 args="selectedShare.id,selectedShare.plan.targetMinutes,selectedShare.plan.minutes,'strideSharedBegin'"
 one("btn('Terminer','stopSession()'):once?", "btn('Terminer','stopSession()'):selectedShare?strideSharedLaunchHome("+args+",!!p||!!(once&&!once.done)):once?")
 one("${!a&&(once?!once.done:p&&p.completed<p.total)?", "${!a&&!selectedShare&&(once?!once.done:p&&p.completed<p.total)?")
 a=s.index('function strideShareHome(){');b=s.index('function strideShareJournal(){',a)
 s=s[:a]+"""function strideShareHome(){
 if(!strideShareAccount())return '';
 return strideSharedRows('accepted').map(x=>'<section class="journey-summary"><small>HORS PROGRAMME</small><h2>Séance ponctuelle partagée avec '+esc(x.sender)+'</h2><p>'+
  esc((strideOnceGoals[x.plan.focus]||'Séance de renforcement')+' · '+strideSharedDurationText(x.plan.targetMinutes,x.plan.minutes))+'</p>'+
  btn('Voir les exercices','strideSharedPreview(&quot;'+esc(x.id)+'&quot;)')+
  btn('Afficher sur l’accueil','strideSharedHomeSet(&quot;'+esc(x.id)+'&quot;)')+'</section>').join('');
}
"""+s[b:]
 one("""  if(!d.active){if(state==='accepted')show('home');else render();}""","""  if(!d.active){if(state==='accepted')strideSharedHomeSet(id);else render();}""")
 one(""" if(page==='home'&&!document.getElementById('strideSharedHome')){
  const cards=strideShareHome();if(cards)app.insertAdjacentHTML('beforeend',cards);
 }
""","")
 one("""(!d.active?btn('Commencer la séance partagée','strideSharedBegin('+js+')',true):'')""","''")
 one("""' · ≈ '+x.plan.minutes+' min</p>'+items+actions""","""' · '+esc(strideSharedDurationText(x.plan.targetMinutes,x.plan.minutes))+'</p>'+items+actions""")
 one('Number(q.duration)||Number(d.lastDuration)||strideDefaultDuration();','strideRouteTarget();')
 one('focus:q.focus,minutes:Math.round(spec.duration),','focus:q.focus,minutes:Math.round(spec.duration),targetMinutes:requested,')
 one('mins:x.duration,targetMinutes:x.duration,plannedMinutes:x.duration','mins:x.duration,targetMinutes:Number.isInteger(row.plan.targetMinutes)?row.plan.targetMinutes:x.duration,plannedMinutes:x.duration')
 one(""" if(!confirmInitialCoachScreen())return;
 document.getElementById('strideSharingPreview')?.remove();""",""" if(!confirmInitialCoachScreen())return;
 if(d.strideGymConfirmed!==true||gyms[d.gym]?.archived){strideConfirmExistingGym();return}
 document.getElementById('strideSharingPreview')?.remove();""")
 return s

def publish(out):
 index=out/'index.html'
 h=improve_home(index.read_text()).replace('name="application-version" content="1.2.0"','name="application-version" content="1.2.1"')
 h=h.replace("Après acceptation, la séance apparaît à l’accueil et dans Parcours.","Après acceptation, la séance apparaît dans la carte habituelle sur l’accueil et dans Parcours. Ouvrir la carte affiche les exercices ; seul « C’est parti » lance la séance. Les nouvelles invitations indiquent le temps choisi et, s’il est différent, le temps estimé.")
 index.write_text(h)
 sw=out/'sw.js';sw.write_text(sw.read_text().replace("shell-v1.2.0-catalogue","shell-v1.2.1-catalogue",1))
 (out/'VERSION').write_text('1.2.1\n')
 (out/'BUILD_REVISION').write_text('r61\n')
 release_note="Une séance partagée acceptée utilise la carte habituelle sur l’accueil. Accepter ou vérifier les exercices ne lance pas l’entraînement."
 duration_note="Les nouvelles invitations conservent le temps choisi et distinguent la durée estimée. Le départ reste le bouton « C’est parti »."
 hp=out/'release-history.json';hist=json.loads(hp.read_text());hist['currentVersion']='1.2.1'
 hist['entries'].insert(0,{'version':'1.2.1','displayVersion':'1.2.1','summary':[release_note,duration_note]})
 hp.write_text(json.dumps(hist,ensure_ascii=False,indent=2)+'\n')
 cp=out/'CHANGELOG.md';change=cp.read_text();i=change.index('## V')
 cp.write_text(change[:i]+'## V1.2.1\n\n- '+release_note+'\n- '+duration_note+'\n\n'+change[i:])

if __name__=='__main__':
 publish(Path(sys.argv[1]))
