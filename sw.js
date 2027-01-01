// Externiture site survey – offline support + quick updates.
const V='ext-survey-v17',TILES='ext-tiles2',LIBC='ext-libs';
const CORE=['./','./index.html','./three.min.js','./naptan-spt.json','./manifest.webmanifest','./icon-192-v2.png','./icon-512-v2.png','./icon-maskable-512-v2.png','./apple-touch-icon-v2.png'];
const LIBS=['https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js','https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js','https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js','https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'}))))
  .then(()=>caches.open(LIBC).then(c=>Promise.all(LIBS.map(u=>c.match(u).then(m=>m||c.add(u).catch(()=>{})))))).then(()=>self.skipWaiting()))});
// keep map tiles and libraries between versions; drop old app copies only
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!==TILES&&x!==LIBC).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
const cacheFirst=(r,name)=>caches.open(name).then(c=>c.match(r,{ignoreVary:true}).then(m=>m||fetch(r).then(res=>{if(res.ok||res.type==='opaque')c.put(r,res.clone());return res})));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  const same=u.origin===location.origin;
  // map tiles are fetched with CORS and kept, so the map-view-to-scale can draw them on a canvas even offline
  if(u.hostname==='tile.openstreetmap.org')return e.respondWith(caches.open(TILES).then(c=>c.match(r.url).then(m=>m||fetch(r.url,{mode:'cors',credentials:'omit'}).then(res=>{if(res.ok)c.put(r.url,res.clone());return res}))).catch(()=>new Response('',{status:504})));
  if(u.hostname==='cdnjs.cloudflare.com'||u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com')return e.respondWith(cacheFirst(r,LIBC));
  if(!same)return;
  if(u.pathname.endsWith('version.json'))return; // always from the network
  if(u.search.includes('code=')&&u.search.includes('state='))return; // Microsoft sign-in return
  // the app itself: ask the server first (no stale browser cache), keep a copy for offline use
  e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>{if(res.ok){const c=res.clone();caches.open(V).then(x=>x.put(r,c))}return res}).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('./index.html'))));
});
