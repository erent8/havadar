// Son tahmin cihazda durur: servis ya da bağlantı yoksa yaşıyla birlikte gösterilir
import { getir, oku, yaz } from './ortak.js'
const SURE = 36 * 36e5
export async function getirSakla(ad, url, depo = { oku, yaz }) { // { h, eski: kaydın zamanı ya da 0 }
  try { const h = await getir(url), l = depo.oku('sonhava', []).filter(x => x.ad !== ad && Date.now() - x.an < SURE); depo.yaz('sonhava', [{ ad, an: Date.now(), h }, ...l].slice(0, 5)); return { h, eski: 0 } }
  catch (e) { const x = depo.oku('sonhava', []).find(x => x.ad === ad); if (!x || Date.now() - x.an > SURE) throw e; return { h: x.h, eski: x.an } }
}
export const yasSoz = an => { const d = Math.round((Date.now() - an) / 6e4); return d < 60 ? `${Math.max(1, d)} dakika` : `${Math.round(d / 60)} saat` }
