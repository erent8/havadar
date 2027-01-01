// Yalnızca sitenin kendi dosyalarını saklar. Son hava tahminini sakla.js cihazda saklar ve bağlantı yoksa yaşını yazarak gösterir.
const AD = 'havadar-11', TEMEL = ['./', 'gez.html', 'pencere.css', 'pencere.js', 'veri.js', 'yerler.js', 'ses.js', 'tatil.js', 'sus.js', 'gunluk.js', 'ayarlar.js', 'penceremden.js', 'forum.js', 'canli.js', 'canliharita.js', 'sohbet.js', 'suzgec.js', 'data/harita.json', 'yeni.css', 'camli.css', 'yeni.js', 'ortak.js', 'sahne.js', 'katman.js', 'yol.js', 'soz.js', 'kesif.js', 'tur.js', 'yore.js', 'sakla.js', 'planlama.js', 'tahmin.js', 'yazi/figtree-latin.woff2', 'yazi/figtree-latin-ext.woff2', 'data/yerler.json', 'gorsel/pencere/tul.webp', 'gorsel/pencere/cay.webp', 'gorsel/pencere/cay-golge.webp', 'gorsel/pencere/kare-sol.webp', 'gorsel/pencere/kare-orta.webp', 'gorsel/pencere/kare-sag.webp']
self.addEventListener('install', e => e.waitUntil(caches.open(AD).then(c => c.addAll(TEMEL)).then(() => self.skipWaiting())))
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k !== AD).map(k => caches.delete(k)))).then(() => self.clients.claim())))
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return
  const al = () => fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(AD).then(c => c.put(e.request, k)) } return r })
  // Resim ve yazı tipi değişmez: önce cihazdaki kopya. Kalanı önce ağ, bağlantı yoksa saklanan kopya
  if (/\/(gorsel|yazi)\//.test(u.pathname)) return e.respondWith(caches.match(e.request).then(r => r ?? al()))
  e.respondWith(al().catch(() => caches.match(e.request, { ignoreSearch: true })))
})
