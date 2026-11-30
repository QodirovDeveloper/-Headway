"""Makes 900 px wide copies of the book pages (p001.webp -> p001_900.webp) for screens
that show a page at ~768 CSS px (classroom board, most phones). The site picks them
with srcset; the full-size page stays for sharp, high-DPI screens."""
import glob, os, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image

WIDTH, QUALITY = 900, 78

def shrink(src):
    out = src[:-5] + f'_{WIDTH}.webp'
    if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(src):
        return 0, 0
    im = Image.open(src)
    im = im.resize((WIDTH, round(im.height * WIDTH / im.width)), Image.LANCZOS)
    im.save(out, 'WEBP', quality=QUALITY, method=6)
    return os.path.getsize(src), os.path.getsize(out)

if __name__ == '__main__':
    root = sys.argv[1] if len(sys.argv) > 1 else 'media'
    files = [f for f in glob.glob(f'{root}/*/pages/p[0-9][0-9][0-9].webp')]
    with ProcessPoolExecutor() as ex:
        res = list(ex.map(shrink, files, chunksize=8))
    a = sum(r[0] for r in res); b = sum(r[1] for r in res)
    print(f'{len(files)} pages, made {sum(1 for r in res if r[0])}: {a/2**20:.1f} MB -> {b/2**20:.1f} MB')
