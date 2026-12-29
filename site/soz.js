// "Dün ne dedik, ne oldu?" Karşılaştırmayı her gece veri/hafta.py yapar: havalimanı ölçümü, 09.00-18.00 arası en yüksek sıcaklık ve yağış
import { getir, uzaklik } from './ortak.js'
let veri = null
const al = () => veri ??= Promise.all([getir('data/hafta.json'), getir('data/istasyonlar.json')]).catch(e => { veri = null; throw e })
export const sonGunler = async () => (await al())[0]
export async function karneAl(enlem, boylam) { // en yakın ölçüm noktasının son günleri
  const [h, i] = await al()
  if (Date.now() - Date.parse(h.bugun) > 3 * 864e5) return null // eskimiş sonuç gösterilmez
  let en = null; for (const s of i.istasyonlar) { const km = uzaklik(enlem, boylam, s.enlem, s.boylam); if (h.istasyon[s.kod] && (!en || km < en.km)) en = { s, km } }
  return en && en.km <= 150 ? { kod: en.s.kod, ad: en.s.ad, km: en.km, yil: en.s.guven?.[0] ?? null, l: h.istasyon[en.s.kod], soz: h.soz?.[en.s.kod] ?? null, bugun: h.bugun } : null
}
const sayi = (v, k = 0) => (Math.round(v * 10 ** k) / 10 ** k + 0).toLocaleString('tr-TR', { maximumFractionDigits: k })
export function neden(x) { // sonucu tek cümleyle açıklar
  const f = x.ob - x.tb, s = Math.abs(f) <= 2, y = x.ty === x.oy, d = `${sayi(Math.abs(f), 1)}° daha ${f > 0 ? 'sıcak' : 'soğuk'}`
  if (s && y) return Math.abs(f) < .5 ? 'Sıcaklık neredeyse aynı çıktı.' : `Yalnız ${sayi(Math.abs(f), 1)}° fark var.`
  const yg = x.oy ? 'yağış beklenmiyordu ama yağdı' : 'yağış bekleniyordu ama yağmadı'
  return s ? `Sıcaklık tuttu, ${yg}.` : y ? `Hava beklenenden ${d} geçti.` : `Hava ${d} geçti, ${yg}.`
}
export function grafik(l, sec) { // boş halka: dedik, dolu nokta: oldu
  const W = 340, Y = 132, v = l.flatMap(x => [x.tb, x.ob]), a = Math.min(...v) - 1, b = Math.max(...v) + 1, y = t => 14 + (b - t) / Math.max(4, b - a) * 88, k = W / l.length
  return `<svg viewBox="0 0 ${W} ${Y}" role="group" aria-label="Son günler, tahmin ve ölçüm">${l.map((x, i) => { const m = k * (i + .5), g = new Date(x.g), ad = g.toLocaleDateString('tr-TR', { weekday: 'short', timeZone: 'UTC' }); return `<g class="${x.tuttu ? 'tut' : 'tutma'}${i === sec ? ' sec' : ''}" data-i="${i}" role="button" tabindex="0" aria-label="${ad}, dedik ${sayi(x.tb)} derece, oldu ${sayi(x.ob)} derece, ${x.tuttu ? 'tuttu' : 'tutmadı'}"><rect class="zemin" x="${m - k / 2 + 2}" y="0" width="${k - 4}" height="${Y}" rx="15"/><path d="M${m} ${y(x.tb).toFixed(1)}V${y(x.ob).toFixed(1)}"/><circle class="oldu" cx="${m}" cy="${y(x.ob).toFixed(1)}" r="5.500"/><circle class="dedik" cx="${m}" cy="${y(x.tb).toFixed(1)}" r="8.500"/><text x="${m}" y="124">${ad}</text></g>` }).join('')}</svg>`
}
