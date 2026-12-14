"""Extract homepage critical CSS from style.css by selector allowlist
(PageSpeed iter4). Used by build_portal.py; never hand-maintain a copy."""
import re, gzip, json, sys


# --- tiny CSS parser: top-level rules with brace matching, comments stripped

def parse(s):
    """Yield (prelude, body) top-level rules."""
    i, n = 0, len(s)
    while i < n:
        j = s.find("{", i)
        if j < 0: break
        prelude = s[i:j].strip()
        depth, k = 1, j + 1
        while k < n and depth:
            if s[k] == "{": depth += 1
            elif s[k] == "}": depth -= 1
            k += 1
        yield prelude, s[j+1:k-1].strip()
        i = k

# --- allowlist: classes/elements needed above the fold on homepage
# header+drawer(hidden)+hero+CTA+first row cards (+personal rows, fab, RTL)
ALLOW_CLASSES = {
 # chrome
 "wrap","logo","brand","icon-btn","site-header","header-in","header-actions",
 "search-bar","scrim","drawer","lang-wrap","lang-pop","sr-only","scroll-fab",
 # hero + CTA
 "hero","hero-art","hero-shade","hero-body","hero-kicker","hero-row",
 "hero-carousel","hero-track","hero-slide","hero-dots","hero-dot","hero-arrow",
 "hero-prev","hero-next","is-active",
 "hero-play","all-games-cta","all-games-btn","all-games-ico","all-games-count",
 "apps-promo","apps-promo-art","apps-promo-body","apps-promo-btn","apps-foot-link",
 # first sections / cards
 "section","section-head","title-row","orn","free-badge","sec-ico",
 "row-wrap","row-scroll","row-track","row-arrow","card","thumb","ribbon",
 "card-body","stars","cat-tag","card-meta","plays","fav-btn","plus-tile",
 "plus-ico","gpn-personal",
 # first category block can peek on tall/desktop viewports
}
ALLOW_ELEMS = {"html","body","a","img","button","main"}
# selector fragments to reject even if class matches (below-fold contexts)
REJECT = (".art-", ".seo-card", ".site-footer", ".footer", ".game-info",
          ".details-card", ".chip", ".promo-", ".social-", ".page",
          ".tabs", ".tab-btn", ".tags-h", ".cat-hero", ".search-hit",
          ".search-results", ".grid", ".views", ".art", "#stage", "#frame",
          "#wrap", ".rally-wrap", ".game-wrap", "gpn-fs-lock", ":fullscreen",
          ".desc", ".note", ".read-more", ".seo-more")

def selector_ok(sel):
    sel = sel.strip()
    if not sel: return False
    if any(r in sel for r in REJECT): return False
    if sel.startswith(":root"): return True
    if sel == "*": return True
    if sel.startswith(":focus-visible"): return True
    classes = re.findall(r"\.([A-Za-z0-9_-]+)", sel)
    if classes:
        return all(c in ALLOW_CLASSES for c in classes)
    # pure element / id selectors
    base = re.split(r"[\s>+~:\[]", sel)[0]
    if base in ALLOW_ELEMS: return True
    if sel in ("#menuBtn", "#drawerClose"): return True
    return False

def rule_ok(prelude):
    # keep rule if ANY comma selector is allowed; emit only allowed selectors
    sels = [s.strip() for s in prelude.split(",")]
    keep = [s for s in sels if selector_ok(s)]
    return keep

def extract(css):
    css_nc = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    out = []
    for prelude, body in parse(css_nc):
        if prelude.startswith("@media"):
            inner = []
            for p2, b2 in parse(body):
                keep = rule_ok(p2)
                if keep:
                    inner.append(",".join(keep) + "{" + b2 + "}")
            if inner:
                out.append(prelude + "{" + "".join(inner) + "}")
        elif prelude.startswith("@keyframes"):
            if "agcIn" in prelude:
                out.append(prelude + "{" + body + "}")
        elif prelude.startswith("@"):
            pass
        else:
            keep = rule_ok(prelude)
            if keep:
                out.append(",".join(keep) + "{" + body + "}")
    critical = "".join(out)
    critical = re.sub(r"\s+", " ", critical)
    critical = re.sub(r"\s*([{}:;,>])\s*", r"\1", critical).replace(";}", "}")
    return critical
