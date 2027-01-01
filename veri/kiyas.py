"""Havadar'ın kendi tahmini gerçekten daha iyi mi? Bir yıllık ölçümle sınar, sonucu yazdırır.

python veri/kiyas.py 2026-12-27          eldeki üç modelle
python veri/kiyas.py 2026-12-27 indir    sitenin önceki kaynağı (best_match) de indirilip kıyaslanır

İki durum: havalimanının kendisi ve "ölçümü yokmuş gibi" (yalnız başka havalimanlarından düzeltme alınır).
"""
import json, sys, time, urllib.parse
import numpy as np
import pandas as pd
import bulgular as B
import hesapla as H

YARICAP, YUMUSAK, BOLGE, KENDI, YAKIN = 250, 20, .5, .75, 30  # site/tahmin.js ile aynı

def uzaklik(ist):
    e, b = (np.radians([s[k] for s in ist]) for k in ("enlem", "boylam"))
    return 2 * 6371 * np.arcsin(np.sqrt(np.sin((e[:, None] - e) / 2) ** 2 + np.cos(e[:, None]) * np.cos(e) * np.sin((b[:, None] - b) / 2) ** 2))

def duzelt(sapma, km, kendisiz):
    """sapma: gün x istasyon. Uzaklıkla azalan bölge payı, 30 km içinde en yakın havalimanının kendi payı."""
    d = km + (np.eye(len(km)) * 1e9 if kendisiz else 0); ok = np.isfinite(sapma); s = np.where(ok, sapma, 0)
    w = (d <= YARICAP) / (d ** 2 + YUMUSAK ** 2); say = ok @ w.T; bolge = BOLGE * (s @ w.T) / np.where(say > 0, say, np.nan)
    j = d.argmin(1); p = KENDI * np.clip(1 - d.min(1) / YAKIN, 0, 1) * ok[:, j]; return p * s[:, j] + (1 - p) * bolge

def simdiki(klasor, ist, O):
    """Sitenin önceki kaynağının 1-7 gün önceki tahminleri."""
    from indir import getir, yaz
    T = {g: {} for g in range(1, 8)}
    for s in ist:
        yol = klasor / f"{s['kod']}_best_match.json"
        if not yol.exists():
            yaz(yol, getir("https://previous-runs-api.open-meteo.com/v1/forecast?" + urllib.parse.urlencode(dict(latitude=s["enlem"], longitude=s["boylam"], elevation=s["yukseklik"],
                hourly=",".join(f"temperature_2m_previous_day{g}" for g in T), start_date=O.index[0].date(), end_date=O.index[-1].date(), timezone="GMT")))); time.sleep(3.5)
        h = pd.DataFrame(json.loads(yol.read_bytes())["hourly"]); h.index = pd.to_datetime(h.pop("time")) + pd.Timedelta(hours=3); saatlik, _ = H.olcum_oku(klasor / f"{s['kod']}.csv")
        for g in T: T[g][s["kod"]] = H.gunluk_max(pd.to_numeric(h[f"temperature_2m_previous_day{g}"], errors="coerce").reindex(saatlik.index))
    return {g: pd.DataFrame(v).reindex(O.index).astype(float) for g, v in T.items()}

def main():
    klasor = H.KOK / ".onbellek" / sys.argv[1]; ist, O, _, T, _ = B.topla(klasor); K = [s["kod"] for s in ist]; O = O[K]; km = uzaklik(ist); bm = simdiki(klasor, ist, O) if len(sys.argv) > 2 else None
    for g in range(1, 8):
        mm = [m for m in B.M if T[m, g].notna().any().any()]; ort = sum(T[m, g][K] for m in mm) / len(mm); sap = (ort - O).shift(g + 1).rolling(30, min_periods=15).mean().to_numpy()
        a = {"kendi yerinde": ort - duzelt(sap, km, False), "ölçümsüz yerde": ort - duzelt(sap, km, True), "ortalama": ort} | {m: T[m, g][K] for m in mm} | ({"önceki": bm[g][K]} if bm else {})
        w = O.notna()
        for v in a.values(): w &= v.notna()
        e = {k: (v - O).abs() for k, v in a.items()}; taban = "önceki" if bm else min(mm, key=lambda m: B.ort(e[m], w))
        print(g, "gün, n", int(w.sum().sum()), "|", ", ".join(f"{k} {B.ort(v, w):.2f}" for k, v in e.items()), "| kıyas:", taban, *(f"{k} {B.ort(e[k] - e[taban], w):+.3f} {B.aralik(e[k] - e[taban], w)}" for k in ("kendi yerinde", "ölçümsüz yerde")))

if __name__ == "__main__": main()
