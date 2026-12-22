const CACHE='presenca-2026.12.22';
const FILES=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./fb.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))));self.clients.claim();});
self.addEventListener('fetch',e=>{
  const req=e.request; if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.host.endsWith('googleapis.com'))return; // Firestore e login: direto na rede
  if(req.mode==='navigate'||url.pathname.endsWith('/index.html')){
    const raiz=new URL('./',self.registration.scope).pathname;
    const eAppPrincipal=url.pathname===raiz||url.pathname===raiz+'index.html';
    e.respondWith(fetch(req).then(r=>{if(eAppPrincipal){const cp=r.clone();caches.open(CACHE).then(c=>c.put('./index.html',cp));}return r;}).catch(()=>caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(m=>m||fetch(req).then(r=>{if(url.origin===location.origin||(url.host==='www.gstatic.com'&&url.pathname.startsWith('/firebasejs/'))){const cp=r.clone();caches.open(CACHE).then(c=>c.put(req,cp));}return r;})));
});
