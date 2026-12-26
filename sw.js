// Bei jeder Änderung an der App die Nummer erhöhen. Bücher liegen in IndexedDB und bleiben erhalten.
const C='lesewerkstatt-4';
const F=['./','style.css','app.js','sample.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png',...['marked.min.js','purify.min.js','jszip.min.js','mammoth.browser.min.js','pdf.js','pdf.worker.js','literata-latin-wght-normal.woff2','literata-latin-wght-italic.woff2','hanken-grotesk-latin-wght-normal.woff2'].map(f=>'vendor/'+f)];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('lesewerkstatt-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(caches.open(C).then(c=>c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)));
});
