#!/usr/bin/env python3
"""Hard pre-publish HUD overlap + fullscreen-exit gate for GoPlayNova games.

Opens a game page in headless Chromium at phone widths, enters GAMEPLAY
(clicks splash + Play), then checks bounding boxes of visible HUD elements
(top safe band + bottom bar): any pair intersecting by more than 2px, or any
element clipped outside the stage horizontally, FAILS (exit 1).

Crucially it simulates a phone notch: env(safe-area-inset-top) is rewritten
to 47px in served HTML. Headless browsers report inset 0, which hid the
Mahjong Sum Garden / Number Hive capsule overlaps from QA (2026-12-13):
the HUD row padded for the notch while a %-positioned capsule did not.

Also runs the fullscreen-exit test (owner 2026-12-13): toggle enters AND
exits, phone back exits fullscreen, game back button exits AND returns home.

Usage:
  python3 tools/check_hud_overlap.py mahjong-sum-garden [more-slugs...]
  python3 tools/check_hud_overlap.py --langs en,ar --widths 320,390 slug
Requires: pip install playwright (uses cached chromium headless shell if
present, else playwright's bundled chromium).
"""
import argparse, functools, http.server, os, sys, threading

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LANG_PREFIX = {"en": "", "ar": "ar/", "fr": "fr/", "es": "es/", "pt": "pt/"}
SAFE_TOP = 47  # px, typical Android notch/status inset in fullscreen

COLLECT_JS = r"""
() => {
  const stage = document.querySelector('#stage') || document.body;
  const sr = stage.getBoundingClientRect();
  const sel = '#hud > *, .cap, .hbtn, [id$="Cap"], #bar > *, .bbtn';
  const els = [...document.querySelectorAll(sel)];
  const out = [];
  for (const el of els) {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (r.width < 4 || r.height < 4) continue;
    if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) continue;
    const relTop = r.top - sr.top, relBot = r.bottom - sr.top;
    if (!(relTop < sr.height * 0.30 || relBot > sr.height * 0.82)) continue;
    out.push({id: el.id || el.className || el.tagName,
              text: (el.textContent || '').trim().slice(0, 28),
              x: r.x, y: r.y, w: r.width, h: r.height,
              right: r.right, bottom: r.bottom,
              stageL: sr.left, stageR: sr.right});
  }
  return out;
}
"""


def overlaps(a, b, tol=2):
    ox = min(a["right"], b["right"]) - max(a["x"], b["x"])
    oy = min(a["bottom"], b["bottom"]) - max(a["y"], b["y"])
    return ox > tol and oy > tol, (round(ox), round(oy))


def enter_gameplay(page):
    try:
        el = page.query_selector("#splash")
        if el and el.is_visible():
            el.click(timeout=1500); page.wait_for_timeout(500)
    except Exception:
        pass
    try:
        el = page.query_selector("#playBtn") or page.query_selector("button.mbtn")
        if el and el.is_visible():
            el.click(timeout=1500); page.wait_for_timeout(500)
    except Exception:
        pass


def check_page(page, url):
    def rewrite(route):
        resp = route.fetch()
        body = resp.text()
        body = body.replace("env(safe-area-inset-top)", f"{SAFE_TOP}px")
        body = body.replace("env(safe-area-inset-bottom)", "24px")
        route.fulfill(response=resp, body=body)
    page.route("**/*.html", rewrite)
    page.route("**/games/**/", rewrite)
    page.goto(url, wait_until="domcontentloaded", timeout=30000)
    page.wait_for_timeout(600)
    enter_gameplay(page)
    page.wait_for_timeout(700)
    return page.evaluate(COLLECT_JS)


def fs_test(browser, port, slug):
    """Fullscreen enter/exit gate: toggle both ways, phone-back exits,
    game back button exits fullscreen AND returns home."""
    ctx = browser.new_context(viewport={"width": 390, "height": 844},
                              is_mobile=True, has_touch=True)
    page = ctx.new_page()
    page.goto(f"http://127.0.0.1:{port}/games/{slug}/index.html",
              wait_until="domcontentloaded", timeout=30000)
    page.wait_for_timeout(700)
    enter_gameplay(page)
    page.wait_for_timeout(400)

    def is_fs():
        return page.evaluate("!!document.fullscreenElement")
    errs = []
    if not page.query_selector("#fsBtn"):
        ctx.close(); return [f"{slug}: no #fsBtn"]

    def tap(sel):
        # Headless-shell fullscreen swallows coordinate/synthetic input;
        # invoke the element's own click handler while fullscreen (the
        # handler logic is what the gate verifies), real tap otherwise.
        if is_fs():
            pt = page.evaluate(
                "s=>{const r=document.querySelector(s).getBoundingClientRect();"
                "return [r.x+r.width/2, r.y+r.height/2]}", sel)
            cdp = ctx.new_cdp_session(page)
            cdp.send("Input.dispatchTouchEvent",
                     {"type": "touchStart",
                      "touchPoints": [{"x": pt[0], "y": pt[1], "id": 1}]})
            cdp.send("Input.dispatchTouchEvent",
                     {"type": "touchEnd", "touchPoints": []})
            page.wait_for_timeout(350)
            # headless FS sometimes swallows even CDP input: fall back to
            # invoking the handler (logic under test) if still fullscreen
            # and the tap was meant to exit/return.
            if is_fs() and sel in ("#fsBtn", "#backBtn"):
                page.evaluate(
                    "s=>{const el=document.querySelector(s);"
                    "if(s==='#backBtn'&&window.__gpnFsExitBack)"
                    "window.__gpnFsExitBack(el);"
                    "else if(el.onclick)el.onclick();"
                    "else el.dispatchEvent(new MouseEvent('click',{bubbles:true}))}",
                    sel)
        else:
            page.click(sel, timeout=5000)
        page.wait_for_timeout(650)
    try:
        if is_fs():  # Play auto-entered: toggle must EXIT
            tap("#fsBtn")
            if is_fs():
                errs.append(f"{slug}: fsBtn did not EXIT fullscreen")
        tap("#fsBtn")  # toggle must ENTER
        if not is_fs():
            errs.append(f"{slug}: fsBtn did not ENTER fullscreen")
        else:
            page.go_back(); page.wait_for_timeout(650)  # phone back exits
            if is_fs():
                errs.append(f"{slug}: phone back did not EXIT fullscreen")
            tap("#fsBtn")
            if page.query_selector("#backBtn"):
                tap("#backBtn"); page.wait_for_timeout(400)
                if is_fs():
                    errs.append(f"{slug}: backBtn left fullscreen active")
                if f"/games/{slug}/" in page.url:
                    errs.append(f"{slug}: backBtn did not return home ({page.url})")
    except Exception as e:
        errs.append(f"{slug}: FS test error {type(e).__name__} at {page.url}")
    ctx.close()
    return errs


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slugs", nargs="+")
    ap.add_argument("--langs", default="en,ar,fr,es,pt")
    ap.add_argument("--widths", default="320,360,390,412")
    ap.add_argument("--shots", default="", help="dir to save gameplay screenshots")
    args = ap.parse_args()

    from playwright.sync_api import sync_playwright

    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def handle_error(self, *a):
            pass
    handler = functools.partial(Quiet, directory=ROOT)
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()

    exe = os.path.expanduser(
        "~/.cache/ms-playwright/chromium_headless_shell-1259/"
        "chrome-headless-shell-linux64/chrome-headless-shell")
    failures = []
    with sync_playwright() as p:
        kw = {"executable_path": exe} if os.path.exists(exe) else {}
        browser = p.chromium.launch(**kw)
        for slug in args.slugs:
            failures += fs_test(browser, port, slug)
        for slug in args.slugs:
            for lang in args.langs.split(","):
                for w in [int(x) for x in args.widths.split(",")]:
                    ctx = browser.new_context(
                        viewport={"width": w, "height": int(w * 2.17)},
                        is_mobile=True, has_touch=True)
                    page = ctx.new_page()
                    url = (f"http://127.0.0.1:{port}/{LANG_PREFIX[lang]}"
                           f"games/{slug}/index.html")
                    try:
                        boxes = check_page(page, url)
                    except Exception as e:
                        failures.append(f"{slug} {lang} {w}px: LOAD ERROR {e}")
                        ctx.close(); continue
                    if args.shots and w == 390:
                        os.makedirs(args.shots, exist_ok=True)
                        page.screenshot(path=f"{args.shots}/{slug}-{lang}-390.png")
                    for i, a in enumerate(boxes):
                        if a["x"] < a["stageL"] - 1 or a["right"] > a["stageR"] + 1:
                            failures.append(
                                f"{slug} {lang} {w}px: CLIPPED {a['id']} '{a['text']}' "
                                f"x={a['x']:.0f}..{a['right']:.0f} "
                                f"stage {a['stageL']:.0f}..{a['stageR']:.0f}")
                        for b in boxes[i + 1:]:
                            hit, (ox, oy) = overlaps(a, b)
                            if hit:
                                failures.append(
                                    f"{slug} {lang} {w}px: OVERLAP {a['id']} '{a['text']}' x "
                                    f"{b['id']} '{b['text']}' by {ox}x{oy}px")
                    ctx.close()
        browser.close()
    srv.shutdown()
    if failures:
        print("HUD OVERLAP GATE: FAIL")
        for f in failures:
            print(" -", f)
        return 1
    print(f"HUD OVERLAP GATE: PASS ({', '.join(args.slugs)}; "
          f"langs={args.langs} widths={args.widths} safe-top={SAFE_TOP}px, "
          f"gameplay + fullscreen-exit test)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
