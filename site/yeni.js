// Yeni tasarım taslağı: 24 saat halkası, canlı radar ve uydu, keşfet
import { $, kac, getir, uzaklik, oku, yaz } from './ortak.js'
import { simge, oneriler, uyari, guven, belirsizAralik, ay, ayAdi, ayDogusBatis, ayCiz, gecePuani, batisPuani } from './sahne.js'
import { izgara, boya, deger, akis as ruzgarAkisi, depremler, maske, varis, KOSE, FILM, filmYap, kirlilik } from './katman.js'
import { yolAl, yolculuk, enIyi, cikis, YOLRENK } from './yol.js'
import { karneAl, neden, grafik } from './soz.js'
import { kur as kesifKur } from './kesif.js'
import { turAc, soruCiz } from './tur.js'
import { yoreMi, yoreCiz, bahce, yamac, motorCiz, motorPuan } from './yore.js'
import { getirSakla, yasSoz } from './sakla.js'
import { kur as planKur, yakinPlan } from './planlama.js'

/* ---------- küçük yardımcılar ---------- */
const nf = (x, n = 0) => (Object.is(Math.round(x), -0) && !n ? 0 : x).toLocaleString('tr-TR', { minimumFractionDigits: n, maximumFractionDigits: n })
const SAAT = 36e5, TR = 3 * SAAT, ms = t => Date.parse(t.length > 10 ? t + ':00Z' : t + 'T00:00Z') - TR, trYaz = m => new Date(m + TR).toISOString().slice(0, 16), sa = t => t.slice(11, 13) + '.' + t.slice(14, 16)
const buyut = s => s[0].toLocaleUpperCase('tr') + s.slice(1), gunAdi = (t, b = 'long') => new Date(t.slice(0, 10) + 'T00:00Z').toLocaleDateString('tr-TR', { weekday: b, timeZone: 'UTC' })
const kis = (x, a, b) => Math.max(a, Math.min(b, x)), yavas = matchMedia('(prefers-reduced-motion:reduce)').matches
function kodla(k) {
  if (k <= 1) return ['acik', k ? 'Çoğunlukla açık' : 'Açık']; if (k === 2) return ['parcali', 'Parçalı bulutlu']; if (k === 3) return ['bulutlu', 'Bulutlu']; if (k <= 48) return ['sis', 'Sisli']; if (k <= 57) return ['yagmur', 'Çisentili']
  if (k <= 67) return [k === 65 ? 'kuvvetli' : k >= 66 ? 'karma' : 'yagmur', k === 61 ? 'Hafif yağmurlu' : k === 65 ? 'Kuvvetli yağmurlu' : k >= 66 ? 'Buzlanan yağmur' : 'Yağmurlu']
  if (k <= 77) return ['kar', k === 71 ? 'Hafif karlı' : k === 75 ? 'Yoğun karlı' : 'Karlı']; if (k <= 82) return [k === 82 ? 'kuvvetli' : 'saganak', 'Sağanak yağışlı']; if (k <= 86) return ['kar', 'Kar sağanağı']; return ['firtina', 'Gök gürültülü']
}
const YON = ['kuzey', 'kuzeydoğu', 'doğu', 'güneydoğu', 'güney', 'güneybatı', 'batı', 'kuzeybatı'], yon = a => YON[Math.round((a % 360 + 360) % 360 / 45) % 8]
const onalti = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), kar2 = (a, b, o) => `rgb(${onalti(a).map((v, i) => Math.round(v + (onalti(b)[i] - v) * o))})`, hex = c => c[0] === '#' ? c : '#' + c.match(/\d+/g).map(v => (+v).toString(16).padStart(2, '0')).join('')
const DER = [[-15, '#b0aeff'], [0, '#93c9ff'], [9, '#98e2d4'], [17, '#ffe6a8'], [26, '#ffc583'], [34, '#ff9d82'], [43, '#ec6d86']]
function renk(t) { t = kis(t, -15, 43); const i = DER.findIndex(d => t <= d[0]); if (i < 1) return DER[0][1]; const [a, b] = [DER[i - 1], DER[i]]; return kar2(a[1], b[1], (t - a[0]) / (b[0] - a[0])) }
function gunesAcisi(m, enlem, boylam) { // yaklaşık NOAA formülü, derece
  const r = Math.PI / 180, n = m / 864e5 + 2440587.5 - 2451545, L = (280.46 + .9856474 * n) % 360, g = (357.528 + .9856003 * n) * r, l = (L + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * r, e = 23.439 * r
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), de = Math.asin(Math.sin(e) * Math.sin(l)), st = ((18.697374558 + 24.06570982441908 * n) % 24) * 15 * r + boylam * r - ra
  return Math.asin(Math.sin(enlem * r) * Math.sin(de) + Math.cos(enlem * r) * Math.cos(de) * Math.cos(st)) / r
}

/* ---------- durum ---------- */
let yerler = [], yer = null, H = null, D = null, C = null, aq = null, b0 = 0, g0 = 1, sec = 0, istek = 0, S = null
const saatler = () => Array.from({ length: 24 }, (_, i) => b0 + i)

/* ---------- gökyüzü: seçilen saate göre renk, yıldız, yağmur, kar ---------- */
const GOK = { gece: ['#141b3c', '#222c5a', '#3a4478'], alaca: ['#2f3170', '#74508a', '#925162'], gun: ['#8cc6f5', '#b5dbf8', '#dceffc'], bulut: ['#b6c3d2', '#c1cddb', '#d8e1ea'], koyub: ['#31425d', '#40526b', '#4b5e76'], geceb: ['#1a2238', '#28334e', '#394662'] }
const kr = (x, y, o) => x.map((c, k) => hex(kar2(c, y[k], o))), hal = { tur: '', tane: 0, yildiz: 0 }; let sonGok = ''
// f: 0-24 arası kesirli saat; bütün değerler iki saat arasında yumuşakça karışır
const ara = (d, f) => { const i = Math.floor(f) % 24, o = f - Math.floor(f); return d[i] + (d[(i + 1) % 24] - d[i]) * o }
// Aydınlık gökte yazılar koyu, karanlık gökte açık olur
function gunduzMu(g, ust) { if (g !== hal.gz) { hal.gz = g; document.body.classList.toggle('gunduz', g); ustRenk(); if (C) $('manzara').src = bolge(yer, undefined, g)[1] } if (hal.ust !== ust) document.body.style.setProperty('--gokust', hal.ust = ust) }
function ustRenk() { const tam = akis.querySelector(`.sahne[data-s=${sahnede}]`)?.classList.contains('tam') && acikS === 'bugun' && innerWidth < 900, k = acikS === 'radar' || tam; document.body.classList.toggle('ustkoyu', k); document.body.classList.toggle('kesfette', acikS === 'kesfet' || acikS === 'planla'); document.querySelector('meta[name=theme-color]').content = k || !hal.ust ? '#141b3c' : hal.ust }
function gokBoya(f) {
  const a = ara(S.alt, f), bl = ara(S.bulut, f) / 100, is = ara(S.islak, f), k = Math.round(f) % 24; const kap = kis(bl * .75 + is * .2, 0, .9), gz = a > 3; let r = a > 0 ? GOK.alaca : a > -10 ? kr(GOK.gece, GOK.alaca, 1 + a / 10) : GOK.gece
  r = kr(r, kr(GOK.geceb, GOK.koyub, kis((a + 8) / 10, 0, 1)), kap); const gr = kr(GOK.gun, GOK.bulut, kap), yaz = r => `linear-gradient(${r[0]},${r[1]} 52%,${r[2]})`; gunduzMu(gz, (gz ? gr : r)[0])
  const g = gz ? yaz(gr) : yaz(r); if (g !== sonGok) $('gok').style.setProperty(gz ? '--gunduzgok' : '--gecegok', sonGok = g) // iki gökyüzü üst üste durur, geçişte ara ton oluşmaz
  hal.tane = is > .4 ? kis(34 + ara(S.mm, f) * 40, 34, 150) : 0; if (hal.tane) hal.tur = S.kar[k] ? 'kar' : 'yagmur'; hal.yildiz = kis((-a - 2) / 6, 0, 1) * (1 - bl * .9); $('gunes').style.opacity = (kis((a + 4) / 12, 0, 1) * (1 - bl) * .85).toFixed(3); $('bulutlar').style.opacity = (kis(bl * 1.1, 0, 1) * (a > -4 ? 1 : .55)).toFixed(3); if (yavas) cizTane(0, 16)
}
const tv = $('parca'), tx = tv.getContext('2d'), yildizlar = Array.from({ length: 80 }, () => [Math.random(), Math.random() ** 1.5 * .8, Math.random() * 1.1 + .4, Math.random() * 6])
const boyut = () => { const k = Math.min(1.5, devicePixelRatio); tv.width = innerWidth * k; tv.height = innerHeight * k; tx.setTransform(k, 0, 0, k, 0, 0) }; boyut(); addEventListener('resize', boyut)
const tanecik = [], simdi = { tur: '', guc: 0, yildiz: 0 }; let bos = false
function cizTane(z, dt) {
  const W = innerWidth, Y = innerHeight, y = 1 - Math.exp(-dt / 260); simdi.yildiz += (hal.yildiz - simdi.yildiz) * (yavas ? 1 : y)
  if (simdi.tur !== hal.tur && simdi.guc > .03) simdi.guc -= simdi.guc * y * 1.6; else { simdi.tur = hal.tur; simdi.guc += ((hal.tane ? 1 : 0) - simdi.guc) * (yavas ? 1 : y) }
  const v = simdi.yildiz > .02 || simdi.guc > .02; if (!v && bos) return; tx.clearRect(0, 0, W, Y); bos = !v; if (!v) return
  if (simdi.yildiz > .02) { tx.fillStyle = '#fff'; for (const [x, b, r, f] of yildizlar) { tx.globalAlpha = simdi.yildiz * (.4 + .3 * Math.sin(z / 1400 + f)); tx.beginPath(); tx.arc(x * W, b * Y, r, 0, 7); tx.fill() } }
  if (simdi.guc > .02) {
    while (tanecik.length < hal.tane) tanecik.push([Math.random(), Math.random(), .6 + Math.random() * .7]); if (hal.tane && tanecik.length > hal.tane) tanecik.length = hal.tane | 0
    const kar = simdi.tur === 'kar', h = dt / 16.7; tx.strokeStyle = tx.fillStyle = hal.gz ? kar ? '#ffffff' : '#3d6ea8' : '#e6efff'; tx.lineWidth = 1.4; tx.lineCap = 'round'; tx.globalAlpha = simdi.guc * (kar ? hal.gz ? .95 : .75 : hal.gz ? .3 : .24); tx.beginPath()
    for (const p of tanecik) { p[1] += (kar ? .0013 : .0145) * p[2] * h; p[0] += (kar ? Math.sin(z / 1100 + p[2] * 9) * .0005 : -.0009) * h; if (p[1] > 1.03) { p[1] = -.04; p[0] = Math.random() * 1.08 } const x = p[0] * W, b = p[1] * Y; if (kar) { tx.moveTo(x + 3, b); tx.arc(x, b, 2.4 * p[2], 0, 7) } else { tx.moveTo(x, b); tx.lineTo(x - 3, b + 18 * p[2]) } }
    kar ? tx.fill() : tx.stroke()
  } tx.globalAlpha = 1
}
if (!yavas) { let o = 0; (function dongu(z) { const dt = Math.min(50, z - o || 16); o = z; if (!document.hidden && $('s-radar').hidden) cizTane(z, dt); requestAnimationFrame(dongu) })(0) }

/* ---------- 24 saat halkası ---------- */
const nokta = (aci, r) => [180 + r * Math.sin(aci * Math.PI / 180), 180 - r * Math.cos(aci * Math.PI / 180)].map(v => +v.toFixed(2))
const yumusak = o => o * o * (3 - 2 * o)
// Üç modelin ayrıştığı saatlerde halka solar
function halkaRenk() { const g = o => `conic-gradient(${Array.from({ length: 97 }, (_, n) => { const f = n / 4 % 24, g = kis((ara(S.alt, f) + 8) / 12, 0, 1); return kar2('#4d5a92', hex(renk(ara(S.t, f))), .5 + .5 * g).replace('rgb(', 'rgba(').replace(')', `,${(1 - (S.guv ? ara(S.guv, f) : 0) * .72).toFixed(2)})`) + ` ${n * 3.75}deg` }).join()})`; $('renk').style.background = $('parilti').style.background = g() }
function halkaCiz() {
  const s = saatler(), al = a => s.map(i => H[a][i] ?? 0), tur = s.map(i => kodla(H.weather_code[i])[0])
  S = { t: al('temperature_2m'), his: al('apparent_temperature'), ruz: al('wind_gusts_10m'), yon: al('wind_direction_10m'), yp: al('precipitation_probability'), mm: al('precipitation'), nem: al('relative_humidity_2m'), bulut: al('cloud_cover'), alt: s.map(i => gunesAcisi(ms(H.time[i]), yer.enlem, yer.boylam)), islak: tur.map(t => ['acik', 'parcali', 'bulutlu', 'sis'].includes(t) ? 0 : 1), kar: tur.map(t => t === 'kar'), aq: null }
  S.t[0] = C.temperature_2m; S.his[0] = C.apparent_temperature
  S.guv = null; halkaRenk()
  // yağış: halkanın dışında yumuşak bir dalga
  const kal = Array.from({ length: 144 }, (_, n) => kis(Math.sqrt(ara(S.mm, n / 6)) * 13, 0, 25)), dal = Array.from({ length: 145 }, (_, n) => { let t = 0, a = 0; for (let k = -9; k <= 9; k++) { const w = 1 + Math.cos(k * Math.PI / 10); t += w * kal[(n + k + 144) % 144]; a += w } return nokta(n * 2.5, 153 + t / a) }), ic = Array.from({ length: 73 }, (_, n) => nokta(360 - n * 5, 153)), o = [Math.max(...S.mm) >= .1 ? `<path d="M${dal.join('L')}ZM${ic.join('L')}Z" fill="#9bd3ff" fill-opacity=".6" stroke="none"/>` : '']
  s.forEach((i, k) => { if (+H.time[i].slice(11, 13) % 6 === 0) { const [x, y] = nokta(k * 15, 116); o.push(`<text x="${x}" y="${y + 4.5}">${H.time[i].slice(11, 13)}</text>`) } })
  for (const g of [g0, g0 + 1]) for (const [k, f] of [['sunrise', '#fff1c9'], ['sunset', '#ffc2a3']]) { const f0 = (ms(D[k][g]) - ms(H.time[b0])) / SAAT; if (f0 > .5 && f0 < 23.4) { const [x, y] = nokta(f0 * 15, 142); o.push(`<circle cx="${x}" cy="${y}" r="4.500" fill="${f}" stroke="none"/>`) } }
  $('halka').innerHTML = o.join('') + `<circle class="bant" cx="180" cy="180" r="146" stroke="transparent" stroke-width="64"/><g id="tutamak"><circle cx="180" cy="38" r="21" fill="#fff" fill-opacity=".22" stroke="none"/><circle cx="180" cy="38" r="13.500" fill="#fff" stroke="none"/></g>`
}
const saatSoz = i => i === b0 ? 'Şimdi' : `${H.time[i].slice(0, 10) === H.time[b0].slice(0, 10) ? 'Bugün' : 'Yarın'} ${sa(H.time[i])}`
const metin = (e, t) => { if (e.textContent !== t) e.textContent = t }
let sahnede = 'simdi', kon = 0, hed = 0, kare0 = 0, once = 0, tut = false, tutAn = 0, yazili = -1
// Halka yay gibi hedefe akar: her karede kalan yolun bir bölümü alınır, bu yüzden hiç sıçramaz
function adim(z) { const dt = kis(z - once, 1, 50); once = z; kon += (hed - kon) * (1 - Math.exp(-dt / (tut ? 40 + 110 * Math.exp((tutAn - z) / 160) : 110))); if (Math.abs(hed - kon) < .003) kon = hed; anCiz(); kare0 = kon === hed ? 0 : requestAnimationFrame(adim) }
function git(h) { hed = h; if (yavas) { kon = hed; return anCiz() } if (!kare0) { once = performance.now(); kare0 = requestAnimationFrame(adim) } }
const saatSec = k => git(k + 24 * Math.round((hed - k) / 24))
function anCiz() {
  const f = (kon % 24 + 24) % 24, k = Math.round(f) % 24; $('tutamak').setAttribute('transform', `rotate(${(f * 15).toFixed(2)} 180 180)`); metin($('oder'), nf(ara(S.t, f)) + '°'); metin($('ohis'), `Hissedilen ${nf(ara(S.his, f))}°`); if (sahnede !== 'gece') gokBoya(f); kutuSayi(f); if (document.activeElement !== $('saatcubuk') || !cubukta) $('saatcubuk').value = Math.min(23, f)
  if (k === yazili) return; const ilk = yazili < 0; yazili = sec = k; const i = b0 + k, ad = kodla(k ? H.weather_code[i] : C.weather_code)[1]; metin($('osaat'), saatSoz(i)); metin($('olsaat'), saatSoz(i)); const sm = kodla(k ? H.weather_code[i] : C.weather_code)[0] + (H.is_day[i] ? 1 : 0); if ($('osimge').dataset.s !== sm) { $('osimge').dataset.s = sm; $('osimge').innerHTML = simge(sm.slice(0, -1), !!H.is_day[i], true); belir($('osimge'), 0) } if ($('odurum').textContent !== ad) { metin($('odurum'), ad); belir($('odurum'), 0) }
  $('halka').setAttribute('aria-valuenow', k); $('halka').setAttribute('aria-valuetext', `${saatSoz(i)}, ${nf(S.t[k])} derece, ${ad}`); for (const b of $('dilim').children) b.setAttribute('aria-pressed', +b.dataset.k === k); kutuSoz(k); if (!ilk && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(3)
}
const belir = (e, y = 12, gec = 0, x = 0) => yavas ? 0 : e.animate([{ opacity: 0, transform: `translate(${x}px,${y}px)` }, { opacity: 1, transform: 'none' }], { duration: 420, delay: gec, easing: 'cubic-bezier(.22,.8,.24,1)', fill: 'backwards' })
const hk = $('halka'), acidan = e => { const r = hk.getBoundingClientRect(), a = Math.atan2(e.clientX - r.left - r.width / 2, r.top + r.height / 2 - e.clientY) * 180 / Math.PI / 15; return a + 24 * Math.round((hed - a) / 24) }
hk.onpointerdown = e => { if (!H || !e.target.classList.contains('bant')) return; tut = true; tutAn = performance.now(); hk.classList.add('tutuldu'); hk.setPointerCapture(e.pointerId); git(acidan(e)) }
hk.onpointermove = e => { if (tut) git(acidan(e)) }
hk.onpointerup = hk.onpointercancel = () => { if (tut) { tut = false; hk.classList.remove('tutuldu'); git(Math.round(hed)) } }
hk.onkeydown = e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d && H) { e.preventDefault(); git(Math.round(hed) + d) } }

function dilimCiz() {
  const l = []; for (let k = 1; k < 24 && l.length < 4; k++) { const ad = { '09': 'Sabah', 14: 'Öğle', 19: 'Akşam', 23: 'Gece' }[H.time[b0 + k].slice(11, 13)]; if (ad) l.push([k, ad]) }
  $('dilim').innerHTML = l.map(([k, ad]) => { const i = b0 + k; return `<button type="button" data-k="${k}">${ad}${simge(kodla(H.weather_code[i])[0], !!H.is_day[i], true)}<b>${nf(H.temperature_2m[i])}°</b></button>` }).join('')
}
$('dilim').onclick = e => { const b = e.target.closest('button'); if (b) saatSec(sec === +b.dataset.k ? 0 : +b.dataset.k) }

function haberCiz() {
  const y = i => H.precipitation[i] >= .2 && H.precipitation_probability[i] >= 50, ne = i => kodla(H.weather_code[i])[0] === 'kar' ? 'Kar' : 'Yağmur', s = i => sa(H.time[i]), gun = i => H.time[i].slice(0, 10) === H.time[b0].slice(0, 10) ? '' : 'yarın '
  let a; if (y(b0)) { const i = saatler().slice(1).find(i => !y(i) && !y(i + 1)); a = i ? `${ne(b0)} ${gun(i)}${s(i)} civarı ara veriyor` : `${ne(b0)} gün boyu sürüyor` } else { const i = saatler().slice(1).find(y); const su = !['acik', 'parcali', 'bulutlu', 'sis'].includes(kodla(C.weather_code)[0]); a = i ? su ? `Hafif yağış var, ${gun(i)}${s(i)} civarı artıyor` : `${ne(i)} ${gun(i)}${s(i)} civarı başlıyor` : su ? 'Hafif yağış kısa sürüyor' : '24 saat boyunca yağış görünmüyor' }
  const f = D.temperature_2m_max[g0] - D.temperature_2m_max[g0 - 1]; const ak = +H.time[b0].slice(11, 13) >= 17, fy = D.temperature_2m_max[g0 + 1] - D.temperature_2m_max[g0]; $('haber').textContent = `${a}. ${ak ? Math.abs(fy) < 1.5 ? 'Yarın sıcaklık bugünkü gibi.' : `Yarın bugünden ${nf(Math.abs(fy))}° daha ${fy > 0 ? 'sıcak' : 'soğuk'}.` : Math.abs(f) < 1.5 ? 'Sıcaklık dünkü gibi.' : `Bugün dünden ${nf(Math.abs(f))}° daha ${f > 0 ? 'sıcak' : 'soğuk'}.`}`
}

/* ---------- dört kutu: seçilen saatle birlikte değişir ---------- */
const kalite = a => a <= 20 ? ['İyi', '#8fe3b0'] : a <= 40 ? ['Makul', '#c3e88d'] : a <= 60 ? ['Orta', '#ffe08a'] : a <= 80 ? ['Kötü', '#ffb27d'] : ['Çok kötü', '#ff8fa0'], beaufort = r => r < 20 ? 'Sakin' : r < 40 ? 'Hafif esintili' : r < 60 ? 'Kuvvetli' : 'Fırtına gibi'
const aqi = i => { const k = aq?.time.indexOf(H.time[i]) ?? -1; return k < 0 ? null : aq.european_aqi[k] }
let KU = {}
function kutuCiz() { // kutular bir kez kurulur, sonra yalnız sayılar akar
  S.aq = aq ? saatler().map(i => aqi(i) ?? 0) : null; const cember = '<svg viewBox="0 0 58 58" aria-hidden="true"><circle cx="29" cy="29" r="23" class="iz" stroke-width="6"/><circle class="dolu" cx="29" cy="29" r="23" pathLength="100" stroke-width="6" transform="rotate(-90 29 29)"/></svg>', pus = '<svg viewBox="0 0 58 58" aria-hidden="true"><circle cx="29" cy="29" r="26" class="izd" stroke="none"/><path class="ok" d="M29 43V15M21 23l8-8 8 8" stroke="#ffe6a8" stroke-width="3"/></svg>'
  $('kutular').innerHTML = [['ruzgar', 'Rüzgâr hamlesi', 'km/sa', pus], ['yagis', 'Yağış ihtimali', '%', cember], S.aq ? ['hava', 'Hava kalitesi', '', cember] : ['nem', 'Nem', '%', cember], ['isi', 'Hissedilen', '°', cember]].map(([k, ad, b, s]) => `<button type="button" class="kutu" data-k="${k}"><span>${ad}</span><span class="d"><b><span class="n"></span><small>${b}</small></b>${s}</span><p></p></button>`).join('')
  KU = {}; for (const b of $('kutular').children) KU[b.dataset.k] = { n: b.querySelector('.n'), c: b.querySelector('.dolu,.ok'), p: b.querySelector('p') }; const f = (kon % 24 + 24) % 24; kutuSayi(f); kutuSoz(Math.round(f) % 24)
}
function kutuSayi(f) {
  if (!KU.isi) return; const dolu = (k, v, o, c) => { metin(KU[k].n, nf(v)); KU[k].c.style.strokeDasharray = `${kis(o * 100, 0, 100).toFixed(1)} 100`; KU[k].c.style.opacity = o < .015 ? 0 : 1; KU[k].c.style.stroke = c }
  metin(KU.ruzgar.n, nf(ara(S.ruz, f))); const i = Math.floor(f) % 24, a = S.yon[i], fark = ((S.yon[(i + 1) % 24] - a + 540) % 360) - 180; KU.ruzgar.c.setAttribute('transform', `rotate(${(a + fark * (f - Math.floor(f)) + 180).toFixed(1)} 29 29)`)
  const y = ara(S.yp, f), h = ara(S.his, f); dolu('yagis', y, y / 100, '#9bd3ff'); dolu('isi', h, (h + 15) / 58, renk(h)); if (KU.hava) { const q = ara(S.aq, f); dolu('hava', q, q / 100, kalite(q)[1]) } else { const n = ara(S.nem, f); dolu('nem', n, n / 100, '#9bd3ff') }
}
function kutuSoz(k) {
  if (!KU.isi) return; const f = S.his[k] - S.t[k], n = S.nem[k]; metin(KU.ruzgar.p, `${beaufort(S.ruz[k])}, ${yon(S.yon[k])} yönünden`); metin(KU.yagis.p, S.mm[k] >= .1 ? `Saatte ${nf(S.mm[k], 1)} mm` : 'Bu saatte yağış yok'); KU.hava ? metin(KU.hava.p, kalite(S.aq[k])[0]) : metin(KU.nem.p, n < 35 ? 'Kuru hava' : n < 70 ? 'Rahat seviye' : 'Nemli hava')
  metin(KU.isi.p, Math.abs(f) < 1.5 ? 'Gerçek sıcaklıkla aynı' : `${nf(Math.abs(f))}° daha ${f > 0 ? 'sıcak' : 'soğuk'}`)
}
$('kutular').onclick = e => { const k = e.target.closest('.kutu')?.dataset.k; if (k) ayrintiAc(k) }
function cizgi(deg, zaman, { birim, en = 0, c = '#ffe6a8', enAz }) { // parmakla okunan 48 saat grafiği
  const W = 520, Yk = 210, mn = enAz ?? Math.min(...deg), mx = Math.max(...deg, mn + (en || 4)), X = i => 12 + (W - 24) * i / (deg.length - 1), Y = v => 44 + (Yk - 76) * (mx - v) / (mx - mn), yol = deg.map((v, i) => { const x = X(i), y = Y(v).toFixed(1); if (!i) return `M${x} ${y}`; const m = ((x + X(i - 1)) / 2).toFixed(1); return `C${m} ${Y(deg[i - 1]).toFixed(1)} ${m} ${y} ${x.toFixed(1)} ${y}` }).join('')
  const html = `<svg class="cg" viewBox="0 0 ${W} ${Yk}" role="img" aria-label="48 saatlik grafik"><path d="${yol}L${X(deg.length - 1)} ${Yk - 30}L12 ${Yk - 30}Z" fill="${c}" opacity=".18" stroke="none"/><path d="${yol}" stroke="${c}" stroke-width="4"/>${zaman.map((t, i) => +t.slice(11, 13) % 12 === 0 ? `<text x="${X(i)}" y="${Yk - 8}" text-anchor="middle">${t.slice(11, 13) === '00' ? buyut(gunAdi(t, 'short')) : '12.00'}</text>` : '').join('')}<g class="imlec"><line y1="40" y2="${Yk - 30}" stroke="#fff" opacity=".6"/><circle r="7" fill="#fff" stroke="none"/><text class="deg" y="22" text-anchor="middle"></text></g></svg>`
  return [html, kok => { const s = kok.querySelector('.cg'), g = s.querySelector('.imlec'), git = f => { f = kis(f, 0, deg.length - 1); const a = Math.floor(f), i = Math.round(f), v = deg[a] + ((deg[a + 1] ?? deg[a]) - deg[a]) * yumusak(f - a); g.children[0].setAttribute('x1', X(f)); g.children[0].setAttribute('x2', X(f)); g.children[1].setAttribute('cx', X(f)); g.children[1].setAttribute('cy', Y(v)); g.children[2].setAttribute('x', kis(X(f), 92, W - 92)); g.children[2].textContent = `${buyut(gunAdi(zaman[i], 'short'))} ${sa(zaman[i])}: ${birim === '%' ? '%' : ''}${nf(deg[i])}${birim === '%' ? '' : birim}` }; git(kis(sec, 0, deg.length - 1)); s.onpointermove = s.onpointerdown = e => { const r = s.getBoundingClientRect(); git(((e.clientX - r.left) / r.width * W - 12) / (W - 24) * (deg.length - 1)) } }]
}
function ayrintiAc(k) {
  const i = Array.from({ length: 48 }, (_, j) => b0 + j), z = i.map(j => H.time[j]), al = a => i.map(j => H[a][j] ?? 0), buy = v => v.indexOf(Math.max(...v)), ne = j => `${buyut(gunAdi(z[j]))} ${sa(z[j])}`
  const K = {
    ruzgar: () => { const v = al('wind_gusts_10m'); return ['Rüzgâr', v, { birim: ' km/sa', c: '#ffe6a8', enAz: 0, en: 40 }, `En kuvvetli an ${ne(buy(v))} civarı, ${nf(Math.max(...v))} km/sa.`] },
    yagis: () => { const v = al('precipitation_probability'), t = al('precipitation').reduce((a, b) => a + b, 0); return ['Yağış', v, { birim: '%', c: '#9bd3ff', enAz: 0, en: 100 }, t < .2 ? '48 saatte kayda değer yağış beklenmiyor.' : `48 saatte toplam ${nf(t, 1)} mm yağış bekleniyor. En yüksek ihtimal ${ne(buy(v))} civarı.`] },
    nem: () => ['Nem', al('relative_humidity_2m'), { birim: '%', c: '#9bd3ff', enAz: 0, en: 100 }, 'Nem yüksekken sıcak daha bunaltıcı, soğuk daha keskin hissedilir.'],
    isi: () => { const v = al('apparent_temperature'); return ['Hissedilen sıcaklık', v, { birim: '°', c: '#ffc583' }, `48 saatte ${nf(Math.min(...v))}° ile ${nf(Math.max(...v))}° arasında.`] },
    hava: () => { const v = i.map(j => aqi(j) ?? 0); return ['Hava kalitesi', v, { birim: '', c: kalite(Math.max(...v))[1], enAz: 0, en: 60 }, `En yüksek değer ${ne(buy(v))} civarı: ${nf(Math.max(...v))}, ${kalite(Math.max(...v))[0].toLocaleLowerCase('tr')}. Küçük sayı daha temiz hava demektir.`] }
  }[k](); const [svg, bagla] = cizgi(K[1], z, K[2]); kagitAc(`<h2>${K[0]}</h2><p class="buyuk">${K[3]}</p>${svg}`); bagla($('kagitic'))
}

/* ---------- 14 gün ---------- */
function gunCiz() {
  const l = Array.from({ length: 14 }, (_, k) => g0 + k).filter(i => D.temperature_2m_max[i] != null), mn = Math.min(...l.map(i => D.temperature_2m_min[i])), mx = Math.max(...l.map(i => D.temperature_2m_max[i])), yg = l.map(i => D.precipitation_sum[i] ?? 0), enY = Math.max(...yg, 5)
  $('gunozet').textContent = `${yg.filter(v => v >= 1).length} yağışlı gün, ${nf(yg.reduce((a, b) => a + b, 0))} mm`; $('ygrafik').innerHTML = yg.map(v => `<i style="height:${v < .2 ? 0 : 6 + v / enY * 94}%"></i>`).join('')
  $('gunler').innerHTML = l.map((i, k) => { const a = D.temperature_2m_min[i], b = D.temperature_2m_max[i], s = v => (v - mn) / (mx - mn) * 100, y = D.precipitation_probability_max[i]; return `<li class="${k > 6 ? 'sonraki' : ''}"><button type="button" data-i="${i}"><b>${k ? k === 1 ? 'Yarın' : buyut(gunAdi(D.time[i], 'short')) + ' ' + +D.time[i].slice(8) : 'Bugün'}</b>${simge(kodla(D.weather_code[i])[0])}<span class="yy">${y >= 10 ? '%' + y : ''}</span><span class="ar"><small>${nf(a)}°</small><u><i style="left:${s(a)}%;right:${100 - s(b)}%;background:linear-gradient(90deg,${renk(a)},${renk(b)})"></i></u></span><b>${nf(b)}°</b></button></li>` }).join('')
}
$('gundaha').onclick = () => { const a = $('gunler').classList.toggle('ikinci'); $('gundaha').textContent = a ? 'İlk 7 gün' : 'Sonraki 7 gün'; [...$('gunler').children].filter(e => e.offsetParent).forEach((e, i) => belir(e, 14, i * 30)) }
$('gunler').onclick = e => {
  const i = +e.target.closest('button')?.dataset.i; if (!i) return; const g = D.time[i], s = H.time.map((t, j) => j).filter(j => H.time[j].startsWith(g)), [, ad] = kodla(D.weather_code[i]), v = s.map(j => H.temperature_2m[j]), [svg, bagla] = cizgi(v, s.map(j => H.time[j]), { birim: '°', c: '#ffc583' })
  kagitAc(`<h2>${buyut(gunAdi(g))}, ${new Date(g).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}</h2><p class="buyuk">${ad}. En yüksek ${nf(D.temperature_2m_max[i])}°, gece ${nf(D.temperature_2m_min[i])}°. ${D.precipitation_sum[i] >= .2 ? `Yaklaşık ${nf(D.precipitation_sum[i], 1)} mm yağış.` : 'Yağış beklenmiyor.'} Rüzgâr hamlesi ${nf(D.wind_gusts_10m_max[i])} km/sa.</p>${svg}<p><small>Güneş ${sa(D.sunrise[i])} – ${sa(D.sunset[i])}. ${i - g0 > 6 ? 'Bir haftadan uzak günler değişebilir.' : ''}</small></p>`); bagla($('kagitic'))
}

/* ---------- alttan açılan sayfa ve şehir arama ---------- */
const kagit = $('kagit'); let kapaniyor = null, ky = 0
const kagitAc = h => { kapaniyor?.cancel(); kapaniyor = null; $('kagitic').innerHTML = h; kagit.style.transform = ''; if (!kagit.open) { kagit.showModal(); if (!yavas) kagit.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.2,.9,.25,1)' }) } kagit.classList.add('acik'); kagit.scrollTop = 0 }
const kagitKapat = () => { if (!kagit.open || kapaniyor) return; kagit.classList.remove('acik'); if (yavas) return kagit.close(); const a = kapaniyor = kagit.animate([{ transform: `translateY(${ky}px)` }, { transform: 'translateY(100%)' }], { duration: 280, easing: 'cubic-bezier(.4,0,.7,.4)', fill: 'forwards' }); a.onfinish = () => { kagit.close(); a.cancel(); kapaniyor = null; ky = 0; kagit.style.transform = '' } }
$('kapat').onclick = kagitKapat; kagit.onclick = e => { if (e.target === kagit) kagitKapat() }; kagit.oncancel = e => { e.preventDefault(); kagitKapat() }
{ const t = $('tut'); let y0 = null, z0 = 0; t.onpointerdown = e => { y0 = e.clientY; z0 = e.timeStamp; t.setPointerCapture(e.pointerId) }; t.onpointermove = e => { if (y0 != null) { ky = Math.max(0, e.clientY - y0); kagit.style.transform = `translateY(${ky}px)` } }
  t.onpointerup = t.onpointercancel = e => { if (y0 == null) return; y0 = null; if (ky > 110 || ky / (e.timeStamp - z0 + 1) > .5 && ky > 24) return kagitKapat(); const k = ky; ky = 0; kagit.style.transform = ''; if (k && !yavas) kagit.animate([{ transform: `translateY(${k}px)` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.9,.25,1)' }) } }
const duz = s => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i'), kayitli = () => oku('kayitli', [])
function aramaAc() {
  kagitAc(`<h2>Şehir seç</h2><input type="search" id="q" placeholder="Şehir veya ilçe" aria-label="Şehir veya ilçe" autocomplete="off"><button type="button" class="konumb" id="kon"><svg viewBox="0 0 24 24"><path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v4M12 18v4M2 12h4M18 12h4"/></svg>Konumu kullan</button><p id="konnot"></p><div class="sonuc" id="sonuc"></div>`)
  const ciz = () => {
    const q = duz($('q').value.trim()), k = kayitli().map(x => [x.ad, '', x.enlem, x.boylam]), l = q ? yerler.filter(y => duz(y[0]).startsWith(q)).concat(yerler.filter(y => !duz(y[0]).startsWith(q) && duz(y[0]).includes(q))).slice(0, 8) : k.length ? k : ['İstanbul', 'Ankara', 'İzmir', 'Antalya', 'Trabzon', 'Erzurum'].map(a => yerler.find(y => y[0] === a && !y[1]))
    $('sonuc').innerHTML = l.map(y => `<button type="button" data-y="${kac(JSON.stringify(y))}"><span>${kac(y[0])}<small>${kac(y[1])}</small></span><span class="sd"></span></button>`).join('') || '<p>Bu adla bir yer bulunamadı.</p>'
    if (!q) getir('https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({ latitude: l.map(y => y[2]).join(), longitude: l.map(y => y[3]).join(), current: 'temperature_2m' })).then(r => [].concat(r).forEach((x, i) => { const e = $('sonuc').children[i]?.querySelector('.sd'); if (e && !$('q').value) e.textContent = nf(x.current.temperature_2m) + '°' })).catch(() => { })
  }
  $('q').oninput = ciz; ciz(); $('sonuc').onclick = e => { const b = e.target.closest('button'); if (b) { const y = JSON.parse(b.dataset.y); kagitKapat(); ac({ ad: y[0], enlem: y[2], boylam: y[3] }) } }
  $('kon').onclick = () => { $('konnot').textContent = 'Konum bekleniyor…'; navigator.geolocation.getCurrentPosition(p => { const { latitude: a, longitude: b } = p.coords, y = yakinYer(a, b); if (uzaklik(a, b, y[2], y[3]) > 150) return $('konnot').textContent = 'Havadar yalnız Türkiye için çalışıyor.'; kagitKapat(); ac({ ad: y[0], enlem: a, boylam: b }) }, () => { $('konnot').textContent = 'Konum alınamadı. Şehir adı yazılabilir.' }, { timeout: 10000 }) }
}
const yakinYer = (a, b) => yerler.reduce((e, y) => uzaklik(a, b, y[2], y[3]) < uzaklik(a, b, e[2], e[3]) ? y : e)
$('ara').onclick = $('yer').onclick = aramaAc
const yildizCiz = () => $('yildiz').setAttribute('aria-pressed', kayitli().some(k => k.ad === yer.ad))
$('yildiz').onclick = () => { const l = kayitli(), v = l.filter(k => k.ad !== yer.ad); if (v.length === l.length) v.push({ ad: yer.ad, enlem: yer.enlem, boylam: yer.boylam }); yaz('kayitli', v); yildizCiz(); sehirNokta(); bildir(v.length > l.length ? 'Kaydedildi. Yana kaydırınca kayıtlı şehirler gelir.' : 'Kayıtlardan çıkarıldı.') }

/* ---------- radar ve uydu kaynakları ---------- */
const UYDU = 'https://view.eumetsat.int/geoserver/wms?', on = m => Math.floor(m / 6e5) * 6e5, uyduAn = () => on(Date.now() - 25 * 6e4)
const wms = (katman, m, ek) => UYDU + Object.entries({ service: 'WMS', version: '1.3.0', request: 'GetMap', layers: 'mtg_fd:' + katman, styles: '', crs: 'EPSG:3857', time: new Date(m).toISOString(), ...ek }).map(([k, v]) => `${k}=${v}`).join('&')
let rv = null, rvAn = 0
const radarListe = async () => { if (!rv || Date.now() - rvAn > 3e5) { const j = await getir('https://api.rainviewer.com/public/weather-maps.json'); rv = { k: j.host, l: j.radar.past.map(p => ({ m: p.time * 1000, p: p.path })) }; rvAn = Date.now() } return rv }
const resim = u => new Promise((t, r) => { const i = new Image; i.crossOrigin = 'anonymous'; i.onload = () => t(i); i.onerror = r; i.src = u })
// Z6, 512'lik karolar: bir piksel yaklaşık 0,9 km
const DUN = 32768, px = (e, b) => [(b + 180) / 360 * DUN, (1 - Math.asinh(Math.tan(e * Math.PI / 180)) / Math.PI) / 2 * DUN]
async function karoCiz(yol, W, Y, renkli) { // merkezi seçili yer olan W x Y tuval
  const t = document.createElement('canvas'), x = t.getContext('2d', { willReadFrequently: true }); t.width = W; t.height = Y; const [cx, cy] = px(yer.enlem, yer.boylam), x0 = Math.round(cx - W / 2), y0 = Math.round(cy - Y / 2), l = []
  for (let a = Math.floor(x0 / 512); a <= Math.floor((x0 + W) / 512); a++) for (let b = Math.floor(y0 / 512); b <= Math.floor((y0 + Y) / 512); b++) l.push(resim(`${rv.k}${yol}/512/6/${a}/${b}/${renkli}.png`).then(i => x.drawImage(i, a * 512 - x0, b * 512 - y0)))
  await Promise.all(l); return t
}
// En yakın yağış kümesi: çok zayıf yankılar (bej) sayılmaz, 5x5 karede en az 8 dolu piksel aranır
function enYakin(t) {
  const W = t.width, Y = t.height, d = t.getContext('2d').getImageData(0, 0, W, Y).data, km = 40075 * Math.cos(yer.enlem * Math.PI / 180) / DUN, dolu = (x, y) => { const i = 4 * (y * W + x); return d[i + 3] > 120 && !(d[i + 2] > 90 && d[i] > d[i + 2]) }; let en = null
  for (let y = 2; y < Y - 2; y += 3) for (let x = 2; x < W - 2; x += 3) { if (!dolu(x, y)) continue; const u = Math.hypot(x - W / 2, y - Y / 2) * km; if (u > 175 || (en && u >= en.km)) continue; let n = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) n += dolu(x + a, y + b); if (n >= 8) en = { km: u, aci: Math.atan2(x - W / 2, Y / 2 - y) * 180 / Math.PI } }
  return en
}
async function miniCiz(no) {
  const T = $('mini'), kap = T.parentElement, o = kis((kap.clientHeight || innerHeight) / (kap.clientWidth || innerWidth), .5, 2.3), W = 2 * Math.round((o > 1 ? 250 : 420) / 2), Y = 2 * Math.round(W * o / 2), k = 1100 / Math.max(W, Y), OY0 = .4, [cx, cy] = px(yer.enlem, yer.boylam), mt = v => (v / DUN - .5) * 40075016.686, m = uyduAn(), x = T.getContext('2d'); T.width = W * k; T.height = Y * k; x.fillStyle = '#2a375f'; x.fillRect(0, 0, T.width, T.height); $('yakin').textContent = 'Radar taranıyor…'; $('yakinalt').textContent = ''
  const uy = resim(wms('rgb_geocolour', m, { bbox: [mt(cx - W / 2), -mt(cy + Y * (1 - OY0)), mt(cx + W / 2), -mt(cy - Y * OY0)].map(v => v.toFixed(0)).join(), width: T.width, height: T.height, format: 'image/jpeg' })).catch(() => null), Y2 = 2 * Math.ceil(Y * (1 - OY0))
  const rad = (async () => { await radarListe(); const s = rv.l.at(-1), o = rv.l.at(-4) ?? rv.l[0], [a, b, kp, g] = await Promise.all([karoCiz(s.p, 400, 400, '2/1_1'), karoCiz(o.p, 400, 400, '2/1_1'), karoCiz('/v2/coverage/0', 3, 3, '0/0_0'), karoCiz(s.p, W, Y2, '2/1_1')]); return { s, a, g, y: enYakin(a), e: enYakin(b), v: varis(maske(b), maske(a)), kapali: kp.getContext('2d').getImageData(1, 1, 1, 1).data[3] > 100 } })().catch(() => null)
  const [u, r] = await Promise.all([uy, rad]); if (no !== istek) return
  belir(T, 0); if (u) x.drawImage(u, 0, 0, T.width, T.height); if (r) { x.globalAlpha = .85; x.drawImage(r.g, 0, Y2 / 2 - Y * OY0, W, Y, 0, 0, T.width, T.height); x.globalAlpha = 1 }
  x.font = '560 26px Figtree,sans-serif'; x.textAlign = 'center'; x.lineWidth = 6; x.lineJoin = 'round'; x.strokeStyle = 'rgba(18,24,54,.75)'; x.fillStyle = '#fff'; const mx = T.width / 2, my = T.height * OY0, yerl = [[mx, my]]
  for (const y of yerler.filter(y => !y[1])) { const [p, q] = px(y[2], y[3]), a = (p - cx) * k + mx, b = (q - cy) * k + my; if (a < 90 || a > T.width - 90 || b < 170 || b > T.height * .62 || yerl.some(z => Math.abs(z[0] - a) < 130 && Math.abs(z[1] - b) < 46)) continue; yerl.push([a, b]); x.strokeText(y[0], a, b); x.fillText(y[0], a, b) }
  $('minisaat').textContent = `Canlı ${u ? `uydu ${sa(trYaz(m))}` : ''}${u && r ? ', ' : ''}${r ? `radar ${sa(trYaz(r.s.m))}` : ''}`
  if (!r) { $('yakin').textContent = 'Uydudan son görüntü'; $('yakinalt').textContent = 'Radar şu an alınamadı' }
  else if (r.kapali) { $('yakin').textContent = 'Bu bölgeyi radar görmüyor'; $('yakinalt').textContent = 'Uydu görüntüsü açılabilir' }
  else { const y = r.y, f = y && r.e ? r.e.km - y.km : 0; $('yakin').textContent = !y ? '150 km içinde yağış görünmüyor' : y.km < 6 ? 'Yağış şu an tam burada' : `En yakın yağış ${nf(y.km)}\u00a0km ${yon(y.aci)}da`.replace(/(doğu|kuzey|güney|batı)da$/, (_, k) => k + ({ doğu: 'da', kuzey: 'de', güney: 'de', batı: 'da' })[k]); if (r.v && y && y.km >= 6) { const uz = $('yakin').textContent; $('yakin').textContent = `Yağış yaklaşık ${Math.max(10, Math.round(r.v / 10) * 10)} dakika sonra burada olabilir`; $('yakinalt').textContent = `${uz}. Süre, radardaki hareketten hesaplanan bir tahmin.` } else $('yakinalt').textContent = !y || y.km < 6 ? '' : f > 8 ? `Son yarım saatte ${nf(f)} km yaklaştı.` : f < -8 ? `Son yarım saatte ${nf(-f)} km uzaklaştı.` : 'Son yarım saatte uzaklığı pek değişmedi.' }
}
$('haritaac').onclick = () => { tip = 'radar'; sekme('radar'); setTimeout(function dene(n = 0) { if (acikS !== 'radar' || sayac) return; if (kare.length) $('oynat').click(); else if (n < 20) setTimeout(dene, 500, n + 1) }, 900) }

/* ---------- büyük harita ---------- */
let M = null, ML, tip = 'radar', kare = [], kn = 6, sayac = null, isn = null
const OLCEK = { yagis: [['#9fe4f5', 'Hafif'], ['#0077aa', 'Orta'], ['#ffd400', 'Kuvvetli'], ['#e0301e', 'Şiddetli']], hava: [['#6ed7af', 'Temiz'], ['#ffe08a', 'Orta'], ['#ffa55f', 'Kirli'], ['#f05f69', 'Çok kirli']], dalga: [['#5aa9e6', '0,5 m'], ['#7fdcb0', '1 m'], ['#ffe08a', '2 m'], ['#ff9560', '3 m'], ['#f2606e', '4 m']], yangin: [['#78cda5', 'Düşük'], ['#ffe08a', 'Orta'], ['#ffb74d', 'Yüksek'], ['#f5793b', 'Çok'], ['#d7263d', 'Aşırı']], yol: [['#7fe0ae', 'Uygun'], ['#ffd873', 'Dikkat'], ['#ff7272', 'Zor']], radar: [['#a89f80', 'Belirsiz'], ['#9fe4f5', 'Hafif'], ['#0077aa', 'Orta'], ['#ffd400', 'Kuvvetli'], ['#e0301e', 'Şiddetli']], uydu: [], film: [], yildirim: [['#fff3a3', 'Az'], ['#f59e0b', 'Çok'], ['#b91c1c', 'Yoğun şimşek']], ruzgar: [['#5faad7', 'Hafif'], ['#96d7aa', 'Orta'], ['#facd6e', 'Kuvvetli'], ['#f5786e', 'Fırtına']], sicak: [['#78a0ff', '-10°'], ['#82cdff', '0°'], ['#82dec8', '8°'], ['#ebe28c', '16°'], ['#ffbe64', '24°'], ['#fa7d5f', '32°']], kar: [['#c8deff', '5 cm'], ['#ebf0ff', '30 cm'], ['#d7c3ff', '80 cm'], ['#b48cf0', '150 cm']], deprem: [['#ff8f8f', 'Son 3 saat'], ['#ffc583', 'Son 12 saat'], ['#ffe6a8', 'Son 24 saat']] }
const TAHMIN = { ruzgar: 'hiz', sicak: 'sicak', kar: 'kar', hava: 'aqi' }, ILERI = t => TAHMIN[t] || FILM[t] || t === 'yol' || t === 'film'
async function haritaAc() {
  if (M) { M.resize(); return kareKur() }
  if (!document.querySelector('[href="harita/maplibre-gl.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'harita/maplibre-gl.css'; document.head.append(l) }
  $('zyazi').textContent = 'Harita açılıyor…'; ML = await import('./harita/maplibre-gl.mjs'); const stil = await getir('https://tiles.openfreemap.org/styles/dark')
  for (const l of stil.layers) if (l.layout?.['text-field'] && l.id.startsWith('place')) { l.layout['text-field'] = ['coalesce', ['get', 'name:tr'], ['get', 'name:latin'], ['get', 'name']]; l.paint = { ...l.paint, 'text-color': '#fff', 'text-halo-color': '#222c56', 'text-halo-width': 1.6 } }
  for (const l of stil.layers) { // koyu ama okunur zemin
    if (l.type === 'background') l.paint = { 'background-color': '#33406b' }; if (l.id === 'water') l.paint = { 'fill-color': '#222c56' }; if (l.id === 'waterway') l.paint = { 'line-color': '#222c56' }; if (l.id.startsWith('boundary')) l.paint = { ...l.paint, 'line-color': l.id === 'boundary_state' ? '#5a6896' : '#aab6dc' }
    if (/^(highway|road)/.test(l.id) && l.type === 'line') { l.paint = { ...l.paint, 'line-color': '#56649a' }; l.minzoom = Math.max(l.minzoom ?? 0, 7) }
    if (/^(landcover|landuse|building|railway|aeroway|ne2|highway_(path|minor)|highway_name)/.test(l.id)) l.layout = { ...l.layout, visibility: 'none' }
  }
  M = new ML.Map({ container: 'harita', style: stil, center: [yer.boylam, yer.enlem], zoom: 5.6, minZoom: 4, maxZoom: 9.5, dragRotate: false, pitchWithRotate: false, attributionControl: { compact: true, customAttribution: 'Radar: RainViewer | Uydu: EUMETSAT | Hava: Open-Meteo | Yağış tahmini ve dalga: DWD | Yangın: Copernicus EFFIS | Yol: OSRM | Deprem: EMSC' }, maxBounds: [[15, 29], [55, 49]] }); M.touchZoomRotate.disableRotation()
  const e = document.createElement('div'); e.className = 'isn'; isn = new ML.Marker({ element: e }).setLngLat([yer.boylam, yer.enlem]).addTo(M); M.on('click', noktaSor); ruzgarYol = ruzgarAkisi(M, $('ruzgart'), yavas); await new Promise(t => M.once('load', t)); document.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'); await kareKur()
}
let ruzgarYol = null, ekler = [], filmDepo = null, kurNo = 0
function temizle() { kare.forEach(k => k.id?.forEach(katmanSil)); ekler.forEach(katmanSil); for (const id of ['yolust', 'yolalt', 'yol']) katmanSil(id); yolSil(); kare = []; ekler = []; ruzgarYol?.dur(); clearTimeout(solma) }
const katmanSil = id => { if (M.getLayer(id)) M.removeLayer(id); if (M.getSource(id)) M.removeSource(id) }
const FB = [2650000, 4060000, 5130000, 5400000], FK = (() => { const b = x => x / 20037508.34 * 180, e = y => Math.atan(Math.sinh(y / 6378137)) * 180 / Math.PI; return [[b(FB[0]), e(FB[3])], [b(FB[2]), e(FB[3])], [b(FB[2]), e(FB[1])], [b(FB[0]), e(FB[1])]] })()
async function yumusakKenar(b) { // resmin kenarı haritada kesik durmasın
  const r = await createImageBitmap(b), c = document.createElement('canvas'), W = c.width = r.width, Y = c.height = r.height, x = c.getContext('2d'); x.drawImage(r, 0, 0); r.close(); x.globalCompositeOperation = 'destination-in'
  for (const [a, s, p] of [[W, 0, .07], [0, Y, .12]]) { const g = x.createLinearGradient(0, 0, a, s); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(p, '#000'); g.addColorStop(1 - p, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, Y) }
  return URL.createObjectURL(await new Promise(t => c.toBlob(t, 'image/webp', .85)))
}
async function filmAl(ilerle) { // saat başı bir resim, 25 kare; dörder dörder iner
  if (filmDepo && Date.now() - filmDepo.an < 18e5) return filmDepo.l; const son = Math.floor((Date.now() - 25 * 6e4) / SAAT) * SAAT, l = Array(25).fill(null); let i = 0, b = 0
  await Promise.all(Array.from({ length: 4 }, async () => { while (i < 25) { const k = i++, m = son - (24 - k) * SAAT; try { const r = await fetch(wms('rgb_geocolour', m, { bbox: FB.join(), width: 1100, height: 594, format: 'image/jpeg' })); if (r.ok && r.headers.get('content-type')?.startsWith('image')) l[k] = { m, url: await yumusakKenar(await r.blob()) } } catch { } ilerle(++b) } }))
  const s = l.filter(Boolean); if (s.length < 6) throw Error('film'); filmDepo?.l.forEach(k => URL.revokeObjectURL(k.url)); filmDepo = { an: Date.now(), l: s }; return s
}
async function kareKur() {
  const t = tip, no = ++kurNo, eskimi = () => no !== kurNo; temizle(); dur(); noktaKapat(); const karo = (u, op) => ({ k: { type: 'raster', tiles: [u], tileSize: 512, maxzoom: 7 }, op }), foto = (url, c, op) => ({ k: { type: 'image', url, coordinates: c }, op })
  $('olcek').innerHTML = OLCEK[t].map(([c, ad]) => `<span><i style="background:${c}"></i>${ad}</span>`).join(''); for (const b of $('turler').children) b.setAttribute('aria-pressed', b.dataset.t === t); kayan($('turler')); $('s-radar').dataset.t = t; $('zyazi').textContent = 'Yükleniyor…'; $('zalt').textContent = ''
  let l, g; try {
    if (t === 'radar') { await radarListe(); const r = rv.l; l = [6, 5, 4, 3, 2, 1, 0].map(k => r[Math.max(0, r.length - 1 - 2 * k)]).map(f => ({ m: f.m, u: [karo(`${rv.k}${f.p}/512/{z}/{x}/{y}/2/1_1.png`, .82)] })) }
    else if (t === 'film') { if (M.getZoom() > 5.2) M.easeTo({ center: [35, 39], zoom: innerWidth < 700 ? 4.4 : 5.4 }); l = (await filmAl(n => { if (!eskimi()) $('zyazi').textContent = `Film hazırlanıyor, %${n * 4}` })).map(f => ({ m: f.m, u: [foto(f.url, FK, 1)] })) }
    else if (t === 'yol') l = await yolKur(eskimi)
    else if (FILM[t]) { if (M.getZoom() > 6.6) M.easeTo({ zoom: 5.4 }); l = (await filmYap(t, n => { if (!eskimi()) $('zyazi').textContent = `Harita hazırlanıyor, %${n}` })).map(f => ({ m: f.m, sinif: f.sinif, u: [foto(f.url, FK, t === 'yangin' ? .8 : .88)] })) }
    else if (TAHMIN[t]) { g = await (t === 'hava' ? kirlilik : izgara)(yerler.filter(y => !y[1])); l = g.saat.map((m, i) => ({ m, u: [foto(boya(g[TAHMIN[t]][i], TAHMIN[t]), KOSE, t === 'kar' ? .85 : t === 'ruzgar' ? .5 : .66)] })) }
    else if (t === 'deprem') { const d = await depremler(); if (!eskimi()) depremCiz(d); return }
    else { const s = uyduAn(), w = { bbox: '{bbox-epsg-3857}', width: 512, height: 512, transparent: 'true' }; l = [6, 5, 4, 3, 2, 1, 0].map(k => s - k * 12e5).map(m => ({ m, u: [karo(wms('rgb_geocolour', m, { ...w, format: 'image/jpeg' }), .95), ...(t === 'yildirim' ? [karo(wms('li_afa', m, { ...w, format: 'image/png' }), .95)] : [])] })) }
  } catch (e) { console.error(e); if (!eskimi()) $('zyazi').textContent = 'Görüntü şu an alınamadı'; return } if (eskimi()) return
  kare = l; const S = M.getStyle().layers, alt = (S.find(x => x.id === (t === 'radar' ? 'place_other' : 'boundary_state')) ?? S.find(x => x.type === 'symbol'))?.id
  kare.forEach((k, i) => { k.id = k.u.map((_, j) => `k${i}_${j}`); k.u.forEach((u, j) => { M.addSource(k.id[j], u.k); M.addLayer({ id: k.id[j], type: 'raster', source: k.id[j], paint: { 'raster-opacity': 0, 'raster-opacity-transition': { duration: yavas ? 0 : t === 'film' ? 200 : 420 }, 'raster-fade-duration': 0 } }, alt) }) })
  if (g) { // illerin kendi sayıları
    const a = TAHMIN[t], font = S.find(x => x.id.startsWith('place'))?.layout?.['text-font'] ?? ['Noto Sans Regular']; M.addSource('deger', { type: 'geojson', data: { type: 'FeatureCollection', features: g.il.map(y => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [y.b, y.e] }, properties: Object.fromEntries(y[a].map((v, i) => ['v' + i, a === 'kar' && v < 1 ? '' : nf(v) + (a === 'sicak' ? '°' : '')])) })) } })
    M.addLayer({ id: 'deger', type: 'symbol', source: 'deger', layout: { 'text-field': ['get', 'v0'], 'text-font': font, 'text-size': 17, 'text-offset': [0, -1], 'text-padding': 6 }, paint: { 'text-color': '#fff', 'text-halo-color': 'rgba(24,32,66,.85)', 'text-halo-width': 1.6 } }); ekler.push('deger')
  }
  $('zcubuk').max = kare.length - 1; kareGoster(ILERI(t) ? 0 : kare.length - 1); if (t === 'yol') return; if (t === 'ruzgar') { ruzgarYol.ver(g.u[0], g.v[0]); ruzgarYol.basla() } if (t === 'film') $('oynat').click()
}
let solma = 0
const sureSoz = d => d < 60 ? `${d} dk` : d % 60 && d < 600 ? `${Math.floor(d / 60)} sa ${d % 60} dk` : `${Math.round(d / 60)} sa`
function kareGoster(n) {
  const eski = kn; kn = n; $('zcubuk').value = n; clearTimeout(solma); const ayar = (k, i) => k.id.forEach((id, j) => M.getLayer(id) && M.setPaintProperty(id, 'raster-opacity', i === n ? k.u[j].op : 0))
  if ((['uydu', 'film', 'yildirim'].includes(tip) || FILM[tip]) && n > eski) { const l = kare; ayar(l[n], n); solma = setTimeout(() => l === kare && l.forEach(ayar), tip === 'film' ? 210 : 430) } else kare.forEach(ayar) // uyduda yeni kare eskisinin üstünde belirir, ekran kararmaz
  const k = kare[n]; if (!k) return; const d = Math.round((Date.now() - k.m) / 6e4), ta = TAHMIN[tip], uz = trYaz(k.m)
  $('zyazi').textContent = ta && !n ? 'Şimdi' : (ta || tip === 'film' ? buyut(gunAdi(uz, 'short')) + ' ' : '') + sa(uz); $('zalt').textContent = ta ? n ? `${n * 4} saat sonrası, tahmin` : tip === 'sicak' ? 'Derece' : tip === 'kar' ? 'Kar kalınlığı, cm' : 'Rüzgâr, km/sa' : n === kare.length - 1 && tip !== 'film' ? `En yeni görüntü, ${sureSoz(d)} önce` : `${sureSoz(d)} önce`
  if (tip === 'hava' && !n) $('zalt').textContent = 'Küçük sayı daha temiz hava'
  if (FILM[tip]) { const f = FILM[tip], gu = f.gun ? uz.slice(0, 10) : '', bu = trYaz(Date.now()).slice(0, 10), fark = gu ? Math.round((Date.parse(gu) - Date.parse(bu)) / 864e5) : 0, s = k.sinif(yer.boylam, yer.enlem); $('zyazi').textContent = gu ? fark === 0 ? 'Bugün' : fark === 1 ? 'Yarın' : buyut(gunAdi(gu)) : `${buyut(gunAdi(trYaz(k.m - (tip === 'yagis' ? f.adim : 0)), 'short'))} ${tip === 'yagis' ? sa(trYaz(k.m - f.adim)) + '–' : ''}${sa(uz)}`; $('zalt').textContent = s ? `${yer.ad}: ${s.toLocaleLowerCase('tr')}` : tip === 'dalga' ? 'Dalga yüksekliği, tahmin' : 'Tahmin' }
  if (tip === 'yol') yolGoster(n)
  if (ta && M.getLayer('deger')) M.setLayoutProperty('deger', 'text-field', ['get', 'v' + n]); if (tip === 'ruzgar' && k) izgara([]).then(g => tip === 'ruzgar' && ruzgarYol.ver(g.u[n], g.v[n]))
}
const OY = '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>', DU = '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14" stroke-width="4"/></svg>'
const dur = () => { clearInterval(sayac); sayac = null; $('oynat').innerHTML = OY; $('oynat').setAttribute('aria-label', 'Oynat') }; dur()
$('oynat').onclick = () => { if (sayac) return dur(); if (!kare.length) return; $('oynat').innerHTML = DU; $('oynat').setAttribute('aria-label', 'Durdur'); let b = 0; const s = tip === 'film' ? 260 : tip === 'yol' ? 700 : TAHMIN[tip] || tip === 'yangin' ? 1300 : 650, bek = tip === 'film' ? 4 : 2; if (kn === kare.length - 1) kareGoster(0); sayac = setInterval(() => { if (kn === kare.length - 1 && b++ < bek) return; b = 0; kareGoster((kn + 1) % kare.length) }, s) }
$('zcubuk').oninput = e => { dur(); if (kare.length) kareGoster(+e.target.value) }
$('turler').onclick = e => { const t = e.target.dataset.t; if (t && M) { tip = t; kareKur() } }; $('konumla').onclick = () => M?.easeTo({ center: [yer.boylam, yer.enlem], zoom: 6.5 })

/* bütün katmanlar tek listede */
const KAT = { radar: ['Radar', 'Şu an yağan'], yagis: ['Yağış tahmini', '48 saat ileri'], uydu: ['Uydu', 'Canlı bulutlar'], film: ['24 saat', 'Bulutların bir günü'], ruzgar: ['Rüzgâr', 'Akan rüzgâr'], sicak: ['Sıcaklık', '24 saat ileri'], hava: ['Hava kirliliği', 'Solunan havanın temizliği'], dalga: ['Dalga', 'Denizde 48 saat'], kar: ['Kar', 'Yerdeki kar'], yangin: ['Yangın tehlikesi', 'Ormanlar için 6 gün'], yildirim: ['Yıldırım', 'Uydudan şimşekler'], deprem: ['Deprem', 'Son 24 saat'] }
$('katmanac').onclick = () => { kagitAc(`<h2>Harita katmanları</h2><div class="katlar" id="katlar">${Object.entries(KAT).map(([k, [a, s]]) => `<button type="button" data-t="${k}" aria-pressed="${k === tip}"><b>${a}</b><small>${s}</small></button>`).join('')}</div>`); $('katlar').onclick = e => { const b = e.target.closest('button'); if (b && M) { kagitKapat(); tip = b.dataset.t; kareKur() } } }

/* ---------- yol havası: çubuk çıkış saatidir, kaydırınca yolun rengi değişir ---------- */
let yolY = null, yolIs = []
const yolSil = () => { yolIs.forEach(i => i.remove()); yolIs = [] }, sureYaz = s => { const d = Math.round(s * 6) * 10; return `${d >= 60 ? `${Math.floor(d / 60)} saat` : ''}${d % 60 ? ` ${d % 60} dakika` : ''}`.trim() }
function yolSor() {
  const k = kesifAl(); k.liste(); kagitAc(`<h2>Yol havası</h2><div class="ikiyer"><label class="alan">Nereden<input id="y1" list="yerliste" value="${kac(k.secili())}" autocomplete="off"></label><label class="alan">Nereye<input id="y2" list="yerliste" value="${kac(oku('yolhedef', ''))}" placeholder="Ankara" autocomplete="off"></label></div><p class="konnot" id="ynot" role="status"></p><button type="button" class="dugme" id="yciz">Yolu çiz</button>`)
  $('yciz').onclick = () => { const a = k.yerBul($('y1').value), b = k.yerBul($('y2').value); if (!a || !b) return $('ynot').textContent = 'Bu adla bir yer bulunamadı.'; if (uzaklik(a[2], a[3], b[2], b[3]) < 15) return $('ynot').textContent = 'Bu iki yer birbirine çok yakın.'; yaz('yolhedef', $('y2').value); const c = y => ({ ad: y[0], enlem: y[2], boylam: y[3] }); yolIstek = [c(a), c(b)]; tip = 'yol'; kagitKapat(); if (acikS !== 'radar') sekme('radar'); else if (M) kareKur() }
}
let yolIstek = null
const yolSeyrek = () => { const l = []; for (const i of [yolIs[0], yolIs.at(-1), ...yolIs.slice(1, -1)]) { if (!i) continue; const p = M.project(i.getLngLat()), us = l.some(q => Math.abs(q.x - p.x) < 64 && Math.abs(q.y - p.y) < 46); i.getElement().style.visibility = us ? 'hidden' : ''; if (!us) l.push(p) } } // üst üste binen duraklar gizlenir, yaklaşınca açılır
async function yolKur(eskimi) {
  $('zyazi').textContent = 'Yol hazırlanıyor…'; const Y = await yolAl(...yolIstek); if (eskimi()) return []; yolY = Y; Y.bas = Date.now(); Y.iyi = enIyi(Y, Y.bas)
  const alt = M.getStyle().layers.find(x => x.type === 'symbol')?.id; M.addSource('yol', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } }); for (const [id, w, c] of [['yolalt', 11, '#141b3c'], ['yolust', 6.5, ['get', 'c']]]) M.addLayer({ id, type: 'line', source: 'yol', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-width': w, 'line-color': c } }, alt)
  const x = Y.n.map(p => p[0]), y = Y.n.map(p => p[1]); M.fitBounds([[Math.min(...x), Math.min(...y)], [Math.max(...x), Math.max(...y)]], { padding: { top: 188, bottom: 336, left: 44, right: 96 }, duration: yavas ? 0 : 900, maxZoom: 9 })
  const s = Y.nokta.length, d = Math.min(5, s), yr = Array.from({ length: d }, (_, i) => Math.round(i * (s - 1) / (d - 1))); yolSil(); yolIs = yr.map(j => { const e = document.createElement('div'); e.className = 'yolis'; e.dataset.j = j; return new ML.Marker({ element: e }).setLngLat([Y.nokta[j].b, Y.nokta[j].e]).addTo(M) }); yolSeyrek(); if (!M.yolDinle) { M.yolDinle = 1; M.on('move', yolSeyrek) }
  return Array.from({ length: 25 }, (_, i) => ({ m: cikis(Y.bas, i), u: [] }))
}
const yolYer = (Y, j) => j === 0 ? Y.a.ad : j === Y.nokta.length - 1 ? Y.b.ad : yakinYer(Y.nokta[j].e, Y.nokta[j].b)[0], onluk = m => Math.round(m / 6e5) * 6e5, yolSaat = m => { const t = trYaz(onluk(m)); return `${t.slice(0, 10) === trYaz(Date.now()).slice(0, 10) ? '' : buyut(gunAdi(t, 'short')) + ' '}${sa(t)}` }
function yolGoster(n) {
  const Y = yolY; if (!Y || !M.getSource('yol')) return; const v = yolculuk(Y, cikis(Y.bas, n)), k = v.l[v.en]
  M.getSource('yol').setData({ type: 'FeatureCollection', features: Y.parca.map((p, i) => ({ type: 'Feature', geometry: { type: 'LineString', coordinates: p }, properties: { c: YOLRENK[v.renk[i]] } })) })
  for (const i of yolIs) { const e = i.getElement(), x = v.l[e.dataset.j]; e.innerHTML = `<b>${nf(x.H.temperature_2m[x.i])}°</b><small>${sa(trYaz(onluk(x.m)))}</small>`; e.style.setProperty('--r', YOLRENK[x.s[0]]) }
  $('zyazi').textContent = n ? `${yolSaat(cikis(Y.bas, n))} çıkışı` : 'Şimdi çıkılırsa'; $('zalt').textContent = `Varış ${yolSaat(v.l.at(-1).m)}`
  const soz = k.s[0] === 1 ? 'Yol boyunca sorun görünmüyor' : `${yolYer(Y, v.en)} çevresinde ${k.s[2]}`, h = `<div><b>${soz}</b><small>${nf(Y.km)} km, molasız yaklaşık ${sureYaz(Y.saat)}.${Y.tahmini ? ' Yol bilgisi alınamadı, kuş uçuşu çizildi.' : ''}</small><button type="button" class="dugme" data-yol="ayrinti">Durak durak</button>${Y.iyi !== n && v.zor > 0 ? `<button type="button" class="dugme acik" data-yol="iyi">En rahatı ${Y.iyi ? yolSaat(cikis(Y.bas, Y.iyi)) : 'şimdi'}</button>` : ''}</div>`
  if ($('noktakart').hidden) noktaAc(h); else $('noktakart').firstElementChild.outerHTML = h
}
function yolAyrinti() { const Y = yolY, v = yolculuk(Y, cikis(Y.bas, kn)); let son = ''; kagitAc(`<h2>${kac(Y.a.ad)} – ${kac(Y.b.ad)}</h2><p><small>${yolSaat(cikis(Y.bas, kn))} çıkışına göre. Süreye mola ve trafik eklenmedi.</small></p><ul class="yaylalar">${v.l.map((x, j) => { const ad = yolYer(Y, j); if (ad === son && j < v.l.length - 1) return ''; son = ad; return `<li>${simge(kodla(x.H.weather_code[x.i])[0], !!x.H.is_day[x.i])}<div><b>${kac(ad)}</b><small><i class="yn" style="--r:${YOLRENK[x.s[0]]}"></i>${yolSaat(x.m)}, ${x.s[1].toLocaleLowerCase('tr')}</small></div><strong>${nf(x.H.temperature_2m[x.i])}°</strong></li>` }).join('')}</ul><p><small>Kapalı yollar burada görünmez. Yol durumu için Karayolları 159 aranabilir.</small></p>`) }
$('yolac').onclick = $('yolac2').onclick = yolSor

/* depremler ve haritada bir yere dokunma */
const yakinSoz = (e, b) => { const y = yakinYer(e, b), u = uzaklik(e, b, y[2], y[3]); return u > 90 ? 'Türkiye dışı' : `${y[0]}${y[1] ? ', ' + y[1] : ''}${u > 15 ? ' yakını' : ''}` }
function depremCiz(l) {
  const n = Date.now(), v = l.filter(d => { const y = yakinYer(d.e, d.b); return uzaklik(d.e, d.b, y[2], y[3]) < 120 }), en = v.reduce((a, d) => !a || d.m > a.m ? d : a, null)
  M.addSource('deprem', { type: 'geojson', data: { type: 'FeatureCollection', features: v.sort((a, b) => a.t - b.t).map(d => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [d.b, d.e] }, properties: { m: d.m, d: d.d, t: d.t, y: nf(d.m, 1), s: (n - d.t) / SAAT } })) } })
  M.addLayer({ id: 'deprem', type: 'circle', source: 'deprem', paint: { 'circle-radius': ['interpolate', ['linear'], ['get', 'm'], 1.5, 5, 3, 11, 4, 18, 5, 28, 7, 50], 'circle-color': ['step', ['get', 's'], '#ff8f8f', 3, '#ffc583', 12, '#ffe6a8'], 'circle-opacity': .72, 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.2 } }); ekler.push('deprem')
  $('zyazi').textContent = `Son 24 saatte ${v.length} deprem`; $('zalt').textContent = en ? `En büyüğü ${nf(en.m, 1)}, ${yakinSoz(en.e, en.b)}` : ''; if (M.getZoom() > 5.2) M.easeTo({ center: [35, 39], zoom: innerWidth < 700 ? 4.4 : 5.4 })
}
let noktaIsn = null, noktaNo = 0
function noktaKapat() { noktaNo++; $('noktakart').hidden = true; noktaIsn?.remove(); noktaIsn = null }
const noktaAc = h => { const k = $('noktakart'), y = k.hidden; k.innerHTML = h + '<button type="button" class="yuvar" data-kapat aria-label="Kapat"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>'; k.hidden = false; if (y) belir(k, 24) }
async function noktaSor(o) {
  const { lng: b, lat: e } = o.lngLat; if (tip === 'deprem' && M.getLayer('deprem')) { const f = M.queryRenderedFeatures([[o.point.x - 8, o.point.y - 8], [o.point.x + 8, o.point.y + 8]], { layers: ['deprem'] }).sort((a, z) => z.properties.m - a.properties.m)[0]; if (f) { noktaKapat(); const p = f.properties, [x, y] = f.geometry.coordinates; return noktaAc(`<strong>${nf(p.m, 1)}</strong><div><b>${kac(yakinSoz(y, x))}</b><small>${sureSoz(Math.round((Date.now() - p.t) / 6e4))} önce, ${nf(p.d)} km derinde</small></div>`) } }
  if (tip === 'yol') return; const sn0 = kare[kn]?.sinif?.(b, e), sn = sn0 && sn0 !== 'Yağış yok' ? `${$('zyazi').textContent}: ${sn0.toLocaleLowerCase('tr')}` : ''; noktaKapat(); const no = noktaNo, el = document.createElement('div'); el.className = 'isn kucuk'; noktaIsn = new ML.Marker({ element: el }).setLngLat([b, e]).addTo(M); noktaAc('<div><b>Hava alınıyor…</b></div>')
  try {
    const h = await getir('https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({ latitude: e.toFixed(3), longitude: b.toFixed(3), timezone: 'Europe/Istanbul', current: 'temperature_2m,weather_code,is_day,wind_speed_10m', hourly: 'precipitation,precipitation_probability', forecast_hours: 24 })); if (no !== noktaNo) return
    const c = h.current, i = h.hourly.precipitation.findIndex((p, k) => p >= .2 && h.hourly.precipitation_probability[k] >= 50), y = yakinYer(e, b), ic = uzaklik(e, b, y[2], y[3]) < 60, [tur, ad] = kodla(c.weather_code)
    noktaAc(`${simge(tur, !!c.is_day, true)}<div><b>${kac(yakinSoz(e, b))} ${nf(c.temperature_2m)}°</b><small>${sn ? `<b class="sn">${sn}${tip === 'yangin' ? ', resmî uyarı değildir' : ''}</b>` : ''}${ad}, rüzgâr ${nf(c.wind_speed_10m)} km/sa. ${i < 0 ? '24 saat yağış görünmüyor.' : i === 0 ? 'Yağış var.' : `${sa(h.hourly.time[i])} civarı yağış.`}</small>${ic ? `<button type="button" class="dugme" data-git="${kac(JSON.stringify(y))}">Ayrıntısını aç</button>` : ''}</div>`)
  } catch { if (no === noktaNo) noktaAc('<div><b>Hava şu an alınamadı</b></div>') }
}
$('noktakart').onclick = e => { const y0 = e.target.dataset.yol; if (y0 === 'ayrinti') return yolAyrinti(); if (y0 === 'iyi') { dur(); return kareGoster(yolY.iyi) } const g = e.target.closest('[data-git]'); if (g) { const y = JSON.parse(g.dataset.git); noktaKapat(); kaydi.bugun = 0; sekme('bugun'); ac({ ad: y[0], enlem: y[2], boylam: y[3] }) } else if (e.target.closest('[data-kapat]')) noktaKapat() }

/* ---------- keşfet ---------- */
const BOLGE = { karadeniz: ['Karadeniz', 'Artvin,Rize,Trabzon,Giresun,Ordu,Samsun,Sinop,Kastamonu,Bartın,Zonguldak,Karabük,Bolu,Düzce,Çorum,Amasya,Tokat,Gümüşhane,Bayburt'], marmara: ['Marmara', 'İstanbul,Kocaeli,Sakarya,Yalova,Bursa,Balıkesir,Çanakkale,Tekirdağ,Edirne,Kırklareli,Bilecik'], ege: ['Ege', 'İzmir,Manisa,Aydın,Muğla,Denizli,Uşak,Kütahya,Afyonkarahisar'], akdeniz: ['Akdeniz', 'Antalya,Isparta,Burdur,Mersin,Adana,Osmaniye,Hatay,Kahramanmaraş'], ic: ['İç Anadolu', 'Ankara,Konya,Eskişehir,Kayseri,Sivas,Yozgat,Kırşehir,Kırıkkale,Nevşehir,Niğde,Aksaray,Karaman,Çankırı'], dogu: ['Doğu Anadolu', 'Erzurum,Erzincan,Kars,Ardahan,Iğdır,Ağrı,Van,Hakkâri,Bitlis,Muş,Bingöl,Tunceli,Elazığ,Malatya'], guneydogu: ['Güneydoğu Anadolu', 'Gaziantep,Şanlıurfa,Diyarbakır,Mardin,Batman,Siirt,Şırnak,Adıyaman,Kilis'] }
const SIRA = { sicak: ['En sıcak', x => x.temperature_2m, v => nf(v) + '°'], soguk: ['En soğuk', x => -x.temperature_2m, v => nf(-v) + '°'], ruzgar: ['En rüzgârlı', x => x.wind_gusts_10m, v => nf(v) + ' km/sa'], nem: ['En nemli', x => x.relative_humidity_2m, v => '%' + nf(v)] }
let sira = 'sicak', iller = null, kesNo = 0, kesif = null
function bolge(p = yer, g = trYaz(Date.now()).slice(5, 10), gunduz = C.is_day, kar = p === yer && C.snow_depth >= .03) {
  const y = yakinYer(p.enlem, p.boylam), il = y[1] || y[0], [b, [ad]] = Object.entries(BOLGE).find(([, v]) => v[1].split(',').includes(il)) ?? ['karadeniz', ['Türkiye']], m = g >= '12-01' || g < '03-01' ? 'kis' : g >= '09-20' ? 'guz' : ''
  return [ad, `gorsel/${!gunduz ? b === 'karadeniz' ? 'gece' : b + '-gece' : kar ? b === 'karadeniz' ? 'kar' : b + '-kar' : m ? `${b}-${m}` : b === 'karadeniz' ? 'acik' : b}.webp`]
}
const illerAl = async () => { if (!iller || Date.now() - iller.an > 9e5) { const l = yerler.filter(y => !y[1]), v = await getir('https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({ latitude: l.map(y => y[2]).join(), longitude: l.map(y => y[3]).join(), current: 'temperature_2m,wind_gusts_10m,relative_humidity_2m' })); iller = { an: Date.now(), l: l.map((y, i) => ({ ad: y[0], y, c: v[i].current })) } } return iller }
const kesifAl = () => kesif ??= kesifKur({ nf, renk, kodla, belir, kagitAc, bolge, trYaz, kar2, hex, bildir, kayan, yavas, yerler: () => yerler, yer: () => yer, D: () => D, C: () => C, g0: () => g0 })
async function kesfetAc() {
  const no = ++kesNo, [ad, r] = bolge(); $('sresim').src = r; $('sbolge').textContent = ad; $('sad').textContent = yer.ad; kesifAl(); kesif.kutular(); $('sirala').innerHTML = Object.entries(SIRA).map(([k, [a]]) => `<button type="button" data-k="${k}">${a}</button>`).join('')
  try { await illerAl(); if (no === kesNo) siraCiz() } catch { $('liste').innerHTML = '<li>Sıralama şu an alınamadı.</li>' }
}
function siraCiz() {
  const [, al, yz] = SIRA[sira], varmi = iller.l.some(x => x.ad === yer.ad), l = iller.l.map(x => ({ ad: x.ad, y: x.y, v: al(x.c) })); if (!varmi) l.push({ ad: yer.ad, y: [yer.ad, '', yer.enlem, yer.boylam], v: al(C) }); l.sort((a, b) => b.v - a.v); const n = l.findIndex(x => x.ad === yer.ad); for (const b of $('sirala').children) b.setAttribute('aria-pressed', b.dataset.k === sira); kayan($('sirala'))
  $('tsira').textContent = `${yer.ad} ${n + 1}. sırada`; $('liste').innerHTML = [...l.slice(0, 7).map((x, i) => [x, i]), ...(n > 6 ? [[l[n], n]] : [])].map(([x, i]) => `<li class="${i === n ? 'ben' : ''}"><button type="button" data-i="${i}"><span>${i + 1}</span>${kac(x.ad)}<b>${yz(x.v)}</b></button></li>`).join(''); [...$('liste').children].forEach((e, i) => belir(e, 10, i * 28)); $('liste').onclick = e => { const i = e.target.closest('button')?.dataset.i; if (i != null) { const y = l[i].y; ac({ ad: y[0], enlem: y[2], boylam: y[3] }); sekme('bugun') } }
}
$('sirala').onclick = e => { const k = e.target.dataset.k; if (k && iller) { sira = k; siraCiz() } }
async function gecmis(no) {
  const bug = D.time[g0], ag = bug.slice(5) === '02-29' ? '02-28' : bug.slice(5), yil = +bug.slice(0, 4), N = 30, ad = `yg:${yer.enlem.toFixed(1)},${yer.boylam.toFixed(1)}:${ag}`; $('gbas').textContent = `Son 30 yılda ${new Date(bug).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}`; $('gsoz').textContent = 'Eski kayıtlara bakılıyor…'; $('gecmis').innerHTML = $('serit').innerHTML = ''
  try {
    let v = oku(ad, null); if (!v) { const tek = x => Array(N).fill(x).join(), t = Array.from({ length: N }, (_, i) => `${yil - N + i}-${ag}`).join(); v = (await getir('https://archive-api.open-meteo.com/v1/archive?' + new URLSearchParams({ latitude: tek(yer.enlem), longitude: tek(yer.boylam), start_date: t, end_date: t, daily: 'temperature_2m_max', models: 'era5_seamless', timezone: 'Europe/Istanbul' }))).map((x, i) => [yil - N + i, x.daily.temperature_2m_max[0]]).filter(x => x[1] != null); yaz(ad, v) } if (no !== istek) return
    const bu = D.temperature_2m_max[g0], s = [...v].sort((a, b) => a[1] - b[1]), a = s[0], z = s.at(-1), ort = v.reduce((t, x) => t + x[1], 0) / v.length, mn = Math.min(a[1], bu), mx = Math.max(z[1], bu), daha = v.filter(x => x[1] < bu).length, yer1 = (bu - mn) / (mx - mn) * 100
    $('gsoz').textContent = bu > z[1] ? `Bugün son ${v.length} yılın en sıcak ${new Date(bug).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })} günü olabilir.` : bu < a[1] ? `Bugün son ${v.length} yılın en soğuk ${new Date(bug).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })} günü olabilir.` : `Bugün, son ${v.length} yılın ${daha} tanesinden daha sıcak.`
    $('gecmis').innerHTML = `<div class="gc"><i style="left:${yer1}%"></i><b style="left:${kis(yer1, 14, 86)}%">Bugün ${nf(bu)}°</b></div><div class="uc"><div><b>${nf(a[1])}°</b><small>En soğuk, ${a[0]}</small></div><div style="text-align:center"><b>${nf(ort)}°</b><small>Ortalama</small></div><div><b>${nf(z[1])}°</b><small>En sıcak, ${z[0]}</small></div></div>`
    belir($('gecmis')); belir($('serit'), 0); $('serit').innerHTML = v.map(x => { const f = kis((x[1] - ort) / 8, -1, 1); return `<i data-y="${x[0]}" data-t="${x[1]}" style="background:${f < 0 ? kar2('#e9e4e6', '#4f7fe0', -f) : kar2('#e9e4e6', '#e0605e', f)}"></i>` }).join('')
    $('serit').onclick = e => { const { y, t } = e.target.dataset; if (!y) return; for (const i of $('serit').children) i.classList.toggle('sec', i === e.target); const f = t - bu; $('gyil').textContent = `${y} yılında aynı gün en yüksek ${nf(+t)}° idi, ${Math.abs(f) < 1 ? 'bugünle aynı.' : `bugünden ${nf(Math.abs(f))}° ${f > 0 ? 'sıcak' : 'soğuk'}.`}`; belir($('gyil'), 6) }; $('gyil').textContent = 'Her şerit bir yıl. Dokununca o yıl görünür.'
  } catch { if (no === istek) $('gsoz').textContent = 'Eski kayıtlar şu an alınamadı.' }
}

/* ---------- akış: yukarı kaydırınca sahne, yana kaydırınca şehir değişir ---------- */
const akis = $('s-bugun'), SAHNE = { plan: 'Günün planı', karne: 'Dün ne dedik, ne oldu', yagis: 'En yakın yağış', yore: 'Yayla ve sahil (Karadeniz)', motor: 'Motosiklet puanı', oneri: 'Günlük öneriler', olcum: 'Saat saat ölçümler', gecmis: 'Geçmişte bugün', gece: 'Bu gece gökyüzü', gunler: '14 gün', turkiye: 'Türkiye şu an', soru: 'Günün sorusu' }
let yorede = false, yuk = 0, bah = null, gozcu = null, gokKare = 0, cubukta = false, bilZ = 0
const bildir = (t, s = 3200) => { clearTimeout(bilZ); $('durum').textContent = t; if (s) bilZ = setTimeout(() => { $('durum').textContent = '' }, s) }
const duzen = () => { const k = oku('sahneler', []).filter(x => SAHNE[x.s]), v = s => k.some(x => x.s === s) ? [] : [{ s, a: s !== 'motor' }]; return [...v('plan'), ...k, ...Object.keys(SAHNE).filter(s => s !== 'plan').flatMap(v)] }
const sahneEl = s => akis.querySelector(`[data-s=${s}]`)
function duzenUygula() {
  for (const { s, a } of duzen()) { const e = sahneEl(s); e.hidden = !a || s === 'yore' && !yorede; akis.insertBefore(e, akis.querySelector('.son')) }
  const g = [...akis.querySelectorAll('.sahne[data-s]')].filter(e => !e.hidden); $('noktalar').innerHTML = g.map(e => `<i data-s="${e.dataset.s}"></i>`).join('')
  gozcu?.disconnect(); gozcu = new IntersectionObserver(l => { for (const x of l) { const s = x.target.dataset.s; if (x.intersectionRatio >= .5) { x.target.classList.add('gor'); sahneGec(s) } else if (x.intersectionRatio < .1) x.target.classList.remove('gor') } }, { root: akis, threshold: [0, .1, .5] }); g.forEach(e => gozcu.observe(e))
}
function sahneGec(s) { // yanındaki sahnenin verisi önceden hazırlanır
  if (s !== sahnede) { const e = sahnede; sahnede = s; for (const n of $('noktalar').children) n.classList.toggle('sec', n.dataset.s === s); $('kaydir').classList.toggle('git', s !== 'simdi'); ustRenk(); if (H && (s === 'gece' || e === 'gece')) gokAkit() }
  if (!H) return; const l = [...akis.querySelectorAll('.sahne[data-s]')].filter(e => !e.hidden), i = l.findIndex(e => e.dataset.s === s); for (const e of [l[i], l[i + 1]]) if (e) hazirla(e.dataset.s)
}
let hazir = {}
function hazirla(s) { if (hazir[s] === istek) return; hazir[s] = istek; if (s === 'karne') karneCiz(istek); if (s === 'yagis') miniCiz(istek); if (s === 'gecmis') gecmis(istek); if (s === 'yore') { const no = istek; yoreCiz({ yer, H, C, b0, bah, gecerli: () => no === istek, kagitAc, simge, kodla }) } if (s === 'turkiye') turkiyeCiz(istek) }
// Gece sahnesinde gökyüzü bu gecenin saatine kadar akar, çıkınca geri döner
let gokF = 0
function gokAkit() { cancelAnimationFrame(gokKare); const g = S.alt.reduce((e, a, k) => a < S.alt[e] ? k : e, 0), son = sahnede === 'gece' ? g : (kon % 24 + 24) % 24, bas = sahnede === 'gece' ? (kon % 24 + 24) % 24 : gokF, t0 = performance.now(); (function k(z) { const o = yavas ? 1 : kis((z - t0) / 1100, 0, 1); gokF = bas + (son - bas) * yumusak(o); gokBoya(kis(gokF, 0, 23.99)); if (o < 1) gokKare = requestAnimationFrame(k) })(t0) }
const OIK = { giysi: '<path d="M9 4l-6 4 2 4 2-1v9h10v-9l2 1 2-4-6-4a3 3 0 0 1-6 0z"/>', camasir: '<path d="M3 5c6 3 12 3 18 0M7 7v11h10V7M7 12h10"/>', disari: '<path d="M13 4a1.500 1.500 0 1 0 0 .1M12 8l-3 5 3 2 1 6M9 13l-2 7M12 9l4 3 3-1"/>', araba: '<path d="M4 16v-4l2-5h12l2 5v4zM4 12h16M7 16v2M17 16v2"/>' }
function oneriCiz() {
  $('oneri').innerHTML = oneriler(H, D, b0, g0).map(o => `<li><svg viewBox="0 0 24 24" aria-hidden="true">${OIK[o.k]}</svg><div><small>${o.ad}</small><b>${o.soz}</b></div></li>`).join(''); const gz = saatler().filter(i => { const s = +H.time[i].slice(11, 13); return s >= 8 && s <= 20 }), i = gz.length ? gz : saatler(), hs = i.map(j => H.apparent_temperature[j]), en = Math.max(...hs), yg = i.some(j => H.precipitation[j] >= .2 && H.precipitation_probability[j] >= 50 && kodla(H.weather_code[j])[0] !== 'kar'), rz = Math.max(...i.map(j => H.wind_gusts_10m[j]))
  $('onbas').textContent = yg ? 'Şemsiye günü' : rz >= 55 ? 'Rüzgâr sert esiyor' : en < 6 ? 'Sıkı giyinme havası' : en < 14 ? 'Serin bir gün' : en < 28 ? 'Dışarısı güzel' : 'Gölge arayan bir gün'; const k = yg ? 'yagmur' : rz >= 55 ? 'ruzgar' : en < 6 ? 'soguk' : en >= 28 ? 'sicak' : ''; $('kedi').hidden = !k; if (k) $('kedi').src = `gorsel/kedi-${k}.webp`; $('manzara').src = bolge(yer, undefined, hal.gz)[1]
}
function uyariCiz() { const l = [...uyari(H, b0), ...(bah?.u ?? [])], ym = yamac(H, b0); if (yorede && ym.risk) l.push(['Yamaçlara çok yağış', `3 günde yaklaşık ${nf(ym.top)} mm bekleniyor. Dik yamaçlarda toprak kayabilir.`]); $('uyari').hidden = !l.length; if (!l.length) return; $('uyari').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l9 16H3zM12 10v4M12 17v.1"/></svg><span><b>${l[0][0]}</b>${l.length > 1 ? ` ve ${l.length - 1} uyarı daha` : ''}</span>`; $('uyari').onclick = () => kagitAc(`<h2>Dikkat</h2>${l.map(([a, s]) => `<p class="buyuk">${a}<br><small>${s}</small></p>`).join('')}<p><small>Bu notlar tahminden hesaplanır, resmî uyarı değildir. Resmî uyarılar: <a href="https://www.mgm.gov.tr/meteouyari/turkiye.aspx">MGM MeteoUyarı</a></small></p>`) }
function guvenCiz(m) {
  if (!m) return; S.guv = guven(m.hourly, saatler().map(i => H.time[i])); halkaRenk(); const a = belirsizAralik(S.guv), s = k => sa(H.time[b0 + k]); metin($('guven'), a ? `${a[0] ? s(a[0]) : 'Şimdi'}–${s(Math.min(a[1], 24))} arası belirsiz` : 'Modeller 24 saat için hemfikir'); belir($('guven'), 4)
  $('guven').onclick = () => { const h = m.hourly, i = saatler().map(i => h.time.indexOf(H.time[i])); kagitAc(`<h2>Tahmine ne kadar güvenilir</h2><p class="buyuk">${a ? `${a[0] ? s(a[0]) : 'Şimdi'} ile ${s(Math.min(a[1], 24))} arasında hava modelleri birbirinden ayrılıyor.` : 'Üç hava modeli önümüzdeki 24 saat için birbirine yakın.'}</p><ul class="model">${[['ecmwf_ifs025', 'Avrupa modeli'], ['icon_seamless', 'Almanya modeli'], ['gfs_seamless', 'ABD modeli']].map(([k, ad]) => { const t = i.map(j => h[`temperature_2m_${k}`]?.[j]).filter(v => v != null), y = i.reduce((p, j) => p + (h[`precipitation_${k}`]?.[j] ?? 0), 0); return t.length ? `<li><span>${ad}</span><b>${nf(Math.min(...t))}° / ${nf(Math.max(...t))}°</b><b>${nf(y, 1)} mm</b></li>` : '' }).join('')}</ul><p><small>Halkanın solduğu saatlerde modeller sıcaklıkta ya da yağışta ayrışıyor. O saatlerde tahmin daha kolay değişir.</small></p>`) }
}
const TIK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>', CARPI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>'
async function karneCiz(no) {
  const e = sahneEl('karne'); let k = null, hata = false; for (const i of ['kiyas', 'kgrafik']) $(i).innerHTML = ''; $('kneden').textContent = ''; $('ksoz').hidden = $('knasil').hidden = true; e.dataset.sonuc = ''; $('kgun').textContent = 'Dün ne dedik, ne oldu?'; $('kbas').textContent = 'Ölçümlere bakılıyor…'
  try { k = await karneAl(yer.enlem, yer.boylam) } catch { hata = true } if (no !== istek) return
  if (!k) { $('kbas').textContent = hata ? 'Ölçümler şu an alınamadı' : 'Yakında güncel ölçüm yok'; $('kneden').textContent = hata ? '' : 'Bu sahne havalimanlarında ölçülen havayla çalışır.'; if (hata) hazir.karne = 0; return }
  const dun = new Date(Date.parse(trYaz(Date.now()).slice(0, 10)) - 864e5).toISOString().slice(0, 10), tut = k.l.filter(x => x.tuttu).length
  const sec = i => { const x = k.l[i], g = x.g === dun ? 'Dün' : buyut(new Date(x.g).toLocaleDateString('tr-TR', { weekday: 'long', timeZone: 'UTC' })); e.dataset.sonuc = x.tuttu ? 'tut' : 'tutma'; $('kgun').textContent = `${g} ne dedik, ne oldu?`; $('kbas').innerHTML = `<span class="damga">${x.tuttu ? TIK : CARPI}</span>${x.tuttu ? 'Tuttu' : 'Tutmadı'}`
    $('kiyas').innerHTML = [['Dedik', x.tb, x.ty ? 'Yağışlı' : 'Yağışsız'], ['Oldu', x.ob, x.oy ? 'Yağdı' : 'Yağmadı']].map(([a, t, y]) => `<div><small>${a}</small><strong>${nf(t)}°</strong><span>${y}</span></div>`).join(''); $('kneden').textContent = neden(x); $('kgrafik').innerHTML = grafik(k.l, i) + `<p><span><i></i>Dedik</span><span><i class="dolu"></i>Oldu</span><b>${k.l.length} günde ${tut} kez tuttu</b></p>`; if (sahnede === 'karne') { belir($('kbas'), 8); belir($('kiyas'), 14, 60) } }
  const bas = b => { const g = b.target.closest('[data-i]'); if (g && (b.type === 'click' || b.key === 'Enter' || b.key === ' ')) { b.preventDefault(); sec(+g.dataset.i); if (b.type !== 'click') $('kgrafik').querySelector('.sec').focus() } }; $('kgrafik').onclick = $('kgrafik').onkeydown = bas; sec(k.l.length - 1)
  if (k.soz && k.bugun === trYaz(Date.now()).slice(0, 10)) { $('ksoz').hidden = false; $('ksoz').innerHTML = `<small>Bugünün sözü</small><b>En yüksek ${nf(k.soz.tb)}°, ${k.soz.ty ? 'yağışlı' : 'yağışsız'}</b><span>Gece ölçümle karşılaştırılacak</span>` }
  $('knasil').hidden = false; $('knasil').onclick = $('ksoz').onclick = () => kagitAc(`<h2>Nasıl ölçülüyor?</h2><p class="buyuk">Bir gün önce yapılan tahmin, ${kac(k.ad)} Havalimanı'nda ölçülen havayla karşılaştırılır.</p><p>Sıcaklık en çok 2° şaşarsa ve yağış doğru bilinirse “tuttu” sayılır. İkisinden biri kaçarsa “tutmadı” yazar.</p>${k.yil != null ? `<p>Son bir yılda burada bir gün önceki tahminler günlerin yüzde ${nf(k.yil)}'${ek(k.yil)} tuttu.</p>` : ''}<p><small>Saat 09.00 ile 18.00 arasına bakılır. Ölçüm noktası ${nf(k.km)} km uzakta, oradaki hava ${kac(yer.ad)} havasından farklı olabilir. Tahmin, bu noktada geçen yıl en çok tutan hava modelinindir, bu yüzden ana ekrandaki sayılardan biraz farklı olabilir. Karşılaştırma her gece kendiliğinden yapılır.</small></p>`)
}
const ek = n => { n = Math.round(n); return n === 100 ? 'ünde' : n % 10 ? ['', 'inde', 'sinde', 'ünde', 'ünde', 'inde', 'sında', 'sinde', 'inde', 'unda'][n % 10] : ['', 'unda', 'sinde', 'unda', 'ında', 'sinde', 'ında', 'inde', 'inde', 'ında'][n / 10] ?? 'ında' }
function geceCiz() {
  const gk = S.alt.reduce((e, a, k) => a < S.alt[e] ? k : e, 0), m = ms(H.time[b0 + gk]), a = ay(m, yer.enlem, yer.boylam), db = ayDogusBatis(Date.now(), yer.enlem, yer.boylam), z = t => t ? `${trYaz(t).slice(0, 10) === H.time[b0].slice(0, 10) ? 'bugün' : 'yarın'} ${sa(trYaz(t))}` : '–', p = gecePuani(S.bulut, S.alt, a.yuk > 0 ? a.isik : 0)
  const bg = [g0, g0 + 1].find(g => ms(D.sunset[g]) > Date.now()), j = H.time.indexOf(D.sunset[bg].slice(0, 13) + ':00'), bp = batisPuani(H.cloud_cover_low[j], H.cloud_cover_mid[j], H.cloud_cover_high[j], H.precipitation[j])
  $('aybuyuk').innerHTML = ayCiz(a.evre); $('ayad').textContent = ayAdi(a.evre); $('aysoz').textContent = `Yüzde ${nf(a.isik * 100)} aydınlık. Doğuş ${z(db.dogus)}, batış ${z(db.batis)}.`
  const puan = (n, ad, s) => `<div class="puan"><small>${ad}</small><b>${n}<small>/10</small></b><span class="cubuk"><i style="width:${n * 10}%"></i></span><p>${s}</p></div>`
  $('gecekutu').innerHTML = (p ? puan(p.puan, 'Yıldız izleme', p.puan >= 7 ? `En açık saat ${sa(H.time[b0 + p.en])}` : p.puan >= 4 ? `Bulut arası, en açık saat ${sa(H.time[b0 + p.en])}` : 'Bulutlar yıldızları kapatıyor') : '') + puan(bp, 'Gün batımı rengi', `${bg === g0 ? 'Bugün' : 'Yarın'} ${sa(D.sunset[bg])}, ${bp >= 7 ? 'renkli olabilir' : bp >= 4 ? 'sade geçebilir' : 'sönük görünüyor'}`)
}
async function turkiyeCiz(no) {
  try { const l = (await illerAl()).l; if (no !== istek) return; const en = f => l.reduce((a, b) => f(b.c) > f(a.c) ? b : a), s = en(c => c.temperature_2m), g = en(c => -c.temperature_2m), r = en(c => c.wind_gusts_10m), n = l.filter(x => x.ad !== yer.ad && x.c.temperature_2m > C.temperature_2m).length + 1; $('trbas').textContent = `${yer.ad} sıcaklıkta ${n}. sırada`
    $('uclar').innerHTML = [['En sıcak', s, nf(s.c.temperature_2m) + '°', renk(s.c.temperature_2m)], ['En soğuk', g, nf(g.c.temperature_2m) + '°', renk(g.c.temperature_2m)], ['En rüzgârlı', r, nf(r.c.wind_gusts_10m) + '<small> km/sa</small>', '#ffe6a8']].map(([a, x, v, c]) => `<button type="button" data-y="${kac(JSON.stringify(x.y))}" style="--r:${c}"><span><small>${a}</small><b>${kac(x.ad)}</b></span><strong>${v}</strong></button>`).join('') + `<p class="ince">En sıcak ile en soğuk il arasında ${nf(s.c.temperature_2m - g.c.temperature_2m)}° fark var.</p>` } catch { hazir.turkiye = 0; $('trbas').textContent = 'Sıralama şu an alınamadı' }
}
$('uclar').onclick = e => { const b = e.target.closest('button'); if (b) { const y = JSON.parse(b.dataset.y); ac({ ad: y[0], enlem: y[2], boylam: y[3] }); akis.scrollTo({ top: 0, behavior: yavas ? 'auto' : 'smooth' }) } }
$('tumsira').onclick = () => sekme('kesfet')
$('motorac').onclick = () => { // puan sahnesini açar ve oraya gider
  const l = duzen(), x = l.find(k => k.s === 'motor'), yeni = !x.a; x.a = true; yaz('sahneler', l); duzenUygula(); sekme('bugun'); akis.scrollTo({ top: sahneEl('motor').offsetTop, behavior: 'instant' }); if (yeni) bildir('Bugün akışına eklendi. Sahneleri düzenle bölümünden kapatılabilir.', 5000)
}
$('turac').onclick = $('turac2').onclick = () => { if (H) turAc({ iller: yerler.filter(y => !y[1]), bolge, nf, yavas, ac: y => { kaydi.bugun = 0; if (acikS === 'bugun') akis.scrollTop = 0; else sekme('bugun'); ac(y) } }) }
/* günün planı: sabah bugünü, akşam yarını anlatır */
function planCiz() {
  const st = +H.time[b0].slice(11, 13), yarin = st >= 17, g = yarin ? g0 + 1 : g0, bas = yarin ? 6 : Math.min(st, 18), i = H.time.map((t, j) => j).filter(j => H.time[j].startsWith(D.time[g]) && +H.time[j].slice(11, 13) >= bas), v = i.map(j => H.temperature_2m[j]), ys = i.filter(j => H.precipitation[j] >= .2 && H.precipitation_probability[j] >= 50), kar = ys.length && ys.filter(j => kodla(H.weather_code[j])[0] === 'kar').length > ys.length / 2, z = j => sa(H.time[j])
  $('pgun').textContent = `${yarin ? 'Yarın' : st < 11 ? 'Bugünün planı' : 'Günün kalanı'}, ${new Date(D.time[g]).toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })}`
  $('pbas').textContent = `${nf(Math.min(...v))}° ile ${nf(Math.max(...v))}° arası, ${ys.length ? ys.length > i.length * .7 ? `gün boyu ${kar ? 'kar' : 'yağmur'}` : `${z(ys[0])} civarı ${kar ? 'kar' : 'yağmur'}` : 'yağış yok'}`
  const W = 340, mn = Math.min(...v), mx = Math.max(...v, mn + 4), X = k => 14 + (W - 28) * k / (i.length - 1), Y = t => 30 + 70 * (mx - t) / (mx - mn), en = v.indexOf(Math.max(...v)), alt = v.indexOf(Math.min(...v)), yol = v.map((t, k) => k ? `C${(X(k) + X(k - 1)) / 2} ${Y(v[k - 1])} ${(X(k) + X(k - 1)) / 2} ${Y(t)} ${X(k)} ${Y(t)}` : `M${X(0)} ${Y(t)}`).join('')
  $('pgraf').innerHTML = `<svg viewBox="0 0 ${W} 150" role="img" aria-label="Saatlere göre sıcaklık ve yağış">${i.map((j, k) => { const h = Math.min(34, Math.sqrt(H.precipitation[j]) * 17); return h > 1.5 ? `<rect class="yg" x="${X(k) - 4}" y="${130 - h}" width="8" height="${h}" rx="3"/>` : '' }).join('')}<path class="cizgi" pathLength="1" d="${yol}"/>${[...new Set([en, alt])].map(k => `<circle cx="${X(k)}" cy="${Y(v[k])}" r="5"/><text x="${kis(X(k), 18, W - 18)}" y="${Y(v[k]) - 12}" class="d">${nf(v[k])}°</text>`).join('')}${i.map((j, k) => +H.time[j].slice(11, 13) % 6 === 0 ? `<text x="${kis(X(k), 14, W - 14)}" y="147">${H.time[j].slice(11, 13)}</text>` : '').join('')}</svg>`
  const o = oneriler(H, D, b0, g0), r = i.reduce((a, j) => H.wind_gusts_10m[j] > H.wind_gusts_10m[a] ? j : a, i[0]), S1 = (ik, a, b) => `<li><svg viewBox="0 0 24 24" aria-hidden="true">${ik}</svg><div><small>${a}</small><b>${b}</b></div></li>`
  const yp = yakinPlan(); $('pliste').innerHTML = (yp ? S1('<path d="M5 6h14v14H5zM5 10h14M9 3v4M15 3v4"/>', kac(yp.ad), kac(yp.soz)) : '') + S1(OIK.giysi, o[0].ad, o[0].soz) + S1('<path d="M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h7"/>', 'Rüzgâr', H.wind_gusts_10m[r] < 25 ? 'Sakin geçiyor' : `${z(r)} civarı hamleler ${nf(H.wind_gusts_10m[r])} km/sa`) + S1('<path d="M3 18h18M6 18a6 6 0 0 1 12 0M12 4v4M4.500 9.500L7 12M19.500 9.500L17 12"/>', 'Gün ışığı', `${sa(D.sunrise[g])} ile ${sa(D.sunset[g])} arası`)
}
/* özet: sahneler yaklaşık 30 saniyede kendiliğinden ilerler, dokununca durur */
let izZ = 0, izL = []
function izleDur() { if (!izL.length) return; clearTimeout(izZ); izL = []; $('ilerle').hidden = true; document.body.classList.remove('izle') }
function izle() {
  if (!H) return; izL = [...akis.querySelectorAll('.sahne[data-s]')].filter(e => !e.hidden && e.dataset.s !== 'soru' && !(innerWidth >= 900 && e.dataset.s === 'simdi')); const s = Math.max(2800, 30000 / izL.length); $('ilerle').innerHTML = izL.map(() => '<i></i>').join(''); $('ilerle').style.setProperty('--s', s + 'ms'); $('ilerle').hidden = false; document.body.classList.add('izle'); for (const e of izL) hazirla(e.dataset.s)
  const git = k => { if (!izL.length) return; if (k === izL.length) return izleDur(); akis.scrollTo({ top: izL[k].dataset.s === 'simdi' ? 0 : izL[k].offsetTop, behavior: yavas ? 'auto' : 'smooth' });[...$('ilerle').children].forEach((e, j) => { e.className = j < k ? 'bitti' : j === k ? 'simdi' : '' }); izZ = setTimeout(git, s, k + 1) }; git(0)
}
$('izle').onclick = izle; for (const o of ['pointerdown', 'wheel', 'keydown']) addEventListener(o, e => { if (izL.length && !e.target.closest?.('#izle')) izleDur() }, { capture: true, passive: true }); document.addEventListener('visibilitychange', () => { if (document.hidden) izleDur() })
$('saatcubuk').oninput = e => { cubukta = true; if (H) git(+e.target.value) }; $('saatcubuk').onchange = e => { cubukta = false; git(Math.round(+e.target.value)) }
$('duzenle').onclick = () => {
  let l = duzen(); kagitAc('<h2>Sahneleri düzenle</h2><p><small>İstenmeyen sahne kapatılır, oklarla sırası değişir.</small></p><ul class="duzen" id="duzen"></ul>')
  const ciz = () => { $('duzen').innerHTML = l.map((x, i) => `<li><label><input type="checkbox" data-i="${i}" ${x.a ? 'checked' : ''}><span>${SAHNE[x.s]}</span></label><button type="button" class="yuvar" data-i="${i}" data-d="-1" aria-label="${SAHNE[x.s]} yukarı" ${i ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg></button><button type="button" class="yuvar" data-i="${i}" data-d="1" aria-label="${SAHNE[x.s]} aşağı" ${i < l.length - 1 ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button></li>`).join('') }, kaydet = () => { yaz('sahneler', l); duzenUygula() }
  ciz(); $('duzen').onchange = e => { l[e.target.dataset.i].a = e.target.checked; kaydet() }; $('duzen').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i, n = i + +b.dataset.d;[l[i], l[n]] = [l[n], l[i]]; kaydet(); ciz(); belir($('duzen').children[n], b.dataset.d * -20) }
}
// yana kaydırma
const sehirler = () => { const l = kayitli(); return l.some(k => k.ad === yer.ad) ? l : [{ ...yer }, ...l] }
function sehirNokta() { const l = sehirler(); $('sehirler').innerHTML = l.length > 1 ? l.map(k => `<i class="${k.ad === yer.ad ? 'sec' : ''}"></i>`).join('') : '' }
let sw = null, suruk = false
akis.addEventListener('pointerdown', e => { suruk = false; sw = e.isPrimary && e.pointerType !== 'mouse' && !e.target.closest('.bant,input') ? { x: e.clientX, y: e.clientY, a: false } : null })
akis.addEventListener('pointermove', e => { if (!sw) return; const x = e.clientX - sw.x, y = e.clientY - sw.y; if (!sw.a) { if (Math.abs(x) < 12 || Math.abs(x) < 1.4 * Math.abs(y)) return; sw.a = suruk = true } akis.style.transform = `translateX(${x}px)`; akis.style.opacity = 1 - Math.min(.5, Math.abs(x) / 500) })
const birak = e => { if (!sw?.a) return sw = null; const x = e.type === 'pointercancel' ? 0 : e.clientX - sw.x, l = sehirler(); sw = null; if (Math.abs(x) > 60 && l.length > 1) return sehirGec(x < 0 ? 1 : -1, x); if (Math.abs(x) > 60) bildir('Yıldızla kaydedilen şehirler yana kaydırınca gelir.'); akis.style.transform = akis.style.opacity = ''; if (!yavas) akis.animate([{ transform: `translateX(${x}px)` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.9,.25,1)' }) }
akis.addEventListener('pointerup', birak); akis.addEventListener('pointercancel', birak); akis.addEventListener('click', e => { if (suruk) { e.stopPropagation(); e.preventDefault(); suruk = false } }, true)
async function sehirGec(yn, x = 0) {
  const l = sehirler(), n = l[(l.findIndex(k => k.ad === yer.ad) + yn + l.length) % l.length], w = innerWidth * .6; if (!yavas) await akis.animate([{ transform: `translateX(${x}px)`, opacity: 1 - Math.min(.5, Math.abs(x) / 500) }, { transform: `translateX(${-yn * w}px)`, opacity: 0 }], { duration: 190, easing: 'ease-in', fill: 'forwards' }).finished
  akis.style.transform = ''; akis.style.opacity = 0; akis.getAnimations().forEach(a => a.cancel()); await ac(n); akis.style.opacity = ''; if (!yavas) akis.animate([{ transform: `translateX(${yn * w * .5}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 460, easing: 'cubic-bezier(.2,.9,.25,1)' })
}

/* ---------- sekmeler ve açılış ---------- */
function kayan(kap) { const b = kap.querySelector('[aria-pressed=true],[aria-current=page]'); if (!b) return kap.querySelector('.pil')?.remove(); let p = kap.querySelector('.pil'); const yeni = !p; if (yeni) { p = document.createElement('i'); p.className = 'pil'; kap.prepend(p) } if (yeni) p.style.transition = 'none'; p.style.width = b.offsetWidth + 'px'; p.style.transform = `translateX(${b.offsetLeft}px)`; if (yeni) { p.offsetWidth; p.style.transition = '' } if (kap.scrollWidth > kap.clientWidth) kap.scrollTo({ left: b.offsetLeft - 60, behavior: yavas ? 'auto' : 'smooth' }) }
addEventListener('resize', () => ['alt', 'turler', 'sirala'].forEach(k => kayan($(k)))); let acikS = 'bugun'; const kaydi = {}
function sekme(s) { if (s === acikS) return (s === 'bugun' ? akis : window).scrollTo({ top: 0, behavior: yavas ? 'auto' : 'smooth' }); const sira = ['bugun', 'radar', 'kesfet', 'planla'], yn = sira.indexOf(s) > sira.indexOf(acikS) ? 1 : -1; kaydi[acikS] = acikS === 'bugun' ? akis.scrollTop : scrollY; acikS = s; izleDur(); ustRenk(); $('noktalar').hidden = s !== 'bugun'; for (const k of ['bugun', 'radar', 'kesfet', 'planla']) { $('s-' + k).hidden = k !== s; const b = $('alt').querySelector(`[data-s=${k}]`); k === s ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current') } kayan($('alt')); s === 'bugun' ? akis.scrollTop = kaydi.bugun ?? 0 : scrollTo(0, kaydi[s] ?? 0); if (s === 'bugun' || s === 'radar') { if (s === 'bugun') { dur(); ruzgarYol?.dur() } belir($('s-' + s), 0) } else { dur(); ruzgarYol?.dur(); [...$('s-' + s).children].filter(e => !e.classList.contains('gizli')).forEach((e, i) => belir(e, 0, Math.min(i, 5) * 35, yn * 26)) } if (!H) return; if (s === 'radar') haritaAc().catch(() => { $('zyazi').textContent = 'Harita açılamadı' }); if (s === 'kesfet') kesfetAc(); if (s === 'planla') planlaAc() }
let planla = null
const ilAdi = y => (n => n[1] || n[0])(yakinYer(y.enlem, y.boylam)), planlaAc = () => { planla ??= planKur({ simge, kodla, kagitAc, kagitKapat, belir, bildir, yolSor, sekme, ac, kesif: kesifAl, degisti: () => H && planCiz() }); return planla.ac(yer, ilAdi(yer)) }
$('alt').onclick = e => { const s = e.target.closest('[data-s]')?.dataset.s; if (s) sekme(s) }
const depo = new Map
function veriAl(y) { // aynı şehir 10 dakika yeniden istenmez; komşu şehirler önceden alınır
  const ad = y.enlem.toFixed(3) + y.boylam.toFixed(3), v = depo.get(ad); if (v && Date.now() - v.an < 6e5) return v; const k = { latitude: y.enlem, longitude: y.boylam, timezone: 'Europe/Istanbul' }, F = 'https://api.open-meteo.com/v1/forecast?'
  const n = { an: Date.now(), h: getirSakla(ad, F + new URLSearchParams({ ...k, past_days: 1, forecast_days: 14, current: 'temperature_2m,apparent_temperature,weather_code,is_day,relative_humidity_2m,wind_gusts_10m,snow_depth', hourly: 'temperature_2m,apparent_temperature,precipitation,precipitation_probability,weather_code,is_day,relative_humidity_2m,wind_gusts_10m,wind_direction_10m,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high', daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_gusts_10m_max,sunrise,sunset' })).then(x => { n.eski = x.eski; if (x.eski) depo.delete(ad); return x.h }),
    q: getir('https://air-quality-api.open-meteo.com/v1/air-quality?' + new URLSearchParams({ ...k, hourly: 'european_aqi', forecast_days: 3 })).catch(() => null), m: getir(F + new URLSearchParams({ ...k, past_days: 1, forecast_days: 3, hourly: 'temperature_2m,precipitation', models: 'ecmwf_ifs025,icon_seamless,gfs_seamless' })).catch(() => null) }; n.h.catch(() => depo.delete(ad)); depo.set(ad, n); return n
}
async function ac(y) {
  const no = ++istek; yer = y; yaz('yer', y); $('yerad').textContent = y.ad; $('yeralt').textContent = ''; yildizCiz(); sehirNokta(); document.body.classList.add(H ? 'bekle' : 'ilk'); $('durum').textContent = ''; history.replaceState(null, '', '?' + new URLSearchParams({ sehir: y.ad, enlem: y.enlem.toFixed(3), boylam: y.boylam.toFixed(3) }))
  try {
    const v = veriAl(y), h = await v.h; if (no !== istek) return
    H = h.hourly; D = h.daily; C = h.current; aq = null; b0 = H.time.indexOf(trYaz(Math.max(ms(C.time), Date.now())).slice(0, 13) + ':00'); g0 = D.time.indexOf(H.time[b0].slice(0, 10)); $('yeralt').textContent = `${nf(D.temperature_2m_max[g0])}° / ${nf(D.temperature_2m_min[g0])}°`
    const il = ilAdi(y), yr = yoreMi(y, il); yuk = h.elevation ?? 0; bah = bahce(D, g0, yuk, il); if (yr !== yorede) { yorede = yr; duzenUygula() } motorCiz(H, b0); $('mson').textContent = sa(H.time[b0 + 23]); $('motoralt').textContent = `Şu an ${motorPuan(H, b0).p}/10. Saat saat sürüş havası`
    halkaCiz(); dilimCiz(); haberCiz(); gunCiz(); kutuCiz(); uyariCiz(); oneriCiz(); planCiz(); soruCiz(trYaz(Date.now()).slice(0, 10), belir); geceCiz(); $('olson').textContent = sa(H.time[b0 + 23]); metin($('guven'), 'Saatler için halka çevrilir'); $('guven').onclick = null; $('osimge').dataset.s = ''; yazili = -1; kon %= 24; hed = kon; anCiz(); if (sahnede === 'gece') gokAkit(); saatSec(0); document.body.classList.remove('ilk', 'bekle'); sahneGec(sahnede); if (M) { isn.setLngLat([y.boylam, y.enlem]); M[$('s-radar').hidden || yavas ? 'jumpTo' : 'flyTo']({ center: [y.boylam, y.enlem] }) } if (!$('s-kesfet').hidden) kesfetAc(); if (!$('s-planla').hidden) planlaAc(); if (v.eski) bildir(`Hava servisine ulaşılamadı. ${yasSoz(v.eski)} önceki tahmin gösteriliyor.`, 9000)
    v.q.then(q => { if (no === istek && q) { aq = q.hourly; kutuCiz() } }); v.m.then(m => { if (no === istek) guvenCiz(m) }); const l = sehirler(), n = l.findIndex(k => k.ad === y.ad); if (l.length > 1) setTimeout(() => { if (no === istek) for (const d of [1, l.length - 1]) veriAl(l[(n + d) % l.length]) }, 1500)
  } catch (e) { console.error(e); if (no === istek) { document.body.classList.remove('bekle'); bildir('Hava durumu şu an alınamadı. Biraz sonra yeniden denenebilir.', 0) } }
}
duzenUygula()
const kapi = location.hash, p = new URLSearchParams(location.search), e = +p.get('enlem'), b = +p.get('boylam'); yerler = await getir('data/yerler.json'); const kay = oku('yer', null)
if (p.get('sehir') && e > 35 && e < 43 && b > 25 && b < 46) ac({ ad: p.get('sehir').slice(0, 40), enlem: e, boylam: b }); else if (kay?.enlem) ac(kay); else { ac({ ad: 'İstanbul', enlem: 41.01, boylam: 28.98 }); aramaAc() }
if (kapi === '#planla') sekme('planla')
kayan($('alt')); document.fonts?.ready.then(() => kayan($('alt')))
{ const g = new ResizeObserver(() => kayan($('alt'))); for (const b of $('alt').querySelectorAll('button')) g.observe(b) }
