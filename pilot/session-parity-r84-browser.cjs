'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(process.argv[2]),types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
(async()=>{
 const server=http.createServer((q,s)=>{let p=path.join(root,new URL(q.url,'http://127.0.0.1').pathname);if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||!fs.statSync(p).isFile())return s.writeHead(404).end();s.setHeader('Content-Type',types[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(s)});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({args:['--no-sandbox']});
 try{
 for(const [w,h] of [[320,568],[390,844],[844,390],[640,360]]){
  const ctx=await browser.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,locale:'fr-FR',serviceWorkers:'block'});
  await ctx.route('**/*',r=>r.request().url().startsWith(base)&&!r.request().url().includes('connected-entry.bundle.mjs')?r.continue():r.abort());
  const pg=await ctx.newPage();const errors=[];pg.on('pageerror',e=>{errors.push(e.message);console.error('page error',e.message)});pg.on('dialog',d=>d.accept());
  await pg.goto(base,{waitUntil:'domcontentloaded'});
  const seed=await pg.evaluate(()=>{
   window.OneStrideAssociationRequired=false;window.OneStridePilotEnabled=false;
   const gym='Salle fictive',start=Date.now()-600000,plan=['hip','leg','ham'],dose={sets:4,reps:'8–12',rest:75,minutes:10},prescription=Object.fromEntries(plan.map(k=>[k,{...dose}]));
   d={name:'Profil fictif',history:[],health:[],photos:[],settings:{},lastDuration:55,goal:95,theme:'green',powerCharacter:'male',focus:'glutes',level:'regular',birthDate:'1990-01-01',gym,strideGymConfirmed:true,strideGoalsConfirmed:true,coachScreen:'none',program:{id:'fixture',focus:'glutes',secondary:[],frequency:3,weeks:5,completed:0,total:15,started:start-86400000,sessions:[],changes:[],gym},active:{programId:'fixture',sessionNumber:1,plan,originalPlan:[...plan],prescription,originalPrescription:structuredClone(prescription),i:0,s:1,rest:Date.now()+85000,start,mins:55,plannedMinutes:55,gym,logs:[{k:'hip',setNumber:1,reps:10,kg:20,feel:'normal',status:'complete',date:start+300000,gym}],deferred:[],skips:[]}};
   profiles={current:'fixture',items:{fixture:{name:d.name,data:d}}};gyms={[gym]:{present:['hip','leg','ham','abduct','kick','cablekick','pec','row','lat','shoulder','glutebridge','dbpress','dbrow'],absent:[]}};gymQueue=[];
   localStorage.setItem(profileKey,JSON.stringify(profiles));localStorage.setItem(gymKey,JSON.stringify(gyms));show('train');
   return {program:JSON.stringify(d.program),rest:d.active.rest};
  });
  const rest=pg.locator('.stride-rest-session-layout');await rest.waitFor();
  const button=pg.getByRole('button',{name:'Reprendre maintenant',exact:true});await button.waitFor();
  assert.equal(await rest.locator('.stride-rest-upcoming-slot').count(),1);
  assert.equal(await rest.locator('.stride-rest-action-tiles>button').count(),2);
  const restBox=await rest.getByRole('button',{name:'Terminer',exact:true}).boundingBox();
  assert(restBox&&restBox.y+restBox.height<=h+2,JSON.stringify({w,h,restBox}));
  await pg.getByRole('button',{name:'Voir la séance',exact:true}).tap();const view=pg.locator('#strideActiveRestSession');await view.waitFor();
  assert.equal(await view.locator('.stride-rest-row').count(),3);await view.locator('[data-rest-close]').first().tap();await view.waitFor({state:'detached'});
  // Ordinary expiry never silently leaves the advice screen.
  await pg.evaluate(()=>{d.active.rest=Date.now()-100;save();render();});await pg.locator('.stride-rest-session-layout').waitFor();
  assert.equal(await pg.locator('#clock').textContent(),'00:00');
  // Populate a completed fixture with four actual sets per movement.
  const finalInfo=await pg.evaluate(()=>{
   const a=d.active;a.i=a.plan.length;a.s=0;a.rest=0;a.logs=a.plan.flatMap(k=>Array.from({length:4},(_,i)=>({k,setNumber:i+1,reps:10,kg:20,feel:'normal',status:'complete',date:a.start+300000+i,gym:a.gym})));
   save();show('train');const outcome={};const rows=strideBonusPlan(a,'glutes',[],null,outcome);
   return {sets:strideBonusSessionSets(a,'abduct',d.program),rows:rows.map(r=>[r.k,r.sets]),outcome};
  });
  assert.equal(finalInfo.sets,4);assert(finalInfo.rows.length>0,JSON.stringify(finalInfo));assert(finalInfo.rows.every(r=>r[1]===4));
  const final=pg.locator('.stride-final-layout');await final.waitFor();
  assert.equal(await final.locator('.stride-final-tile').count(),3);
  assert(await final.locator('.stride-final-tile-series').isEnabled());
  // Native outside-program catalogue: select, persist, append, preserve program and journal.
  await final.getByRole('button',{name:'Ajouter des exos hors programme'}).tap();const bonus=pg.locator('#strideEndBonusDialog');await bonus.waitFor();
  await bonus.locator('[data-end-bonus-group="glutes"]').tap();await bonus.locator('[data-end-bonus-choice]').first().waitFor();
  assert.equal(await bonus.locator('.stride-muscle-label').count(),finalInfo.rows.length);
  const badge=await bonus.locator('.stride-muscle-label').first().evaluate(el=>({border:parseFloat(getComputedStyle(el).borderTopWidth),radius:parseFloat(getComputedStyle(el).borderTopLeftRadius)}));
  assert(badge.border>=1&&badge.radius>=15,JSON.stringify(badge));
  await bonus.locator('[data-end-bonus-choice]').first().check();await bonus.locator('[data-end-bonus-keep]').tap();await bonus.waitFor({state:'detached'});
  await final.getByRole('button',{name:'Continuer la séance'}).tap();
  const appended=await pg.evaluate(()=>({n:d.active.plan.length,sets:d.active.prescription[d.active.plan.at(-1)].sets,history:d.history.length,program:JSON.stringify(d.program)}));
  assert.deepEqual(appended,{n:4,sets:4,history:0,program:seed.program});
  // Advice has the habitual session first and the optional shorter/recovery choices.
  await pg.evaluate(()=>{const normal={valid:true,plan:['hip'],details:{hip:{sets:4,minutes:20}},duration:20,strideRecoveryReasons:['Fatigue signalée']};const short={valid:true,plan:['hip'],details:{hip:{sets:2,minutes:10}},duration:10};const recovery={valid:true,supplemental:true,kind:'recovery',plan:['hip'],details:{hip:{sets:1,minutes:5}},duration:5};showLaunchAdvice({...short,alternative:recovery,strideNormalChoice:normal,trainingChoice:normal});});
  const advice=pg.locator('#launchadvice');await advice.waitFor();
  assert.equal(await advice.locator('button').first().getAttribute('data-stride-ordinary-launch'),'');
  assert.match(await advice.locator('button').first().textContent(),/Maintenir ma séance/);
  assert.equal(await advice.locator('[data-stride-ordinary-short]').count(),1);
  assert.equal(await advice.locator('[data-stride-ordinary-recovery]').count(),1);
  await advice.getByRole('button',{name:'Retour à l’accueil'}).tap();await advice.waitFor({state:'detached'});
  // Restart only the added exercise, preserving completed movements.
  await pg.evaluate(async()=>{const a=d.active,k=a.plan[a.i];a.s=1;a.logs.push({k,setNumber:1,reps:10,kg:20,feel:'normal',status:'complete',date:Date.now(),gym:a.gym});save();await strideRestartSessionNow(true);});
  assert.deepEqual(await pg.evaluate(()=>({i:d.active.i,s:d.active.s,logs:d.active.logs.length,history:d.history.length,program:JSON.stringify(d.program)})),{i:3,s:0,logs:12,history:0,program:seed.program});
  // Reset the current program session then cancel the untouched restart; no Journal entry.
  await pg.evaluate(()=>strideRestartSessionNow());
  let reset=await pg.evaluate(()=>({i:d.active?.i,logs:d.active?.logs.length,plan:d.active?.plan,history:d.history.length,program:JSON.stringify(d.program)}));
  assert.deepEqual(reset,{i:0,logs:0,plan:['hip','leg','ham'],history:0,program:seed.program});
  await pg.evaluate(()=>strideCancelUnstartedSession());
  assert.deepEqual(await pg.evaluate(()=>({active:d.active,history:d.history.length,program:JSON.stringify(d.program)})),{active:null,history:0,program:seed.program});
  // Test maximum picker geometry independently from the finite older Official catalogue.
  await pg.evaluate(()=>{
   const gym=d.gym,start=Date.now(),plan=['hip'],dose={sets:4,reps:'10',rest:60,minutes:8};d.active={programId:'fixture',sessionNumber:1,plan,originalPlan:plan.slice(),prescription:{hip:dose},originalPrescription:{hip:dose},i:1,s:0,rest:0,start,mins:55,gym,logs:Array.from({length:4},()=>({k:'hip',reps:10,kg:20,feel:'normal',status:'complete',date:start,gym})),deferred:[],skips:[]};save();show('train');
   const original=strideBonusPlan;strideBonusPlan=(a,group,preceding,wanted,outcome={})=>{outcome.fallback=true;return ['hip','abduct','kick','glutebridge','cablekick'].filter(k=>!wanted||wanted===k).map(k=>({k,sets:4,rest:60,reps:'10',minutes:8,advisory:true}));};
   try{strideOpenBonusPicker(document.querySelector('.stride-final-tile-program'),'program');}finally{strideBonusPlan=original;}
  });
  await bonus.locator('[data-end-bonus-choice]').first().waitFor();assert.equal(await bonus.locator('[data-end-bonus-choice]').count(),5);
  const geometry=await bonus.evaluate(el=>{const b=el.querySelector('[data-end-bonus-keep]').getBoundingClientRect();return {scroll:el.scrollHeight-el.clientHeight,bottom:b.bottom,allVisible:[...el.querySelectorAll('.stride-exercise-picker-row')].every(x=>x.getBoundingClientRect().bottom<=b.top)}});
  assert(geometry.scroll<=2&&geometry.bottom<=h+2&&geometry.allVisible,JSON.stringify({w,h,geometry}));
  assert.deepEqual(errors,[]);
  console.log('PASS',JSON.stringify({w,h,geometry,rest:restBox,actualSets:appended.sets,reset:true,cancel:true}));
  await ctx.close();
 }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
