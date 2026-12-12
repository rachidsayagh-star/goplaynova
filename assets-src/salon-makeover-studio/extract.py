#!/usr/bin/env python3
"""Extract aligned layers from generated sheets via diff vs base cell + flood bg removal."""
import os, colorsys
import numpy as np
from PIL import Image, ImageFilter, ImageDraw

SRC = os.path.expanduser('~/workspace/salon-makeover-build/assets-src')
OUT = os.path.expanduser('~/workspace/salon-makeover-build/media')
os.makedirs(OUT, exist_ok=True)

def load(name):
    for f in os.listdir(SRC):
        if name in f and f.endswith('.png'):
            return Image.open(os.path.join(SRC, f)).convert('RGB')
    raise FileNotFoundError(name)

def cells(img, cols, rows, inset=7):
    w, h = img.size
    cw, ch = w / cols, h / rows
    out = []
    for r in range(rows):
        for c in range(cols):
            box = (int(c*cw)+inset, int(r*ch)+inset, int((c+1)*cw)-inset, int((r+1)*ch)-inset)
            out.append(img.crop(box))
    return out

def flood_alpha(img, tol=42):
    """Alpha 0 for background connected to edges with similar color to corners."""
    a = np.asarray(img).astype(np.float32)
    h, w = a.shape[:2]
    corners = np.array([a[2,2], a[2,-3], a[-3,2], a[-3,-3]])
    bg = np.median(corners, axis=0)
    dist = np.sqrt(((a - bg) ** 2).sum(axis=2))
    near = dist < tol
    if bg[2] > bg[1] + 5 and bg[0] > 200:  # pink studio bg: B>G, skin has G>B
        near = near & (a[:,:,2] > a[:,:,1] + 2)
    # BFS flood from edges through near pixels
    from collections import deque
    seen = np.zeros((h, w), bool)
    dq = deque()
    for x in range(w):
        for y in (0, h-1):
            if near[y, x] and not seen[y, x]:
                seen[y, x] = True; dq.append((y, x))
    for y in range(h):
        for x in (0, w-1):
            if near[y, x] and not seen[y, x]:
                seen[y, x] = True; dq.append((y, x))
    while dq:
        y, x = dq.popleft()
        for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
            ny, nx = y+dy, x+dx
            if 0 <= ny < h and 0 <= nx < w and near[ny, nx] and not seen[ny, nx]:
                seen[ny, nx] = True; dq.append((ny, nx))
    return np.where(seen, 0, 255).astype(np.uint8)

def rgba(img, alpha):
    out = img.convert('RGBA')
    out.putalpha(Image.fromarray(alpha).filter(ImageFilter.GaussianBlur(0.8)))
    return out

def save(img, name, size=None, q=82):
    if img.mode == 'RGBA' and not name.startswith('icon-'):
        a = np.asarray(img)[:, :, 3].copy(); a[:3, :] = 0; a[-3:, :] = 0; a[:, :3] = 0; a[:, -3:] = 0
        img.putalpha(Image.fromarray(a))
    if size:
        img = img.resize(size, Image.LANCZOS)
    p = os.path.join(OUT, name)
    img.save(p, 'WEBP', quality=q, method=6)
    print(name, img.size, os.path.getsize(p)//1024, 'KB')
    return p

hair = cells(load('hair-sheet'), 3, 3)
make = cells(load('makeup-sheet'), 3, 3)
bgs = cells(load('salon-bg-sheet'), 3, 2, inset=10)
icons = cells(load('icon-sheet'), 4, 4, inset=16)

S = 460  # layer canvas
def norm(img):
    return img.resize((S, S), Image.LANCZOS)

base = norm(hair[0])
base_alpha = flood_alpha(base)
save(rgba(base, base_alpha), 'model.webp', q=86)

# ---- hair layers: diff vs base, erase inner face ----
hair_names = ['slick','blonde-waves','pink-bob','copper-curls','black-ponytail',
              'purple-braids','brown-bun','teal-straight','silver-waves']
base_arr = np.asarray(base).astype(np.float32)
for i, name in enumerate(hair_names):
    if i == 0:
        continue
    v = norm(hair[i])
    va = np.asarray(v).astype(np.float32)
    diff = np.sqrt(((va - base_arr) ** 2).sum(axis=2))
    alpha = flood_alpha(v, tol=40)
    # keep only where meaningfully different from base (hair), feathered
    keep = np.clip((diff - 26) / 34 * 255, 0, 255).astype(np.uint8)
    alpha = np.minimum(alpha, keep)
    # erase inner face ellipse + neck centre so face diffs never show
    mask = Image.new('L', (S, S), 255)
    d = ImageDraw.Draw(mask)
    d.ellipse([S*0.365, S*0.205, S*0.635, S*0.655], fill=0)          # face interior
    d.polygon([(S*0.42, S*0.63), (S*0.58, S*0.63), (S*0.60, S*0.83), (S*0.40, S*0.83)], fill=0)  # neck
    d.rectangle([S*0.30, S*0.845, S*0.70, S], fill=0)                  # top centre (strands at sides stay)
    m = np.asarray(mask.filter(ImageFilter.GaussianBlur(2)))
    alpha = (alpha.astype(np.float32) * m / 255).astype(np.uint8)
    save(rgba(v, alpha), f'hair-{name}.webp', q=84)

# ---- makeup layers: coloured pixels only in feature zones, warped to base landmarks ----
# makeup sheet landmarks (frac): eyes y .385 x .395/.605, lips y .575
# hair base landmarks:            eyes y .395 x .405/.595, lips y .555
def warp_face(layer):
    # scale x .90 about centre, scale y .84 about eye line, shift eyes +.01
    nw, nh = int(S*0.96), int(S*0.98)
    scaled = layer.resize((nw, nh), Image.LANCZOS)
    canvas = Image.new('RGBA', (S, S), (0,0,0,0))
    # eye line in scaled = .385*nh ; want at .395*S
    canvas.alpha_composite(scaled, ((S-nw)//2, int(S*0.41 - 0.41*nh)))
    return canvas

make_names = ['natural','glam-red','pink-glow','golden','blue-pop','freckle-coral','purple-smoky']
mbase = norm(make[0]); mbase_arr = np.asarray(mbase).astype(np.float32)
for i, name in enumerate(make_names):
    if i == 0:
        continue
    v = norm(make[i]); va = np.asarray(v).astype(np.float32)
    hsv_v = np.asarray(v.convert('HSV')).astype(np.float32)
    sat, val = hsv_v[:,:,1], hsv_v[:,:,2]
    diff = np.sqrt(((va - mbase_arr) ** 2).sum(axis=2))
    coloured = np.clip((sat - 52) / 55, 0, 1) * np.clip((diff - 14) / 26, 0, 1)
    dark = np.clip((105 - val) / 60, 0, 1) * np.clip((diff - 18) / 26, 0, 1)
    zone = Image.new('L', (S, S), 0); d = ImageDraw.Draw(zone)
    d.ellipse([S*0.295, S*0.35, S*0.705, S*0.475], fill=255)   # eye band
    d.ellipse([S*0.275, S*0.46, S*0.455, S*0.62], fill=255)   # left cheek
    d.ellipse([S*0.545, S*0.46, S*0.725, S*0.62], fill=255)   # right cheek
    d.ellipse([S*0.40, S*0.58, S*0.60, S*0.715], fill=255)   # lips
    z = np.asarray(zone.filter(ImageFilter.GaussianBlur(2))).astype(np.float32)/255
    # dark liner only in eye band; coloured everywhere in zones
    eye = Image.new('L', (S, S), 0); de = ImageDraw.Draw(eye)
    de.ellipse([S*0.295, S*0.365, S*0.705, S*0.47], fill=255)
    ez = np.asarray(eye.filter(ImageFilter.GaussianBlur(1.5))).astype(np.float32)/255
    alpha = np.maximum(coloured * z, dark * ez)
    # freckles: brown dots, moderate sat, darker than skin
    if name == 'freckle-coral':
        fz = Image.new('L', (S, S), 0); df = ImageDraw.Draw(fz)
        df.ellipse([S*0.33, S*0.46, S*0.67, S*0.60], fill=255)
        fzm = np.asarray(fz.filter(ImageFilter.GaussianBlur(2))).astype(np.float32)/255
        dots = np.clip((sat - 38)/40, 0, 1) * np.clip((185 - val)/50, 0, 1) * np.clip((diff-10)/20, 0, 1)
        alpha = np.maximum(alpha, dots * fzm * 0.9)
    if name == 'golden': alpha = alpha * 0.38
    alpha = (np.clip(alpha, 0, 1) * 255).astype(np.uint8)
    alpha = np.asarray(Image.fromarray(alpha).filter(ImageFilter.GaussianBlur(2.0 if name=='golden' else 1.4)))
    layer = warp_face(rgba(v, alpha))
    # lips sit lower on makeup sheet than base: lift lip band up, narrow slightly
    split = int(S*0.585)
    top = layer.crop((0, 0, S, split)); bot = layer.crop((0, split, S, S))
    bot = bot.resize((int(S*0.92), S-split), Image.LANCZOS)
    out = Image.new('RGBA', (S, S), (0,0,0,0))
    out.alpha_composite(bot, ((S-int(S*0.92))//2, split-20))
    out.alpha_composite(top, (0, 0))
    save(out, f'makeup-{name}.webp', q=84)

# ---- accessory layers: metallic/bright pixels only, no skin patches ----
acc = [(7, 'gold-hoops'), (8, 'tiara-pearl')]
for i, name in acc:
    v = norm(make[i]); va = np.asarray(v).astype(np.float32)
    hsv_v = np.asarray(v.convert('HSV')).astype(np.float32)
    sat, val = hsv_v[:,:,1], hsv_v[:,:,2]
    diff = np.sqrt(((va - mbase_arr) ** 2).sum(axis=2))
    zone = Image.new('L', (S, S), 0); d = ImageDraw.Draw(zone)
    if name == 'gold-hoops':
        d.rectangle([S*0.24, S*0.44, S*0.38, S*0.72], fill=255)
        d.rectangle([S*0.62, S*0.44, S*0.76, S*0.72], fill=255)
        d.polygon([(S*0.36,S*0.76),(S*0.64,S*0.76),(S*0.58,S*1.0),(S*0.42,S*1.0)], fill=255)
        # gold: R high, B much lower, saturated
        metal = np.clip(((va[:,:,0]-va[:,:,2]) - 55)/60, 0, 1) * np.clip((sat-70)/60, 0, 1)
        alpha = metal * np.clip((diff-16)/24, 0, 1)
    else:
        d.rectangle([S*0.20, S*0.0, S*0.80, S*0.27], fill=255)    # tiara band only
        d.rectangle([S*0.26, S*0.48, S*0.36, S*0.64], fill=255)
        d.rectangle([S*0.64, S*0.48, S*0.74, S*0.64], fill=255)
        # silver/pearl: bright, low saturation, not skin (skin G>B and sat higher)
        silver = np.clip((val-150)/60, 0, 1) * np.clip((95-sat)/55, 0, 1)
        alpha = silver * np.clip((diff-14)/22, 0, 1)
    z = np.asarray(zone.filter(ImageFilter.GaussianBlur(1.5))).astype(np.float32)/255
    alpha = (np.clip(alpha*z, 0, 1) * 255).astype(np.uint8)
    layer = rgba(v, alpha)
    if name == 'tiara-pearl':
        # tiara sits on hairline: keep native scale, slight shrink, lift
        nw, nh = int(S*0.92), int(S*0.92)
        canvas = Image.new('RGBA', (S, S), (0,0,0,0))
        canvas.alpha_composite(layer.resize((nw, nh), Image.LANCZOS), ((S-nw)//2, int(S*0.042)))
        save(canvas, f'acc-{name}.webp', q=86)
    else:
        save(warp_face(layer), f'acc-{name}.webp', q=86)

# ---- outfit top recolors from base lavender top ----
top_mask = np.zeros((S, S), np.uint8)
arr = np.asarray(base).astype(np.float32)
# lavender top: blue & red high, green lower, lower part of image
lav = (arr[:,:,2] > 170) & (arr[:,:,0] > 130) & (arr[:,:,1] < arr[:,:,2] - 25)
yy = np.arange(S)[:, None] > S*0.78
top_mask = np.where(lav & yy, 255, 0).astype(np.uint8)
top_mask = np.asarray(Image.fromarray(top_mask).filter(ImageFilter.GaussianBlur(1.2)))
hsv = np.asarray(base.convert('HSV')).astype(np.float32)
outfits = [('rose', 235, 1.25, 1.0), ('teal', 128, 1.25, 1.0), ('gold', 24, 2.0, 0.95), ('violet', 200, 1.25, 1.0), ('coral', 12, 1.35, 1.0), ('mint', 95, 1.0, 0.94)]
for name, hue, smul, vmul in outfits:
    h2 = hsv.copy()
    # shift hue of top pixels to target (PIL hue 0-255), keep value shading, boost sat a bit
    h2[:,:,0] = hue
    h2[:,:,1] = np.clip(h2[:,:,1] * smul + 18, 0, 255)
    h2[:,:,2] = np.clip(h2[:,:,2] * vmul, 0, 255)
    img = Image.fromarray(h2.astype(np.uint8), 'HSV').convert('RGB')
    save(rgba(img, top_mask), f'outfit-{name}.webp', q=84)

# ---- backgrounds ----
bg_names = ['paris','beach','hollywood','autumn','winter','royal']
for img, name in zip(bgs, bg_names):
    save(img.convert('RGB'), f'bg-{name}.webp', size=(480, 480), q=74)

# ---- icons ----
icon_names = ['dryer','lipstick','polish','scissors','brush','mirror','star','coin',
              'gift','calendar','camera','palette','tiara','perfume','bow','chest']
for img, name in zip(icons, icon_names):
    im = img.resize((220,220), Image.LANCZOS)
    arr = np.asarray(im).astype(np.float32)
    # white bg: alpha from distance to white (kills halo squares)
    d = 255 - arr.min(axis=2)
    a = np.clip((d - 26) * 6.0, 0, 255).astype(np.uint8)
    save(rgba(im, a), f'icon-{name}.webp', size=(144,144), q=86)

print('total KB', sum(os.path.getsize(os.path.join(OUT,f)) for f in os.listdir(OUT))//1024)
