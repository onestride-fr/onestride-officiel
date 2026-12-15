'use strict';
// Supply the staged Official site and optionally the absolute Chromium executable.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]||'.'), browserPath=process.argv[3];
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png'};
(async()=>{
  const server=http.createServer((req,res)=>{
    const rel=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname).replace(/^\/+/,''),f=path.resolve(root,rel||'index.html');
    if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return}
    res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((resolve,reject)=>server.listen(0,'127.0.0.1',resolve).on('error',reject));
  let browser;
  try{
    browser=await chromium.launch({executablePath:browserPath,headless:true,args:['--no-sandbox']});
    const origin='http://127.0.0.1:'+server.address().port;
    for(const viewport of [{width:320,height:568},{width:390,height:844},{width:667,height:375}]){
      const ctx=await browser.newContext({viewport});
      const page=await ctx.newPage();const fatal=[];page.on('pageerror',e=>fatal.push(String(e)));
      await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>typeof strideAvatarAtlasEntry==='function'&&Boolean(window.STRIDE_OFFICIAL_AZURA_ART));
      const matrix=await page.evaluate(()=>{
        d.coachScreen=null;d.coachRestrictions=[];d.movementRestrictions=[];d.painExcluded=[];d.excluded=[];
        // Only seed this ephemeral browser; profile changes never reach a real account.
        function entry(theme,sex,key){d.theme=theme;d.powerCharacter=sex;return strideAvatarAtlasEntry(key)?.images?.map(x=>x.url)||[]}
        const matrix=[
          entry('blue','female','stepup'),entry('blue','male','stepup'),
          ...[['purple','female'],['purple','male'],['green','female'],['green','male']].map(([t,s])=>entry(t,s,'stepup')),
          entry('blue','female','bike'),entry('blue','female','ergellip'),entry('blue','female','reverse-lunge')
        ];
        const k='stepup';
        if(!safeAvailable(k))throw Error('Synthetic starting context does not allow stepup; set fictitious eligible equipment');
        d.active={plan:[k],originalPlan:[k],i:0,s:0,sets:3,logs:[],skips:[],deferred:[],rest:0,mins:25,start:Date.now(),sessionName:'QA',gym:gymName()};
        show('train');
        if(document.body.dataset.page!=='train')throw Error('Workout route not entered');
        return matrix;
      });
      assert.equal(matrix[0].length,8);
      assert(matrix[0].every(url=>url.includes('/approved-r81/sapphire-f-stepup')));
      assert.equal(matrix[1].length,0);
      assert(matrix.slice(2,6).every(pack=>pack.length&&pack.every(url=>url.includes('/approved-r80/'))));
      assert(matrix.slice(6,8).every(pack=>pack.length===1&&pack[0].includes('/approved-r81/')));
      assert.equal(matrix[8].length,0);
      const visuals=page.locator('.stride-character-exercise');
      await visuals.first().waitFor({state:'visible',timeout:8000});
      const poses=visuals.first().locator('.stride-avatar-frame-button');
      assert.equal(await poses.count(),8);
      await poses.first().click();
      const dlg=page.locator('#strideLargeViewer[open]');
      await dlg.waitFor({state:'visible'});
      const image=dlg.locator('.slv-stage svg image');
      const href=await image.evaluate(el=>el.href.baseVal);
      assert(href.includes('sapphire-f-stepup-r4.webp'));
      const first=await page.evaluate(async url=>{const r=await fetch(url);return [r.status,(await r.arrayBuffer()).byteLength]},href);
      assert.equal(first[0],200);assert(first[1]>1000);
      const next=dlg.getByRole('button',{name:'Image suivante'});
      for(let j=0;j<3;j++)await next.click();
      await dlg.getByRole('button',{name:'Fermer'}).click();
      assert.equal(await dlg.count(),0);
      assert.equal(fatal.length,0,fatal.join('\n'));
      console.log('Official r81: native workout route in Chromium viewport',viewport,'Azura / zoom / r80 preservation / ineligible exercise');
      await ctx.close();
    }
  }finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
})().catch(err=>{console.error(err);process.exitCode=1});
