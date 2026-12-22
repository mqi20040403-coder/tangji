// Cache the static app only. No measurements or sign-in responses enter this cache.
const CACHE = 'tangji-static-v11';
const files = ['./','./app.js?v=11','./reports.js','./style.css?v=11','./friend.webp','./icon.svg','./icon-192.png','./icon-512.png','./breakfast.svg','./lunch.svg','./dinner.svg','./app.webmanifest'];
const assets = new Set(files.map(f=>new URL(f,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await Promise.all(files.map(async file=>{
  const response=await fetch(file,{cache:'reload'});
  if(!response.ok || response.redirected || (file==='./' && !(await response.clone().text()).includes('id="app"')) ) throw Error('页面暂不能离线使用');
  return cache.put(file,response);
 }));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys()) if(key.startsWith('tangji-static-')&&key!==CACHE) await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||!assets.has(req.url))return;
 event.respondWith((async()=>{
   const cached=await caches.match(req,{cacheName:CACHE});
   if(req.mode!=='navigate' && cached)return cached;
   try {
     const reply=await fetch(req);
     return !reply.ok && cached ? cached : reply;
   }catch(err){if(cached)return cached;throw err}
 })());
});
