// Yol havası: yol OSRM'den, hava yol boyunca 24 noktadan. Çıkış saati değişince yeniden veri istenmez
import { getir, uzaklik } from './ortak.js'
const SAAT = 36e5
export const YOLRENK = { 1: '#7fe0ae', 2: '#ffd873', 3: '#ff7272' }

export function bolustur({ n, km }, en = 24) { // yolu eşit aralıklı noktalara böler; s: başlangıçtan uzaklık payı
  const t = [0]; for (let i = 1; i < n.length; i++) t.push(t[i - 1] + uzaklik(n[i - 1][1], n[i - 1][0], n[i][1], n[i][0])); const adet = Math.max(4, Math.min(en, Math.round(km / 30) + 1)), top = t.at(-1) || 1
  const nokta = Array.from({ length: adet }, (_, k) => { const o = k / (adet - 1), h = o * top; let i = t.findIndex(v => v >= h - 1e-6); if (i < 1) i = i < 0 ? n.length - 1 : 1; const p = (h - t[i - 1]) / (t[i] - t[i - 1] || 1); return { o, i, b: n[i - 1][0] + (n[i][0] - n[i - 1][0]) * p, e: n[i - 1][1] + (n[i][1] - n[i - 1][1]) * p } })
  const parca = nokta.slice(1).map((q, k) => [[nokta[k].b, nokta[k].e], ...n.slice(nokta[k].i, q.i), [q.b, q.e]]); return { nokta, parca }
}
// [önem 1-3, kısa ad, cümle içindeki hali]
export function yolDurumu(H, i) {
  const k = H.weather_code[i], t = H.temperature_2m[i], y = H.precipitation[i] ?? 0, son = H.precipitation.slice(Math.max(0, i - 6), i + 1).reduce((a, v) => a + (v ?? 0), 0), kar = k >= 71 && k <= 77 || k === 85 || k === 86
  if ([56, 57, 66, 67].includes(k)) return [3, 'Donan yağmur', 'donan yağmur']; if (kar) return [3, (H.snowfall[i] ?? 0) >= 1 ? 'Yoğun kar' : 'Kar', 'kar']; if (t <= 1 && son >= .2) return [3, 'Buzlanma olabilir', 'buzlanma ihtimali']
  if (k >= 95) return [3, 'Gök gürültülü yağış', 'gök gürültülü yağış']; if (y >= 3) return [3, 'Kuvvetli yağmur', 'kuvvetli yağmur']; if ((H.wind_gusts_10m[i] ?? 0) >= 80) return [3, 'Fırtına', 'fırtına']; if (k === 45 || k === 48) return [2, 'Sis', 'sis']
  if (H.wind_gusts_10m[i] >= 60) return [2, 'Kuvvetli rüzgâr', 'kuvvetli rüzgâr']; if (y >= .1) return [2, 'Yağmur', 'yağmur']; if (t <= -3) return [2, 'Don', 'don']; return [1, 'Sorun görünmüyor', '']
}
export function yolculuk(Y, cikis) { // çıkış anına göre her noktadaki durum
  const l = Y.nokta.map((p, j) => { const m = cikis + p.o * Y.saat * SAAT, H = Y.h[j], i = Math.max(0, Math.min(H.time.length - 1, Math.round((m - H.time[0]) / SAAT))); return { m, i, H, s: yolDurumu(H, i) } })
  const zor = l.reduce((a, x) => a + (x.s[0] === 3 ? 3 : x.s[0] === 2 ? 1 : 0), 0) / l.length, en = l.reduce((a, x, j) => x.s[0] > l[a].s[0] ? j : a, 0); return { l, zor, en, renk: l.slice(1).map((x, j) => Math.max(x.s[0], l[j].s[0])) }
}
// En rahat çıkış: 24 saat içinde yolu en az zor olan saat, eşitse en yakını
// Çıkış saatleri: ilki şimdi, sonrakiler tam saatler
export const cikis = (bas, k) => k ? (Math.floor(bas / SAAT) + k) * SAAT : bas
export const enIyi = (Y, bas, n = 25) => { let e = 0, z = Infinity; for (let k = 0; k < n; k++) { const v = yolculuk(Y, cikis(bas, k)).zor; if (v < z - 1e-9) { z = v; e = k } } return e }
const depo = {}
export async function yolAl(a, b) { // a, b: { ad, enlem, boylam }
  const ad = [a.boylam, a.enlem, b.boylam, b.enlem].map(v => (+v).toFixed(4)), k = ad.join(); if (depo[k] && Date.now() - depo[k].an < 18e5) return depo[k]; let r
  try { const o = (await getir(`https://router.project-osrm.org/route/v1/driving/${ad[0]},${ad[1]};${ad[2]},${ad[3]}?overview=simplified&geometries=geojson`, 12000)).routes[0]; r = { km: o.distance / 1000, saat: o.duration / 3600, n: o.geometry.coordinates } }
  catch { const km = uzaklik(a.enlem, a.boylam, b.enlem, b.boylam) * 1.3; r = { km, saat: km / 75, tahmini: true, n: Array.from({ length: 41 }, (_, i) => [a.boylam + (b.boylam - a.boylam) * i / 40, a.enlem + (b.enlem - a.enlem) * i / 40]) } }
  const { nokta, parca } = bolustur(r), v = await getir('https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({ latitude: nokta.map(p => p.e.toFixed(3)).join(), longitude: nokta.map(p => p.b.toFixed(3)).join(), hourly: 'temperature_2m,precipitation,snowfall,weather_code,wind_gusts_10m,is_day', past_days: 1, forecast_days: 4 }), 25000)
  return depo[k] = { ...r, a, b, nokta, parca, an: Date.now(), h: v.map(x => ({ ...x.hourly, time: x.hourly.time.map(t => Date.parse(t + 'Z')) })) }
}
