/* OneStride: upcoming session preview and safe personal ordering. */
function strideRouteFixed(k){
 return ['strideWarm','strideCool'].includes(k)||(isTimed(k)&&!strideTimedSeries(k));
}
function strideRouteRegion(k){
 const area=strideOncePlain(E[k]?.[1]||'');
 if(/pec|\bdos\b|dorsaux|biceps|triceps|epaule|bras/.test(area))return 0;
 if(/cuisse|fessier|mollet|hanche|jambe|adduct|abduct/.test(area))return 1;
 return 2;
}
function strideRouteKey(kind,id,index,target){
 return JSON.stringify([kind,id,index,Number(target),gymName()]);
}
function strideRouteFull(spec){return /^full/i.test(spec?.kind||'')}
function strideRouteOnceKey(q,target){return strideRouteKey('once',q.id,0,target)}
function strideRouteProgramKey(p,target){return strideRouteKey('program',p.id,p.completed,target)}
function strideRouteTarget(){
 const menu=document.getElementById('duration');
 if(menu)return Number(menu.value)||strideDefaultDuration();
 const template=document.createElement('template');template.innerHTML=routeDuration();
 return Number(template.content.querySelector('select')?.value)||strideDefaultDuration();
}
function strideRouteOrdered(spec,key,group){
 if(!spec?.valid||!spec.plan?.length||Object.keys(spec.videoMeta||{}).length)return spec;
 let plan=[...spec.plan];
 const indices=plan.flatMap((k,i)=>strideRouteFixed(k)?[]:[i]);
 if(group){
  const sorted=indices.map(i=>plan[i]).sort((a,b)=>strideRouteRegion(a)-strideRouteRegion(b));
  indices.forEach((i,j)=>{plan[i]=sorted[j]});
 }
 const order=d.strideSessionOrders?.[key];
 if(Array.isArray(order)&&order.length===indices.length&&new Set(order).size===indices.length&&indices.every(i=>order.includes(plan[i])))
  indices.forEach((i,j)=>{plan[i]=order[j]});
 return {...spec,plan};
}
function strideRouteDose(k,spec){
 const dose=spec.details?.[k];
 const seconds=spec.videoMeta?.[k]?.seconds||Math.round((dose?.minutes||0)*60);
 return isTimed(k)?(seconds?journalDuration(seconds):''):dose?.sets?dose.sets+' série'+(dose.sets>1?'s':'')+
  (strideTimedSeries(k)?' × '+strideHoldSeconds(dose)+' s':dose.reps?' × '+(String(dose.reps).endsWith(' par côté')?String(dose.reps).replace(' par côté',' rép. par côté'):dose.reps+' rép.'):''):'';
}
function strideRouteRows(spec,editable){
 if(!spec?.valid)return '';
 const canEdit=editable&&!Object.keys(spec.videoMeta||{}).length;
 const movable=spec.plan.filter(k=>!strideRouteFixed(k));
 return spec.plan.map(k=>{
  const i=movable.indexOf(k), title=esc(strideExerciseTitle(k));
  return '<div class="stride-route-preview-row">'+stridePreviewExercise(k,strideRouteDose(k,spec))+
   (canEdit&&i>=0&&movable.length>1?'<div class="stride-route-reorder">'+
    '<button type="button" aria-label="Monter '+title+'" data-route-move="-1" data-route-index="'+i+'"'+(i===0?' disabled':'')+'>↑</button>'+
    '<button type="button" aria-label="Descendre '+title+'" data-route-move="1" data-route-index="'+i+'"'+(i===movable.length-1?' disabled':'')+'>↓</button></div>':'')+'</div>';
 }).join('');
}
function strideRouteBindEditor(dlg,initial,key){
 if(!initial?.valid||Object.keys(initial.videoMeta||{}).length)return;
 const list=dlg.querySelector('[data-stride-route-list]');if(!list)return;
 const profile=profiles.current;
 let spec=initial;
 list.addEventListener('click',e=>{
  const b=e.target.closest('button[data-route-move]');
  if(!b||b.disabled||d.active||profiles.current!==profile)return;
  const from=Number(b.dataset.routeIndex),delta=Number(b.dataset.routeMove),to=from+delta;
  const indices=spec.plan.flatMap((k,i)=>strideRouteFixed(k)?[]:[i]);
  if(![-1,1].includes(delta)||!Number.isInteger(from)||from<0||to<0||from>=indices.length||to>=indices.length)return;
  const plan=[...spec.plan];[plan[indices[from]],plan[indices[to]]]=[plan[indices[to]],plan[indices[from]]];
  const saved={...d.strideSessionOrders};delete saved[key];
  d.strideSessionOrders=Object.fromEntries([...Object.entries(saved).slice(-23),[key,indices.map(i=>plan[i])]]);
  save();spec={...spec,plan};
  list.innerHTML=strideRouteRows(spec,true);
  (list.querySelector('[data-route-index="'+to+'"][data-route-move="'+delta+'"]:not(:disabled)')||
   list.querySelector('[data-route-index="'+to+'"]:not(:disabled)'))?.focus({preventScroll:true});
  dlg.querySelector('[data-stride-route-status]').textContent='Ordre enregistré.';
 });
}
function strideRouteList(entries,editable){
 return (editable?'<p>Utilise ↑ et ↓ pour déplacer les exercices. L’échauffement et le cardio restent à leur place.</p><p data-stride-route-status role="status"></p>':'')+
 '<div data-stride-route-list>'+entries+'</div>';
}
