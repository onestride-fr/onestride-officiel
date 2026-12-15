'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),
 crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=process.argv[2];if(!root)throw Error('Provide staged r80 site');
const lock=JSON.parse(fs.readFileSync(path.join(__dirname,'approved-exercise-art-r80.json')));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const git=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const read=f=>fs.readFileSync(path.join(root,f));
assert.equal(read('VERSION').toString(),'1.2.20\n');assert.equal(read('BUILD_REVISION').toString(),'r80\n');
const html=read('index.html').toString(),sw=read('sw.js').toString(),stock=read('stride-coach-stock.0944b0f6058e.js');
assert.equal(sha(stock),'0944b0f6058ea6b8aaa140c4139aa4b78af5e7ea7070b231cacd1d9cf9db9dad');
assert.equal(sha(read('manifest.webmanifest')),'7da1ed219ba174357d7c767c760af20cd6d5b93f75173d3af34426569cc41229');
const src=[...html.matchAll(/<script src="\.\/(stride-official-art-r80|stride-session-ui|stride-offline-media)\.([a-f0-9]{12})\.js"><\/script>/g)];
assert.deepEqual(src.map(m=>m[1]),['stride-official-art-r80','stride-session-ui','stride-offline-media']);
for(const m of src){
 const name=m[1]+'.'+m[2]+'.js',bytes=read(name);
 assert.equal(sha(bytes).slice(0,12),m[2],name);
 assert(sw.includes("'./"+name+"'"),name);
 assert(!bytes.includes('../animation-lab'),name);
}
assert(sw.includes("const C='stride-officiel-shell-v1.2.20-r80-art'"));
assert(sw.includes("const MEDIA='stride-officiel-illustrations-v7-1'"));
assert(sw.includes("new URL('./exercise-art/approved-r80/'"));
const revert=html.replace('name="application-version" content="1.2.20"','name="application-version" content="1.2.15"')
 .replace(src[0][0]+src[1][0],'<script src="./stride-session-ui.27d56043698e.js"></script>')
 .replace(src[2][0],'<script src="./stride-offline-media.js"></script>');
assert.equal(sha(Buffer.from(revert)),'a61f2411fa85f4f0e1578763ef51538dfa920119b19cb078b0b158f368a84008','Only branding and three art references allowed in exact Official r75 HTML');
const ctx={window:{}};vm.runInNewContext(read(src[0][1]+'.'+src[0][2]+'.js').toString(),ctx,{timeout:1000});
const people=JSON.parse(JSON.stringify(ctx.window.STRIDE_OFFICIAL_APPROVED_ART));
assert.deepEqual(people,lock.avatars);
assert.deepEqual(Object.keys(people).sort(),['amethyst-f','amethyst-h','emerald-f','emerald-h']);
const assets=path.join(root,'exercise-art','approved-r80');
assert.deepEqual(fs.readdirSync(assets).filter(s=>s.endsWith('.webp')).sort(),Object.keys(lock.files).sort());
const manifest=JSON.parse(fs.readFileSync(path.join(assets,'manifest.json')));
let total=0;
for(const [f,h] of Object.entries(lock.files)){
 const b=fs.readFileSync(path.join(assets,f));assert.equal(manifest.files[f],sha(b));assert.equal(git(b),h,f);total+=b.length;
}
for(const [person,pack] of Object.entries(people)){
 for(const f of ['bike','ergellip','cardio-2'])assert.equal(pack.entries[f].length,1,person+f);
 for(const absent of ['smithsquat','smithbench','barpullover','reverse-lunge','split-squat','rdl','sideplank','farmcarry'])assert(!Object.hasOwn(pack.entries,absent));
 assert.equal(Object.keys(pack.entries).length,104);
}
for(const person of ['emerald-h','amethyst-f']){
const step=people[person].entries.stepup;
assert.deepEqual(step.map(x=>x[5]),['Départ au sol','Appui côté A','Debout sur la marche','Appui côté A','Départ au sol','Appui côté B','Debout sur la marche','Appui côté B']);
assert.equal(new Set(step.map(x=>x.slice(0,5).join(','))).size,4);
}
console.log('Official r80 image-only: exact source r75 HTML outside asset references, stock Coach and PWA immutable; '+Object.keys(lock.files).length+' WebP ('+total+' bytes) verified; 4 avatars and 104 compatible illustrations each.');
