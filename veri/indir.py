"""Bir yıllık ölçümleri ve geçmiş tahminleri indirir, .onbellek/ içinde saklar.

Ölçüm : havalimanı METAR raporları (Iowa Environmental Mesonet)
Tahmin: Open-Meteo Previous Runs API (1-7 gün önce yapılmış tahminler)
Yarıda kesilirse yeniden çalıştırın; inen dosyalar tekrar indirilmez.
"""
import http.client
import json, sys, threading, time, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
from pathlib import Path
from istasyonlar import ISTASYONLAR, duzelt

KOK = Path(__file__).resolve().parent.parent
MODELLER = ["ecmwf_ifs025", "gfs_seamless", "icon_seamless"]
BITIS = date.fromisoformat(sys.argv[1]) if len(sys.argv) > 1 else date.today() - timedelta(days=2)
BASLANGIC = BITIS - timedelta(days=364)
ONBELLEK = KOK / ".onbellek" / str(BITIS)
EN_AZ_RAPOR = 2500  # yılda bundan az rapor varsa istasyonu atla
kilit, siradaki = threading.Lock(), [0.0]

def getir(url, sure=60):
    for deneme in range(12):
        try:
            with urllib.request.urlopen(url, timeout=sure) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503, 504): raise
            time.sleep(20 if e.code == 429 else min(60, 5 * (deneme + 1)))
        except (OSError, http.client.HTTPException):   # yarıda kesilen indirme de yeniden denenir
            time.sleep(min(60, 5 * (deneme + 1)))
    raise RuntimeError("indirilemedi: " + url[:120])

def sira_bekle(aralik=3.0):
    """Açık servisin dakikalık kotasının (600 birim, sorgu başına ~26) altında kal."""
    with kilit:
        an = max(time.time(), siradaki[0]); siradaki[0] = an + aralik
    time.sleep(max(0, an - time.time()))

def yaz(yol, veri):
    gecici = yol.with_suffix(".tmp"); gecici.write_bytes(veri); gecici.replace(yol)

def olcum(kod):
    yol = ONBELLEK / f"{kod}.csv"
    if not yol.exists():
        a, b = BASLANGIC - timedelta(days=8), BITIS + timedelta(days=1)
        yaz(yol, getir("https://mesonet.agron.iastate.edu/cgi-bin/request/asos.py?" + urllib.parse.urlencode(
            [("station", kod), ("data", "tmpc"), ("data", "wxcodes"), ("year1", a.year), ("month1", a.month), ("day1", a.day),
             ("year2", b.year), ("month2", b.month), ("day2", b.day), ("tz", "Etc/UTC"), ("format", "onlycomma"),
             ("latlon", "no"), ("missing", "null"), ("trace", "null"), ("report_type", 3), ("report_type", 4)])))
    return yol.read_bytes().count(b"\n") - 1

def tahmin(kod, ist, model, ek=False):
    """ek: ara günlerin yağışı. Güven notu 1-7 günün hepsinde sıcaklık ve yağışa birlikte bakar."""
    yol = ONBELLEK / f"{kod}_{model}{'_yagis' if ek else ''}.json"
    if yol.exists(): return  # servis eşzamanlı sorguyu sınırlıyor, o yüzden tek sıra
    sira_bekle()
    deg = [f"precipitation_previous_day{g}" for g in (2, 4, 6, 7)] if ek else \
          [f"temperature_2m_previous_day{g}" for g in range(1, 8)] + [f"precipitation_previous_day{g}" for g in (1, 3, 5)]
    yaz(yol, getir("https://previous-runs-api.open-meteo.com/v1/forecast?" + urllib.parse.urlencode(
        dict(latitude=ist["latitude"], longitude=ist["longitude"], elevation=ist["elevation"], hourly=",".join(deg),
             models=model, start_date=BASLANGIC, end_date=BITIS, timezone="GMT"))))
    print("  tahmin indi:", kod, model, "yağış" if ek else "", flush=True)

def main():
    ONBELLEK.mkdir(parents=True, exist_ok=True)
    ag = ONBELLEK / "ag.json"
    if not ag.exists(): yaz(ag, getir("https://mesonet.agron.iastate.edu/api/1/network/TR__ASOS.json"))
    liste = {s["id"]: duzelt(s) for s in json.loads(ag.read_bytes())["data"] if s["id"] in ISTASYONLAR}
    with ThreadPoolExecutor(3) as olcumcu, ThreadPoolExecutor(1) as tahminci:
        isler = []
        def bir(kod):
            n = olcum(kod)
            print(kod, n, "rapor" if n >= EN_AZ_RAPOR else "rapor -> atlandı", flush=True)
            if n >= EN_AZ_RAPOR:
                isler.extend(tahminci.submit(tahmin, kod, liste[kod], m, ek) for m in MODELLER for ek in (False, True))
        for f in [olcumcu.submit(bir, k) for k in sorted(liste, key=lambda k: k != "LTFO")]: f.result()
        for f in isler: f.result()
    print("TAMAM", flush=True)

if __name__ == "__main__": main()
