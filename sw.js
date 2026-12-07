/* Exposición GF (español y rumano): copia local para usarla sin conexión.
   La página se pide primero a la red (así recibe las actualizaciones) y, sin cobertura, sale de la copia guardada.
   Las fuentes se guardan la primera vez que se abren con conexión. */
const V='expgf-v2';
const CORE=['./','./index.html','./ro.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(r.mode==='navigate'){
    const pg=/ro\.html$/.test(u.pathname)?'./ro.html':'./index.html';
    e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(pg,cp))}return res}).catch(()=>caches.match(pg)));
    return;
  }
  if(u.origin===location.origin||/(^|\.)fonts\.(googleapis|gstatic)\.com$|^cdnjs\.cloudflare\.com$/.test(u.hostname)){
    e.respondWith(caches.match(r).then(hit=>{
      const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque')){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res}).catch(()=>hit);
      return hit||net;
    }));
  }
});
