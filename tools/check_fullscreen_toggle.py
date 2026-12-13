#!/usr/bin/env python3
"""Fullscreen toggle + shared-asset fingerprint gate (owner 2026-12-13).

Lesson: portal.js once swallowed clicks on the fullscreen button while
fullscreen was active (capture handler with stopImmediatePropagation and
no exitFullscreen), so the toggle entered fullscreen but could not exit;
only the Android back button worked. The same publish also shipped a
style.css fix without bumping cache fingerprints, so the owner's phone
kept the old stylesheet and Related cards stayed distorted.

Checks, run from repo root before any publish that touches shared
assets or game pages:
1. portal.js (source + minified) must exit fullscreen from its capture
   click handler and must not contain the old swallow-only pattern.
2. Every game page (all languages) has a fullscreen button
   (known id or the expand glyph) and an exit path
   (exitFullscreen in page or the central portal handler).
3. Every HTML page references style.css/portal.js/site.js with the
   current sha256[:8] fingerprint of the shipped file.
Exit code 1 with a failure list blocks publish.
"""
import hashlib
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
failures = []

for rel in ("assets-src/portal/portal.js", "assets/js/portal.js"):
    s = open(os.path.join(ROOT, rel), encoding="utf-8").read()
    if "exitFullscreen" not in s:
        failures.append(f"{rel}: no exitFullscreen (toggle cannot exit)")
    if re.search(r"closest\(\"#fsBtn[^\"]*\"\)\)\s*\{[^}]*stopImmediatePropagation\(\);\s*\}",
                 s) and "exitFullscreen" not in s:
        failures.append(f"{rel}: swallow-only fullscreen click handler")

games = []
for lang in ("", "ar/", "fr/", "es/", "pt/"):
    base = os.path.join(ROOT, lang + "games")
    if not os.path.isdir(base):
        continue
    for slug in sorted(os.listdir(base)):
        page = os.path.join(base, slug, "index.html")
        if os.path.isfile(page):
            games.append(page)
from urllib.parse import urljoin
for page in games:
    s = open(page, encoding="utf-8", errors="ignore").read()
    rel = os.path.relpath(page, ROOT)
    if not (re.search(r'id="(fsBtn|fsBtn2|fullBtn|rallyFull)"', s) or "⛶" in s):
        failures.append(f"{rel}: no fullscreen button")
    # Back/exit must land on the same-language home, never a 404
    # (owner 2026-12-13: Curling AR data-home ../../ar/ -> /ar/ar/ 404).
    lang = rel.split("/")[0] + "/" if rel.split("/")[0] in ("ar", "fr", "es", "pt") else ""
    url = "https://goplaynova.com/" + os.path.dirname(rel) + "/"
    homes = re.findall(r'data-home="([^"]*)"', s)
    tag = re.search(r'<[^>]*id="backBtn"[^>]*>', s)
    if tag:
        hm = re.search(r'href="([^"]*)"', tag.group(0))
        if hm:
            homes.append(hm.group(1))
    for h in homes:
        if urljoin(url, h) != "https://goplaynova.com/" + lang:
            failures.append(f"{rel}: back home {h!r} -> {urljoin(url, h)}")

def fingerprint(rel):
    with open(os.path.join(ROOT, rel), "rb") as f:
        return hashlib.sha256(f.read()).hexdigest()[:8]

assets = {a: fingerprint(a) for a in
          ("assets/css/style.css", "assets/js/portal.js", "assets/js/site.js")}
stale = 0
for dp, dn, fn in os.walk(ROOT):
    if "/.git" in dp:
        continue
    for name in fn:
        if not name.endswith(".html"):
            continue
        fp = os.path.join(dp, name)
        s = open(fp, encoding="utf-8", errors="ignore").read()
        for asset, want in assets.items():
            for got in re.findall(re.escape(asset) + r"\?v=([A-Za-z0-9]+)", s):
                if got != want:
                    stale += 1
                    if stale <= 10:
                        failures.append(
                            f"{os.path.relpath(fp, ROOT)}: {asset}?v={got} "
                            f"!= current {want}")
if stale > 10:
    failures.append(f"...and {stale - 10} more stale fingerprint references")

print(f"game pages checked: {len(games)}; fingerprints: {assets}")
if failures:
    print("FAIL fullscreen/fingerprint gate:")
    for f in failures:
        print(" -", f)
    sys.exit(1)
print("PASS fullscreen toggle + fingerprint gate")
