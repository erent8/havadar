// Canlı haritası: yaklaştırılan zemin, çakışmayan işaretler, radar yağışı, renkli alan ve depremler
import { getir } from './ortak.js'
import { haritaStil } from './katman.js'
const EN = 760, BOY = 325, B0 = 25.6, E1 = 42.3, OLC = Math.cos(39 * Math.PI / 180) * 50, B1 = B0 + EN / OLC, E0 = E1 - BOY / 50 // veri/harita.py ile aynı izdüşüm
const my = e => Math.asinh(Math.tan(e * Math.PI / 180)), enl = y => Math.atan(Math.sinh(y)) * 180 / Math.PI
/* ---------- hesaplanan değerler: havalimanı olmayan yerler ve dokunulan nokta ---------- */
const ALAN = 'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,is_day,wind_speed_10m,wind_gusts_10m,wind_direction_10m,pressure_msl,visibility,snow_depth', UC = 'https://api.open-meteo.com/v1/forecast?', yuv = v => v == null ? null : Math.round(v) + 0
export function hesap(c) { // servis değeri, havalimanı ölçümüyle aynı biçimde
  const k = c.weather_code ?? 3, s = yuv(c.wind_speed_10m) ?? 0, h = yuv(c.wind_gusts_10m) ?? 0
  const o = k >= 95 ? 'firtina' : k === 75 || k === 86 ? 'yogunkar' : k >= 71 && k <= 77 || k === 85 ? 'kar' : [56, 57, 66, 67].includes(k) ? 'donyagmur' : k === 65 || k === 82 ? 'kuvvetli' : k >= 51 ? 'yagmur' : ''
  const gok = k <= 1 ? ['Açık', 'gunes', 'ay'] : k === 2 ? ['Parçalı bulutlu', 'gunesbulut', 'aybulut'] : k === 3 ? ['Kapalı', 'bulut', 'bulut'] : k <= 48 ? ['Sisli', 'sis', 'sis'] : ['Yağışlı', 'bulut', 'bulut']
  return { model: true, z: Date.parse(c.time + 'Z'), d: yuv(c.temperature_2m), his: yuv(c.apparent_temperature), hiz: Math.max(s, h), hamle: h > s ? h : 0, orta: s, yon: c.wind_direction_10m ?? null, nem: yuv(c.relative_humidity_2m), gor: c.visibility == null ? null : c.visibility / 1000, bas: yuv(c.pressure_msl), kar: Math.round((c.snow_depth ?? 0) * 100), gok, o }
}
const sor = (l, ek) => getir(UC + new URLSearchParams({ latitude: l.map(y => y.enlem).join(), longitude: l.map(y => y.boylam).join(), ...ek }))
export const yerlerHava = async l => [await sor(l, { current: ALAN })].flat().map((x, i) => ({ ...hesap(x.current), ...l[i] })).filter(x => x.d != null)
export async function son24(x) { const h = (await sor([x], { hourly: ALAN, past_hours: 24, forecast_hours: 1 })).hourly; return h.time.map((time, i) => hesap({ time, ...Object.fromEntries(ALAN.split(',').map(k => [k, h[k]?.[i]])) })).filter(r => r.d != null && r.z <= Date.now()) }
/* ---------- renkli alan: noktaların arası uzaklığa göre doldurulur, ülke sınırından kesilir ---------- */
const rgb = s => s[0] === '#' ? [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)) : s.match(/\d+/g)
function alanCiz(l, deger, renk, sinir) {
  const G = 190, Y = 81, K = 1.5, tuval = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }, a = tuval(G, Y), x = a.getContext('2d'), im = x.createImageData(G, Y), n = l.map(p => [(p.boylam - B0) * OLC / 4, (E1 - p.enlem) * 50 / 4, deger(p)])
  for (let r = 0; r < Y; r++) for (let s = 0; s < G; s++) { let t = 0, w = 0; for (const p of n) { const d = 1 / (((p[0] - s) ** 2 + (p[1] - r) ** 2 + 6) ** 1.5); t += d * p[2]; w += d } const q = rgb(renk(t / w)), i = 4 * (r * G + s); im.data[i] = q[0]; im.data[i + 1] = q[1]; im.data[i + 2] = q[2]; im.data[i + 3] = 255 }
  x.putImageData(im, 0, 0); const b = tuval(EN * K, BOY * K), y = b.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(a, 0, 0, b.width, b.height); y.scale(K, K); y.globalCompositeOperation = 'destination-in'; y.fill(new Path2D(sinir))
  const H = Math.round((my(E1) - my(E0)) / ((B1 - B0) * Math.PI / 180) * b.width), c = tuval(b.width, H), z = c.getContext('2d'); for (let r = 0; r < H; r++) z.drawImage(b, 0, Math.min(b.height - 1, (E1 - enl(my(E1) - (my(E1) - my(E0)) * (r + .5) / H)) * 50 * K), b.width, 1, 0, r, b.width, 1) // satır satır harita izdüşümüne çevrilir
  return c.toDataURL()
}
const KOSE = [[B0, E1], [B1, E1], [B1, E0], [B0, E0]], TR = [[25.9, 35.7], [44.9, 42.3]]
export async function haritaKur({ oynadi, kap, yer, yavas, gunduz, icerik, tik, bos, depremTik }) {
  if (!document.querySelector('[href="harita/maplibre-gl.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'harita/maplibre-gl.css'; document.head.append(l) }
  let tema = gunduz(); const [ML, stil, sinir] = await Promise.all([import('./harita/maplibre-gl.mjs'), haritaStil(tema, true), getir('data/harita.json').then(x => x.yol, () => null)])
  const genis = kap.clientWidth > 640, M = new ML.Map({ container: kap, style: stil, ...genis ? { bounds: TR, fitBoundsOptions: { padding: 14 } } : { center: [Math.min(42.5, Math.max(29.8, yer.boylam)), Math.min(40, Math.max(37.6, yer.enlem))], zoom: 5.15 }, minZoom: 3.4, maxZoom: 12, maxBounds: [[17, 30], [54, 47.5]], dragRotate: false, pitchWithRotate: false, scrollZoom: false, attributionControl: { compact: true, customAttribution: 'Radar: RainViewer | Hava: Open-Meteo, IEM | Deprem: EMSC' }, locale: { 'Map.Title': 'Harita', 'AttributionControl.ToggleAttribution': 'Kaynaklar', 'NavigationControl.ZoomIn': 'Yakınlaştır', 'NavigationControl.ZoomOut': 'Uzaklaştır' } }); M.touchZoomRotate.disableRotation()
  if (matchMedia('(hover:hover)').matches) M.addControl(new ML.NavigationControl({ showCompass: false }), 'bottom-left')
  await new Promise((t, r) => { M.once('load', t); setTimeout(() => r(Error('harita gecikti')), 25000) }).catch(e => { M.remove(); throw e }); kap.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show')
  let son = null, izler = new Map, yag = '', alan = '', dep = null
  const sil = id => { if (M.getLayer(id)) M.removeLayer(id); if (M.getSource(id)) M.removeSource(id) }, alt = () => M.getLayer('boundary_state') ? 'boundary_state' : undefined
  function katmanlar() { // o görünümün yağış, renk ya da deprem katmanı
    sil('yag'); sil('alan'); sil('dep')
    if (yag) { M.addSource('yag', { type: 'raster', tiles: [yag], tileSize: 512, maxzoom: 7 }); M.addLayer({ id: 'yag', type: 'raster', source: 'yag', paint: { 'raster-opacity': .68, 'raster-fade-duration': 0 } }, alt()) }
    if (alan) { M.addSource('alan', { type: 'image', url: alan, coordinates: KOSE }); M.addLayer({ id: 'alan', type: 'raster', source: 'alan', paint: { 'raster-opacity': tema ? .72 : .6, 'raster-fade-duration': 0 } }, alt()) }
    if (dep) { M.addSource('dep', { type: 'geojson', data: { type: 'FeatureCollection', features: dep.map((d, i) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [d.b, d.e] }, properties: { i, m: d.m, s: (Date.now() - d.t) / 36e5 } })) } }); M.addLayer({ id: 'dep', type: 'circle', source: 'dep', paint: { 'circle-radius': ['interpolate', ['linear'], ['get', 'm'], 1.5, 5, 3, 11, 4, 18, 5, 28, 7, 50], 'circle-color': ['step', ['get', 's'], '#ef5350', 3, '#ff9f43', 12, '#ffd873'], 'circle-opacity': .75, 'circle-stroke-color': tema ? '#5b3a2a' : '#fff', 'circle-stroke-width': 1.2 } }) }
  }
  function yerlestir(canlan) { // önemli olan önce yer kapar; sığmayan, yaklaşınca görünür
    if (!son) return; const W = kap.clientWidth, H = kap.clientHeight, adli = M.getZoom() >= 5.05, dolu = [], kalan = new Set; let n = 0
    for (const x of son.l) {
      const p = M.project([x.boylam, x.enlem]), g = x === son.sec, w = adli ? Math.max(son.en, x.ad.length * 7.4 + 8) : son.en * .74, k = [p.x - w / 2, p.y - (adli ? 18 : 13), p.x + w / 2, p.y + (adli ? 34 : 13)]; if (k[2] < -20 || k[0] > W + 20 || k[3] < -20 || k[1] > H + 20) continue
      if (!g && dolu.some(d => k[0] < d[2] && k[2] > d[0] && k[1] < d[3] && k[3] > d[1])) continue; dolu.push(k); kalan.add(x.kod); const imza = `${son.kip}|${g}|${adli}|${x.z}|${x.d}`, var1 = izler.get(x.kod); if (var1?.imza === imza) continue
      const e = document.createElement('div'), ic = document.createElement('div'); e.className = 'ciz'; ic.className = 'cisi' + (g ? ' sec' : '') + (x.model ? '' : ' olc') + (adli ? '' : ' ufak'); ic.append(...icerik(x)); if (adli) { const a = document.createElement('span'); a.textContent = x.ad; ic.append(a) } e.append(ic); e.onclick = o => { o.stopPropagation(); tik(x) }
      var1?.im.remove(); izler.set(x.kod, { imza, im: new ML.Marker({ element: e }).setLngLat([x.boylam, x.enlem]).addTo(M) }); e.style.zIndex = g ? 3 : x.o ? 2 : 1; e.removeAttribute('tabindex'); e.setAttribute('aria-hidden', 'true'); if (!yavas && (canlan || !var1)) ic.animate([{ opacity: 0, scale: .6 }, { opacity: 1, scale: 1 }], { duration: 300, delay: canlan ? Math.min(n++, 24) * 10 : 0, easing: 'cubic-bezier(.22,.8,.24,1)', fill: 'backwards' })
    }
    for (const [k, v] of izler) if (!kalan.has(k)) { v.im.remove(); izler.delete(k) }
  }
  let zs = M.getZoom(); M.on('zoom', () => { if (Math.abs(M.getZoom() - zs) > .3) { zs = M.getZoom(); yerlestir() } }); M.on('moveend', () => yerlestir()); for (const o of ['dragstart', 'zoomstart']) M.on(o, e => e.originalEvent && oynadi()); M.on('resize', () => yerlestir())
  M.on('click', o => { if (dep) { const f = M.queryRenderedFeatures([[o.point.x - 10, o.point.y - 10], [o.point.x + 10, o.point.y + 10]], { layers: ['dep'] }).sort((a, b) => b.properties.m - a.properties.m)[0]; if (f) depremTik(dep[f.properties.i]) } else bos(o.lngLat.lat, o.lngLat.lng) })
  const git = (boylam, enlem, zoom) => M[yavas ? 'jumpTo' : 'easeTo']({ center: [boylam, enlem], zoom: zoom ?? M.getZoom(), ...yavas ? {} : { duration: 650 } })
  return {
    goster({ l, sec, kip, en, radar, deger, renk, depremler }, canlan) { son = { l, sec, kip, en }; yag = radar ?? ''; dep = depremler ?? null; alan = deger && sinir ? alanCiz(l.filter(x => deger(x) != null), deger, renk, sinir) : ''; katmanlar(); yerlestir(canlan) },
    secim(sec, l) { if (son) { son.sec = sec; son.l = l; yerlestir() } }, git, hepsi: () => M.fitBounds(TR, { padding: 14, animate: !yavas, duration: 650 }), teker: v => M.scrollZoom[v ? 'enable' : 'disable'](),
    async temaBak() { const g = gunduz(); if (g === tema) return; tema = g; const s = await haritaStil(g, true); M.once('style.load', katmanlar); M.setStyle(s, { diff: false }) }, boy: () => M.resize(), M
  }
}
