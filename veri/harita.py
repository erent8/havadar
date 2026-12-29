"""Türkiye sınırını Natural Earth (kamu malı) verisinden sadeleştirip site/data/harita.json yazar."""
import json, math, urllib.request
from pathlib import Path
d = json.load(urllib.request.urlopen("https://cdn.jsdelivr.net/npm/world-atlas@2/countries-10m.json", timeout=40))
o, k = d["transform"]["translate"], d["transform"]["scale"]
def yay(i):
    a, x, y, p = d["arcs"][i if i >= 0 else ~i], 0, 0, []
    for dx, dy in a: x += dx; y += dy; p.append((x * k[0] + o[0], y * k[1] + o[1]))
    return p if i >= 0 else p[::-1]
def izdusum(b, e): return ((b - 25.6) * math.cos(math.radians(39)) * 50, (42.3 - e) * 50)  # js/harita ile aynı
def sade(p, t):
    if len(p) < 3: return p
    (x1, y1), (x2, y2) = p[0], p[-1]; u = math.hypot(x2 - x1, y2 - y1)
    f = [abs((x2 - x1) * (y1 - y) - (x1 - x) * (y2 - y1)) / u if u else math.hypot(x - x1, y - y1) for x, y in p]
    m = max(range(len(p)), key=f.__getitem__)
    return [p[0], p[-1]] if f[m] <= t else sade(p[:m + 1], t)[:-1] + sade(p[m:], t)
g = next(g for g in d["objects"]["countries"]["geometries"] if g.get("id") == "792"); yol = ""
for cok in g["arcs"]:
    h = []
    for i in cok[0]: h += yay(i)[1 if h else 0:]
    h = sade([izdusum(*q) for q in h], .7)
    if len(h) > 3: yol += "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in h[:-1]) + "Z"
(Path(__file__).resolve().parent.parent / "site/data/harita.json").write_text(json.dumps({"yol": yol}), encoding="utf-8"); print(len(yol), "bayt")
