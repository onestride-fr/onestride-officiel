/* Extra exercises extend the current guided workout, not the programme or a new workout. */
const strideBonusGroups={core:'Abdos et gainage',glutes:'Fessiers',legs:'Jambes',chest:'Pectoraux',back:'Dos',shoulders:'Épaules',arms:'Bras'};
const strideBonusPriorities={core:['dead','pal','plank','bird'],glutes:['hip','glutebridge','kick','abduct'],legs:['leg','ham','legext','calf','strideSquat','stepup'],chest:['press','pec','incline','dbpress','strideWallPush'],back:['row','lat','pullover','dbrow','trxrow'],shoulders:['shoulder','lateral','rear','dbshoulder','dblateral'],arms:['curl','tri','hammercurl','overheadtri']};
function strideBonusEligible(a){
 return !!a&&a===d.active&&a.i>=a.plan.length&&!a.partial&&!
  (d.program?.trial||strideJunior()||(!a.once&&a.supplemental)||['recovery','mobility'].includes(a.sessionKind))&&
  (a.logs||[]).some(z=>strideSeriesLogged(z)||z.durationSeconds>=30)&&
  coachScreenAllows(d.coachScreen)&&readinessState().level!=='stop'&&
  !(a.logs||[]).some(z=>z.feel==='pain'||z.reason==='pain')&&
  !(a.skipEvents||[]).some(z=>['pain','restriction'].includes(z.reason));
}
function strideBonusOriginalDone(a,feedback){
 return a.strideBonusBaseComplete===true&&Number.isInteger(a.strideBonusBase)&&a.strideBonusBase>0&&a.i>=a.strideBonusBase&&
  (feedback.stopReason==null||['time','fatigue','other'].includes(feedback.stopReason))&&
  !feedback.interpretation?.pain&&!a.logs.some(z=>z.feel==='pain'||z.reason==='pain'||z.reason==='restriction')&&
  !(a.skipEvents||[]).some(z=>['pain','restriction'].includes(z.reason))&&
  coachScreenAllows(d.coachScreen)&&readinessState().level!=='stop';
}
function strideBonusPlan(a,group='program',preceding=[]){
 if(!strideBonusEligible(a))return [];
 const now=Date.now(),base=d.program||{focus:d.focus||'balanced',frequency:1,weeks:1,completed:0,secondary:[]};
 const elapsed=Math.max(0,(now-a.start-(a.pausedMs||0))/60000),usedMinutes=Number(a.plannedMinutes)||0;
 const budget=Math.floor(Math.min(25,120-Math.max(elapsed,usedMinutes)))-preceding.reduce((sum,x)=>sum+x.minutes,0);
 const max=Math.min(3,3-(a.plan.length-(a.strideBonusBase??a.plan.length)),80-a.plan.length)-preceding.length;
 if(max<1||budget<1)return [];
 const same=group==='program',focus=same?(a.once?.focus||base.focus):group;
 const regularBase=a.once?{...base,focus,secondary:[],frequency:1,weeks:1,completed:0,onceKind:a.sessionKind||'fullA'}:base;
 const p=same?regularBase:{...base,focus,secondary:[],onceKind:undefined};
 const template=same?sessionTemplate(regularBase,Math.max(0,(a.sessionNumber??(base.completed+1))-1)):[];
 let allowed;
 if(same){
  const upper=['chest','back','shoulders','biceps','triceps'],lower=['quads','hamstrings','glutes','calves','adductors'],kind=a.sessionKind||'';
  allowed=kind==='push'?['chest','shoulders','triceps']:kind==='pull'?['back','biceps','shoulders']:
   /^upper/.test(kind)?upper:/^lower/.test(kind)?lower:goalMuscles[focus]||template.map(muscleFor).filter(Boolean);
  if(a.once&&goalMuscles[focus])allowed=goalMuscles[focus];
 }else allowed=goalMuscles[group]||[];
 const done=new Set([...preceding.map(x=>x.k),...a.plan,...(a.originalPlan||[]),...a.logs.map(z=>z.k),...(a.skips||[]),...(a.skipEvents||[]).map(z=>z.k),...(a.temporaryUnavailable||[]),...(a.busyAlternativeExclusions||[])]);
 const prefer=same?[...template,...(strideBonusPriorities[focus]||[]),...strideDurationComplements(a.sessionKind||'fullA')]:strideBonusPriorities[group]||[];
 const pool=[...new Set([...prefer,...Object.keys(E)])].filter(k=>!done.has(k)&&!isTimed(k)&&allowed.includes(muscleFor(k))&&safeAvailable(k));
 pool.sort((x,y)=>Number(!!exercisePresent(y))-Number(!!exercisePresent(x)));
 const external=externalExposure(now),recent=recentMuscles(now);for(const m of external.muscles)recent.add(m);
 const counts=weeklyCounts(now);for(const z of a.logs)if(strideSeriesLogged(z)&&z.feel!=='pain')for(const [m,v] of Object.entries(muscleCredits(z.k)))counts[m]=(counts[m]||0)+v;
 for(const row of preceding)for(const [m,v] of Object.entries(muscleCredits(row.k)))counts[m]=(counts[m]||0)+v*row.sets;
 const readiness=readinessState(now),event=eventContext(p,now);
 const factor=Math.min(readiness.factor,event.factor,hardFatigue(now)||external.hard ? .5 : 1);
 return strideSeriesBudget(p,pool,now,{home:strideAtHome(),recent,counts,factor,protectRecent:external.hard||hardFatigue(now),budget,maxExercises:max});
}
function strideBonusActions(a){
 if(!strideBonusEligible(a))return '';
 const any=['program',...Object.keys(strideBonusGroups)].some(g=>strideBonusPlan(a,g).length);
 if(!any)return '';
 return '<div class="stride-end-actions"><p>Tu veux prolonger cette séance ?</p>'+
  '<section data-bonus-mode="program">'+strideBonusControls(a.once?'Ajouter dans le thème':'Ajouter des exos du programme',false)+'</section>'+
  '<section data-bonus-mode="outside">'+strideBonusControls('Ajouter des exos hors programme',true)+'</section>'+
  '<button class="primary stride-bonus-start" type="button" hidden onclick="strideAppendBonus()">Continuer la séance</button></div>';
}
function strideBonusControls(title,outside){
 const options=Object.entries(strideBonusGroups).map(([v,n])=>'<option value="'+v+'">'+n+'</option>').join('');
 return '<h3>'+title+'</h3>'+(outside?'<label>Groupe musculaire<select onchange="strideUpdateBonus()"> '+options+'</select></label>':'')+
  '<div class="stride-bonus-counter" role="group" aria-label="Nombre d’exercices"><button type="button" aria-label="Retirer un exercice" onclick="strideUpdateBonus(this.closest(\'section\'),-1)">−</button><output aria-live="polite">0</output><button type="button" aria-label="Ajouter un exercice" onclick="strideUpdateBonus(this.closest(\'section\'),1)">+</button></div>'+
  '<small class="stride-bonus-preview" aria-live="polite"></small>';
}
function strideBonusSelected(){
 return [...app.querySelectorAll('[data-bonus-mode]')].reduce((n,s)=>n+(Number(s.querySelector('output').value)||0),0);
}
function strideUpdateBonus(changed=null,delta=0){
 const box=app.querySelector('.stride-end-actions'),selected=[];
 if(!box)return selected;
 const panels=[...box.querySelectorAll('[data-bonus-mode]')];
 for(const section of panels){
  const group=section.querySelector('select')?.value||'program';
  const rows=strideBonusPlan(d.active,group,selected);
  const output=section.querySelector('output');
  const reserve=panels.filter(s=>s!==section&&s.dataset.bonusMode!=='program').reduce((n,s)=>n+(Number(s.querySelector('output').value)||0),0);
  const cap=section.dataset.bonusMode==='program'?Math.min(rows.length,3-reserve):rows.length;
  const count=Math.max(0,Math.min(cap,(Number(output.value)||0)+(section===changed?delta:0)));
  output.value=count;
  const buttons=section.querySelectorAll('.stride-bonus-counter button');
  buttons[0].disabled=count===0;buttons[1].disabled=count>=cap;
  const batch=rows.slice(0,count);
  section.querySelector('.stride-bonus-preview').textContent=count?batch.map(x=>strideExerciseTitle(x.k)).join(' · ')+' · ≈ '+batch.reduce((sum,x)=>sum+x.minutes,0)+' min en plus':rows.length?'':'Pas d’exercice compatible à ajouter pour ce choix.';
  selected.push(...batch);
 }
 box.querySelector('.stride-bonus-start').hidden=!selected.length;
 return selected;
}
function strideAppendBonus(){
 const a=d.active,previous=strideBonusSelected(),chosen=strideUpdateBonus();
 if(!a||!previous||chosen.length!==previous)return;
 if(!Number.isInteger(a.strideBonusBase)){
  a.strideBonusBase=a.plan.length;
  a.strideBonusBaseComplete=!a.shortened&&!(a.skips||[]).length&&
   (!a.prescription||['recovery','endurance','mobility','guided'].includes(a.sessionKind)||a.logs.some(z=>z.reps>0&&!isTimed(z.k)));
 }
 a.prescription??={};a.originalPrescription??={};
 a.rest=0;a.s=0;delete a.cardioTimer;
 const minutes=chosen.reduce((sum,x)=>sum+x.minutes,0);
 a.plannedMinutes=(Number(a.plannedMinutes)||0)+minutes;
 a.mins=Math.max(Number(a.mins)||0,a.plannedMinutes);
 for(const {k,sets,reps,minutes,rest} of chosen){
  const dose={sets,reps,minutes,rest,intensity:'Exercice en plus : garde une marge confortable, sans forcer.'};
  a.plan.push(k);a.prescription[k]=dose;a.originalPrescription[k]={...dose};
 }
 save();render();
}
