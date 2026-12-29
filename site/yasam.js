// Ayrıntı kutuları, günlük öneriler ve Türkiye haritası
import { $, kac, getir, uzaklik } from './ortak.js'
import { nf, gunAdi, kodla, simgeSvg, kediGiydir } from './hava.js'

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
  const kar = s.some(x => kodla(H.weather_code[x.i])[0] === 'kar') && yag >= 40
  kediGiydir('onerikart', 'selam', { yagis: yag >= 50 && !kar, his: kar ? 0 : enb >= 30 ? enb : enk, hamle: Math.max(0, ...al('wind_gusts_10m')) })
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
const sakliAl = async (ad, sure, al) => { let k = null; try { k = JSON.parse(sessionStorage.getItem(ad)) } catch { } if (k && Date.now() - k.an < sure) return k.v; const v = await al(); try { sessionStorage.setItem(ad, JSON.stringify({ an: Date.now(), v })) } catch { } return v }
const KALITE = [[20, 'İyi', 1], [40, 'Makul', 2], [60, 'Orta', 3], [80, 'Kötü', 4], [1e9, 'Çok kötü', 5]]
// Her görünüm: düğme adı, açıklama, gün seçimi var mı
const TUR = {
  isi: ['Sıcaklık', 'Günün en yüksek sıcaklığı. İllere dokununca ayrıntıları açılır.', true],
  ruzgar: ['Rüzgâr', 'Günün en kuvvetli hamlesi, km/sa. Oklar rüzgârın gittiği yönü gösterir.', true],
  kalite: ['Hava kalitesi', 'Şu anki Avrupa hava kalitesi indeksi. Küçük sayı daha temiz hava demektir.'],
  kar: ['Kar', 'İl merkezlerinde yerdeki kar kalınlığı, cm. Model tahminidir, dağlarda kar daha kalın olabilir.'],
  fark: ['Normalden fark', 'Bu haftanın ortalama sıcaklığı, yılın bu zamanı için alışılandan ne kadar farklı?']
}
let harita, gunNo = 0, sonAc, tur = 'isi', hNo = 0
export async function haritaAc(yerler, ac) {
  sonAc = ac; const iller = yerler.filter(y => !y[1]), konum = { latitude: iller.map(y => y[2]).join(), longitude: iller.map(y => y[3]).join(), timezone: 'Europe/Istanbul' }
  try {
    const [sinir, v] = await Promise.all([getir('data/harita.json'), sakliAl('harita2', 18e5, () => getir('https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({ ...konum, current: 'snow_depth', daily: 'weather_code,temperature_2m_max,wind_gusts_10m_max,wind_direction_10m_dominant', forecast_days: 4 })).then(l => l.map(x => ({ ...x.daily, kar: x.current.snow_depth }))))])
    harita = { yol: sinir.yol, konum, iller: iller.map((y, i) => ({ no: i, ad: y[0], enlem: y[2], boylam: y[3], d: v[i], o: ONCE.includes(y[0]) ? ONCE.indexOf(y[0]) : 99 })).sort((a, b) => a.o - b.o) }
    haritaCiz()
  } catch { $('harita').innerHTML = '<p class="soluk">Harita şu an yüklenemedi. Biraz sonra yeniden denenebilir.</p>' }
}
// Hava kalitesi ve normalden fark yalnız istenince indirilir
const EK = {
  kalite: () => sakliAl('hkalite', 18e5, () => getir('https://air-quality-api.open-meteo.com/v1/air-quality?' + new URLSearchParams({ ...harita.konum, current: 'european_aqi' })).then(l => l.map(x => x.current.european_aqi))),
  fark: () => sakliAl('hfark', 216e5, () => getir('https://seasonal-api.open-meteo.com/v1/seasonal?' + new URLSearchParams({ ...harita.konum, weekly: 'temperature_2m_anomaly' })).then(l => l.map(x => { const b = new Date(Date.now() + 108e5), i = x.weekly.time.findLastIndex(t => Date.parse(t) <= b); return x.weekly.temperature_2m_anomaly[i] ?? null })))
}
const farkSinif = f => Math.abs(f) < .5 ? 'n' : f > 0 ? f >= 3 ? 's2' : 's1' : f <= -3 ? 'c2' : 'c1'
const hap = (sinif, yazi) => `<rect x="-31" y="-15" width="62" height="30" rx="15" class="hap"/><circle cx="-18" r="6.5" class="h-${sinif}"/><text x="-8" y="6">${yazi}</text>`
const CIZ = {
  isi: y => { const [t, ad] = kodla(y.d.weather_code[gunNo]), d = nf(y.d.temperature_2m_max[gunNo]); return y.d.temperature_2m_max[gunNo] == null ? null : [`${simgeSvg(t, true, -31, -17, 33)}<text x="3" y="6">${d}°</text>`, `${ad}, ${d} derece`] },
  ruzgar: y => { const r = y.d.wind_gusts_10m_max[gunNo]; return r == null ? null : [`<rect x="-31" y="-15" width="62" height="30" rx="15" class="hap ${r >= 60 ? 'kuvvetli' : ''}"/><path d="M0 7V-7m-4 4l4-5 4 5" transform="translate(-15 0) rotate(${(y.d.wind_direction_10m_dominant[gunNo] ?? 0) + 180})" class="hok"/><text x="-3" y="6">${nf(r)}</text>`, `hamle saatte ${nf(r)} kilometre`] },
  kalite: (y, v) => { const a = v[y.no]; if (a == null) return null; const s = KALITE.find(x => a <= x[0]); return [hap('k' + s[2], nf(a)), `${s[1]}, indeks ${nf(a)}`] },
  kar: y => { const k = 100 * (y.d.kar ?? 0); return k < 1 ? null : [hap(k >= 30 ? 'kar3' : k >= 10 ? 'kar2' : 'kar1', nf(k)), `${nf(k)} santimetre kar`] },
  fark: (y, v) => { const f = v[y.no]; return f == null ? null : [hap(farkSinif(f), (f > 0 ? '+' : '') + nf(f, 1)), `normalden ${nf(Math.abs(f), 1)} derece ${f > 0 ? 'sıcak' : 'soğuk'}`] }
}
const LEJANT = { kalite: KALITE.map(([, ad, k]) => ['k' + k, ad]), kar: [['kar1', '10 cm’den az'], ['kar2', '10 – 29 cm'], ['kar3', '30 cm ve üstü']], fark: [['c2', '3° ve daha soğuk'], ['c1', 'Soğuk'], ['n', 'Normale yakın'], ['s1', 'Sıcak'], ['s2', '3° ve daha sıcak']] }
export async function haritaCiz() {
  if (!harita) return
  const no = ++hNo, K = $('harita'), W = 760, O = 330, olc = Math.min(1.9, Math.max(1, W / K.clientWidth)), gw = 64 * olc, gh = 37 * olc, kon = []
  $('haritatur').innerHTML = Object.entries(TUR).map(([k, [ad]]) => `<button type="button" data-k="${k}" aria-pressed="${k === tur}">${ad}</button>`).join('')
  $('haritatur').onclick = e => { const k = e.target.dataset.k; if (k) { tur = k; haritaCiz(); $('haritatur').querySelector(`[data-k="${k}"]`).focus() } }
  $('haritanot').textContent = TUR[tur][1]; $('haritagun').hidden = !TUR[tur][2]
  $('haritagun').innerHTML = harita.iller[0].d.time.map((t, i) => `<button type="button" data-i="${i}" aria-pressed="${i === gunNo}">${i ? i === 1 ? 'Yarın' : buyut(gunAdi(t)) : 'Bugün'}</button>`).join('')
  $('haritagun').onclick = e => { const i = e.target.dataset.i; if (i != null) { gunNo = +i; haritaCiz(); $('haritagun').querySelector(`[data-i="${i}"]`).focus() } }
  $('haritalejant').innerHTML = (LEJANT[tur] ?? []).map(([k, ad]) => `<span><i class="h-${k}"></i>${ad}</span>`).join('')
  let v = null
  if (EK[tur]) { K.classList.add('bekle'); try { v = await EK[tur]() } catch { if (no === hNo) { K.classList.remove('bekle'); K.innerHTML = ''; $('haritanot').textContent = 'Bu bilgi şu an alınamadı. Biraz sonra yeniden denenebilir.' } return } if (no !== hNo) return }
  K.classList.remove('bekle')
  // Önemli iller önce yerleşir, sığmayan il gösterilmez. Karda en kalın, rüzgârda en kuvvetli olan öne geçer
  const once = tur === 'kar' ? [...harita.iller].sort((a, b) => (b.d.kar ?? 0) - (a.d.kar ?? 0)) : harita.iller
  for (const y of once) { const ic = CIZ[tur](y, v), x = X(y.boylam), d = Y(y.enlem); if (ic && !kon.some(k => Math.abs(k.x - x) < gw && Math.abs(k.v - d) < gh)) kon.push({ ...y, x, v: d, ic }) }
  // Dar ekranda her il sığmaz, uçtaki iller yazıyla da verilir
  const deger = { ruzgar: y => y.d.wind_gusts_10m_max[gunNo], kalite: y => v[y.no], kar: y => 100 * (y.d.kar ?? 0), fark: y => v[y.no], isi: y => y.d.temperature_2m_max[gunNo] }[tur], sirali = harita.iller.map(y => [y.ad, deger(y)]).filter(x => x[1] != null && (tur !== 'kar' || x[1] >= 1)).sort((a, b) => b[1] - a[1]), yz = l => l.map(([ad, d]) => `${kac(ad)} ${tur === 'fark' && d > 0 ? '+' : ''}${nf(d, tur === 'fark' ? 1 : 0)}${tur === 'isi' || tur === 'fark' ? '°' : tur === 'kar' ? ' cm' : ''}`).join(', ')
  $('haritauc').innerHTML = !sirali.length ? '' : `<b>${{ isi: 'En sıcak', ruzgar: 'En kuvvetli', kalite: 'En kirli', kar: 'En çok kar', fark: 'En sıcak sapma' }[tur]}:</b> ${yz(sirali.slice(0, 3))}` + (tur === 'kar' || tur === 'ruzgar' ? '' : `<br><b>${{ isi: 'En soğuk', kalite: 'En temiz', fark: 'En soğuk sapma' }[tur]}:</b> ${yz(sirali.slice(-3).reverse())}`)
  if (tur === 'kar' && !kon.length) $('haritanot').textContent = 'İl merkezlerinde şu an yerde kar görünmüyor.'
  K.innerHTML = `<svg viewBox="-4 0 ${W + 8} ${O}" role="group" aria-label="Türkiye haritası: ${TUR[tur][0]}"><path d="${harita.yol}" fill="var(--kara)" stroke="var(--kart)" stroke-width="1.5"/>${kon.map(y => `<g class="il" tabindex="0" role="button" data-ad="${kac(y.ad)}" aria-label="${kac(y.ad)}: ${y.ic[1]}" transform="translate(${y.x} ${y.v}) scale(${olc})"><title>${kac(y.ad)}: ${y.ic[1]}</title><rect x="-32" y="-18" width="62" height="36" rx="10" fill="transparent"/>${y.ic[0]}</g>`).join('')}</svg>`
  const sec = e => { const ad = e.target.closest('.il')?.dataset.ad, y = harita.iller.find(y => y.ad === ad); if (y) { scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); sonAc({ ad: y.ad, enlem: y.enlem, boylam: y.boylam }) } }
  K.onclick = sec; K.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sec(e) } }
}
