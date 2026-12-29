const CACHE='memehub-v5';
const SHELL=['./','./index.html','./style.css','./main.js','./manifest.webmanifest','./assets/icon.png','./assets/prof.png'];

self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting()));
});

self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key))))
    .then(()=>self.clients.claim()));
});

self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  event.respondWith(fetch(event.request).then(response=>{
    if(response.ok&&new URL(event.request.url).origin===location.origin){
      const copy=response.clone();
      const url=new URL(event.request.url);url.search='';
      caches.open(CACHE).then(cache=>cache.put(url.href,copy));
    }
    return response;
  }).catch(()=>caches.match(event.request,{ignoreSearch:true}).then(cached=>cached||caches.match('./index.html',{ignoreSearch:true}))));
});

self.addEventListener('message',event=>{
  if(event.data?.type==='CHECK_UPDATE')self.registration.update();
});
