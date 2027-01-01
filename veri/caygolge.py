# Pervazdaki çayın (cay) ya da bayram şekerinin (seker) gölgesini çizer. Çalıştırma: python veri/caygolge.py cay onizleme.png
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
ad = sys.argv[1]; c = Image.open(f'site/gorsel/pencere/{ad}.webp').convert('RGBA'); w, h = c.size
al = np.asarray(c)[..., 3]; ys, xs = np.where(al > 60); print(w, h, xs.min(), xs.max(), ys.min(), ys.max())
W, H = int(w * 1.7), int(h * 1.35); ox = int(w * .25)  # gölge tuvali: bardağın kutusundan sola %25, sağa %45, alta %35 taşar
taban = ys.max(); tabak = taban - int(h * .10)  # tabağın orta çizgisi
def bulanik(m, r): return m.filter(ImageFilter.GaussianBlur(r * w / 100))
# yere yatan bardak gölgesi: silüet ters çevrilir, basılır, sağa kayar
A = Image.fromarray(np.where(np.arange(h)[:, None] < tabak, al, 0).astype('uint8'))
boy, kay = .40, .55
yat = A.transform((W, H), Image.AFFINE, (1, -kay / 1, -ox + kay * tabak, 0, -1 / boy, tabak + tabak / boy), Image.BICUBIC)
uz = np.clip((np.arange(H) - tabak) / (h * boy), 0, 1)[:, None]
keskin, yumusak = (np.asarray(bulanik(yat, r)).astype(float) for r in (1.6, 4.5))
dus = (keskin * (1 - uz) + yumusak * uz) * (.80 - .38 * uz)
# tabağın gölgesi ve değdiği yerdeki koyuluk
g = Image.new('L', (W, H)); d = ImageDraw.Draw(g); x0, x1 = ox + xs.min(), ox + xs.max()
d.ellipse((x0 + w * .05, tabak - h * .06, x1 + w * .13, taban + h * .075), fill=165); tab = np.asarray(bulanik(g, 3.2)).astype(float)
g = Image.new('L', (W, H)); d = ImageDraw.Draw(g); d.ellipse((x0 + w * .16, taban - h * .075, x1 - w * .12, taban + h * .022), fill=235); deg = np.asarray(bulanik(g, 1.5)).astype(float)
a = 255 * (1 - (1 - dus / 255) * (1 - tab / 255) * (1 - deg / 255))
renk = np.zeros((H, W, 3)) + (26, 12, 4)
# çaydan geçen ışık gölgenin ortasını kızıla boyar
ic = np.asarray(bulanik(yat.filter(ImageFilter.MinFilter(int(w * .16) | 1)), 4)).astype(float)[..., None] / 255
p = np.clip(ic * 1.5, 0, 1) * .62 * np.clip((np.arange(H)[:, None, None] - taban) / (h * .05), 0, 1)
p = p * (ad == 'cay'); renk = renk * (1 - p) + np.array((150, 36, 10)) * p
o = Image.fromarray(np.dstack([renk, a]).clip(0, 255).astype('uint8')); o.resize((W * 260 // w, H * 260 // w), Image.LANCZOS).save(f'site/gorsel/pencere/{ad}-golge.webp', quality=82, method=6)
if len(sys.argv) > 2:
    t = Image.new('RGB', (W * 2, H), '#b9ad9b'); t.paste('#8a5630', (W, 0, W * 2, H))
    for n in (0, 1): t.paste(o, (n * W, 0), o); t.paste(c, (n * W + ox, 0), c)
    t.save(sys.argv[2])
