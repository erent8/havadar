// Vatandaş bölümü: bugün, 7 gün ve mevsim görünümü. Veriler ziyaretçinin tarayıcısında canlı alınır.
import { $, kac, getir, oku, yaz } from './ortak.js'
import { ayrintiCiz, oneriCiz } from './yasam.js'
import { uyariCiz, haftaSonuCiz, denizCiz, bahceCiz } from './planla.js'
import { sporCiz, gokyuzuCiz, sesDur } from './ekstra.js'
export const nf = (x, n = 0) => (Object.is(Math.round(x), -0) && !n ? 0 : x).toLocaleString('tr-TR', { minimumFractionDigits: n, maximumFractionDigits: n })
export const gunAdi = (t, b = 'long') => new Date(t + 'T00:00Z').toLocaleDateString('tr-TR', { weekday: b, timeZone: 'UTC' })
const buyut = s => s[0].toLocaleUpperCase('tr') + s.slice(1)

/* ---------- simgeler ve sözcükler ---------- */
// Çizimler gorsel/ikon klasöründe. Gece yalnız açık ve parçalı havada ayrı ikon var
const IKON = { acik: ['gunes', 'ay'], parcali: ['gunesbulut', 'aybulut'], bulutlu: ['bulut'], sis: ['sis'], yagmur: ['yagmur'], saganak: ['sagan', 'yagmur'], kuvvetli: ['kuvvetli'], kar: ['kar'], karma: ['karma'], firtina: ['firtina'] }
export const ikonYolu = (tur, gunduz = true) => { const l = IKON[tur]; return `gorsel/ikon/${(!gunduz && l[1]) || l[0]}.webp` }
export const simge = (tur, gunduz = true, boy = 40) => `<img class="simge" src="${ikonYolu(tur, gunduz)}" width="${boy}" height="${boy}" alt="">`
// SVG içinde kullanılan biçim
export const simgeSvg = (tur, gunduz, x, y, boy) => `<image href="${ikonYolu(tur, gunduz)}" x="${x}" y="${y}" width="${boy}" height="${boy}"/>`
export function kodla(k) {
  if (k <= 1) return ['acik', k ? 'Çoğunlukla açık' : 'Açık']
  if (k === 2) return ['parcali', 'Parçalı bulutlu']
  if (k === 3) return ['bulutlu', 'Bulutlu']
  if (k <= 48) return ['sis', 'Sisli']
  if (k <= 57) return ['yagmur', 'Çisentili']
  if (k <= 67) return [k === 65 ? 'kuvvetli' : k >= 66 ? 'karma' : 'yagmur', k === 61 ? 'Hafif yağmurlu' : k === 65 ? 'Kuvvetli yağmurlu' : k >= 66 ? 'Buzlanan yağmur' : 'Yağmurlu']
  if (k <= 77) return ['kar', k === 71 ? 'Hafif karlı' : k === 75 ? 'Yoğun karlı' : 'Karlı']
  if (k <= 82) return [k === 82 ? 'kuvvetli' : 'saganak', 'Sağanak yağışlı']
  if (k <= 86) return ['kar', 'Kar sağanağı']
  return ['firtina', 'Gök gürültülü']
}
export const islak = t => ['yagmur', 'saganak', 'kuvvetli', 'karma', 'kar', 'firtina'].includes(t)

/* ---------- bugün ve hafta ---------- */
let hava = null, karne = null, istek = 0, uzun = false, fark = [], saatTur = 'isi'
const suAn = h => Math.max(0, h.hourly.time.indexOf(h.current.time.slice(0, 13) + ':00'))
// Önümüzdeki 24 saatte yağışın başlayacağı ya da duracağı saat
function yagisSaati(h) {
  const H = h.hourly, b = suAn(h), y = i => H.precipitation[i] >= .2 && H.precipitation_probability[i] >= 50, saat = i => H.time[i].slice(11, 13) + '.00'
  const kar = i => kodla(H.weather_code[i])[0] === 'kar' ? 'Kar' : 'Yağmur'
  if (y(b)) { for (let i = b + 1; i < b + 24; i++) if (!y(i) && !y(i + 1)) return `${kar(b)} ${saat(i)} civarı ara verebilir.`; return `${kar(b)} gün boyu sürebilir.` }
  const [st, sad] = kodla(h.current.weather_code)
  if (islak(st)) { // şu an çok hafif yağıyor; saatlik miktar eşiğin altında
    for (let i = b + 1; i < b + 24; i++) if (y(i)) return `Şu an hava ${sad.toLocaleLowerCase('tr')}. Yağış ${H.time[i].slice(0, 10) === H.time[b].slice(0, 10) ? 'bugün' : 'yarın'} ${saat(i)} civarı artabilir.`
    return `Şu an hava ${sad.toLocaleLowerCase('tr')}. Yağışın artması beklenmiyor.`
  }
  for (let i = b + 1; i < b + 24; i++) if (y(i)) return `${kar(i)} ${H.time[i].slice(0, 10) === H.time[b].slice(0, 10) ? 'bugün' : 'yarın'} ${saat(i)} civarı başlayabilir.`
  return 'Önümüzdeki 24 saatte yağış beklenmiyor.'
}
const SAATTUR = {
  isi: ['Sıcaklık', 'Yana kaydırınca 24 saatin tamamı görünür.'],
  yagis: ['Yağış', 'Sütun yağış ihtimali, alttaki sayı beklenen miktar (mm).'],
  ruzgar: ['Rüzgâr', 'Eğri rüzgârın hızı, alttaki sayı en kuvvetli hamle (km/sa). Ok rüzgârın gittiği yönü gösterir.']
}
function saatlikCiz() {
  const H = hava.hourly, b = suAn(hava), n = 25, g = 72, W = n * g, l = Array.from({ length: n }, (_, i) => b + i), x = i => g * i + g / 2
  $('saattur').innerHTML = Object.entries(SAATTUR).map(([k, [ad]]) => `<button type="button" data-k="${k}" aria-pressed="${k === saatTur}">${ad}</button>`).join(''); $('saatnot').textContent = SAATTUR[saatTur][1]
  // Yumuşak eğri: komşu noktalar arasında yatay kontrol noktaları
  const egri = (v, ust, boy, alt) => {
    const mn = saatTur === 'ruzgar' ? 0 : Math.min(...v), mx = Math.max(...v), p = v.map((d, i) => [x(i), ust + boy * (1 - (d - mn) / (mx - mn || 1))])
    const yol = p.map(([a, c], i) => i ? `C${(p[i - 1][0] + a) / 2} ${p[i - 1][1]} ${(p[i - 1][0] + a) / 2} ${c} ${a} ${c}` : `M${a} ${c}`).join('')
    return { p, svg: `<path d="${yol}V${alt}H${x(0)}Z" fill="var(--ecmwf)" opacity=".1"/><path d="${yol}" fill="none" stroke="var(--ecmwf)" stroke-width="2.5" stroke-linecap="round"/>` }
  }
  const saat = (k, i) => { const s = H.time[k].slice(11, 13), yeni = s === '00' && i; return `<text x="${x(i)}" y="16" text-anchor="middle" class="${i && !yeni ? '' : 'guclu'}">${i ? yeni ? gunAdi(H.time[k].slice(0, 10), 'short') : s : 'Şimdi'}</text>` }
  const ikon = (k, i) => simgeSvg(kodla(H.weather_code[k])[0], !!H.is_day[k], x(i) - 21, 24, 42)
  let ic
  if (saatTur === 'isi') { const e = egri(l.map(k => H.temperature_2m[k]), 104, 48, 178); ic = e.svg + l.map((k, i) => saat(k, i) + ikon(k, i) + `<text class="isi" x="${x(i)}" y="${e.p[i][1] - 9}" text-anchor="middle">${nf(H.temperature_2m[k])}°</text>`).join('') }
  else if (saatTur === 'yagis') ic = `<line x1="0" x2="${W}" y1="158" y2="158" stroke="var(--izgara)"/>` + l.map((k, i) => { const o = H.precipitation_probability[k] ?? 0, m = H.precipitation[k] ?? 0, h = o * .62; return saat(k, i) + ikon(k, i) + `<rect x="${x(i) - 13}" y="${158 - h}" width="26" height="${h}" rx="4" fill="var(--damla)" opacity=".8"/><text x="${x(i)}" y="${151 - h}" text-anchor="middle" class="${o >= 50 ? 'guclu' : ''}">%${o}</text><text x="${x(i)}" y="178" text-anchor="middle">${m >= .1 ? nf(m, 1) : '–'}</text>` }).join('')
  else { const e = egri(l.map(k => H.wind_speed_10m[k]), 88, 62, 158); ic = e.svg + l.map((k, i) => saat(k, i) + `<path d="M0 9V-8m-5 5l5-6 5 6" transform="translate(${x(i)} 42) rotate(${(H.wind_direction_10m[k] ?? 0) + 180})" fill="none" stroke="var(--vurgu)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><text class="isi" x="${x(i)}" y="${e.p[i][1] - 9}" text-anchor="middle">${nf(H.wind_speed_10m[k])}</text><text x="${x(i)}" y="178" text-anchor="middle">${nf(H.wind_gusts_10m[k])}</text>`).join('') }
  $('saatler').innerHTML = `<div style="width:${W}px"><svg width="${W}" height="186" aria-hidden="true">${ic}</svg></div>`
  $('saatozet').textContent = l.slice(0, 24).filter((_, i) => i % 3 === 0).map(k => `Saat ${H.time[k].slice(11, 16)}: ${nf(H.temperature_2m[k])} derece, ${kodla(H.weather_code[k])[1]}, yağış ihtimali yüzde ${H.precipitation_probability[k]}, rüzgâr saatte ${nf(H.wind_speed_10m[k])} kilometre.`).join(' ')
}
$('saattur').onclick = e => { const k = e.target.dataset.k; if (!k) return; saatTur = k; const s = $('saatler').scrollLeft; saatlikCiz(); $('saatler').scrollLeft = s; $('saattur').querySelector(`[data-k="${k}"]`).focus() }
const ozetAc = a => { $('ozetac').setAttribute('aria-expanded', a); $('ozetic').hidden = !a }
$('ozetac').onclick = () => ozetAc($('ozetic').hidden)
ozetAc(innerWidth > 720) // geniş ekranda yer bol, özet açık başlar
function ozetCumle(d) {
  const c = [yagisSaati(hava)], [t1, a1] = kodla(d.weather_code[1]), fark = d.temperature_2m_max[1] - d.temperature_2m_max[0]
  c.push(`Yarın hava ${a1.toLocaleLowerCase('tr')}, en yüksek ${nf(d.temperature_2m_max[1])}°.` + (Math.abs(fark) >= 3 ? ` Bugünden ${nf(Math.abs(fark))}° daha ${fark > 0 ? 'sıcak' : 'soğuk'}.` : ''))
  if (t1 === 'kar') c.push('Yollarda kar etkili olabilir.')
  else if (d.wind_gusts_10m_max[1] >= 60) c.push('Rüzgâr kuvvetli esecek.')
  else if (d.temperature_2m_min[1] <= 0) c.push('Gece don olabilir.')
  // Dışarısı için en iyi gün: kuru, rüzgârsız ve 23°'ye en yakın
  const puan = i => Math.abs(d.temperature_2m_max[i] - 23) + d.precipitation_probability_max[i] / 5 + Math.max(0, d.wind_gusts_10m_max[i] - 35) / 5
  const kuru = [1, 2, 3, 4, 5, 6].filter(i => !islak(kodla(d.weather_code[i])[0]) && d.precipitation_probability_max[i] < 30)
  if (kuru.length) { const i = kuru.sort((a, b) => puan(a) - puan(b))[0]; if (d.temperature_2m_max[i] >= 8) c.push(`Dışarısı için haftanın en iyi günü ${i === 1 ? 'yarın' : gunAdi(d.time[i])}.`) }
  else c.push('Bu hafta tamamen kuru bir gün görünmüyor.')
  return c.join(' ')
}
// Güven notu: o kadar gün önceden yapılan tahmin geçen yıl 100 günün kaçında tuttu? Sıcaklıkta en fazla 2° fark ve doğru yağış bilgisi aranır
// Modeller o gün için birbirinden 4° ya da daha uzaksa not bir basamak düşer. İlk 7 günden sonrası ölçülmedi.
export const SEVIYE = ['', 'Düşük', 'Orta', 'Yüksek']
export function guvenNotu(i) {
  const o = karne?.guven; if (!o || !i) return null
  if (i > 7) return { s: 1 }
  const l = Object.values(o).map(m => m[i - 1]).filter(v => v != null); if (!l.length) return null
  const v = Math.max(...l), s = v >= 75 ? 3 : v >= 55 ? 2 : 1, ayri = fark[i] >= 4
  return { s: ayri && s > 1 ? s - 1 : s, v, ayri }
}
const cubuk = s => `<i class="gc g${s}" aria-hidden="true"><i></i><i></i><i></i></i>`
const guvenAlt = (g, i) => (g.v == null ? 'Bu kadar uzak günler için geçmiş karşılaştırma yok.' : `Geçen yıl ${i === 1 ? 'bir gün' : `${i} gün`} önceden yapılan tahmin 100 günün ${nf(g.v)} gününde tuttu.`) + (g.ayri ? ' Hava modelleri bu gün için anlaşamıyor.' : '')
function haftaCiz() {
  if (!hava) return
  const d = hava.daily, n = uzun ? 14 : 7, acik = new Set([...$('gunler').querySelectorAll('details[open]')].map(e => e.dataset.t))
  $('gunler').innerHTML = d.time.slice(0, n).map((t, i) => {
    const [tur, ad] = kodla(d.weather_code[i]), a = d.temperature_2m_min[i], b = d.temperature_2m_max[i], y = d.precipitation_probability_max[i], g = guvenNotu(i), st = s => s.slice(11, 16).replace(':', '.')
    return `<li><details data-t="${t}" ${acik.has(t) ? 'open' : ''}><summary><b class="gun">${i ? i === 1 ? 'Yarın' : buyut(gunAdi(t)) : 'Bugün'}<small>${new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', timeZone: 'UTC' })}</small></b>${simge(tur, true, 52)}<span class="durum">${ad}<small class="${y >= 30 ? 'yagisli' : ''}">${y == null ? '' : y < 10 ? 'Yağış beklenmiyor' : `Yağış ihtimali %${y}`}</small>${g ? `<small class="gsatir">${cubuk(g.s)}Güven ${SEVIYE[g.s].toLocaleLowerCase('tr')}</small>` : ''}</span>
      <span class="der"><small>Gündüz</small><b>${nf(b)}°</b></span><span class="der gece"><small>Gece</small>${nf(a)}°</span></summary>
      <div class="gunic"><dl><div><dt>Yağış miktarı</dt><dd>${nf(d.precipitation_sum[i] ?? 0, 1)} mm</dd></div><div><dt>Rüzgâr hamlesi</dt><dd>${nf(d.wind_gusts_10m_max[i])} km/sa</dd></div><div><dt>Gün ışığı</dt><dd>${st(d.sunrise[i])} – ${st(d.sunset[i])}</dd></div>${d.uv_index_max[i] == null ? '' : `<div><dt>Güneş (UV)</dt><dd>${d.uv_index_max[i] < 3 ? 'Düşük' : d.uv_index_max[i] < 6 ? 'Orta' : 'Yüksek'}</dd></div>`}</dl>${g ? `<p>${guvenAlt(g, i)}</p>` : ''}</div></details></li>`
  }).join('')
  $('dahafazla').textContent = uzun ? '7 günü göster' : '14 günü göster'; $('uzunnot').hidden = !uzun
  const g = guvenNotu(1); $('gnot').hidden = $('gacikla').hidden = !g
  if (g) $('gnot').innerHTML = `${cubuk(g.s)}<span><b>Yarının tahminine güven: ${SEVIYE[g.s].toLocaleLowerCase('tr')}</b></span>`; $('gnotalt').textContent = g ? guvenAlt(g, 1) : ''
}
$('dahafazla').onclick = () => { uzun = !uzun; haftaCiz() }
function uyumCiz(m) {
  const ad = { ecmwf_ifs025: 'Avrupa', gfs_seamless: 'ABD', icon_seamless: 'Almanya' }, v = i => Object.entries(ad).map(([k, a]) => [a, m.daily['temperature_2m_max_' + k]?.[i]]).filter(x => x[1] != null).sort((a, b) => a[1] - b[1])
  fark = m.daily.time.map((_, i) => { const k = v(i); return k.length > 1 ? k.at(-1)[1] - k[0][1] : 0 }); haftaCiz()
  const l = v(1); if (l.length < 3) return
  const f = l.at(-1)[1] - l[0][1], g = [2, 3, 4, 5, 6].find(i => { const k = v(i); return k.length > 1 && k.at(-1)[1] - k[0][1] >= 4 })
  $('uyum').hidden = false; $('uyum').innerHTML = `<b>${f < 2 ? 'Üç büyük model yarın için aynı fikirde.' : f < 4 ? 'Modeller yarın için az farklı düşünüyor.' : 'Modeller yarın için anlaşamıyor.'}</b> ${l.map(([a, t]) => `${a} ${nf(t)}°`).join(', ')}.` + (g ? ` ${buyut(gunAdi(m.daily.time[g]))} gününden itibaren görüşler ayrılıyor, tahmin değişebilir.` : ' Haftanın kalanında da büyük bir ayrılık yok.')
}
export const havaVer = () => hava
export function karneGeldi(v) { karne = v; haftaCiz() }

/* ---------- manzara ---------- */
const BOLGE = { karadeniz: 'Karadeniz', marmara: 'Marmara', ege: 'Ege', akdeniz: 'Akdeniz', ic: 'İç Anadolu', dogu: 'Doğu Anadolu', guneydogu: 'Güneydoğu Anadolu' }
export const bolgeAdi = b => BOLGE[b] ?? ''
// Sonbahar 20 Eylül'de, kış 1 Aralık'ta başlar. Bahar ve yaz ortak çizimi kullanır
export function mevsim(t = new Date(Date.now() + 108e5).toISOString()) { const g = t.slice(5, 10); return g >= '12-01' || g < '03-01' ? 'kis' : g >= '09-20' ? 'guz' : '' }
// Hangi çizim, hangi renk süzgeci? Yerde kar varsa gündüz de karlı çizim gelir. Bulut, yağmur ve kar taneleri çizimin üzerine hareketli eklenir
export function cizimSec(bolge, sahne, gunduz, karli, m = mevsim()) {
  const kd = bolge === 'karadeniz'
  if (sahne === 'kar' || (gunduz && karli)) return [kd ? 'kar' : `${bolge}-kar`, gunduz ? sahne === 'kar' ? '' : sahne : 'karanlik']
  if (!gunduz) return [kd ? 'gece' : `${bolge}-gece`, '']
  return m ? [`${bolge}-${m}`, sahne] : kd ? [sahne, ''] : [bolge, sahne]
}
export function sahneKur(bolge = 'karadeniz', sahne, gunduz, karli) {
  const k = document.documentElement, [ad, suz] = cizimSec(bolge, sahne, gunduz, karli)
  $('manzara').src = `gorsel/${ad}.webp`; k.style.setProperty('--arka', `url(gorsel/arka/${ad}.webp)`)
  for (const e of [k, $('bugun')]) { e.dataset.sahne = sahne; e.dataset.isik = gunduz ? 'gunduz' : 'gece'; e.dataset.suz = suz }
  $('bolge').textContent = bolgeAdi(bolge)
}
// Kartlardaki kedi o günün havasına göre giyinir, özel bir durum yoksa kartın kendi kedisi kalır
export function kediGiydir(kart, asil, { yagis, his, hamle }) {
  const e = $(kart).querySelector('.kedi'), y = `gorsel/kedi-${yagis ? 'yagmur' : his <= 6 ? 'soguk' : his >= 30 ? 'sicak' : hamle >= 50 ? 'ruzgar' : asil}.webp`
  if (e.getAttribute('src') !== y) e.src = y
}
// Üstteki üç kısa cevap: kıyafet hep var, diğer ikisi o günün en önemli konuları
function kisaCiz(h, aqi) {
  const H = h.hourly, b = suAn(h), al = k => Array.from({ length: 12 }, (_, i) => H[k][b + i]).filter(v => v != null), y = Math.max(...al('precipitation_probability')), his = al('apparent_temperature'), t = Math.min(...his), ust = Math.max(...his), r = Math.max(...al('wind_gusts_10m')), kar = al('snowfall').reduce((a, v) => a + v, 0), islakti = al('precipitation').reduce((a, v) => a + v, 0) >= .2
  const uvSaat = +h.current.time.slice(11, 13) < 15 ? h.daily.uv_index_max[0] : 0, gor = Math.min(...al('visibility').slice(0, 4))
  const l = [[y >= 60 ? 90 : y >= 30 ? 50 : 30, 'Şemsiye', y >= 60 ? 'Gerekli' : y >= 30 ? 'Gerekebilir' : 'Gerekmez'], [r >= 60 ? 96 : r >= 40 ? 70 : 20, 'Rüzgâr', r >= 60 ? 'Çok kuvvetli' : r >= 40 ? 'Kuvvetli' : r >= 20 ? 'Hafif' : 'Sakin']]
  if (kar >= 1) l.push([98, 'Kar', `${nf(kar)} cm yağabilir`])
  if (Math.min(...al('temperature_2m')) <= 1 && (islakti || kar > 0)) l.push([97, 'Yollar', 'Buz olabilir'])
  if (ust >= 35) l.push([93, 'Sıcak', 'Bunaltıcı'])
  if (gor < 1000) l.push([88, 'Görüş', 'Sis olabilir'])
  if (uvSaat >= 6) l.push([72, 'Güneş', 'Krem gerekli'])
  if (aqi > 60) l.push([86, 'Hava kalitesi', aqi > 80 ? 'Çok kötü' : 'Kötü'])
  const iki = l.sort((a, b) => b[0] - a[0]).slice(0, 2)
  $('kisa').innerHTML = [[0, 'Kıyafet', t < 0 ? 'Çok kalın' : t < 8 ? 'Kalın mont' : t < 14 ? 'Mont' : t < 19 ? 'Ceket' : t < 26 ? 'İnce' : 'Yazlık'], ...iki].map(([, a, s]) => `<li><span>${a}</span><b>${s}</b></li>`).join('')
}

/* ---------- mevsim ---------- */
const AY = i => new Date(Date.UTC(2020, i, 1)).toLocaleDateString('tr-TR', { month: 'long', timeZone: 'UTC' })
const mevsimAdi = a => a >= 10 || a === 0 ? 'Kış' : a <= 3 ? 'İlkbahar' : a <= 6 ? 'Yaz' : 'Sonbahar'
const isi = (f, a) => Math.abs(f) < .5 ? 'Normale yakın' : `${nf(Math.abs(f), 1)}° daha ${f > 0 ? a >= 4 && a <= 8 ? 'sıcak' : 'ılık' : a >= 4 && a <= 8 ? 'serin' : 'soğuk'}`
const yagisSoz = y => y == null ? '' : y >= 15 ? `Yağış normalden %${nf(y)} fazla` : y <= -15 ? `Yağış normalden %${nf(-y)} az` : 'Yağış normale yakın'
function mevsimHesapla(s, bugun) {
  const m = s.monthly, d = s.daily, uye = Object.keys(d).filter(k => k.startsWith('temperature_2m_mean'))
  const ilk = new Date(bugun + 'T00:00Z'), bas = ilk.getUTCDate() <= 5 ? 0 : 1
  const aylar = m.time.map((t, i) => ({ t, i })).filter(x => x.t.slice(0, 7) >= bugun.slice(0, 7)).slice(bas, bas + 3).map(({ t, i }) => {
    const ort = m.temperature_2m_mean[i], f = m.temperature_2m_anomaly[i], y = m.precipitation_mean[i], yf = m.precipitation_anomaly[i], kn = m.snowfall_mean[i] - m.snowfall_anomaly[i]
    if (ort == null || f == null) return null
    const gun = d.time.map((g, j) => g.startsWith(t.slice(0, 7)) ? j : -1).filter(j => j >= 0)
    const uo = uye.map(k => { const v = gun.map(j => d[k][j]).filter(v => v != null); return v.length >= 25 ? v.reduce((a, b) => a + b) / v.length : null }).filter(v => v != null)
    return { ay: +t.slice(5, 7) - 1, ort, f, yagis: y - yf > 5 ? 100 * yf / (y - yf) : null, karNormal: kn, karFark: m.snowfall_anomaly[i], n: uo.length, sicak: uo.filter(v => v > ort - f).length }
  }).filter(Boolean)
  return aylar
}
function mevsimCiz(s, bugun) {
  const aylar = mevsimHesapla(s, bugun); if (!aylar.length) throw Error('ay yok')
  const ad = mevsimAdi(+bugun.slice(5, 7) - 1), ort = aylar.reduce((a, b) => a + b.f, 0) / aylar.length, sicakMevsim = ad === 'Yaz'
  const yon = ort > 0 ? sicakMevsim ? 'sıcak' : 'ılık' : sicakMevsim ? 'serin' : 'soğuk'
  $('mbaslik').textContent = Math.abs(ort) < .5 ? `${ad} normale yakın geçebilir` : `${ad} normalden ${yon} geçebilir`
  // Kar yorumu yalnız aralık, ocak ve şubat toplamından; normali çok az olan yerde yorum yok
  const karli = aylar.filter(a => [11, 0, 1].includes(a.ay)), kt = karli.reduce((t, a) => t + a.karNormal, 0), ko = kt > 5 ? 100 * karli.reduce((t, a) => t + a.karFark, 0) / kt : null
  $('mozet').textContent = `Önümüzdeki üç ay ortalamada normalden ${nf(Math.abs(ort), 1)}° ${ort > 0 ? sicakMevsim ? 'sıcak' : 'ılık' : sicakMevsim ? 'serin' : 'soğuk'} görünüyor.` + (ko == null ? '' : ko <= -15 ? ' Bölgede kar normalden az olabilir.' : ko >= 15 ? ' Bölgede kar normalden fazla olabilir.' : ' Bölgede kar normale yakın olabilir.')
  $('aylar').innerHTML = aylar.map(a => {
    const cok = a.sicak * 2 >= a.n, k = Math.round(10 * (cok ? a.sicak : a.n - a.sicak) / a.n), soz = `10 senaryodan ${k} tanesi normalden ${cok ? 'sıcak' : 'soğuk'}`
    return `<div class="ay"><h4>${buyut(AY(a.ay))}</h4><p class="fark">${isi(a.f, a.ay)}</p><p class="soluk">Ortalama ${nf(a.ort, 1)}°, normali ${nf(a.ort - a.f, 1)}°<br>${yagisSoz(a.yagis)}</p>
      ${a.n ? `<div class="noktalar" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<i class="${i < k ? cok ? 'sicak' : 'soguk' : ''}"></i>`).join('')}</div><p class="soluk">${soz}</p>` : ''}</div>`
  }).join('')
  const w = s.weekly, kisa = t => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', timeZone: 'UTC' })
  const h = w.time.map((t, i) => ({ t: Date.parse(t + 'T00:00Z'), o: w.temperature_2m_mean[i], f: w.temperature_2m_anomaly[i] })).filter(x => x.o != null && x.f != null && x.t > Date.parse(bugun + 'T00:00Z')).slice(0, 5)
  $('haftalar').innerHTML = h.map(x => `<li><span>${kisa(x.t)} – ${kisa(x.t + 6 * 864e5)}</span><b>${nf(x.o)}°</b><span class="soluk">${isi(x.f, new Date(x.t).getUTCMonth())}</span></li>`).join('')
  $('haftakutu').hidden = !h.length
}

/* ---------- internetsiz kullanım ----------
   Son beş yerin tahmini cihazda saklanır. Bağlantı yoksa yaşı yazılarak gösterilir, 72 saatten eskisi gösterilmez. */
const anahtar = y => `${y.enlem.toFixed(2)},${y.boylam.toFixed(2)}`
function tahminSakla(y, h) { const l = oku('sontahmin', []).filter(x => x.k !== anahtar(y)); l.unshift({ k: anahtar(y), an: Date.now(), h }); yaz('sontahmin', l.slice(0, 5)) }
// Eski tahmini şimdiki saate kaydırır: geçmiş günler atılır, "şu an" değerleri saatlik tahminden alınır
export function eskiyiKaydir(h, m) {
  const s = new Date(m + 108e5).toISOString().slice(0, 13) + ':00', g = h.daily.time.indexOf(s.slice(0, 10)), i = h.hourly.time.indexOf(s); if (g < 0 || i < 0 || h.daily.time.length - g < 7) return null
  const kes = (o, n) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.slice(n)])), c = { ...h.current, time: s }
  for (const k of Object.keys(c)) if (k !== 'time' && h.hourly[k]) c[k] = h.hourly[k][i]
  return { ...h, current: c, daily: kes(h.daily, g), hourly: kes(h.hourly, g * 24) }
}
function sakliTahmin(y) { const x = oku('sontahmin', []).find(x => x.k === anahtar(y)); if (!x || Date.now() - x.an > 2592e5) return null; const h = eskiyiKaydir(x.h, Date.now()); return h && { h, saat: (Date.now() - x.an) / 36e5 } }

/* ---------- yükleme ---------- */
export async function havaAc(y) {
  const no = ++istek; hava = karne = null; fark = []; sesDur(); $('sesnot').textContent = ''; $('gunler').innerHTML = ''; $('gnotalt').textContent = ''; $('dugmeler').hidden = $('gnot').hidden = true; $('ozetic').hidden = true
  $('bugun').hidden = false; $('hyer').textContent = y.ad; $('simdi').innerHTML = $('kisa').innerHTML = ''; $('hcumle').textContent = ''; $('hdurum').textContent = 'Hava durumu yükleniyor…'; $('guncel').textContent = ''
  for (const k of ['saatkart', 'onerikart', 'ayrintikart', 'hafta', 'mevsimkart', 'uyum', 'uyarikart']) $(k).hidden = true
  const konum = { latitude: y.enlem, longitude: y.boylam, timezone: 'Europe/Istanbul', ...(y.yukseklik != null && { elevation: y.yukseklik }) }
  const sor = (kok, ek) => getir(kok + '?' + new URLSearchParams({ ...konum, ...ek }))
  // Aylar tek modelden (SEAS5) alınmalı: varsayılan ayar günlük senaryolara başka model karıştırıyor ve sayım aylık ortalamayla çelişiyor
  const kok = 'https://seasonal-api.open-meteo.com/v1/seasonal'
  const mevsim = Promise.all([
    sor(kok, { models: 'ecmwf_seas5', daily: 'temperature_2m_mean', forecast_days: 120, monthly: 'temperature_2m_mean,temperature_2m_anomaly,precipitation_mean,precipitation_anomaly,snowfall_mean,snowfall_anomaly' }),
    sor(kok, { weekly: 'temperature_2m_mean,temperature_2m_anomaly' }).catch(() => null)
  ]).then(([s, w]) => ({ ...s, weekly: w?.weekly ?? { time: [] } })).catch(() => null)
  const hk = sor('https://air-quality-api.open-meteo.com/v1/air-quality', { current: 'european_aqi' }).catch(() => null), deniz = sor('https://marine-api.open-meteo.com/v1/marine', { current: 'sea_surface_temperature', daily: 'wave_height_max', forecast_days: 7, cell_selection: 'sea' }).catch(() => null)
  const kokH = 'https://api.open-meteo.com/v1/forecast', uyum = sor(kokH, { models: 'ecmwf_ifs025,gfs_seamless,icon_seamless', daily: 'temperature_2m_max', forecast_days: 7 }).catch(() => null)
  try {
    let eski = null
    const h = await sor(kokH, { forecast_days: 14, current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,is_day,wind_speed_10m,wind_direction_10m,snow_depth', hourly: 'temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m,wind_direction_10m,is_day,visibility,relative_humidity_2m,wind_gusts_10m,uv_index,snowfall,soil_temperature_6cm,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high', daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_gusts_10m_max,sunrise,sunset,uv_index_max,precipitation_sum,et0_fao_evapotranspiration' }).then(h => { tahminSakla(y, h); return h }).catch(e => { eski = sakliTahmin(y); if (!eski) throw e; return eski.h })
    if (no !== istek) return
    hava = h; const c = h.current, [tur, ad] = kodla(c.weather_code)
    const sahne = tur === 'kar' || (c.is_day && c.temperature_2m <= 1 && kodla(h.daily.weather_code[0])[0] === 'kar') ? 'kar' : islak(tur) ? 'yagmur' : !c.is_day ? 'gece' : tur === 'bulutlu' || tur === 'sis' ? 'bulutlu' : 'acik'
    sahneKur(y.bolge, sahne, !!c.is_day, c.snow_depth >= .03); kisaCiz(h)
    $('simdi').innerHTML = `<span class="derece">${nf(c.temperature_2m)}°</span>${simge(tur, !!c.is_day, 92)}<p><b>${ad}</b>Hissedilen ${nf(c.apparent_temperature)}°</p>`
    $('hdurum').textContent = eski ? `${navigator.onLine ? 'Güncel tahmin alınamadı' : 'İnternet bağlantısı yok'}. ${eski.saat < 1 ? 'Son bir saat içinde' : `${nf(eski.saat)} saat önce`} alınan tahmin gösteriliyor.` : ''; $('bugun').classList.toggle('eski', !!eski); $('hcumle').textContent = ozetCumle(h.daily); $('ozetic').hidden = $('ozetac').getAttribute('aria-expanded') !== 'true'; $('guncel').textContent = `Saat ${c.time.slice(11, 16).replace(':', '.')}`
    for (const k of ['saatkart', 'onerikart', 'hafta']) $(k).hidden = false
    saatlikCiz(); oneriCiz(h); haftaCiz(); uyariCiz(h); haftaSonuCiz(h); bahceCiz(h); sporCiz(h); gokyuzuCiz(h); $('dugmeler').hidden = false; dispatchEvent(new CustomEvent('hava', { detail: { h, y } }))
    uyum.then(m => { if (m && no === istek) uyumCiz(m) })
    const [a, b] = await Promise.all([hk, deniz]); if (no !== istek) return
    if (a?.current?.european_aqi > 60) kisaCiz(h, a.current.european_aqi)
    $('ayrintikart').hidden = false; ayrintiCiz(h, a, b, y); denizCiz(h, b, y)
  } catch (e) { console.error(e); if (no === istek && !hava) $('hdurum').textContent = 'Hava durumu şu an alınamadı. Biraz sonra yeniden denenebilir.' }
  const s = await mevsim; if (no !== istek) return
  $('mevsimkart').hidden = false; $('micerik').hidden = !s; $('mhata').hidden = !!s
  try { if (s) mevsimCiz(s, new Date(Date.now() + 108e5).toISOString().slice(0, 10)) } catch { $('micerik').hidden = true; $('mhata').hidden = false }
}
