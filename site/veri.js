// Bir yerin tahminini getirir: servis, cihazdaki son kayıt ve Havadar düzeltmesi tek yerde
import { getirSakla } from './sakla.js'
import { havadar, hazirla } from './tahmin.js'
import { oku, yaz } from './ortak.js'
const F = 'https://api.open-meteo.com/v1/forecast?', depo = new Map
export const anahtar = y => y.enlem.toFixed(3) + y.boylam.toFixed(3)
export function havaAl(y) { // { h, eski }: aynı yer 10 dakika yeniden istenmez
  const ad = anahtar(y), v = depo.get(ad); if (v && Date.now() - v.an < 6e5) return v.s
  hazirla(y); const s = getirSakla(ad, F + new URLSearchParams({ latitude: y.enlem, longitude: y.boylam, timezone: 'Europe/Istanbul', past_days: 1, forecast_days: 14, current: 'temperature_2m,apparent_temperature,weather_code,is_day,relative_humidity_2m,wind_gusts_10m,snow_depth', hourly: 'temperature_2m,apparent_temperature,precipitation,precipitation_probability,weather_code,is_day,relative_humidity_2m,wind_gusts_10m,wind_direction_10m,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high', daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_gusts_10m_max,sunrise,sunset' })).then(async x => { if (x.eski) depo.delete(ad); if (x.eski) return x; const h = await havadar(x.h, y); if (h !== x.h) yaz('sonhava', oku('sonhava', []).map(k => k.ad === ad ? { ...k, h } : k)); return { h, eski: 0 } })
  s.catch(() => depo.delete(ad)); depo.set(ad, { an: Date.now(), s }); return s
}
// Cihazdaki son kayıt 3 saatten yeniyse hemen gösterilir, yenisi arkadan gelir
export const sonHava = y => { const x = oku('sonhava', []).find(x => x.ad === anahtar(y)); return x && Date.now() - x.an < 3 * 36e5 && x.h?.hourly?.apparent_temperature && x.h.daily?.sunrise ? x.h : null }
