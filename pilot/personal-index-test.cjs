'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.resolve(process.argv[2]||path.resolve(__dirname,'..'),'index.html'),'utf8');
const read=n=>{const code=html.match(new RegExp('function '+n+'\\([^\\n]*?\\)\\{[\\s\\S]*?\\n\\}'))?.[0];assert(code,n);return code};
const status=html.match(/function sessionStatus\(x\)\{[^}]+\}/)?.[0];assert(status);
const calc=vm.runInNewContext(status+'\n'+read('stridePersonalIndex')+';stridePersonalIndex',{});
const normal={logs:[{k:'row',reps:8}],feedback:{difficulty:'normal'}};
const once={supplemental:true,once:{focus:'balanced'},logs:[{k:'strideSquat',reps:8}],feedback:{difficulty:'easy'}};
const shared={supplemental:true,isSharedWorkout:true,logs:[{k:'bike',durationSeconds:240}],feedback:{difficulty:'normal'}};
const input=[normal,once,shared];
const raw=JSON.stringify(input);let p=calc(input,3.2);
assert.equal(p.count,3);assert.equal(p.score,3.39);assert.equal(JSON.stringify(input),raw);
assert.equal(calc([shared],3).count,1);assert.equal(calc([shared,once],3).score,null);
assert.equal(calc([normal,normal,normal],3.2).score,3.2);
for(const invalid of [{logs:null},{logs:[]},{...normal,partial:true},{...normal,skips:['row']},{logs:[{...normal.logs[0],feel:'pain'}]},{logs:[{k:'strideWarm',durationSeconds:180}]},{logs:[{k:'row',reps:0}]}]){
 assert.equal(calc([once,shared,invalid],3).score,null);
}
assert.equal(calc([normal,once,{...shared,feedback:{difficulty:'easy',fatigue:'high'}}],3).score,3.12);
assert.equal(calc([normal,once,{...shared,feedback:{difficulty:'not-recorded'}}],3).score,3.12);
assert.equal(calc([normal,once,shared],10).score,10);
assert.match(html,/const idx=stridePersonalIndex\(h\)/);
assert.match(html,/p&&a\.programId===p\.id&&complete&&!a\.supplemental/);
console.log('Coach indice personnel : séances programme, ponctuelles, partagées, seuil et historique en lecture seule.');
