// Yol havası, spor saati, gökyüzü, geçmişte bugün, paylaşım kartı, sesli okuma ve yazı boyu
import { $, kac, getir, uzaklik, oku, yaz } from './ortak.js'
import { nf, gunAdi, kodla, simge, islak, ikonYolu, guvenNotu, SEVIYE, bolgeAdi } from './hava.js'

const buyut = s => s[0].toLocaleUpperCase('tr') + s.slice(1)
const isaretli = (d, ad, soz, alt) => `<li><i class="isaret d${d}" aria-hidden="true"></i><div><span class="soluk">${ad}</span><b>${soz}</b><span class="soluk">${alt}</span></div></li>`
// Türkiye saati, "2026-12-29T18:00" biçiminde. Hesaplar bu biçimin UTC sayılmasıyla yapılır
const ms = t => Date.parse(t.length > 10 ? t + ':00Z' : t + 'T00:00Z'), yazi = m => new Date(m).toISOString().slice(0, 16), simdiTR = () => Date.now() + 108e5
const gunSoz = t => { const f = Math.round((ms(t.slice(0, 10)) - ms(yazi(simdiTR()).slice(0, 10))) / 864e5); return f === 0 ? 'Bugün' : f === 1 ? 'Yarın' : buyut(gunAdi(t.slice(0, 10))) }
const saatSoz = t => t.slice(11, 16).replace(':', '.')
const ort = l => l.reduce((a, b) => a + b, 0) / l.length

/* ---------- yol havası ---------- */
let yolYer = null, yolYerler = [], yolNo = 0
export function yolHazirla(yerler, yer) {
  yolYerler = yerler
  const s = $('yolnereye'), eski = s.value, iller = yerler.filter(y => !y[1]).sort((a, b) => a[0].localeCompare(b[0], 'tr'))
  const kayit = oku('kayitli', []).filter(k => uzaklik(k.enlem, k.boylam, yer.enlem, yer.boylam) > 15), uzak = iller.filter(y => uzaklik(y[2], y[3], yer.enlem, yer.boylam) > 15)
  const sec = (ad, e, b) => `<option value="${e},${b}">${kac(ad)}</option>`
  s.innerHTML = (kayit.length ? `<optgroup label="Kayıtlı şehirler">${kayit.map(k => sec(k.ad, k.enlem, k.boylam)).join('')}</optgroup>` : '') + `<optgroup label="İller">${uzak.map(y => sec(y[0], y[2], y[3])).join('')}</optgroup>`
  const v = ad => { const y = uzak.find(y => y[0] === ad); return y && `${y[2]},${y[3]}` }
  s.value = eski && [...s.options].some(o => o.value === eski) ? eski : v('Ankara') ?? v('İstanbul')
  const z = $('yolzaman'), ez = z.value, ilk = Math.ceil((simdiTR() + 18e5) / 108e5) * 108e5
  z.innerHTML = '<option value="0">Şimdi</option>' + Array.from({ length: 16 }, (_, i) => yazi(ilk + i * 108e5)).map(t => `<option value="${t}">${gunSoz(t)} ${saatSoz(t)}</option>`).join('')
  if ([...z.options].some(o => o.value === ez)) z.value = ez
  $('yolnereden').textContent = yer.ad
  if (yolYer !== yer) { yolYer = yer; yolNo++; $('yolsonuc').innerHTML = '' }
}
$('yolbak').onclick = yolCiz
$('yolnereye').onchange = $('yolzaman').onchange = () => { if ($('yolsonuc').innerHTML) yolCiz() }
const yollar = {}
// Karayolu OSRM'den gelir. Yanıt vermezse kuş uçuşu çizgi kullanılır ve bu yazılır
async function rota(a, b) {
  const k = [a, b].join(';'); if (yollar[k]) return yollar[k]
  try {
    const r = (await getir(`https://router.project-osrm.org/route/v1/driving/${k}?overview=simplified&geometries=geojson`, 9000)).routes[0]
    return yollar[k] = { km: r.distance / 1000, saat: r.duration / 3600, n: r.geometry.coordinates }
  } catch {
    const [x, y] = a.split(',').map(Number), [z, t] = b.split(',').map(Number), km = uzaklik(y, x, t, z) * 1.3
    return { km, saat: km / 75, tahmini: true, n: Array.from({ length: 21 }, (_, i) => [x + (z - x) * i / 20, y + (t - y) * i / 20]) }
  }
}
// Yolu eşit aralıklı noktalara böler
function bolustur({ n, km }) {
  const t = [0]; for (let i = 1; i < n.length; i++) t.push(t[i - 1] + uzaklik(n[i - 1][1], n[i - 1][0], n[i][1], n[i][0]))
  const adet = Math.max(3, Math.min(10, Math.round(km / 80) + 1))
  return Array.from({ length: adet }, (_, k) => { const o = k / (adet - 1), h = o * t.at(-1), i = Math.max(1, t.findIndex(v => v >= h - 1e-6)), p = (h - t[i - 1]) / (t[i] - t[i - 1] || 1); return { o, b: n[i - 1][0] + (n[i][0] - n[i - 1][0]) * p, e: n[i - 1][1] + (n[i][1] - n[i - 1][1]) * p } })
}
export function yolDurumu(H, i) {
  const k = H.weather_code[i], t = H.temperature_2m[i], y = H.precipitation[i], son = H.precipitation.slice(Math.max(0, i - 6), i + 1).reduce((a, v) => a + (v ?? 0), 0)
  if ([56, 57, 66, 67].includes(k)) return [3, 'Buzlanan yağmur', 'buzlanan yağmur bekleniyor']
  if (kodla(k)[0] === 'kar') return [3, H.snowfall[i] >= 1 ? 'Yoğun kar' : 'Kar yağışı', 'kar bekleniyor']
  if (t <= 1 && son >= .2) return [3, 'Buzlanma olabilir', 'buzlanma olabilir']
  if (k === 45 || k === 48 || H.visibility[i] < 1000) return [2, 'Sis', 'sis olabilir']
  if (y >= 3 || k >= 95) return [3, k >= 95 ? 'Gök gürültülü yağış' : 'Kuvvetli yağmur', 'kuvvetli yağış bekleniyor']
  if (H.wind_gusts_10m[i] >= 60) return [2, 'Kuvvetli rüzgâr', 'kuvvetli rüzgâr bekleniyor']
  if (y >= .1) return [2, 'Yağmur, yol ıslak', 'yağmur bekleniyor']
  return [1, 'Sorun görünmüyor', '']
}
async function yolCiz() {
  const no = ++yolNo, K = $('yolsonuc'), yer = yolYer, [e, b] = $('yolnereye').value.split(','), ad = $('yolnereye').selectedOptions[0].textContent, bas = $('yolzaman').value === '0' ? simdiTR() : ms($('yolzaman').value)
  K.innerHTML = '<p class="soluk">Yol boyunca havaya bakılıyor…</p>'
  try {
    const r = await rota(`${yer.boylam},${yer.enlem}`, `${b},${e}`), l = bolustur(r)
    const v = await getir('https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({ latitude: l.map(p => p.e.toFixed(3)).join(), longitude: l.map(p => p.b.toFixed(3)).join(), hourly: 'temperature_2m,precipitation,snowfall,weather_code,wind_gusts_10m,visibility,is_day', past_days: 1, forecast_days: 5, timezone: 'Europe/Istanbul' }))
    if (no !== yolNo) return
    const d = l.map((p, j) => {
      const H = v[j].hourly, t = bas + p.o * r.saat * 36e5, i = H.time.indexOf(yazi(Math.round(t / 36e5) * 36e5)), y = yolYerler.map(y => [y[0], uzaklik(p.e, p.b, y[2], y[3])]).sort((a, b) => a[1] - b[1])[0][0]
      return { ad: j === 0 ? yer.ad : j === l.length - 1 ? ad : `${y} çevresi`, t: yazi(t), H, i, s: yolDurumu(H, i) }
    })
    const kotu = d.filter(x => x.s[0] === 3), orta = d.filter(x => x.s[0] === 2), ilk = kotu[0] ?? orta[0], sa = Math.floor(r.saat), dk = Math.round((r.saat - sa) * 6) * 10
    const soz = !ilk ? 'Yol boyunca önemli bir sorun görünmüyor.' : `${kotu.length ? 'Yolda dikkat gerekiyor.' : 'Yol genel olarak uygun.'} ${ilk.ad.replace(/ çevresi$/, '')} yakınında ${ilk.s[2]}.`
    K.innerHTML = `<p class="giriscumle">${kac(soz)}</p><p class="soluk">Yaklaşık ${nf(r.km)} km, molasız ${dk === 60 ? sa + 1 : sa} saat${dk && dk < 60 ? ` ${dk} dakika` : ''}.${r.tahmini ? ' Yol bilgisi alınamadı, kuş uçuşu hesaplandı.' : ''}</p>
      <ol class="yol">${d.map((x, j) => `<li><span class="yolsaat">${!j || x.t.slice(0, 10) !== d[j - 1].t.slice(0, 10) ? `<small>${gunSoz(x.t)}</small>` : ''}${saatSoz(x.t)}</span>${simge(kodla(x.H.weather_code[x.i])[0], !!x.H.is_day[x.i], 44)}<span><b>${kac(x.ad)}</b><small><i class="isaret d${x.s[0]}" aria-hidden="true"></i>${x.s[1]}</small></span><b class="yolisi">${nf(x.H.temperature_2m[x.i])}°</b></li>`).join('')}</ol>`
  } catch (h) { console.warn(h); if (no === yolNo) K.innerHTML = '<p class="soluk">Yol havası şu an alınamadı. Biraz sonra yeniden denenebilir.</p>' }
}

/* ---------- spor ve yürüyüş saati ---------- */
const SPOR = [['Yürüyüş', 18, 20], ['Koşu', 11, 20], ['Bisiklet', 19, 14]]
export function sporCiz(h) {
  const H = h.hourly, simdi = h.current.time, son = yazi(ms(simdi.slice(0, 10)) + 2 * 864e5)
  const l = H.time.map((t, i) => ({ t, i, sa: +t.slice(11, 13) })).filter(x => x.t > simdi && x.t < son && x.sa >= 7 && x.sa <= 20)
  $('sporliste').innerHTML = SPOR.map(([ad, ideal, ruz]) => {
    const p = i => Math.abs(H.apparent_temperature[i] - ideal) + H.precipitation_probability[i] / 6 + Math.max(0, H.wind_speed_10m[i] - ruz) + (H.is_day[i] ? 0 : 6)
    const c = l.filter(x => [0, 1].every(k => H.precipitation_probability[x.i + k] < 45 && H.precipitation[x.i + k] < .2 && H.wind_gusts_10m[x.i + k] < 55) && H.apparent_temperature[x.i] > -8 && H.apparent_temperature[x.i] < 36).map(x => ({ x, p: (p(x.i) + p(x.i + 1)) / 2 })).sort((a, b) => a.p - b.p)[0]
    if (!c) return isaretli(3, ad, 'Uygun saat görünmüyor', 'Bugün ve yarın yağış, rüzgâr ya da sıcaklık elverişli değil.')
    const i = c.x.i, t = H.apparent_temperature[i]
    return isaretli(c.p > 14 ? 2 : 1, ad, `${gunSoz(c.x.t)} ${c.x.sa}.00 – ${c.x.sa + 2}.00`, `Hissedilen ${nf(t)}°, rüzgâr ${nf(H.wind_speed_10m[i])} km/sa.${t < 5 ? ' Kalın kıyafet gerekir.' : t > 28 ? ' Bol su gerekir.' : ''}`)
  }).join('')
}

/* ---------- gün batımı ve yıldızlar ---------- */
export function ay(m) {
  const p = (((m - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % 29.530588 + 29.530588) % 29.530588 / 29.530588
  return { p, isik: (1 - Math.cos(2 * Math.PI * p)) / 2, ad: p < .03 || p > .97 ? 'Yeni ay' : p < .22 ? 'Büyüyen hilal' : p < .28 ? 'İlk dördün' : p < .47 ? 'Büyüyen ay' : p < .53 ? 'Dolunay' : p < .72 ? 'Küçülen ay' : p < .78 ? 'Son dördün' : 'Küçülen hilal' }
}
// Her yıl yaklaşık aynı gecelerde görülen, çıplak gözle izlenebilen göktaşı yağmurları
const YAGMUR = [['Quadrantid', 0, 3], ['Lirid', 3, 22], ['Eta Aquarid', 4, 5], ['Perseid', 7, 12], ['Orionid', 9, 21], ['Leonid', 10, 17], ['Geminid', 11, 13]]
export function gokyuzuCiz(h) {
  const H = h.hourly, d = h.daily, simdi = h.current.time, g = simdi < d.sunset[0] ? 0 : 1, b = d.sunset[g], i = H.time.indexOf(b.slice(0, 13) + ':00'), iki = k => ort([H[k][i], H[k][i + 1]]), alt = iki('cloud_cover_low'), ust = Math.max(iki('cloud_cover_mid'), iki('cloud_cover_high')), yag = H.precipitation_probability[i], o = []
  const s = alt > 60 || yag >= 60 ? [3, 'Bulut kapatabilir', 'Alçak bulutlar ufku örtebilir.'] : alt <= 35 && ust >= 25 && ust <= 85 ? [1, 'Renkli olabilir', 'Yüksek bulutlar ışığı yansıtıp gökyüzünü boyayabilir.'] : alt <= 35 && ust < 25 ? [1, 'Açık ve sade', 'Güneş net görünür, renkler daha yumuşak olur.'] : [2, 'Şansa kalmış', 'Bulutların arasından ışık sızabilir.']
  o.push(isaretli(s[0], `Gün batımı, ${gunSoz(b).toLocaleLowerCase('tr')} ${saatSoz(b)}`, s[1], s[2]))
  // Gece: gün batımından bir buçuk saat sonra başlayan altı saat. Gece yarısından sonra gelinirse sıradaki geceye bakılır
  const gg = simdi < d.sunrise[0] || simdi < d.sunset[0] || +simdi.slice(11, 13) < 23 ? 0 : 1, j = H.time.indexOf(d.sunset[gg].slice(0, 13) + ':00') + 2, bul = ort(H.cloud_cover.slice(j, j + 6)), a = ay(ms(d.sunset[gg]) - 108e5 + 144e5)
  o.push(isaretli(bul < 30 ? 1 : bul < 65 ? 2 : 3, `Yıldızlar, ${gg ? 'yarın gece' : 'bu gece'}`, bul < 30 ? 'Güzel görünür' : bul < 65 ? 'Ara ara görünür' : 'Bulut kapatır', `Gökyüzünün yaklaşık %${nf(bul)} kadarı bulutlu.${bul < 65 && a.isik > .7 ? ' Ay parlak, sönük yıldızlar zor seçilir.' : ''}`))
  o.push(isaretli(1, 'Ay', a.ad, `Yüzünün %${nf(a.isik * 100)} kadarı aydınlık.`))
  const bg = ms(simdi.slice(0, 10)), y = new Date(bg).getUTCFullYear(), m = YAGMUR.flatMap(([ad, ayi, gun]) => [y, y + 1].map(yy => ({ ad, t: Date.UTC(yy, ayi, gun) }))).filter(x => x.t >= bg).sort((a, b) => a.t - b.t)[0], kalan = Math.round((m.t - bg) / 864e5)
  o.push(isaretli(kalan <= 7 ? 1 : 2, 'Sıradaki göktaşı yağmuru', `${m.ad}, ${new Date(m.t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC' })}`, kalan === 0 ? 'En yoğun gecesi bu gece.' : `En yoğun gecesine ${kalan} gün var. Şehir ışıklarından uzakta daha iyi görülür.`))
  $('gokliste').innerHTML = o.join('')
}

/* ---------- geçmişte bugün ---------- */
let gNo = 0
export async function gecmisAc(yer, h) {
  const no = ++gNo, bugun = h.current.time.slice(0, 10), yil = +bugun.slice(0, 4), ag = bugun.slice(5) === '02-29' ? '02-28' : bugun.slice(5), N = 30
  const gun = new Date(ms(bugun)).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC' })
  $('gecbaslik').textContent = `Geçmiş yıllarda ${gun}`; $('gecozet').textContent = 'Eski kayıtlara bakılıyor…'; $('gecicerik').innerHTML = ''
  try {
    const t = Array.from({ length: N }, (_, i) => `${yil - N + i}-${ag}`).join(), tek = v => Array(N).fill(v).join(), ad = `gecmis2:${yer.enlem.toFixed(2)},${yer.boylam.toFixed(2)}:${ag}`; let v = null
    try { v = JSON.parse(sessionStorage.getItem(ad)) } catch { }
    if (!v) { v = (await getir('https://archive-api.open-meteo.com/v1/archive?' + new URLSearchParams({ latitude: tek(yer.enlem), longitude: tek(yer.boylam), start_date: t, end_date: t, daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum', models: 'era5_seamless', timezone: 'Europe/Istanbul' }))).map((x, i) => ({ y: yil - N + i, b: x.daily.temperature_2m_max[0], a: x.daily.temperature_2m_min[0], r: x.daily.precipitation_sum[0], k: x.daily.snowfall_sum[0] })).filter(x => x.b != null); try { sessionStorage.setItem(ad, JSON.stringify(v)) } catch { } }
    if (no !== gNo) return
    const sic = v.reduce((a, x) => x.b > a.b ? x : a), sog = v.reduce((a, x) => x.a < a.a ? x : a), o = ort(v.map(x => x.b)), bu = h.daily.temperature_2m_max[0], f = bu - o, yg = v.filter(x => x.r >= 1).length, kr = v.filter(x => x.k >= .5).length
    $('gecozet').textContent = `Bugünün en yükseği ${nf(bu)}°. Son ${v.length} yılın ortalaması ${nf(o)}°, yani bugün ${Math.abs(f) < 1.5 ? 'alışılmış bir gün' : `alışılandan ${nf(Math.abs(f))}° daha ${f > 0 ? 'sıcak' : 'soğuk'}`}.`
    const W = 720, Yk = 210, mn = Math.floor(Math.min(bu, ...v.map(x => x.b)) - 2), mx = Math.ceil(Math.max(bu, ...v.map(x => x.b)) + 3), X = i => 34 + (W - 74) * i / v.length, Y = t => 16 + (Yk - 46) * (mx - t) / (mx - mn)
    const nokta = (x, i) => `<circle cx="${X(i)}" cy="${Y(x.b)}" r="6" fill="var(${x.b >= o ? '--sicak' : '--soguk'})"><title>${x.y}: en yüksek ${nf(x.b)}°, en düşük ${nf(x.a)}°</title></circle>${x === sic ? `<text x="${X(i)}" y="${Y(x.b) - 12}" text-anchor="middle" class="guclu">${nf(x.b)}°</text>` : ''}`
    $('gecicerik').innerHTML = `<div class="kaydir" tabindex="0" role="group" aria-label="Son ${v.length} yılda ${gun} gününün en yüksek sıcaklığı"><svg viewBox="0 0 ${W} ${Yk}" class="gecgrafik" aria-hidden="true"><line x1="24" x2="${W - 10}" y1="${Y(o)}" y2="${Y(o)}" stroke="var(--eksen)" stroke-dasharray="5 5"/>${v.map(nokta).join('')}<circle cx="${X(v.length)}" cy="${Y(bu)}" r="8" fill="var(--vurgu)" stroke="var(--kart)" stroke-width="2"/><text x="${X(v.length)}" y="${Y(bu) - 15}" text-anchor="middle" class="guclu">Bugün</text>${v.map((x, i) => i % 5 ? '' : `<text x="${X(i)}" y="${Yk - 6}" text-anchor="middle">${x.y}</text>`).join('')}</svg></div>
      <ul class="yasam">${isaretli(2, 'En sıcak', `${sic.y}, ${nf(sic.b)}°`, 'Bu tarihte görülen en yüksek değer.')}${isaretli(2, 'En soğuk', `${sog.y}, ${nf(sog.a)}°`, 'Bu tarihte görülen en düşük değer.')}${isaretli(1, 'Yağış', `${v.length} yılın ${yg} tanesinde`, kr ? `${kr} tanesinde kar yağmış.` : 'Kar kaydı yok.')}</ul>
      <details><summary>Tablo olarak gör</summary><div class="tablo"><table><thead><tr><th scope="col">Yıl</th><th scope="col">En yüksek</th><th scope="col">En düşük</th><th scope="col">Yağış</th></tr></thead><tbody>${[...v].reverse().map(x => `<tr><th scope="row">${x.y}</th><td>${nf(x.b)}°</td><td>${nf(x.a)}°</td><td>${nf(x.r, 1)} mm</td></tr>`).join('')}</tbody></table></div></details>`
    const k = $('gecicerik').querySelector('.kaydir'); k.scrollLeft = k.scrollWidth // telefonda bugüne yakın yıllar görünsün
  } catch (e) { console.warn(e); if (no === gNo) $('gecozet').textContent = 'Eski kayıtlar şu an alınamadı. Biraz sonra yeniden denenebilir.' }
}

/* ---------- paylaşım kartı ---------- */
const resim = src => new Promise((r, k) => { const i = new Image; i.onload = () => r(i); i.onerror = k; i.src = src })
let kart = null
export async function kartYap(h, y) {
  const c = document.createElement('canvas'), W = c.width = 1080, Yk = c.height = 1350, x = c.getContext('2d'), n = h.current, [tur, ad] = kodla(n.weather_code), d = h.daily
  const [m, ik, ...gi] = await Promise.all([resim($('manzara').src), resim(ikonYolu(tur, !!n.is_day)), ...[1, 2, 3].map(i => resim(ikonYolu(kodla(d.weather_code[i])[0]))), document.fonts.load('700 40px Figtree', 'ğİ'), document.fonts.load('500 40px Figtree', 'aş')])
  const o = Math.max(W / m.width, Yk / m.height); x.drawImage(m, (W - m.width * o) * .86, (Yk - m.height * o) / 2, m.width * o, m.height * o)
  if (!n.is_day && !m.src.includes('gece')) { x.fillStyle = 'rgb(8 22 62/.5)'; x.fillRect(0, 0, W, Yk) }
  x.save(); x.shadowColor = 'rgb(10 30 60/.3)'; x.shadowBlur = 50; x.fillStyle = 'rgb(255 255 255/.86)'; x.beginPath(); x.roundRect(60, 60, 960, 730, 56); x.fill(); x.restore()
  const yz = (s, a, b, boy, kal = 500, renk = '#0f1c26', hiza = 'left', en) => { x.fillStyle = renk; x.textAlign = hiza; do x.font = `${kal} ${boy}px Figtree, sans-serif`; while (en && x.measureText(s).width > en && (boy -= 2) > 20); x.fillText(s, a, b) }
  yz(bolgeAdi(y.bolge), 116, 146, 36, 650, '#0d4fa3'); yz(y.ad, 116, 222, 78, 780, undefined, 'left', 840)
  yz(`${nf(n.temperature_2m)}°`, 106, 440, 220, 750); x.drawImage(ik, 470, 262, 190, 190); yz(ad, 686, 350, 48, 700, undefined, 'left', 300); yz(`Hissedilen ${nf(n.apparent_temperature)}°`, 686, 404, 36, 500, '#36474f')
  ;[1, 2, 3].forEach((i, k) => { const a = 116 + k * 290; x.fillStyle = 'rgb(255 255 255/.75)'; x.beginPath(); x.roundRect(a, 494, 268, 176, 30); x.fill(); yz(i === 1 ? 'Yarın' : buyut(gunAdi(d.time[i])), a + 22, 542, 32, 650); x.drawImage(gi[k], a + 16, 560, 92, 92); yz(`${nf(d.temperature_2m_max[i])}°`, a + 122, 606, 46, 750); yz(`${nf(d.temperature_2m_min[i])}°`, a + 122, 648, 34, 500, '#36474f') })
  const g = guvenNotu(1); yz(g ? `Yarının tahminine güven: ${SEVIYE[g.s].toLocaleLowerCase('tr')}` : `${new Date(ms(n.time.slice(0, 10))).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC' })}`, 116, 742, 36, 600)
  x.fillStyle = 'rgb(255 255 255/.86)'; x.beginPath(); x.roundRect(60, 1236, 300, 74, 37); x.fill(); yz('Havadar', 210, 1287, 42, 800, undefined, 'center')
  return new Promise(r => c.toBlob(r, 'image/jpeg', .9))
}
export async function paylasAc(h, y) {
  const D = $('paylaspencere'); $('paylasdurum').textContent = 'Kart hazırlanıyor…'; $('paylasresim').hidden = true; $('paylasgonder').hidden = true; $('paylasindir').hidden = true; D.showModal()
  try {
    const b = await kartYap(h, y); if (kart) URL.revokeObjectURL(kart); kart = URL.createObjectURL(b)
    const f = new File([b], 'havadar.jpg', { type: 'image/jpeg' }), v = { files: [f], text: `${y.ad} hava durumu\n${location.href}` }
    $('paylasresim').src = kart; $('paylasresim').alt = `${y.ad} hava durumu kartı`; $('paylasresim').hidden = false; $('paylasindir').href = kart; $('paylasindir').hidden = false; $('paylasdurum').textContent = ''
    if (navigator.canShare?.(v)) { $('paylasgonder').hidden = false; $('paylasgonder').onclick = () => navigator.share(v).catch(() => { }) }
  } catch (e) { console.warn(e); $('paylasdurum').textContent = 'Kart hazırlanamadı. Biraz sonra yeniden denenebilir.' }
}
$('paylaskapat').onclick = () => $('paylaspencere').close()
$('paylaspencere').onclick = e => { if (e.target === $('paylaspencere')) e.target.close() }

/* ---------- sesli okuma ---------- */
const S = window.speechSynthesis
const sesler = () => new Promise(r => { const l = S.getVoices(); if (l.length) return r(l); const bit = () => r(S.getVoices()); S.addEventListener('voiceschanged', bit, { once: true }); setTimeout(bit, 1200) })
export const okunus = s => s.replace(/(\d\d)\.(\d\d)/g, (_, a, b) => `saat ${+a}${+b ? ` ${+b}` : ''}`).replace(/-(\d+)°/g, 'eksi $1 derece').replace(/°/g, ' derece').replace(/%(\d+)/g, 'yüzde $1')
export function sesDur() { S?.cancel(); $('dinle').setAttribute('aria-pressed', 'false'); $('dinle').textContent = 'Dinle' }
export async function sesOku(metin) {
  if (!S) return $('sesnot').textContent = 'Bu tarayıcı sesli okumayı desteklemiyor.'
  if ($('dinle').getAttribute('aria-pressed') === 'true') return sesDur()
  $('sesnot').textContent = ''; const v = (await sesler()).find(v => /^tr/i.test(v.lang))
  if (!v) return $('sesnot').textContent = 'Bu cihazda Türkçe ses yok. Cihaz ayarlarından Türkçe konuşma sesi eklenebilir.'
  const u = new SpeechSynthesisUtterance(okunus(metin)); u.lang = 'tr-TR'; u.voice = v; u.rate = .95; u.onend = u.onerror = sesDur
  S.cancel(); $('dinle').setAttribute('aria-pressed', 'true'); $('dinle').textContent = 'Durdur'; S.speak(u)
}

/* ---------- yazı boyu ---------- */
const boy = b => { document.documentElement.dataset.yazi = b ? 'buyuk' : ''; $('yaziboy').setAttribute('aria-pressed', b); $('yaziboy').title = b ? 'Yazıyı normale döndür' : 'Yazıyı büyüt' }
$('yaziboy').onclick = () => { const b = document.documentElement.dataset.yazi !== 'buyuk'; yaz('buyukyazi', b); boy(b); dispatchEvent(new Event('yaziboy')) }
boy(oku('buyukyazi', false))
