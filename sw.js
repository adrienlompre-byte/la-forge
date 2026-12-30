const C='la-forge-v25';const CORE=['./','index.html','manifest.webmanifest','icons/app-192.png','icons/app-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
 e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch(_){d={body:e.data&&e.data.text()}}
 const h=new Date().getHours();const late=d.until&&Date.now()>d.until;const night=d.debut!=null&&(h<d.debut||h>=d.fin);
 if(late||night){e.waitUntil(self.registration.showNotification('La Forge',{body:'',silent:true,tag:'muet'}).then(()=>self.registration.getNotifications({tag:'muet'})).then(ns=>ns.forEach(n=>n.close())));return}
 e.waitUntil(self.registration.showNotification(d.title||'La Forge',{body:d.body||'',icon:'icons/app-192.png',badge:'icons/app-192.png',tag:d.tag||'rappel',renotify:false,requireInteraction:false,vibrate:[200,100,200]}))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(ws=>{for(const w of ws)if('focus' in w)return w.focus();return clients.openWindow('./')}))});
