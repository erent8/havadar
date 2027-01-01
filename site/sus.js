// Pencerenin üst kirişine asılan süsler: yılbaşı ışıkları ve bayraklar. Kartpostal da aynı çizimi kullanır
const RENK = ['255,206,96', '255,112,84', '120,200,255', '255,150,196', '150,226,140']
function ip(x, w, H, y0, adim, fn) { // kiriş boyunca sarkan ip; üstündeki noktaları fn'e verir
  const n = Math.max(2, Math.round(w / (H * .3))), k = w / n, sark = H * .036, y = X => { const p = (X % k) / k; return y0 + 4 * sark * p * (1 - p) }
  x.strokeStyle = 'rgba(30,44,32,.85)'; x.lineWidth = Math.max(1, H * .0026); x.beginPath(); for (let X = 0; X <= w; X += 4) x[X ? 'lineTo' : 'moveTo'](X, y(X)); x.stroke()
  const m = Math.round(w / adim); for (let i = 0; i < m; i++) { const X = (i + .5) * w / m; fn(X, y(X), i) }
}
function bayrak(x, G) { // ölçüler Türk Bayrağı Kanunu'ndaki oranlara göre; G: bayrağın eni
  x.fillStyle = '#e30a17'; x.fillRect(0, 0, G * 1.5, G); x.fillStyle = '#fff'; x.beginPath(); x.arc(G * .5, G * .5, G * .25, 0, 7); x.fill()
  x.fillStyle = '#e30a17'; x.beginPath(); x.arc(G * .5625, G * .5, G * .2, 0, 7); x.fill()
  x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 5; i++) { const a = Math.PI + i * 4 * Math.PI / 5; x[i ? 'lineTo' : 'moveTo'](G * .8208 + Math.cos(a) * G * .125, G * .5 + Math.sin(a) * G * .125) } x.closePath(); x.fill()
}
export function susCiz(x, w, H, t, oz, gece, ruz = 6) {
  if (oz.bayrak) { const G = H * .042; ip(x, w, H, H * .152, G * 2.1, (X, Y, i) => { x.save(); x.translate(X, Y); x.rotate(Math.sin(t * 1.6 + i * 1.3) * Math.min(.14, .02 + ruz * .002)); x.shadowColor = 'rgba(20,12,6,.4)'; x.shadowBlur = H * .006; x.shadowOffsetY = H * .004; x.fillRect(-G * .75, 0, G * 1.5, G); x.shadowColor = 'transparent'; x.translate(-G * .75, 0); bayrak(x, G); const k = x.createLinearGradient(0, 0, G * 1.5, 0); k.addColorStop(0, 'rgba(255,255,255,.12)'); k.addColorStop(.45, 'rgba(0,0,0,.10)'); k.addColorStop(.7, 'rgba(255,255,255,.10)'); k.addColorStop(1, 'rgba(0,0,0,.10)'); x.fillStyle = k; x.fillRect(0, 0, G * 1.5, G); if (gece > .05) { x.fillStyle = `rgba(6,10,24,${gece * .34})`; x.fillRect(0, 0, G * 1.5, G) } x.restore() }) }
  else if (oz.isik) ip(x, w, H, H * .196, H * .05, (X, Y, i) => {
    const c = RENK[i % 5], r = H * .0085, p = .62 + .38 * Math.sin(t * 1.1 + i * 2.4), U = Y + r * 2.1, R = r * (3.2 + 3.4 * gece), z = x.createRadialGradient(X, U, 0, X, U, R)
    z.addColorStop(0, `rgba(${c},${(.35 + .4 * gece) * p})`); z.addColorStop(1, `rgba(${c},0)`); x.fillStyle = z; x.fillRect(X - R, U - R, 2 * R, 2 * R)
    x.fillStyle = '#26382b'; x.fillRect(X - r * .45, Y - r * .2, r * .9, r * 1.1); x.fillStyle = `rgb(${c.split(',').map(v => Math.round(v * (.72 + .28 * p)))})`; x.beginPath(); x.ellipse(X, U, r * .82, r * 1.28, 0, 0, 7); x.fill()
    x.fillStyle = `rgba(255,255,255,${.45 + .4 * p})`; x.beginPath(); x.ellipse(X - r * .22, U - r * .35, r * .26, r * .5, .2, 0, 7); x.fill()
  })
}
