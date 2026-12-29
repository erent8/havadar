// Sahnelerin hesapları: simgeler, günlük öneriler, uyarı, tahmin güveni, ay ve gece göğü. Ekrana dokunmaz, ayrıca sınanabilir.
const kis = (x, a, b) => Math.max(a, Math.min(b, x)), R = Math.PI / 180, SAAT = 36e5
const sa = t => t.slice(11, 13) + '.' + t.slice(14, 16)

/* ---------- yumuşak simgeler ---------- */
const BULUT = y => `<path fill="url(#bulutG)" stroke="none" transform="translate(0 ${y})" d="M14 34a8 8 0 0 1-.6-16A11 11 0 0 1 34.500 15.500 9.300 9.300 0 0 1 35 34z"/>`, GUNES = (x, y, r) => `<g class="isin" style="transform-origin:${x}px ${y}px">${Array.from({ length: 8 }, (_, i) => { const a = i * 45 * R, p = q => `${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`; return `<path d="M${p(r + 3.5)}L${p(r + 6.5)}"/>` }).join('')}</g><circle fill="url(#gunesG)" stroke="none" cx="${x}" cy="${y}" r="${r}"/>`
const AY = (x, y, o) => `<path fill="url(#ayG)" stroke="none" transform="translate(${x} ${y}) scale(${o})" d="M7 6.500A11 11 0 1 1-4-10.500 9 9 0 0 0 7 6.500z"/>`, DAMLA = (...x) => x.map((v, i) => `<path class="dm" style="animation-delay:${-i * .37}s" d="M${v} 37l-1.800 5"/>`).join(''), TANE = (...x) => x.map((v, i) => `<circle fill="#eef4ff" stroke="none" class="kr" style="animation-delay:${-i * .6}s" cx="${v}" cy="${39 + i % 2 * 3}" r="1.900"/>`).join('')
const CIZ = {
  acik: g => g ? GUNES(24, 24, 9.5) : AY(24, 24, 1.3), parcali: g => (g ? GUNES(32, 15, 7) : AY(32, 13, -.95)) + BULUT(5), bulutlu: () => `<g opacity=".55" transform="translate(9 -5) scale(.8)">${BULUT(0)}</g>` + BULUT(4), sis: () => BULUT(-3) + '<path class="ss" d="M12 37h24M16 42h17"/>',
  yagmur: () => BULUT(-1) + DAMLA(17, 25, 33), saganak: g => (g ? GUNES(33, 12, 6) : AY(33, 12, -.8)) + BULUT(-1) + DAMLA(19, 30), kuvvetli: () => BULUT(-1) + DAMLA(14, 21, 28, 35), kar: () => BULUT(-1) + TANE(15, 24, 33), karma: () => BULUT(-1) + DAMLA(17, 33) + TANE(25), firtina: () => BULUT(-2) + '<path fill="#ffe08a" stroke="none" class="sm" d="M26 31l-6 8h5l-2 7 8-9.500h-5l3-5.500z"/>' }
export const simge = (tur, g = true, canli = false) => `<svg class="si${canli ? ' canli' : ''}" viewBox="0 0 48 48" aria-hidden="true">${CIZ[tur](g)}</svg>`

/* ---------- günlük öneriler ---------- */
const doyma = t => .6108 * Math.exp(17.27 * t / (t + 237.3)) // kPa
export function oneriler(H, D, b0, g0) {
  const bug = H.time[b0].slice(0, 10), st = i => +H.time[i].slice(11, 13), gun = i => H.time[i].slice(0, 10) === bug ? 'bugün' : 'yarın', yag = i => H.precipitation[i] >= .1 || H.precipitation_probability[i] >= 55, kar = i => { const k = H.weather_code[i]; return k >= 71 && k <= 77 || k === 85 || k === 86 }
  // Giysi: gün içindeyse bugünün kalanı, akşamsa yarının gündüzü
  let l = Array.from({ length: 24 }, (_, k) => b0 + k).filter(i => st(b0) < 17 || gun(i) === 'yarın').filter(i => st(i) >= 8 && st(i) <= 20); if (l.length) { const g = H.time[l[0]].slice(0, 10); l = l.filter(i => H.time[i].startsWith(g)) } const en = Math.min(...l.map(i => H.apparent_temperature[i])), ort = l.reduce((a, i) => a + H.apparent_temperature[i], 0) / l.length
  const giy = ort < 0 ? 'Kalın mont, bere ve eldiven' : ort < 8 ? 'Kalın mont' : ort < 14 ? 'Mont veya kalın hırka' : ort < 20 ? 'İnce ceket' : ort < 27 ? 'Tişört yeterli' : 'İnce ve açık renk giysi', sem = l.some(i => yag(i) && !kar(i)), kr = l.some(i => yag(i) && kar(i))
  const giysi = { k: 'giysi', ad: `${buyut(gun(l[0]))} ne giyilir`, soz: giy + (kr ? ', su geçirmez bot' : sem ? ', şemsiye' : en < ort - 6 ? ', akşama ek bir kat' : '') }
  // Çamaşır: havanın su çekme gücü (doyma açığı) ve rüzgârla kabaca kuruma payı; yaklaşık hesap
  const pay = i => { const t = H.temperature_2m[i], acik = doyma(t) * (1 - H.relative_humidity_2m[i] / 100), r = (H.wind_gusts_10m[i] ?? 0) / 1.6 / 3.6; return acik * (.13 + .03 * Math.min(r, 8)) * (H.cloud_cover[i] < 40 ? 1.25 : 1) }; let cam = null
  for (let k = 0; k < 34 && !cam; k++) { const a = b0 + k; if (st(a) < 7 || st(a) > 16) continue; let t = 0; for (let j = 0; j < 11 && st(a) + j <= 19; j++) { if (yag(a + j)) break; t += pay(a + j); if (t >= 1) { cam = { a, s: j + 1 }; break } } }
  const camasir = { k: 'camasir', ad: 'Çamaşır', soz: cam ? `${buyut(gun(cam.a))} ${sa(H.time[cam.a])} asılırsa yaklaşık ${Math.max(2, cam.s)} saatte kurur` : 'Dışarıda zor kurur, içeride asmak daha iyi' }
  // Dışarı çıkma: gündüz saatlerinde en az ıslatan ve en ılıman üç saat
  const ceza = i => Math.abs(H.apparent_temperature[i] - 20) + H.precipitation_probability[i] / 7 + Math.min(20, H.precipitation[i] * 12) + Math.max(0, H.wind_gusts_10m[i] - 30) / 3; let e = null
  for (let k = 0; k < 24; k++) { const a = b0 + k; if (st(a) < 8 || st(a) > 18 || !H.is_day[a] || !H.is_day[a + 2]) continue; const c = ceza(a) + ceza(a + 1) + ceza(a + 2); if (!e || c < e.c) e = { a, c } }
  const isl = [0, 1, 2].some(j => yag(e.a + j)), disari = { k: 'disari', ad: 'Dışarı çıkmak için', soz: isl ? `Kuru saat görünmüyor, en hafifi ${gun(e.a)} ${sa(H.time[e.a])}` : `En rahat saat ${gun(e.a)} ${sa(H.time[e.a])}–${sa(H.time[e.a + 3])}` }
  // Araba: önümüzdeki üç günde yağış var mı
  const islak = [1, 2, 3].find(k => D.precipitation_sum[g0 + k] >= 1 && D.precipitation_probability_max[g0 + k] >= 40), bugun = Array.from({ length: 24 - st(b0) }, (_, k) => b0 + k).some(yag), ad = k => k === 1 ? 'yarın' : new Date(D.time[g0 + k] + 'T00:00Z').toLocaleDateString('tr-TR', { weekday: 'long', timeZone: 'UTC' })
  const araba = { k: 'araba', ad: 'Araba yıkamak', soz: bugun ? 'Beklemek daha iyi, bugün yağış var' : islak ? `Beklemek daha iyi, ${ad(islak)} yağış var` : 'Uygun, üç gün yağış beklenmiyor' }
  return [giysi, camasir, disari, araba]
}
const buyut = s => s[0].toLocaleUpperCase('tr') + s.slice(1)

/* ---------- tehlikeli hava: 24 saatlik eşikler ---------- */
export function uyari(H, b0) {
  const i = Array.from({ length: 24 }, (_, k) => b0 + k), tepe = a => i.reduce((e, j) => H[a][j] > H[a][e] ? j : e, b0), r = tepe('wind_gusts_10m'), h = tepe('apparent_temperature'), dip = i.reduce((e, j) => H.apparent_temperature[j] < H.apparent_temperature[e] ? j : e, b0), top = i.reduce((a, j) => a + (H.precipitation[j] ?? 0), 0), nf = x => Math.round(x), z = j => (H.time[j].slice(0, 10) === H.time[b0].slice(0, 10) ? 'bugün ' : 'yarın ') + sa(H.time[j]), ilk = f => i.find(j => f(H.weather_code[j]))
  const l = []; if (H.wind_gusts_10m[r] >= 75) l.push(['Fırtına', `Hamleler ${z(r)} civarı ${nf(H.wind_gusts_10m[r])} km/sa hıza çıkıyor.`])
  const s = ilk(k => k >= 95); if (s != null) l.push(['Gök gürültüsü', `${buyut(z(s))} civarı şimşekli sağanak bekleniyor.`]); if (top >= 50) l.push(['Çok yağış', `24 saatte yaklaşık ${nf(top)} mm yağış bekleniyor.`]); const b = ilk(k => [56, 57, 66, 67].includes(k)); if (b != null) l.push(['Buzlanma', `${buyut(z(b))} civarı yere düşünce donan yağmur bekleniyor.`]); const kk = ilk(k => k === 75 || k === 86); if (kk != null) l.push(['Yoğun kar', `${buyut(z(kk))} civarı yoğun kar bekleniyor.`])
  if (H.apparent_temperature[h] >= 40) l.push(['Aşırı sıcak', `Hissedilen sıcaklık ${z(h)} civarı ${nf(H.apparent_temperature[h])}°.`]); if (H.apparent_temperature[dip] <= -15) l.push(['Sert soğuk', `Hissedilen sıcaklık ${z(dip)} civarı ${nf(H.apparent_temperature[dip])}°.`]); return l
}

/* ---------- güven: üç hava modeli birbirinden ne kadar ayrılıyor ---------- */
export const MODEL = { ecmwf_ifs025: 'Avrupa', icon_seamless: 'Almanya', gfs_seamless: 'ABD' }
export function guven(h, zaman) { // her saat için 0 (hemfikir) - 1 (ayrışıyor)
  return zaman.map(z => { const i = h.time.indexOf(z), al = a => Object.keys(MODEL).map(m => h[`${a}_${m}`]?.[i]).filter(v => v != null), t = al('temperature_2m'), y = al('precipitation'); if (t.length < 2) return 0; const n = y.filter(v => v >= .2).length; return Math.max(kis((Math.max(...t) - Math.min(...t) - 2) / 5, 0, 1), n && n < y.length ? .5 : 0) })
}
export function belirsizAralik(b) { // en uzun belirsiz bölüm [ilk, son] ya da null
  let e = null, a = -1; for (let k = 0; k <= b.length; k++) if (k < b.length && b[k] >= .45) { if (a < 0) a = k } else if (a >= 0) { if (!e || k - a > e[1] - e[0]) e = [a, k]; a = -1 } return e && e[1] - e[0] >= 2 ? e : null
}

/* ---------- ay ve gece göğü ---------- */
export function ay(m, enlem = 39, boylam = 35) { // kısa formül: evre birkaç saat, yükseklik yarım derece içinde
  const n = m / 864e5 + 2440587.5 - 2451545, Ms = (357.528 + .9856003 * n) * R, Ls = 280.46 + .9856474 * n + 1.915 * Math.sin(Ms) + .02 * Math.sin(2 * Ms), L = 218.316 + 13.176396 * n, M = (134.963 + 13.064993 * n) * R, F = (93.272 + 13.22935 * n) * R, Dd = (297.85 + 12.190749 * n) * R
  const la = L + 6.289 * Math.sin(M) + 1.274 * Math.sin(2 * Dd - M) + .658 * Math.sin(2 * Dd) + .214 * Math.sin(2 * M) - .186 * Math.sin(Ms) - .114 * Math.sin(2 * F), be = (5.128 * Math.sin(F) + .281 * Math.sin(M + F) + .278 * Math.sin(M - F)) * R, evre = (((la - Ls) % 360 + 360) % 360) / 360, l = la * R, e = 23.439 * R
  const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(be) * Math.sin(e), Math.cos(l)), de = Math.asin(Math.sin(be) * Math.cos(e) + Math.cos(be) * Math.sin(e) * Math.sin(l)), st = ((18.697374558 + 24.06570982441908 * n) % 24) * 15 * R + boylam * R - ra
  return { evre, isik: (1 - Math.cos(evre * 2 * Math.PI)) / 2, yuk: Math.asin(Math.sin(enlem * R) * Math.sin(de) + Math.cos(enlem * R) * Math.cos(de) * Math.cos(st)) / R }
}
export const ayAdi = p => p < .02 || p > .98 ? 'Yeni ay' : p < .23 ? 'Büyüyen hilal' : p < .27 ? 'İlk dördün' : p < .48 ? 'Büyüyen ay' : p < .52 ? 'Dolunay' : p < .73 ? 'Küçülen ay' : p < .77 ? 'Son dördün' : 'Küçülen hilal'
export function ayDogusBatis(m, enlem, boylam) { const o = {}; let e = ay(m, enlem, boylam).yuk - .125; for (let k = 5; k <= 1500 && !(o.dogus && o.batis); k += 5) { const y = ay(m + k * 6e4, enlem, boylam).yuk - .125; if (e < 0 && y >= 0) o.dogus ??= m + k * 6e4; if (e >= 0 && y < 0) o.batis ??= m + k * 6e4; e = y } return o }
export function ayCiz(p) { const k = Math.cos(p * 2 * Math.PI), x = p > .5, rx = Math.abs(k * 100).toFixed(1); return `<svg viewBox="-120 -120 240 240" aria-hidden="true"><circle r="100" fill="#2b3767" stroke="none"/><g transform="scale(${x ? -1 : 1} 1)"><path d="M0-100A100 100 0 0 1 0 100A${rx} 100 0 0 ${k > 0 ? 0 : 1} 0-100z" fill="url(#ayG)" stroke="none"/></g><g fill="#8a86a0" fill-opacity=".16" stroke="none"><circle cx="-30" cy="-34" r="24"/><circle cx="26" cy="-10" r="15"/><circle cx="-12" cy="38" r="19"/><circle cx="46" cy="36" r="11"/><circle cx="34" cy="-56" r="9"/></g></svg>` }
// S: 24 saatlik diziler, alt: güneş yüksekliği. 0-10 arası yaklaşık puanlar
export function gecePuani(bulut, alt, ayisik) { const g = alt.map((a, k) => a < -12 ? k : -1).filter(k => k >= 0); if (!g.length) return null; const ort = g.reduce((t, k) => t + bulut[k], 0) / g.length, en = g.reduce((e, k) => bulut[k] < bulut[e] ? k : e, g[0]); return { puan: Math.round(10 * (1 - ort / 100) * (1 - .3 * ayisik)), en, bulut: Math.round(ort) } }
export function batisPuani(alcak, orta, yuksek, yagis) { const u = Math.max(orta, yuksek), ist = 1 - Math.min(1, Math.abs(u - 50) / 55); return Math.round(kis((3.5 + 6 * ist) * (1 - alcak / 110) - (yagis >= .2 ? 3 : 0), 0, 10)) }
