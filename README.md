# Havadar

**Canlı site:** https://erent8.github.io/havadar/

![Havadar](site/gorsel/paylasim-pencere.jpg)

Havayı bir pencereden gösteren site: manzara o şehrin bölgesine, saatine ve havasına göre değişir. Uzaktaki yakınların pencereleri de yan yana durur.

## Bir yılın bulguları

51 havalimanı, üç hava modeli, 28 Aralık 2025 - 27 Aralık 2026 ([grafikli sayfa](https://erent8.github.io/havadar/hakkinda.html), hesap: `veri/bulgular.py`):

- Üç modelin ortalaması, son 30 günün şaşma payı düşülünce en iyi tek modeli geçti: üç gün önceden 1,21° yerine 1,07° ortalama şaşma.
- Modeller 1° içinde anlaşınca günlerin %90'ında, 4°'den fazla ayrışınca %64'ünde şaşma en fazla 2° oldu.
- Yağmurda sınır düşürülünce daha çok yağmurlu gün yakalanır ama boş uyarı artar.
- Yedi gün önceden bile modeller "hava aynı kalır" varsayımını geçti.

## Neler var?

- **Pencere:** 7 bölge ve 3 büyük şehir için gündüz, gece, gün batımı, yağmur ve kar manzaraları; rüzgârla oynayan perde
- **Sevdiklerinin penceresi:** yakınların şehirleri yana kaydırarak gezilir, notlu pencere bağlantıyla gönderilir
- **Canlı harita:** havalimanlarının son ölçümleri, radar ve depremler

- **Havadar'ın kendi tahmini:** önümüzdeki 7 günün en yüksek sıcaklığı üç modelin ortalamasıdır, çevredeki havalimanlarının son 30 günlük şaşma payıyla her gece düzeltilir (`veri/hafta.py`, `site/tahmin.js`). Havalimanından uzaklaştıkça düzeltme zayıflar. `veri/kiyas.py` bunu, istasyonu ölçümü yokmuş gibi sayarak da sınar: ortalama şaşma en iyi tek modele göre yarın için %5, 5 gün sonrası için %13 daha az
- **Tahmine güven notu:** Her günün yanında yüksek, orta ya da düşük. Sıcaklık ve yağışa birlikte bakar. Bir yıllık havalimanı ölçümüyle hesaplanır, her ay GitHub Actions ile kendiliğinden yenilenir
- Yol havası (iki şehir arasında, varış saatine göre), spor saatleri, gün batımı ve yıldızlar, geçmiş yıllarda bugün
- Resimli paylaşım kartı, büyük yazı ve sesli okuma
- Saat saat 24 saat, 14 günlük tahmin, kayıtlı şehirler ve konum
- Ne giymeli, çamaşır, araba yıkama, yürüyüş gibi günlük öneriler
- Rüzgâr, hava kalitesi, UV, gün ışığı, nem ve kıyı şehirlerinde deniz
- Tehlikeli hava uyarıları (tahminden otomatik, resmî uyarı değildir)
- Hafta sonu planı, iki şehri karşılaştırma, deniz, bahçe ve kayak bölümleri
- 48 saatlik hareketli yağış tahmini haritası
- İl haritasında sıcaklık, rüzgâr, hava kalitesi, kar kalınlığı ve normalden fark
- Planla menüsü: planlar, resmî tatiller, yol, yayla ve kamp, çay ve fındık, fotoğraf ışığı, güneş ve hava kalitesi
- Bağlantı yokken son tahmin, yaşı yazılarak
- Son 7 günün tahmini tuttu mu, gün gün karşılaştırma
- Tahminin en çok ve en az tuttuğu yerler, harita ve liste
- Şehrin 1981'den bu yana nasıl ısındığı (NASA POWER)
- Türkiye haritası ve üç büyük modelin aynı fikirde olup olmadığı
- Yedi coğrafi bölgeye özel gündüz, gece, sonbahar, kış ve kar manzaraları; o günün havasına göre giyinen kedi, hava ikonları (ChatGPT ile üretildi), telefona kurulabilir
- Buzlu cam görünümü; yazı karşıtlığı tüm manzaralarda ölçüldü
- Önümüzdeki üç ayın görünümü: ECMWF SEAS5 mevsim tahmininin 51 senaryosu, normalle karşılaştırmalı
- Tahminlerin son bir yılda gerçekte ne kadar tuttuğu

## Karne neyi ölçüyor?

- 1-7 gün önceden yapılan tahminlerin en yüksek sıcaklıktaki ortalama hatası
- Avrupa (ECMWF), ABD (GFS) ve Almanya (ICON) modellerinin karşılaştırması
- "Hava aynı kalır" varsayımına göre tahminin gerçekten işe yarayıp yaramadığı
- "Yağış var" dendiğinde kaç kez yağdığı

## Çalıştırma

```
python veri/indir.py 2026-12-27
python veri/hesapla.py 2026-12-27
python veri/bulgular.py 2026-12-27
python veri/yerler.py
python veri/harita.py
python -m http.server 5178 --directory site
```

Python 3.12, `numpy` ve `pandas` gerekir. Tarih, bir yıllık dönemin son günüdür. İndirme yarıda kalırsa aynı komut kaldığı yerden sürer.

## Yöntem ve sınırlar

- Ölçümler METAR raporlarından gelir ve tam dereceye yuvarlanmıştır.
- Yalnızca 09.00-18.00 arası kıyaslanır, çünkü bazı havalimanları gece rapor vermez.
- Tahminler ham model çıktısıdır. Hava durumu uygulamaları bunları ayrıca düzeltebilir.
- Yağışlı gün: ölçümde en az bir yağış raporu, tahminde toplam en az 1 mm.
- Güven: sıcaklıkta en fazla 2° şaşan ve yağış var/yok bilgisini doğru veren tahmin tutmuş sayılır. 100 günün 75'i ve üstü yüksek, 55-74 orta, altı düşük.
- Havalimanının havası, özellikle dağlık yerlerde, şehir merkezinden farklı olabilir.
- Mevsim görünümü bir eğilimdir. Aylar tek modelden (SEAS5), haftalar ayrı bir modelden (EC46) alınır.

## Kaynaklar

[Open-Meteo](https://open-meteo.com/) (CC BY 4.0), Copernicus ERA5, [OSRM](https://project-osrm.org/) ve [OpenStreetMap](https://www.openstreetmap.org/copyright), [Iowa Environmental Mesonet](https://mesonet.agron.iastate.edu/). Yapay zekâ desteğiyle (Claude) geliştirildi.
