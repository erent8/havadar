// Uyarılar, hafta sonu, deniz, bahçe, kayak ve iki şehri karşılaştırma
import { $, kac, getir, uzaklik, oku } from './ortak.js'
import { nf, gunAdi, kodla, simge, islak, kediGiydir } from './hava.js'

const buyut = s => s[0].toLocaleUpperCase('tr') + s.slice(1)
const gunSoz = (t, bugun) => t === bugun ? 'Bugün' : Date.parse(t) - Date.parse(bugun) === 864e5 ? 'Yarın' : buyut(gunAdi(t))
const isaretli = (d, ad, soz, alt) => `<li><i class="isaret d${d}" aria-hidden="true"></i><div><span class="soluk">${ad}</span><b>${soz}</b><span class="soluk">${alt}</span></div></li>`

/* ---------- uyarılar ----------
   Kural: şu andan başlayarak bugün, yarın ve öbür gün. Eşikler bu sitenin seçimidir, resmî uyarı değildir. */
export function uyarilar(h) {
  const H = h.hourly, simdi = h.current.time.slice(0, 13) + ':00', bugun = h.current.time.slice(0, 10), l = []
  for (const g of h.daily.time.slice(0, 3)) {
    const i = H.time.map((t, i) => t.startsWith(g) && t >= simdi ? i : -1).filter(i => i >= 0); if (!i.length) continue
    const al = k => i.map(j => H[k][j]).filter(v => v != null), top = k => al(k).reduce((a, b) => a + b, 0), ad = gunSoz(g, bugun)
    const ruz = Math.max(0, ...al('wind_gusts_10m')), yag = top('precipitation'), kar = top('snowfall'), en = Math.min(99, ...al('temperature_2m')), his = Math.max(-99, ...al('apparent_temperature')), kod = al('weather_code')
    const ekle = (ag, tur, soz) => l.push({ ag, tur, g, soz: `<b>${ad} ${soz[0]}</b> ${soz[1]}` })
    if (ruz >= 60) ekle(ruz >= 80 ? 2 : 1, 'ruzgar', [ruz >= 80 ? 'fırtına bekleniyor.' : 'kuvvetli rüzgâr bekleniyor.', `Hamleler ${nf(ruz)} km/sa olabilir. Balkondaki eşyalar ve ağaç altları risk oluşturabilir.`])
    if (kar >= 5) ekle(kar >= 20 ? 2 : 1, 'kar', ['yoğun kar bekleniyor.', `Yaklaşık ${nf(kar)} cm yağabilir. Yolculukta kış lastiği ve zincir gerekebilir.`])
    else if (yag >= 30) ekle(yag >= 70 ? 2 : 1, 'yagmur', [yag >= 70 ? 'çok kuvvetli yağış bekleniyor.' : 'kuvvetli yağış bekleniyor.', `Yaklaşık ${nf(yag)} mm yağabilir. Dere yatakları ve alt geçitler tehlikeli olabilir.`])
    if (kod.some(k => [56, 57, 66, 67].includes(k))) ekle(2, 'buz', ['buzlanan yağmur olabilir.', 'Yollar aniden kayganlaşabilir. Yolculuklar aksayabilir.'])
    if (kod.some(k => k >= 95)) ekle(1, 'simsek', ['gök gürültülü fırtına olabilir.', 'Şimşek sırasında açık alanlar ve ağaç altları tehlikelidir.'])
    if (en <= -10) ekle(en <= -20 ? 2 : 1, 'soguk', ['çok soğuk olacak.', `En düşük ${nf(en)}°. Su boruları donabilir, sokak hayvanları zorlanabilir.`])
    if (his >= 38) ekle(his >= 43 ? 2 : 1, 'sicak', ['aşırı sıcak bekleniyor.', `Hissedilen ${nf(his)}° olabilir. 11.00 ile 16.00 arasında güneş riskli olabilir.`])
  }
  // Aynı tür uyarıdan yalnız en ağırı kalsın
  return l.sort((a, b) => b.ag - a.ag || a.g.localeCompare(b.g)).filter((u, i, t) => t.findIndex(k => k.tur === u.tur) === i).slice(0, 3)
}
export function uyariCiz(h) {
  const l = uyarilar(h); $('uyarikart').hidden = !l.length; if (!l.length) return
  $('uyarikart').dataset.ag = l[0].ag
  $('uyariliste').innerHTML = l.map(u => `<li>${u.soz}</li>`).join('')
}

/* ---------- hafta sonu ---------- */
export function haftaSonuCiz(h) {
  const d = h.daily, gun = d.time.map((t, i) => ({ t, i, g: new Date(t + 'T00:00Z').getUTCDay() })), c = gun.find(x => x.g === 6), l = gun.filter(x => x.i === c.i || x.i === c.i + 1)
  const bak = l.map(({ t, i }) => {
    const [tur, ad] = kodla(d.weather_code[i]), a = d.temperature_2m_min[i], b = d.temperature_2m_max[i], y = d.precipitation_probability_max[i] ?? 0, r = d.wind_gusts_10m_max[i], yas = y >= 50 || (islak(tur) && y >= 30)
    const soz = tur === 'kar' && y >= 40 ? 'Kar keyfi yapılabilir, yollar kaygan olabilir.' : yas ? 'Sinema, müze ya da ev günü için uygun.' : r >= 50 ? 'Kuru ama rüzgârlı. Korunaklı yerler daha rahat.' : b >= 32 ? 'Sıcak olacak. Sabah ve akşamüstü daha rahat.' : b >= 16 ? 'Piknik ve gezi için güzel bir gün.' : b >= 8 ? 'Yürüyüş için uygun, ceket gerekir.' : 'Kuru ama soğuk. Kısa gezi ve sıcak bir çay iyi gider.'
    return { kar: tur === 'kar', yas, b, r, p: (yas ? 40 : 0) + y / 4 + Math.abs(b - 22) + Math.max(0, r - 35) / 3, t, html: `<div class="hsgun">${simge(tur, true, 76)}<div><h3>${buyut(gunAdi(t))} <small>${new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC' })}</small></h3><p class="deger">${nf(b)}° <small>gece ${nf(a)}°</small></p><p class="soluk">${ad}, yağış ihtimali %${nf(y)}</p><p>${soz}</p></div></div>` }
  })
  const fark = bak.length > 1 ? bak[0].p - bak[1].p : 0
  const iyi = bak[fark > 0 ? 1 : 0]; kediGiydir('hskart', 'gezi', { yagis: iyi.yas && !iyi.kar, his: iyi.kar ? 0 : iyi.b, hamle: iyi.r })
  $('hsbaslik').textContent = bak.length < 2 || Math.abs(fark) < 4 ? 'Hafta sonu nasıl?' : `Hafta sonu dışarısı için ${gunAdi(bak[fark < 0 ? 0 : 1].t)} daha iyi`
  $('hsgunler').innerHTML = bak.map(x => x.html).join(''); $('hsnot').hidden = c.i < 6
}

/* ---------- deniz ---------- */
export function denizCiz(h, m, yer) {
  const kiyi = m?.daily?.wave_height_max?.[0] != null && uzaklik(yer.enlem, yer.boylam, m.latitude, m.longitude) < 20
  $('denizicerik').hidden = !kiyi; $('denizyok').hidden = kiyi
  if (!kiyi) { $('denizyok').textContent = m ? `${yer.ad} kıyıda değil. Dalga ve rüzgâr bilgisi kıyı şehirlerinde gösterilir.` : 'Deniz verisi şu an alınamadı. Biraz sonra yeniden denenebilir.'; return }
  const w = m.daily, d = h.daily, su = m.current?.sea_surface_temperature, bugun = h.current.time.slice(0, 10)
  $('denizozet').textContent = su == null ? '' : `Deniz suyu ${nf(su)}°. ${su >= 24 ? 'Yüzmek için çok güzel.' : su >= 21 ? 'Yüzmek için uygun.' : su >= 18 ? 'Yüzmek için serin.' : 'Yüzmek için soğuk.'}`
  $('denizgun').innerHTML = w.time.map((t, i) => {
    const j = d.time.indexOf(t), y = w.wave_height_max[i], r = d.wind_gusts_10m_max[j], f = d.weather_code[j] >= 95; if (y == null || r == null) return ''
    const s = y < .5 && r < 30 && !f ? [1, 'Sakin'] : y < 1.25 && r < 45 && !f ? [2, 'Dikkat gerekir'] : [3, 'Küçük tekneye uygun değil']
    return `<li><b>${gunSoz(t, bugun)}</b><span class="durumsoz"><i class="isaret d${s[0]}" aria-hidden="true"></i>${s[1]}</span><span>Dalga ${nf(y, 1)} m</span><span>Hamle ${nf(r)} km/sa</span></li>`
  }).join('')
}

/* ---------- bahçe ve tarım ---------- */
export function bahceCiz(h) {
  const d = h.daily, H = h.hourly, bugun = h.current.time.slice(0, 10), b = Math.max(0, H.time.indexOf(h.current.time.slice(0, 13) + ':00')), o = []
  const don = d.temperature_2m_min.slice(1, 8).map((v, i) => ({ v, t: d.time[i + 1] })).filter(x => x.v <= 2)
  const ilk = don[0], sert = don.length ? don.reduce((a, x) => x.v < a.v ? x : a) : null
  o.push(!ilk ? isaretli(1, 'Don', 'Risk görünmüyor', `7 günün en düşüğü ${nf(Math.min(...d.temperature_2m_min.slice(1, 8)))}°.`) : isaretli(sert.v <= 0 ? 3 : 2, 'Don', `${gunSoz(ilk.t, bugun).replace(/^(?!Yarın).*/, '$& sabahı').replace('Yarın', 'Yarın sabah')} ${ilk.v <= 0 ? 'don bekleniyor' : 'don olabilir'}`, `En soğuk sabah ${gunSoz(sert.t, bugun).toLocaleLowerCase('tr')}, ${nf(sert.v)}°. Hassas bitkiler örtülmeli.`))
  const top = k => d[k].slice(0, 7).reduce((a, v) => a + (v ?? 0), 0), yag = top('precipitation_sum'), kayip = top('et0_fao_evapotranspiration'), ek = kayip - yag, soguk = Math.max(...d.temperature_2m_max.slice(0, 7)) < 10
  o.push(isaretli(ek > 15 && !soguk ? 2 : 1, 'Sulama', ek > 15 && !soguk ? 'Sulama gerekebilir' : ek > 0 ? 'Acil ihtiyaç yok' : 'Yağış yeterli görünüyor', `7 günde ${nf(yag)} mm yağış, ${nf(kayip)} mm buharlaşma bekleniyor.`))
  // İlaçlama: gündüz, sakin rüzgâr, 5 ile 28 derece arası ve sonraki 6 saat yağışsız üç saatlik ilk aralık
  const iyi = i => H.is_day[i] && H.wind_speed_10m[i] <= 12 && H.temperature_2m[i] >= 5 && H.temperature_2m[i] <= 28 && [0, 1, 2, 3, 4, 5, 6].every(k => (H.precipitation[i + k] ?? 9) < .1 && (H.precipitation_probability[i + k] ?? 99) < 30)
  let s = -1; for (let i = b + 1; i < b + 120; i++) if (iyi(i) && iyi(i + 1) && iyi(i + 2)) { s = i; break }
  o.push(s < 0 ? isaretli(3, 'İlaçlama', 'Uygun aralık yok', 'Beş gün içinde sakin, ılık ve kuru üç saat görünmüyor.') : isaretli(1, 'İlaçlama', `${gunSoz(H.time[s].slice(0, 10), bugun)} ${H.time[s].slice(11, 13)}.00 civarı`, 'Rüzgâr sakin, sonrasında 6 saat yağış beklenmiyor. Ürün etiketi esas alınmalı.'))
  const tp = H.soil_temperature_6cm?.[b]
  if (tp != null) o.push(isaretli(tp >= 10 ? 1 : 2, 'Toprak', `${nf(tp)}°`, tp >= 15 ? 'Yazlık sebze ekimi için yeterince sıcak.' : tp >= 10 ? 'Serin iklim sebzeleri için uygun.' : 'Çoğu tohum için henüz soğuk.'))
  $('bahceliste').innerHTML = o.join('')
}

/* ---------- kayak ---------- */
const PIST = [['Uludağ', 'Bursa', 40.10, 29.13, 2000], ['Palandöken', 'Erzurum', 39.84, 41.28, 2500], ['Erciyes', 'Kayseri', 38.54, 35.50, 2500], ['Kartalkaya', 'Bolu', 40.60, 31.79, 1900], ['Sarıkamış', 'Kars', 40.31, 42.59, 2300], ['Kartepe', 'Kocaeli', 40.65, 30.09, 1500], ['Davraz', 'Isparta', 37.78, 30.73, 1700], ['Ilgaz', 'Kastamonu', 41.05, 33.73, 1850]]
let pist = null
export async function kayakCiz(yer) {
  try {
    pist ??= await getir('https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({ latitude: PIST.map(p => p[2]).join(), longitude: PIST.map(p => p[3]).join(), elevation: PIST.map(p => p[4]).join(), daily: 'snowfall_sum,temperature_2m_max', hourly: 'snow_depth', forecast_days: 7, timezone: 'Europe/Istanbul' }))
    const sa = +new Date(Date.now() + 108e5).toISOString().slice(11, 13)
    const l = PIST.map((p, i) => ({ ad: p[0], il: p[1], km: uzaklik(yer.enlem, yer.boylam, p[2], p[3]), kar: 100 * (pist[i].hourly.snow_depth[sa] ?? 0), yeni: pist[i].daily.snowfall_sum.reduce((a, v) => a + (v ?? 0), 0), t: pist[i].daily.temperature_2m_max[0] })).sort((a, b) => b.kar - a.kar)
    const mx = Math.max(50, ...l.map(x => x.kar)), ek = l.reduce((a, x) => x.yeni > a.yeni ? x : a)
    $('kayakozet').textContent = l[0].kar < 5 ? 'Merkezlerde şu an kayda değer kar görünmüyor.' : `En kalın kar ${l[0].ad} çevresinde, yaklaşık ${nf(l[0].kar)} cm.` + (ek.yeni >= 3 ? ` Bu hafta en çok yeni kar ${ek.ad} için bekleniyor.` : '')
    $('kayakliste').innerHTML = l.map(x => `<li><span><b>${x.ad}</b><small>${x.il}, ${nf(x.km)} km</small></span><span class="karcubuk" aria-hidden="true"><i style="width:${100 * x.kar / mx}%"></i></span><span><b>${nf(x.kar)} cm</b><small>${x.yeni >= .5 ? `7 günde +${nf(x.yeni)} cm` : 'yeni kar yok'}</small></span></li>`).join('')
  } catch { $('kayakozet').textContent = 'Kar bilgisi şu an alınamadı. Biraz sonra yeniden denenebilir.' }
}

/* ---------- iki şehri karşılaştır ---------- */
let kNo = 0
export function karsiHazirla(yerler, yer, h) {
  const s = $('karsisec'), kayit = oku('kayitli', []).filter(k => uzaklik(k.enlem, k.boylam, yer.enlem, yer.boylam) > 5), iller = yerler.filter(y => !y[1]).sort((a, b) => a[0].localeCompare(b[0], 'tr')), eski = s.value
  const sec = (ad, e, b) => `<option value="${e},${b}">${kac(ad)}</option>`
  s.innerHTML = (kayit.length ? `<optgroup label="Kayıtlı şehirler">${kayit.map(k => sec(k.ad, k.enlem, k.boylam)).join('')}</optgroup>` : '') + `<optgroup label="İller">${iller.map(y => sec(y[0], y[2], y[3])).join('')}</optgroup>`
  const deger = ad => { const y = iller.find(y => y[0] === ad); return y && `${y[2]},${y[3]}` }
  s.value = [...s.options].some(o => o.value === eski) && eski ? eski : kayit[0] ? `${kayit[0].enlem},${kayit[0].boylam}` : deger(yer.ad === 'İstanbul' ? 'Ankara' : 'İstanbul')
  s.onchange = () => karsiCiz(yer, h); karsiCiz(yer, h)
}
async function karsiCiz(yer, h) {
  const no = ++kNo, s = $('karsisec'), [e, b] = s.value.split(','), ad = s.selectedOptions[0].textContent; $('karsisonuc').innerHTML = '<p class="soluk">Karşılaştırılıyor…</p>'
  try {
    const k = await getir('https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({ latitude: e, longitude: b, timezone: 'Europe/Istanbul', forecast_days: 7, current: 'temperature_2m,apparent_temperature,weather_code,wind_speed_10m,is_day', daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' })); if (no !== kNo) return
    const fark = k.daily.temperature_2m_max[1] - h.daily.temperature_2m_max[1], yg = x => x.daily.precipitation_probability_max.slice(0, 7).filter(v => v >= 50).length
    const st = (ad, f) => `<tr><th scope="row">${ad}</th><td>${f(h)}</td><td>${f(k)}</td></tr>`
    $('karsisonuc').innerHTML = `<p class="giriscumle">${Math.abs(fark) < 1 ? 'Yarın iki şehirde sıcaklık hemen hemen aynı.' : `Yarın ${kac(ad)} ${nf(Math.abs(fark))}° daha ${fark > 0 ? 'sıcak' : 'soğuk'}.`}</p><div class="tablo"><table class="karsi"><thead><tr><td></td><th scope="col">${kac(yer.ad)}</th><th scope="col">${kac(ad)}</th></tr></thead><tbody>${[
      st('Şimdi', x => `${simge(kodla(x.current.weather_code)[0], !!x.current.is_day, 34)} ${nf(x.current.temperature_2m)}°`), st('Hissedilen', x => nf(x.current.apparent_temperature) + '°'), st('Rüzgâr', x => nf(x.current.wind_speed_10m) + ' km/sa'),
      st('Yarın', x => `${nf(x.daily.temperature_2m_min[1])}° / ${nf(x.daily.temperature_2m_max[1])}°`), st('Yarın yağış ihtimali', x => '%' + nf(x.daily.precipitation_probability_max[1])), st('7 günde yağışlı gün', x => yg(x))].join('')}</tbody></table></div>`
  } catch { if (no === kNo) $('karsisonuc').innerHTML = '<p class="soluk">Karşılaştırma şu an yapılamadı. Biraz sonra yeniden denenebilir.</p>' }
}
