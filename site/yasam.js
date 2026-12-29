// Ayrıntı kutuları, günlük öneriler ve Türkiye haritası
import { $, kac, getir, uzaklik } from './ortak.js'
import { nf, gunAdi, kodla, simgeSvg } from './hava.js'

const saatYaz = s => s.slice(11, 16).replace(':', '.')
const kutu = (ad, deger, alt, ek = '') => `<div class="kutucuk"><h3>${ad}</h3><p class="deger">${deger}</p>${ek}<p class="soluk">${alt}</p></div>`
const YON = ['kuzeyden', 'kuzeydoğudan', 'doğudan', 'güneydoğudan', 'güneyden', 'güneybatıdan', 'batıdan', 'kuzeybatıdan']
const AQI = [[20, 'İyi', 'Dışarıda vakit geçirmek için uygun.'], [40, 'Makul', 'Çoğu kişi için sorun yok.'], [60, 'Orta', 'Astımı olanlar uzun süreli egzersizden etkilenebilir.'], [80, 'Kötü', 'Dışarıda ağır egzersiz önerilmez.'], [100, 'Çok kötü', 'İçeride kalmak önerilir.'], [1e9, 'Aşırı kötü', 'Dışarı çıkılmaması önerilir.']]

export function ayrintiCiz(h, hk, deniz, yer) {
  const c = h.current, d = h.daily, r = c.wind_speed_10m, uv = d.uv_index_max[0], i = Math.max(0, h.hourly.time.indexOf(c.time.slice(0, 13) + ':00')), g = h.hourly.visibility?.[i], k = []
  k.push(kutu('Rüzgâr', `${nf(r)} <small>km/sa</small>`, `${r < 2 ? 'Neredeyse yok' : buyut(YON[Math.round(c.wind_direction_10m / 45) % 8]) + ' esiyor'}. Bugün hamleler ${nf(d.wind_gusts_10m_max[0])} km/sa.`,
    `<svg class="pusula" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="none" stroke="var(--izgara)" stroke-width="2"/><path d="M20 32V9m-6 7l6-7 6 7" transform="rotate(${c.wind_direction_10m + 180} 20 20)" fill="none" stroke="var(--vurgu)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`))
  if (hk?.current?.european_aqi != null) { const a = hk.current.european_aqi, s = AQI.find(x => a <= x[0]); k.push(kutu('Hava kalitesi', s[1], s[2] + ` Avrupa indeksi ${nf(a)}.`, cizgi(a / 100))) }
  k.push(kutu('Güneş (UV)', uv < 3 ? 'Düşük' : uv < 6 ? 'Orta' : uv < 8 ? 'Yüksek' : 'Çok yüksek', uv < 3 ? 'Güneş kremine gerek yok.' : uv < 6 ? 'Öğle saatlerinde gölge önerilir.' : 'Güneş kremi ve şapka gerekir.', cizgi(uv / 11)))
  const dg = saatYaz(d.sunrise[0]), bt = saatYaz(d.sunset[0]), dk = (Date.parse(d.sunset[0]) - Date.parse(d.sunrise[0])) / 6e4, o = Math.max(0, Math.min(1, (Date.parse(c.time) - Date.parse(d.sunrise[0])) / 6e4 / dk)), a = Math.PI * (1 - o)
  k.push(kutu('Gün ışığı', `${dg} – ${bt}`, `Gündüz ${Math.floor(dk / 60)} saat ${Math.round(dk % 60)} dakika.`, `<svg class="yay" viewBox="0 0 120 58" aria-hidden="true"><path d="M8 54a52 48 0 0 1 104 0" fill="none" stroke="var(--izgara)" stroke-width="3"/>${c.is_day ? `<circle cx="${60 + 52 * Math.cos(a)}" cy="${54 - 48 * Math.sin(a)}" r="6" fill="var(--gunes)"/>` : ''}</svg>`))
  const n = c.relative_humidity_2m; k.push(kutu('Nem', '%' + nf(n), n < 35 ? 'Hava kuru.' : n < 70 ? 'Rahat bir seviye.' : 'Hava nemli hissettirir.', cizgi(n / 100)))
  const s = deniz?.current?.sea_surface_temperature
  if (s != null && uzaklik(yer.enlem, yer.boylam, deniz.latitude, deniz.longitude) < 20) { const w = deniz.daily.wave_height_max[0]; k.push(kutu('Deniz', nf(s) + '°', `Dalga en çok ${nf(w, 1)} m. ${w >= 1.25 ? 'Deniz dalgalı.' : s >= 22 ? 'Yüzmek için güzel.' : 'Yüzmek için soğuk.'}`)) }
  else if (g != null) k.push(kutu('Görüş', g >= 1e4 ? '10 km+' : nf(g / 1000, 1) + ' km', g < 1000 ? 'Sis var, yollarda görüş düşük.' : g < 5000 ? 'Hafif pus olabilir.' : 'Yollarda görüş açık.'))
  $('ayrintilar').innerHTML = k.join('')
}
const cizgi = o => `<div class="olcucizgi" aria-hidden="true"><i style="left:${Math.max(3, Math.min(97, o * 100))}%"></i></div>`
const buyut = s => s[0].toLocaleUpperCase('tr') + s.slice(1)

export function oneriCiz(h) {
  const H = h.hourly, d = h.daily, simdi = +h.current.time.slice(11, 13), g = simdi >= 18 ? 1 : 0, gun = d.time[g]
  const s = H.time.map((t, i) => ({ i, t, sa: +t.slice(11, 13) })).filter(x => x.t.startsWith(gun) && x.sa >= Math.max(8, g ? 8 : simdi + 1) && x.sa <= 21)
  const al = k => s.map(x => H[k][x.i]).filter(v => v != null), enk = Math.min(...al('apparent_temperature')), enb = Math.max(...al('apparent_temperature')), yag = Math.max(0, ...al('precipitation_probability')), nem = al('relative_humidity_2m').reduce((a, b, _, l) => a + b / l.length, 0)
  const ist = s.map(x => H.precipitation[x.i]).reduce((a, b) => a + (b ?? 0), 0), o = []
  $('oneribaslik').textContent = g ? 'Yarına hazırlık' : 'Bugün için öneriler'
  o.push(['Ne giymeli?', enk < 0 ? 'Kalın mont, bere ve eldiven' : enk < 8 ? 'Kalın mont' : enk < 14 ? 'Mont veya kalın hırka' : enk < 19 ? 'Ceket veya hırka' : enk < 26 ? 'İnce kıyafet yeter' : 'Yazlık ve şapka', `Hissedilen ${nf(enk)}° ile ${nf(enb)}° arasında.`, 1])
  o.push(['Şemsiye', yag >= 60 ? 'Gerekli' : yag >= 30 ? 'Gerekebilir' : 'Gerek yok', `Yağış ihtimali en çok %${nf(yag)}.`, yag >= 60 ? 3 : yag >= 30 ? 2 : 1])
  const sic = Math.max(...al('temperature_2m')); o.push(['Çamaşır', ist >= .3 || yag >= 50 ? 'İçeride kurur' : nem > 78 || sic < 8 ? 'Dışarıda zor kurur' : 'Dışarıda kurur', ist >= .3 || yag >= 50 ? 'Yağış bekleniyor.' : `Ortalama nem %${nf(nem)}.`, ist >= .3 || yag >= 50 ? 3 : nem > 78 || sic < 8 ? 2 : 1])
  const yg = [g, g + 1, g + 2].find(i => d.precipitation_probability_max[i] >= 40); o.push(['Araba yıkama', yg == null ? 'Uygun' : 'Beklemek daha iyi', yg == null ? 'Üç gün yağış görünmüyor.' : `${yg === 0 ? 'Bugün' : yg === 1 ? 'Yarın' : buyut(gunAdi(d.time[yg]))} yağış olabilir.`, yg == null ? 1 : 2])
  // Yürüyüş: yağışsız, 18°'ye yakın ve az rüzgârlı iki saatlik aralık
  const p = x => Math.abs(H.apparent_temperature[x.i] - 18) + H.precipitation_probability[x.i] / 4 + Math.max(0, H.wind_speed_10m[x.i] - 15) / 2
  const cift = s.slice(0, -1).map((x, j) => ({ x, p: (p(x) + p(s[j + 1])) / 2, y: Math.max(H.precipitation_probability[x.i], H.precipitation_probability[s[j + 1].i]) })).sort((a, b) => a.p - b.p)[0]
  if (cift) o.push(['Yürüyüş', cift.y >= 60 ? g ? 'Yarın uygun değil' : 'Bugün uygun değil' : `${cift.x.sa}.00 – ${cift.x.sa + 2}.00 arası`, cift.y >= 60 ? 'Kuru bir aralık görünmüyor.' : 'Günün en rahat saatleri.', cift.y >= 60 ? 3 : 1])
  const gece = d.temperature_2m_min[g + 1] ?? 9
  if (gece <= 2) o.push(['Sabah yola çıkarken', 'Buz olabilir', `Gece ${nf(gece)}° görünüyor. Araba camı buzlanabilir.`, 3])
  else if (d.wind_gusts_10m_max[g] >= 60) o.push(['Balkon', 'Eşyalar uçabilir', `Rüzgâr hamlesi ${nf(d.wind_gusts_10m_max[g])} km/sa olabilir.`, 3])
  else if (d.uv_index_max[g] >= 6) o.push(['Güneş', 'Krem gerekli', 'Öğle saatlerinde güneş güçlü.', 2])
  else o.push(['Pencere', nem > 85 ? 'Kısa havalandırma yeterli' : 'Havalandırma için uygun', `Gece en düşük ${nf(gece)}°, don beklenmiyor.`, 1])
  // Kıyafet hep ilk sırada, kalanlar önem sırasına göre. İlk üçü açık durur
  const sira = [o[0], ...o.slice(1).sort((a, b) => b[3] - a[3])]; $('onerihepsi').hidden = sira.length <= 3
  $('oneriler2').innerHTML = sira.map(([ad, soz, alt, d]) => `<li><i class="isaret d${d}" aria-hidden="true"></i><div><span class="soluk">${ad}</span><b>${soz}</b><span class="soluk">${alt}</span></div></li>`).join('')
}

/* ---------- Türkiye haritası ---------- */
const ONCE = 'İstanbul,Ankara,İzmir,Antalya,Adana,Trabzon,Erzurum,Van,Diyarbakır,Samsun,Konya,Sivas,Gaziantep,Bursa,Kayseri,Artvin,Muğla,Edirne,Kastamonu,Malatya,Çanakkale,Eskişehir,Hatay,Kars,Şanlıurfa,Denizli,Balıkesir,Mersin'.split(',')
const X = b => (b - 25.6) * Math.cos(39 * Math.PI / 180) * 50, Y = e => (42.3 - e) * 50
let harita, gunNo = 0, sonAc
export async function haritaAc(yerler, ac) {
  sonAc = ac; const iller = yerler.filter(y => !y[1])
  try {
    const sakli = JSON.parse(sessionStorage.getItem('harita') ?? 'null')
    const [sinir, v] = await Promise.all([getir('data/harita.json'), sakli && Date.now() - sakli.an < 18e5 ? sakli.v : getir('https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({ latitude: iller.map(y => y[2]).join(), longitude: iller.map(y => y[3]).join(), daily: 'weather_code,temperature_2m_max', forecast_days: 4, timezone: 'Europe/Istanbul' })).then(l => l.map(x => x.daily))])
    if (v !== sakli?.v) try { sessionStorage.setItem('harita', JSON.stringify({ an: Date.now(), v })) } catch { }
    harita = { yol: sinir.yol, iller: iller.map((y, i) => ({ ad: y[0], enlem: y[2], boylam: y[3], d: v[i], o: ONCE.includes(y[0]) ? ONCE.indexOf(y[0]) : 99 })).sort((a, b) => a.o - b.o) }
    haritaCiz()
  } catch { $('harita').innerHTML = '<p class="soluk">Harita şu an yüklenemedi. Biraz sonra yeniden denenebilir.</p>' }
}
export function haritaCiz() {
  if (!harita) return
  const K = $('harita'), W = 760, O = 330, olc = Math.min(1.9, Math.max(1, W / K.clientWidth)), gw = 62 * olc, gh = 37 * olc, kon = []
  $('haritagun').innerHTML = harita.iller[0].d.time.map((t, i) => `<button type="button" data-i="${i}" aria-pressed="${i === gunNo}">${i ? i === 1 ? 'Yarın' : buyut(gunAdi(t)) : 'Bugün'}</button>`).join('')
  $('haritagun').onclick = e => { const i = e.target.dataset.i; if (i != null) { gunNo = +i; haritaCiz(); $('haritagun').querySelector(`[data-i="${i}"]`).focus() } }
  // Önemli iller önce yerleşir, sığmayan il gösterilmez
  for (const y of harita.iller) { const x = X(y.boylam), v = Y(y.enlem); if (y.d.temperature_2m_max[gunNo] != null && !kon.some(k => Math.abs(k.x - x) < gw && Math.abs(k.v - v) < gh)) kon.push({ ...y, x, v }) }
  K.innerHTML = `<svg viewBox="-4 0 ${W + 8} ${O}" role="group" aria-label="Türkiye haritası, illerin en yüksek sıcaklığı"><path d="${harita.yol}" fill="var(--kara)" stroke="var(--kart)" stroke-width="1.5"/>${kon.map(y => {
    const [tur, ad] = kodla(y.d.weather_code[gunNo]), t = nf(y.d.temperature_2m_max[gunNo])
    return `<g class="il" tabindex="0" role="button" data-ad="${kac(y.ad)}" aria-label="${kac(y.ad)}: ${ad}, ${t} derece" transform="translate(${y.x} ${y.v}) scale(${olc})"><title>${kac(y.ad)}: ${ad}</title><rect x="-32" y="-18" width="62" height="36" rx="10" fill="transparent"/>${simgeSvg(tur, true, -31, -17, 33)}<text x="3" y="6">${t}°</text></g>`
  }).join('')}</svg>`
  const sec = e => { const ad = e.target.closest('.il')?.dataset.ad, y = harita.iller.find(y => y.ad === ad); if (y) { scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); sonAc({ ad: y.ad, enlem: y.enlem, boylam: y.boylam }) } }
  K.onclick = sec; K.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sec(e) } }
}
