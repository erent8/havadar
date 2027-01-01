"""Son 7 günün tahmini tuttu mu? Her gece GitHub'da çalışır, site/data/hafta.json dosyasını yazar.

Kurallar hesapla.py ile aynı. Sıcaklık Havadar'ın kendi tahminidir: üç modelin ortalaması, son 30 günün şaşma payı düşülmüş.
Yağış, istasyonda geçen yıl en çok tutan modelden gelir. "duz" bugünden sonraki 1-7 gün için sitenin kullandığı paylardır.
Bütün istasyonlar tek sorguda istenir, böylece açık servisler yorulmaz.
"""
import json, urllib.parse
import numpy as np
from datetime import datetime, timedelta, timezone
from pathlib import Path
import pandas as pd
import hesapla as H
from kiyas import duzelt, uzaklik
from indir import getir

VERI = H.KOK / "site" / "data"
GERI = 41  # 30 günlük pay + son 7 gün + tahmin süresi

def main():
    bugun = (datetime.now(timezone.utc) + timedelta(hours=3)).date(); a, b = bugun - timedelta(days=GERI), bugun + timedelta(days=1)
    ist = [json.loads((VERI / f"{s['kod']}.json").read_bytes()) for s in json.loads((VERI / "istasyonlar.json").read_bytes())["istasyonlar"]]
    klasor = H.KOK / ".onbellek" / "hafta"; klasor.mkdir(parents=True, exist_ok=True)
    csv = getir("https://mesonet.agron.iastate.edu/cgi-bin/request/asos.py?" + urllib.parse.urlencode(
        [("station", s["kod"]) for s in ist] + [("data", "tmpc"), ("data", "wxcodes"), ("year1", a.year), ("month1", a.month), ("day1", a.day),
         ("year2", b.year), ("month2", b.month), ("day2", b.day), ("tz", "Etc/UTC"), ("format", "onlycomma"), ("latlon", "no"),
         ("missing", "null"), ("trace", "null"), ("report_type", 3), ("report_type", 4)])).decode().splitlines()
    tahmin = json.loads(getir("https://previous-runs-api.open-meteo.com/v1/forecast?" + urllib.parse.urlencode(
        dict(latitude=",".join(str(s["enlem"]) for s in ist), longitude=",".join(str(s["boylam"]) for s in ist), elevation=",".join(str(s["yukseklik"]) for s in ist),
             hourly=",".join([f"temperature_2m_previous_day{g}" for g in range(1, 8)] + ["precipitation_previous_day1"]), models=",".join(H.KISA), past_days=GERI, forecast_days=1, timezone="Europe/Istanbul")), 150))
    olc, yag, T, P, saat = {}, {}, {}, {}, {}
    cikti, soz = {}, {}
    for s, t in zip(ist, tahmin):
        kod = s["kod"]; yol = klasor / f"{kod}.csv"; yol.write_text("\n".join([csv[0]] + [x for x in csv[1:] if x.startswith(kod + ",")]), encoding="utf-8")
        saatlik, yagis = H.olcum_oku(yol)
        if saatlik.empty: continue
        model = max((m for m in H.KISA if s["guven"][H.KISA[m]][0] is not None), key=lambda m: s["guven"][H.KISA[m]][0], default=None)
        if not model: continue
        h = pd.DataFrame(t["hourly"]); h.index = pd.to_datetime(h.pop("time")); h = h.apply(pd.to_numeric, errors="coerce")
        olc[kod], yag[kod] = H.gunluk_max(saatlik), yagis
        for m in H.KISA:
            for g in range(1, 8): T.setdefault((m, g), {})[kod] = H.gunluk_max(h[f"temperature_2m_previous_day{g}_{m}"].reindex(saatlik.index))
        gun = h[(h.index.normalize() == pd.Timestamp(bugun)) & (h.index.hour >= 9) & (h.index.hour <= 18)]
        saat[kod] = np.mean([gun[f"temperature_2m_previous_day1_{m}"].max() if gun[f"temperature_2m_previous_day1_{m}"].count() == 10 else np.nan for m in H.KISA])
        p = h.loc[(h.index.hour >= 10) & (h.index.hour <= 18), f"precipitation_previous_day1_{model}"]; p = p.groupby(p.index.normalize()).agg(["sum", "count"]); P[kod] = p.loc[p["count"] == 9, "sum"] >= 1
    kodlar = [s["kod"] for s in ist if s["kod"] in P]; gunler = pd.date_range(bugun - timedelta(days=GERI), bugun); tablo = lambda x: pd.DataFrame(x).reindex(index=gunler, columns=kodlar).astype(float)
    O, km = tablo(olc), uzaklik([s for s in ist if s["kod"] in P]); ort, sap = {}, {}
    for g in range(1, 8):
        t = [x for x in (tablo(T[m, g]) for m in H.KISA) if x.notna().to_numpy().mean() > .5]; ort[g] = sum(t) / len(t); sap[g] = (ort[g] - O).rolling(30, min_periods=15).mean()
    payi = duzelt(sap[1].shift(2).to_numpy(), km, False); isi = ort[1] - payi  # yalnız o gün bilinenlerle
    son = pd.Timestamp(bugun - timedelta(days=1)); duz = {k: [None if not np.isfinite(sap[g].loc[son, k]) else round(float(sap[g].loc[son, k]), 2) for g in range(1, 8)] for k in kodlar}
    bugunku = duzelt(sap[1].shift(1).to_numpy()[-1:], km, False)[0]
    for j, kod in enumerate(kodlar):
        l = []
        for g in pd.date_range(bugun - timedelta(days=7), bugun - timedelta(days=1)):
            if not (np.isfinite(O.loc[g, kod]) and np.isfinite(isi.loc[g, kod]) and g in yag[kod].index and g in P[kod].index): continue
            ty, oy, tb, ob = bool(P[kod][g]), bool(yag[kod][g]), float(isi.loc[g, kod]), float(O.loc[g, kod])
            l.append({"g": str(g.date()), "tb": round(tb, 1), "ty": ty, "ob": ob, "oy": oy, "tuttu": bool(abs(tb - ob) <= 2 and ty == oy)})
        if len(l) >= 4: cikti[kod] = l
        # Bugünün sözü: bugün için dün yapılan tahmin. Gece aynı kuralla ölçümle karşılaştırılır.
        b1 = pd.Timestamp(bugun)
        if np.isfinite(saat[kod] - bugunku[j]) and b1 in P[kod].index: soz[kod] = {"tb": round(float(saat[kod] - bugunku[j]), 1), "ty": bool(P[kod][b1])}
    assert len(cikti) >= 25, f"yalnız {len(cikti)} istasyon var"
    assert sum(None not in v for v in duz.values()) >= 25, "düzeltme payları eksik"
    (VERI / "hafta.json").write_text(json.dumps({"bugun": str(bugun), "soz": soz, "duz": duz, "istasyon": cikti}, separators=(",", ":")), encoding="utf-8")
    print(bugun, len(cikti), "istasyon, tutan gün oranı %", round(100 * sum(x["tuttu"] for l in cikti.values() for x in l) / sum(map(len, cikti.values()))))

if __name__ == "__main__": main()
