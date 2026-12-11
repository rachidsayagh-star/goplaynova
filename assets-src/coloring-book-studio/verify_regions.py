#!/usr/bin/env python3
"""Bot-verify flood-fill regions: closed regions, no catastrophic leaks.
Mask = overlay alpha>110 dilated 1px (same as in-game). BFS label regions."""
import os, sys
from collections import deque
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
PAGES = ["princess","unicorn","mermaid","kitten","butterfly","mandala",
         "castle","cupcake","dragon","owl","ballerina","rainbow-house"]
W, H = 720, 960
ok_all = True
for slug in PAGES:
    p = os.path.join(HERE, "final", "page-" + slug + ".webp")
    if not os.path.exists(p):
        print(slug, "MISSING"); ok_all = False; continue
    im = Image.open(p).convert("RGBA")
    alpha = im.getchannel("A").load()
    mask = bytearray(W*H)
    for y in range(H):
        for x in range(W):
            if alpha[x, y] > 110: mask[y*W+x] = 1
    src = bytes(mask)
    for y in range(H):
        for x in range(W):
            i = y*W+x
            if src[i]: continue
            if (x and src[i-1]) or (x < W-1 and src[i+1]) or \
               (y and src[i-W]) or (y < H-1 and src[i+W]):
                mask[i] = 2
    seen = bytearray(W*H); sizes = []
    for start in range(W*H):
        if mask[start] or seen[start]: continue
        q = deque([start]); seen[start] = 1; n = 0
        while q:
            i = q.popleft(); n += 1; x, y = i % W, i // W
            if x and not mask[i-1] and not seen[i-1]: seen[i-1] = 1; q.append(i-1)
            if x < W-1 and not mask[i+1] and not seen[i+1]: seen[i+1] = 1; q.append(i+1)
            if y and not mask[i-W] and not seen[i-W]: seen[i-W] = 1; q.append(i-W)
            if y < H-1 and not mask[i+W] and not seen[i+W]: seen[i+W] = 1; q.append(i+W)
        sizes.append(n)
    sizes.sort(reverse=True)
    fillable = sum(sizes)
    big = [s for s in sizes if s > fillable*0.004]
    largest_pct = sizes[0]/fillable*100 if sizes else 100
    ok = len(big) >= 8 and largest_pct < 70  # largest = page background, fillable by design
    ok_all = ok_all and ok
    print(f"{slug:14s} regions={len(sizes):4d} meaningful={len(big):3d} "
          f"largest={largest_pct:.1f}% fillable={fillable} {'OK' if ok else 'FAIL'}")
print("ALL OK" if ok_all else "SOME FAILED")
sys.exit(0 if ok_all else 1)
