#!/usr/bin/env python3
"""Rewrite shared-asset ?v= queries on every HTML page to the current
content hash of assets/css/style.css, assets/js/portal.js, assets/js/site.js.
Run after editing any of those files without a full portal regen, so phones
never keep a stale cached copy (owner phone check 2026-12-13).
Subway Sprint pages are never touched. Run from repo root."""
import hashlib, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def q(p):
    with open(os.path.join(ROOT, p), "rb") as f:
        return "?v=" + hashlib.sha256(f.read()).hexdigest()[:8]
ASSETS = {a: q(a) for a in ("assets/css/style.css", "assets/js/portal.js", "assets/js/site.js")}
changed = 0
for dp, dn, fn in os.walk(ROOT):
    if "/.git" in dp: continue
    for f in fn:
        if not f.endswith(".html"): continue
        fp = os.path.join(dp, f)
        if "subway-sprint" in os.path.relpath(fp, ROOT): continue
        s = open(fp, encoding="utf-8").read(); o = s
        for a, v in ASSETS.items():
            s = re.sub(r"(" + re.escape(a) + r")(\?v=[A-Za-z0-9]+)?\"", r"\1" + v + '"', s)
        if s != o:
            open(fp, "w", encoding="utf-8").write(s); changed += 1
print(ASSETS, "pages updated:", changed)
