const CACHE='nzd-shell-v1.4.0';
const FILES=['./','./index.html','./style.css','./style.css?v=140','./app.js','./app.js?v=140','./core.js','./body-icons.js','./db.js','./manifest.webmanifest','./icons/logo.svg','./icons/apple-touch-icon.png','./icons/icon-192.png','./icons/icon-512.png','./icons/maskable-512.png'];
self.addEventListener('install',event=>event.waitUntil(
 caches.open(CACHE).then(c=>c.addAll(FILES.map(file=>new Request(new URL(file,self.location.href),{cache:'reload'}))))
 .then(()=>self.skipWaiting())
));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('nzd-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',event=>{if(event.data?.type==='SKIP_WAITING')self.skipWaiting();if(event.data?.type==='GET_VERSION')event.ports[0]?.postMessage({version:'1.4.0'});});
self.addEventListener('fetch',event=>{if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;event.respondWith(caches.open(CACHE).then(async c=>{if(event.request.mode==='navigate'){try{const response=await fetch(event.request,{cache:'no-store'});if(response.ok){if(new URL(event.request.url).pathname.endsWith('/')||new URL(event.request.url).pathname.endsWith('/index.html'))await c.put(event.request,response.clone());return response;}}catch{}return await c.match(event.request)||await c.match('./index.html');}const hit=await c.match(event.request);return hit||fetch(event.request);}));});
