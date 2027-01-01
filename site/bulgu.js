// Proje sayfasının grafikleri. Sayılar veri/bulgular.py çıktısından gelir.
const $ = i => document.getElementById(i), al = f => fetch('data/' + f).then(r => { if (!r.ok) throw Error(f); return r.json() })
const v = (x, n = 1) => x.toFixed(n).replace('.', ','), AD = { ecmwf: 'Avrupa', gfs: 'ABD', icon: 'Almanya' }, M = ['ecmwf', 'gfs', 'icon']
const cubuk = (el, l) => { el.innerHTML = l.map(x => `<div class="${x.one ? 'one' : ''}"><span>${x.ad}</span><b>${x.y}</b><i style="--w:${x.w.toFixed(1)}%"></i></div>`).join('') }
const tablo = (el, bas, l) => { el.innerHTML = `<table><thead><tr>${bas.map(b => `<th scope="col">${b}</th>`).join('')}</tr></thead><tbody>${l.map(s => `<tr>${s.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>` }
const secim = (el, l, ilk, f) => { el.innerHTML = l.map(([d, y]) => `<button type="button" data-d="${d}">${y}</button>`).join(''); const sec = d => { for (const b of el.children) b.setAttribute('aria-pressed', b.dataset.d === String(d)); f(d) }; el.onclick = e => { const b = e.target.closest('button'); if (b) sec(b.dataset.d) }; sec(ilk) }

function birlik(b) {
  const enc = Math.max(...b.flatMap(x => M.map(m => x.hata[m])))
  secim($('bsec'), b.map(x => [x.g, x.g === 1 ? 'Yarın' : x.g + ' gün sonra']), 3, g => {
    const x = b.find(x => x.g === +g), l = [...M].sort((p, q) => x.hata[q] - x.hata[p]).map(m => ({ ad: AD[m] + ' modeli', h: x.hata[m] })); l.push({ ad: 'Üçünün ortalaması', h: x.hata.ort }, { ad: 'Ortalama, son 30 güne göre düzeltilmiş', h: x.hata['ort+'], one: 1 })
    cubuk($('birlik'), l.map(s => ({ ...s, y: v(s.h, 2) + '°', w: s.h / enc * 100 })))
    $('boku').textContent = `En iyi tek modele göre yüzde ${Math.round(-x.fark / x.hata[x.tek] * 100)} daha az şaşma. ${x.kazanan} havalimanında daha iyi, ${51 - x.kazanan} yerde değil.`
  })
  tablo($('btab'), ['Gün', ...M.map(m => AD[m]), 'Ortalama', 'Düzeltilmiş', 'Fark aralığı'], b.map(x => [x.g, ...[...M, 'ort', 'ort+'].map(k => v(x.hata[k], 2) + '°'), x.aralik.map(a => v(a, 2)).join(' / ') + '°']))
}
function yagmur(y) {
  secim($('ysec'), Object.keys(y).sort((a, b) => a - b).map(k => [k, k.replace('.', ',')]), '1', k => {
    const e = y[k].ecmwf; cubuk($('yagmur'), [{ ad: 'Yağan 100 günün kaçı önceden söylendi', y: e.yakaladi, w: e.yakaladi, one: 1 }, { ad: '“Yağacak” denen 100 günün kaçında yağdı', y: e.tuttu, w: e.tuttu }])
    $('yoku').textContent = `Bu sınırda yağan 100 günün ${100 - e.yakaladi} tanesi kaçıyor, 100 uyarının ${100 - e.tuttu} tanesi boşa çıkıyor.`
  })
  tablo($('ytab'), ['Sınır', ...M.flatMap(m => [AD[m] + ' yakaladı', 'tuttu'])], Object.keys(y).sort((a, b) => a - b).map(k => [k.replace('.', ',') + ' mm', ...M.flatMap(m => ['%' + y[k][m].yakaladi, '%' + y[k][m].tuttu])]))
}
function gun(l) {
  const el = $('gun'), enIyi = l.map(x => Math.max(...Object.values(x.iki)))
  const ciz = () => {
    const W = Math.max(270, el.clientWidth), H = 250, x = i => 34 + i * (W - 56) / 6, y = p => 214 - p / 100 * 190, yol = d => 'M' + d.map((p, i) => x(i).toFixed(1) + ' ' + y(p).toFixed(1)).join('L'), ayni = l.map(q => q.ayni2)
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Bir gün önceden yüzde ${enIyi[0]}, yedi gün önceden yüzde ${enIyi[6]}">${[0, 50, 100].map(p => `<path d="M34 ${y(p)}H${W - 22}" stroke="#fff" stroke-opacity=".13" stroke-width="1"/><text x="26" y="${y(p) + 5}" text-anchor="end">${p}</text>`).join('')}${l.map((q, i) => `<text x="${x(i)}" y="238" text-anchor="middle">${q.g}</text>`).join('')}<path id="cizgi" stroke="#fff" stroke-opacity=".35" stroke-width="1"/><path d="${yol(ayni)}" stroke="#8f9bd0" stroke-width="2"/><path d="${yol(enIyi)}" stroke="#ffd36e" stroke-width="2.5"/><g id="nokta"></g><text class="g" x="${x(1)}" y="${y(enIyi[1]) - 13}">En iyi model</text><text class="g" x="${x(2) + 4}" y="${y(ayni[2]) + 24}">Bugünkü hava sürerse</text></svg>`
    const sec = i => { $('cizgi').setAttribute('d', `M${x(i)} 24V214`); $('nokta').innerHTML = [[enIyi, '#ffd36e'], [ayni, '#8f9bd0']].map(([d, r]) => `<circle cx="${x(i)}" cy="${y(d[i])}" r="6" fill="${r}" stroke="#1b2450" stroke-width="2"/>`).join(''); $('goku').textContent = `${i + 1} gün önceden: en iyi model 100 günün ${enIyi[i]}’inde, “bugünkü gibi sürer” varsayımı ${ayni[i]}’inde en fazla 2° şaştı.`.replace(/(\d+)’inde/g, '$1 tanesinde') }
    el.onpointermove = el.onpointerdown = e => { const k = el.getBoundingClientRect(); sec(Math.max(0, Math.min(6, Math.round((e.clientX - k.left - 34) / ((W - 56) / 6))))) }; sec(6)
  }
  let son = 0; new ResizeObserver(() => { if (el.clientWidth !== son) { son = el.clientWidth; ciz() } }).observe(el)
  tablo($('gtab'), ['Gün', ...M.map(m => AD[m]), 'Bugünkü hava'], l.map(q => [q.g, ...M.map(m => q.iki[m] == null ? 'yok' : '%' + q.iki[m]), '%' + q.ayni2]))
}
function harita(yer, yol) {
  const RENK = ['#1d5fb8', '#3f86d8', '#74b0ee', '#aed2f8'], SINIR = [.9, 1.05, 1.2], kat = h => SINIR.filter(s => h >= s).length, s = [...yer].sort((a, b) => a.h - b.h), son = s.slice(-5).reverse()
  const x = b => (b - 25.6) * Math.cos(39 * Math.PI / 180) * 50, y = e => (42.3 - e) * 50
  $('yerozet').innerHTML = `Bir gün önceden en az şaşılan yer <b>${s[0].ad}</b> (${v(s[0].h, 1)}°), en çok şaşılan yer <b>${son[0].ad}</b> (${v(son[0].h, 1)}°) oldu. Onu ${son.slice(1).map(q => q.ad).join(', ')} izledi. Bu farkın nedeni ayrıca araştırılmadı.`
  $('harita').innerHTML = `<svg viewBox="0 0 760 330" role="img" aria-label="Havalimanlarına göre ortalama şaşma"><path d="${yol}" fill="#2a3568" stroke="none"/>${s.map((q, i) => `<circle cx="${x(q.b).toFixed(1)}" cy="${y(q.e).toFixed(1)}" r="11" fill="${RENK[kat(q.h)]}" stroke="#1b2450" stroke-width="2" data-i="${i}"/>`).join('')}</svg>`
  $('hlej').innerHTML = ['0,9° altı', '0,9-1,05°', '1,05-1,2°', '1,2° ve üstü'].map((t, i) => `<span><i style="background:${RENK[i]}"></i>${t}</span>`).join('')
  const n = [...$('harita').querySelectorAll('circle')], sec = i => { n.forEach((c, j) => { c.setAttribute('stroke', j === i ? '#fff' : '#1b2450'); c.setAttribute('stroke-width', j === i ? 4 : 2) }); $('hoku').textContent = `${s[i].ad}: ortalama ${v(s[i].h, 1)}° şaşma` }
  const svg = $('harita').firstChild; svg.onpointermove = svg.onpointerdown = e => { const m = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); let en = 45, k = -1; s.forEach((q, i) => { const d = Math.hypot(x(q.b) - m.x, y(q.e) - m.y); if (d < en) { en = d; k = i } }); if (k >= 0) sec(k) }
  sec(s.length - 1); tablo($('htab'), ['Havalimanı', 'Ortalama şaşma'], [...s].reverse().map(q => [q.ad, v(q.h, 2) + '°']))
}
try {
  const [c, h] = await Promise.all([al('bulgular.json'), al('harita.json')])
  $('nist').textContent = c.istasyon; $('nolc').textContent = c.olcum.toLocaleString('tr-TR')
  birlik(c.birlik); yagmur(c.yagmur); gun(c.gun); harita(c.yer, h.yol)
  cubuk($('fikir'), c.fikir.map((f, i) => ({ ad: 'Aradaki fark ' + ['1°’ye kadar', '1-2°', '2-3°', '3-4°', '4°’den fazla'][i], y: '%' + f.iki, w: f.iki, one: i === 0 || i === 4 })))
  tablo($('ftab'), ['Fark', 'Gün sayısı', '2° içinde', 'Ortalama şaşma'], c.fikir.map(f => [f.ad, f.n.toLocaleString('tr-TR'), '%' + f.iki, v(f.hata, 2) + '°']))
} catch { for (const f of document.querySelectorAll('figure .ciz')) if (!f.children.length) f.textContent = 'Grafik şu an yüklenemedi.' }
