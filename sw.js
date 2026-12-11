const CACHE='bitchord-shell-v5';
const SHELL=['./','./index.html','./style.css?v=5','./app.js?v=5','./player-state.js','./catalog.js?v=5','./accounts.js?v=5','./config.js?v=5','./discovery-ui.js?v=5','./PRIVACY.md','./INTEGRATIONS.md','./LICENSE','./manifest.webmanifest', ...['logo.png','icon-original.png','icon-180.png','icon-192.png','icon-512.png','play.svg','pause.svg','next.svg','previous.svg','shuffle.svg','repeat.svg','repeat_one.svg'].map(x=>'./assets/'+x)];
self.addEventListener('install', e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('bitchord-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const r=e.request;
 if(r.method!=='GET'||r.headers.has('range')||new URL(r.url).origin!==self.location.origin)return;
 if(r.mode==='navigate'){e.respondWith(fetch(r).catch(()=>caches.match('./index.html')));return}
 if(SHELL.some(p=>new URL(p,self.registration.scope).href===r.url))e.respondWith(caches.match(r).then(c=>c||fetch(r)));
});
