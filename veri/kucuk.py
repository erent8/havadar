# Telefonlar için manzaraların küçük kopyalarını üretir. Çalıştırma: python veri/kucuk.py
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image
K = Path('site/gorsel/pencere')
def yap(f):
    Image.open(f).convert('RGB').resize((800, 1200), Image.LANCZOS).save(K / 'kucuk' / f.name, quality=70, method=6)
with ThreadPoolExecutor(4) as h:
    list(h.map(yap, [f for a in ('gunduz', 'yagmur', 'batim', 'gece', 'kar') for f in K.glob(f'*-{a}.webp')]))
