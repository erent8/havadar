// Hava sohbeti: Canlı'da şehir adıyla kısa mesajlar. Üyelik yok, mesajlar 24 saat görünür.
// YAYIN KİLİDİ: sohbetAcik yalnız bu bilgisayarda doğru döner (penceremden.js'teki açıklamaya bakın). Yerelde mesajlar tarayıcıda kalır;
// gerçek sunucuyu denemek için localStorage.sohbetsunucu = 1. Sunucu kuralları veri/firestore.rules'ta.
import { $, oku, yaz } from './ortak.js'
import { kok, ist, kimlik, yazB, uygun, YEREL } from './penceremden.js'
import { suz, neden, ayikla, SOZ } from './suzgec.js'
export const sohbetAcik = YEREL
const SINIR = 3, GUN = 864e5, ARA = 1e4, UZUN = 240, S = 'https://firestore.googleapis.com/v1/', SIMGE = ['gunes', 'ay', 'gunesbulut', 'aybulut', 'bulut', 'yagmur', 'kuvvetli', 'kar', 'karma', 'sis', 'firtina']
export const temiz = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n)
export function simgeKodu(k, gunduz) { // Open-Meteo hava kodundan simge
  if (k <= 1) return gunduz ? 'gunes' : 'ay'; if (k === 2) return gunduz ? 'gunesbulut' : 'aybulut'; if (k === 3) return 'bulut'; if (k === 45 || k === 48) return 'sis'; if (k >= 95) return 'firtina'
  if ([71, 73, 75, 77, 85, 86].includes(k)) return 'kar'; if ([56, 57, 66, 67].includes(k)) return 'karma'; return [65, 82].includes(k) ? 'kuvvetli' : 'yagmur'
}
export const gecerli = (x, an = Date.now()) => !!x && typeof x.id === 'string' && !!x.m && !!x.y && Number.isFinite(x.z) && an - x.z < GUN && x.z - an < 6e5 && !((x.n ?? 0) >= SINIR) && !neden(x.m) && !neden(x.y)
export const goster = x => ({ ...x, m: temiz(suz(x.m).m, UZUN), a: uygun(x.a) ? temiz(x.a, 16) : '', y: temiz(suz(x.y).m, 40) }) // süzgeci atlatıp gelen yazıyı gecerli() eler
const CEZA = 6e5, ihlaller = () => oku('sohbetihlal', []).filter(z => Date.now() - z < CEZA), ihlal = () => yaz('sohbetihlal', [...ihlaller(), Date.now()])
const kapaliDk = () => { const i = ihlaller(); return i.length >= 3 ? Math.ceil((i.at(-1) + CEZA - Date.now()) / 6e4) : 0 } // 10 dakikada 3 ihlal, 10 dakika ara
/* ---------- veri: iki kaynak, aynı üç iş ---------- */
const YAD = 'sohbetyerel'
const yerel = {
  kim: async () => { let k = sessionStorage.sohbetkim; if (!k) sessionStorage.sohbetkim = k = 'y' + Math.random().toString(36).slice(2, 10); return k }, // her sekme ayrı kişi sayılır
  al: async () => { let l = oku(YAD, null); if (!l) { l = ORNEK(); yaz(YAD, l) } return l },
  async yolla(x) { const id = `${await this.kim()}_${Math.floor(Date.now() / ARA)}`, l = await this.al(); if (l.some(k => k.id === id)) throw Error('409'); yaz(YAD, [...l, { ...x, id, z: Date.now() }].slice(-200)) },
  sil: async id => yaz(YAD, oku(YAD, []).filter(x => x.id !== id)), bildir: async id => yaz(YAD, oku(YAD, []).map(x => x.id === id ? { ...x, n: (x.n ?? 0) + 1 } : x))
}
const uzak = {
  kim: async () => (await kimlik()).id,
  async al() {
    const r = await ist(`${S}${kok()}:runQuery`, { structuredQuery: { from: [{ collectionId: 'sohbet' }], where: { fieldFilter: { field: { fieldPath: 'z' }, op: 'GREATER_THAN', value: { timestampValue: new Date(Date.now() - GUN).toISOString() } } }, orderBy: [{ field: { fieldPath: 'z' }, direction: 'DESCENDING' }], limit: 60 } })
    return r.filter(x => x.document).map(({ document: { name, fields: f } }) => { const s = k => f[k]?.stringValue ?? ''; return { id: name.split('/').pop(), a: s('a'), y: s('y'), t: s('t'), m: s('m'), d: +(f.d?.integerValue ?? 99), n: +(f.n?.integerValue ?? 0), z: Date.parse(f.z?.timestampValue) } }).reverse()
  },
  async yolla(x) { const k = await kimlik(), y = s => ({ stringValue: s }); await ist(`${S}${kok()}:commit`, { writes: [yazB(`sohbet/${k.id}_${Math.floor(Date.now() / ARA)}`, { a: y(x.a), y: y(x.y), t: y(x.t), m: y(x.m), d: { integerValue: x.d }, n: { integerValue: 0 } }, 'z')] }, k.jeton) },
  async sil(id) { const k = await kimlik(); await ist(`${S}${kok()}:commit`, { writes: [{ delete: `${kok()}/sohbet/${id}` }] }, k.jeton) },
  async bildir(id) { const k = await kimlik(); await ist(`${S}${kok()}:commit`, { writes: [yazB(`sikayet/${k.id}_${id}`.slice(0, 200), { p: { stringValue: id } }, 'z'), { transform: { document: `${kok()}/sohbet/${id}`, fieldTransforms: [{ fieldPath: 'n', increment: { integerValue: 1 } }] }, currentDocument: { exists: true } }] }, k.jeton) } // şikâyet ile sayacı birlikte yazılır
}
const ORNEK = () => [[52, 'Ayşe', 'İzmir', 'ay', 4, 'Burada hava açık, ay çok net görünüyor'], [47, 'Mehmet', 'Erzurum', 'kar', -5, 'Kar başladı, sokaklar beyaz'], [46, 'Mehmet', 'Erzurum', 'kar', -5, 'Sabaha kadar tutar gibi'], [31, 'Zeynep', 'Trabzon', 'yagmur', 8, 'Bizde akşamdan beri yağmur var'], [12, '', 'Ankara', 'bulut', 0, 'Ankara’ya kar gelir mi bu gece?'], [9, 'Ayşe', 'İzmir', 'ay', 4, 'Yılbaşında kar güzel olurdu']].map(([dk, a, y, t, d, m]) => ({ id: `ornek${a || 'x'}_${dk}`, a, y, t, d, m, z: Date.now() - dk * 6e4 }))
/* ---------- ekran ---------- */
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c.filter(x => x != null && x !== '')); return e }, d = (t, c, m) => el(t, { className: c, textContent: m })
const saat = z => new Date(z).toLocaleTimeString('tr', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' }).replace(':', '.'), kisi = x => x.id.split('_')[0]
export function kur({ yer, hava, git, kagitAc, bildir, olaylar, yavas }) {
  const V = oku('sohbetsunucu', 0) ? uzak : yerel, L = $('h-liste'), G = $('h-yazi'); let l = [], ben = '', zam = 0, son = 0, iz = '', gidiyor = false, acik = false, ilk = true, uyz = 0, sln = 0, sonIhlal = ''
  const dipte = () => L.scrollHeight - L.scrollTop - L.clientHeight < 90, dibe = a => L.scrollTo({ top: L.scrollHeight, behavior: a && !yavas ? 'smooth' : 'auto' })
  const oneri = () => { const t = hava().t, h = { yagmur: ['Burada yağmur var', 'Hâlâ yağıyor'], kuvvetli: ['Çok kuvvetli yağıyor', 'Sokaklar su içinde'], kar: ['Burada kar yağıyor', 'Kar tutmaya başladı'], karma: ['Karla karışık yağıyor'], sis: ['Göz gözü görmüyor', 'Sis çöktü'], firtina: ['Gök gürlüyor', 'Şimşek çakıyor'], bulut: ['Hava kapalı', 'Yağacak gibi'] }[t] ?? ['Burada hava açık', 'Gökyüzü çok güzel']; return [...h, 'Orada hava nasıl?'] }
  function oneriCiz() { $('h-oneri').replaceChildren(...oneri().map(m => el('button', { type: 'button', textContent: m, onclick: () => { G.value = m; boyla(); G.focus() } }))) }
  function ciz(yeniVar) {
    const dip = ilk || dipte(), gizli = oku('gizli', []), gk = oku('gizlikisi', []), m = l.filter(x => !gizli.includes(x.id) && !gk.includes(kisi(x))), s = [...m, ...olaylar().map(o => ({ ...o, olay: 1 }))].sort((a, b) => a.z - b.z), yeni = [...m.map(x => x.id), ...s.filter(x => x.olay).map(x => x.m + x.z)].join()
    if (yeni === iz && !yeniVar) return; const eski = new Set(iz.split(',')); iz = yeni
    L.replaceChildren(...s.length ? s.map((x, i) => {
      if (x.olay) return el('li', { className: 'holay' }, el('img', { src: x.g, alt: '' }), d('span', '', x.m), d('time', '', saat(x.z)))
      const o = s[i - 1], benim = kisi(x) === ben, ek = o && !o.olay && kisi(o) === kisi(x) && x.z - o.z < 3e5, t = SIMGE.includes(x.t) ? x.t : 'bulut'
      const e = el('li', { className: `hm${benim ? ' ben' : ''}${ek ? ' ek' : ''}` }, benim ? '' : ek ? d('i', 'hsim', '') : el('i', { className: 'hsim' }, el('img', { src: `gorsel/ikon/${t}.webp`, alt: '' })),
        el('button', { type: 'button', onclick: () => ac1(x, benim) }, ek || benim ? '' : el('span', { className: 'hkim' }, d('b', '', x.a || 'Adsız'), d('small', '', `${x.y}${x.d < 90 ? `, ${x.d}°` : ''}`)), d('span', 'hmet', x.m), d('time', '', saat(x.z)))); if (!ilk && !yavas && !eski.has(x.id)) e.classList.add('yeni'); return e
    }) : [d('li', 'hbos', 'Henüz mesaj yok. İlk mesaj aşağıdaki hazır cümlelerden biri olabilir.')])
    if (dip || m.at(-1) && kisi(m.at(-1)) === ben && !eski.has(m.at(-1).id)) { dibe(!ilk); $('h-yeni').hidden = true } else if (m.some(x => !eski.has(x.id))) $('h-yeni').hidden = false; ilk = false
  }
  function ac1(x, benim) { // mesaja dokununca
    kagitAc(''); const is = (ad, f, c = '') => el('button', { type: 'button', className: c, textContent: ad, onclick: () => { $('kapat').click(); f() } }), kim = x.a || 'Adsız'
    $('kagitic').append(d('h2', '', benim ? 'Mesaj' : kim), d('p', 'halinti', x.m), d('small', '', `${x.y}, ${saat(x.z)}`), el('div', { className: 'hisler' }, ...benim ? [is('Mesajı sil', async () => { try { await V.sil(x.id); l = l.filter(k => k.id !== x.id); ciz(true) } catch (e) { console.error(e); bildir('Mesaj şu an silinemedi.') } })] : [
      is('Cevap yaz', () => { G.value = x.a ? `${x.a}, ` : ''; boyla(); setTimeout(() => G.focus(), 320) }), is(`${x.y} havasına bak`, () => git(x.y)),
      is('Şikâyet et', () => { yaz('gizli', [...oku('gizli', []), x.id].slice(-200)); ciz(true); V.bildir(x.id).catch(console.error); bildir('Teşekkürler. Bu mesaj artık bu cihazda görünmüyor.') }), is('Bu kişinin mesajlarını gizle', () => { yaz('gizlikisi', [...oku('gizlikisi', []), kisi(x)].slice(-200)); ciz(true); bildir(`${kim} adlı kişinin mesajları bu cihazda gizlendi.`) })]))
  }
  function adSor(sonra) {
    kagitAc(`<h2>${sonra ? 'Sohbete katıl' : 'Takma ad'}</h2>`); const a = el('input', { type: 'text', maxLength: 16, value: oku('adim', ''), placeholder: 'Boş kalırsa Adsız yazar', autocomplete: 'off' }), s = d('p', 'ynot', ''); s.setAttribute('role', 'status')
    $('kagitic').append(el('form', { onsubmit: e => { e.preventDefault(); const v = temiz(a.value, 16); if (!uygun(v)) return s.textContent = 'Bu ad kullanılamıyor.'; yaz('adim', v); yaz('sohbetkural', 1); $('kapat').click(); sonra?.() } }, el('label', { className: 'alan' }, 'Takma ad', a), s, el('button', { type: 'submit', className: 'dugme', textContent: sonra ? 'Katıl ve gönder' : 'Kaydet' })),
      d('small', 'fince', `Mesajlar ${yer().ad} adıyla herkese açık görünür ve 24 saat sonra listeden kalkar. Kaba sözler yazarken silinir. Kaba söz, tehdit, reklam, telefon, adres ve bağlantı içeren mesajlar gönderilemez. Üç kişinin şikâyet ettiği mesaj herkesten gizlenir.`))
  }
  async function gonder() {
    const ham = temiz(G.value, UZUN); if (!ham || gidiyor) return; const kd = kapaliDk(); if (kd) return bildir(`Art arda uygunsuz mesaj denendi. Sohbet ${kd} dakika sonra yeniden açılır.`, 6000)
    const m = temiz(suz(ham).m, UZUN), n = neden(ham); if (n) { uyar(); if (!['kriz', 'bag', 'kisisel'].includes(n) && ham !== sonIhlal) { sonIhlal = ham; ihlal(); const k = kapaliDk(); if (k) bildir(`Art arda uygunsuz mesaj denendi. Sohbete ${k} dakika ara verildi.`, 6000) } return }
    if (l.some(x => kisi(x) === ben && x.m === m && Date.now() - x.z < CEZA)) return bildir('Aynı mesaj az önce gönderildi.')
    if (!oku('sohbetkural', 0)) return adSor(gonder); const b = Math.ceil((son + ARA - Date.now()) / 1000); if (b > 0) return bildir(`Yeni mesaj için ${b} saniye var.`)
    gidiyor = true; $('h-gonder').disabled = true; const h = hava()
    try { await V.yolla({ a: temiz(oku('adim', ''), 16), y: temiz(yer().ad, 40), t: h.t, d: h.d, m }); son = Date.now(); G.value = ''; boyla(); await yenile() } catch (e) { console.error(e); bildir(['403', '409'].includes(e.message) ? 'Art arda gönderim sınırı var. Birkaç saniye sonra yeniden denenebilir.' : 'Mesaj gönderilemedi. Yazı duruyor, yeniden denenebilir.', 6000) }
    gidiyor = false; $('h-gonder').disabled = false
  }
  const uyar = () => { clearTimeout(uyz); const n = neden(G.value), u = $('h-uyari'); u.hidden = !n; if (u.textContent !== (SOZ[n] ?? '')) u.textContent = SOZ[n] ?? ''; $('h-form').classList.toggle('dur', !!n); $('h-gonder').setAttribute('aria-disabled', !!n) }
  function sildir() { // boşluk ya da noktayla biten kaba sözcük kutudan silinir; yarım sözcüğe dokunulmaz
    const v = G.value, p = G.selectionStart; if (!/[\s.,!?;:]/.test(v[p - 1] ?? '')) return; const bas = ayikla(v.slice(0, p)), kalan = v.slice(p); if (bas === v.slice(0, p)) return
    G.value = bas + kalan; G.setSelectionRange(bas.length, bas.length); clearTimeout(sln); $('h-silindi').hidden = false; sln = setTimeout(() => { $('h-silindi').hidden = true }, 3000)
  }
  const boyla = () => { G.style.height = 'auto'; G.style.height = Math.min(G.scrollHeight, 110) + 'px'; clearTimeout(uyz); if (!neden(G.value)) uyar(); else uyz = setTimeout(uyar, 500) } // yarım sözcükte ("göt" → "götür") uyarı yanıp sönmesin diye yazı durunca bakılır
  async function yenile() { try { ben ||= await V.kim(); l = (await V.al()).filter(x => gecerli(x)).map(goster); $('h-durum').hidden = true; ciz() } catch (e) { console.error(e); $('h-durum').hidden = false; $('h-durum').textContent = 'Sohbete şu an bağlanılamıyor' } }
  function dongu() { clearTimeout(zam); if (!acik || document.hidden || !$('h-kap').offsetParent) return; const y = l.at(-1)?.z ?? 0; zam = setTimeout(async () => { await yenile(); dongu() }, Date.now() - y < 18e4 ? 5000 : 15000) } // konuşma varken sık, yokken seyrek
  $('h-form').onsubmit = e => { e.preventDefault(); gonder() }; G.oninput = e => { if (!e.isComposing) sildir(); boyla() }; G.addEventListener('compositionend', () => { sildir(); boyla() }); G.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); gonder() } }
  $('h-ad').onclick = () => adSor(); $('h-yeni').onclick = () => { dibe(true); $('h-yeni').hidden = true }; let altta = true; L.addEventListener('scroll', () => { if (!L.clientHeight) return; altta = dipte(); if (altta) $('h-yeni').hidden = true }, { passive: true }); let boyu = 0; new ResizeObserver(() => { const b = L.clientHeight; if (b && b !== boyu && altta) dibe(); boyu = b }).observe(L) // haritadan dönünce ya da klavye açılınca son mesaj görünür kalır
  addEventListener('storage', e => { if (e.key === YAD && acik) yenile() }); document.addEventListener('visibilitychange', () => { if (!document.hidden && acik) yenile().then(dongu) })
  const VV = globalThis.visualViewport, klavye = () => { const k = VV && document.activeElement === G && innerWidth < 1000 ? innerHeight - VV.height : 0; document.body.classList.toggle('klavye', k > 120); document.body.style.setProperty('--klavye', (k > 120 ? k : 0) + 'px'); if (k > 120) dibe() }; VV?.addEventListener('resize', klavye); G.addEventListener('blur', () => setTimeout(klavye, 60))
  return { async ac() { acik = true; oneriCiz(); await yenile(); dongu() }, kapa() { acik = false; clearTimeout(zam) }, olay: () => { if (acik && !ilk) ciz() }, oneriCiz }
}
