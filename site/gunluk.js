// Pencere günlüğü yalnız bu cihazda durur
import { oku, yaz } from './ortak.js'
const AZAMI = 92 // yaklaşık üç ay
export const gunluk = () => oku('gunluk', []).filter(x => /^\d{4}-\d\d-\d\d$/.test(x?.g) && /^data:image\/(jpeg|webp|png);base64,[\w+/=]+$/.test(x.r))
export function gunlukYaz(x) { const l = [...gunluk().filter(y => y.g !== x.g), x].sort((a, b) => a.g.localeCompare(b.g)).slice(-AZAMI); yaz('gunluk', l) }
export const gunlukSil = () => { try { localStorage.removeItem('gunluk') } catch { } }
export function ayOzeti(l) { // tek cümle: o ay kaç gün, en sıcak ve kaç yağışlı gün
  const e = Math.max(...l.map(x => x.e)), y = l.filter(x => x.y).length; return `${l.length} gün. En sıcak gün ${e}°${y ? `, ${y} gün yağışlı` : ', yağış yok'}.`
}
