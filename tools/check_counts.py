#!/usr/bin/env python3
"""Pre-publish guard (owner 2026-12-13): fail if any game count or play
counter on any page disagrees with the catalogue in tools/build_portal.py.

Run before EVERY publish (including textual per-game patches):
    python3 tools/check_counts.py [repo_root]
Checks, all 5 languages: drawer total/articles/category counts, hero and
discover all-games-count buttons, article CTA counts, category/all-games
header counts, category sums == total, every game card carries a
data-plays counter with the localised label, portal.js chunking present.
Subway Sprint game pages are excluded (owner: untouched). Exit 1 on any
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
    pj = open(os.path.join(ROOT, "assets/js/portal.js"), encoding="utf-8").read()
    if "fetchCounts" not in pj or "i += 40" not in pj:
        errors.append("portal.js: chunked fetchCounts missing (Worker caps /counts at 50)")
    for dp, dn, fn in os.walk(ROOT):
        if "/.git" in dp: continue
        for f in fn:
            if not f.endswith(".html"): continue
            p = os.path.relpath(os.path.join(dp, f), ROOT)
            if re.search(r"(^|/)games/subway-sprint/", p): continue
            s = open(os.path.join(dp, f), encoding="utf-8", errors="ignore").read()
            lang = lang_of(p)
            cards = len(re.findall(r'<article class="card"[^>]*data-game=', s))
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
                cat_sum = 0
                for href, n in re.findall(r'drawer-link" href="([^"]*)".*?<span class="count">(\d+)</span>', drawer.group(0), re.S):
                    n = int(n)
                    if re.search(r"(^|/)all-games/$", href) and n != total:
                        errors.append("%s: drawer total %d != %d" % (p, n, total))
                    elif re.search(r"(^|/)articles/$", href) and n != articles:
                        errors.append("%s: drawer articles %d != %d" % (p, n, articles))
                    else:
                        cm = re.search(r"categories/([a-z0-9-]+)/$", href)
                        if cm:
                            cat_sum += n
                            if cats.get(cm.group(1)) != n:
                                errors.append("%s: drawer %s %d != %d" % (p, cm.group(1), n, cats.get(cm.group(1), -1)))
                if cat_sum and cat_sum != total:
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
