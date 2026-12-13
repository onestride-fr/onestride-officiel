(function(){
'use strict';
const id='onestride-journal-swipe-style';
const icons={
 trash:'<path d="M3 6h18M8 6V4h8v2M5 6l1 14h12l1-14M10 10v6m4-6v6"/>',
 accept:'<path d="m5 12 4 4L19 6"/>'
};
let opened=null;
function setup(){
 if(document.getElementById(id))return;
 const style=document.createElement('style');style.id=id;
 style.textContent=`
 .stride-swipe-session{position:relative;overflow:hidden;touch-action:pan-y;--stride-actions:0px}
 .stride-swipe-session>.sessiontile{position:relative;z-index:1;width:100%;margin-inline:0;touch-action:pan-y;transition:transform .19s ease;transform:translateX(var(--stride-x,0px))}
 .stride-swipe-session[data-drag="true"]>.sessiontile{transition:none}
 .stride-swipe-session .stride-swipe-actions{position:absolute;inset:0 0 0 auto;z-index:0;display:flex;align-items:center;gap:8px;padding:0 6px;visibility:hidden}
 .stride-swipe-session[data-open="true"] .stride-swipe-actions,.stride-swipe-session[data-drag="true"] .stride-swipe-actions{visibility:visible}
 .stride-swipe-actions button{width:44px!important;height:44px!important;min-width:44px!important;min-height:44px!important;padding:0!important;margin:0!important;border:0!important;border-radius:50%!important;color:#fff!important;display:grid;place-items:center}
 .stride-swipe-actions .stride-swipe-trash{background:#d8414a!important}
 .stride-swipe-actions .stride-swipe-accept{background:#217454!important}
 .stride-swipe-actions svg{width:23px;height:23px}
 .stride-swipe-actions button:focus-visible{outline:2px solid #fff;outline-offset:-4px}
 @media(prefers-reduced-motion:reduce){.stride-swipe-session>.sessiontile{transition:none}}`;
 document.head.append(style);
}
function close(){if(opened){opened.set(false);opened=null}}
function bind(tile,actions){
 if(!tile||tile.closest('.stride-swipe-session')||!actions.length)return;
 setup();
 const row=document.createElement('div');row.className='stride-swipe-session';
 const controls=document.createElement('div');controls.className='stride-swipe-actions';
 const extent=12+44*actions.length+8*(actions.length-1);
 const buttons=actions.map(a=>{
  const b=document.createElement('button');b.type='button';b.className='stride-swipe-'+a.icon;
  b.setAttribute('aria-label',a.label);b.title=a.label;
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[a.icon]+'</svg>';
  b.addEventListener('click',()=>{if(opened===item){close();a.act()}});
  controls.append(b);return b;
 });
 const position=x=>row.style.setProperty('--stride-x',-x+'px');
 const set=visible=>{row.dataset.open=String(visible);position(visible?extent:0);for(const b of buttons){b.tabIndex=visible?0:-1;b.setAttribute('aria-hidden',String(!visible))}};
 const item={set};set(false);
 tile.replaceWith(row);row.append(tile,controls);
 let start=null,skipClick=0;
 tile.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button!==0)return;
  start={id:e.pointerId,x:e.clientX,y:e.clientY,base:opened===item?extent:0,horizontal:false};
 });
 tile.addEventListener('pointermove',e=>{
  if(!start||start.id!==e.pointerId)return;
  const x=e.clientX-start.x,y=e.clientY-start.y;
  if(!start.horizontal&&(Math.abs(x)<8||Math.abs(x)<Math.abs(y)*1.3))return;
  if(!start.horizontal){start.horizontal=true;if(opened&&opened!==item)close();tile.setPointerCapture?.(e.pointerId);}
  row.dataset.drag='true';position(Math.min(extent,Math.max(0,start.base-x)));
 });
 tile.addEventListener('pointercancel',()=>{start=null;delete row.dataset.drag;set(opened===item)});
 tile.addEventListener('pointerup',e=>{
  if(!start||start.id!==e.pointerId)return;
  const x=e.clientX-start.x,y=e.clientY-start.y,drag=start.horizontal;start=null;delete row.dataset.drag;
  if(Math.abs(x)<35||Math.abs(x)<Math.abs(y)*1.3){set(opened===item);if(drag)skipClick=performance.now()+500;return;}
  skipClick=performance.now()+500;
  if(x<0){close();opened=item;set(true)}
  else if(opened===item)close();
 });
 tile.addEventListener('click',e=>{
  if(e.detail&&performance.now()<skipClick){e.preventDefault();e.stopImmediatePropagation();return}
  close();
 },true);
 tile.addEventListener('keydown',e=>{
  if(e.key==='ArrowLeft'){e.preventDefault();close();opened=item;set(true);buttons[0].focus()}
  if(e.key==='ArrowRight'&&opened===item){e.preventDefault();close()}
 });
}
window.strideBindJournalRow=bind;
window.strideMountJournalSwipe=function(root,remove,answer,removeRefusal){
 if(answer&&removeRefusal)for(const tile of root.querySelectorAll('button[data-stride-refusal]')){
  const id=tile.dataset.strideRefusal;
  bind(tile,[{icon:'accept',label:'Accepter',act:()=>answer(id,true)},{icon:'trash',label:'Supprimer cette invitation refusée',act:()=>removeRefusal(id)}]);
 }
 for(const tile of root.querySelectorAll('button[data-stride-once-remove]')){
  const args=tile.dataset.strideOnceRemove.split(',').map(Number);
  if(args.length===3&&args.every(Number.isFinite))bind(tile,[{icon:'trash',label:'Supprimer cette séance ponctuelle',act:()=>remove(...args)}]);
 }
};
})();
