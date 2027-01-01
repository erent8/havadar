// Yer arama, il ve pencere manzarası
import { getir, uzaklik } from './ortak.js'
export const BOLGE = { karadeniz: ['Karadeniz', 'Artvin,Rize,Trabzon,Giresun,Ordu,Samsun,Sinop,Kastamonu,Bartın,Zonguldak,Karabük,Bolu,Düzce,Çorum,Amasya,Tokat,Gümüşhane,Bayburt'], marmara: ['Marmara', 'İstanbul,Kocaeli,Sakarya,Yalova,Bursa,Balıkesir,Çanakkale,Tekirdağ,Edirne,Kırklareli,Bilecik'], ege: ['Ege', 'İzmir,Manisa,Aydın,Muğla,Denizli,Uşak,Kütahya,Afyonkarahisar'], akdeniz: ['Akdeniz', 'Antalya,Isparta,Burdur,Mersin,Adana,Osmaniye,Hatay,Kahramanmaraş'], ic: ['İç Anadolu', 'Ankara,Konya,Eskişehir,Kayseri,Sivas,Yozgat,Kırşehir,Kırıkkale,Nevşehir,Niğde,Aksaray,Karaman,Çankırı'], dogu: ['Doğu Anadolu', 'Erzurum,Erzincan,Kars,Ardahan,Iğdır,Ağrı,Van,Hakkâri,Bitlis,Muş,Bingöl,Tunceli,Elazığ,Malatya'], guneydogu: ['Güneydoğu Anadolu', 'Gaziantep,Şanlıurfa,Diyarbakır,Mardin,Batman,Siirt,Şırnak,Adıyaman,Kilis'] }
let l = null
export const yerlerAl = async () => l ??= await getir('data/yerler.json')
export const yakinYer = (a, b) => l.reduce((e, y) => uzaklik(a, b, y[2], y[3]) < uzaklik(a, b, e[2], e[3]) ? y : e)
export const ilAdi = y => (n => n[1] || n[0])(yakinYer(y.enlem, y.boylam))
// Üç büyük şehrin kendi manzarası, diğerlerinin bölge manzarası var
export const manzaraAdi = y => { const il = ilAdi(y); return { İstanbul: 'istanbul', Ankara: 'ankara', İzmir: 'izmir' }[il] ?? (k => k === 'ic' ? 'icanadolu' : k)(Object.entries(BOLGE).find(([, v]) => v[1].split(',').includes(il))?.[0] ?? 'karadeniz') }
const duz = s => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i')
export const turkiyede = (e, b) => e > 35 && e < 43 && b > 25 && b < 46
export function yakinAra(s) { // cihazdaki kısa liste: anında
  const q = duz(s.trim()), y = q ? l.filter(y => duz(y[0]).startsWith(q)).concat(l.filter(y => !duz(y[0]).startsWith(q) && duz(y[0]).includes(q))) : ['İstanbul', 'Ankara', 'İzmir', 'Antalya', 'Trabzon', 'Erzurum'].map(a => l.find(y => y[0] === a && !y[1]))
  return y.slice(0, 7).map(y => ({ ad: y[0], il: y[1], enlem: y[2], boylam: y[3] }))
}
export async function uzakAra(s) { // bütün ilçe ve köyler: Open-Meteo yer arama
  const r = await getir('https://geocoding-api.open-meteo.com/v1/search?' + new URLSearchParams({ name: s.trim(), count: 8, language: 'tr', countryCode: 'TR' }), 8000)
  return (r.results ?? []).filter(x => x.country_code === 'TR' && /^PPL|^ADM/.test(x.feature_code) && turkiyede(x.latitude, x.longitude)).map(x => ({ ad: x.name, il: [x.admin2?.replace(/ İlçesi$/, ''), x.admin1].filter((a, i, t) => a && a !== x.name && t.indexOf(a) === i).join(', '), enlem: +x.latitude.toFixed(3), boylam: +x.longitude.toFixed(3) }))
}
