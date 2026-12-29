import { $, kac, getir, uzaklik, oku, yaz } from './ortak.js'
import { havaAc, havaVer, karneGeldi, sahneKur, nf as tam } from './hava.js'
import { haftaOzeti, haftaKapat, siralamaCiz } from './karne.js'
import { karsiHazirla, kayakCiz } from './planla.js'
import { yagisAc, yagisCiz, dur, isinmaAc } from './iklim.js'
import { haritaAc, haritaCiz } from './yasam.js'
import { menuKur, bolumSec, acikBolum, planCiz, planKur, planKucuk, tatilCiz, cayCiz, yaylaCiz, fotoCiz, gunesCiz } from './plan.js'
import { yolHazirla, gecmisAc, paylasAc, sesOku } from './ekstra.js'
const MODEL = { ecmwf: 'Avrupa', gfs: 'ABD', icon: 'Almanya' }
const MEVSIM = { tum: 'Tüm yıl', kis: 'Kış', ilkbahar: 'İlkbahar', yaz: 'Yaz', sonbahar: 'Sonbahar' }
const nf = (x, n = 1) => x == null ? '–' : x.toLocaleString('tr-TR', { minimumFractionDigits: n, maximumFractionDigits: n })
const tarih = d => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
let dizin, veri, yer
const sec = { mevsim: 'tum', model: null, gun: 1 }

/* ---------- veri ---------- */
const enYakin = y => dizin.istasyonlar.map(s => ({ s, km: uzaklik(y.enlem, y.boylam, s.enlem, s.boylam) })).sort((a, b) => a.km - b.km)[0]
// En düşük hatalı model; eşitlikte sıradaki ilk model
const enIyi = (o, i) => Object.keys(MODEL).filter(m => o.model[m].hata[i] != null).sort((a, b) => o.model[a].hata[i] - o.model[b].hata[i])[0]

let istek = 0, simdiki = null
/* ---------- kayıtlı şehirler ---------- */
let isilar = {}
const ayniYer = (a, b) => uzaklik(a.enlem, a.boylam, b.enlem, b.boylam) < 2
function kayitCiz() {
  const l = oku('kayitli', []), kayitliMi = !!simdiki && l.some(k => ayniYer(k, simdiki))
  $('kaydet').setAttribute('aria-pressed', kayitliMi); $('kaydet').textContent = kayitliMi ? 'Kayıtlı' : 'Şehri kaydet'
  $('kayitlilar').hidden = !l.length
  $('kayitlilar').innerHTML = l.map((k, i) => `<button type="button" data-i="${i}" ${simdiki && ayniYer(k, simdiki) ? 'aria-current="true"' : ''}>${kac(k.ad)}${isilar[k.ad] != null ? ` <b>${tam(isilar[k.ad])}°</b>` : ''}</button>`).join('')
}
async function kayitIsi() {
  const l = oku('kayitli', []); if (!l.length) return
  try { const r = [].concat(await getir('https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({ latitude: l.map(k => k.enlem).join(), longitude: l.map(k => k.boylam).join(), current: 'temperature_2m' }))); isilar = Object.fromEntries(l.map((k, i) => [k.ad, r[i].current.temperature_2m])); kayitCiz() } catch { }
}
$('kaydet').onclick = () => { const l = oku('kayitli', []), i = l.findIndex(k => ayniYer(k, simdiki)); i >= 0 ? l.splice(i, 1) : l.unshift(simdiki); yaz('kayitli', l.slice(0, 8)); kayitCiz(); kayitIsi() }
$('kayitlilar').onclick = e => { const k = oku('kayitli', [])[e.target.closest('button')?.dataset.i]; if (k) ac(k) }
$('konum').onclick = () => {
  $('konum').disabled = true; $('konumnot').textContent = 'Konum alınıyor…'
  const bitti = m => { $('konum').disabled = false; $('konumnot').textContent = m }
  if (!navigator.geolocation) return bitti('Bu tarayıcı konum özelliğini desteklemiyor. Şehir adı yazılabilir.')
  navigator.geolocation.getCurrentPosition(p => {
    const e = +p.coords.latitude.toFixed(2), b = +p.coords.longitude.toFixed(2), y = yerler.map(y => ({ y, km: uzaklik(e, b, y[2], y[3]) })).sort((a, b) => a.km - b.km)[0]
    bitti(''); ac({ ad: y.km < 12 ? y.y[0] : `Konum (${y.y[0]} yakını)`, enlem: e, boylam: b }, false)
  }, () => bitti('Konum alınamadı. Konum izni verilebilir ya da şehir adı yazılabilir.'), { timeout: 10000, maximumAge: 6e5 })
}
const BOLGELER = {
  karadeniz: 'Artvin,Rize,Trabzon,Giresun,Ordu,Samsun,Sinop,Kastamonu,Bartın,Zonguldak,Karabük,Bolu,Düzce,Çorum,Amasya,Tokat,Gümüşhane,Bayburt', marmara: 'İstanbul,Kocaeli,Sakarya,Yalova,Bursa,Balıkesir,Çanakkale,Tekirdağ,Edirne,Kırklareli,Bilecik',
  ege: 'İzmir,Manisa,Aydın,Muğla,Denizli,Uşak,Kütahya,Afyonkarahisar', akdeniz: 'Antalya,Isparta,Burdur,Mersin,Adana,Osmaniye,Hatay,Kahramanmaraş',
  ic: 'Ankara,Konya,Eskişehir,Kayseri,Sivas,Yozgat,Kırşehir,Kırıkkale,Nevşehir,Niğde,Aksaray,Karaman,Çankırı', dogu: 'Erzurum,Erzincan,Kars,Ardahan,Iğdır,Ağrı,Van,Hakkâri,Bitlis,Muş,Bingöl,Tunceli,Elazığ,Malatya', guneydogu: 'Gaziantep,Şanlıurfa,Diyarbakır,Mardin,Batman,Siirt,Şırnak,Adıyaman,Kilis'
}
const ilBolge = Object.fromEntries(Object.entries(BOLGELER).flatMap(([b, l]) => l.split(',').map(i => [i, b])))
// Yerin bölgesi, en yakın il ya da ilçe kaydının ilinden bulunur
const bolgeBul = y => { const k = yerler.map(p => [p, uzaklik(y.enlem, y.boylam, p[2], p[3])]).sort((a, b) => a[1] - b[1])[0][0]; return ilBolge[k[1] || k[0]] }
async function ac(y, adres = true) {
  y = { ...y, bolge: bolgeBul(y) }
  const no = ++istek, { s, km } = enYakin(y)
  if (adres) history.replaceState(null, '', '?' + new URLSearchParams({ sehir: y.ad, enlem: y.enlem.toFixed(3), boylam: y.boylam.toFixed(3) }))
  document.querySelector('main').classList.remove('ilk'); $('karsilama').hidden = true; haftaKapat()
  yaz('yer', y); simdiki = y; kayitCiz()
  havaAc(y); $('karne').hidden = true; $('durum').textContent = 'Karne yükleniyor…'
  try {
    const v = await getir(`data/${s.kod}.json`)
    if (no !== istek) return
    veri = v; yer = { ...y, km }; sec.model = enIyi(v.ozet.tum, 0)
    $('durum').textContent = ''; $('karne').hidden = false; if ($('meraklisi').open) ciz()
    if (km <= 150) { karneGeldi(v); haftaOzeti(v) }
  } catch { if (no === istek) $('durum').textContent = 'Karne açılamadı. Bağlantı gelince şehir yeniden seçilebilir.' }
}

/* ---------- çizim yardımcıları ---------- */
function secenek(id, ogeler, secili, sonra) {
  const kutu = $(id); kutu.innerHTML = ''
  for (const [k, ad] of ogeler) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = ad; b.dataset.k = k
    b.setAttribute('aria-pressed', String(k) === String(secili))
    b.onclick = () => { sonra(k); $(id).querySelector(`[data-k="${k}"]`)?.focus() }; kutu.append(b)
  }
}
function ipucu(html, x, y) {
  const t = $('ipucu'); if (!html) return void (t.hidden = true)
  t.innerHTML = html; t.hidden = false
  const g = t.offsetWidth, h = t.offsetHeight
  t.style.left = Math.max(8, x + 16 + g > innerWidth ? x - g - 16 : x + 16) + 'px'
  t.style.top = Math.max(8, Math.min(innerHeight - h - 8, y - h / 2)) + 'px'
}
addEventListener('scroll', () => ipucu(), { passive: true })

/* ---------- bölümler ---------- */
function ciz() { ozet(); ufuk(); takvim(); yagmur(); sira() }

function ozet() {
  const o = veri.ozet[sec.mevsim], a = enIyi(o, 0), b = enIyi(o, 4)
  $('yer').textContent = `${yer.ad} karnesi`
  $('kaynak').textContent = `${veri.ad} Havalimanı ölçümleri, ${yer.km < 1 ? '1 km’den yakın' : Math.round(yer.km) + ' km uzakta'}`
  const fark = yer.yukseklik == null ? 0 : Math.abs(yer.yukseklik - veri.yukseklik), u = []
  if (yer.km > 60) u.push('en yakın istasyon uzakta')
  if (fark > 300) u.push(`istasyonla arasında yaklaşık ${Math.round(fark / 50) * 50} m yükseklik farkı var`)
  $('uyari').hidden = !u.length; $('uyari').textContent = u.length ? `Dikkat: ${u.join(' ve ')}. Bu karne şehrin havasını tam yansıtmayabilir.` : ''
  secenek('mevsim', Object.entries(MEVSIM), sec.mevsim, k => { sec.mevsim = k; ozet(); ufuk() })
  if (!a) { $('rakam').textContent = '–'; $('cumle').textContent = 'Bu dönemde yeterli ölçüm yok.'; $('kutular').innerHTML = ''; return }
  $('rakam').textContent = '±' + nf(o.model[a].hata[0]) + '°'
  $('cumle').textContent = `Yarının en yüksek sıcaklığını en iyi bilen model (${MODEL[a]}) ortalama bu kadar yanılıyor.` + (b ? ` 5 gün sonrası için en iyi modelin hatası ${nf(o.model[b].hata[4])}°.` : '')
  $('kutular').innerHTML = [[0, 'Yarın'], [2, '3 gün sonrası'], [4, '5 gün sonrası']].map(([i, ad]) => {
    const m = enIyi(o, i); return `<div><dt>${ad}</dt><dd>${m ? '%' + o.model[m].isabet[i] : '–'}<small>${m ? `${MODEL[m]} modelinde en fazla 2 derece yanılan tahminler` : 'Yeterli ölçüm yok'}</small></dd></div>`
  }).join('')
}

function ufuk() {
  const o = veri.ozet[sec.mevsim], G = $('g1'), W = G.clientWidth, H = 300, sol = 34, sag = W < 560 ? 14 : 130, ust = 14, alt = 44
  const cizgiler = [...Object.keys(MODEL).map(m => ({ ad: MODEL[m], renk: `var(--${m})`, d: o.model[m].hata })), { ad: 'Hava aynı kalır', kesik: 1, renk: 'var(--soluk)', d: o.aynikalir }]
  // Tahminin "hava aynı kalır" varsayımını kesintisiz geçtiği son gün
  let son = 0; for (let i = 0; i < 7; i++) { const m = enIyi(o, i); if (m && o.model[m].hata[i] < o.aynikalir[i]) son = i + 1; else break }
  $('b1').textContent = son === 7 ? 'Bir hafta önceden yapılan tahmin bile işe yarıyor' : son ? `Tahmin ilk ${son} gün işe yarıyor, sonra avantajı kayboluyor` : 'Burada tahmin, havanın aynı kalacağını söylemekten iyi değil'
  const mx = Math.ceil(Math.max(1, ...cizgiler.flatMap(c => c.d.filter(v => v != null))) + .2)
  const x = i => sol + 10 + i * (W - sol - sag - 10) / 6, y = v => H - alt - v / mx * (H - ust - alt), adim = mx > 6 ? 2 : 1
  let s = ''
  for (let v = 0; v <= mx; v += adim) s += `<line x1="${sol}" x2="${W - sag}" y1="${y(v)}" y2="${y(v)}" stroke="var(--${v ? 'izgara' : 'eksen'})"/><text x="${sol - 10}" y="${y(v) + 4}" text-anchor="end">${v}°</text>`
  for (let i = 0; i < 7; i++) s += `<text x="${x(i)}" y="${H - alt + 21}" text-anchor="middle">${i + 1}</text>`
  s += `<text x="${(sol + W - sag) / 2}" y="${H - 3}" text-anchor="middle">Kaç gün önceden tahmin edildi</text><line id="imlec" y1="${ust}" y2="${H - alt}" stroke="var(--eksen)" visibility="hidden"/>`
  const uclar = []
  for (const c of cizgiler) {
    const n = c.d.map((v, i) => v == null ? null : [x(i), y(v)]).filter(Boolean); if (!n.length) continue
    s += `<polyline points="${n.map(p => p.join()).join(' ')}" fill="none" stroke="${c.renk}" stroke-width="${c.kesik ? 1.5 : 2}" ${c.kesik ? 'stroke-dasharray="6 4"' : ''} stroke-linejoin="round" stroke-linecap="round"/>`
    const [ux, uy] = n.at(-1); if (!c.kesik) s += `<circle cx="${ux}" cy="${uy}" r="4.5" fill="${c.renk}" stroke="var(--kart)" stroke-width="2"/>`
    uclar.push({ ad: c.ad, ux, uy })
  }
  // Uç etiketleri yalnız geniş ekranda ve birbirine değmiyorsa; aksi halde lejant yeter
  if (sag > 100) for (const u of uclar) if (u.ux > W - sag - 2 && uclar.every(k => k === u || k.ux !== u.ux || Math.abs(k.uy - u.uy) > 16)) s += `<text x="${u.ux + 12}" y="${u.uy + 4}">${u.ad}</text>`
  G.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="Tahmin gününe göre ortalama sıcaklık hatası. Değerler aşağıdaki tabloda.">${s}</svg>`
  $('l1').innerHTML = cizgiler.map(c => `<span><i class="${c.kesik ? 'kesik' : ''}" style="${c.kesik ? '' : 'background:' + c.renk}"></i>${c.ad}</span>`).join('')
  G.onpointermove = e => {
    const i = Math.max(0, Math.min(6, Math.round((e.clientX - G.getBoundingClientRect().left - x(0)) / (x(1) - x(0))))), im = G.querySelector('#imlec')
    im.setAttribute('x1', x(i)); im.setAttribute('x2', x(i)); im.setAttribute('visibility', 'visible')
    ipucu(`<b>${i + 1} gün önceden</b>` + [...cizgiler].filter(c => c.d[i] != null).sort((a, b) => a.d[i] - b.d[i]).map(c => `<div><span><i style="background:${c.renk}"></i>${c.ad}</span><span>${nf(c.d[i])}°</span></div>`).join(''), e.clientX, e.clientY)
  }
  G.onpointerleave = () => { ipucu(); G.querySelector('#imlec').setAttribute('visibility', 'hidden') }
  $('t1').innerHTML = `<table><thead><tr><th scope="col">Gün</th>${cizgiler.map(c => `<th scope="col">${c.ad}</th>`).join('')}<th scope="col">Gün sayısı</th></tr></thead><tbody>${o.n.map((n, i) => `<tr><td>${i + 1}</td>${cizgiler.map(c => `<td>${nf(c.d[i], 2)}</td>`).join('')}<td>${n}</td></tr>`).join('')}</tbody></table>`
}

const SINIF = [['--s1', '4° ve üstü'], ['--s2', '2–4°'], ['--s3', '1–2°'], ['--orta', '1°’den az'], ['--k3', '1–2°'], ['--k2', '2–4°'], ['--k1', '4° ve üstü']]
const renk = f => { const a = Math.abs(f), k = a < 1 ? 0 : a < 2 ? 1 : a < 4 ? 2 : 3; return `var(${SINIF[3 + Math.sign(f) * k][0]})` }
function takvim() {
  secenek('tmodel', Object.entries(MODEL), sec.model, k => { sec.model = k; takvim() })
  secenek('tgun', [[1, '1 gün önce'], [3, '3 gün önce'], [5, '5 gün önce']], sec.gun, k => { sec.gun = +k; takvim() })
  const bas = new Date(veri.gun.bas + 'T00:00Z'), olc = veri.gun.olcum, th = veri.gun.tahmin[sec.model][sec.gun], kay = (bas.getUTCDay() + 6) % 7
  const G = $('g2'), hafta = Math.ceil((olc.length + kay) / 7), b = Math.max(14, Math.floor((G.clientWidth - 34) / hafta)), W = 34 + hafta * b
  let s = '', sicak = 0, soguk = 0, buyuk = [0, null], ay = -1
  ;['Pzt', '', 'Çar', '', 'Cum', '', 'Paz'].forEach((g, i) => { if (g) s += `<text x="0" y="${22 + i * b + b * .72}">${g}</text>` })
  olc.forEach((o, i) => {
    const d = new Date(+bas + i * 864e5), k = Math.floor((i + kay) / 7), g = (i + kay) % 7, X = 34 + k * b, Y = 22 + g * b
    if (d.getUTCDate() === 1 && d.getUTCMonth() !== ay && k < hafta - 1) { ay = d.getUTCMonth(); s += `<text x="${X}" y="12">${d.toLocaleDateString('tr-TR', { month: 'short', timeZone: 'UTC' })}</text>` }
    const f = o == null || th[i] == null ? null : +(o - th[i]).toFixed(1)
    if (f >= 1) sicak++; if (f != null && f <= -1) soguk++; if (f != null && Math.abs(f) > Math.abs(buyuk[0])) buyuk = [f, d]
    s += `<rect data-i="${i}" x="${X}" y="${Y}" width="${b - 2}" height="${b - 2}" rx="3" ${f == null ? 'fill="none" stroke="var(--izgara)"' : `fill="${renk(f)}"`}/>`
  })
  G.innerHTML = `<svg width="${W}" height="${22 + 7 * b}" role="img" aria-label="Bir yıllık günlük tahmin hatası takvimi">${s}</svg>`
  G.scrollLeft = G.scrollWidth // dar ekranda en yeni günler görünsün
  $('takvimozet').textContent = `Hava ${sicak} gün tahminden en az 1° sıcak, ${soguk} gün en az 1° soğuk çıktı.` + (buyuk[1] ? ` En büyük sürpriz: ${tarih(buyuk[1])}, tahminden ${nf(Math.abs(buyuk[0]))}° ${buyuk[0] > 0 ? 'sıcak' : 'soğuk'}.` : '')
  $('l2').innerHTML = `<span>Tahminden soğuk</span><span>${SINIF.map(([v, ad]) => `<i style="background:var(${v})" title="${ad}"></i>`).join('')}</span><span>Tahminden sıcak</span><span>(sınırlar 1°, 2° ve 4°)</span>`
  G.onpointermove = G.onclick = e => {
    const i = e.target.dataset?.i; if (i == null) return ipucu()
    const o = olc[i], t = th[i]
    ipucu(`<b>${tarih(new Date(+bas + i * 864e5))}</b><div><span>Ölçülen</span><span>${nf(o)}°</span></div><div><span>Tahmin</span><span>${nf(t)}°</span></div>${o != null && t != null ? `<div><span>Fark</span><span>${o > t ? '+' : ''}${nf(o - t)}°</span></div>` : ''}`, e.clientX, e.clientY)
  }
  G.onpointerleave = () => ipucu()
}

function yagmur() {
  const y = veri.yagmur[1], ms = Object.keys(MODEL), oran = (a, b) => a + b ? 100 * a / (a + b) : null
  const [h, , k, d] = y.ecmwf, yagan = h + k, toplam = y.ecmwf.reduce((a, b) => a + b)
  const iyi = ms.filter(m => y[m][0] + y[m][1] >= 10).sort((a, b) => oran(y[b][0], y[b][1]) - oran(y[a][0], y[a][1]))[0]
  $('b3').textContent = iyi ? `“Yarın yağış var” dendiğinde 10 seferin yaklaşık ${Math.round(oran(y[iyi][0], y[iyi][1]) / 10)} tanesinde yağdı` : 'Yarın yağış var dendiğinde yağdı mı?'
  $('yagmuraciklama').textContent = `Bir gün önceden yapılan tahminler, tüm yıl. ${toplam} günün ${yagan} tanesinde gündüz yağış raporlandı.` + (iyi ? ` Başlıktaki sonuç ${MODEL[iyi]} modeline ait.` : '') + (yagan < 20 ? ' Yağışlı gün az olduğu için oranlar kesin sayılmamalı.' : '')
  const grup = (ad, f, acik) => `<div><h4>${ad}</h4>${ms.map(m => { const [a, b] = f(y[m]), o = oran(a, b); return `<div class="cubuk" data-ip="${kac(`<b>${MODEL[m]}</b>${acik(a, a + b)}`)}"><span>${MODEL[m]}</span><span class="ray"><i style="width:${o ?? 0}%;background:var(--${m})"></i></span><span>${o == null ? '–' : '%' + Math.round(o)}</span></div>` }).join('')}</div>`
  const G = $('g3')
  G.innerHTML = grup('Yağış dedi, gerçekten yağdı', v => [v[0], v[1]], (a, t) => `Yağış dediği ${t} günün ${a} tanesinde yağdı.`) + grup('Yağan günleri önceden bildi', v => [v[0], v[2]], (a, t) => `Yağış olan ${t} günün ${a} tanesini bildi.`)
  G.onpointermove = e => { const c = e.target.closest('.cubuk'); ipucu(c?.dataset.ip, e.clientX, e.clientY) }
  G.onpointerleave = () => ipucu()
}

function sira() {
  const l = dizin.istasyonlar.map(s => ({ s, v: Math.min(...Object.values(s.hata).map(h => h[0]).filter(v => v != null)) })).sort((a, b) => a.v - b.v)
  const no = l.findIndex(k => k.s.kod === veri.kod) + 1, G = $('g4'), W = G.clientWidth, r = W < 560 ? 5 : 7, sol = 12, sag = 12
  $('b4').textContent = `${veri.ad}, ${l.length} istasyon arasında tahmini en kolay ${no}. yer`
  const mn = Math.floor(l[0].v * 2) / 2, mx = Math.ceil(l.at(-1).v * 2) / 2, x = v => sol + (v - mn) / (mx - mn || 1) * (W - sol - sag)
  // Noktaları üst üste binmeyecek şekilde yukarı doğru diz
  const kon = []; for (const k of l) { let y = 0; const X = x(k.v); while (kon.some(p => (p.X - X) ** 2 + (p.y - y) ** 2 < (2 * r + 2) ** 2)) y += 2; kon.push({ ...k, X, y }) }
  const ty = Math.max(...kon.map(k => k.y)), H = ty + r * 2 + 92, taban = H - 44 - r; let s = ''
  for (let v = mn; v <= mx + .01; v += .5) s += `<line x1="${x(v)}" x2="${x(v)}" y1="${30}" y2="${H - 34}" stroke="var(--izgara)"/><text x="${x(v)}" y="${H - 16}" text-anchor="${v === mn ? 'start' : v > mx - .1 ? 'end' : 'middle'}">${nf(v)}°</text>`
  kon.sort((a, b) => (a.s.kod === veri.kod) - (b.s.kod === veri.kod))
  for (const k of kon) { const ben = k.s.kod === veri.kod; s += `<circle data-k="${k.s.kod}" cx="${k.X}" cy="${taban - k.y}" r="${ben ? r + 2 : r}" fill="var(--${ben ? 'yazi' : 'nokta'})" stroke="var(--kart)" stroke-width="2" style="cursor:pointer"/>`
    if (ben) s += `<line x1="${k.X}" x2="${k.X}" y1="22" y2="${taban - k.y - r - 4}" stroke="var(--yazi)"/><text class="guclu" x="${Math.min(W - 4, Math.max(4, k.X))}" y="14" text-anchor="${k.X < 90 ? 'start' : k.X > W - 90 ? 'end' : 'middle'}">${kac(k.s.ad)} ${nf(k.v)}°</text>` }
  G.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${kac($('b4').textContent)}. En kolay: ${kac(l[0].s.ad)} ${nf(l[0].v)} derece. En zor: ${kac(l.at(-1).s.ad)} ${nf(l.at(-1).v)} derece.">${s}</svg>`
  G.onpointermove = e => { const k = kon.find(k => k.s.kod === e.target.dataset?.k); ipucu(k && `<b>${kac(k.s.ad)}</b>${nf(k.v, 2)}° ortalama hata`, e.clientX, e.clientY) }
  G.onpointerleave = () => ipucu()
  G.onclick = e => { const k = kon.find(k => k.s.kod === e.target.dataset?.k); if (k) { ipucu(); istasyonAc(k.s) } }
}
const istasyonAc = s => { $('sehir').value = ''; scrollTo({ top: 0 }); ac({ ad: s.ad, enlem: s.enlem, boylam: s.boylam, yukseklik: s.yukseklik }) }

/* ---------- şehir arama ---------- */
const giris = $('sehir'), liste = $('oneriler'); let oneri = [], aktif = -1, bekleyen = false, arama = 0, yerler = []
const kapat = () => { liste.hidden = true; giris.setAttribute('aria-expanded', false); giris.removeAttribute('aria-activedescendant') }
const sade = s => s.toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i')
function goster(mesaj) {
  liste.innerHTML = oneri.length ? oneri.map((o, i) => `<li role="option" id="o${i}" data-i="${i}" aria-selected="${i === aktif}">${kac(o.ad)}<span>${kac(o.alt)}</span></li>`).join('') : `<li class="bos">${mesaj}</li>`
  liste.hidden = false; giris.setAttribute('aria-expanded', true)
  aktif >= 0 ? giris.setAttribute('aria-activedescendant', 'o' + aktif) : giris.removeAttribute('aria-activedescendant')
}
const yerel = q => { // önce adı bununla başlayanlar; iller ilçelerden önce
  const k = sade(q)
  return yerler.filter(y => sade(y[0]).startsWith(k)).map(([ad, il, enlem, boylam]) => ({ ad, alt: il, enlem, boylam }))
}
async function ara(q) {
  const no = ++arama, on = yerel(q)
  oneri = on.slice(0, 6); aktif = oneri.length ? 0 : -1; goster('Aranıyor…')
  let hata = false, uzak = []
  await new Promise(r => setTimeout(r, 220)); if (no !== arama) return
  try {
    const j = await getir('https://geocoding-api.open-meteo.com/v1/search?' + new URLSearchParams({ name: q, count: 30, language: 'tr', countryCode: 'TR' }), 8000)
    // Yalnızca yerleşim yerleri; il ve ilçe merkezleri köylerden önce
    const derece = r => (sade(r.name).startsWith(sade(q)) ? 0 : 2) + (/^PPL(C|A2?)$/.test(r.feature_code) ? 0 : 1)
    uzak = (j.results ?? []).filter(r => r.feature_code?.startsWith('PPL')).sort((a, b) => derece(a) - derece(b) || (b.population ?? 0) - (a.population ?? 0))
      .map(r => ({ ad: r.name, alt: [r.admin2?.replace(/ İlçesi$/, ''), r.admin1?.replace(/ İli$/, '')].filter((v, i, a) => v && v !== r.name && a.indexOf(v) === i).join(', '), enlem: r.latitude, boylam: r.longitude, yukseklik: r.elevation }))
  } catch { hata = true }
  if (no !== arama) return
  const ayni = (a, b) => sade(a.ad) === sade(b.ad) && uzaklik(a.enlem, a.boylam, b.enlem, b.boylam) < 20
  for (const o of on) o.yukseklik = uzak.find(u => ayni(u, o))?.yukseklik
  const secili = oneri[aktif], hepsi = [...on]
  for (const u of uzak) if (!hepsi.some(o => ayni(o, u))) hepsi.push(u)
  oneri = hepsi.slice(0, 6); aktif = oneri.length ? Math.max(0, oneri.indexOf(secili)) : -1
  if (bekleyen && oneri.length) return secOneri(0)
  goster(hata ? 'Şehir araması şu an yanıt vermiyor. En yakın ilin adı yazılabilir.' : 'Türkiye’de bu adla bir yer bulunamadı.')
}
const secOneri = i => { const o = oneri[i]; if (!o) return; arama++; bekleyen = false; giris.value = o.ad; kapat(); ac(o) }
giris.oninput = () => { arama++; bekleyen = false; const q = giris.value.trim(); q.length < 2 ? kapat() : ara(q) }
giris.onkeydown = e => {
  if (e.key === 'Escape') return kapat()
  if (e.key === 'Enter' && !liste.hidden && !oneri.length) bekleyen = true // sonuç gelince ilkini aç
  if (liste.hidden || !oneri.length) return
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); aktif = (aktif + (e.key === 'ArrowDown' ? 1 : -1) + oneri.length) % oneri.length; goster() }
  if (e.key === 'Enter') { e.preventDefault(); secOneri(aktif) }
}
giris.onfocus = () => giris.select()
giris.onblur = () => setTimeout(kapat, 150)
liste.onpointerdown = e => { e.preventDefault(); const i = e.target.closest('[data-i]')?.dataset.i; if (i != null) secOneri(+i) }

/* ---------- sekmeler ---------- */
let bolum = 'bugun', isinanYer = null, gecmisYer = null
// Bölümün verisi ancak o sekme açılınca indirilir
function bolumDoldur() {
  if (!simdiki) return
  if (bolum !== 'harita') dur()
  else { haritaCiz(); yagisAc(); siralamaCiz(dizin.istasyonlar, enYakin(simdiki).km <= 150 ? enYakin(simdiki).s.kod : null, () => getir('data/harita.json')) }
  if (bolum === 'planla' && acikBolum()) planlaDoldur(acikBolum())
  if (bolum === 'iklim' && havaVer() && gecmisYer !== simdiki) { gecmisYer = simdiki; gecmisAc(simdiki, havaVer()) }
  if (bolum === 'iklim') { if (isinanYer !== simdiki) { isinanYer = simdiki; isinmaAc(simdiki) } else $('isinma').yeniden?.(); if (veri && $('meraklisi').open) ciz() }
}
// Planla'da yalnız açılan bölümün verisi indirilir
const PLANLA = { plankart: h => planCiz(yerler, h, simdiki), tatilkart: h => tatilCiz(h, simdiki), yolkart: () => yolHazirla(yerler, simdiki), yaylakart: () => yaylaCiz(simdiki), caykart: h => cayCiz(h, simdiki), kayakkart: () => kayakCiz(simdiki), fotokart: h => fotoCiz(h, simdiki), guneskart: h => gunesCiz(h, simdiki), karsikart: h => karsiHazirla(yerler, simdiki, h) }
function planlaDoldur(k) { const h = havaVer(); if (h && simdiki) PLANLA[k]?.(h) }
menuKur(planlaDoldur); planKur(() => { const h = havaVer(); if (h) { planCiz(yerler, h, simdiki); planKucuk(h, simdiki) } })
$('plankucuk').onclick = () => { bolumAc('planla', false); bolumSec('plankart') }
addEventListener('online', () => { if (simdiki) ac(simdiki, false) })
function bolumAc(k, kaydir = true) {
  bolum = k
  for (const b of $('sekmeler').children) { const s = b.dataset.k === k; b.setAttribute('aria-selected', s); b.tabIndex = s ? 0 : -1; $('p-' + b.dataset.k).hidden = !s }
  bolumDoldur()
  if (kaydir) $('p-' + k).scrollIntoView({ block: 'start' })
}
$('sekmeler').onclick = e => { const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return; if (k === 'planla') bolumSec(null, false); bolumAc(k) }
$('sekmeler').onkeydown = e => {
  const l = [...$('sekmeler').children], i = l.findIndex(b => b.dataset.k === bolum), n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null
  if (n != null) { e.preventDefault(); const b = l[(n + l.length) % l.length]; bolumAc(b.dataset.k, false); b.focus() }
}
addEventListener('hava', () => { bolumDoldur(); planKucuk(havaVer(), simdiki) })
$('paylas').onclick = () => { const h = havaVer(); if (h) paylasAc(h, simdiki) }
$('dinle').onclick = () => { const h = havaVer(); if (h) sesOku(`${simdiki.ad}. Şu an ${tam(h.current.temperature_2m)}°, ${$('simdi').querySelector('b').textContent}. ${$('hcumle').textContent} ${$('gnot').hidden ? '' : $('gnot').querySelector('b').textContent + '.'}`) }
$('onerihepsi').onclick = () => { const a = $('onerikart').classList.toggle('hepsi'); $('onerihepsi').textContent = a ? 'Daha az göster' : 'Tüm önerileri göster' }
addEventListener('yaziboy', () => { if (bolum !== 'bugun') bolumDoldur() })

/* ---------- ilk giriş: hangi şehir? ---------- */
const BUYUK = ['İstanbul', 'Ankara', 'İzmir', 'Bursa', 'Antalya', 'Adana', 'Konya', 'Gaziantep', 'Trabzon', 'Samsun', 'Diyarbakır', 'Erzurum']
function karsila() {
  document.querySelector('main').classList.add('ilk'); $('karsilama').hidden = false; sahneKur('karadeniz', 'acik', true)
  $('buyuksehirler').innerHTML = BUYUK.map(a => `<button type="button">${a}</button>`).join('')
  $('buyuksehirler').onclick = e => { const y = yerler.find(y => !y[1] && y[0] === e.target.closest('button')?.textContent); if (y) ac({ ad: y[0], enlem: y[2], boylam: y[3] }) }
}

/* ---------- tema ve başlangıç ---------- */
const koyu = () => (document.documentElement.dataset.theme ?? (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light')) === 'dark'
const temaYaz = () => $('tema').textContent = koyu() ? 'Açık tema' : 'Koyu tema'
$('tema').onclick = () => { const t = koyu() ? 'light' : 'dark'; document.documentElement.dataset.theme = t; try { localStorage.setItem('tema', t) } catch { } temaYaz(); yagisCiz() }
$('meraklisi').ontoggle = () => { if ($('meraklisi').open && !$('karne').hidden) ciz() }
temaYaz(); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => { temaYaz(); yagisCiz() })
let en = innerWidth, rt; addEventListener('resize', () => { if (innerWidth === en) return; en = innerWidth; clearTimeout(rt); rt = setTimeout(() => { if (bolum === 'harita') { haritaCiz(); yagisCiz() } $('isinma').yeniden?.(); if (veri && $('meraklisi').open) ciz() }, 120) })
try {
  ;[dizin, yerler] = await Promise.all([getir('data/istasyonlar.json'), getir('data/yerler.json')])
  $('donem').textContent = `Dönem: ${dizin.donem.map(d => tarih(new Date(d + 'T00:00Z'))).join(' – ')}.`
  const p = new URLSearchParams(location.search), e = parseFloat(p.get('enlem')), b = parseFloat(p.get('boylam'))
  // Harita görünür olunca yüklensin
  new IntersectionObserver((e, g) => { if (e.some(x => x.isIntersecting)) { g.disconnect(); haritaAc(yerler, y => { bolumAc('bugun', false); ac(y) }) } }, { rootMargin: '400px' }).observe($('haritakart')); kayitIsi()
  const son = oku('yer', null)
  const ilk = p.get('sehir') && isFinite(e) && isFinite(b) ? { ad: p.get('sehir').slice(0, 60), enlem: e, boylam: b } : son?.ad && isFinite(son.enlem) && isFinite(son.boylam) ? son : null
  if (ilk) await ac(ilk, false); else karsila()
} catch { $('durum').textContent = 'Veriler yüklenemedi. Biraz sonra yeniden denenebilir.' }
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { })
