// Son 7 günün özeti ve şehirlerin güven sıralaması
import { $, kac, getir } from './ortak.js'
import { nf, gunAdi } from './hava.js'

/* ---------- geçen hafta tahmin tuttu mu? ----------
   Karşılaştırmayı her gece veri/hafta.py yapar, burada yalnız gösterilir. */
let no = 0, hafta = null
export const haftaKapat = () => { no++; $('gecenhafta').hidden = true }
export async function haftaOzeti(v) {
  const n = ++no
  try {
    hafta ??= await getir('data/hafta.json')
    const l = hafta.istasyon[v.kod]; if (n !== no || !l || Date.now() - Date.parse(hafta.bugun) > 3 * 864e5) return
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
