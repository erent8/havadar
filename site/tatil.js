// Dinî bayramlar Diyanet takvimine göre. Liste her yıl elle güncellenir: [ilk gün, ad, kaç gün]
export const TATIL = [['2027-01-01', 'Yılbaşı'], ['2027-03-09', 'Ramazan Bayramı', 3], ['2027-04-23', '23 Nisan'], ['2027-05-01', '1 Mayıs'], ['2027-05-16', 'Kurban Bayramı', 4], ['2027-05-19', '19 Mayıs'], ['2027-07-15', '15 Temmuz'], ['2027-08-30', '30 Ağustos'], ['2027-10-29', '29 Ekim'], ['2028-01-01', 'Yılbaşı']]
const MILLI = { '04-23': '23 Nisan', '05-19': '19 Mayıs', '08-30': '30 Ağustos', '10-29': '29 Ekim' }
export function ozelGun(t) { // o gün pencerede ne değişir: ışık dizisi, bayraklar, bayram şekeri
  const g = t.slice(5), n = Date.parse(t), dini = TATIL.some(([d, , k = 1]) => k > 1 && n >= Date.parse(d) && n < Date.parse(d) + k * 864e5)
  return { isik: g >= '12-20' || g <= '01-06', bayrak: g in MILLI, seker: dini, soz: g === '01-01' ? 'Mutlu yıllar' : g in MILLI ? `${MILLI[g]} kutlu olsun` : dini ? 'İyi bayramlar' : '' }
}
