"""Proje sayfasındaki bulguları hesaplar: site/data/bulgular.json

Kurallar hesapla.py ile aynıdır. Ek kurallar
- Bütün yöntemler aynı günlerde kıyaslanır.
- Düzeltme yalnız tahmin yapılırken bilinen günlere bakar: G gün önceki tahmin için en son G+1 gün öncesinin hatası kullanılır.
- Aralıklar, 14 günlük bloklarla 1000 kez yeniden örneklenerek bulunur; istasyonlar aynı günü paylaştığı için gün seçilir.
"""
import json, sys
import numpy as np
import pandas as pd
import hesapla as H

M = list(H.KISA.values()); ACIK = {"ecmwf": "Avrupa", "gfs": "ABD", "icon": "Almanya"}

def topla(klasor):
    ist = json.loads((H.KOK / "site/data/istasyonlar.json").read_bytes())["istasyonlar"]; O, Y, T, P = {}, {}, {}, {}
    for s in ist:
        k = s["kod"]; saatlik, Y[k] = H.olcum_oku(klasor / f"{k}.csv"); O[k] = H.gunluk_max(saatlik)
        for model, m in H.KISA.items():
            h = pd.DataFrame(json.loads((klasor / f"{k}_{model}.json").read_bytes())["hourly"]); h.index = pd.to_datetime(h.pop("time")) + pd.Timedelta(hours=3)
            h = h.apply(pd.to_numeric, errors="coerce"); gunler = pd.date_range(h.index[0].normalize(), h.index[-24].normalize())
            for g in range(1, 8): T.setdefault((m, g), {})[k] = H.gunluk_max(h[f"temperature_2m_previous_day{g}"].reindex(saatlik.index))
            p = h[(h.index.hour >= 10) & (h.index.hour <= 18)]
            t = p["precipitation_previous_day1"].groupby(p.index.normalize()).agg(["sum", "count"]); P.setdefault(m, {})[k] = t.loc[t["count"] == 9, "sum"]
    df = lambda d: pd.DataFrame(d).reindex(gunler).astype(float)
    return ist, df(O), df(Y), {k: df(v) for k, v in T.items()}, {k: df(v) for k, v in P.items()}

def duzelt(t, o, g, pencere=30):
    return t - (t - o).shift(g + 1).rolling(pencere, min_periods=pencere // 2).mean()

def ort(x, w): return float(np.nanmean(x.where(w).to_numpy()))

def aralik(fark, w, tekrar=1000, blok=14):
    """Gün bloklarını yeniden örnekleyerek ortalama farkın yüzde 95 aralığı."""
    a = fark.where(w); top, say = a.sum(axis=1).to_numpy(), a.notna().sum(axis=1).to_numpy(); n = len(top); r = np.random.default_rng(1)
    bas = r.integers(0, n, (tekrar, -(-n // blok))); i = ((bas[:, :, None] + np.arange(blok)) % n).reshape(tekrar, -1)[:, :n]
    return [round(float(x), 3) for x in np.percentile(top[i].sum(1) / say[i].sum(1), [2.5, 97.5])]

def main():
    klasor = H.KOK / ".onbellek" / sys.argv[1]; ist, O, Y, T, P = topla(klasor); c = {"donem": [str(O.index[0].date()), str(O.index[-1].date())], "istasyon": len(ist), "olcum": int(O.notna().sum().sum())}
    # 1. Tahmin kaç gün önceden işe yarıyor?
    c["gun"] = []
    for g in range(1, 8):
        w = O.notna() & O.shift(g).notna(); mm = [m for m in M if T[m, g].notna().any().any()]
        for m in mm: w &= T[m, g].notna()
        c["gun"].append({"g": g, "n": int(w.sum().sum()), "ayni": round(ort((O.shift(g) - O).abs(), w), 2), "ayni2": round(100 * ort(((O.shift(g) - O).abs() <= 2).astype(float), w)),
                         "hata": {m: round(ort((T[m, g] - O).abs(), w), 2) for m in mm}, "iki": {m: round(100 * ort(((T[m, g] - O).abs() <= 2).astype(float), w)) for m in mm}})
    # 2. Üç model birlikte ve düzeltilmiş
    c["birlik"] = []
    for g in (1, 3, 5):
        s = {m: T[m, g] for m in M}; s["ort"] = sum(T[m, g] for m in M) / 3
        for m in (*M, "ort"): s[m + "+"] = duzelt(s[m], O, g)
        w = O.notna()
        for v in s.values(): w &= v.notna()
        e = {k: (v - O).abs() for k, v in s.items()}; tek = min(M, key=lambda m: ort(e[m], w)); f = e["ort+"] - e[tek]
        kazanan = sum(np.nanmean(e["ort+"][k].where(w[k])) < np.nanmean(e[tek][k].where(w[k])) for k in O)
        c["birlik"].append({"g": g, "n": int(w.sum().sum()), "tek": tek, "hata": {k: round(ort(v, w), 2) for k, v in e.items()}, "iki": {k: round(100 * ort((v <= 2).astype(float), w)) for k, v in e.items()},
                            "fark": round(ort(f, w), 3), "aralik": aralik(f, w), "kazanan": int(kazanan)})
        print("pencere", g, {p: round(ort((duzelt(s["ort"], O, g, p) - O).abs(), w), 3) for p in (14, 20, 30, 45, 60)})
    # 3. Yağmur: 1 mm ve daha düşük eşikler
    c["yagmur"] = {}
    w = Y.notna()
    for m in M: w &= P[m].notna()
    for es in (.1, .2, .5, 1, 2):
        c["yagmur"][str(es)] = {}
        for m in M:
            d, o = (P[m] >= es) & w, (Y == 1) & w; a, b, k = int((d & o).sum().sum()), int((d & ~o).sum().sum()), int((~d & o & w).sum().sum())
            c["yagmur"][str(es)][m] = {"dogru": a, "bos": b, "kacan": k, "tuttu": round(100 * a / (a + b)), "yakaladi": round(100 * a / (a + k))}
    c["yagmurgun"] = [int(w.sum().sum()), int(((Y == 1) & w).sum().sum())]
    # 4. Modeller aynı fikirdeyken
    c["fikir"] = []
    x = np.stack([T[m, 3].to_numpy() for m in M]); acik = pd.DataFrame(x.max(0) - x.min(0), O.index, O.columns); w = O.notna() & acik.notna(); e = (sum(T[m, 3] for m in M) / 3 - O).abs()
    for ad, a, b in (("1° içinde", 0, 1), ("1-2°", 1, 2), ("2-3°", 2, 3), ("3-4°", 3, 4), ("4° üstü", 4, 99)):
        q = w & (acik > a if a else acik >= 0) & (acik <= b); c["fikir"].append({"ad": ad, "n": int(q.sum().sum()), "hata": round(ort(e, q), 2), "iki": round(100 * ort((e <= 2).astype(float), q))})
    # 5. Yer: her havalimanında bir gün önceki tahminlerin ortalama şaşması
    w = O.notna()
    for m in M: w &= T[m, 1].notna()
    c["yer"] = [{"ad": s["ad"], "e": s["enlem"], "b": s["boylam"], "h": round(ort((T[t, 1][[s["kod"]]] - O[[s["kod"]]]).abs(), w[[s["kod"]]]), 2), "s": {m: round(ort(T[m, 1][[s["kod"]]] - O[[s["kod"]]], w[[s["kod"]]]), 1) for m in M}} for t in [min(M, key=lambda m: ort((T[m, 1] - O).abs(), w))] for s in ist]
    c["mevsim"] = {ad: {m: round(ort((T[m, 1] - O).abs(), w & np.array(O.index.month.isin(ay))[:, None]), 2) for m in M} for ad, ay in H.MEVSIM.items()}
    (H.KOK / "site/data/bulgular.json").write_text(json.dumps(c, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"); return c

if __name__ == "__main__":
    c = main()
    for k, v in c.items():
        if k != "yer": print(k, json.dumps(v, ensure_ascii=False))
    y = sorted(c["yer"], key=lambda s: s["h"]); print([(s["ad"], s["h"], s["s"]) for s in y[:5] + y[-6:]])
