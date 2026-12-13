#!/usr/bin/env python3
"""Pre-publish guard (owner 2026-12-13): fail if any game count or play
counter on any page disagrees with the catalogue in tools/build_portal.py.

Run before EVERY publish (including textual per-game patches):
    python3 tools/check_counts.py [repo_root]
Checks, all 5 languages: drawer total/articles/category counts, hero and
discover all-games-count buttons, article CTA counts, category/all-games
header counts, category sums == total, every game card carries a
data-plays counter with the localised label, portal.js chunking present,
and portal pages reference the current portal.js/style.css cache versions
from build_portal.py (stale ?v= keeps returning visitors on old JS/CSS).
Every game page is checked, Subway Sprint included (normalized
2026-12-13). Exit 1 on any
mismatch, printing every offending file.
"""
import os, re, sys
from collections import Counter

ROOT = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LABELS = {"en": "plays", "ar": "مرة لعب", "fr": "parties", "es": "partidas", "pt": "jogadas"}

def catalogue():
    s = open(os.path.join(ROOT, "tools/build_portal.py"), encoding="utf-8").read()
    games = re.findall(r'^\s+\("([a-z0-9-]+)",\s*(?:"[^"]*"|\'[^\']*\'),\s*\[([^\]]*)\]', s, re.M)
    dirs = set(os.listdir(os.path.join(ROOT, "games")))
    games = [(slug, re.findall(r'"([a-z0-9-]+)"', cs)) for slug, cs in games if slug in dirs]
    cats = Counter(c[0] for _, c in games)
    articles = len([d for d in os.listdir(os.path.join(ROOT, "articles"))
                    if os.path.isdir(os.path.join(ROOT, "articles", d))])
    return len(games), cats, articles

def lang_of(p):
    for l in ("ar", "fr", "es", "pt"):
        if p.startswith(l + "/"): return l
    return "en"

def main():
    total, cats, articles = catalogue()
    errors = []
    if sum(cats.values()) != total:
        errors.append("category sum %d != total %d" % (sum(cats.values()), total))
    # Check the readable SOURCE: the served portal.js is minified, so
    # identifiers/spacing there are not stable (false positive iter5/6).
    pj = open(os.path.join(ROOT, "assets-src/portal/portal.js"), encoding="utf-8").read()
    if "fetchCounts" not in pj or "COUNTS_CHUNK = 40" not in pj:
        errors.append("portal.js: chunked fetchCounts missing (Worker caps /counts at 50)")
    bp = open(os.path.join(ROOT, "tools/build_portal.py"), encoding="utf-8").read()
    want_refs = {}
    for name in ("portal.js", "style.css"):
        vs = set(re.findall(re.escape(name) + r"\?v=(\d+)", bp))
        if len(vs) == 1:
            want_refs[name] = vs.pop()
    for dp, dn, fn in os.walk(ROOT):
        if "/.git" in dp: continue
        for f in fn:
            if not f.endswith(".html"): continue
            p = os.path.relpath(os.path.join(dp, f), ROOT)
            s = open(os.path.join(dp, f), encoding="utf-8", errors="ignore").read()
            lang = lang_of(p)
            if not re.search(r"(^|/)games/", p) and not p.startswith("assets-src/"):
                for name, want_v in want_refs.items():
                    for v in re.findall(re.escape(name) + r"\?v=(\d+)", s):
                        if v != want_v:
                            errors.append("%s: stale %s?v=%s != ?v=%s" % (p, name, v, want_v))
            cards = len(re.findall(r'<article class="card"[^>]*data-game=', s))
            # featured carousel slides also carry a real play counter each
            cards += len(re.findall(r'data-hero-slide data-slug=', s))
            plays = re.findall(r'data-plays="game-[^"]+"[^>]*>.*?<b class="plays-n">[^<]*</b><span>([^<]*)</span>', s, re.S)
            if cards != len(plays):
                errors.append("%s: %d cards but %d play counters" % (p, cards, len(plays)))
            for lab in plays:
                if lab != LABELS[lang]:
                    errors.append("%s: plays label %r != %r" % (p, lab, LABELS[lang])); break
            for n in re.findall(r'all-games-count">(\d+)', s):
                if int(n) != total:
                    errors.append("%s: all-games-count %s != %d" % (p, n, total))
            drawer = re.search(r'<aside class="drawer".*?</aside>', s, re.S)
            if drawer:
                page_cat = None
                pm = re.search(r"(?:^|/)categories/([a-z0-9-]+)/index\\.html$", p)
                if pm: page_cat = pm.group(1)
                cat_sum = 0; cat_seen = 0
                for href, block in re.findall(r'<a class="drawer-link" href="([^"]*)">(.*?)</a>', drawer.group(0), re.S):
                    cm2 = re.search(r'<span class="count">(\d+)</span>', block)
                    if not cm2: continue
                    n = int(cm2.group(1)); want = None; is_cat = False
                    if href.endswith("all-games/"): want = total
                    elif href.endswith("articles/"): want = articles
                    else:
                        c = re.search(r"categories/([a-z0-9-]+)/$", href)
                        if c and c.group(1) in cats: want = cats[c.group(1)]; is_cat = True
                        elif href == "./" and page_cat: want = cats[page_cat]; is_cat = True
                        else:
                            c = re.search(r"^\.\./([a-z0-9-]+)/$", href)
                            if c and c.group(1) in cats and page_cat: want = cats[c.group(1)]; is_cat = True
                    if is_cat: cat_sum += n; cat_seen += 1
                    if want is not None and n != want:
                        errors.append("%s: drawer %s count %d != %d" % (p, href, n, want))
                if cat_seen and cat_sum != total:
                    errors.append("%s: drawer category sum %d != %d" % (p, cat_sum, total))
            cm = re.search(r"(?:^|/)categories/([a-z0-9-]+)/index\.html$", p)
            if cm:
                m = re.search(r'game-count">(\d+)', s)
                if m and int(m.group(1)) != cats.get(cm.group(1), -1):
                    errors.append("%s: category header %s != %d" % (p, m.group(1), cats.get(cm.group(1), -1)))
            if re.search(r"(?:^|/)all-games/index\.html$", p):
                m = re.search(r'game-count">(\d+)', s)
                if m and int(m.group(1)) != total:
                    errors.append("%s: all-games header %s != %d" % (p, m.group(1), total))
    if errors:
        print("COUNTS CHECK FAILED (%d):" % len(errors))
        for e in errors[:80]: print(" -", e)
        return 1
    print("counts OK: total=%d cats=%s articles=%d" % (total, dict(cats), articles))
    return 0

if __name__ == "__main__":
    sys.exit(main())
