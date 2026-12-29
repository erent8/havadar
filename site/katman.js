// Harita katmanları: hava ızgarası (sıcaklık, rüzgâr, kar), rüzgâr akışı, depremler ve radar hareketinden varış tahmini
import { getir } from './ortak.js'
const kis = (x, a, b) => Math.max(a, Math.min(b, x)), R = Math.PI / 180
const B0 = 24, E0 = 34, NB = 24, NE = 11 // 1 derecelik ızgara: 24-47 doğu, 34-44 kuzey
const my = e => Math.asinh(Math.tan(e * R)), enl = y => Math.atan(Math.sinh(y)) / R
export const KOSE = [[B0, E0 + NE - 1], [B0 + NB - 1, E0 + NE - 1], [B0 + NB - 1, E0], [B0, E0]]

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
