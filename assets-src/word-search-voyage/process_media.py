#!/usr/bin/env python3
import os, glob
from PIL import Image

BASE = os.path.expanduser("~/workspace/word-search-build")
RAW = os.path.join(BASE, "raw"); OUT = os.path.join(BASE, "media")
os.makedirs(OUT, exist_ok=True)

def find(tag):
    return sorted(glob.glob(os.path.join(RAW, f"*{tag}*.webp")))[0]

# --- backgrounds: 3x2 sheet with white dividers; crop inner of each cell ---
sheet = Image.open(find("bg-sheet")).convert("RGB")
W, H = sheet.size
names = ["bg-jungle", "bg-ocean", "bg-desert", "bg-snow", "bg-space", "bg-candy"]
for i, name in enumerate(names):
    cx, cy = i % 3, i // 3
    x0, x1 = cx * W // 3, (cx + 1) * W // 3
    y0, y1 = cy * H // 2, (cy + 1) * H // 2
    m = 26  # skip white divider
    cell = sheet.crop((x0 + m, y0 + m, x1 - m, y1 - m))
    cell = cell.resize((640, int(640 * cell.height / cell.width)), Image.LANCZOS)
    cell.save(os.path.join(OUT, name + ".webp"), quality=72, method=6)

# --- hero + thumbnail ---
hero = Image.open(find("hero")).convert("RGB")
hero.resize((720, 1280), Image.LANCZOS).save(os.path.join(OUT, "hero.webp"), quality=74, method=6)
thumb = Image.open(find("thumbnail")).convert("RGB")
thumb.resize((1280, 720), Image.LANCZOS).save(os.path.join(OUT, "thumbnail.webp"), quality=76, method=6)

# --- icons: 4x3 chroma green sheet -> transparent PNG (quantized) ---
icons = Image.open(find("icons-sheet")).convert("RGB")
W, H = icons.size
icon_names = ["mascot", "coin", "star", "gem", "chest", "trophy",
              "magnifier", "heart", "gift", "compass", "tile", "scroll"]
for i, name in enumerate(icon_names):
    cx, cy = i % 4, i // 4
    cell = icons.crop((cx * W // 4, cy * H // 3, (cx + 1) * W // 4, (cy + 1) * H // 3)).convert("RGBA")
    px = cell.load()
    for y in range(cell.height):
        for x in range(cell.width):
            r, g, b, a = px[x, y]
            # green dominance -> transparent, soft edge
            dom = g - max(r, b)
            if dom > 90:
                px[x, y] = (r, g, b, 0)
            elif dom > 30:
                px[x, y] = (r, max(r, b), b, int(255 * (90 - dom) / 60))
    bbox = cell.getchannel("A").getbbox()
    if bbox:
        pad = 6
        bbox = (max(0, bbox[0]-pad), max(0, bbox[1]-pad),
                min(cell.width, bbox[2]+pad), min(cell.height, bbox[3]+pad))
        cell = cell.crop(bbox)
    size = 320 if name == "mascot" else 192
    cell.thumbnail((size, size), Image.LANCZOS)
    cell = cell.quantize(colors=256, method=Image.FASTOCTREE)
    cell.save(os.path.join(OUT, name + ".png"), optimize=True)

total = 0
for f in sorted(os.listdir(OUT)):
    s = os.path.getsize(os.path.join(OUT, f)); total += s
    print(f, s)
print("TOTAL", total)
