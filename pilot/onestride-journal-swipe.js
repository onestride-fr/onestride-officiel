(function(){
'use strict';
const id='onestride-journal-swipe-style';
const icon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M5 6l1 14h12l1-14M10 10v6m4-6v6"/></svg>';
window.strideMountJournalSwipe=function(root,remove){
 if(!document.getElementById(id)){
  const style=document.createElement('style');style.id=id;
  style.textContent='.stride-swipe-session{--stride-journal-trash:58px;position:relative;overflow:hidden;touch-action:pan-y}.stride-swipe-session>.sessiontile{width:100%;touch-action:pan-y;transition:transform .16s ease}.stride-swipe-session[data-open="true"]>.sessiontile{transform:translateX(calc(-1 * var(--stride-journal-trash)))}.stride-swipe-session>.stride-swipe-trash{position:absolute!important;inset:0 0 0 auto;width:var(--stride-journal-trash);min-width:0!important;padding:0!important;margin:0!important;border:0!important;border-radius:12px!important;background:#962e3b!important;color:#fff!important;visibility:hidden;display:grid;place-items:center}.stride-swipe-session[data-open="true"]>.stride-swipe-trash{visibility:visible}.stride-swipe-trash svg{width:24px;height:24px}.stride-swipe-trash:focus-visible{outline:2px solid #fff;outline-offset:-4px}@media(prefers-reduced-motion:reduce){.stride-swipe-session>.sessiontile{transition:none}}';
  document.head.append(style);
 }
 let opened=null;
 const close=()=>{if(opened){opened.set(false);opened=null}};
 for(const tile of root.querySelectorAll('button[data-stride-once-remove]')){
  const args=tile.dataset.strideOnceRemove.split(',').map(Number);
  if(args.length!==3||!args.every(Number.isFinite))continue;
  const row=document.createElement('div');row.className='stride-swipe-session';
  const trash=document.createElement('button');trash.type='button';trash.className='stride-swipe-trash';
  trash.setAttribute('aria-label','Supprimer cette séance ponctuelle');trash.innerHTML=icon;
  const set=visible=>{row.dataset.open=String(visible);trash.tabIndex=visible?0:-1;trash.setAttribute('aria-hidden',String(!visible))};
  const item={set};set(false);
  tile.replaceWith(row);row.append(tile,trash);
  let start=null,skipClick=0;
  tile.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.pointerType==='pen')start={id:e.pointerId,x:e.clientX,y:e.clientY}});
  tile.addEventListener('pointercancel',()=>{start=null});
  tile.addEventListener('pointerup',e=>{
   if(!start||start.id!==e.pointerId)return;
   const dx=e.clientX-start.x,dy=e.clientY-start.y;start=null;
   if(Math.abs(dx)<38||Math.abs(dx)<Math.abs(dy)*1.3)return;
   skipClick=performance.now()+500;
   if(dx<0){close();opened=item;set(true)}
   else if(opened===item)close();
  });
  tile.addEventListener('click',e=>{
   if(e.detail&&performance.now()<skipClick){e.preventDefault();e.stopImmediatePropagation();return}
   close();
  },true);
  trash.addEventListener('click',()=>{if(opened===item)remove(...args)});
 }
};
})();
