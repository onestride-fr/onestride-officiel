/* OneStride: upcoming session preview and safe personal ordering. */
function strideRouteFixed(k){
 return ['strideWarm','strideCool'].includes(k)||String(k).startsWith('strideVid')||(isTimed(k)&&!strideTimedSeries(k));
}
function strideRouteMuscle(k){
 const area=strideOncePlain(E[k]?.[1]||'');
 if(/\bdos\b|dorsaux/.test(area))return 'dos';
 if(/epaule/.test(area))return 'epaules';
 if(/pec/.test(area))return 'pectoraux';
 return area||'autres';
}
function strideRouteBlock(muscle){return /biceps|triceps|bras/.test(muscle)?'bras':muscle}
function strideRouteRegion(k){
 const area=strideRouteMuscle(k);
 if(/pec|\bdos\b|dorsaux|biceps|triceps|epaule|bras/.test(area))return 0;
 if(/cuisse|fessier|mollet|hanche|jambe|adduct|abduct/.test(area))return 1;
 return 2;
}
function strideRouteKey(kind,id,index,target){
 return JSON.stringify([kind,id,index,Number(target),gymName()]);
}
function strideRouteFull(spec){return /^full/i.test(spec?.kind||'')}
function strideRouteSharedKey(id,target){return strideRouteKey('shared',id,0,target)}
function strideRouteOnceKey(q,target){return strideRouteKey('once',q.id,0,target)}
function strideRouteProgramKey(p,target){return strideRouteKey('program',p.id,p.completed,target)}
function strideRouteTarget(){
 const menu=document.getElementById('duration');
 if(menu)return Number(menu.value)||strideDefaultDuration();
 const template=document.createElement('template');template.innerHTML=routeDuration();
 return Number(template.content.querySelector('select')?.value)||strideDefaultDuration();
}
function strideRouteProgramAt(program,i,target){
 const p={...program,completed:i};
 const spec=strideAtHome()||strideJunior()?strideHomePreview(program,i,target):coachPrescription(target,p);
 return strideRouteOrdered(spec,strideRouteProgramKey(p,target),strideRouteFull(spec));
}
function strideRouteOrdered(spec,key,group){
 if(!spec?.valid||!spec.plan?.length)return spec;
 let plan=[...spec.plan];
 const indices=plan.flatMap((k,i)=>strideRouteFixed(k)?[]:[i]);
 if(group!=='preserve'&&!Object.keys(spec.videoMeta||{}).length){
  const blocks=new Map(), muscles=new Map();
  const sorted=indices.map((i,order)=>{
   const k=plan[i],muscle=strideRouteMuscle(k),block=strideRouteBlock(muscle);
   if(!blocks.has(block))blocks.set(block,order);
   if(!muscles.has(muscle))muscles.set(muscle,order);
   return {k,region:group===true?strideRouteRegion(k):0,block:blocks.get(block),muscle:muscles.get(muscle),order};
  }).sort((a,b)=>a.region-b.region||a.block-b.block||a.muscle-b.muscle||a.order-b.order);
  indices.forEach((i,j)=>{plan[i]=sorted[j].k});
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
 const canEdit=editable;
 const movable=spec.plan.filter(k=>!strideRouteFixed(k));
 return spec.plan.map(k=>{
  const i=movable.indexOf(k), title=esc(strideExerciseTitle(k));
  return '<div class="stride-route-preview-row"'+(canEdit&&i>=0?' data-route-row="'+i+'"':'')+'>'+stridePreviewExercise(k,strideRouteDose(k,spec))+
   (canEdit&&i>=0&&movable.length>1?'<button type="button" class="stride-route-handle" aria-label="Déplacer '+title+' : glisser ou utiliser les flèches du clavier" data-route-handle="'+i+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 6h14M5 12h14M5 18h14"/></svg></button>':'')+'</div>';
 }).join('');
}
function strideRouteBindEditor(dlg,initial,key){
 if(!initial?.valid||initial.plan.filter(k=>!strideRouteFixed(k)).length<2)return;
 const list=dlg.querySelector('[data-stride-route-list]');if(!list)return;
 const profile=profiles.current;
 let spec=initial,drag=null;
 function move(from,to,restoreFocus){
  if(d.active||profiles.current!==profile)return;
  const indices=spec.plan.flatMap((k,i)=>strideRouteFixed(k)?[]:[i]);
  if(!Number.isInteger(from)||!Number.isInteger(to)||from===to||from<0||to<0||from>=indices.length||to>=indices.length)return;
  const plan=[...spec.plan],reordered=indices.map(i=>plan[i]);
  reordered.splice(to,0,reordered.splice(from,1)[0]);
  indices.forEach((v,i)=>{plan[v]=reordered[i]});
  const saved={...d.strideSessionOrders};delete saved[key];
  d.strideSessionOrders=Object.fromEntries([...Object.entries(saved).slice(-23),[key,reordered]]);
  save();spec={...spec,plan};list.innerHTML=strideRouteRows(spec,true);
  if(restoreFocus)list.querySelector('[data-route-handle="'+to+'"]')?.focus({preventScroll:true});
  dlg.querySelector('[data-stride-route-status]').textContent='Ordre enregistré.';
 }
 function at(y){
  let nearest=null,distance=Infinity;
  for(const row of list.querySelectorAll('[data-route-row]')){
   const r=row.getBoundingClientRect();
   const center=(r.top+r.bottom)/2-(row===drag.row?drag.delta:0),diff=Math.abs(y-center);
   if(diff<distance){nearest=row;distance=diff;}
  }
  return nearest;
 }
 function paint(){
  if(!drag||!dlg.isConnected){drag=null;return}
  const bounds=dlg.getBoundingClientRect();
  const top=Math.max(bounds.top,0),bottom=Math.min(bounds.bottom,window.innerHeight);
  const speed=drag.clientY<top+45?-7:drag.clientY>bottom-45?7:0;
  if(speed)dlg.scrollTop+=speed;
  drag.delta=drag.clientY-drag.startY+dlg.scrollTop-drag.scrollTop;
  drag.row.style.transform='translateY('+drag.delta+'px)';
  const closest=at(drag.clientY);
  if(closest!==drag.target){
   drag.target?.classList.remove('stride-route-drop');
   if(closest!==drag.row)closest?.classList.add('stride-route-drop');
   drag.target=closest;
  }
  drag.frame=requestAnimationFrame(paint);
 }
 function end(commit){
  if(!drag)return;
  const {row,frame,target,from}=drag;drag=null;cancelAnimationFrame(frame);
  row.style.transform='';row.classList.remove('stride-route-dragging');list.querySelectorAll('.stride-route-drop').forEach(x=>x.classList.remove('stride-route-drop'));
  if(commit&&target)move(from,Number(target.dataset.routeRow),false);
 }
 list.addEventListener('pointerdown',e=>{
  const handle=e.target.closest('[data-route-handle]');
  if(!handle||e.button!==0||drag||d.active||profiles.current!==profile)return;
  const row=handle.closest('[data-route-row]');
  if(!row)return;
  e.preventDefault();handle.setPointerCapture(e.pointerId);
  drag={row,from:Number(handle.dataset.routeHandle),pointer:e.pointerId,startY:e.clientY,clientY:e.clientY,scrollTop:dlg.scrollTop,delta:0,target:row};
  row.classList.add('stride-route-dragging');paint();
 });
 list.addEventListener('pointermove',e=>{if(drag?.pointer===e.pointerId)drag.clientY=e.clientY});
 list.addEventListener('pointerup',e=>{if(drag?.pointer===e.pointerId){drag.clientY=e.clientY;drag.target=at(e.clientY);end(true)}});
 for(const type of ['pointercancel','lostpointercapture'])list.addEventListener(type,e=>{if(drag?.pointer===e.pointerId)end(false)});
 list.addEventListener('keydown',e=>{
  const b=e.target.closest('[data-route-handle]'),delta=e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0;
  if(!b||!delta)return;
  e.preventDefault();const i=Number(b.dataset.routeHandle);move(i,i+delta,true);
 });
 dlg.addEventListener('close',()=>end(false),{once:true});
}
function strideRouteList(entries,editable){
 return (editable?'<p>Saisis la poignée à droite et fais glisser l’exercice. L’échauffement et le cardio restent à leur place.</p><p data-stride-route-status role="status"></p>':'')+
 '<div data-stride-route-list>'+entries+'</div>';
}
