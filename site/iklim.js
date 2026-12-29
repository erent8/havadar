// Hareketli yağış haritası ve şehrin uzun yıllar sıcaklık değişimi
import { $, kac, getir } from './ortak.js'
import { nf, gunAdi } from './hava.js'

/* ---------- hareketli yağış haritası ----------
   Tahmin, seyrek bir nokta ağından alınır ve aradaki yerler komşu noktalardan hesaplanır. Radar değildir. */
const C39 = Math.cos(39 * Math.PI / 180) * 50, X = b => (b - 25.6) * C39, Y = e => (42.3 - e) * 50
const E0 = 35.8, DE = .65, NE = 11, B0 = 25.7, DB = .8, NB = 25, GEN = 760, YUK = 330
const SEHIR = [['İstanbul', 41.01, 28.95], ['Ankara', 39.93, 32.86], ['İzmir', 38.42, 27.14], ['Antalya', 36.9, 30.7], ['Trabzon', 41, 39.72], ['Erzurum', 39.9, 41.27], ['Diyarbakır', 37.91, 40.23], ['Van', 38.49, 43.38], ['Adana', 37, 35.32]]
let ag = null, sekme = null, kare = 0, sure = null
async function agAl(yol) {
  const c = document.createElement('canvas').getContext('2d'); c.lineWidth = 75
  // Yalnız Türkiye'nin içindeki ve sınıra yakın noktaları iste
  const n = []; for (let i = 0; i < NE; i++) for (let j = 0; j < NB; j++) { const e = E0 + i * DE, b = B0 + j * DB; if (c.isPointInPath(yol, X(b), Y(e)) || c.isPointInStroke(yol, X(b), Y(e))) n.push([i, j, e, b]) }
  const sakli = JSON.parse(sessionStorage.getItem('yagis2') ?? 'null'); if (sakli && Date.now() - sakli.an < 18e5) return sakli
  const l = await getir('https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({ latitude: n.map(x => x[2].toFixed(2)).join(), longitude: n.map(x => x[3].toFixed(2)).join(), hourly: 'precipitation', forecast_hours: 48, timezone: 'Europe/Istanbul' }), 30000)
  const v = { an: Date.now(), saat: l[0].hourly.time, deger: l[0].hourly.time.map((_, s) => { const d = Array(NE * NB).fill(null); n.forEach(([i, j], k) => d[i * NB + j] = l[k].hourly.precipitation[s])
    // Sınır dışındaki boş noktaları komşularının ortalamasıyla doldur; harita kenarında keskin basamak kalmasın
    for (let tur = 0; tur < 2; tur++) { const e = [...d]; for (let i = 0; i < NE; i++) for (let j = 0; j < NB; j++) if (e[i * NB + j] == null) { const v = [-1, 0, 1].flatMap(a => [-1, 0, 1].map(c => i + a < 0 || i + a >= NE || j + c < 0 || j + c >= NB ? null : e[(i + a) * NB + j + c])).filter(v => v != null); if (v.length) d[i * NB + j] = v.reduce((a, b) => a + b) / v.length } }
    return d.map(v => v == null ? null : +v.toFixed(2)) }) }
  try { sessionStorage.setItem('yagis2', JSON.stringify(v)) } catch { }
  return v
}
export async function yagisAc() {
  if (ag) return yagisCiz()
  if (sekme) return; sekme = true
  try {
    const { yol } = await getir('data/harita.json'), p = new Path2D(yol); ag = { ...await agAl(p), p, yol }
    $('yagiskat').innerHTML = `<canvas id="yagistuval" aria-hidden="true"></canvas><svg viewBox="-4 0 ${GEN + 8} ${YUK}" aria-hidden="true"><path d="${yol}" fill="none" stroke="var(--eksen)"/>${SEHIR.map(([ad, e, b]) => `<circle cx="${X(b)}" cy="${Y(e)}" r="2.5" fill="var(--yazi)"/><text x="${X(b)}" y="${Y(e) - 7}" text-anchor="middle">${ad}</text>`).join('')}</svg>`
    $('yagisalet').hidden = false; $('yagiskay').max = ag.saat.length - 1
    $('yagiskay').oninput = e => { dur(); kare = +e.target.value; yagisCiz() }
    $('yagisoynat').onclick = () => { if (sure) return dur(); $('yagisoynat').textContent = 'Durdur'; sure = setInterval(() => { kare = (kare + 1) % ag.saat.length; yagisCiz() }, 350) }
    yagisCiz()
  } catch (e) { console.error(e); sekme = null; $('yagiskat').innerHTML = '<p class="soluk">Yağış haritası şu an yüklenemedi. Biraz sonra yeniden denenebilir.</p>' }
}
export const dur = () => { clearInterval(sure); sure = null; $('yagisoynat').textContent = 'Oynat' }
export function yagisCiz() {
  const t = $('yagistuval'); if (!ag || !t) return
  const css = getComputedStyle(document.documentElement), renk = ['--s3', '--s2', '--s1'].map(k => { const h = css.getPropertyValue(k).trim(); return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) }), d = ag.deger[kare]
  // Önce küçük bir resim boya, sonra Türkiye biçiminde kesip büyüt
  const w = 380, y = 165, k = document.createElement('canvas'); k.width = w; k.height = y
  const kc = k.getContext('2d'), im = kc.createImageData(w, y); let islak = 0, kara = 0
  for (let r = 0; r < y; r++) for (let s = 0; s < w; s++) {
    const e = 42.3 - (r + .5) * 2 / 50, b = 25.6 + (s + .5) * 2 / C39, fi = (e - E0) / DE, fj = (b - B0) / DB, i = Math.floor(fi), j = Math.floor(fj); let a = 0, g = 0
    for (const [di, dj] of [[0, 0], [0, 1], [1, 0], [1, 1]]) { const v = i + di < 0 || j + dj < 0 || i + di >= NE || j + dj >= NB ? null : d[(i + di) * NB + j + dj]; if (v == null) continue; const q = Math.abs(1 - di - (fi - i)) * Math.abs(1 - dj - (fj - j)); a += v * q; g += q }
    const v = g ? a / g : 0, n = v >= 3 ? 2 : v >= 1 ? 1 : v >= .2 ? 0 : -1
    if (n >= 0) { const q = 4 * (r * w + s); im.data.set([...renk[n], 255], q) }
  }
  kc.putImageData(im, 0, 0)
  const o = Math.min(2, devicePixelRatio || 1) * t.clientWidth / (GEN + 8); t.width = (GEN + 8) * o; t.height = YUK * o
  const c = t.getContext('2d'); c.scale(o, o); c.translate(4, 0); c.fillStyle = css.getPropertyValue('--kara'); c.fill(ag.p); c.save(); c.clip(ag.p); c.imageSmoothingEnabled = true; c.drawImage(k, 0, 0, GEN, YUK); c.restore()
  const z = ag.saat[kare], bugun = ag.saat[0].slice(0, 10), soz = `${z.slice(0, 10) === bugun ? 'Bugün' : Date.parse(z.slice(0, 10)) - Date.parse(bugun) === 864e5 ? 'Yarın' : gunAdi(z.slice(0, 10))} ${z.slice(11, 13)}.00`
  const yakin = SEHIR.filter(([, e, b]) => { const v = d[Math.round((e - E0) / DE) * NB + Math.round((b - B0) / DB)]; return v >= .2 }).map(s => s[0])
  $('yagissaat').textContent = soz; $('yagiskay').value = kare; $('yagiskay').setAttribute('aria-valuetext', `${soz}. ${yakin.length ? 'Yağış görünen büyük şehirler: ' + yakin.join(', ') : 'Büyük şehirlerde yağış görünmüyor'}`)
}

/* ---------- şehrin ısınıyor mu? ---------- */
let iNo = 0
export async function isinmaAc(yer) {
  const no = ++iNo, K = $('isinma'); $('isbaslik').textContent = `${yer.ad} ısınıyor mu?`; $('isozet').textContent = 'Uzun yılların sıcaklıkları yükleniyor…'; K.innerHTML = ''; $('istablo').hidden = true
  const al = son => getir('https://power.larc.nasa.gov/api/temporal/monthly/point?' + new URLSearchParams({ parameters: 'T2M', community: 'RE', latitude: yer.enlem.toFixed(2), longitude: yer.boylam.toFixed(2), start: 1981, end: son, format: 'JSON' }), 30000)
  const yil = new Date().getFullYear()
  try {
    const j = await al(yil - 1).catch(() => al(yil - 2)); if (no !== iNo) return
    const l = Object.entries(j.properties.parameter.T2M).filter(([k, v]) => k.endsWith('13') && v > -90).map(([k, v]) => ({ y: +k.slice(0, 4), v })); if (l.length < 30) throw Error('eksik')
    const ort = a => a.reduce((s, x) => s + x.v, 0) / a.length, ilk = l.slice(0, 10), son = l.slice(-10), f = ort(son) - ort(ilk), genel = ort(l), en = l.reduce((a, x) => x.v > a.v ? x : a)
    $('isbaslik').textContent = Math.abs(f) < .3 ? `${yer.ad} çevresinde belirgin bir ısınma görünmüyor` : `${yer.ad} çevresi ${nf(Math.abs(f), 1)}° ${f > 0 ? 'ısındı' : 'soğudu'}`
    $('isozet').textContent = `${son[0].y}–${son[9].y} ortalaması, ${ilk[0].y}–${ilk[9].y} ortalamasından ${nf(Math.abs(f), 1)}° ${f > 0 ? 'yüksek' : 'düşük'}. En sıcak yıl ${en.y}.`
    const ciz = () => {
      const W = K.clientWidth; if (!W) return; const H = 230, mx = Math.max(...l.map(x => Math.abs(x.v - genel))) * 1.08, g = W / l.length, o = 104, y = v => o - v / mx * 96
      K.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="Yıllık ortalama sıcaklığın uzun yıllar ortalamasından farkı. Değerler aşağıdaki tabloda.">${l.map((x, i) => { const s = x.v - genel, a = y(Math.max(s, 0)), b = Math.max(2, Math.abs(y(s) - o)); return `<g data-i="${i}"><rect x="${i * g}" y="0" width="${g}" height="208" fill="transparent"/><rect x="${i * g + 1}" y="${a}" width="${Math.max(2, g - 2)}" height="${b}" rx="${Math.min(3, g / 4)}" fill="var(--${s > 0 ? 'sicak' : 'soguk'})"/></g>${x.y % 10 === 0 ? `<text x="${i * g + g / 2}" y="${H - 4}" text-anchor="middle">${x.y}</text>` : ''}` }).join('')}<line x1="0" x2="${W}" y1="${o}" y2="${o}" stroke="var(--eksen)"/></svg>`
    }
    ciz(); K.yeniden = ciz
    const ip = $('ipucu')
    K.onpointermove = K.onclick = e => { const x = l[e.target.closest('g')?.dataset.i]; if (!x) return void (ip.hidden = true); const s = x.v - genel; ip.innerHTML = `<b>${x.y}</b>Ortalamadan ${nf(Math.abs(s), 1)}° ${s > 0 ? 'sıcak' : 'soğuk'}`; ip.hidden = false; ip.style.left = Math.max(8, Math.min(innerWidth - ip.offsetWidth - 8, e.clientX + 14)) + 'px'; ip.style.top = Math.max(8, e.clientY - 60) + 'px' }
    K.onpointerleave = () => { ip.hidden = true }
    $('istablo').hidden = false; $('isveri').innerHTML = `<table><thead><tr><th scope="col">Yıl</th><th scope="col">Ortalamadan fark</th></tr></thead><tbody>${l.map(x => `<tr><td>${x.y}</td><td>${x.v > genel ? '+' : ''}${nf(x.v - genel, 1)}°</td></tr>`).join('')}</tbody></table>`
  } catch (e) { if (no === iNo) { console.error(e); $('isozet').textContent = 'Uzun yılların verisi şu an alınamadı. Biraz sonra yeniden denenebilir.' } }
}
