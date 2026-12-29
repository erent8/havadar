// Yalnızca sitenin kendi dosyalarını saklar. Son hava tahminini hava.js cihazda saklar ve bağlantı yoksa yaşını yazarak gösterir.
const AD = 'havadar-5', TEMEL = ['./', 'style.css', 'cam.css', 'app.js', 'hava.js', 'yasam.js', 'planla.js', 'iklim.js', 'ekstra.js', 'karne.js', 'plan.js', 'hakkinda.html', 'ortak.js', 'data/istasyonlar.json', 'data/yerler.json', 'data/harita.json']
self.addEventListener('install', e => e.waitUntil(caches.open(AD).then(c => c.addAll(TEMEL)).then(() => self.skipWaiting())))
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k !== AD).map(k => caches.delete(k)))).then(() => self.clients.claim())))
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return
  // Önce ağ, bağlantı yoksa saklanan kopya
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(AD).then(c => c.put(e.request, k)) } return r }).catch(() => caches.match(e.request, { ignoreSearch: true })))
})
