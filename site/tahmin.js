// Havadar'ın kendi tahmini: üç modelin ortalaması, çevredeki havalimanlarında son 30 günde görülen şaşma payı düşülmüş.
// Kurallar veri/kiyas.py ile aynıdır ve orada bir yıllık ölçümle sınanır. Yalnız sıcaklığı değiştirir.
import { getir, uzaklik } from './ortak.js'
const MODEL = ['ecmwf_ifs025', 'icon_seamless', 'gfs_seamless'], GUN = 864e5
export function pay(enlem, boylam, l) { // l: [{enlem, boylam, d: 1-7 günlük paylar}] -> 7 pay
  const u = l.map(s => ({ d: s.d, km: uzaklik(enlem, boylam, s.enlem, s.boylam) })).filter(s => s.km <= 250).sort((a, b) => a.km - b.km)
  return Array.from({ length: 7 }, (_, g) => {
    let t = 0, w = 0; for (const s of u) if (s.d[g] != null) { const k = 1 / (s.km ** 2 + 400); t += k * s.d[g]; w += k } if (!w) return null
    const p = u[0].d[g] == null ? 0 : .75 * Math.max(0, 1 - u[0].km / 30); return p * (u[0].d[g] ?? 0) + (1 - p) * .5 * t / w
  })
}
export function uygula(h, m, p) { // hava yanıtının sıcaklıklarını düzeltir; verilen nesne değişmez
  const D = h.daily, H = h.hourly, simdi = h.current.time.slice(0, 13) + ':00', bg = simdi.slice(0, 10), mx = [...D.temperature_2m_max], mn = D.temperature_2m_min, T = [...H.temperature_2m], A = [...H.apparent_temperature], ham = {}, b = H.time.indexOf(simdi)
  D.time.forEach((g, i) => {
    const k = Math.round((Date.parse(g) - Date.parse(bg)) / GUN), x = p[Math.max(0, k - 1)]; if (k > 7 || k < -1 || x == null || mx[i] == null) return
    const s = m.hourly.time.flatMap((t, j) => t.startsWith(g) ? [j] : []), v = MODEL.filter(a => k < 7 || a !== 'icon_seamless').map(a => s.map(j => m.hourly['temperature_2m_' + a]?.[j]).filter(q => q != null)); if (!s.length || v.some(q => q.length < 24)) return
    let y = v.reduce((a, q) => a + Math.max(...q), 0) / v.length - x; if (!isFinite(y)) return; y = Math.max(y, mn[i] ?? y, k === 0 ? h.current.temperature_2m : -99)
    const f = y - mx[i], a = mn[i], o = mx[i] - a; ham[g] = mx[i]; mx[i] = y
    H.time.forEach((t, j) => { if (!t.startsWith(g) || T[j] == null) return; const e = f * (o > .5 ? Math.min(1, Math.max(0, (T[j] - a) / o)) : 1) * (j < b ? 1 : Math.min(1, (j - b) / 3)); T[j] += e; if (A[j] != null) A[j] += e }) // gece aynı kalır, şu andan itibaren yumuşak geçer
  })
  return Object.keys(ham).length ? { ...h, ham, daily: { ...D, temperature_2m_max: mx }, hourly: { ...H, temperature_2m: T, apparent_temperature: A } } : h
}
const depo = new Map; let veri = null
export function modelAl(y) { // üç modelin saatlik tahmini, 10 dakika saklanır
  const ad = y.enlem.toFixed(3) + ',' + y.boylam.toFixed(3), v = depo.get(ad); if (v && Date.now() - v.an < 6e5) return v.s
  const s = getir('https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({ latitude: y.enlem, longitude: y.boylam, timezone: 'Europe/Istanbul', past_days: 1, forecast_days: 8, hourly: 'temperature_2m,precipitation', models: MODEL.join() })).catch(() => { depo.delete(ad); return null })
  depo.set(ad, { an: Date.now(), s }); return s
}
const paylar = () => veri ??= Promise.all([getir('data/hafta.json'), getir('data/istasyonlar.json')]).then(([h, i]) => !h.duz || Date.now() - Date.parse(h.bugun) > 3 * GUN ? null : i.istasyonlar.filter(s => h.duz[s.kod]).map(s => ({ enlem: s.enlem, boylam: s.boylam, d: h.duz[s.kod] }))).catch(() => { veri = null; return null })
export const hazirla = y => { modelAl(y); paylar() } // asıl tahminle aynı anda istenir
export async function havadar(h, y) { // modeller ya da paylar tahminden sonra 2 saniyede gelmezse hava olduğu gibi kalır
  const r = await Promise.race([Promise.all([modelAl(y), paylar()]), new Promise(r => setTimeout(r, 2000, []))]), [m, l] = r
  try { return m && l ? uygula(h, m, pay(y.enlem, y.boylam, l)) : h } catch (e) { console.error(e); return h }
}
