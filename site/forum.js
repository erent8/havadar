// Forum: üyeliksiz konu ve cevaplar. Sunucu bilgisi penceremden.js'teki AYAR'dan gelir, kurallar veri/firestore.rules'ta
import { $, oku, yaz } from './ortak.js'
import { AYAR, kok, ist, kimlik, yazB, uygun, once, TUR, simge, paylasimlar } from './penceremden.js'
export const KAT = { hava: 'Hava olayları', sehir: 'Şehirler', soru: 'Sorular', oneri: 'Öneriler' }
const ornek = () => globalThis.SAHTE?.forum, temiz = (s, n) => String(s ?? '').replace(/[^\S\n]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, n), S = 'https://firestore.googleapis.com/v1/', kova = d => Math.floor(Date.now() / (d * 6e4))
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c.filter(x => x != null && x !== '')); return e }, d = (t, c, m) => el(t, { className: c, textContent: m })
const metinU = (b, n, m = '') => uygun(b) && uygun(n) && uygun(m), cevir = x => { const f = x.fields, s = k => f[k]?.stringValue ?? ''; return { id: x.name.split('/').pop(), k: s('k'), b: s('b'), m: s('m'), a: s('a'), y: s('y'), n: +(f.n?.integerValue ?? 0), z: Date.parse(f.z?.timestampValue), son: Date.parse(f.son?.timestampValue ?? f.z?.timestampValue) } }
const gizli = () => oku('gizli', [])
/* ---------- veri ---------- */
let konuD = null, konuZ = 0
async function konular(taze) {
  if (!taze && konuD && Date.now() - konuZ < 6e4) return konuD; let l
  if (ornek()) l = ornek().map(x => ({ ...x, n: x.c.length, son: x.c.at(-1)?.z ?? x.z }))
  else l = (await ist(`${S}${kok()}:runQuery`, { structuredQuery: { from: [{ collectionId: 'konu' }], orderBy: [{ field: { fieldPath: 'son' }, direction: 'DESCENDING' }], limit: 40 } })).filter(x => x.document).map(x => cevir(x.document))
  konuD = l.filter(x => KAT[x.k] && !gizli().includes(x.id) && metinU(x.b, x.m, x.a)).sort((a, b) => b.son - a.son); konuZ = Date.now(); return konuD
}
async function cevaplar(id) {
  const l = ornek() ? ornek().find(x => x.id === id).c : (await ist(`${S}${kok()}/konu/${id}:runQuery`, { structuredQuery: { from: [{ collectionId: 'cevap' }], orderBy: [{ field: { fieldPath: 'z' }, direction: 'ASCENDING' }], limit: 100 } })).filter(x => x.document).map(x => cevir(x.document))
  return l.filter(x => !gizli().includes(x.id) && metinU(x.m, x.a))
}
const say = f => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, { stringValue: v }]))
async function konuYaz(x) {
  if (ornek()) { const id = 'k' + Date.now(); ornek().unshift({ ...x, id, z: Date.now(), c: [] }); return id }
  const k = await kimlik(), id = `${k.id}_${kova(10)}`, w = yazB('konu/' + id, { ...say(x), n: { integerValue: 0 } }, 'z'); w.updateTransforms.push({ fieldPath: 'son', setToServerValue: 'REQUEST_TIME' }); await ist(`${S}${kok()}:commit`, { writes: [w] }, k.jeton); return id
}
async function cevapYaz(kid, x) { // cevap ile konunun sayacı aynı anda yazılır
  if (ornek()) return void ornek().find(k => k.id === kid).c.push({ ...x, id: 'c' + Date.now(), z: Date.now() })
  const k = await kimlik(), ad = `konu/${kid}`; await ist(`${S}${kok()}:commit`, { writes: [yazB(`${ad}/cevap/${k.id}_${kova(1)}`, say(x), 'z'), { transform: { document: `${kok()}/${ad}`, fieldTransforms: [{ fieldPath: 'n', increment: { integerValue: 1 } }, { fieldPath: 'son', setToServerValue: 'REQUEST_TIME' }] }, currentDocument: { exists: true } }] }, k.jeton)
}
async function sikayet(id) { yaz('gizli', [...gizli(), id].slice(-200)); konuD = null; if (AYAR) { const k = await kimlik(); await ist(`${S}${kok()}:commit`, { writes: [yazB(`sikayet/${k.id}_${id}`.slice(0, 200), { p: { stringValue: id } }, 'z')] }, k.jeton).catch(() => { }) } }
/* ---------- ekran ---------- */
export function kur({ kagitAc, kagitKapat, belir, bildir, yer, git, gece, kayan }) {
  let kat = '', no = 0
  const kunye = x => [x.a || 'Adsız', x.y, once(x.z)].filter(Boolean).join(', ')
  const sikayetD = (id, son) => el('button', { type: 'button', className: 'sikayet', textContent: 'Şikâyet et', onclick: async () => { await sikayet(id); bildir('Teşekkürler. Bu yazı artık bu cihazda görünmüyor.'); son() } })
  const kapali = m => d('p', 'fbos', m)
  function gonderD(ad, oku1, is) { // boş, kaba ya da bağlantılı yazı gitmez; hata olursa yazı silinmez
    const s = d('p', 'fnot', ''), b = el('button', { type: 'submit', className: 'dugme', textContent: ad }); s.setAttribute('role', 'status')
    return [s, b, async e => { e.preventDefault(); const x = oku1(); if (typeof x === 'string') return s.textContent = x; if (!metinU(x.b ?? '', x.m, x.a)) return s.textContent = 'Bu yazı paylaşılamıyor. Bağlantı, telefon ve kaba söz kabul edilmiyor.'; b.disabled = true; yaz('adim', x.a); try { await is(x) } catch (h) { console.error(h); s.textContent = h.message === '403' || h.message === '409' ? 'Art arda gönderim sınırı var. Birkaç dakika sonra yeniden denenebilir.' : 'Şu an gönderilemedi. Biraz sonra yeniden denenebilir.' } b.disabled = false }]
  }
  const alan = (ad, g) => el('label', { className: 'alan' }, ad, g), adG = () => el('input', { type: 'text', maxLength: 16, value: oku('adim', ''), placeholder: 'Boş kalırsa Adsız yazar', autocomplete: 'off' })
  function yeni() {
    kagitAc('<h2>Yeni konu</h2>'); let k = kat || 'hava'; const s = el('div', { className: 'fkat' }, ...Object.entries(KAT).map(([i, a]) => { const b = el('button', { type: 'button', textContent: a, onclick: () => { k = i; for (const c of s.children) c.setAttribute('aria-pressed', c === b) } }); b.setAttribute('aria-pressed', i === k); return b }))
    const b = el('input', { type: 'text', maxLength: 80, autocomplete: 'off', placeholder: 'Kar bu hafta sahile iner mi?' }), m = el('textarea', { maxLength: 600, rows: 4 }), a = adG()
    const [durum, dg, is] = gonderD('Konuyu aç', () => temiz(b.value, 80).length < 4 ? 'Başlık çok kısa.' : { k, b: temiz(b.value, 80), m: temiz(m.value, 600), a: temiz(a.value, 16), y: yer().ad }, async x => { const id = await konuYaz(x); kat = ''; await ciz(true); kagitKapat(); setTimeout(() => ac1(id), 330) })
    $('kagitic').append(el('form', { className: 'fform', onsubmit: is }, s, alan('Başlık', b), alan('Yazı', m), alan('Takma ad', a), durum, dg, d('small', 'fince', `Konu ${yer().ad} adıyla ve herkese açık görünür.`)))
  }
  async function ac1(id) {
    const x = (await konular()).find(k => k.id === id); if (!x) return; kagitAc(''); const liste = el('ul', { className: 'fcevap' }), yenile = async () => {
      let l; try { l = await cevaplar(id) } catch (e) { console.error(e); return liste.replaceChildren(el('li', {}, kapali('Cevaplar şu an alınamadı.'))) }
      liste.replaceChildren(...l.length ? l.map(c => el('li', {}, d('p', '', c.m), el('div', {}, d('small', '', kunye(c)), sikayetD(c.id, yenile)))) : [el('li', {}, kapali('Henüz cevap yok.'))])
    }, m = el('textarea', { maxLength: 400, rows: 2, placeholder: 'Cevap yaz' }), a = adG(); m.setAttribute('aria-label', 'Cevap')
    const [durum, dg, is] = gonderD('Cevapla', () => !temiz(m.value, 400) ? 'Cevap boş.' : { m: temiz(m.value, 400), a: temiz(a.value, 16), y: yer().ad }, async c => { await cevapYaz(id, c); m.value = ''; await yenile(); ciz(true) })
    $('kagitic').append(d('small', 'fetiket', KAT[x.k]), d('h2', '', x.b), ...x.m ? [d('p', 'fyazi', x.m)] : [], el('div', { className: 'fkunye' }, d('small', '', kunye(x)), sikayetD(id, () => { kagitKapat(); ciz(true) })), liste, el('form', { className: 'fform', onsubmit: is }, m, alan('Takma ad', a), durum, dg)); yenile()
  }
  async function ciz(taze) {
    const n = ++no, k = $('f-kat'); k.replaceChildren(...[['', 'Hepsi'], ...Object.entries(KAT)].map(([i, a]) => { const b = el('button', { type: 'button', textContent: a, onclick: () => { kat = i; ciz() } }); b.setAttribute('aria-pressed', i === kat); return b })); kayan(k)
    let l; try { l = await konular(taze) } catch (e) { console.error(e); if (n === no) $('f-liste').replaceChildren(el('li', { className: 'kart' }, kapali('Forum şu an açılamadı. Biraz sonra yeniden denenebilir.'))); return } if (n !== no) return
    l = l.filter(x => !kat || x.k === kat); $('f-liste').replaceChildren(...l.length ? l.map(x => el('li', {}, el('button', { type: 'button', className: 'kart fkonu', onclick: () => ac1(x.id) }, d('small', 'fetiket', KAT[x.k]), d('b', '', x.b), ...x.m ? [d('span', 'fon', x.m)] : [], el('span', { className: 'falt' }, d('small', '', kunye(x)), d('em', '', x.n ? `${x.n} cevap` : 'Cevap bekliyor'))))) : [el('li', { className: 'kart' }, kapali('Bu bölümde henüz konu yok.'))]);[...$('f-liste').children].forEach((e, i) => belir(e, 10, Math.min(i, 6) * 28))
  }
  async function halk() { // pencerelerden gelen bildirimler yana kayan kısa bir şeritte
    let l; try { l = (await paylasimlar()).slice(0, 12) } catch { return } $('f-halk').hidden = !l.length
    $('f-serit').replaceChildren(...l.map(x => el('button', { type: 'button', onclick: () => git({ ad: x.y, enlem: x.e, boylam: x.b }) }, el('img', { src: simge(x.t, gece()), alt: '' }), d('b', '', x.y), d('span', '', x.m || TUR[x.t][0]), d('small', '', once(x.z)))))
  }
  $('f-yeni').onclick = yeni; return { ac() { halk(); return ciz() } }
}
