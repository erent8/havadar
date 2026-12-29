"""İnen veriden karneleri hesaplar ve site/data/ içine yazar.

Kurallar
- Gün penceresi 09:00-18:00 (Türkiye saati). Bazı havalimanları gece rapor vermiyor.
- En yüksek sıcaklık iki tarafta da aynı saatlerden alınır; en az 8 saat ölçüm şart.
- Modeller yalnızca hepsinin tahmini bulunan günlerde kıyaslanır.
- Kıyas çizgisi "hava aynı kalır": N gün önce ölçülen değer tahmin sayılır.
- Yağışlı gün: ölçümde en az bir yağış raporu, tahminde toplam en az 1 mm.
- Güven: tahmin, sıcaklıkta en fazla 2 derece şaştıysa VE yağış var/yok bilgisini doğru verdiyse tutmuş sayılır.
"""
import io, json, sys
from pathlib import Path
import numpy as np
import pandas as pd
from istasyonlar import ISTASYONLAR, duzelt

KOK = Path(__file__).resolve().parent.parent
KISA = {"ecmwf_ifs025": "ecmwf", "gfs_seamless": "gfs", "icon_seamless": "icon"}
MEVSIM = {"kis": (12, 1, 2), "ilkbahar": (3, 4, 5), "yaz": (6, 7, 8), "sonbahar": (9, 10, 11)}
YAGIS = r"(?:RA|DZ|SN|SG|PL|GR|GS|UP)"

def olcum_oku(yol):
    d = pd.read_csv(yol, na_values="null")
    d["t"] = pd.to_datetime(d["valid"]) + pd.Timedelta(hours=3)
    d["tmpc"] = pd.to_numeric(d["tmpc"], errors="coerce")
    d.loc[~d["tmpc"].between(-45, 52), "tmpc"] = np.nan
    s = d.dropna(subset=["tmpc"]).assign(saat=lambda x: x.t.dt.round("h"))
    s["fark"] = (s.t - s.saat).abs()
    saatlik = s.sort_values("fark").drop_duplicates("saat").set_index("saat")["tmpc"].sort_index()
    saatlik = saatlik[(saatlik.index.hour >= 9) & (saatlik.index.hour <= 18)]
    w = d[(d.t.dt.hour >= 9) & (d.t.dt.hour < 18)]
    kod = w["wxcodes"].fillna("").astype(str).str.replace(r"\bVC\w+", "", regex=True)
    yagis = kod.str.contains(YAGIS).groupby(w.t.dt.normalize()).agg(["max", "size"])
    return saatlik, yagis.loc[yagis["size"] >= 8, "max"]

def gunluk_max(s):
    g = s.dropna().groupby(s.dropna().index.normalize()).agg(["max", "size"])
    return g.loc[g["size"] >= 8, "max"]

def r(x, n=2): return None if x is None or not np.isfinite(x) else round(float(x), n)

def ozet(gunler, olc, thm, kal):
    cikti = {"n": [], "aynikalir": [], "model": {m: {"hata": [], "isabet": [], "sapma": []} for m in KISA.values()}}
    for g in range(1, 8):
        t = pd.DataFrame({m: thm[m, g] for m in KISA.values()}).reindex(gunler).dropna(axis=1, how="all")
        t = t.assign(_o=olc, _k=kal[g]).dropna()
        cikti["n"].append(len(t)); cikti["aynikalir"].append(r((t._k - t._o).abs().mean()))
        for m, c in cikti["model"].items():
            f = t[m] - t._o if m in t else pd.Series(dtype=float)
            c["hata"].append(r(f.abs().mean())); c["isabet"].append(r(100 * (f.abs() <= 2).mean() if len(f) else None, 0)); c["sapma"].append(r(f.mean()))
    return cikti

def istasyon(kod, klasor):
    saatlik, yagis = olcum_oku(klasor / f"{kod}.csv")
    olc = gunluk_max(saatlik)
    thm, yag, bas, son = {}, {}, None, None
    for model, m in KISA.items():
        h = pd.DataFrame(json.loads((klasor / f"{kod}_{model}.json").read_bytes())["hourly"])
        h.index = pd.to_datetime(h.pop("time")) + pd.Timedelta(hours=3)
        h = h.apply(pd.to_numeric, errors="coerce"); bas, son = h.index[0].normalize(), h.index[-24].normalize()
        for g in range(1, 8): thm[m, g] = gunluk_max(h[f"temperature_2m_previous_day{g}"].reindex(saatlik.index))
        p = h[(h.index.hour >= 10) & (h.index.hour <= 18)]  # her değer bir önceki saatin toplamı
        ek = pd.DataFrame(json.loads((klasor / f"{kod}_{model}_yagis.json").read_bytes())["hourly"])
        ek.index = pd.to_datetime(ek.pop("time")) + pd.Timedelta(hours=3)
        p = p.join(ek.apply(pd.to_numeric, errors="coerce"))
        for g in range(1, 8):
            t = p[f"precipitation_previous_day{g}"].groupby(p.index.normalize()).agg(["sum", "count"])
            yag[m, g] = t.loc[t["count"] == 9, "sum"] >= 1
    tum = pd.date_range(bas, son); kal = {g: olc.shift(g, freq="D") for g in range(1, 8)}
    d = {"tum": ozet(tum, olc, thm, kal)}
    if d["tum"]["n"][0] < 200: return None
    for ad, aylar in MEVSIM.items(): d[ad] = ozet(tum[tum.month.isin(aylar)], olc, thm, kal)
    yagmur = {}
    for g in (1, 3, 5):
        t = pd.DataFrame({m: yag[m, g] for m in KISA.values()}).assign(_o=yagis).reindex(tum).dropna().astype(bool)
        yagmur[g] = {m: [int((t[m] & t._o).sum()), int((t[m] & ~t._o).sum()), int((~t[m] & t._o).sum()), int((~t[m] & ~t._o).sum())] for m in KISA.values()}
    guven = {m: [] for m in KISA.values()}
    for g in range(1, 8):
        t = pd.DataFrame({f"s{m}": thm[m, g] for m in guven} | {f"y{m}": yag[m, g] for m in guven}).reindex(tum).dropna(axis=1, how="all")
        t = t.assign(_o=olc, _y=yagis).dropna()
        for m, l in guven.items():
            var = f"s{m}" in t and f"y{m}" in t and len(t) >= 150
            l.append(r(100 * (((t[f"s{m}"] - t._o).abs() <= 2) & (t[f"y{m}"].astype(bool) == t._y.astype(bool))).mean(), 0) if var else None)
    dizi = lambda s: [r(x, 1) for x in s.reindex(tum)]
    return {"ozet": d, "guven": guven, "yagmur": yagmur, "gun": {"bas": str(bas.date()), "olcum": dizi(olc),
            "tahmin": {m: {str(g): dizi(thm[m, g]) for g in (1, 3, 5)} for m in KISA.values()}}}

def main():
    klasor = KOK / ".onbellek" / sys.argv[1] if len(sys.argv) > 1 else max(p for p in (KOK / ".onbellek").iterdir() if p.is_dir())
    cikis = KOK / "site" / "data"; cikis.mkdir(parents=True, exist_ok=True)
    ag = {s["id"]: duzelt(s) for s in json.loads((klasor / "ag.json").read_bytes())["data"]}; dizin = []
    for kod, (ad, il) in ISTASYONLAR.items():
        if not all((klasor / f"{kod}_{m}{e}.json").exists() for m in KISA for e in ("", "_yagis")): continue
        k = istasyon(kod, klasor)
        if not k: print(kod, ad, "yetersiz ölçüm, atlandı"); continue
        # Üç model de aynı yöne 3 dereceden çok sapıyorsa istasyonun konumu ya da ölçümü bozuktur
        if min(abs(m["sapma"][0]) for m in k["ozet"]["tum"]["model"].values()) > 3: print(kod, ad, "şüpheli istasyon, atlandı"); continue
        bilgi = {"kod": kod, "ad": ad, "il": il, "enlem": round(ag[kod]["latitude"], 4), "boylam": round(ag[kod]["longitude"], 4), "yukseklik": ag[kod]["elevation"]}
        (cikis / f"{kod}.json").write_text(json.dumps({**bilgi, **k}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        o = k["ozet"]["tum"]
        dizin.append({**bilgi, "n": o["n"][0], "hata": {m: [c["hata"][i] for i in (0, 2, 4)] for m, c in o["model"].items()},
                      "guven": [max((v[i] for v in k["guven"].values() if v[i] is not None), default=None) for i in range(7)]})
    (cikis / "istasyonlar.json").write_text(json.dumps({"donem": [k["gun"]["bas"], klasor.name], "istasyonlar": dizin}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(dizin), "istasyon yazıldı")

if __name__ == "__main__": main()
