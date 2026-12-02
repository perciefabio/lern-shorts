const SHELL='lernshorts-shell-v1', VC='lernshorts-videos';
const FILES=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','videos.json'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(SHELL).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==SHELL&&k!==VC).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function video(req){
  const c=await caches.open(VC);const hit=await c.match(req.url);
  if(!hit) return fetch(req);
  const blob=await hit.blob(),total=blob.size,range=req.headers.get('range');
  const h={'Content-Type':'video/mp4','Accept-Ranges':'bytes'};
  if(!range) return new Response(blob,{status:200,headers:{...h,'Content-Length':String(total)}});
  const m=/bytes=(\d*)-(\d*)/.exec(range)||[];let s=m[1]?+m[1]:0,en=m[2]?+m[2]:total-1;
  if(!m[1]&&m[2]){s=total-+m[2];en=total-1}
  en=Math.min(en,total-1);
  return new Response(blob.slice(s,en+1),{status:206,headers:{...h,'Content-Range':`bytes ${s}-${en}/${total}`,'Content-Length':String(en-s+1)}});
}
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  if(u.pathname.endsWith('.mp4')){e.respondWith(video(e.request));return}
  if(u.pathname.endsWith('.jpg')){e.respondWith(caches.open(VC).then(c=>c.match(e.request.url)).then(r=>r||fetch(e.request)));return}
  // App-Dateien: online frisch holen, offline aus dem Cache
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(SHELL).then(c=>c.put(e.request,cp))}return r})
    .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));
});
