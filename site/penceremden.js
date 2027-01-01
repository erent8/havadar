// Penceremden: insanlar bulundukları yerde gördükleri havayı bildirir. Üyelik yok, paylaşımlar 3 saat görünür.
// AYAR boşken bölüm hiç görünmez. Kurallar veri/firestore.rules dosyasında ayrıca sunucuda denetlenir.
import { oku, yaz, uzaklik } from './ortak.js'
import { temizMi } from './suzgec.js'
// YAYIN KİLİDİ: 5651 ek 4/7 ve 10.10.2026 tarihli yönetmelik (15 yaş, e-Devlet doğrulaması) netleşmeden yayında açılmaz
export const YEREL = ['localhost', '127.0.0.1'].includes(globalThis.location?.hostname)
export const AYAR = YEREL && await import('./ayar-yerel.js').then(x => x.AYAR, () => null) // sunucu bilgisi yalnız bu bilgisayarda durur, depoya girmez
const SURE = 3 * 36e5, ARALIK = 10 * 6e4, ornek = () => globalThis.SAHTE?.paylasim
export const acik = () => !!(YEREL && oku('forumdene', 0) && (AYAR || ornek())) // denemek için: localStorage.forumdene = 1
export const TUR = { acik: ['Gökyüzü açık', 'gunes'], kapali: ['Hava kapalı', 'bulut'], yagmur: ['Yağmur yağıyor', 'yagmur'], kuvvetli: ['Çok yağıyor', 'kuvvetli'], kar: ['Kar yağıyor', 'kar'], tuttu: ['Kar tutuyor', 'kar'], sis: ['Sis var', 'sis'], firtina: ['Gök gürlüyor', 'firtina'] }
export const simge = (t, gece) => `gorsel/ikon/${t === 'acik' && gece ? 'ay' : TUR[t][1]}.webp`
export const uygun = temizMi // hem gönderirken hem gösterirken bakılır
export const once = z => { const d = Math.max(0, Math.round((Date.now() - z) / 6e4)); return d < 1 ? 'az önce' : d < 60 ? `${d} dakika önce` : d < 1440 ? `${Math.floor(d / 60)} saat önce` : `${Math.floor(d / 1440)} gün önce` }
/* ---------- sunucu: Firestore ---------- */
export const kok = () => `projects/${AYAR.proje}/databases/(default)/documents`
export const ist = async (u, b, jeton) => { const r = await fetch(u + '?key=' + AYAR.anahtar, { method: 'POST', headers: { 'content-type': 'application/json', ...jeton ? { authorization: 'Bearer ' + jeton } : {} }, body: JSON.stringify(b), signal: AbortSignal.timeout(12000) }); if (!r.ok) throw Error(r.status); return r.json() }
let kim = null
export async function kimlik() { // adsız cihaz kimliği: ad ya da e-posta istenmez, yalnız art arda gönderimi sınırlar
  if (kim && kim.son > Date.now()) return kim; const y = oku('cihaz', null)
  if (y) try { const r = await fetch('https://securetoken.googleapis.com/v1/token?key=' + AYAR.anahtar, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: y }) }); if (r.ok) { const j = await r.json(); yaz('cihaz', j.refresh_token); return kim = { id: j.user_id, jeton: j.id_token, son: Date.now() + 3e6 } } } catch { }
  const j = await ist('https://identitytoolkit.googleapis.com/v1/accounts:signUp', { returnSecureToken: true }); yaz('cihaz', j.refreshToken); return kim = { id: j.localId, jeton: j.idToken, son: Date.now() + 3e6 }
}
export const yazB = (ad, f, zaman) => ({ update: { name: `${kok()}/${ad}`, fields: f }, updateTransforms: [{ fieldPath: zaman, setToServerValue: 'REQUEST_TIME' }], currentDocument: { exists: false } })
let son = 0, l = []
export async function paylasimlar() { // son 3 saat, 2 dakikada bir yenilenir
  if (Date.now() - son < 12e4) return l; let y
  if (ornek()) y = ornek()
  else if (AYAR) { const r = await ist(`https://firestore.googleapis.com/v1/${kok()}:runQuery`, { structuredQuery: { from: [{ collectionId: 'paylasim' }], where: { fieldFilter: { field: { fieldPath: 'z' }, op: 'GREATER_THAN', value: { timestampValue: new Date(Date.now() - SURE).toISOString() } } }, orderBy: [{ field: { fieldPath: 'z' }, direction: 'DESCENDING' }], limit: 60 } }); y = r.filter(x => x.document).map(({ document: d }) => { const f = d.fields; return { id: d.name.split('/').pop(), t: f.t?.stringValue, m: f.m?.stringValue ?? '', y: f.y?.stringValue ?? '', e: +(f.e?.doubleValue ?? f.e?.integerValue), b: +(f.b?.doubleValue ?? f.b?.integerValue), z: Date.parse(f.z?.timestampValue) } }) }
  else y = []
  const g = oku('gizli', []); l = y.filter(x => TUR[x.t] && Date.now() - x.z < SURE && !g.includes(x.id)).map(x => ({ ...x, m: uygun(x.m) ? x.m.slice(0, 80) : '' })).sort((a, b) => b.z - a.z); son = Date.now(); return l
}
export const yakin = (p, k) => p.filter(x => uzaklik(x.e, x.b, k.enlem, k.boylam) < 25)
export function ozet(p) { // en çok bildirilen hava; eşitlikte en yenisi
  const s = {}; for (const x of p) (s[x.t] ??= []).push(x); const e = Object.values(s).sort((a, b) => b.length - a.length || b[0].z - a[0].z)[0]; return e && { t: e[0].t, n: e.length, z: e[0].z }
}
export const bekleme = () => Math.max(0, Math.ceil((oku('sonbildir', 0) + ARALIK - Date.now()) / 6e4))
export async function gonder(yer, t, m) {
  const x = { t, m: m.trim().slice(0, 80), y: yer.ad, e: Math.round(yer.enlem * 10) / 10, b: Math.round(yer.boylam * 10) / 10 } // tam konum gönderilmez
  let id = 'ben' + Date.now(); if (ornek()) ornek().unshift({ ...x, id, z: Date.now() })
  else { const k = await kimlik(); id = `${k.id}_${Math.floor(Date.now() / ARALIK)}`; await ist(`https://firestore.googleapis.com/v1/${kok()}:commit`, { writes: [yazB('paylasim/' + id, { t: { stringValue: x.t }, m: { stringValue: x.m }, y: { stringValue: x.y }, e: { doubleValue: x.e }, b: { doubleValue: x.b } }, 'z')] }, k.jeton) }
  yaz('sonbildir', Date.now()); l = [{ ...x, id, z: Date.now(), ben: 1 }, ...l]
}
export async function sikayet(id) { // o cihazda hemen gizlenir, listeye bakan kişiye iletilir
  yaz('gizli', [...oku('gizli', []), id].slice(-200)); l = l.filter(x => x.id !== id); if (AYAR) { const k = await kimlik(); await ist(`https://firestore.googleapis.com/v1/${kok()}:commit`, { writes: [yazB(`sikayet/${k.id}_${id}`, { p: { stringValue: id } }, 'z')] }, k.jeton).catch(() => { }) }
}
