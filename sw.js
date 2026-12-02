/* Offline-Modus für den Shooting-Planer.
   Die App selbst (HTML, Icons, Schriften) wird zwischengespeichert, damit sie auch ohne
   Netz startet - z.B. am Set ohne Empfang. Deine Projektdaten liegen NICHT hier, sondern
   wie bisher in der Datenbank des Geräts (IndexedDB) und werden vom Service Worker nie
   angefasst.
   Strategie "Netz zuerst": Mit Internet kommt immer die neueste Version, ohne Internet
   die zuletzt gespeicherte. */
const CACHE = "shootingplaner-v80";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];

self.addEventListener("install", (e)=>{
  e.waitUntil(caches.open(CACHE).then(c=> c.addAll(CORE)).then(()=> self.skipWaiting()));
});

self.addEventListener("activate", (e)=>{
  e.waitUntil(
    caches.keys()
      .then(keys=> Promise.all(keys.filter(k=> k !== CACHE).map(k=> caches.delete(k))))
      .then(()=> self.clients.claim())
  );
});

self.addEventListener("fetch", (e)=>{
  const req = e.request;
  if(req.method !== "GET") return;
  const url = new URL(req.url);
  const isOwn = url.origin === self.location.origin;
  const isFont = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  if(!isOwn && !isFont) return; // Karten, Links usw. ganz normal laden

  e.respondWith(
    fetch(req).then(res=>{
      if(res && (res.ok || res.type === "opaque")){
        const copy = res.clone();
        caches.open(CACHE).then(c=> c.put(req, copy));
      }
      return res;
    }).catch(()=>
      caches.match(req).then(hit=> hit || (req.mode === "navigate" ? caches.match("./index.html") : Response.error()))
    )
  );
});
