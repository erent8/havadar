// Canlı: havalimanlarının son ölçümünden "şu an Türkiye'de" ve seçilmiş okur mektupları
import { $, getir, oku, uzaklik, yaz } from './ortak.js'
import { haritaKur, yerlerHava, son24 } from './canliharita.js'
import { depremler } from './katman.js'
import { kur as sohbetKur, sohbetAcik } from './sohbet.js'
// Konumlar bizim listemizden: kaynak Ordu ve Cizre havalimanlarını yüzlerce km yanlış yerde veriyor
const YER = { LTAG: ['İncirlik', 37.002, 35.426], LTAF: ['Adana', 36.983, 35.3], LTDB: ['Tarsus', 36.897, 35.068], LTCP: ['Adıyaman', 37.75, 38.283], LTAC: ['Ankara', 40.128, 32.995], LTAI: ['Antalya', 36.867, 30.733], LTFG: ['Gazipaşa', 36.299, 32.3], LTBD: ['Aydın', 37.85, 27.85], LTBF: ['Balıkesir', 39.619, 27.926], LTFD: ['Edremit', 39.555, 27.014], LTCJ: ['Batman', 37.883, 41.117], LTFE: ['Milas', 37.251, 27.664], LTBH: ['Çanakkale', 40.133, 26.4], LTCV: ['Cizre', 37.365, 42.058], LTBU: ['Çorlu', 41.138, 27.919], LTBS: ['Dalaman', 36.713, 28.793], LTAY: ['Çardak', 37.786, 29.701], LTCC: ['Diyarbakır', 37.88, 40.18], LTCA: ['Elazığ', 38.607, 39.291], LTCD: ['Erzincan', 39.71, 39.527], LTCE: ['Erzurum', 39.956, 41.17], LTBY: ['Eskişehir', 39.81, 30.519], LTAJ: ['Gaziantep', 37.083, 37.367], LTDA: ['Hatay', 36.363, 36.282], LTCT: ['Iğdır', 39.983, 43.866], LTFC: ['Isparta', 37.855, 30.368], LTFM: ['Arnavutköy', 41.263, 28.741], LTBA: ['İstanbul', 40.977, 28.815], LTFJ: ['Pendik', 40.899, 29.309], LTBJ: ['İzmir', 38.267, 27.15], LTFB: ['Selçuk', 37.86, 27.265], LTCN: ['Kahramanmaraş', 37.539, 36.953], LTCF: ['Kars', 40.55, 43.083], LTAU: ['Kayseri', 38.77, 35.495], LTAN: ['Konya', 37.979, 32.562], LTAT: ['Malatya', 38.435, 38.091], LTCR: ['Mardin', 37.223, 40.632], LTAP: ['Merzifon', 40.85, 35.583], LTCK: ['Muş', 38.748, 41.661], LTAZ: ['Nevşehir', 38.772, 34.535], LTFO: ['Rize', 41.169, 40.829], LTFH: ['Samsun', 41.255, 36.567], LTCS: ['Şanlıurfa', 37.446, 38.896], LTAR: ['Sivas', 39.814, 36.904], LTAW: ['Tokat', 40.32, 36.37], LTBQ: ['Kartepe', 40.735, 30.083], LTCG: ['Trabzon', 40.995, 39.782], LTBO: ['Uşak', 38.683, 29.4], LTCI: ['Van', 38.467, 43.35], LTBR: ['Yenişehir', 40.255, 29.563], LTAS: ['Çaycuma', 41.506, 32.089], LTCB: ['Ordu', 40.966, 38.081] }
// Önem sırası: ender ve tehlikeli olan önce gelir
export const OLAY = { firtina: ['Gök gürültülü fırtına', 'firtina'], dolu: ['Dolu', 'firtina'], donyagmur: ['Dondurucu yağmur', 'karma'], yogunkar: ['Yoğun kar', 'kar'], kar: ['Kar', 'kar'], karma: ['Karla karışık yağmur', 'karma'], kuvvetli: ['Kuvvetli yağmur', 'kuvvetli'], ruzgar: ['Çok sert rüzgâr', 'bulut'], donsis: ['Dondurucu sis', 'sis'], sis: ['Sis', 'sis'], yagmur: ['Yağmur', 'yagmur'], dindi: ['Yağış yeni dindi', 'gunesbulut'] }
const YAGIS = ['firtina', 'dolu', 'donyagmur', 'yogunkar', 'kar', 'karma', 'kuvvetli', 'yagmur'], ADRES = '' // mektup e-postası; boşken yazma düğmesi görünmez
export function coz(ham, hiz = 0) { // METAR'dan olay; TEMPO/BECMG sonrası tahmindir, ölçüm sayılmaz
  const s = [], t = ham.split(/\s(?:TEMPO|BECMG|NOSIG|RMK)\b/)[0].split(/\s+/).slice(2); let yeni = false
  for (const k of t) {
    if (/^RE(SH|TS|FZ)?(RA|SN|DZ|GR|GS|PL|SG)+$/.test(k)) { yeni = true; continue }
    const m = /^([+-]?)((?:MI|BC|PR|DR|BL|SH|TS|FZ)*)((?:DZ|RA|SN|SG|PL|GR|GS|UP|FG)*)$/.exec(k); if (!m || !m[2] && !m[3]) continue; const [, g, n, y] = m
    if (n.includes('TS')) s.push('firtina'); if (/GR|GS/.test(y)) s.push('dolu'); if (n.includes('FZ') && /RA|DZ/.test(y)) s.push('donyagmur')
    const kar = /SN|SG/.test(y) && !/DR/.test(n), yag = /RA|DZ/.test(y); if (kar && yag) s.push('karma'); else if (kar) s.push(g === '+' ? 'yogunkar' : 'kar'); else if (yag) s.push(g === '+' ? 'kuvvetli' : 'yagmur')
    if (y === 'FG' && !/MI|BC|PR/.test(n)) s.push(n.includes('FZ') ? 'donsis' : 'sis')
  }
  if (hiz >= 62) s.push('ruzgar'); if (yeni) s.push('dindi'); return Object.keys(OLAY).find(k => s.includes(k)) ?? ''
}
export function gok(ham) { // yağış yokken gökyüzü: [ad, gündüz simgesi, gece simgesi]
  const t = ham.split(/\s(?:TEMPO|BECMG|NOSIG|RMK)\b/)[0], v = k => t.includes(' ' + k)
  if (/ (BR|HZ|FU|DU|SA)\b/.test(t)) return ['Puslu', 'sis', 'sis']; if (v('OVC') || v('VV')) return ['Kapalı', 'bulut', 'bulut']; if (v('BKN')) return ['Çok bulutlu', 'bulut', 'bulut']
  if (v('SCT')) return ['Parçalı bulutlu', 'gunesbulut', 'aybulut']; if (v('FEW')) return ['Az bulutlu', 'gunesbulut', 'aybulut']; return / (CAVOK|SKC|NSC|NCD|CLR)/.test(t) ? ['Açık', 'gunes', 'ay'] : ['Yağış yok', 'bulut', 'bulut']
}
export function gece(enlem, boylam, z) { // güneş ufkun altında mı (yaklaşık, birkaç dakika sapar)
  const t = new Date(z), r = Math.PI / 180, gun = (z - Date.UTC(t.getUTCFullYear(), 0, 0)) / 864e5, e = -23.44 * Math.cos((gun + 10) * 2 * Math.PI / 365.25) * r, b = (gun - 81) * 2 * Math.PI / 365
  const ac = ((z % 864e5) / 36e5 - 12 + (9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b)) / 60) * 15 + boylam
  return Math.sin(enlem * r) * Math.sin(e) + Math.cos(enlem * r) * Math.cos(e) * Math.cos(ac * r) < -.0145
}
const C = f => f == null ? null : Math.round((f - 32) / 1.8), kat = ham => { const m = [...ham.split(/\s(?:TEMPO|BECMG|NOSIG|RMK)\b/)[0].matchAll(/ (?:FEW|SCT|BKN|OVC|VV)(\d{3})/g)].map(m => +m[1] * 30.48); return m.length ? Math.min(...m) : null }
// Arşiv bazen başka ülkedeki bir üssün raporunu bizim koda yazıyor (LTAR KNZY …); koddan sonra hemen saat gelmeli
export const bizim = x => /^(?:METAR |SPECI )?(?:COR )?LT\w\w (?:COR )?\d{6}Z/.test(x.raw ?? '')
export function satir(x) { // tek ölçüm; anlık ve geçmiş veride aynı
  const s = Math.round((x.sknt ?? 0) * 1.852), h = x.gust ? Math.round(x.gust * 1.852) : 0, hiz = Math.max(s, h), q = / Q(\d{4})\b/.exec(x.raw)
  return { z: Date.parse(x.utc_valid), d: C(x.tmpf), his: C(x.feel), ciy: C(x.dwpf), hiz, hamle: h > s ? h : 0, orta: s, yon: x.drct ?? null, nem: x.relh == null ? null : Math.round(x.relh), gor: x.vsby == null ? null : x.vsby * 1.609, bas: q ? +q[1] : x.alti ? Math.round(x.alti * 33.8639) : null, taban: kat(x.raw), cavok: x.raw.includes('CAVOK'), gok: gok(x.raw), o: coz(x.raw, hiz), ham: x.raw }
}
export function isle(ham, simdi, eski) { // eski: önceki okumalar; yağış iki okuma arasında geldiyse "yeni" sayılır
  const l = [], kayit = {}
  for (const x of ham) {
    const z = Date.parse(x.utc_valid); if (!YER[x.station] || x.tmpf == null || !bizim(x) || simdi - z > 100 * 6e4 || z - simdi > 6e5) continue
    const v = satir(x), e = eski[x.station], y = YAGIS.includes(v.o) ? 1 : 0
    const b = !y ? 0 : e && z > e.z && z - e.z < 126 * 6e4 && !e.y ? z : e?.b ?? 0; kayit[x.station] = { z, y, b }
    l.push({ ...v, kod: x.station, ad: YER[x.station][0], enlem: YER[x.station][1], boylam: YER[x.station][2], yeni: b && simdi - b < 72e5 })
  } return { l, kayit }
}
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c.filter(x => x != null && x !== '')); return e }, d = (t, c, m) => el(t, { className: c, textContent: m })
const saat = z => new Date(z).toLocaleTimeString('tr', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' }).replace(':', '.')
// Kaynak yeni adresine taşındı, eskisi yedek
const IEM = ['https://iem.weather.im/api/1/', 'https://mesonet.agron.iastate.edu/api/1/'], UC = 'currents.json?network=TR__ASOS&minutes=100', taze = l => l.filter(x => Date.now() - x.z < 100 * 6e4)
let { son = 0, l = [], kayit = {} } = oku('canli6', {}), model = [], modelAn = 0
async function al() { // son ölçümler cihazda durur; 4,5 saniyede gelmezse ikinci bir istek de yola çıkar, önce gelen kullanılır
  if (Date.now() - son < 24e4) return
  let geldi = false; const ilk = getir(IEM[0] + UC, 25000).then(x => { geldi = true; return x })
  const h = (await Promise.any([ilk, new Promise(r => setTimeout(r, 4500)).then(() => geldi ? ilk : getir(IEM[1] + UC, 20000))])).data, r = isle(h, Date.now(), kayit); if (!r.l.length) throw Error('ölçüm yok')
  l = r.l; kayit = r.kayit; son = Date.now(); yaz('canli6', { son, l, kayit })
}
const DAN = ['Kuzeyden', 'Kuzeydoğudan', 'Doğudan', 'Güneydoğudan', 'Güneyden', 'Güneybatıdan', 'Batıdan', 'Kuzeybatıdan']
const BUYUK = ['İstanbul', 'Ankara', 'İzmir', 'Antalya', 'Trabzon', 'Erzurum', 'Adana', 'Van', 'Diyarbakır', 'Konya', 'Samsun', 'Sivas', 'Gaziantep', 'Kayseri', 'Muğla', 'Kastamonu', 'Çanakkale', 'Edirne', 'Eskişehir', 'Kars']
const kari = (a, b, o) => { const h = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), p = h(a), q = h(b); o = Math.max(0, Math.min(1, o)); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * o)).join()})` }
const gorYaz = v => v >= 9.9 ? '10+ km' : v < 1 ? Math.round(v * 10) * 100 + ' m' : Math.round(v) + ' km'
const OK = '<svg viewBox="0 0 24 24"><path d="M12 3v17M6 14l6 6 6-6"/></svg>', ok = y => { const e = el('i', { className: 'cok', innerHTML: OK }); e.style.transform = `rotate(${y}deg)`; return e }
export function kur({ git, yerler, yer, renk, kayan, belir, yavas, kagitAc, kagitKapat, bildir, hava, radar, gunduz }) {
  let sec = null, elle = false, zam = 0, kip = 'olay', hepsi = false, cizildi = false, T = l, dep = null, depSec = null, radarU = '', yerK = ''
  const kap = $('c-harita'), gec = x => gece(x.enlem, x.boylam, Date.now()), km = x => uzaklik(yer().enlem, yer().boylam, x.enlem, x.boylam)
  const ac = async x => { let y; try { y = (await yerler()).find(k => k[0] === x.ad) } catch { } buyut(false, true); git({ ad: x.yerad ?? x.ad, enlem: y?.[2] ?? x.enlem, boylam: y?.[3] ?? x.boylam }) }
  const ikon = x => `gorsel/ikon/${x.o === 'dindi' ? gec(x) ? 'aybulut' : 'gunesbulut' : x.o ? OLAY[x.o][1] : x.gok[gec(x) ? 2 : 1]}.webp`, resim = x => el('img', { src: ikon(x), alt: '', draggable: false })
  // Her katman: [ad, değer, sıra (1 büyükten küçüğe), başlık, genişlik]
  const KIP = { olay: ['Hava'], isi: ['Sıcaklık', x => x.d, -1, 'En soğuk yerler', 46], his: ['Hissedilen', x => x.his, -1, 'En soğuk hissedilen', 46], yel: ['Rüzgâr', x => x.hiz, 1, 'En rüzgârlı yerler', 56], nem: ['Nem', x => x.nem, 1, 'En nemli yerler', 54], gor: ['Görüş', x => x.gor, -1, 'Görüşü en düşük yerler', 80], bas: ['Basınç', x => x.bas, 1, 'Basıncı en yüksek yerler', 56], kar: ['Kar kalınlığı', x => x.kar >= 1 ? x.kar : null, 1, 'Karın en kalın olduğu yerler', 62], deprem: ['Deprem'] }, DIGER = { deprem: 'Son 24 saat', kar: 'Yerdeki kar', his: 'Ciltte duyulan sıcaklık', nem: 'Havadaki su oranı', gor: 'Ne kadar uzak görünüyor', bas: 'Düşükse hava bozulabilir' }
  const boya = x => boyaV(KIP[kip][1](x)), boyaV = v => { if (kip === 'kar') return kari('#dcecff', '#9b7be8', v / 100); if (kip === 'isi' || kip === 'his') return renk(v); if (kip === 'yel') return yelRenk(v); if (kip === 'nem') return kari('#f3ead2', '#6fb7f2', (v - 30) / 70); if (kip === 'gor') return kari('#ff9f7a', '#cdeedd', v / 10); const b = T.map(x => x.bas).filter(Boolean), a = Math.min(...b); return kari('#c9b8ff', '#ffd98f', (v - a) / (Math.max(...b) - a || 1)) }
  const yakin = () => (l.length ? l : T).reduce((a, b) => km(b) < km(a) ? b : a), yelRenk = v => renk(v < 12 ? 4 : v < 29 ? 12 : v < 50 ? 24 : v < 75 ? 34 : 43)
  const deger = x => { const v = KIP[kip][1](x); return kip === 'yel' ? [x.yon == null || !v ? '' : ok(x.yon), String(v)] : [kip === 'nem' ? '%' + v : kip === 'gor' ? gorYaz(v) : kip === 'bas' ? String(v) : kip === 'kar' ? v + ' cm' : v + '°'] }
  function kart() { // seçili yerin bütün ölçümleri
    if (kip === 'deprem') return depKart(); const x = sec, en = yakin(), k = Math.round(km(x)), olc = x.model && l.length ? l.reduce((a, b) => uz(x, b) < uz(x, a) ? b : a) : null
    $('c-kart').replaceChildren(resim(x), el('div', { className: 'cad' }, d('b', '', x.ad), d('span', '', x.o ? OLAY[x.o][0] : x.gok[0])), d('strong', '', x.d + '°'),
      el('div', { className: 'cnot' }, d('small', '', x.model ? `Hesaplanan değer, saat ${saat(x.z)}.${olc ? ` En yakın havalimanı ${olc.ad}, ${Math.round(uz(x, olc))} km uzakta ${olc.d}° ölçtü.` : ''}` : `${x === en ? 'En yakın havalimanı ölçümü' : 'Havalimanı ölçümü'}, ${k} km uzakta. Saat ${saat(x.z)}`), x === en ? '' : el('button', { type: 'button', textContent: 'Yakınıma dön', onclick: yakina })),
      d('p', 'cozet', [x.his != null && x.his !== x.d ? `Hissedilen ${x.his}°` : '', x.orta ? `rüzgâr ${x.orta} km/sa` : 'rüzgâr sakin'].filter(Boolean).join(', ').replace(/^r/, 'R')),
      el('div', { className: 'ciki' }, el('button', { type: 'button', className: 'dugme', textContent: 'Penceresini aç', onclick: () => ac(x) }), el('button', { type: 'button', className: 'dugme acik', id: 'c-ayr', onclick: () => { ayr = !ayr; ayrCiz(); if (ayr && !yavas) belir($('c-det'), 8) } })), el('div', { id: 'c-det' }))
    ayrCiz()
  }
  // Sohbet açıksa Canlı iki yüzlüdür: Sohbet ve Harita. Geniş ekranda yan yana dururlar.
  const olaylar = () => l.filter(x => x.yeni && x.o && x.o !== 'dindi').sort((a, b) => b.yeni - a.yeni).slice(0, 4).map(x => ({ z: kayit[x.kod].b, g: ikon(x), m: `${x.ad}: ${OLAY[x.o][0].toLocaleLowerCase('tr')} başladı` }))
  const H = sohbetAcik ? sohbetKur({ yer, hava, kagitAc, bildir, olaylar, yavas, git: async ad => { const y = (await yerler()).find(k => k[0] === ad); if (y) git({ ad, enlem: y[2], boylam: y[3] }); else bildir('Bu yer listede bulunamadı.') } }) : null, SC = $('s-canli')
  function yuz(k) { SC.classList.toggle('harita', k === 'harita'); for (const b of $('h-yuz').children) if (b.dataset.k) b.setAttribute('aria-pressed', b.dataset.k === k); kayan($('h-yuz')); scrollTo(0, 0); if (k === 'harita' && cizildi) { haritaAc(); kayan($('c-kip')) } if (k === 'sohbet') H.ac() }
  if (H) { SC.classList.add('sohbetli'); $('h-yuz').hidden = $('h-kap').hidden = false; $('h-yuz').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (k) yuz(k) } }
  let ayr = false
  function ayrCiz() { // ölçümlerin tamamı istenince açılır
    const x = sec, bil = (a, b, c) => el('div', {}, d('small', '', a), d('b', '', b ?? 'Yok'), c ? d('small', '', c) : ''); $('c-ayr').textContent = ayr ? 'Kısalt' : 'Ayrıntılar'; $('c-ayr').setAttribute('aria-expanded', ayr); $('c-det').hidden = !ayr; if (!ayr) return $('c-det').replaceChildren()
    $('c-det').replaceChildren(
      el('div', { className: 'cbil' }, bil('Hissedilen', x.his != null ? x.his + '°' : null, x.his == null ? '' : x.his < x.d ? `${x.d - x.his}° daha soğuk` : x.his > x.d ? `${x.his - x.d}° daha sıcak` : 'Sıcaklıkla aynı'),
        bil('Rüzgâr', x.orta ? `${x.orta} km/sa` : 'Sakin', x.hamle ? `Hamlesi ${x.hamle} km/sa` : x.orta ? x.yon == null ? 'Yönü değişken' : DAN[Math.round(x.yon / 45) % 8] + ' esiyor' : ''),
        bil('Nem', x.nem != null ? '%' + x.nem : null, x.ciy != null ? `Çiy noktası ${x.ciy}°` : ''), bil('Görüş', x.gor != null ? gorYaz(x.gor) : null, x.gor == null ? '' : x.gor >= 9.9 ? 'Çok iyi' : x.gor >= 4 ? 'İyi' : x.gor >= 1 ? 'Düşük' : 'Çok düşük'),
        bil('Basınç', x.bas ? x.bas + ' hPa' : null, x.bas ? x.bas >= 1020 ? 'Yüksek' : x.bas <= 1008 ? 'Alçak' : 'Olağan' : ''), x.model ? bil('Yerdeki kar', x.kar >= 1 ? x.kar + ' cm' : 'Yok') : bil('Bulut tabanı', x.taban != null ? (x.taban < 30 ? 'Yerde' : Math.round(x.taban / 10) * 10 + ' m') : x.cavok ? '1500 m üstü' : null, x.taban != null ? 'Yerden yükseklik' : 'Alçak bulut yok')),
      el('div', { id: 'c-gun' }, d('small', '', 'Son 24 saat alınıyor')),
      x.model ? '' : el('details', { className: 'cham' }, d('summary', '', 'Havalimanının ham raporu'), d('code', '', x.ham), d('p', '', 'Pilotlar için yazılan METAR raporudur. Yukarıdaki değerler buradan okunur.')))
    gunAl(x)
  }
  /* son 24 saat */
  const gunler = new Map; let olcu = 'd'
  const OLCU = { d: ['Sıcaklık', '°', v => v + '°'], hiz: ['Rüzgâr', ' km/sa', v => v + ' km/sa'], bas: ['Basınç', ' hPa', v => v + ' hPa'] }
  async function gunAl(x) {
    let g = gunler.get(x.kod); if (!g || Date.now() - g.t > 6e5) {
      if (x.model) { try { g = { t: Date.now(), l: await son24(x) }; gunler.set(x.kod, g) } catch (e) { console.error(e); if (sec.kod === x.kod) $('c-gun')?.replaceChildren(d('small', '', 'Son 24 saat şu an alınamadı.')); return } if (sec.kod === x.kod) gunCiz(g.l); return }
      const gun = n => new Date(Date.now() + 108e5 - n * 864e5).toISOString().slice(0, 10), u = n => `obhistory.json?station=${x.kod}&network=TR__ASOS&date=${gun(n)}`, al1 = n => getir(IEM[0] + u(n), 9000).catch(() => getir(IEM[1] + u(n), 15000))
      try { const h = (await Promise.all([al1(1), al1(0)])).flatMap(r => r.data).filter(r => bizim(r) && r.tmpf != null).map(satir).filter(r => r.z > Date.now() - 25 * 36e5).sort((a, b) => a.z - b.z); g = { t: Date.now(), l: h.filter((r, i) => !i || r.z > h[i - 1].z) }; gunler.set(x.kod, g) } catch (e) { console.error(e); if (sec.kod === x.kod) $('c-gun')?.replaceChildren(d('small', '', 'Son 24 saat şu an alınamadı.')); return }
    } if (sec.kod === x.kod) gunCiz(g.l)
  }
  function gunCiz(g) {
    const K = $('c-gun'); if (!K) return; if (g.length < 4) return K.replaceChildren(d('small', '', 'Bu havalimanı son 24 saatte yeterince ölçüm vermemiş.'))
    const son = g.at(-1), once = g.reduce((a, b) => Math.abs(b.z - son.z + 108e5) < Math.abs(a.z - son.z + 108e5) ? b : a), fark = [], a = son.d - once.d, b = son.bas && once.bas ? son.bas - once.bas : 0
    if (son.z - once.z > 72e5) { fark.push(a ? `sıcaklık ${Math.abs(a)}° ${a > 0 ? 'yükseldi' : 'düştü'}` : 'sıcaklık değişmedi'); if (son.bas && once.bas) fark.push(b ? `basınç ${Math.abs(b)} hPa ${b > 0 ? 'yükseldi' : 'düştü'}` : 'basınç değişmedi') }
    const sekme = el('div', { className: 'turler', role: 'group' }, ...Object.entries(OLCU).map(([k, [ad]]) => { const t = el('button', { type: 'button', textContent: ad, onclick: () => { olcu = k; gunCiz(g) } }); t.setAttribute('aria-pressed', k === olcu); return t })); sekme.setAttribute('aria-label', 'Grafik')
    const p = g.filter(r => r[olcu] != null), oku1 = d('p', 'cokuma', ''), kutu = el('div', { className: 'cgraf' })
    K.replaceChildren(d('h3', '', 'Son 24 saat'), fark.length ? d('p', '', `Son 3 saatte ${fark.join(', ')}.`) : '', sekme, oku1, kutu); kayan(sekme); if (p.length < 4) { oku1.textContent = 'Bu ölçüm yok.'; return }
    const W = kutu.clientWidth || 300, H = 150, ust = 26, alt = 104, z0 = son.z - 864e5, X = z => 8 + Math.max(0, (z - z0) / 864e5) * (W - 16), v = p.map(r => r[olcu]), en1 = Math.min(...v), en2 = Math.max(...v), pay = Math.max(0, ({ d: 4, hiz: 15, bas: 6 }[olcu] - en2 + en1) / 2), mn = olcu === 'hiz' ? 0 : en1 - pay, mx = en2 + (olcu === 'hiz' ? pay : pay), Y = q => alt - 20 - (q - mn) / (mx - mn || 1) * (alt - 20 - ust)
    const yol = p.map((r, i) => `${i ? 'L' : 'M'}${X(r.z).toFixed(1)} ${Y(r[olcu]).toFixed(1)}`).join(''), sicak = p[v.indexOf(en2)], soguk = p[v.indexOf(en1)], cap = x => Math.max(18, Math.min(W - 18, x)), yaz1 = OLCU[olcu][2]
    let saatler = ''; for (let z = Math.ceil((z0 + 108e5) / 216e5) * 216e5 - 108e5; z <= son.z; z += 216e5) if (X(z) > 20 && X(z) < W - 16) saatler += `<text x="${X(z)}" y="147" class="s">${saat(z)}</text><path d="M${X(z)} ${ust - 6}V${alt}" class="i"/>`
    let bant = ''; g.forEach((r, i) => { if (!r.o || r.o === 'dindi') return; const a = X(r.z), b = i < g.length - 1 ? X(Math.min(g[i + 1].z, r.z + 54e5)) : a + 5; bant += `<rect x="${a}" y="115" width="${Math.max(3, b - a + .5)}" height="8" class="${/sis/.test(r.o) ? 'sis' : /kar/.test(r.o) ? 'kar' : r.o === 'ruzgar' ? 'yel' : 'yag'}"/>` })
    kutu.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Son 24 saat ${OLCU[olcu][0]}: en düşük ${yaz1(en1)}, en yüksek ${yaz1(en2)}">${saatler}<path d="${yol}L${X(p.at(-1).z)} ${alt}L${X(p[0].z)} ${alt}Z" class="a"/><path d="${yol}" class="c"/>${bant}${en1 !== en2 ? `<text x="${cap(X(sicak.z))}" y="${Y(en2) - 9}">${en2}${olcu === 'd' ? '°' : ''}</text><text x="${cap(X(soguk.z))}" y="${Y(en1) + 17}">${en1}${olcu === 'd' ? '°' : ''}</text>` : ''}<path class="k" d=""/><circle r="5.500" cx="-20" cy="0"/></svg>`
    const s = kutu.firstChild, git1 = r => { s.querySelector('.k').setAttribute('d', `M${X(r.z)} ${ust - 10}V123`); const c = s.querySelector('circle'); c.setAttribute('cx', X(r.z)); c.setAttribute('cy', Y(r[olcu])); oku1.replaceChildren(d('b', '', saat(r.z)), ` ${yaz1(r[olcu])}, ${(r.o ? OLAY[r.o][0] : r.gok[0]).toLocaleLowerCase('tr')}`) }
    git1(p.at(-1)); const tut = e => { const x = e.clientX - s.getBoundingClientRect().left; git1(p.reduce((a, b) => Math.abs(X(b.z) - x) < Math.abs(X(a.z) - x) ? b : a)) }; s.onpointerdown = tut; s.onpointermove = tut
    const tur = [['yag', 'Yağış', r => YAGIS.includes(r.o) && !/kar/.test(r.o)], ['kar', 'Kar', r => /kar/.test(r.o)], ['sis', 'Sis', r => /sis/.test(r.o)], ['yel', 'Sert rüzgâr', r => r.o === 'ruzgar']].filter(t => g.some(t[2])); K.append(el('p', { className: 'cacik' }, ...tur.length ? tur.map(t => el('span', {}, el('i', { className: t[0] }), t[1])) : [d('span', '', 'Son 24 saatte yağış ya da sis yok.')]))
  }
  const uz = (a, b) => uzaklik(a.enlem, a.boylam, b.enlem, b.boylam)
  /* ---------- harita ---------- */
  let hrt = null, acilan = null
  function haritaAc() { // yalnız görünürken kurulur
    if (hrt) { hrt.boy(); return } if (acilan || !kap.clientWidth) return; $('c-hata').hidden = true; $('c-bek').hidden = false
    acilan = haritaKur({ oynadi: () => { $('c-yakin').hidden = $('c-tam').hidden = false }, kap, yer: yer(), yavas, gunduz, icerik: x => kip === 'olay' ? [resim(x)] : [(() => { const b = el('b', {}, ...deger(x)); b.style.setProperty('--r', boya(x)); return b })()], tik: x => secil(x), bos: noktaBak, depremTik: x => { depSec = x; kart(); belir($('c-kart'), 6) } }).then(h => { hrt = h; $('c-bek').hidden = true; isaretler(true) }, e => { console.error(e); $('c-bek').hidden = true; $('c-hata').hidden = false }).finally(() => { acilan = null })
  }
  const sirala = () => { // önce seçilen, olay olan ve büyük şehirler yer kapar
    if (kip === 'deprem') return []; const f = KIP[kip][1], v = f ? T.filter(x => f(x) != null) : [...T], s = f ? [...v].sort((a, b) => f(a) - f(b)) : [], uc = new Set([s[0], s.at(-1)]), yk = l.length ? yakin() : null, B = x => { const i = BUYUK.indexOf(x.ad); return i < 0 ? 40 : i }
    if (sec?.nokta) v.push(sec); const p = new Map(v.map(x => [x, x === sec ? 0 : x === yk ? 1 : uc.has(x) ? 2 : kip === 'olay' && x.o ? 3 + Object.keys(OLAY).indexOf(x.o) / 20 + (x.model ? .01 : 0) : 5 + B(x)])); return v.filter(x => f ? f(x) != null : true).sort((a, b) => p.get(a) - p.get(b))
  }
  function isaretler(canlan) {
    $('c-acik').textContent = { olay: 'Renkli lekeler radardaki yağış. Haritada herhangi bir yere dokununca oranın havası görünür.', deprem: 'Büyük daire, büyük deprem. Kırmızılar son 3 saatte oldu.', kar: 'Yerdeki kar kalınlığı hesaplanan değerdir.' }[kip] ?? 'Renkler noktalar arasında yaklaşıktır. Yaklaştıkça yeni yerler görünür.'
    if (!hrt) return haritaAc(); const f = KIP[kip][1]; hrt.goster({ l: sirala(), sec, kip, en: kip === 'olay' ? 42 : KIP[kip][4] ?? 40, radar: kip === 'olay' ? radarU : '', deger: ['isi', 'his', 'yel', 'nem', 'bas'].includes(kip) ? f : null, renk: boyaV, depremler: kip === 'deprem' ? dep ?? [] : null }, canlan)
  }
  function secil(x, yukari) { sec = x; elle = true; hrt?.secim(x, sirala()); kart(); if (!yavas) belir($('c-kart'), 6); if (yukari) { hrt?.git(x.boylam, x.enlem, Math.max(hrt.M.getZoom(), 6)); $('c-kap').scrollIntoView({ block: 'center', behavior: yavas ? 'auto' : 'smooth' }) } }
  const yakina = () => { if (!T.length) return; secil(yakin()); elle = false; hrt?.git(yer().boylam, yer().enlem, 6.3) }
  let nno = 0
  async function noktaBak(enlem, boylam) { // haritada boş bir yere dokununca
    const no = ++nno, Y = await yerler(), y = Y.reduce((a, b) => uzaklik(enlem, boylam, b[2], b[3]) < uzaklik(enlem, boylam, a[2], a[3]) ? b : a), u = uzaklik(enlem, boylam, y[2], y[3]); if (u > 90) return bildir('Harita yalnız Türkiye’nin havasını gösterir.')
    $('c-kart').classList.add('bekler'); try { const [x] = await yerlerHava([{ ad: u > 6 ? `${y[0]} yakını` : y[0], yerad: y[0], enlem: +enlem.toFixed(3), boylam: +boylam.toFixed(3), kod: `n${enlem.toFixed(3)}_${boylam.toFixed(3)}`, nokta: true }]); if (no === nno && x) secil(x) } catch (e) { console.error(e); if (no === nno) bildir('Bu yerin havası şu an alınamadı.') } if (no === nno) $('c-kart').classList.remove('bekler')
  }
  function birlestir() { T = [...l, ...model.filter(m => !l.some(x => uz(m, x) < (x.ad === m.ad ? 45 : 9)))] } // ölçüm varsa hesaplanan değer gösterilmez
  async function modelAl() { // bütün iller ve bilinen ilçeler; 15 dakika saklanır
    if (Date.now() - modelAn < 9e5) return; const k = oku('canlimodel', null); if (k && Date.now() - k.an < 9e5) { model = k.l; modelAn = k.an } else { model = await yerlerHava((await yerler()).map((y, i) => ({ ad: y[0], enlem: y[2], boylam: y[3], kod: 'm' + i }))); modelAn = Date.now(); yaz('canlimodel', { an: modelAn, l: model }) }
  }
  const eklerAl = () => Promise.allSettled([modelAl(), radar().then(u => { radarU = u }), kip === 'deprem' ? depAl() : null]).then(r => { r.forEach(x => x.reason && console.error(x.reason)); birlestir() })
  /* depremler */
  const once = t => { const m = Math.max(1, Math.round((Date.now() - t) / 6e4)); return m < 60 ? `${m} dakika önce` : `${Math.round(m / 60)} saat önce` }, buy = m => m.toFixed(1).replace('.', ',')
  async function depAl() { const Y = await yerler(); dep = (await depremler()).map(q => { const y = Y.reduce((a, b) => uzaklik(q.e, q.b, b[2], b[3]) < uzaklik(q.e, q.b, a[2], a[3]) ? b : a), u = uzaklik(q.e, q.b, y[2], y[3]); return { ...q, u, ad: u > 15 ? `${y[0]} yakını` : y[0] } }).filter(q => q.u < 120).sort((a, b) => b.t - a.t) }
  function depKart() {
    const x = depSec ?? dep?.reduce((a, q) => !a || q.m > a.m ? q : a, null); if (!x) return $('c-kart').replaceChildren(d('p', '', dep ? 'Son 24 saatte deprem kaydı yok.' : 'Depremler alınıyor'))
    $('c-kart').replaceChildren(d('strong', 'cdep', buy(x.m)), el('div', { className: 'cad' }, d('b', '', x.ad), d('span', '', depSec ? 'Deprem' : 'Son 24 saatin en büyüğü')), d('i', '', ''), d('p', 'cozet', `${once(x.t)}, ${Math.round(x.d)} km derinde`.replace(/^./, c => c.toLocaleUpperCase('tr'))), d('small', '', 'Kaynak EMSC. Resmî bilgi AFAD’da.'))
  }
  /* tam ekran: geri tuşu da kapatır */
  let genis = false
  function buyut(v, sessiz) { if (v === genis) return; genis = v; if (v) history.pushState({ canliharita: 1 }, ''); else if (!sessiz && history.state?.canliharita) history.back(); $('c-kutu').classList.toggle('buyuk', v); document.documentElement.classList.toggle('kilit', v); $('c-buyut').setAttribute('aria-label', v ? 'Haritayı küçült' : 'Haritayı büyüt'); $('c-buyut').setAttribute('aria-pressed', v); hrt?.teker(v); hrt?.boy(); kayan($('c-kip')) }
  $('c-buyut').onclick = () => buyut(!genis); addEventListener('popstate', () => { if (genis) buyut(false, true) }); addEventListener('keydown', e => { if (e.key === 'Escape' && genis && !document.querySelector('dialog[open]')) buyut(false) })
  $('c-yakin').onclick = () => { yakina(); $('c-yakin').hidden = true }; $('c-tam').onclick = () => { hrt?.hepsi(); $('c-tam').hidden = true; $('c-yakin').hidden = false }; $('c-tekrar').onclick = haritaAc
  const acik1 = new Set, ANA = ['olay', 'isi', 'yel']
  function liste(canlan) {
    const L = $('c-liste2'); if (kip === 'deprem') return depListe(); $('c-baslik').textContent = kip === 'olay' ? 'Şu an yaşananlar' : KIP[kip][3]
    if (kip === 'olay') {
      const g = Object.keys(OLAY).map(o => [o, T.filter(x => x.o === o).sort((a, b) => !!b.yeni - !!a.yeni || km(a) - km(b))]).filter(x => x[1].length); L.className = 'colay'; $('c-hepsi').hidden = true
      L.replaceChildren(...g.length ? g.map(([o, y]) => el('li', {}, resim(y[0]), el('div', {}, d('b', '', OLAY[o][0]), el('p', {}, ...(acik1.has(o) ? y : y.slice(0, 3)).map(x => el('button', { type: 'button', onclick: () => secil(x, true) }, x.ad, x.yeni ? d('i', '', 'yeni başladı') : '')), y.length > 3 && !acik1.has(o) ? el('button', { type: 'button', className: 'cart', onclick: () => { acik1.add(o); liste() } }, `${y.length - 3} yer daha`) : '')))) : [el('li', {}, d('p', '', 'Şu an hiçbir yerde yağış ya da sis yok.'))])
    } else {
      const f = KIP[kip][1], yn = KIP[kip][2], y = T.filter(x => f(x) != null).sort((a, b) => yn * (f(b) - f(a)) || km(a) - km(b)); L.className = 'csira'; $('c-hepsi').hidden = y.length < 6; $('c-hepsi').textContent = hepsi ? 'Kısalt' : `Tümünü göster (${y.length})`; if (!y.length) return L.replaceChildren(el('li', {}, d('p', '', kip === 'kar' ? 'Şu an yerde kar görünmüyor.' : 'Bu bilgi şu an alınamadı.')))
      L.replaceChildren(...y.slice(0, hepsi ? 999 : 5).map(x => { const c = el('b', { className: 'cdeg' }, ...deger(x), kip === 'yel' ? d('small', '', 'km/sa') : kip === 'bas' ? d('small', '', 'hPa') : ''); c.style.setProperty('--r', boya(x)); return el('li', {}, el('button', { type: 'button', onclick: () => secil(x, true) }, resim(x), el('span', {}, d('b', '', x.ad), d('small', '', (x.o ? OLAY[x.o][0] : x.gok[0]) + (x.model ? '' : ', ölçüm'))), c)) }))
    } if (canlan) [...L.children].slice(0, 9).forEach((e, i) => belir(e, 10, i * 28))
  }
  function depListe() { // en yeni önce
    const L = $('c-liste2'), y = dep ?? []; $('c-baslik').textContent = dep ? `Son 24 saatte ${y.length} deprem` : 'Depremler alınıyor'; L.className = 'csira'; $('c-hepsi').hidden = y.length < 6; $('c-hepsi').textContent = hepsi ? 'Kısalt' : `Tümünü göster (${y.length})`
    L.replaceChildren(...y.slice(0, hepsi ? 999 : 5).map(q => { const c = d('b', 'cdeg', buy(q.m)); c.style.setProperty('--r', q.m >= 4 ? '#ff9f7a' : q.m >= 3 ? '#ffd873' : '#dfe7ee'); return el('li', {}, el('button', { type: 'button', className: 'cdepb', onclick: () => { depSec = q; kart(); hrt?.git(q.b, q.e, 7); $('c-kap').scrollIntoView({ block: 'center', behavior: yavas ? 'auto' : 'smooth' }) } }, el('span', {}, d('b', '', q.ad), d('small', '', `${once(q.t)}, ${Math.round(q.d)} km derinde`)), c)) }))
  }
  function digerAc() { kagitAc('<h2>Haritada ne görünsün?</h2>'); $('kagitic').append(el('div', { className: 'katlar' }, ...Object.entries(DIGER).map(([k, a]) => { const b = el('button', { type: 'button', onclick: () => { kagitKapat(); kipSec(k) } }, d('b', '', KIP[k][0]), d('small', '', a)); b.setAttribute('aria-pressed', k === kip); return b }))) }
  async function kipSec(k) { const eski = kip; kipKur(k); if (eski === 'deprem' || k === 'deprem') { depSec = null; kart() } if (k !== 'deprem') return; try { await depAl() } catch (e) { console.error(e); if (kip === 'deprem') { $('c-baslik').textContent = 'Depremler şu an alınamadı'; $('c-kart').replaceChildren(d('p', '', 'Biraz sonra yeniden denenebilir.')) } return } if (kip === 'deprem') { isaretler(); liste(true); kart(); hrt?.hepsi() } }
  function kipKur(k) { kip = k; hepsi = false; for (const c of $('c-kip').querySelectorAll('button')) c.setAttribute('aria-pressed', c.dataset.k === (ANA.includes(k) ? k : 'diger')); $('c-kip').querySelector('[data-k=diger]').textContent = ANA.includes(k) ? 'Diğer' : KIP[k][0]; kayan($('c-kip')); const b = $('c-kip').querySelector('[aria-pressed=true]'); $('c-kip').scrollTo({ left: b.offsetLeft - ($('c-kip').clientWidth - b.offsetWidth) / 2, behavior: yavas ? 'auto' : 'smooth' }); isaretler(true); liste(true) }
  function kipler() { $('c-kip').replaceChildren(...Object.entries(KIP).filter(([k]) => ANA.includes(k)).map(([k, [a]]) => { const b = el('button', { type: 'button', textContent: a, onclick: () => kip === k || kipSec(k) }); b.dataset.k = k; b.setAttribute('aria-pressed', k === kip); return b }), (() => { const b = el('button', { type: 'button', textContent: 'Diğer', onclick: digerAc }); b.dataset.k = 'diger'; b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-haspopup', 'dialog'); return b })()); kayan($('c-kip')) }
  $('c-hepsi').onclick = () => { hepsi = !hepsi; liste() };
  async function bekle() { // ölçüm gelene kadar harita ve yerler görünür
    $('c-ic').hidden = false; $('c-ic').classList.add('yukle'); $('c-ic').classList.remove('yok'); $('c-alt').textContent = 'Ölçümler alınıyor'
    haritaAc()
  }
  let suren = null
  const yenile = () => suren ??= yenileIc().finally(() => { suren = null })
  async function yenileIc() {
    if ((l = taze(l)).length) { birlestir(); await ciz() } else { cizildi = false; bekle() } const ek = eklerAl()
    const once = son; try { await al() } catch (e) { console.error(e); if (l.length) return; await ek; if (T.length) return ciz(); $('c-ic').classList.add('yok'); $('c-alt').textContent = 'Ölçümler şu an alınamadı'; return } // ölçüm yoksa harita hesaplanan değerlerle açılır
    birlestir(); if (son !== once || !cizildi) await ciz(); ek.then(() => ciz())
  }
  $('c-yeniden').onclick = () => yenile()
  async function ciz() {
    const say = Object.keys(OLAY).filter(o => o !== 'dindi').map(o => [o, T.filter(x => x.o === o).length]).filter(x => x[1]).slice(0, 2), ilk = !cizildi
    $('c-alt').textContent = say.length ? say.map(([o, n]) => `${n} yerde ${OLAY[o][0].toLocaleLowerCase('tr')}`).join(', ') : 'Şu an yağış görünmüyor'; $('c-ic').hidden = false; $('c-ic').classList.remove('yukle', 'yok');
    $('c-say').textContent = !l.length ? 'Ölçümler şu an alınamadı, hesaplanan değerler gösteriliyor.' : `${l.length} havalimanının ölçümü${T.length > l.length ? ` ve ${T.length - l.length} yerin hesaplanan değeri` : ''}. Son ölçüm ${saat(Math.max(...l.map(x => x.z)))}.`
    sec = elle && (T.find(x => x.kod === sec.kod) ?? (sec.nokta ? sec : null)) || yakin(); if (ilk) kipler(); isaretler(ilk); kart(); liste(); H?.olay(); if (ilk) { [...$('c-ic').children].forEach((e, i) => belir(e, 12, i * 45)) } cizildi = true
  }
  let en = 0; new ResizeObserver(() => { if (cizildi && kap.clientWidth && kap.clientWidth !== en) { en = kap.clientWidth; haritaAc(); kayan($('c-kip')); const g = sec && gunler.get(sec.kod); if (g) gunCiz(g.l) } }).observe(kap)
  async function mektuplar() {
    const S = globalThis.SAHTE; let m; try { m = S?.mektup ?? await getir('data/mektuplar.json') } catch { m = [] }
    const adres = S?.mektup ? 'ornek@example.com' : ADRES; $('c-mektup').hidden = !m.length && !adres; if ($('c-mektup').hidden) return
    $('c-liste').replaceChildren(...m.slice(0, 5).map(x => el('li', {}, d('blockquote', '', x.m), d('small', '', [x.ad, x.y, x.t].filter(Boolean).join(', '))))); $('c-yaz').hidden = !adres
    $('c-yaz').href = `mailto:${adres}?subject=${encodeURIComponent('Pencereden mektup')}&body=${encodeURIComponent('Penceremden görünen:\n\n\nSitede görünecek ad ya da takma ad:\nYer (il, ilçe ya da köy):\n\nBu mektubun yukarıdaki ad ve yerle Havadar’da yayınlanmasını kabul ediyorum.')}`
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('s-canli').hidden) yenile() })
  return { hava() { H?.oneriCiz(); hrt?.temaBak(); const k = yer().enlem + ',' + yer().boylam; if (k !== yerK && cizildi && l.length) { elle = false; sec = yakin(); kart(); hrt?.secim(sec, sirala()); hrt?.git(yer().boylam, yer().enlem, 6) } yerK = k }, ac() { if (H) { kayan($('h-yuz')); H.ac() } clearInterval(zam); zam = setInterval(() => { if (!document.hidden && !$('s-canli').hidden) yenile() }, 3e5); mektuplar(); hrt?.temaBak(); yerK = yer().enlem + ',' + yer().boylam; if (!elle && cizildi && l.length) { sec = yakin(); isaretler(); kart() } return yenile() } }
}
