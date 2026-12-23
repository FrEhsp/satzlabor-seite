/* Satzlabor u994 (03.12.2026): Start ohne Netz. Die Seite und ihre kleinen Dateien werden beim Laden gemerkt (immer erst aus dem Netz,
   nur ohne Netz aus dem Speicher). Modelle (.onnx, .gz, Köpfe) merkt die Seite selbst, sie laufen hier nicht durch.
   Abschalten auf dem Webspace: diese Datei durch sw-aus.js ersetzen (gleicher Name sw.js). */
const NAME='satzlabor-sw-1';
const OHNE=/\.(?:onnx|gz)$|koepfe\.bin$/i;
const schluessel=u=>{const x=new URL(u);x.search='';x.hash='';if(x.pathname.endsWith('/index.html'))x.pathname=x.pathname.slice(0,-10);return x.href;};
async function merke(q,r){try{if(!r||!r.ok||r.type!=='basic'||r.status!==200)return;const l=+(r.headers.get('content-length')||0);if(l>40e6)return;
  const c=await caches.open(NAME);await c.put(schluessel(q.url||q),r);}catch(e){}}
self.addEventListener('install',e=>{self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{try{for(const k of await caches.keys())if(k.startsWith('satzlabor-sw-')&&k!==NAME)await caches.delete(k);}catch(x){}
  try{await self.clients.claim();}catch(x){}})());});
self.addEventListener('message',e=>{const m=e.data||{};if(m.typ!=='merken'||!Array.isArray(m.urls))return;
  e.waitUntil((async()=>{for(const u of m.urls.slice(0,200)){try{const x=new URL(u,self.registration.scope);if(x.origin!==location.origin||OHNE.test(x.pathname))continue;
    const c=await caches.open(NAME);if(await c.match(schluessel(x.href)))continue;await merke(x.href,await fetch(x.href));}catch(y){}}})());});
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||q.headers.has('range'))return;let u;try{u=new URL(q.url);}catch(x){return;}
  if(u.origin!==location.origin||OHNE.test(u.pathname))return;
  e.respondWith((async()=>{try{const r=await fetch(q);if(r&&r.ok&&r.type==='basic')e.waitUntil(merke(q,r.clone()));return r;}
    catch(err){try{const c=await caches.open(NAME);const h=await c.match(schluessel(q.url));if(h)return h;}catch(x){}throw err;}})());});
