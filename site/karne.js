// Son 7 günün özeti ve şehirlerin güven sıralaması
import { $, kac, oku, yaz } from './ortak.js'
import { nf, gunAdi } from './hava.js'

/* ---------- geçen hafta tahmin tuttu mu? ----------
   Kurallar veri/hesapla.py ile aynıdır: 09.00-18.00 arası en yüksek sıcaklıkta en fazla 2° fark ve yağış var/yok bilgisinin doğru olması. */
const GUN = 864e5, SAAT = 36e5, YAGIS = /RA|DZ|SN|SG|PL|GR|GS|UP/, gunu = m => new Date(m).toISOString().slice(0, 10)
export function olcumGunleri(csv) {
  const saat = {}, yag = {}
  for (const s of csv.trim().split('\n').slice(1)) {
    const [, t, c, w] = s.trim().split(','), m = Date.parse(t.replace(' ', 'T') + 'Z') + 3 * SAAT; if (!m) continue
    const g = gunu(m), sa = new Date(m).getUTCHours(), d = parseFloat(c), y = Math.round(m / SAAT) * SAAT, f = Math.abs(m - y), ys = new Date(y).getUTCHours()
    if (d >= -45 && d <= 52 && ys >= 9 && ys <= 18) { const k = (saat[gunu(y)] ??= {}); if (!k[ys] || f < k[ys].f) k[ys] = { d, f } }
    if (sa >= 9 && sa < 18) { const k = (yag[g] ??= { n: 0, v: false }); k.n++; if (YAGIS.test((w ?? '').replace(/\bVC\w+/g, ''))) k.v = true }
  }
  return Object.fromEntries(Object.entries(saat).filter(([g, k]) => Object.keys(k).length >= 8 && yag[g]?.n >= 8).map(([g, k]) => [g, { saatler: Object.keys(k).map(Number), b: Math.max(...Object.values(k).map(x => x.d)), y: yag[g].v }]))
}
export function karsilastir(olcum, H, bugun) {
  const l = []
  for (let i = 7; i > 0; i--) {
    const g = gunu(Date.parse(bugun) - i * GUN), o = olcum[g], s = H.time.indexOf(g + 'T00:00'); if (!o || s < 0) continue
    const t = o.saatler.map(k => H.temperature_2m_previous_day1[s + k]).filter(v => v != null), y = H.precipitation_previous_day1.slice(s + 10, s + 19).filter(v => v != null); if (t.length < 8 || y.length < 9) continue
    const b = Math.max(...t), yy = y.reduce((a, v) => a + v, 0) >= 1; l.push({ g, tb: b, ty: yy, ob: o.b, oy: o.y, tuttu: Math.abs(b - o.b) <= 2 && yy === o.y })
  }
  return l
}
const MODEL = { ecmwf: 'ecmwf_ifs025', gfs: 'gfs_seamless', icon: 'icon_seamless' }
let no = 0
export const haftaKapat = () => { no++; $('gecenhafta').hidden = true }
export async function haftaOzeti(v) {
  const n = ++no; if (!v.guven) return
  const bugun = gunu(Date.now() + 3 * SAAT), ad = `hafta:${v.kod}`, sakli = oku(ad, null)
  try {
    let l = sakli?.bugun === bugun ? sakli.l : null
    if (!l) {
      const m = Object.keys(MODEL).filter(k => v.guven[k][0] != null).sort((a, b) => v.guven[b][0] - v.guven[a][0])[0]; if (!m) return
      const a = new Date(Date.parse(bugun) - 8 * GUN), b = new Date(Date.parse(bugun) + GUN), p = new URLSearchParams({ station: v.kod, year1: a.getUTCFullYear(), month1: a.getUTCMonth() + 1, day1: a.getUTCDate(), year2: b.getUTCFullYear(), month2: b.getUTCMonth() + 1, day2: b.getUTCDate(), tz: 'Etc/UTC', format: 'onlycomma', latlon: 'no', missing: 'null', trace: 'null' })
      for (const [k, d] of [['data', 'tmpc'], ['data', 'wxcodes'], ['report_type', 3], ['report_type', 4]]) p.append(k, d)
      // Ölçüm kaynağı bazen ilk bağlantıda yanıt vermiyor, kısa sürede kesip yeniden denemek işe yarıyor
      const al = (u, tur, hak = 3) => fetch(u, { signal: AbortSignal.timeout(8000) }).then(r => { if (!r.ok) throw Error(r.status); return r[tur]() }).catch(e => { if (hak > 1) return al(u, tur, hak - 1); throw e })
      const [csv, t] = await Promise.all([al('https://mesonet.agron.iastate.edu/cgi-bin/request/asos.py?' + p, 'text'), al('https://previous-runs-api.open-meteo.com/v1/forecast?' + new URLSearchParams({ latitude: v.enlem, longitude: v.boylam, elevation: v.yukseklik, hourly: 'temperature_2m_previous_day1,precipitation_previous_day1', models: MODEL[m], past_days: 8, forecast_days: 1, timezone: 'Europe/Istanbul' }), 'json')])
      l = karsilastir(olcumGunleri(csv), t.hourly, bugun); yaz(ad, { bugun, l })
    }
    if (n !== no || l.length < 4) return
    const t = l.filter(x => x.tuttu).length, yag = y => y ? 'yağışlı' : 'yağışsız'
    $('gecenbaslik').textContent = `Son ${l.length} günün ${t} tanesinde tahmin tuttu`
    $('gecengunler').innerHTML = l.map(x => `<li class="${x.tuttu ? 'tuttu' : ''}"><span>${gunAdi(x.g, 'short')}</span><b aria-hidden="true">${x.tuttu ? '✓' : '✕'}</b><span class="gizli">${x.tuttu ? 'tuttu' : 'tutmadı'}</span></li>`).join('')
    $('gecentablo').innerHTML = `<table><thead><tr><th scope="col">Gün</th><th scope="col">Tahmin</th><th scope="col">Ölçüm</th></tr></thead><tbody>${l.map(x => `<tr><th scope="row">${gunAdi(x.g)}</th><td>${nf(x.tb, 1)}°, ${yag(x.ty)}</td><td>${nf(x.ob)}°, ${yag(x.oy)}</td></tr>`).join('')}</tbody></table>`
    $('gecennot').textContent = `Ölçüm: ${v.ad} Havalimanı, 09.00 ile 18.00 arası. Ölçümler tam dereceye yuvarlanmıştır.`; $('gecenhafta').hidden = false
  } catch (e) { console.warn('hafta özeti alınamadı', e) }
}

/* ---------- şehirlerin güven sıralaması ---------- */
const X = b => (b - 25.6) * Math.cos(39 * Math.PI / 180) * 50, Y = e => (42.3 - e) * 50
const basamak = v => v >= 80 ? 3 : v >= 75 ? 2 : 1
let hepsi = false, secili = null, sinir = null
export async function siralamaCiz(istasyonlar, kod, yolAl) {
  const l = istasyonlar.filter(s => s.guven?.[0] != null).sort((a, b) => b.guven[0] - a.guven[0] || a.ad.localeCompare(b.ad, 'tr')); if (!l.length) return
  // Eşit yüzdeler aynı sırayı paylaşır
  l.forEach((s, i) => s.no = i && l[i - 1].guven[0] === s.guven[0] ? l[i - 1].no : i + 1)
  secili = l.some(s => s.kod === secili) ? secili : kod; $('sirakart').hidden = false
  $('siraozet').textContent = `Yarının havasını bilmek en kolay ${l[0].ad}, en zor ${l.at(-1).ad} için.`
  const satir = s => `<li class="${s.kod === kod ? 'ben' : ''}"><span>${s.no}</span><b>${kac(s.ad)}</b><span class="ray" aria-hidden="true"><i style="width:${s.guven[0]}%"></i></span><span>%${nf(s.guven[0])}</span></li>`
  const ciz = () => {
    const ben = l.find(s => s.kod === kod), orta = ben && l.indexOf(ben) > 4 && l.indexOf(ben) < l.length - 5
    $('siraliste').innerHTML = hepsi ? l.map(satir).join('') : l.slice(0, 5).map(satir).join('') + '<li class="ara" aria-hidden="true">⋯</li>' + (orta ? satir(ben) + '<li class="ara" aria-hidden="true">⋯</li>' : '') + l.slice(-5).map(satir).join('')
    $('sirahepsi').textContent = hepsi ? 'Kısa listeyi göster' : `${l.length} yerin tamamını göster`
  }
  $('sirahepsi').onclick = () => { hepsi = !hepsi; ciz() }; ciz()
  try { sinir ??= (await yolAl()).yol } catch { return }
  const olc = Math.min(1.9, Math.max(1, 760 / $('siraharita').clientWidth))
  const yaziSec = () => { const s = l.find(s => s.kod === secili); $('sirasecili').innerHTML = s ? `<b>${kac(s.ad)}:</b> 100 tahminin ${nf(s.guven[0])} tanesi tuttu, ${l.length} yer arasında ${s.no}. sırada.` : 'Haritadaki noktalar havalimanlarını gösterir.' }
  $('siraharita').innerHTML = `<svg viewBox="-4 0 768 330" role="group" aria-label="Havalimanlarına göre tahminin tutma oranı"><path d="${sinir}" fill="var(--kara)" stroke="var(--kart)" stroke-width="1.5"/>${l.map(s => `<g class="snokta" data-k="${s.kod}" tabindex="0" role="button" aria-label="${kac(s.ad)}, yüzde ${s.guven[0]}" transform="translate(${X(s.boylam)} ${Y(s.enlem)}) scale(${olc})"><title>${kac(s.ad)}: %${s.guven[0]}</title><circle r="13" fill="transparent"/><circle class="b${basamak(s.guven[0])}" r="6.5"/></g>`).join('')}</svg>`
  const isaretle = k => { secili = k; for (const g of $('siraharita').querySelectorAll('.snokta')) g.classList.toggle('sec', g.dataset.k === k); yaziSec() }
  const bul = e => { const k = e.target.closest?.('.snokta')?.dataset.k; if (k) isaretle(k) }
  $('siraharita').onclick = $('siraharita').onpointerover = bul; $('siraharita').addEventListener('focusin', bul); isaretle(secili)
}
