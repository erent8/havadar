// Karadeniz sahnesi (yayla-sahil, sis, dalga, yamaç, çay-fındık) ve motosiklet puanı
import { $, kac, getir, uzaklik } from './ortak.js'

const nf = (v, b = 0) => { const y = Number(v).toFixed(b); return (+y === 0 ? (0).toFixed(b) : y).replace('.', ',') }, sa = t => t.slice(11, 16).replace(':', '.'), buyut = s => s[0].toLocaleUpperCase('tr') + s.slice(1)
export const YAYLA = [['Ayder', 40.953, 41.102], ['Pokut', 40.96, 41.021], ['Huser', 40.972, 41.117], ['Gito', 40.903, 40.914], ['Elevit', 40.856, 41.013], ['Anzer', 40.592, 40.518], ['Kafkasör', 41.152, 41.772], ['Borçka Karagöl', 41.385, 41.854], ['Şavşat Karagöl', 41.308, 42.484], ['Sultanmurat', 40.644, 40.151], ['Hıdırnebi', 40.967, 39.433], ['Kadırga', 40.722, 39.334], ['Zigana', 40.642, 39.4], ['Bektaş', 40.65, 38.243], ['Çambaşı', 40.627, 37.963], ['Perşembe', 40.627, 37.298], ['Yedigöller', 40.941, 31.756], ['Abant', 40.605, 31.28]]
const KARA = 'Artvin,Rize,Trabzon,Giresun,Ordu,Samsun,Sinop,Kastamonu,Bartın,Zonguldak,Karabük,Bolu,Düzce,Gümüşhane,Bayburt'.split(','); export const CAY = 'Artvin,Rize,Trabzon,Giresun'.split(','), FINDIK = 'Ordu,Giresun,Samsun,Trabzon,Rize,Artvin,Düzce,Sakarya,Zonguldak,Bartın,Kastamonu,Sinop,Kocaeli'.split(',')
export const yakinYayla = (yer, n = 5) => YAYLA.map(y => ({ ad: y[0], e: y[1], b: y[2], km: uzaklik(yer.enlem, yer.boylam, y[1], y[2]) })).filter(y => y.km <= 90).sort((a, b) => a.km - b.km).slice(0, n)
export const yoreMi = (yer, il) => KARA.includes(il) && yakinYayla(yer, 1).length > 0

/* ---------- hesaplar ---------- */
// Yaylada sis: hava neme doymuş ve alçak bulut göğü kaplamışsa ya da model sis diyorsa
export const sisMi = (h, i) => h.weather_code[i] === 45 || h.weather_code[i] === 48 || h.relative_humidity_2m[i] >= 96 && h.cloud_cover_low[i] >= 80
export function sisSoz(h, b) { // önümüzdeki 24 saat
  const l = Array.from({ length: 24 }, (_, k) => sisMi(h, b + k)), n = l.filter(Boolean).length, s = k => (h.time[b + k].slice(0, 10) === h.time[b].slice(0, 10) ? '' : 'yarın ') + sa(h.time[b + k]); if (!n) return 'Beklenmiyor'; if (n >= 20) return 'Gün boyu olabilir'
  if (l[0]) { const a = l.findIndex((x, k) => !x && !l[k + 1]); return a < 0 ? 'Gün boyu olabilir' : `Şu an olabilir, ${s(a)} civarı açılıyor` } const a = l.indexOf(true); return `${buyut(s(a))} civarı çökebilir`
}
export const denizAdi = m => m < .5 ? 'Sakin' : m < 1.25 ? 'Hafif dalgalı' : m < 2.5 ? 'Dalgalı' : m < 4 ? 'Kaba dalgalı' : 'Çok kaba dalgalı'
// Yamaç: 24 saatlik en yüksek ve 72 saatlik toplam yağış. Resmî bir eşik yok; 50 ve 100 mm bu sitenin seçimi
export function yamac(H, b0) {
  const y = i => H.precipitation[i] ?? 0; let en = 0; for (let k = 0; k <= 48; k++) { let t = 0; for (let j = 0; j < 24; j++) t += y(b0 + k + j); en = Math.max(en, t) } let top = 0; for (let k = 0; k < 72; k++) top += y(b0 + k); return { en, top, risk: en >= 50 || top >= 100 }
}
// Çay ve fındık: üç gün önceden don ve kuvvetli yağış. 500 metre için sıcaklık 100 metrede 0,65° düşürülür
export function bahce(D, g0, yuk, il) {
  const cay = CAY.includes(il), fin = FINDIK.includes(il); if (!cay && !fin || yuk > 600) return null
  const ay = +D.time[g0].slice(5, 7), mev = ay >= 3 && ay <= 5, ad = cay && fin ? 'Çay ve fındık' : cay ? 'Çay' : 'Fındık', gun = k => k === 1 ? 'yarın' : new Date(D.time[g0 + k]).toLocaleDateString('tr-TR', { weekday: 'long', timeZone: 'UTC' }), l = [1, 2, 3].filter(k => D.temperature_2m_min[g0 + k] != null)
  const d = l.reduce((a, k) => D.temperature_2m_min[g0 + k] < D.temperature_2m_min[g0 + a] ? k : a, l[0]), alt = D.temperature_2m_min[g0 + d], ust = yuk < 500 ? alt - (500 - yuk) * .0065 : alt, yk = l.find(k => D.precipitation_sum[g0 + k] >= 50), u = []
  const yer = yuk < 400 ? `Aşağıda ${nf(alt)}°, 500 metrede yaklaşık ${nf(ust)}°.` : `En düşük ${nf(alt)}°.`
  if (mev && ust <= 0) u.push([`${ad} için don`, `${buyut(gun(d))} don görünüyor. ${yer} Yeni sürgün ve çiçek zarar görebilir.`]); else if (mev && cay && ust <= 4) u.push(['Çay için soğuk', `${buyut(gun(d))} soğuk geçiyor. ${yer} Taze çay sürgünü 4 derecenin altında etkilenebilir.`])
  if (yk) u.push([`${ad} için kuvvetli yağış`, `${buyut(gun(yk))} yaklaşık ${nf(D.precipitation_sum[g0 + yk])} mm yağış bekleniyor.`])
  return { ad, u, soz: u[0]?.[1] ?? (mev ? `3 gün don görünmüyor, en düşük ${nf(alt)}°` : '3 gün kuvvetli yağış görünmüyor') }
}

/* ---------- motosiklet: her saate 10 üzerinden hava puanı ---------- */
export function motorPuan(H, i) {
  const n = [], g = H.wind_gusts_10m[i] ?? 0, t = H.temperature_2m[i], his = H.apparent_temperature[i], mm = H.precipitation[i] ?? 0, k = H.weather_code[i], kar = j => (k => k >= 71 && k <= 77 || k === 85 || k === 86)(H.weather_code[j]), son = s => Array.from({ length: s }, (_, j) => i - j).filter(j => j >= 0)
  let p = 10, tavan = 10; const dus = (x, s) => { p -= x; n.push([x, s]) }, sinir = (x, s) => { tavan = Math.min(tavan, x); n.push([10 - x + 5, s]) }
  if (g >= 75) sinir(1, 'Fırtına'); else if (g >= 60) sinir(3, 'Çok sert rüzgâr'); else if (g > 30) dus((g - 30) / 7, g >= 45 ? 'Sert rüzgâr' : 'Rüzgâr hamleli')
  const yag = mm >= .1 && (H.precipitation_probability[i] ?? 100) >= 40, islak = son(3).some(j => H.precipitation[j] >= .2), islak6 = son(7).some(j => H.precipitation[j] >= .2)
  if (yag && kar(i)) sinir(1, 'Kar'); else if ([56, 57, 66, 67].includes(k)) sinir(0, 'Donan yağmur'); else if (yag) dus(Math.min(6, 3 + mm * .8), mm >= 3 ? 'Kuvvetli yağmur' : 'Yağmur'); else if (islak) dus(2.5, 'Yol ıslak')
  if (t <= 2 && (islak6 || kar(i) || H.relative_humidity_2m[i] >= 92)) sinir(2, 'Gizli buz olabilir'); else if (t <= 3) dus(2, 'Yol çok soğuk')
  if (k >= 95) sinir(2, 'Gök gürültüsü'); if (k === 45 || k === 48) dus(3, 'Sis')
  if (his < 0) dus(2, 'Dondurucu soğuk'); else if (his < 6) dus(1, 'Soğuk'); else if (his >= 38) dus(2, 'Aşırı sıcak'); else if (his >= 33) dus(1, 'Sıcak')
  return { p: Math.floor(Math.max(0, Math.min(p, tavan))), n: n.sort((a, b) => b[0] - a[0]).map(x => x[1]) }
}
export const motorSoz = p => p >= 8 ? 'Rahat sürüş havası' : p >= 6 ? 'Dikkat isteyen hava' : p >= 4 ? 'Zor bir hava' : 'Yola çıkmamak daha iyi', motorRenk = p => p >= 8 ? '#8fe3b0' : p >= 6 ? '#ffe08a' : p >= 4 ? '#ffb27d' : '#ff8fa0'
export function motorCiz(H, b0) {
  const l = Array.from({ length: 24 }, (_, k) => motorPuan(H, b0 + k)), saat = k => k ? `${H.time[b0 + k].slice(0, 10) === H.time[b0].slice(0, 10) ? 'Bugün' : 'Yarın'} ${sa(H.time[b0 + k])}` : 'Şimdi', B = $('mbar'), R = $('mcubuk')
  B.innerHTML = l.map(x => `<i style="--h:${8 + x.p * 9.2}%;--r:${motorRenk(x.p)}"></i>`).join(''); const git = k => { const x = l[k]; $('mpuan').textContent = x.p; $('msaat').textContent = saat(k); $('msoz').textContent = motorSoz(x.p); $('mneden').textContent = x.n.length ? buyut(x.n.slice(0, 3).join(', ').toLocaleLowerCase('tr')) : 'Yağış yok, rüzgâr zayıf'; R.setAttribute('aria-valuetext', `${saat(k)}, ${x.p} puan`);[...B.children].forEach((e, j) => e.classList.toggle('sec', j === k)) }
  R.value = 0; R.oninput = () => git(+R.value); git(0); let en = 0, puan = k => l[k].p + l[k + 1].p + l[k + 2].p; for (let k = 1; k < 22; k++) if (puan(k) > puan(en)) en = k; const dip = l.reduce((a, x, k) => x.p < l[a].p ? k : a, 0)
  $('mozet').innerHTML = `<div class="puan"><small>En iyi aralık</small><b>${sa(H.time[b0 + en])}–${sa(H.time[b0 + en + 3])}</b><p>Ortalama ${nf(puan(en) / 3)} puan</p></div><div class="puan"><small>En zor saat</small><b>${sa(H.time[b0 + dip])}</b><p>${l[dip].p} puan${l[dip].n[0] ? `, ${l[dip].n[0].toLocaleLowerCase('tr')}` : ''}</p></div>`
}

/* ---------- sahne ---------- */
const depo = new Map
function yoreAl(yer) {
  const ad = yer.enlem.toFixed(3) + yer.boylam.toFixed(3), v = depo.get(ad); if (v && Date.now() - v.an < 9e5) return v.s; const y = yakinYayla(yer)
  const s = Promise.all([getir('https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({ latitude: y.map(x => x.e).join(), longitude: y.map(x => x.b).join(), timezone: 'Europe/Istanbul', forecast_days: 3, hourly: 'temperature_2m,relative_humidity_2m,cloud_cover_low,weather_code,precipitation,snow_depth' })), getir('https://marine-api.open-meteo.com/v1/marine?' + new URLSearchParams({ latitude: yer.enlem, longitude: yer.boylam, timezone: 'Europe/Istanbul', forecast_days: 3, current: 'wave_height,sea_surface_temperature', hourly: 'wave_height' })).catch(() => null)]).then(([h, d]) => ({ y: y.map((x, i) => ({ ...x, m: [h].flat()[i].elevation, h: [h].flat()[i].hourly })), d: d?.current?.wave_height != null && uzaklik(yer.enlem, yer.boylam, d.latitude, d.longitude) <= 25 ? d : null }))
  s.catch(() => depo.delete(ad)); depo.set(ad, { an: Date.now(), s }); return s
}
const SIM = { sis: '<path d="M4 9h12M7 13h13M4 17h11M8 5h9"/>', deniz: '<path d="M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0"/>', yamac: '<path d="M3 20L10 7l4 6 2-3 5 10zM15 4v2M18 5v2"/>', cay: '<path d="M12 21V11M12 13c-5 0-7-3-7-7 4 0 7 2 7 7zM12 11c0-4 2-6 7-6 0 4-2 7-7 7"/>' }
const satir = (k, a, s, u) => `<li class="${u ? 'uyar' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true">${SIM[k]}</svg><div><small>${a}</small><b>${s}</b></div></li>`
export function dag({ ad, t0, yuk, y, t1, sis, kar, dalga }) { // deniz, sahil ve yayla tek çizimde
  const g = dalga == null ? 0 : Math.min(9, 2 + dalga * 3), su = `M-40 184${Array.from({ length: 6 }, (_, i) => `q15 ${-g} 30 0t30 0`).join('')}V214H-40Z`
  return `<svg viewBox="0 0 340 208" role="img" aria-label="${kac(ad)} ${nf(t0)} derece, ${y.ad} yaylası ${nf(t1)} derece"><defs><clipPath id="dagk"><rect width="340" height="208" rx="26"/></clipPath><linearGradient id="dagr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f7f73"/><stop offset="1" stop-color="#1f4f4a"/></linearGradient></defs><g clip-path="url(#dagk)" stroke="none"><path d="M90 208C150 130 180 96 214 70L240 34 262 58 290 22 340 74V208Z" fill="#2c5f66" opacity=".55"/>${kar ? '<path d="M222 59L240 34l12 14 10 10 28-36 24 25-14 8-12-9-14 14-12-8-14 12z" fill="#fff" opacity=".85"/>' : ''}<path d="M40 208C96 176 128 160 164 138 204 114 226 92 262 88c34-4 50 14 78 28v92z" fill="url(#dagr)"/>${dalga == null ? '' : `<path class="dalgac" d="${su}" fill="#4a9fe0"/>`}${sis ? '<g class="sisb" fill="#fff"><ellipse cx="236" cy="104" rx="84" ry="13" opacity=".5"/><ellipse cx="290" cy="90" rx="76" ry="11" opacity=".55"/><ellipse cx="190" cy="122" rx="60" ry="9" opacity=".35"/></g>' : ''}<circle cx="262" cy="88" r="6" fill="#ffe6a8"/><circle cx="92" cy="180" r="6" fill="#ffe6a8"/></g><text class="d" x="262" y="${kar ? 14 : 14}">${nf(t1)}°</text><text x="262" y="148" class="ak">${y.ad}, ${nf(Math.round(y.m / 10) * 10)} m</text><text class="d" x="92" y="146">${nf(t0)}°</text><text x="92" y="165">${kac(ad.slice(0, 16))}</text></svg>`
}
export async function yoreCiz({ yer, H, C, b0, bah, gecerli, kagitAc, simge, kodla }) {
  $('yliste').innerHTML = ''; $('ydag').innerHTML = ''; $('ybas').textContent = 'Yaylalara bakılıyor…'; let v; try { v = await yoreAl(yer) } catch (e) { console.warn(e); if (gecerli()) $('ybas').textContent = 'Yayla havası şu an alınamadı'; return } if (!gecerli()) return
  const y = v.y[0], b = Math.max(0, y.h.time.indexOf(H.time[b0])), t1 = y.h.temperature_2m[b], f = Math.round(C.temperature_2m) - Math.round(t1), kar = (y.h.snow_depth[b] ?? 0) * 100, ym = yamac(H, b0), dw = v.d?.current.wave_height
  $('ybas').textContent = Math.abs(f) < 1 ? 'Yayla ile aşağısı aynı sıcaklıkta' : `Yayla ${Math.abs(f)}° daha ${f > 0 ? 'soğuk' : 'sıcak'}`; $('ydag').innerHTML = dag({ ad: yer.ad, t0: C.temperature_2m, y, t1, sis: sisMi(y.h, b), kar: kar >= 1, dalga: dw })
  const o = [satir('sis', `${y.ad} yaylası${kar >= 1 ? `, yerde ${nf(kar)} cm kar` : ''}`, `Sis ${sisSoz(y.h, b).toLocaleLowerCase('tr')}`)]
  if (v.d) { const s = v.d.hourly.time.indexOf(H.time[b0]), l = v.d.hourly.wave_height.slice(s, s + 24).map(x => x ?? 0), en = Math.max(...l), k = l.indexOf(en); o.push(satir('deniz', `Deniz${v.d.current.sea_surface_temperature == null ? '' : `, su ${nf(v.d.current.sea_surface_temperature)}°`}`, `${denizAdi(dw)}, ${nf(dw, 1)} m${en - dw >= .3 ? `. ${sa(H.time[b0 + k])} civarı ${nf(en, 1)} m` : ''}`)) }
  o.push(ym.risk ? satir('yamac', 'Yamaçlar', `3 günde ${nf(ym.top)} mm yağış. Dik yamaçta toprak kayabilir`, 1) : satir('yamac', 'Yamaçlara düşecek yağış', `3 günde yaklaşık ${nf(ym.top)} mm`)); if (bah) o.push(satir('cay', bah.ad, bah.u.length ? bah.u[0][1].split('. ')[0] : bah.soz, bah.u.length))
  $('yliste').innerHTML = o.join('')
  $('ytum').onclick = () => kagitAc(`<h2>Yakındaki yaylalar</h2><ul class="yaylalar">${v.y.map(x => { const n = x.h, k = (n.snow_depth[b] ?? 0) * 100; return `<li>${simge(kodla(n.weather_code[b])[0], true)}<div><b>${x.ad}</b><small>${nf(Math.round(x.m / 10) * 10)} m, ${nf(x.km)} km. Sis: ${sisSoz(n, b).toLocaleLowerCase('tr')}${k >= 1 ? `. Kar ${nf(k)} cm` : ''}</small></div><strong>${nf(n.temperature_2m[b])}°</strong></li>` }).join('')}</ul>${bah?.u.length ? bah.u.map(([a, s]) => `<p class="buyuk">${a}<br><small>${s}</small></p>`).join('') : ''}<p><small>Uzaklık kuş uçuşudur. Sis, nem ve alçak buluttan hesaplanan bir ihtimaldir. Yağış notu heyelan uyarısı değildir, resmî uyarılar <a href="https://www.mgm.gov.tr/meteouyari/turkiye.aspx">MGM</a> ve <a href="https://www.afad.gov.tr/">AFAD</a> tarafından yayımlanır.</small></p>`)
}
