// İki bölümün paylaştığı küçük yardımcılar
export const $ = id => document.getElementById(id)
export const kac = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
export async function getir(u, sure = 20000) { const r = await fetch(u, { signal: AbortSignal.timeout(sure) }); if (!r.ok) throw Error(r.status); return r.json() }
export function uzaklik(a, b, c, d) {
  const k = Math.PI / 180, x = Math.sin((c - a) * k / 2) ** 2 + Math.cos(a * k) * Math.cos(c * k) * Math.sin((d - b) * k / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(x))
}
export const oku = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) ?? v } catch { return v } }
export const yaz = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { } }
