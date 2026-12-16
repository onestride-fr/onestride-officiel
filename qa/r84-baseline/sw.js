const C='stride-officiel-shell-v1.2.23-r83-goals';const MEDIA='stride-officiel-illustrations-v7-1'; const AVATARS='stride-officiel-avatars-v1';
const pinnedImage=url=>url.origin==='https://raw.githubusercontent.com'&&!url.search&&/^\/MarvinNazari\/exercise-images\/2786aefa4b36a08faeca8114e0d1eb0af3ef6732\/images\/[a-z\d_./%-]+\.(?:webp|png|jpe?g)$/i.test(url.pathname);
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(['./','./index.html','./onestride-journal-swipe.js?v=3','./account-ui.js?v=20261213-8','./connected-entry.bundle.mjs?v=20261213-17','./avatars-validated.js?v=0.42.5','./avatar-amethyste-v1.js','./amethyste-aura-v2.webp','./exercise-mannequins-v7.js','./stride-official-art-r80.3e83c27f0c2e.js','./stride-official-art-r81.29f205f1b1ff.js','./stride-session-ui.7c1ddae78177.js','./stride-coach-stock.0944b0f6058e.js','./stride-session-ui.css?v=r71-rest-top','./stride-muscle-zone-data.js?v=1.1.2','./stride-muscle-zone-display.js?v=1.1.2','./stride-zone-art-v1/amber-f.webp','./stride-zone-art-v1/amber-h.webp','./stride-zone-art-v1/amethyst-f.webp','./stride-zone-art-v1/amethyst-h.webp','./stride-zone-art-v1/emerald-f.webp','./stride-zone-art-v1/emerald-h.webp','./stride-zone-art-v1/gold-f.webp','./stride-zone-art-v1/gold-h.webp','./stride-zone-art-v1/obsidian-f.webp','./stride-zone-art-v1/obsidian-h.webp','./stride-zone-art-v1/opal-f.webp','./stride-zone-art-v1/opal-h.webp','./stride-zone-art-v1/rose-f.webp','./stride-zone-art-v1/rose-h.webp','./stride-zone-art-v1/ruby-f.webp','./stride-zone-art-v1/ruby-h.webp','./stride-zone-art-v1/sapphire-f.webp','./stride-zone-art-v1/sapphire-h.webp','./stride-zone-art-v1/spectrolite-f.webp','./stride-zone-art-v1/spectrolite-h.webp','./stride-offline-media.c0ae95999f9e.js','./stride-home-card.css?v=1.0.3','./stride-home-card-roster.js?v=1.0.3','./stride-home-card.js?v=1.0.3','./stride-gym-reports.js','./manifest.webmanifest','./release-history.json','./release-history.3b3e8b11869d.js','./release-history.css','./avatar-roster-v1.js?v=0.44.55','./avatar-roster-v1.css?v=0.44.55','./avatars-monochrome-themes.css?v=0.44.54','./theme-spectrolite.css?v=0.44.55','./onestride-touch-r1.png','./onestride-192-r1.png','./onestride-512-r1.png'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('stride-officiel-shell-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,url=new URL(r.url);if(r.method!=='GET')return;

  if(url.origin===location.origin&&(url.pathname.startsWith(new URL('./exercise-art/approved-r80/',self.location).pathname)||url.pathname.startsWith(new URL('./exercise-art/approved-r81/',self.location).pathname))&&url.pathname.endsWith('.webp')){
   e.respondWith(caches.open(MEDIA).then(async c=>{const saved=await c.match(r);if(saved)return saved;const response=await fetch(r);if(response.ok)await c.put(r,response.clone()).catch(()=>{});return response;}));return;
  }
  if(url.origin===location.origin&&(url.pathname.startsWith(new URL('./avatar-pack/v1/',self.location).pathname)||url.pathname.startsWith(new URL('../home-card-art/v181/',self.location).pathname))){
   e.respondWith(caches.open(AVATARS).then(async c=>{
    const saved=await c.match(r);if(saved)return saved;
    const response=await fetch(r);if(response.ok)await c.put(r,response.clone()).catch(()=>{});
    return response;
   }).catch(()=>fetch(r)));return;
  }
  if(url.origin===location.origin){e.respondWith(fetch(r).catch(()=>caches.open(C).then(async c=>await c.match(r)||(r.mode==='navigate'?await c.match('./index.html'):null)||Response.error())));return;}
  if(r.destination==='image'&&pinnedImage(url))e.respondWith(caches.open(MEDIA).then(c=>c.match(r)).catch(()=>null).then(match=>match||fetch(r)));
});
