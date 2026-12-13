#!/usr/bin/env python3
"""Full-catalogue deep audit for GoPlayNova (owner order 2026-12-13).

Rachid cannot check 116+ games himself; this tool verifies EVERY game page
in all 5 languages statically, and is the repeatable gate companion to
tools/check_counts.py and tools/check_hud_overlap.py (runtime/HUD/fullscreen).

LESSONS REGISTRY — every fixed error becomes a permanent rule, never repeat:
  L1 Grounding/perspective: objects lie ON their ground plane, flat painted
     targets are ellipses on the surface, never standing discs/props.
     (curling target standing upright; bowling pins + soccer goal floating;
      golf hole/flag in a tree; penalty goal hovering)
  L2 Normal-mode scroll: page scrolls to description from a swipe on the
     stage/menu; ONLY fullscreen locks. (Mancala/Mahjong Rings/Gem Cards/
     Curling pages fixed, text unreachable)
  L3 Stage width: phone normal mode stage fills >=98% viewport width.
     (Hidden Treasure shrunk to ~242px of 412)
  L4 HUD notch: capsules anchored below HUD row incl. safe-area inset,
     never %-of-height. (Number Hive, Mahjong Sum Garden overlaps)
  L5 Fullscreen exit: toggle both ways, game back exits+navigates,
     phone back exits without leaving. (Mahjong Sum Garden)
  L6 Strict touch aim: touchstart changes nothing, relative drag only,
     release never recomputes. (pool trajectory under finger, golf/billiards)
  L7 Catch/pocket feedback: object visibly reaches target and drops in,
     impact sound; never vanishes early/silently. (Comet Catcher basket,
     pool ball vanishing before pocket, bomb silent)
  L8 Theme: game page + below-stage text follow portal light/dark.
     (Gomoku dark text on light site; Salon missing theme+stylesheet)
  L9 Description: rich unique text + how-to + FAQ every game x5 langs.
     (Mancala text missing/short descriptions x36)
  L10 Counts single source + play counter on every card, localized.
     (stale 83/100/105 totals, missing counters, English 'plays' on AR)
  L11 Long-press: no copy/selection menu on controls/board. (lantern game)
  L12 Cold first load: Play visible/tappable first load, no refresh.
     (Kingdom menu without Play)
  L13 Music distinct per game, hash-unique. (57 games shared 4 tracks)
  L14 Cache fingerprints: shared assets content-hash versioned on EVERY
     page or phones serve stale UI. (hearts/counters/scroll fix invisible)
  L15 Collision physics: equal-mass momentum transfer, struck object takes
     velocity. (curling struck stone barely moved, attacker rebounded)
  L16 Transparent containers: liquid clipped inside glass, no leak below
     base, saturated distinct colors, completion = ALL units gathered.
     (Aqua Sort bottles)
  L17 No fake duplicate prop in hand. (Basketball Duel two balls)
  L18 Category single + correct; no card escapes below footer.
     (Home Run in Girls, Aqua Flow card under footer)
  L19 Broken images: every media URL verified; retry on transient fail.
     (Escape Room candle icon)
  L20 PageSpeed additions: responsive AVIF/WebP, lazy below fold, deferred
     JS/GA, fingerprints — no regression per addition.

Usage: python3 tools/audit_catalogue.py [--json out.json] [slug...]
Exit 1 if any defect. Static only; runtime via check_hud_overlap.py.
"""
import argparse, hashlib, json, os, re, sys
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LANGS = {"en": "", "ar": "ar/", "fr": "fr/", "es": "es/", "pt": "pt/"}
MIN_WORDS = {"en": 240, "ar": 200, "fr": 220, "es": 220, "pt": 220}
SHARED = ["assets/css/style.css", "assets/js/portal.js", "assets/js/site.js"]

def sha8(path):
    p = os.path.join(ROOT, path)
    return hashlib.sha256(open(p, "rb").read()).hexdigest()[:8] if os.path.exists(p) else None

def strip_tags(html):
    html = re.sub(r"<script.*?</script>|<style.*?</style>", " ", html, flags=re.S | re.I)
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html)).strip()

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--json"); ap.add_argument("slugs", nargs="*")
    a = ap.parse_args()
    games = sorted(os.listdir(os.path.join(ROOT, "games")))
    if a.slugs: games = [g for g in games if g in a.slugs]
    hashes = {s: sha8(s) for s in SHARED}
    defects = defaultdict(list)  # type -> [(slug,lang,detail)]
    music = {}
    checked = 0
    for slug in games:
        for lang, pre in LANGS.items():
            rel = f"{pre}games/{slug}/index.html"; p = os.path.join(ROOT, rel)
            if not os.path.exists(p):
                defects["missing_page"].append((slug, lang, rel)); continue
            html = open(p, encoding="utf-8", errors="replace").read(); checked += 1
            # L9 description length: game-info .. details-card/FAQ
            m = re.search(r'class="game-info"(.*?)class="tags-h"', html, re.S)
            seg = m.group(1) if m else ""
            # exclude details-card FAQ questions from description count
            seg = re.sub(r'class="details-card".*', "", seg, flags=re.S)
            det = re.search(r'<p data-i18n="details">(.*?)</p>', html, re.S)
            words = len(strip_tags(seg).split()) + (len(strip_tags(det.group(1)).split()) if det else 0)
            if words < MIN_WORDS[lang]:
                defects["short_description"].append((slug, lang, f"{words}w<{MIN_WORDS[lang]}"))
            dc = re.search(r'class="details-card"(.*?)class="tags-h"', html, re.S)
            if not dc or dc.group(1).count("<h3") < 3:
                defects["missing_faq"].append((slug, lang, ""))
            # L8 theme + stylesheet, L11 long-press, L14 fingerprints
            if "gpn-theme" not in html: defects["missing_theme_init"].append((slug, lang, ""))
            if html.count('id="gpn-lp-guard"') != 1:
                defects["lp_guard_count"].append((slug, lang, str(html.count('id="gpn-lp-guard"'))))
            for s, h in hashes.items():
                base = os.path.basename(s)
                refs = re.findall(re.escape(base) + r"\?v=([0-9a-f]+)", html)
                if base == "style.css" and not refs:
                    defects["missing_stylesheet"].append((slug, lang, ""))
                for r in refs:
                    if h and r != h:
                        defects[f"stale_fingerprint_{base}"].append((slug, lang, f"{r}!={h}"))
            if "manifest.json" not in html: defects["missing_manifest"].append((slug, lang, ""))
            if 'rel="canonical"' not in html: defects["missing_canonical"].append((slug, lang, ""))
            # L2 scroll locks outside fullscreen (static signals)
            # L2: shared CSS pan-y !important + body overflow guard override
            # inline stage/body locks in normal mode; flag only if the page
            # does not load the shared stylesheet carrying those guards.
            if re.search(r"body\{[^}]*overflow\s*:\s*hidden", html) and "assets/css/style.css" not in html:
                defects["body_overflow_hidden"].append((slug, lang, ""))
            # duplicate ids
            ids = re.findall(r'\bid="([^"]+)"', re.sub(r"<script.*?</script>","",html,flags=re.S))
            dup = [i for i, c in Counter(ids).items() if c > 1]
            if dup: defects["duplicate_ids"].append((slug, lang, ",".join(dup[:5])))
            # internal links resolve
            for href in re.findall(r'href="([^"#]+)"', html):
                if href.startswith(("http", "mailto:", "tel:", "javascript:", "data:")): continue
                target = href.split("?")[0]
                if not target: continue
                full = os.path.normpath(os.path.join(ROOT, os.path.dirname(rel), target))
                if target.endswith("/"): full = os.path.join(full, "index.html")
                if not os.path.exists(full):
                    defects["broken_internal_link"].append((slug, lang, href))
            # L13 music (en page only)
            if lang == "en":
                mm = re.findall(r'https?://[^"\']*(?:music|bgm)[^"\']*\.mp3', html, re.I)
                if mm: music[slug] = mm[0].split("?")[0]
    dup_music = [u for u, c in Counter(music.values()).items() if c > 1]
    for u in dup_music:
        defects["duplicate_music"].append((",".join(s for s, v in music.items() if v == u), "en", u))
    summary = {k: len(v) for k, v in sorted(defects.items())}
    print(f"checked pages: {checked} ({len(games)} games x {len(LANGS)} langs)")
    print(f"music refs: {len(music)} games, duplicates: {len(dup_music)}")
    if summary:
        for k, n in summary.items():
            print(f"DEFECT {k}: {n}  e.g. {defects[k][:3]}")
    else:
        print("AUDIT PASS: 0 defects")
    if a.json:
        json.dump({"checked": checked, "games": len(games), "summary": summary,
                   "defects": {k: v for k, v in defects.items()}, "music": music},
                  open(a.json, "w"), ensure_ascii=False, indent=1)
    return 1 if summary else 0

if __name__ == "__main__":
    sys.exit(main())
