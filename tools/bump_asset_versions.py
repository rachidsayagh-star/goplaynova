#!/usr/bin/env python3
"""Rewrite shared-asset ?v= queries on every HTML page to the current
content hash of assets/css/style.css, assets/js/portal.js, assets/js/site.js.
Run after editing any of those files without a full portal regen, so phones
never keep a stale cached copy (owner phone check 2026-12-13).
Every game page is included, Subway Sprint too (normalized 2026-12-13).
Run from repo root."""
import hashlib, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# PageSpeed iter4: regenerate minified JS from readable sources first.
sys.path.insert(0, os.path.join(ROOT, "tools"))
from minify_js import minify as _minify_js
for _src, _out in (("assets-src/portal/portal.js", "assets/js/portal.js"),
                   ("assets-src/portal/site.js", "assets/js/site.js")):
    with open(os.path.join(ROOT, _src), encoding="utf-8") as _f:
        _code = _f.read()
    with open(os.path.join(ROOT, _out), "w", encoding="utf-8") as _f:
        _f.write(_minify_js(_code))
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
        s = open(fp, encoding="utf-8").read(); o = s
        for a, v in ASSETS.items():
            s = re.sub(r"(" + re.escape(a) + r")(\?v=[A-Za-z0-9]+)?\"", r"\1" + v + '"', s)
        if s != o:
            open(fp, "w", encoding="utf-8").write(s); changed += 1
# Guard: homepage inline critical CSS must match current style.css hash,
# else it is stale (regen with build_portal.py to refresh it).
_css_v = ASSETS["assets/css/style.css"][3:]
for _home in ("index.html", "ar/index.html", "fr/index.html", "es/index.html", "pt/index.html"):
    _s = open(os.path.join(ROOT, _home), encoding="utf-8").read()
    _m = re.search(r'<style id="gpn-critical" data-css-v="([A-Za-z0-9]+)">', _s)
    if _m and _m.group(1) != _css_v:
        sys.exit("STALE critical CSS in %s (inline %s != style.css %s); run tools/build_portal.py" % (_home, _m.group(1), _css_v))
print(ASSETS, "pages updated:", changed)
