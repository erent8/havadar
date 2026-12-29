// Türkiye turu (81 il merkezinin en uç havaları) ve günün sorusu
import { $, kac, getir, oku, yaz } from './ortak.js'

/* ---------- günün sorusu: her gün sırayla değişir ---------- */
export const SORU = [
  ['Yağmur damlası gözyaşı biçimindedir.', 0, 'Küçük damlalar top gibi yuvarlaktır. Büyüdükçe havanın itmesiyle alttan basılır.'],
  ['Türkiye\'de 50 derecenin üstünde sıcaklık ölçüldü.', 1, '25 Temmuz 2025\'te Silopi\'de 50,5° ölçüldü.'],
  ['Gecenin en soğuk anı gece yarısıdır.', 0, 'Yer bütün gece soğur. En düşük sıcaklık genelde gün doğarken görülür.'],
  ['Şimşeğin içindeki hava, Güneş\'in yüzeyinden daha sıcaktır.', 1, 'Şimşek havayı bir anlığına yaklaşık 30.000 dereceye ısıtır. Güneş\'in yüzeyi yaklaşık 5.500 derecedir.'],
  ['Kar yalnız sıfırın altında yağar.', 0, 'Yere yakın hava birkaç derece artıda olsa da taneler erimeden inebilir.'],
  ['Şimşekle gök gürültüsü arasındaki saniye üçe bölünürse uzaklık bulunur.', 1, 'Ses yaklaşık üç saniyede bir kilometre gider. Dokuz saniye, üç kilometre demektir.'],
  ['Nemli hava kuru havadan daha ağırdır.', 0, 'Su buharı, yerini aldığı azot ve oksijenden hafiftir. Nemli hava bu yüzden kolay yükselir.'],
  ['Gökkuşağı görünürken Güneş arkada kalır.', 1, 'Işık damlaların içinde geri yansır. Gökkuşağı bu yüzden Güneş\'in tam karşısında belirir.'],
  ['Yazın hava ısınır, çünkü Dünya Güneş\'e yaklaşır.', 0, 'Dünya Güneş\'e en çok ocak başında yaklaşır. Mevsimleri Dünya\'nın eğikliği oluşturur.'],
  ['Rize, Türkiye\'nin en çok yağış alan ilidir.', 1, 'Rize\'ye yılda 2.000 milimetreden fazla yağış düşer. Denizin nemi dağlara çarpıp yükselir.'],
  ['Bulutların ağırlığı yok denecek kadar azdır.', 0, 'Orta boy bir pamuk bulutta yüzlerce ton su vardır. Damlalar çok küçük olduğu için havada kalır.'],
  ['Lodos güneybatıdan eser.', 1, 'Lodos güneybatıdan gelen ılık rüzgârdır. Poyraz ise kuzeydoğudan eser.'],
  ['Yıldırım aynı yere iki kez düşmez.', 0, 'Yüksek binalara ve kulelere aynı yıl içinde defalarca düşebilir.'],
  ['Açık geceler bulutlu gecelerden daha soğuk geçer.', 1, 'Bulut yorgan gibidir, yerin ısısını tutar. Gök açıksa ısı uzaya kaçar.'],
  ['Türkiye\'nin en düşük sıcaklığı Van\'da ölçüldü.', 1, '9 Ocak 1990\'da Çaldıran\'da sıfırın altında 46,4° ölçüldü.'],
  ['Sis aslında yere değen bir buluttur.', 1, 'İkisi de havada asılı küçük su damlalarından oluşur. Tek fark, sisin yere değmesidir.']
]
export const gunSorusu = g => SORU[Math.floor(Date.parse(g) / 864e5) % SORU.length]
export function soruCiz(g, belir) {
  const [s, d, a] = gunSorusu(g), k = oku('soru', {}), c = k.g === g ? k.c : null; $('sorusoz').textContent = s
  $('sorucev').innerHTML = [1, 0].map(v => `<button type="button" data-v="${v}" class="${c == null ? '' : v === d ? 'dogru' : v === c ? 'yanlis' : 'sonuk'}" ${c == null ? '' : 'disabled'}>${v ? 'Doğru' : 'Yanlış'}</button>`).join('')
  $('sorucvp').innerHTML = c == null ? '' : `<b>${c === d ? 'Bildi!' : 'Bu kez olmadı.'} Cevap: ${d ? 'Doğru' : 'Yanlış'}.</b> ${a}<small>Yeni soru yarın.</small>`
  $('sorucev').onclick = e => { const v = e.target.dataset.v; if (v == null || c != null) return; yaz('soru', { g, c: +v }); soruCiz(g, belir); belir($('sorucvp'), 14) }
}

/* ---------- tur ---------- */
let turVeri = null
async function turAl(iller) {
  if (turVeri && Date.now() - turVeri.an < 9e5) return turVeri.l
  const v = await getir('https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({ latitude: iller.map(y => y[2]).join(), longitude: iller.map(y => y[3]).join(), timezone: 'Europe/Istanbul', forecast_days: 1, current: 'temperature_2m,weather_code,wind_gusts_10m,snow_depth,is_day,cloud_cover', daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum' }), 30000)
  turVeri = { an: Date.now(), l: iller.map((y, i) => ({ y, ...v[i].current, mx: v[i].daily.temperature_2m_max[0], mn: v[i].daily.temperature_2m_min[0], mm: v[i].daily.precipitation_sum[0] ?? 0 })) }; return turVeri.l
}
export function turSec(l, nf) { // her durak: [başlık, il, büyük sayı, birim, cümle]
  const en = f => l.reduce((a, b) => f(b) > f(a) ? b : a), s = en(x => x.temperature_2m), g = en(x => -x.temperature_2m), r = en(x => x.wind_gusts_10m), k = en(x => x.snow_depth ?? 0), m = en(x => x.mm), f = en(x => x.mx - x.mn)
  const h = en(x => -(Math.abs(x.temperature_2m - 21) * 2 + x.cloud_cover / 8 + x.wind_gusts_10m / 6 + (x.weather_code >= 45 ? 40 : 0))), o = []
  o.push(['Şu an en sıcak', s, nf(s.temperature_2m), '°', `En soğuk il ${g.y[0]} ile arasında ${nf(s.temperature_2m - g.temperature_2m)}° fark var.`], ['Şu an en soğuk', g, nf(g.temperature_2m), '°', `Bugün en yüksek ${nf(g.mx)}°, en düşük ${nf(g.mn)}°.`])
  if ((k.snow_depth ?? 0) >= .01) o.push(['Yerde en çok kar', k, nf(k.snow_depth * 100), ' cm', `Şu an sıcaklık ${nf(k.temperature_2m)}°. Kalınlık yaklaşık değerdir.`]); if (m.mm >= 1) o.push(['Bugün en çok yağış', m, nf(m.mm), ' mm', `Her metrekareye yaklaşık ${nf(m.mm)} litre su demek.`])
  o.push(['En sert rüzgâr', r, nf(r.wind_gusts_10m), ' km/sa', `Hamleler ${r.wind_gusts_10m >= 60 ? 'ağaç dallarını kıracak kadar güçlü' : r.wind_gusts_10m >= 38 ? 'şemsiyeyi zorlayacak kadar güçlü' : 'yaprakları savuracak güçte'}.`], ['Gece ile gündüz en farklı', f, nf(f.mx - f.mn), '°', `Bugün en düşük ${nf(f.mn)}°, en yüksek ${nf(f.mx)}°.`], ['Şu an en tatlı hava', h, nf(h.temperature_2m), '°', '21 dereceye en yakın, bulutu ve rüzgârı en az il.']); return o
}
export async function turAc({ iller, bolge, nf, ac, yavas }) {
  const T = $('tur'); $('turic').innerHTML = '<section class="durak"><div class="ic"><h2>81 ile bakılıyor…</h2></div></section>'; if (!T.open) T.showModal(); if (!yavas) T.animate([{ opacity: 0, transform: 'scale(1.04)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.9,.25,1)' }); $('turkapat').onclick = () => T.close()
  let l; try { l = turSec(await turAl(iller), nf) } catch (e) { console.warn(e); $('turic').innerHTML = '<section class="durak"><div class="ic"><h2>Tur şu an açılamadı</h2><p>Biraz sonra yeniden denenebilir.</p></div></section>'; return } if (!T.open) return
  $('turic').innerHTML = l.map(([b, x, v, br, s], i) => `<section class="durak"><img src="${bolge({ enlem: x.y[2], boylam: x.y[3] }, undefined, x.is_day, x.snow_depth >= .03)[1]}" alt="" ${i > 1 ? 'loading="lazy"' : ''}><div class="ic"><small class="ustyazi">${i + 1}/${l.length}, ${b.toLocaleLowerCase('tr')}</small><h2>${kac(x.y[0])}</h2><strong>${v}${br === '°' ? br : `<small>${br}</small>`}</strong><p>${s}</p><button type="button" class="dugme" data-i="${i}">Bu şehri aç</button></div></section>`).join('')
  const g = new IntersectionObserver(k => k.forEach(e => e.target.classList.toggle('gor', e.isIntersecting)), { root: $('turic'), threshold: .5 }); for (const d of $('turic').children) g.observe(d); $('turic').scrollTop = 0
  $('turic').onclick = e => { const i = e.target.dataset.i; if (i != null) { const y = l[i][1].y; T.close(); ac({ ad: y[0], enlem: y[2], boylam: y[3] }) } }
}
