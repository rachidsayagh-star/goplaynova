#!/usr/bin/env python3
"""Convert generated line art -> transparent line overlay WebP (720x960),
thumbnail WebP, palette icon PNG (magenta chroma-key)."""
import glob, os
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
RAW, FIN = os.path.join(HERE, "raw"), os.path.join(HERE, "final")
os.makedirs(FIN, exist_ok=True)
PAGES = ["princess","unicorn","mermaid","kitten","butterfly","mandala",
         "castle","cupcake","dragon","owl","ballerina","rainbow-house"]
W, H = 720, 960

def find(stem):
    c = sorted(glob.glob(os.path.join(RAW, stem + ".*"))) + \
        sorted(glob.glob(os.path.join(RAW, "media-generation-" + stem + "-0-*.webp")))
    c = [x for x in c if not x.endswith(".json")]
    return c[0] if c else None

def crop34(im):
    w, h = im.size; target = 3/4
    if w/h > target:
        nw = int(h*target); x = (w-nw)//2; return im.crop((x, 0, x+nw, h))
    nh = int(w/target); y = (h-nh)//2; return im.crop((0, y, w, y+nh))

for slug in PAGES:
    src = find("page-" + slug)
    if not src:
        print("MISSING", slug); continue
    im = Image.open(src).convert("L")
    im = crop34(im).resize((W, H), Image.LANCZOS)
    # alpha = darkness, sharpened so lines are solid, interior fully clear
    px = im.load()
    out = Image.new("RGBA", (W, H), (30, 20, 45, 0))
    op = out.load()
    for y in range(H):
        for x in range(W):
            g = px[x, y]
            a = 0 if g > 205 else 255 if g < 120 else int((205-g)/(205-120)*255)
            if a: op[x, y] = (30, 20, 45, a)
    dst = os.path.join(FIN, "page-" + slug + ".webp")
    out.save(dst, "WEBP", quality=92, method=6)
    print(slug, os.path.getsize(dst))

src = find("thumbnail-src")
if src:
    im = Image.open(src).convert("RGB")
    im.thumbnail((960, 1280), Image.LANCZOS)
    dst = os.path.join(FIN, "thumbnail.webp")
    im.save(dst, "WEBP", quality=80, method=6)
    print("thumbnail", im.size, os.path.getsize(dst))

src = find("icon-palette-src")
if src:
    im = Image.open(src).convert("RGBA")
    px = im.load(); w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if r > 170 and b > 170 and g < 130:  # magenta key
                px[x, y] = (r, g, b, 0)
    bbox = im.getbbox()
    if bbox: im = im.crop(bbox)
    im.thumbnail((192, 192), Image.LANCZOS)
    dst = os.path.join(FIN, "icon-palette.png")
    im.save(dst, "PNG", optimize=True)
    print("icon-palette", im.size, os.path.getsize(dst))
