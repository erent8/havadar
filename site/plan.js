// Planla menüsü ve bölümleri: planlarım, tatiller, çay ve fındık, yayla ve kamp, fotoğraf, güneş ve hava
import { $, kac, getir, uzaklik, oku, yaz } from './ortak.js'
import { nf, gunAdi, kodla, simge, islak } from './hava.js'

const GUN = 864e5, SAAT = 36e5, buyut = s => s[0].toLocaleUpperCase('tr') + s.slice(1)
const ms = t => Date.parse(t.length > 10 ? t + ':00Z' : t + 'T00:00Z'), yazi = m => new Date(m).toISOString().slice(0, 16), bugunTR = () => yazi(Date.now() + 3 * SAAT).slice(0, 10)
const gunFark = t => Math.round((ms(t) - ms(bugunTR())) / GUN), tarih = (t, b = 'long') => new Date(ms(t)).toLocaleDateString('tr-TR', { day: 'numeric', month: b, timeZone: 'UTC' })
const gunSoz = t => { const f = gunFark(t); return f === 0 ? 'Bugün' : f === 1 ? 'Yarın' : buyut(gunAdi(t)) }
const isaretli = (d, ad, soz, alt) => `<li><i class="isaret d${d}" aria-hidden="true"></i><div><span class="soluk">${ad}</span><b>${soz}</b><span class="soluk">${alt}</span></div></li>`
const hata = '<p class="soluk">Bilgi şu an alınamadı. Biraz sonra yeniden denenebilir.</p>'

/* ---------- simgeli menü ---------- */
const C = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"'
const MENU = [
  ['plankart', 'Planlarım', 'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4M9 15l2 2 4-4'], ['hskart', 'Hafta sonu', 'M12 21V11M4 11a8 8 0 0 1 16 0zM12 3v1M7 21h10'], ['tatilkart', 'Tatiller', 'M6 21V4M6 5h12l-3 4 3 4H6'],
  ['yolkart', 'Yol havası', 'M8 3L4 21M16 3l4 18M12 4v3M12 11v3M12 18v3'], ['yaylakart', 'Yayla ve kamp', 'M12 4L3 20h18zM12 4l-1.500-2M12 4l1.500-2M12 12l-4 8M12 12l4 8'], ['sporkart', 'Spor saati', 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l3 2M10 2h4'],
  ['caykart', 'Çay ve fındık', 'M5 19C5 9 11 5 20 4c0 9-4 15-13 15M5 21c1-6 5-10 10-12'], ['bahcekart', 'Bahçe', 'M12 21v-9M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 14c0-4 3-6 7-6 0 4-3 6-7 6zM7 21h10'], ['denizkart', 'Deniz', 'M3 9c3-3 6-3 9 0s6 3 9 0M3 15c3-3 6-3 9 0s6 3 9 0'],
  ['kayakkart', 'Kar ve kayak', 'M12 3v18M4 7.500l16 9M20 7.500l-16 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500'], ['gokkart', 'Gökyüzü', 'M20 14A8 8 0 1 1 10 4a6.500 6.500 0 0 0 10 10zM17 3v4M15 5h4'], ['fotokart', 'Fotoğraf', 'M4 8h4l2-3h4l2 3h4v11H4zM12 16.500a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400z'],
  ['guneskart', 'Güneş ve hava', 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M19 5l-1.500 1.500M6.500 17.500L5 19'], ['karsikart', 'Karşılaştır', 'M8 4L4 8l4 4M4 8h13M16 12l4 4-4 4M20 16H7']
]
let acik = null, doldur = () => { }
export const acikBolum = () => acik
export function menuKur(d) {
  doldur = d
  $('pmenu').innerHTML = MENU.map(([k, ad, yol]) => `<button type="button" data-k="${k}"><svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path d="${yol}" ${C}/></svg><span>${ad}</span></button>`).join('')
  $('pmenu').onclick = e => { const k = e.target.closest('[data-k]')?.dataset.k; if (k) bolumSec(k) }
  $('pgeri').onclick = () => { const k = acik; bolumSec(null); $('pmenu').querySelector(`[data-k="${k}"]`)?.focus() }
}
export function bolumSec(k, kaydir = true) {
  acik = k; $('pmenu').hidden = !!k; $('pgeri').hidden = !k
  for (const e of $('p-planla').querySelectorAll('.kart')) e.classList.toggle('secili', e.id === k)
  if (k) doldur(k)
  if (kaydir) $('p-planla').scrollIntoView({ block: 'start' })
}

/* ---------- geçmiş yılların ortalaması ----------
   14 günden uzak tarihler için: aynı günün son 20 yıldaki ERA5 değerleri. */
export async function gecmisGun(yer, t, N = 20) {
  const ag = t.slice(5) === '02-29' ? '02-28' : t.slice(5), ad = `gg:${yer.enlem.toFixed(1)},${yer.boylam.toFixed(1)}:${ag}`; let v = oku(ad, null)
  if (!v) {
    const son = +bugunTR().slice(0, 4) - 1, g = Array.from({ length: N }, (_, i) => `${son - i}-${ag}`).join(), tek = x => Array(N).fill(x).join()
    const l = (await getir('https://archive-api.open-meteo.com/v1/archive?' + new URLSearchParams({ latitude: tek(yer.enlem), longitude: tek(yer.boylam), start_date: g, end_date: g, daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum', models: 'era5_seamless', timezone: 'Europe/Istanbul' }))).map(x => x.daily).filter(d => d.temperature_2m_max[0] != null)
    if (l.length < N / 2) throw Error('geçmiş yok')
    const o = k => l.reduce((a, d) => a + d[k][0], 0) / l.length
    v = { b: o('temperature_2m_max'), a: o('temperature_2m_min'), y: l.filter(d => d.precipitation_sum[0] >= 1).length, n: l.length }; yaz(ad, v)
  }
  return v
}
const gunHava = (d, t) => { const i = d.time.indexOf(t); return i < 0 || d.temperature_2m_max[i] == null ? null : { k: d.weather_code[i], b: d.temperature_2m_max[i], a: d.temperature_2m_min[i], y: d.precipitation_probability_max[i] } }
const havaSatir = (x, i) => x ? `<span class="phava">${simge(kodla(x.k)[0], true, 46)}<b>${nf(x.b)}°</b><small>gece ${nf(x.a)}°${x.y == null ? '' : `, yağış %${nf(x.y)}`}</small></span>` : `<span class="phava" data-g="${i}"><small>Geçmiş yıllara bakılıyor…</small></span>`
const gecYaz = v => `<b>${nf(v.b)}°</b><small>son ${v.n} yılın ortalaması, ${v.y ? `${v.y} yılında yağış olmuş` : 'hiç yağış olmamış'}</small>`
const kalan = t => { const f = gunFark(t); return f === 0 ? 'bugün' : f === 1 ? 'yarın' : `${f} gün kaldı` }
async function gecmisDoldur(kutu, l) { // sırayla sorulur, açık servis yorulmasın
  for (const e of kutu.querySelectorAll('[data-g]')) { const x = l[e.dataset.g]; try { e.innerHTML = gecYaz(await gecmisGun(x.yer, x.t)) } catch { e.innerHTML = '<small>Geçmiş bilgisi alınamadı.</small>' } }
}

/* ---------- planlarım: yalnız bu cihazda saklanır ---------- */
let planYerler = []
const planlar = () => oku('planlar', []).filter(p => p?.t >= bugunTR()).sort((a, b) => a.t.localeCompare(b.t))
async function planHavasi(l, h, yer) {
  const uzak = l.filter(p => gunFark(p.t) < 14 && uzaklik(p.yer.enlem, p.yer.boylam, yer.enlem, yer.boylam) > 2), v = new Map
  if (uzak.length) { const r = [].concat(await getir('https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({ latitude: uzak.map(p => p.yer.enlem).join(), longitude: uzak.map(p => p.yer.boylam).join(), daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max', forecast_days: 14, timezone: 'Europe/Istanbul' }))); uzak.forEach((p, i) => v.set(p, r[i].daily)) }
  return p => gunFark(p.t) < 14 ? gunHava(v.get(p) ?? h.daily, p.t) : null
}
let pNo = 0
export async function planCiz(yerler, h, yer) {
  planYerler = yerler; const no = ++pNo, s = $('planyer'), kayit = oku('kayitli', []).filter(k => k.ad !== yer.ad), sec = k => `<option value="${k.enlem},${k.boylam}">${kac(k.ad)}</option>`
  s.innerHTML = sec(yer) + (kayit.length ? `<optgroup label="Kayıtlı şehirler">${kayit.map(sec).join('')}</optgroup>` : '') + `<optgroup label="İller">${yerler.filter(y => !y[1]).sort((a, b) => a[0].localeCompare(b[0], 'tr')).map(y => sec({ ad: y[0], enlem: y[2], boylam: y[3] })).join('')}</optgroup>`
  $('plantarih').min = bugunTR(); $('plantarih').max = yazi(ms(bugunTR()) + 365 * GUN).slice(0, 10)
  const l = planlar(), K = $('planliste'); if (!l.length) return K.innerHTML = '<li class="soluk">Henüz plan yok. Düğün, gezi ya da maç gibi bir gün eklenince havası burada görünür.</li>'
  let bul; try { bul = await planHavasi(l, h, yer) } catch { bul = null }
  if (no !== pNo) return; if (!bul) return K.innerHTML = hata
  K.innerHTML = l.map((p, i) => `<li><span class="pgun"><b>${tarih(p.t)}</b><small>${kalan(p.t)}</small></span><span class="pad"><b>${kac(p.ad)}</b><small>${kac(p.yer.ad)}</small></span>${havaSatir(bul(p), i)}<button type="button" class="psil" data-id="${p.id}" aria-label="${kac(p.ad)} planını sil">Sil</button></li>`).join('')
  gecmisDoldur(K, l)
}
export function planKur(yenile) {
  $('planform').onsubmit = e => {
    e.preventDefault(); const ad = $('planad').value.trim().slice(0, 40), t = $('plantarih').value, s = $('planyer'), [enlem, boylam] = s.value.split(',').map(Number)
    if (!ad || !t || t < bugunTR()) return
    const l = planlar(); l.push({ id: Date.now().toString(36), ad, t, yer: { ad: s.selectedOptions[0].textContent, enlem, boylam } }); yaz('planlar', l.slice(0, 20)); $('planad').value = $('plantarih').value = ''; yenile()
  }
  $('planliste').onclick = e => { const id = e.target.dataset.id; if (id) { yaz('planlar', planlar().filter(p => p.id !== id)); yenile() } }
}
// Bugün sayfasında en yakın plan
let kNo = 0
export async function planKucuk(h, yer) {
  const no = ++kNo, B = $('plankucuk'), p = planlar().find(p => gunFark(p.t) < 14); B.hidden = true; if (!p) return
  try { const x = (await planHavasi([p], h, yer))(p); if (no !== kNo || !x) return; B.innerHTML = `${simge(kodla(x.k)[0], true, 44)}<span><b>${kac(p.ad)}, ${kalan(p.t)}</b><small>${kac(p.yer.ad)}: ${nf(x.b)}°${x.y == null ? '' : `, yağış ihtimali %${nf(x.y)}`}</small></span>`; B.hidden = false } catch { }
}

/* ---------- resmî tatiller ----------
   Dinî bayramlar Diyanet takvimine göre. Liste her yıl elle güncellenir. */
const TATIL = [['2027-01-01', 'Yılbaşı'], ['2027-03-09', 'Ramazan Bayramı', 3], ['2027-04-23', '23 Nisan'], ['2027-05-01', '1 Mayıs'], ['2027-05-16', 'Kurban Bayramı', 4], ['2027-05-19', '19 Mayıs'], ['2027-07-15', '15 Temmuz'], ['2027-08-30', '30 Ağustos'], ['2027-10-29', '29 Ekim'], ['2028-01-01', 'Yılbaşı']]
export function tatilCiz(h, yer) {
  const l = TATIL.filter(([t, , n = 1]) => gunFark(t) + n > 0).slice(0, 5).map(([t, ad, n = 1]) => ({ t: gunFark(t) < 0 ? bugunTR() : t, ilk: t, ad, n, yer })), K = $('tatilliste')
  K.innerHTML = l.length ? l.map((x, i) => `<li><span class="pgun"><b>${tarih(x.ilk)}</b><small>${kalan(x.t)}</small></span><span class="pad"><b>${x.ad}</b><small>${buyut(gunAdi(x.ilk))}${x.n > 1 ? `, ${x.n} gün` : ''}</small></span>${havaSatir(gunHava(h.daily, x.t), i)}</li>`).join('') : '<li class="soluk">Yeni yılın tatil listesi henüz eklenmedi.</li>'
  gecmisDoldur(K, l)
}

/* ---------- çay ve fındık ----------
   Genel tarım bilgisine dayanan basit kurallar, eşikler bu sitenin seçimidir. */
export function cayCiz(h, yer) {
  const d = h.daily, H = h.hourly, ay = +bugunTR().slice(5, 7), o = [], n = 7
  const kuru = i => H.precipitation[i] < .1 && H.precipitation_probability[i] < 40, saatler = g => H.time.map((t, i) => ({ t, i, s: +t.slice(11, 13) })).filter(x => x.t.startsWith(g) && x.s >= 7 && x.s <= 18 && x.t > h.current.time)
  // Toplama: gündüz art arda en az 4 kuru saat
  const topla = d.time.slice(0, n).map(g => { let en = null, bas = null; const l = saatler(g); l.forEach((x, j) => { if (kuru(x.i)) { bas ??= x.s; if (!en || x.s + 1 - bas > en[1] - en[0]) en = [bas, x.s + 1] } else bas = null }); return en && en[1] - en[0] >= 4 ? { g, en } : null }).filter(Boolean)[0]
  o.push(ay >= 5 && ay <= 10 ? topla ? isaretli(1, 'Çay toplama', `${gunSoz(topla.g)} ${topla.en[0]}.00 – ${topla.en[1]}.00`, 'Yaprağın kuru kalabileceği en yakın aralık.') : isaretli(3, 'Çay toplama', 'Kuru aralık görünmüyor', 'Yedi gün içinde gündüz dört saat kuru hava beklenmiyor.') : isaretli(2, 'Çay toplama', 'Hasat dönemi dışında', 'İlk sürgün genelde mayısta başlar.'))
  // Kurutma: art arda kuru günler
  const kg = i => (d.precipitation_sum[i] ?? 9) < .5 && d.precipitation_probability_max[i] < 35; let en = [0, 0], b = -1
  for (let i = 0; i <= n; i++) if (i < n && kg(i)) { if (b < 0) b = i; if (i + 1 - b > en[1] - en[0]) en = [b, i + 1] } else b = -1
  const u = en[1] - en[0]
  o.push(ay === 8 || ay === 9 ? isaretli(u >= 3 ? 1 : u === 2 ? 2 : 3, 'Fındık kurutma', u >= 2 ? `${gunSoz(d.time[en[0]])} başlayan ${u} kuru gün` : 'Uzun kuru dönem yok', u >= 3 ? 'Harmanda kurutma için uygun görünüyor.' : 'Harmanın üstü örtülebilir olmalı.') : isaretli(2, 'Fındık kurutma', 'Hasat dönemi dışında', `Hasat genelde ağustosta başlar. Önümüzdeki hafta en uzun kuru dönem ${u ? `${u} gün` : 'yok'}.`))
  const enk = Math.min(...d.temperature_2m_min.slice(0, n)), g = d.time[d.temperature_2m_min.indexOf(enk)], ilkbahar = ay >= 3 && ay <= 5
  o.push(enk > 2 ? isaretli(1, 'Don', 'Risk görünmüyor', `7 günün en düşüğü ${nf(enk)}°.`) : isaretli(ilkbahar && enk <= 0 ? 3 : 2, 'Don', `${gunSoz(g)} ${nf(enk)}° görünüyor`, ilkbahar ? 'Yeni sürgün ve çiçekler zarar görebilir.' : 'Kış dinlenmesindeki bitkide etkisi genelde azdır.'))
  const yg = Math.max(...d.precipitation_sum.slice(0, n).map(v => v ?? 0)), yt = d.time[d.precipitation_sum.indexOf(yg)]
  o.push(yg >= 50 ? isaretli(3, 'Kuvvetli yağış', `${gunSoz(yt)} yaklaşık ${nf(yg)} mm`, 'Dik yamaçlarda heyelan ve sel riski artabilir. Resmî uyarılar MGM ve AFAD’da yayımlanır.') : isaretli(yg >= 25 ? 2 : 1, 'Kuvvetli yağış', yg >= 25 ? `${gunSoz(yt)} yaklaşık ${nf(yg)} mm` : 'Beklenmiyor', yg >= 25 ? 'Bahçe yolları çamurlu olabilir.' : `En yağışlı günde ${nf(yg)} mm.`))
  $('cayliste').innerHTML = o.join(''); $('caynot').textContent = `${yer.ad} için hesaplandı.${yer.bolge === 'karadeniz' || yer.bolge === 'marmara' ? '' : ' Çay ve fındık en çok Karadeniz’de yetişir.'} Genel kurallara dayanır, ziraat danışmanının görüşünün yerini tutmaz.`
}

/* ---------- yayla ve kamp ---------- */
const YAYLA = [['Ayder', 'Rize', 40.953, 41.102], ['Pokut', 'Rize', 40.96, 41.021], ['Huser', 'Rize', 40.972, 41.117], ['Gito', 'Rize', 40.903, 40.914], ['Elevit', 'Rize', 40.856, 41.013], ['Anzer', 'Rize', 40.592, 40.518], ['Kafkasör', 'Artvin', 41.152, 41.772], ['Borçka Karagöl', 'Artvin', 41.385, 41.854], ['Şavşat Karagöl', 'Artvin', 41.308, 42.484], ['Uzungöl', 'Trabzon', 40.619, 40.295], ['Sultanmurat', 'Trabzon', 40.644, 40.151], ['Hıdırnebi', 'Trabzon', 40.967, 39.433], ['Kadırga', 'Gümüşhane', 40.722, 39.334], ['Zigana', 'Gümüşhane', 40.614, 39.365], ['Bektaş', 'Giresun', 40.65, 38.243], ['Çambaşı', 'Ordu', 40.627, 37.963], ['Perşembe', 'Ordu', 40.627, 37.298], ['Yedigöller', 'Bolu', 40.941, 31.756], ['Abant', 'Bolu', 40.605, 31.28], ['Gölcük', 'Bolu', 40.656, 31.63], ['Sarıalan', 'Bursa', 40.137, 29.106], ['Salda Gölü', 'Burdur', 37.527, 29.631], ['Feslikan', 'Antalya', 36.831, 30.408]]
let yNo = 0
export function yaylaCiz(yer) {
  const s = $('yaylasec'), eski = s.value, km = y => uzaklik(yer.enlem, yer.boylam, y[2], y[3])
  s.innerHTML = [...YAYLA].sort((a, b) => km(a) - km(b)).map(y => `<option value="${y[2]},${y[3]}">${y[0]}, ${y[1]} (${nf(km(y))} km)</option>`).join('') + `<option value="${yer.enlem},${yer.boylam}">${kac(yer.ad)}</option>`
  if ([...s.options].some(o => o.value === eski)) s.value = eski
  s.onchange = yaylaHava; yaylaHava()
}
export function kampDurumu({ en, ham, mm, sis, kar }) {
  if (ham >= 50) return [3, 'Çadır için fazla rüzgârlı']
  if (kar && mm >= 5) return [3, 'Yoğun kar yağışı bekleniyor']
  if (mm >= 5) return [3, 'Yağışlı bir gece bekleniyor']
  if (kar || en <= -5) return [3, 'Kış kampı ekipmanı gerekir']
  if (mm >= .5) return [2, 'Yağış olabilir, su geçirmez çadır gerekir']
  if (en <= 5) return [2, 'Soğuk, kalın uyku tulumu gerekir']
  if (ham >= 35) return [2, 'Rüzgârlı, korunaklı yer gerekir']
  if (sis) return [2, 'Sis olabilir']
  return [1, 'Kamp için uygun görünüyor']
}
async function yaylaHava() {
  const no = ++yNo, K = $('yaylasonuc'), [e, b] = $('yaylasec').value.split(','); K.innerHTML = '<p class="soluk">Yaylanın havasına bakılıyor…</p>'
  try {
    const h = await getir('https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({ latitude: e, longitude: b, current: 'temperature_2m,apparent_temperature,weather_code,is_day,snow_depth', hourly: 'temperature_2m,apparent_temperature,precipitation,weather_code,wind_gusts_10m', daily: 'temperature_2m_max', forecast_days: 5, timezone: 'Europe/Istanbul' })); if (no !== yNo) return
    const c = h.current, H = h.hourly, kar = 100 * (c.snow_depth ?? 0), [tur, ad] = kodla(c.weather_code)
    const gece = h.daily.time.slice(0, 4).map(g => {
      const i = H.time.indexOf(g + 'T20:00'), l = Array.from({ length: 12 }, (_, k) => i + k), al = k => l.map(j => H[k][j]).filter(v => v != null); if (i < 0 || H.time[i + 11] < c.time) return null
      const x = { en: Math.min(...al('temperature_2m')), his: Math.min(...al('apparent_temperature')), ham: Math.max(...al('wind_gusts_10m')), mm: al('precipitation').reduce((a, v) => a + v, 0), sis: al('weather_code').some(k => k === 45 || k === 48), kar: al('weather_code').some(k => kodla(k)[0] === 'kar') }, d = kampDurumu(x)
      return isaretli(d[0], `${gunFark(g) === 0 ? 'Bu gece' : `${gunSoz(g)} gecesi`}`, d[1], `En düşük ${nf(x.en)}°, hissedilen ${nf(x.his)}°, hamle ${nf(x.ham)} km/sa${x.mm >= .1 ? `, ${nf(x.mm, 1)} mm yağış` : ''}.`)
    }).filter(Boolean).slice(0, 3)
    K.innerHTML = `<div class="yaylasimdi">${simge(tur, !!c.is_day, 70)}<p><b>${nf(c.temperature_2m)}°, ${ad.toLocaleLowerCase('tr')}</b><span class="soluk">Hissedilen ${nf(c.apparent_temperature)}°, yükseklik yaklaşık ${nf(h.elevation)} m.${kar >= 1 ? ` Yerde yaklaşık ${nf(kar)} cm kar var, yol kapalı olabilir.` : ''}</span></p></div><ul class="yasam">${gece.join('')}</ul>`
  } catch { if (no === yNo) K.innerHTML = hata }
}

/* ---------- fotoğraf: altın ve mavi saat ---------- */
// Güneşin ufuktan yüksekliği, derece (NOAA'nın yaklaşık formülü). m: gerçek zaman (UTC)
export function gunesAcisi(m, enlem, boylam) {
  const r = Math.PI / 180, n = m / GUN + 2440587.5 - 2451545, L = (280.46 + .9856474 * n) % 360, g = (357.528 + .9856003 * n) * r, l = (L + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * r, e = 23.439 * r
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), de = Math.asin(Math.sin(e) * Math.sin(l)), st = ((18.697374558 + 24.06570982441908 * n) % 24) * 15 * r + boylam * r - ra
  return Math.asin(Math.sin(enlem * r) * Math.sin(de) + Math.cos(enlem * r) * Math.cos(de) * Math.cos(st)) / r
}
export function isikSaatleri(g, sabah, yer) { // g günü, Türkiye saati
  const o = ms(g) - 3 * SAAT + (sabah ? 2 : 13) * SAAT, l = { altin: [], mavi: [] }
  for (let k = 0; k <= 600; k++) { const m = o + k * 6e4, a = gunesAcisi(m, yer.enlem, yer.boylam); if (a >= -4 && a <= 6) l.altin.push(m); else if (a >= -6 && a < -4) l.mavi.push(m) }
  const s = m => yazi(m + 3 * SAAT).slice(11).replace(':', '.')
  return Object.fromEntries(Object.entries(l).map(([k, v]) => [k, v.length ? { bas: v[0], son: v.at(-1), soz: `${s(v[0])} – ${s(v.at(-1))}` } : null]))
}
export function fotoCiz(h, yer) {
  const H = h.hourly, simdi = ms(h.current.time) - 3 * SAAT, l = []
  for (const g of h.daily.time.slice(0, 3)) for (const sabah of [true, false]) { const x = isikSaatleri(g, sabah, yer); if (x.altin && Math.max(x.altin.son, x.mavi?.son ?? 0) > simdi) l.push({ g, sabah, ...x }) }
  $('fotoliste').innerHTML = l.slice(0, 4).map(x => {
    const t = yazi((x.altin.bas + x.altin.son) / 2 + 3 * SAAT).slice(0, 13) + ':00', i = H.time.indexOf(t), bul = H.cloud_cover[i], alt = H.cloud_cover_low[i], y = H.precipitation_probability[i], sis = H.weather_code[i] === 45 || H.weather_code[i] === 48
    const d = islak(kodla(H.weather_code[i])[0]) || y >= 60 ? [3, 'Yağış ışığı kesebilir'] : sis ? [2, 'Sisli kareler çıkabilir'] : alt > 60 ? [3, 'Alçak bulut ışığı kesebilir'] : bul >= 25 && bul <= 80 ? [1, 'Bulutlar renklenebilir'] : bul < 25 ? [1, 'Işık net ve yumuşak'] : [2, 'Işık zayıf olabilir']
    return `<li><i class="isaret d${d[0]}" aria-hidden="true"></i><div><span class="soluk">${gunSoz(x.g)} ${x.sabah ? 'sabah' : 'akşam'}</span><b>${d[1]}</b><span class="soluk">Altın saat ${x.altin.soz}${x.mavi ? `<br>Mavi saat ${x.mavi.soz}` : ''}<br>Bulut %${nf(bul)}</span></div></li>`
  }).join('')
}

/* ---------- güneş ve hava kalitesi ----------
   Süre: cildin kızarması için gereken yaklaşık doz (açık 200, buğday 300, esmer 450 J/m²), 1 UV = 0,025 W/m². */
export const yanmaDk = (uv, doz) => doz / (.025 * uv) / 60
let gNo = 0
export async function gunesCiz(h, yer) {
  const no = ++gNo, H = h.hourly, simdi = h.current.time, g = +simdi.slice(11, 13) >= 16 ? 1 : 0, gun = h.daily.time[g], ad = g ? 'Yarın' : 'Bugün', uv = h.daily.uv_index_max[g] ?? 0, s = H.time.map((t, i) => ({ t, v: H.uv_index?.[i] ?? 0 })).filter(x => x.t.startsWith(gun) && x.v >= 3), o = []
  const dk = d => { const m = Math.max(5, Math.floor(yanmaDk(uv, d) / 5) * 5); return m >= 120 ? '2 saatten uzun' : `yaklaşık ${m} dk` }
  o.push(isaretli(uv < 3 ? 1 : uv < 6 ? 2 : 3, `${ad} güneş (UV ${nf(uv)})`, uv < 3 ? 'Etkisi düşük' : uv < 6 ? 'Orta güçte' : uv < 8 ? 'Güçlü' : 'Çok güçlü', s.length ? `Korunma gereken saatler ${s[0].t.slice(11, 13)}.00 ile ${+s.at(-1).t.slice(11, 13) + 1}.00 arası.` : 'Gün boyu korunma gerekmeyecek kadar zayıf.'))
  if (uv >= 3) o.push(isaretli(2, 'Korunmasız ciltte kızarma', `Açık tende ${dk(200)}`, `Buğday tende ${dk(300)}, esmer tende ${dk(450)}. Günün en güçlü saati için.`))
  $('gunesliste').innerHTML = o.join('') + '<li class="soluk">Hava kalitesine bakılıyor…</li>'
  let ek; try {
    const a = (await getir('https://air-quality-api.open-meteo.com/v1/air-quality?' + new URLSearchParams({ latitude: yer.enlem, longitude: yer.boylam, hourly: 'european_aqi', forecast_days: 2, timezone: 'Europe/Istanbul' }))).hourly
    const l = a.time.map((t, i) => ({ t, v: a.european_aqi[i] })).filter(x => x.v != null && x.t >= simdi.slice(0, 13) && +x.t.slice(11, 13) >= 7 && +x.t.slice(11, 13) <= 22).slice(0, 16), en = l.reduce((p, x) => x.v > p.v ? x : p), iyi = l.reduce((p, x) => x.v < p.v ? x : p), st = x => `${gunSoz(x.t.slice(0, 10)).toLocaleLowerCase('tr')} ${x.t.slice(11, 13)}.00`
    ek = isaretli(en.v <= 40 ? 1 : en.v <= 60 ? 2 : 3, 'Hava kalitesi', en.v <= 20 ? 'İyi' : en.v <= 40 ? 'Makul' : en.v <= 60 ? 'Orta' : en.v <= 80 ? 'Kötü' : 'Çok kötü', `En yüksek indeks ${st(en)} için ${nf(en.v)}.${en.v > 40 ? ' Astımı ya da kalp hastalığı olanlar, çocuklar ve yaşlılar daha çok etkilenebilir.' : ''}`) + isaretli(1, 'Dışarısı için en temiz saat', buyut(st(iyi)), `Beklenen indeks ${nf(iyi.v)}.`)
  } catch { ek = isaretli(2, 'Hava kalitesi', 'Bilgi alınamadı', 'Biraz sonra yeniden denenebilir.') }
  if (no === gNo) $('gunesliste').innerHTML = o.join('') + ek
}
