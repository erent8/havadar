// Ayarlar: tercihler, günlük ve kaynaklar tek yerde. Yalnız düğmeye dokununca yüklenir
import { oku, yaz } from './ortak.js'
const KAYNAK = [['Tahmin ve geçmiş kayıtlar', 'Open-Meteo', 'https://open-meteo.com/'], ['Resmî uyarılar', 'MGM', 'https://www.mgm.gov.tr/'], ['Radar', 'RainViewer', 'https://www.rainviewer.com/'], ['Uydu', 'EUMETSAT', 'https://www.eumetsat.int/'], ['Yağış ve dalga haritası', 'DWD', 'https://www.dwd.de/'], ['Yangın tehlikesi', 'Copernicus EFFIS', 'https://forest-fire.emergency.copernicus.eu/'], ['Havalimanı ölçümleri', 'Iowa State University', 'https://mesonet.agron.iastate.edu/'], ['Deprem', 'EMSC', 'https://www.seismicportal.eu/'], ['Yol', 'OSRM', 'https://project-osrm.org/'], ['Harita', 'OpenStreetMap', 'https://www.openstreetmap.org/copyright']]
export function ayarlar({ bas, el, pencereler, defter, sesli, sesDegis, sus, gez, adet }) {
  const ok = () => el('i', { className: 'ok', ariaHidden: 'true' }), yazi = (b, s) => el('span', {}, el('b', { textContent: b }), ...s ? [el('small', { textContent: s })] : [])
  const git = (b, s, f) => el(typeof f === 'string' ? 'a' : 'button', { className: 'as', ...typeof f === 'string' ? { href: f } : { type: 'button', onclick: f } }, yazi(b, s), ok())
  const sec = (b, s, acik, f) => { const d = el('button', { type: 'button', className: 'as', onclick: () => { acik = !acik; d.setAttribute('aria-checked', acik); f(acik) } }, yazi(b, s), el('i', { className: 'an', ariaHidden: 'true' })); d.setAttribute('role', 'switch'); d.setAttribute('aria-checked', acik); return d }
  const grup = (...l) => el('div', { className: 'ag' }, ...l), geri = () => ayarlar(...arguments)
  bas('Ayarlar', grup(
    git('Pencerelerim', adet > 1 ? `${adet} pencere` : 'Sevilen birinin şehri eklenebilir', pencereler),
    git('Pencere günlüğü', 'Her günün küçük resmi', defter)), grup(
    sec('Ses', 'Yağmur, rüzgâr ve deniz', sesli, sesDegis),
    sec('Hareket', 'Kapatınca perde durur, pil daha az gider', !oku('sakin', false), v => { yaz('sakin', !v); setTimeout(() => location.reload(), 260) }),
    sec('Özel gün süsleri', 'Yılbaşı ışıkları, bayraklar, bayram şekeri', !oku('sussuz', false), v => { yaz('sussuz', !v); sus() })), grup(
    git('Ayrıntı sayfasını düzenle', 'Hangi bilgiler görünsün', gez + '#duzen'),
    git('Tahminler ne kadar tutuyor?', '', 'hakkinda.html'),
    git('Kış tahmini ve iklim', '', 'eski.html'),
    git('Kaynaklar', '', () => bas('Kaynaklar', el('ul', { className: 'kyn' }, ...KAYNAK.map(([n, a, u]) => el('li', {}, n, el('a', { href: u, textContent: a })))), el('button', { type: 'button', className: 'konum dort', textContent: 'Ayarlara dön', onclick: geri }))),
    git('Projenin kodları', '', 'https://github.com/erent8/havadar')))
}
