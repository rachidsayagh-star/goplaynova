#!/usr/bin/env python3
"""Gate: normal-mode page must scroll to description; only fullscreen locks.

Lesson 2026-12-13: Curling Kings + Gem Cards had an unconditional stage
touchmove preventDefault (unless .grid/.list), so the page felt fixed on
the owner's phone even after shared touch-action:pan-y + cache fingerprints.
Mancala (no such handler) scrolled fine. Any touchmove handler that calls
preventDefault must be gated on document.fullscreenElement (gameplay canvas
drag surfaces are exempt via touch-action:none, not via page scroll lock).
"""
import glob
import re
import sys

bad = []
for path in sorted(glob.glob("games/*/index.html")):
    src = open(path, encoding="utf-8", errors="ignore").read()
    for m in re.finditer(r"addEventListener\(.touchmove.(.{0,220})", src, re.S):
        handler = m.group(1)
        if "preventDefault" in handler and "fullscreenElement" not in handler:
            bad.append(f"{path}: {handler[:120]!r}")

if bad:
    print("SCROLL LOCK FAIL — unconditional touchmove preventDefault:")
    for line in bad:
        print(" ", line)
    sys.exit(1)
print("scroll lock check OK: no unconditional touchmove preventDefault")
