function strideBusyTimerRunning(a){
 const t=a.cardioTimer;
 return Boolean(a.rest>0||t&&t.index===a.i&&t.k===a.plan[a.i]);
}
function strideBusyGuard(a,k,index){
 if(d.active!==a||a.partial||a.i!==index||a.plan[a.i]!==k||!strideQuickHasEquipment(k)||strideBusyTimerRunning(a))return false;
 if(!coachScreenAllows(d.coachScreen)||readinessState().level==='stop'||!safeAvailable(k)){render();return false}
 return true;
}
function strideBusyGroupDestination(a,k){
 if(strideRouteFixed(k)||a.occupiedGroupStage?.[k])return -1;
 const block=strideRouteBlock(strideRouteMuscle(k));
 let next=a.i+1;
 while(next<a.plan.length&&!strideRouteFixed(a.plan[next])&&strideRouteBlock(strideRouteMuscle(a.plan[next]))===block)next++;
 if(next===a.i+1||!safeAvailable(a.plan[a.i+1]))return -1;
 return next-1;
}
function strideBusyEndDestination(a){
 let end=a.plan.length-1;
 while(end>a.i&&a.plan[end]==='strideCool')end--;
 return end>a.i&&safeAvailable(a.plan[a.i+1])?end:-1;
}
function strideBusyReplaceCandidate(a,k){
 const unavailable=[...a.plan,k,...(a.temporaryUnavailable||[]),...strideBusyAlternatives(a,k),
  ...Object.keys(a.occupiedGroupStage||{}).flatMap(x=>[x,...strideBusyAlternatives(a,x)])];
 return equivalents(k,unavailable).find(x=>strideRouteMuscle(x)===strideRouteMuscle(k)&&strideUsesEffortClock(x)===strideUsesEffortClock(k))||null;
}
function strideQuickOccupied(){
 const a=d.active,k=a?.plan?.[a.i];if(!a||a.partial||!strideQuickHasEquipment(k))return;
 if(strideBusyTimerRunning(a)){strideQuickModal('Chrono en cours','Enregistre d’abord le temps réalisé pour ne pas perdre ton exercice.',[]);return}
 const index=a.i;
 if(!strideBusyGuard(a,k,index))return;
 if(strideBusyGroupDestination(a,k)>=0){
  strideQuickModal('Machine occupée',strideExerciseTitle(k),[
   ['Reporter en fin de groupe','Fais les autres exercices du groupe avant de revenir à celui-ci.',()=>strideConfirmOccupied(a,k,index,'block')]
  ],true);return;
 }
 strideOfferStillOccupied(a,k);
}
function strideOfferStillOccupied(a,k){
 const index=a.i;if(!strideBusyGuard(a,k,index))return;
 const alternative=strideBusyReplaceCandidate(a,k);
 const canMoveToEnd=a.occupiedGroupStage?.[k]!=='end'&&strideBusyEndDestination(a)>=0;
 const choices=[];
 if(alternative)choices.push(['Remplacer par '+strideExerciseTitle(alternative),'Un mouvement du même groupe, avec seulement les séries restantes.',()=>strideBusyReplaceHere(a,k,index,alternative)]);
 if(canMoveToEnd)choices.push(['Garder pour la fin de la séance','Passe au groupe suivant et reviens une dernière fois.',()=>strideConfirmOccupied(a,k,index,'end')]);
 if(!canMoveToEnd)choices.push(['Passer / abandonner','Ne pas réaliser les séries restantes.',()=>{if(strideBusyGuard(a,k,index))strideBusyAbandon(a,k)}]);
 choices.push(['Attendre / réessayer','Garde cet exercice ici.',()=>{}]);
 strideQuickModal(a.occupiedGroupStage?.[k]?'Machine encore occupée ?':'Machine occupée',alternative?strideExerciseTitle(k):'Aucun remplacement compatible du même groupe pour le moment.',choices,true);
}
function strideConfirmOccupied(a,k,index,stage='block'){
 if(!strideBusyGuard(a,k,index))return;
 const j=stage==='block'?strideBusyGroupDestination(a,k):a.occupiedGroupStage?.[k]!=='end'?strideBusyEndDestination(a):-1;
 if(j<0){strideOfferStillOccupied(a,k);return}
 a.occupiedGroupStage??={};a.occupiedGroupStage[k]=stage;
 a.pendingSets??={};a.pendingSets[k]=a.s;
 a.deferred??=[];if(!a.deferred.includes(k))a.deferred.push(k);
 a.skipEvents??=[];a.skipEvents.push({k,reason:'occupied',note:stage==='block'?'Reporté en fin de groupe':'Reporté en fin de séance',completed:a.s,date:Date.now()});
 a.plan.splice(a.i,1);a.plan.splice(j,0,k);
 delete a.busyUndo;
 resumeDeferred(a);save();render();
}
function strideBusyReplaceHere(a,k,index,replacement){
 if(!strideBusyGuard(a,k,index))return;
 if(strideBusyReplaceCandidate(a,k)!==replacement){strideOfferStillOccupied(a,k);return}
 const dose=exerciseDose(k),completed=a.s;
 a.temporaryUnavailable=[...new Set([...(a.temporaryUnavailable||[]),k])];
 a.busyAlternativeExclusions=[...new Set([...(a.busyAlternativeExclusions||[]),k,...strideBusyAlternatives(a,k)])];
 a.skipEvents??=[];a.skipEvents.push({k,reason:'still_occupied',note:'Machine toujours occupée',replacement,completed,date:Date.now()});
 a.prescription??={};a.prescription[replacement]={...dose,sets:Math.max(1,dose.sets-completed)};
 delete a.prescription[replacement].onceKg;
 if(a.pendingSets)delete a.pendingSets[k];
 a.plan[index]=replacement;a.s=0;delete a.busyUndo;
 save();render();
}
