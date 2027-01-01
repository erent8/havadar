// Harita katmanları: hava ızgarası (sıcaklık, rüzgâr, kar), rüzgâr akışı, depremler ve radar hareketinden varış tahmini
import { getir } from './ortak.js'
const kis = (x, a, b) => Math.max(a, Math.min(b, x)), R = Math.PI / 180
const B0 = 24, E0 = 34, NB = 24, NE = 11 // 1 derecelik ızgara: 24-47 doğu, 34-44 kuzey
const my = e => Math.asinh(Math.tan(e * R)), enl = y => Math.atan(Math.sinh(y)) / R
export const KOSE = [[B0, E0 + NE - 1], [B0 + NB - 1, E0 + NE - 1], [B0 + NB - 1, E0], [B0, E0]]

/* ---------- harita zemini: Radar'da koyu, Canlı'da gündüz açık. sade: şehir adlarını işaretler yazar ---------- */
let stilH = null
export async function haritaStil(gunduz = false, sade = false) {
  const stil = structuredClone(await (stilH ??= getir('https://tiles.openfreemap.org/styles/dark').catch(e => { stilH = null; throw e }))), R = gunduz ? { z: '#f3efe3', su: '#a8d3e8', il: '#cdc3aa', ulke: '#8f8468', yol: '#ddd0b0', y: '#33443d', h: '#fffdf6', d: '#3f748e' } : { z: '#33406b', su: '#222c56', il: '#5a6896', ulke: '#aab6dc', yol: '#56649a', y: '#fff', h: '#222c56', d: '#9fb4e0' }
  for (const l of stil.layers) {
    if (l.layout?.['text-field'] && (l.id.startsWith('place') || sade && l.id === 'water_name')) { l.layout['text-field'] = ['coalesce', ['get', 'name:tr'], ['get', 'name:latin'], ['get', 'name']]; l.paint = { ...l.paint, 'text-color': l.id === 'water_name' ? R.d : R.y, 'text-halo-color': l.id === 'water_name' ? R.su : R.h, 'text-halo-width': 1.6 } }
    if (l.type === 'background') l.paint = { 'background-color': R.z }; if (l.id === 'water') l.paint = { 'fill-color': R.su }; if (l.id === 'waterway') l.paint = { 'line-color': R.su }; if (l.id.startsWith('boundary')) l.paint = { ...l.paint, 'line-color': l.id === 'boundary_state' ? R.il : R.ulke }
    if (/^(highway|road)/.test(l.id) && l.type === 'line') { l.paint = { ...l.paint, 'line-color': R.yol }; l.minzoom = Math.max(l.minzoom ?? 0, 7) }
    if (/^(landcover|landuse|building|railway|aeroway|ne2|highway_(path|minor)|highway_name)/.test(l.id) || sade && /^place_(city|state|country)|^road_(oneway|area)/.test(l.id)) l.layout = { ...l.layout, visibility: 'none' }
    const uz = sade && { place_town: 8, place_village: 9.5, place_suburb: 10.5, place_other: 11 }[l.id]; if (uz) { l.minzoom = uz; l.layout['text-size'] = 13 }
  } return stil
}
let iz = null
export async function izgara(iller) { // 24 saatlik tahmin, yarım saat saklanır; sonda 81 ilin kendi değerleri
  if (iz && Date.now() - iz.an < 18e5) return iz; const P = []; for (let a = 0; a < NE; a++) for (let b = 0; b < NB; b++) P.push([E0 + a, B0 + b]); const n = P.length; for (const y of iller) P.push([y[2], y[3]])
  let d = null; try { const o = JSON.parse(sessionStorage.getItem('izgara')); if (o && Date.now() - o.an < 18e5) d = o.d } catch { }
  if (!d) { d = await getir('https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({ latitude: P.map(p => p[0]).join(), longitude: P.map(p => p[1]).join(), hourly: 'temperature_2m,wind_speed_10m,wind_direction_10m,snow_depth', forecast_hours: 25 })); try { sessionStorage.setItem('izgara', JSON.stringify({ an: Date.now(), d: d.map(x => ({ hourly: x.hourly })) })) } catch { } } const K = [0, 4, 8, 12, 16, 20, 24]
  const al = f => K.map(k => Float32Array.from(d.slice(0, n), x => f(x.hourly, k)))
  return iz = { an: Date.now(), saat: K.map(k => Date.parse(d[0].hourly.time[k] + 'Z')), sicak: al((h, k) => h.temperature_2m[k]), kar: al((h, k) => (h.snow_depth[k] ?? 0) * 100), hiz: al((h, k) => h.wind_speed_10m[k]), u: al((h, k) => -h.wind_speed_10m[k] * Math.sin(h.wind_direction_10m[k] * R)), v: al((h, k) => -h.wind_speed_10m[k] * Math.cos(h.wind_direction_10m[k] * R)), il: iller.map((y, i) => { const h = d[n + i].hourly; return { ad: y[0], b: y[3], e: y[2], sicak: K.map(k => h.temperature_2m[k]), kar: K.map(k => (h.snow_depth[k] ?? 0) * 100), hiz: K.map(k => h.wind_speed_10m[k]) } }) }
}
// Yumuşak (B-spline) ara değer: ızgara köşeleri görünmez
const W = t => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6]
export function deger(g, b, e) { const x = kis(b - B0, 0, NB - 1), y = kis(e - E0, 0, NE - 1), i = Math.min(NB - 2, x | 0), j = Math.min(NE - 2, y | 0), wx = W(x - i), wy = W(y - j); let t = 0; for (let q = 0; q < 4; q++) for (let p = 0; p < 4; p++) t += g[kis(j + q - 1, 0, NE - 1) * NB + kis(i + p - 1, 0, NB - 1)] * wx[p] * wy[q]; return t }

export const RENK = {
  sicak: [[-20, 150, 140, 255], [-10, 120, 160, 255], [0, 130, 205, 255], [8, 130, 222, 200], [16, 235, 226, 140], [24, 255, 190, 100], [32, 250, 125, 95], [42, 205, 60, 110]],
  hiz: [[0, 90, 120, 190], [15, 95, 170, 215], [30, 150, 215, 170], [50, 250, 205, 110], [75, 245, 120, 110], [110, 200, 80, 170]], kar: [[0, 190, 215, 255], [5, 200, 222, 255], [30, 235, 240, 255], [80, 215, 195, 255], [150, 180, 140, 240]] }
const renkBul = (r, v) => { let i = 1; while (i < r.length - 1 && v > r[i][0]) i++; const a = r[i - 1], b = r[i], o = kis((v - a[0]) / (b[0] - a[0]), 0, 1); return [1, 2, 3].map(k => a[k] + (b[k] - a[k]) * o) }
export function boya(g, tur) { // ızgarayı harita izdüşümünde renkli bir resme çevirir
  const G = 260, Y = 128, c = document.createElement('canvas'); c.width = G; c.height = Y; const x = c.getContext('2d'), im = x.createImageData(G, Y), ust = my(E0 + NE - 1), alt = my(E0)
  for (let r = 0; r < Y; r++) { const e = enl(ust - (ust - alt) * (r + .5) / Y); for (let s = 0; s < G; s++) { const b = B0 + (NB - 1) * (s + .5) / G, v = deger(g, b, e), q = renkBul(RENK[tur], v), i = 4 * (r * G + s), ke = kis(Math.min(s, G - s, r * 1.4, (Y - r) * 1.4) / 20, 0, 1); im.data[i] = q[0]; im.data[i + 1] = q[1]; im.data[i + 2] = q[2]; im.data[i + 3] = 255 * ke * (tur === 'kar' ? kis((v - .8) / 16, 0, 1) : 1) } }
  x.putImageData(im, 0, 0); return c.toDataURL()
}

/* ---------- rüzgâr akışı: rüzgârla sürüklenen ince izler ---------- */
export function akis(M, tuval, yavas) {
  const x = tuval.getContext('2d'); let u = null, v = null, id = 0, son = 0, P = []; const dogur = p => { p[0] = Math.random() * tuval.clientWidth; p[1] = Math.random() * tuval.clientHeight; p[2] = 30 + Math.random() * 90; return p }
  const boyut = () => { const k = Math.min(1.5, devicePixelRatio); tuval.width = tuval.clientWidth * k; tuval.height = tuval.clientHeight * k; x.setTransform(k, 0, 0, k, 0, 0); P = Array.from({ length: kis(tuval.clientWidth * tuval.clientHeight / 750 | 0, 200, 900) }, () => dogur([])) }, sil = () => { x.clearRect(0, 0, tuval.clientWidth, tuval.clientHeight); if (yavas) duragan() }
  function adim(dt) {
    x.globalCompositeOperation = 'destination-in'; x.fillStyle = `rgba(0,0,0,${yavas ? 1 : Math.exp(-dt / 420)})`; x.fillRect(0, 0, tuval.clientWidth, tuval.clientHeight); x.globalCompositeOperation = 'source-over'; x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 1.3; x.lineCap = 'round'; x.beginPath()
    for (const p of P) { if (--p[2] < 0) dogur(p); const q = M.unproject([p[0], p[1]]); if (q.lng < B0 || q.lng > B0 + NB - 1 || q.lat < E0 || q.lat > E0 + NE - 1) { dogur(p); continue } const a = deger(u, q.lng, q.lat), b = deger(v, q.lng, q.lat), h = Math.hypot(a, b) || 1, o = (6 + h) * .0026 * dt / h; x.moveTo(p[0], p[1]); p[0] += a * o; p[1] -= b * o; x.lineTo(p[0], p[1]) } x.stroke()
  }
  const duragan = () => { if (u) for (let k = 0; k < 26; k++) adim(16) }, dongu = z => { const dt = kis(z - son, 1, 40); son = z; if (!document.hidden) adim(dt); id = requestAnimationFrame(dongu) }
  return { ver(a, b) { u = a; v = b; if (yavas && id) sil() }, basla() { if (id) return; tuval.hidden = false; boyut(); M.on('move', sil); M.on('resize', boyut); if (yavas) { id = 1; duragan() } else { son = performance.now(); id = requestAnimationFrame(dongu) } }, dur() { if (!id) return; cancelAnimationFrame(id); id = 0; M.off('move', sil); M.off('resize', boyut); x.clearRect(0, 0, 1e4, 1e4); tuval.hidden = true } }
}

/* ---------- son 24 saatin depremleri (EMSC) ---------- */
let dep = null
export async function depremler() {
  if (dep && Date.now() - dep.an < 3e5) return dep.l; const j = await getir('https://www.seismicportal.eu/fdsnws/event/1/query?' + new URLSearchParams({ format: 'json', starttime: new Date(Date.now() - 864e5).toISOString().slice(0, 19), minlat: 35, maxlat: 43, minlon: 25, maxlon: 45.5, minmag: 1.5, limit: 400 }))
  dep = { an: Date.now(), l: (j?.features ?? []).map(f => ({ b: f.properties.lon, e: f.properties.lat, m: f.properties.mag, d: f.properties.depth, t: Date.parse(f.properties.time) })) }; return dep.l
}

/* ---------- varış tahmini: son yarım saatteki kaymayı bulup ileri taşır ---------- */
export function maske(t) { const W = t.width, Y = t.height, d = t.getContext('2d').getImageData(0, 0, W, Y).data, m = new Uint8Array(W * Y); for (let i = 0; i < m.length; i++) { const k = 4 * i; m[i] = d[k + 3] > 120 && !(d[k + 2] > 90 && d[k] > d[k + 2]) ? 1 : 0 } return { m, W, Y } }
const var_ = (o, x, y) => { let n = 0, t = 0; for (let b = Math.round(y) - 3; b <= Math.round(y) + 3; b++) for (let a = Math.round(x) - 3; a <= Math.round(x) + 3; a++) { if (a < 0 || b < 0 || a >= o.W || b >= o.Y) continue; t++; n += o.m[b * o.W + a] } return t > 0 && n / t >= .3 }
export function varis(eski, yeni) { // dakika ya da null. Geçmiş karelerle sınandı, sonuç MULAKAT-NOTLARI'nda
  const { W, Y } = yeni, P = []; if (var_(yeni, W / 2, Y / 2)) return 0; for (let y = 0; y < Y; y += 2) for (let x = 0; x < W; x += 2) if (yeni.m[y * W + x]) P.push([x, y]); if (P.length < 60) return null
  const a = Math.max(1, P.length / 500), Q = Array.from({ length: Math.min(500, P.length) }, (_, i) => P[Math.floor(i * a)]); let en = [-1, 0, 0]
  for (let dy = -56; dy <= 56; dy += 2) for (let dx = -56; dx <= 56; dx += 2) { let s = 0; for (const [x, y] of Q) { const p = x - dx, q = y - dy; if (p >= 0 && q >= 0 && p < W && q < Y) s += eski.m[q * W + p] } s = s / Q.length - .0006 * Math.hypot(dx, dy); if (s > en[0]) en = [s, dx, dy] }
  if (en[0] < .55) return null; for (let k = 5; k <= 60; k += 5) if (var_(yeni, W / 2 - en[1] * k / 30, Y / 2 - en[2] * k / 30)) { if (k > 45) return null; return k } return null
}

/* ---------- hazır tahmin haritaları: DWD (yağış, dalga) ve Copernicus EFFIS (orman yangını) ----------
   Resimler tek parça iner, sınıf renkleri sitenin renklerine çevrilir. Sınıf numarası haritaya dokununca da kullanılır. */
export const FILM = {
  yagis: { u: 'https://maps.dwd.de/geoserver/dwd/wms?service=WMS&version=1.3.0&request=GetMap&crs=EPSG:3857&layers=Icon-eu_reg00625_fd_sl_TOTPREC03H', W: 720, adim: 108e5, n: 16, r: [[192, 192, 192], [254, 254, 192], [254, 254, 91], [207, 242, 0], [160, 214, 37], [54, 201, 105], [0, 215, 215], [0, 166, 221], [0, 0, 254], [151, 48, 194], [217, 38, 199], [254, 0, 0]],
    y: [[159, 228, 245, 150], [64, 178, 224, 215], [0, 119, 170, 235], [255, 212, 0, 235], [255, 170, 40, 240], ...Array(7).fill([224, 48, 30, 245])], ad: ['Hafif yağış', 'Orta yağış', 'Orta yağış', 'Kuvvetli yağış', 'Kuvvetli yağış', ...Array(7).fill('Şiddetli yağış')], yok: 'Yağış yok' },
  dalga: { u: 'https://maps.dwd.de/geoserver/dwd/wms?service=WMS&version=1.3.0&request=GetMap&crs=EPSG:3857&layers=Ewam_reg005x010_fd_sl_SWH', W: 720, adim: 108e5, n: 16, r: [[22, 235, 245], [44, 229, 98], [121, 245, 88], [192, 255, 46], [255, 255, 135], [245, 219, 100], [255, 149, 51], [255, 64, 70], [224, 100, 224], [140, 99, 229]],
    y: [[90, 169, 230, 200], [94, 200, 216, 215], [127, 220, 176, 220], [200, 224, 122, 225], [255, 224, 138, 230], [255, 192, 112, 235], [255, 149, 96, 240], [242, 96, 110, 240], [176, 72, 184, 245], [140, 50, 160, 245]], ad: ['Yarım metreden alçak dalga', 'Dalga 0,5–1 m', 'Dalga 1–1,5 m', 'Dalga 1,5–2 m', 'Dalga 2–2,5 m', 'Dalga 2,5–3 m', 'Dalga 3–4 m', 'Dalga 4–6 m', 'Dalga 6–8 m', 'Dalga 8 metreden yüksek'], yok: '' },
  yangin: { u: 'https://maps.effis.emergency.copernicus.eu/gwis?service=WMS&version=1.1.1&request=GetMap&srs=EPSG:3857&layers=ecmwf.fwi', W: 330, adim: 864e5, n: 6, gun: true, r: [[156, 255, 192], [205, 226, 78], [230, 172, 0], [217, 112, 16], [173, 6, 14], [58, 0, 21]],
    y: [[120, 205, 165, 130], [255, 224, 138, 200], [255, 183, 77, 215], [245, 121, 59, 225], [215, 38, 61, 235], [122, 16, 52, 240]], ad: ['Düşük tehlike', 'Orta tehlike', 'Yüksek tehlike', 'Çok yüksek tehlike', 'Aşırı tehlike', 'Aşırı tehlike'], yok: '' } }
export function sinifla(d, r) { const s = new Int8Array(d.length / 4).fill(-1); for (let i = 0; i < s.length; i++) { const k = 4 * i; if (d[k + 3] < 128) continue; let en = 900; for (let j = 0; j < r.length; j++) { const u = (d[k] - r[j][0]) ** 2 + (d[k + 1] - r[j][1]) ** 2 + (d[k + 2] - r[j][2]) ** 2; if (u < en) { en = u; s[i] = j } } } return s }
export const zamanlar = (f, simdi) => { const b = f.gun ? Math.floor((simdi + 108e5) / 864e5) * 864e5 : (Math.floor(simdi / f.adim) + 1) * f.adim; return Array.from({ length: f.n }, (_, i) => b + i * f.adim) }
const kutu = [2650000, 4060000, 5130000, 5400000], filmler = {}
export async function filmYap(tur, ilerle) { // [{ m, url, sinif(b, e) }], yarım saat saklanır
  if (filmler[tur] && Date.now() - filmler[tur].an < 18e5) return filmler[tur].l; const f = FILM[tur], W = f.W, Y = Math.round(W * (kutu[3] - kutu[1]) / (kutu[2] - kutu[0])), z = zamanlar(f, Date.now()), l = Array(z.length).fill(null), bas = Date.now(); let i = 0, biten = 0
  const kare = async m => {
    const r = await fetch(`${f.u}&styles=&transparent=true&format=image/png&bbox=${kutu.join()}&width=${W}&height=${Y}&time=${f.gun ? new Date(m).toISOString().slice(0, 10) : new Date(m).toISOString()}`, { signal: AbortSignal.timeout(25000) }); if (!r.ok || !r.headers.get('content-type')?.includes('png')) return null
    const b = await createImageBitmap(await r.blob()), c = document.createElement('canvas'); c.width = W; c.height = Y; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); b.close(); const im = x.getImageData(0, 0, W, Y), s = sinifla(im.data, f.r)
    for (let k = 0; k < s.length; k++) { const q = s[k] < 0 ? null : f.y[s[k]], a = k % W, t = k / W | 0; im.data[4 * k + 3] = q ? q[3] * kis(Math.min(a, W - a, (Y - t) * 1.4, t * 1.4) / (W * .06), 0, 1) : 0; if (q) { im.data[4 * k] = q[0]; im.data[4 * k + 1] = q[1]; im.data[4 * k + 2] = q[2] } } x.putImageData(im, 0, 0)
    const g = document.createElement('canvas'); g.width = 1080; g.height = Math.round(1080 * Y / W); const gx = g.getContext('2d'); gx.imageSmoothingQuality = 'high'; gx.drawImage(c, 0, 0, g.width, g.height); const url = URL.createObjectURL(await new Promise(t => g.toBlob(t, 'image/png')))
    return { m, url, sinif: (bo, en) => { const a = Math.floor((bo * 111319.4908 - kutu[0]) / (kutu[2] - kutu[0]) * W), t = Math.floor((kutu[3] - 6378137 * my(en)) / (kutu[3] - kutu[1]) * Y); if (a < 0 || t < 0 || a >= W || t >= Y) return null; const v = s[t * W + a]; return v < 0 ? f.yok : f.ad[v] } }
  }
  const isler = Promise.all(Array.from({ length: 4 }, async () => { while (i < z.length) { const k = i++; l[k] = await kare(z[k]).catch(() => null); ilerle?.(Math.round(++biten / z.length * 100)) } }))
  await Promise.race([isler, (async () => { do await new Promise(t => setTimeout(t, 500)); while (biten < z.length && (Date.now() - bas < 6000 || l.filter(Boolean).length < z.length * .7)) })()]) // geç kalan bir iki kare beklenmez
  const v = l.filter(Boolean); if (v.length < 2) throw Error('görüntü yok'); filmler[tur]?.l.forEach(k => URL.revokeObjectURL(k.url)); filmler[tur] = { an: Date.now(), l: v }; return v
}

/* ---------- hava kirliliği: 24 saatlik Avrupa hava kalitesi sayısı ---------- */
RENK.aqi = [[0, 110, 215, 175], [20, 150, 225, 150], [40, 255, 224, 138], [60, 255, 165, 95], [80, 240, 95, 105], [110, 160, 60, 140]]
let kir = null
export async function kirlilik(iller) {
  if (kir && Date.now() - kir.an < 18e5) return kir; const P = []; for (let a = 0; a < NE; a++) for (let b = 0; b < NB; b++) P.push([E0 + a, B0 + b]); const n = P.length, K = [0, 4, 8, 12, 16, 20, 24]; for (const y of iller) P.push([y[2], y[3]])
  const d = await getir('https://air-quality-api.open-meteo.com/v1/air-quality?' + new URLSearchParams({ latitude: P.map(p => p[0]).join(), longitude: P.map(p => p[1]).join(), hourly: 'european_aqi', forecast_hours: 25 }), 30000), al = (x, k) => x.hourly.european_aqi[k] ?? 0
  return kir = { an: Date.now(), saat: K.map(k => Date.parse(d[0].hourly.time[k] + 'Z')), aqi: K.map(k => Float32Array.from(d.slice(0, n), x => al(x, k))), il: iller.map((y, i) => ({ ad: y[0], b: y[3], e: y[2], aqi: K.map(k => al(d[n + i], k)) })) }
}
