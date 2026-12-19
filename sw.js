/* Exposición GF con el visor (español, rumano e inglés): copia local para usarla sin conexión.
   La página se pide primero a la red (así recibe las actualizaciones) y, sin cobertura, sale de la copia guardada.
   Las fuentes van dentro de la app: no se pide nada a servidores de terceros. */
const V='expgf-v48';
const CORE=['./','./index.html','./ro.html','./en.html','./visor/','./visor/index.html','./visor/ro.html','./visor/en.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./fonts/barlow-400.woff','./fonts/barlow-500.woff','./fonts/barlow-600.woff','./fonts/barlow-condensed-500.woff','./fonts/barlow-condensed-600.woff','./fonts/jost.woff','./fonts/oswald.woff','./fonts/courier-prime-400.woff','./fonts/courier-prime-700.woff','./fonts/share-tech-mono-400.woff'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k.startsWith('expgf-')).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(r.mode==='navigate'){
    const pg=/\/visor\/(index\.html)?$/.test(u.pathname)?'./visor/index.html':/\/visor\/ro\.html$/.test(u.pathname)?'./visor/ro.html':/\/visor\/en\.html$/.test(u.pathname)?'./visor/en.html':/ro\.html$/.test(u.pathname)?'./ro.html':/en\.html$/.test(u.pathname)?'./en.html':'./index.html';
    e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(pg,cp))}return res}).catch(()=>caches.match(pg)));
    return;
  }
  /* vídeos: se guardan enteros la primera vez que se ven y luego se sirven a trozos desde la copia */
  if(u.origin===location.origin&&/\.mp4$/.test(u.pathname)){e.respondWith(vid(e,r,u));return}
  if(u.origin===location.origin){
    e.respondWith(caches.match(r).then(hit=>{
      const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque')){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res}).catch(()=>hit);
      return hit||net;
    }));
  }
});

const VDL=new Set();
async function vid(e,r,u){
  const c=await caches.open(V);const hit=await c.match(u.href);
  if(!hit){
    if(!VDL.has(u.href)){VDL.add(u.href);e.waitUntil(fetch(u.href).then(f=>f.ok&&f.status===200?c.put(u.href,f):null).catch(()=>{}).finally(()=>VDL.delete(u.href)))}
    return fetch(r);
  }
  const rg=r.headers.get('range');if(!rg)return hit;
  const buf=await hit.arrayBuffer(),m=/bytes=(\d*)-(\d*)/.exec(rg)||[],n=buf.byteLength;
  let a=m[1]?+m[1]:0,b=m[2]?Math.min(+m[2],n-1):n-1;if(!m[1]&&m[2]){a=n-+m[2];b=n-1}
  return new Response(buf.slice(a,b+1),{status:206,headers:{'Content-Type':'video/mp4','Content-Range':`bytes ${a}-${b}/${n}`,'Content-Length':String(b-a+1),'Accept-Ranges':'bytes'}});
}
