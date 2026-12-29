"""Son 7 günün tahmini tuttu mu? Her gece GitHub'da çalışır, site/data/hafta.json dosyasını yazar.

Kurallar hesapla.py ile aynı. Her istasyonda geçen yıl en çok tutan modelin bir gün önceki tahmini kullanılır.
Bütün istasyonlar tek sorguda istenir, böylece açık servisler yorulmaz.
"""
import json, urllib.parse
from datetime import datetime, timedelta, timezone
from pathlib import Path
import pandas as pd
import hesapla as H
from indir import getir

VERI = H.KOK / "site" / "data"

def main():
    bugun = (datetime.now(timezone.utc) + timedelta(hours=3)).date(); a, b = bugun - timedelta(days=8), bugun + timedelta(days=1)
    ist = [json.loads((VERI / f"{s['kod']}.json").read_bytes()) for s in json.loads((VERI / "istasyonlar.json").read_bytes())["istasyonlar"]]
    klasor = H.KOK / ".onbellek" / "hafta"; klasor.mkdir(parents=True, exist_ok=True)
    csv = getir("https://mesonet.agron.iastate.edu/cgi-bin/request/asos.py?" + urllib.parse.urlencode(
        [("station", s["kod"]) for s in ist] + [("data", "tmpc"), ("data", "wxcodes"), ("year1", a.year), ("month1", a.month), ("day1", a.day),
         ("year2", b.year), ("month2", b.month), ("day2", b.day), ("tz", "Etc/UTC"), ("format", "onlycomma"), ("latlon", "no"),
         ("missing", "null"), ("trace", "null"), ("report_type", 3), ("report_type", 4)])).decode().splitlines()
    tahmin = json.loads(getir("https://previous-runs-api.open-meteo.com/v1/forecast?" + urllib.parse.urlencode(
        dict(latitude=",".join(str(s["enlem"]) for s in ist), longitude=",".join(str(s["boylam"]) for s in ist), elevation=",".join(str(s["yukseklik"]) for s in ist),
             hourly="temperature_2m_previous_day1,precipitation_previous_day1", models=",".join(H.KISA), past_days=8, forecast_days=1, timezone="Europe/Istanbul"))))
    cikti, soz = {}, {}
    for s, t in zip(ist, tahmin):
        kod = s["kod"]; yol = klasor / f"{kod}.csv"; yol.write_text("\n".join([csv[0]] + [x for x in csv[1:] if x.startswith(kod + ",")]), encoding="utf-8")
        saatlik, yagis = H.olcum_oku(yol)
        if saatlik.empty: continue
        olc = H.gunluk_max(saatlik); model = max((m for m in H.KISA if s["guven"][H.KISA[m]][0] is not None), key=lambda m: s["guven"][H.KISA[m]][0], default=None)
        if not model: continue
        h = pd.DataFrame(t["hourly"]); h.index = pd.to_datetime(h.pop("time")); h = h.apply(pd.to_numeric, errors="coerce")
        isi = H.gunluk_max(h[f"temperature_2m_previous_day1_{model}"].reindex(saatlik.index))
        p = h.loc[(h.index.hour >= 10) & (h.index.hour <= 18), f"precipitation_previous_day1_{model}"]; p = p.groupby(p.index.normalize()).agg(["sum", "count"])
        l = []
        for g in pd.date_range(bugun - timedelta(days=7), bugun - timedelta(days=1)):
            if not (g in olc.index and g in yagis.index and g in isi.index and g in p.index and p.loc[g, "count"] == 9): continue
            ty, oy = bool(p.loc[g, "sum"] >= 1), bool(yagis[g])
            l.append({"g": str(g.date()), "tb": round(float(isi[g]), 1), "ty": ty, "ob": float(olc[g]), "oy": oy, "tuttu": bool(abs(isi[g] - olc[g]) <= 2 and ty == oy)})
        if len(l) >= 4: cikti[kod] = l
        # Bugünün sözü: bugün için dün yapılan tahmin. Gece aynı kuralla ölçümle karşılaştırılır.
        b1 = pd.Timestamp(bugun); gun = h.loc[(h.index.normalize() == b1) & (h.index.hour >= 9) & (h.index.hour <= 18), f"temperature_2m_previous_day1_{model}"]
        if gun.count() == 10 and b1 in p.index and p.loc[b1, "count"] == 9: soz[kod] = {"tb": round(float(gun.max()), 1), "ty": bool(p.loc[b1, "sum"] >= 1)}
    assert len(cikti) >= 25, f"yalnız {len(cikti)} istasyon var"
    (VERI / "hafta.json").write_text(json.dumps({"bugun": str(bugun), "soz": soz, "istasyon": cikti}, separators=(",", ":")), encoding="utf-8")
    print(bugun, len(cikti), "istasyon, tutan gün oranı %", round(100 * sum(x["tuttu"] for l in cikti.values() for x in l) / sum(map(len, cikti.values()))))

if __name__ == "__main__": main()
