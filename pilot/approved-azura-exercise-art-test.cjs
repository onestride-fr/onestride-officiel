'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),
 crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=process.argv[2];if(!root)throw Error('Provide staged r81 site');
const lock=JSON.parse(fs.readFileSync(path.join(__dirname,'approved-exercise-art-r80.json')));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const read=f=>fs.readFileSync(path.join(root,f));
assert.equal(read('VERSION').toString(),'1.2.21\n');assert.equal(read('BUILD_REVISION').toString(),'r81\n');
const html=read('index.html').toString(),sw=read('sw.js').toString();
const src=[...html.matchAll(/<script src="\.\/(stride-official-art-r80|stride-official-art-r81|stride-session-ui|stride-offline-media)\.([a-f0-9]{12})\.js"><\/script>/g)];
assert.deepEqual(src.map(m=>m[1]),['stride-official-art-r80','stride-official-art-r81','stride-session-ui','stride-offline-media']);
const filename=m=>m[1]+'.'+m[2]+'.js';
for(const m of src){
 const name=filename(m),b=read(name);
 assert.equal(sha(b).slice(0,12),m[2],name);
 assert(sw.includes("'./"+name+"'"),name);
 assert(!b.includes('../animation-lab'),name);
}
assert(sw.includes("const C='stride-officiel-shell-v1.2.21-r81-art'"));
assert(sw.includes("const MEDIA='stride-officiel-illustrations-v7-1'"));
assert(sw.includes("new URL('./exercise-art/approved-r80/'")&&sw.includes("new URL('./exercise-art/approved-r81/'"));
const revert=html.replace('name="application-version" content="1.2.21"','name="application-version" content="1.2.20"')
 .replace(src[1][0],'').replace(filename(src[2]),'stride-session-ui.3b73e08123c1.js').replace(filename(src[3]),'stride-offline-media.744a4c05a486.js');
assert.equal(sha(Buffer.from(revert)),'1a86bf628970b59559ff7dbb46b8b7c708273b2fd7851ec287cddbf1a8703eaa','Only version and scoped art references may differ');
const ctx={window:{}};
for(const m of src.slice(0,2))vm.runInNewContext(read(filename(m)).toString(),ctx,{timeout:1000});
assert.deepEqual(JSON.parse(JSON.stringify(ctx.window.STRIDE_OFFICIAL_APPROVED_ART)),lock.avatars);
const {entries,files}=JSON.parse(JSON.stringify(ctx.window.STRIDE_OFFICIAL_AZURA_ART));
assert.deepEqual(Object.keys(entries).sort(),Object.keys(lock.avatars['amethyst-f'].entries).sort());
assert.equal(Object.keys(entries).length,104);
for(const k of ['bike','ergellip','cardio-2'])assert.equal(entries[k].length,1,k);
for(const absent of ['smithsquat','smithbench','barpullover','reverse-lunge','split-squat','rdl','sideplank','farmcarry'])assert(!Object.hasOwn(entries,absent));
assert.deepEqual(entries.stepup.map(x=>x[5]),['Départ au sol','Appui côté A','Debout sur la marche','Appui côté A','Départ au sol','Appui côté B','Debout sur la marche','Appui côté B']);
assert.equal(new Set(entries.stepup.map(x=>x.slice(0,5).join(','))).size,4);
assert.deepEqual(entries['strideCorePlay-2'].map(x=>x[5]),['Centre','Côté A','Centre','Côté B']);
const folder='exercise-art/approved-r81',manifest=JSON.parse(read(folder+'/manifest.json'));
assert.equal(manifest.sourceCommit,'8f3cca0be5144f4168528cf62a0d287afab54470');
assert.equal(manifest.registryBlob,'b2cfdc5a99d1a547010a02b422fcafcfb86ccd69');
assert.deepEqual(Object.keys(manifest.files).sort(),[...files].sort());
assert.deepEqual(fs.readdirSync(path.join(root,folder)).filter(f=>f.endsWith('.webp')).sort(),[...files].sort());
for(const [f,digest] of Object.entries(manifest.files))assert.equal(sha(read(folder+'/'+f)),digest,f);
for(const f of ['stride-session-ui.3b73e08123c1.js','stride-offline-media.744a4c05a486.js'])assert(sha(read(f)).startsWith(f.split('.')[1]));
console.log('Official r81: Azura 104 compatible exercises, '+files.length+' WebP; r80 atlas unchanged, all inactive keys excluded, stock HTML unchanged outside scoped art refs and version.');
