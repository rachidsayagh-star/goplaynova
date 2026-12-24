#!/usr/bin/env python3
"""GoPlayNova portal generator — Y8-inspired layout, GoPlayNova identity.

One template source -> homepages, category pages, legal-page chrome and
game-page below-stage sections in EN / AR (Fusha) / FR.
Game play code is never touched: on game pages only the <section
class="game-info"> additions (between gpn-below markers), the footer and a
portal.js include are managed here.

Run from repo root:  python3 tools/build_portal.py
"""
import hashlib
import html
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://goplaynova.com"
# Heavy media lives on Cloudflare R2 (migrated 2026-12-11); keys mirror repo
# paths. Subway Sprint media stays in the repo for now (owner's order), so
# its thumbnail keeps a local path. Change MEDIA_BASE when a custom media
# domain is connected.
MEDIA_BASE = "https://pub-4fb020d95d7547a49f4fcc62f6c7b1ce.r2.dev"
# Google Analytics 4 (owner connected 2026-12-11); async, non-blocking.
GA_ID = "G-JJ5V0YMNY5"
# PageSpeed (owner 2026-12-13, >=99): gtag.js is ~182KB and was ~600ms of
# mobile TBT. Queue config immediately (pageview preserved) but load the
# library only after window load + idle, or on first interaction.
GA_SNIPPET = ('<script>window.dataLayer=window.dataLayer||[];'
              "function gtag(){dataLayer.push(arguments);}"
              "gtag('js',new Date());gtag('config','%s');"
              "(function(){var done=false;function load(){if(done)return;done=true;"
              "var s=document.createElement('script');s.async=true;"
              "s.src='https://www.googletagmanager.com/gtag/js?id=%s';"
              "document.head.appendChild(s);}"
              "function arm(){if('requestIdleCallback' in window)"
              "requestIdleCallback(load,{timeout:3000});else setTimeout(load,1500);}"
              "if(document.readyState==='complete')arm();"
              "else window.addEventListener('load',arm);"
              "['pointerdown','keydown','touchstart'].forEach(function(e){"
              "window.addEventListener(e,load,{once:true,passive:true});});})();"
              "</script>\n" % (GA_ID, GA_ID))
# Preconnect to the media origin (LCP hero + every card thumb) and dns-prefetch
# GA; inserted in generated heads and by ensure_ga on patched game pages.
# PageSpeed iter6: NO crossorigin on the media preconnect. Plain <img>
# and image preloads are no-cors requests; a crossorigin preconnect
# warms a separate connection they cannot reuse, so the LCP hero paid
# full DNS+TCP+TLS anyway.
RESOURCE_HINTS = ('<link rel="preconnect" href="' + MEDIA_BASE + '">\n'
                  '<link rel="dns-prefetch" href="https://www.googletagmanager.com">\n')

# Shared-asset cache-busting (owner phone check 2026-12-13: hearts/counters
# invisible because pages pointed at old ?v= while portal.js/style.css had
# changed). Version = content hash, computed at build time, so any change to
# a shared asset automatically busts phone cache on regenerated pages.
# After editing portal.js/style.css/site.js WITHOUT a full regen, run
# tools/bump_asset_versions.py to rewrite the query on every page.
def _asset_q(relpath):
    with open(os.path.join(ROOT, relpath), "rb") as f:
        return "?v=" + hashlib.sha256(f.read()).hexdigest()[:8]
# PageSpeed iter4: served portal/site JS are minified build outputs of the
# readable sources in assets-src/portal/ (never hand-edit assets/js/*.js).
import sys as _sys
_sys.path.insert(0, os.path.join(ROOT, "tools"))
from minify_js import minify as _minify_js
for _src, _out in (("assets-src/portal/portal.js", "assets/js/portal.js"),
                   ("assets-src/portal/site.js", "assets/js/site.js")):
    with open(os.path.join(ROOT, _src), encoding="utf-8") as _f:
        _code = _f.read()
    with open(os.path.join(ROOT, _out), "w", encoding="utf-8") as _f:
        _f.write(_minify_js(_code))
CSS_Q = _asset_q("assets/css/style.css")
JS_Q = _asset_q("assets/js/portal.js")
SITE_Q = _asset_q("assets/js/site.js")
PAUSE_Q = _asset_q("assets/js/gpn-pause.js")

def ensure_ga(s):
    """Insert/upgrade the deferred GA4 snippet + resource hints once."""
    if "</head>" not in s:
        return s
    s = re.sub(r'<script async src="https://www\.googletagmanager\.com/gtag/js\?id='
               + GA_ID + r'"></script>\s*<script>window\.dataLayer.*?gtag\(\'config\',\''
               + GA_ID + r"\'\);</script>\n?", GA_SNIPPET, s, count=1, flags=re.S)
    if GA_ID not in s:
        s = s.replace("</head>", GA_SNIPPET + "</head>", 1)
    s = s.replace('<link rel="preconnect" href="' + MEDIA_BASE + '" crossorigin>',
                  '<link rel="preconnect" href="' + MEDIA_BASE + '">')
    for hint in RESOURCE_HINTS.splitlines():
        if hint and hint not in s:
            s = s.replace("</head>", hint + "\n</head>", 1)
    return s

# Long-press guard (Rachid, 2026-12-13): holding buttons/HUD/board must never
# open the Android copy/selection callout. Inlined into every game page head
# by patch_game_page (every game, Subway Sprint included since its
# normalization 2026-12-13) so a cached shared
# stylesheet cannot lose it and future games inherit it on first regen.
# Inputs/textareas/contenteditable stay selectable. Idempotent: pages that
# already carry the guard (104 games x5, inline batch 2026-12-13) are kept
# byte-identical.
LP_GUARD = """<style id="gpn-lp-guard">/* GoPlayNova long-press guard: holding buttons/HUD/board must never open the Android copy/selection callout (inline so a cached shared stylesheet cannot lose it) */
#stage,#stage *,.game-wrap,.game-wrap *,#frame,#frame *,#wrap,#wrap *,.rally-wrap,.rally-wrap *{-webkit-user-select:none!important;user-select:none!important;-webkit-touch-callout:none!important;-webkit-tap-highlight-color:transparent}
#stage img,.game-wrap img,#frame img,#wrap img,.rally-wrap img{-webkit-user-drag:none}
#stage input,#stage textarea,.game-wrap input,.game-wrap textarea,#frame input,#frame textarea{-webkit-user-select:text!important;user-select:text!important;-webkit-touch-callout:default!important}
</style>
<script id="gpn-lp-guard-js">(function(){var S="#stage,.game-wrap,#frame,#wrap,.rally-wrap";["contextmenu","selectstart","dragstart"].forEach(function(ev){document.addEventListener(ev,function(e){var t=e.target;if(t&&t.closest&&!t.closest("input,textarea,[contenteditable]")&&t.closest(S))e.preventDefault();},true);});})();</script>
"""


FS_EXIT = '<script id="gpn-fs-exit">(function(){var leaving=false;window.__gpnFsExitBack=function(b){if(!document.fullscreenElement)return false;leaving=true;var home=(b.dataset&&b.dataset.home)||b.getAttribute(\'href\')||\'../../\';var done=false,go=function(){if(!done){done=true;location.href=home}};try{var p=document.exitFullscreen();if(p&&p.then){p.then(go,go);setTimeout(go,450)}else go()}catch(_){go()}return true};document.addEventListener(\'click\',function(e){var f=e.target.closest&&e.target.closest(\'#fsBtn\');if(f&&document.fullscreenElement){e.preventDefault();e.stopPropagation();try{document.exitFullscreen()}catch(_){}return}var b=e.target.closest&&e.target.closest(\'#backBtn\');if(!b||!document.fullscreenElement)return;e.preventDefault();e.stopPropagation();window.__gpnFsExitBack(b)},true);document.addEventListener(\'fullscreenchange\',function(){if(document.fullscreenElement){try{window.history.pushState({gpnFs:1},\'\')}catch(_){}}else if(!leaving&&window.history.state&&window.history.state.gpnFs){leaving=true;window.history.back();setTimeout(function(){leaving=false},300)}});window.addEventListener(\'popstate\',function(){if(document.fullscreenElement){leaving=true;try{document.exitFullscreen()}catch(_){}setTimeout(function(){leaving=false},300)}})})();</script>'
def ensure_fs_exit(s):
    """Lesson L5: fullscreen exit on EVERY game (audit 2026-12-13)."""
    if "</body>" not in s: return s
    s = re.sub(r'<script id="gpn-fs-exit">.*?</script>\s*', "", s, flags=re.S)
    return s.replace("</body>", FS_EXIT + "\n</body>", 1)
BACK_LABEL = {"en":"Back","ar":"رجوع","fr":"Retour","es":"Atrás","pt":"Voltar"}
def normalize_back(s, lang, from_dir):
    """Lesson L18: back to language-matching home, localized label."""
    home = rel(from_dir, home_dir(lang))
    def fix(m):
        tag=m.group(0)
        tag=re.sub(r'href="[^"]*"','href="%s"'%home,tag)
        tag=re.sub(r'data-home="[^"]*"','data-home="%s"'%home,tag)
        if 'href=' not in tag and 'data-home=' not in tag:
            tag=tag[:-1]+' data-home="%s">'%home
        return re.sub(r'aria-label="[^"]*"','aria-label="%s"'%BACK_LABEL[lang],tag)
    return re.sub(r'<(?:a|button)[^>]*id="backBtn"[^>]*>',fix,s)
def ensure_lp_guard(s):
    """Insert the long-press guard once, just before </head>."""
    if "</head>" not in s:
        return s
    s = re.sub(r'<style id="gpn-lp-guard">.*?</style>\s*', "", s, flags=re.S)
    s = re.sub(r'<script id="gpn-lp-guard-js">.*?</script>\s*', "", s, flags=re.S)
    return s.replace("</head>", LP_GUARD + "</head>", 1)
# Subway Sprint normalized 2026-12-13 (owner: ChatGPT work done, assets on
# Cloudflare, treat it like every other game in every fix/procedure).
# No game is excluded from full regeneration anymore.
LOCAL_THUMB_GAMES = set()  # Beat Maker media migrated to R2 2026-12-11 after token reconnect
# New Nova thumbnail lives on R2 (cache-busted name); game files untouched.
THUMB_OVERRIDE = {"sky-petal-roll": "assets/images/sky-petal-roll/thumbnail-v3.webp", "subway-sprint": "assets/images/subway-sprint/v8/thumbnail.webp", "canyon-rally": "assets/images/canyon-rally/thumbnail-v5.webp"}
LANGS = ["en", "ar", "fr", "es", "pt"]
# Store cross-links (indexing, 2026-12-24): footer on every page + a
# contextual chip on puzzle-like game pages, same-language store URL.
STORE_LABEL = {"en": "HTML5 Game Store", "ar": "متجر ألعاب HTML5",
               "fr": "Boutique de jeux HTML5", "es": "Tienda de juegos HTML5",
               "pt": "Loja de jogos HTML5"}
def store_url(lang):
    return "https://store.goplaynova.com/" + ("" if lang == "en" else lang + "/")
# Language option labels written IN the current page language (owner order
# 2026-12-11): Arabic pages show الإنجليزية/العربية/الفرنسية, etc.
LANG_NAMES = {
    "en": {"en": "English", "ar": "Arabic", "fr": "French"},
    "ar": {"en": "الإنجليزية", "ar": "العربية", "fr": "الفرنسية"},
    "fr": {"en": "Anglais", "ar": "Arabe", "fr": "Français"},
}
ROW_CAP = 10  # max game cards per homepage row, then the PLUS/More tile
ALL_GAMES_HOME_CAP = 20  # owner 2026-12-12: homepage All Games = latest 20 only
# Social accounts (owner, 2026-12-11): fill a URL here and re-run the
# generator — that icon activates in the footer card on all portal pages
# and joins the Organization sameAs JSON-LD. Empty = card stays hidden.
SOCIAL_LINKS = {"facebook": "", "instagram": "", "tiktok": "", "youtube": ""}
SOCIAL_META = {
    "facebook": ("Facebook", "#1877f2", "M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.6-1.5h1.3V4.9c-.3 0-1.1-.1-2-.1-2 0-3.4 1.2-3.4 3.5V11H8.5v3H11v7h2.5z"),
    "instagram": ("Instagram", "#e1306c", "M12 8.8A3.2 3.2 0 1 0 12 15.2 3.2 3.2 0 0 0 12 8.8zm0-2.1a5.3 5.3 0 1 1 0 10.6 5.3 5.3 0 0 1 0-10.6zm6.9-.3a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0zM12 4.2c2.5 0 2.8 0 3.8.1 2.6.1 3.8 1.3 3.9 3.9 0 1 .1 1.3.1 3.8s0 2.8-.1 3.8c-.1 2.6-1.3 3.8-3.9 3.9-1 .1-1.3.1-3.8.1s-2.8 0-3.8-.1c-2.6-.1-3.8-1.3-3.9-3.9-.1-1-.1-1.3-.1-3.8s0-2.8.1-3.8c.1-2.6 1.3-3.8 3.9-3.9 1-.1 1.3-.1 3.8-.1M12 2.5c-2.6 0-2.9 0-3.9.1-3.4.2-5.2 2-5.4 5.4 0 1-.1 1.3-.1 4s0 3 .1 4c.2 3.4 2 5.2 5.4 5.4 1 .1 1.3.1 3.9.1s2.9 0 3.9-.1c3.4-.2 5.2-2 5.4-5.4.1-1 .1-1.3.1-4s0-3-.1-4c-.2-3.4-2-5.2-5.4-5.4-1-.1-1.3-.1-3.9-.1z"),
    "tiktok": ("TikTok", "#fe2c55", "M16.6 3c.4 2 1.8 3.6 3.9 3.9v3c-1.5 0-2.9-.5-3.9-1.3v6.6c0 3.4-2.4 5.8-5.6 5.8A5.5 5.5 0 0 1 5.5 15.5c0-3.2 2.7-5.7 6-5.4v3.1c-1.5-.3-2.9.7-2.9 2.3 0 1.3 1 2.4 2.4 2.4 1.5 0 2.5-1.1 2.5-2.8V3h3.1z"),
    "youtube": ("YouTube", "#ff0000", "M21.6 7.2a2.8 2.8 0 0 0-2-2C17.9 4.8 12 4.8 12 4.8s-5.9 0-7.6.4a2.8 2.8 0 0 0-2 2A29 29 0 0 0 2 12a29 29 0 0 0 .4 4.8 2.8 2.8 0 0 0 2 2c1.7.4 7.6.4 7.6.4s5.9 0 7.6-.4a2.8 2.8 0 0 0 2-2A29 29 0 0 0 22 12a29 29 0 0 0-.4-4.8zM10 15.2V8.8L15.5 12 10 15.2z"),
}

# Language flags (owner choices 2026-12-11): ar=Saudi Arabia, en=USA,
# fr=France, es=Spain, pt=Portugal. Inline SVG for consistent rendering.
FLAGS = {
 "en": '<svg class="flag" viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" fill="#fff"/><path d="M0 0h24v2.3H0zm0 4.6h24v2.3H0zm0 4.6h24v2.3H0zm0 4.6h24V16H0z" fill="#b22234"/><rect width="11" height="8" fill="#3c3b6e"/><g fill="#fff"><circle cx="2" cy="2" r=".8"/><circle cx="5.5" cy="2" r=".8"/><circle cx="9" cy="2" r=".8"/><circle cx="3.7" cy="4" r=".8"/><circle cx="7.3" cy="4" r=".8"/><circle cx="2" cy="6" r=".8"/><circle cx="5.5" cy="6" r=".8"/><circle cx="9" cy="6" r=".8"/></g></svg>',
 "ar": '<svg class="flag" viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" fill="#165d31"/><g stroke="#fff" stroke-width="1.1" stroke-linecap="round"><path d="M4 5.2c2-1.4 4 .8 6-.4s4 .6 6-.2M5 7.6c2.4-1.2 4.6.8 7-.2 2.2-.9 4 .4 6-.2" fill="none"/><path d="M4 11.4h13.5M17.5 11.4l2-1M17.5 11.4l2 1"/></g></svg>',
 "fr": '<svg class="flag" viewBox="0 0 24 16" aria-hidden="true"><rect width="8" height="16" fill="#0055a4"/><rect x="8" width="8" height="16" fill="#fff"/><rect x="16" width="8" height="16" fill="#ef4135"/></svg>',
 "es": '<svg class="flag" viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" fill="#aa151b"/><rect y="4" width="24" height="8" fill="#f1bf00"/><rect x="5" y="6.4" width="3" height="3.6" rx=".6" fill="#aa151b"/></svg>',
 "pt": '<svg class="flag" viewBox="0 0 24 16" aria-hidden="true"><rect width="9.6" height="16" fill="#046a38"/><rect x="9.6" width="14.4" height="16" fill="#da291c"/><circle cx="9.6" cy="8" r="3.4" fill="#ffe900" stroke="#000" stroke-width=".4"/><circle cx="9.6" cy="8" r="1.7" fill="#da291c"/></svg>',
}
TODAY = "2026-12-13"  # legacy; sitemap lastmod uses real article dates only (2026-12-16 SC audit)
# Articles (owner order 2026-12-11): daily gaming articles A-to-Z.
# Data lives in tools/articles_data.py; newest first.
sys_path_added = False
try:
    from articles_data import ARTICLES
except ImportError:
    import sys as _sys
    _sys.path.insert(0, os.path.join(ROOT, "tools"))
    from articles_data import ARTICLES
# Real view counter (Cloudflare Worker + KV, deployed 2026-12-11).
# Counts are REAL only — never seeded. UI hides counts on fetch failure.
VIEWS_API = "https://goplaynova-views.goplaynova.workers.dev"

# ---------------------------------------------------------------- data ----
# slug, title, categories, stars (editorial), is_new, genre tags per lang,
# short description per lang
GAMES = [
    ("jewel-quest", "Jewel Quest", ["match-3"], 5, False,
     {"en": ["Match-3", "Jewels", "100 levels"], "ar": ["مطابقة ثلاثية", "جواهر", "100 مستوى"], "fr": ["Match-3", "Joyaux", "100 niveaux"]},
     {"en": "Swap sparkling gems and forge color bombs across 100 temple levels.",
      "ar": "بادِل الجواهر المتلألئة واصنع قنابل الألوان عبر 100 مستوى في المعبد.",
      "fr": "Échangez les gemmes et créez des bombes de couleur sur 100 niveaux."}),
    ("bubble-pop-kingdom", "Bubble Pop Kingdom", ["puzzle"], 5, False,
     {"en": ["Bubble Shooter", "120 levels"], "ar": ["إطلاق فقاعات", "120 مستوى"], "fr": ["Tir de bulles", "120 niveaux"]},
     {"en": "Aim, shoot and pop matching bubbles across 120 colorful levels.",
      "ar": "صوّب وأطلق وفرقع الفقاعات المتطابقة عبر 120 مستوى ملونًا.",
      "fr": "Visez, tirez et éclatez les bulles assorties sur 120 niveaux colorés."}),
    ("mahjong-garden", "Mahjong Garden", ["mahjong"], 5, False,
     {"en": ["Mahjong Connect", "Tiles", "90 levels"], "ar": ["ربط ماهجونغ", "بلاطات", "90 مستوى"], "fr": ["Mahjong Connect", "Tuiles", "90 niveaux"]},
     {"en": "Link matching tiles with two turns or less across 90 garden levels.",
      "ar": "صِل البلاطات المتطابقة بمنعطفين أو أقل عبر 90 مستوى في الحديقة.",
      "fr": "Reliez les tuiles identiques en deux virages max sur 90 niveaux."}),
    ("solitaire-royal", "Solitaire Royal", ["cards"], 5, False,
     {"en": ["Solitaire", "Klondike", "Daily challenge"], "ar": ["سوليتير", "كلوندايك", "تحدٍّ يومي"], "fr": ["Solitaire", "Klondike", "Défi quotidien"]},
     {"en": "Classic Klondike solitaire with royal art, daily challenge and hints.",
      "ar": "سوليتير كلوندايك الكلاسيكية برسوم ملكية وتحدٍّ يومي وتلميحات.",
      "fr": "Le solitaire Klondike classique, défi quotidien et indices."}),
    ("santa-gift-rescue", "Santa Gift Rescue", ["puzzle"], 4, False,
     {"en": ["Pull the Pin", "Christmas", "60 levels"], "ar": ["سحب المسامير", "عيد الميلاد", "60 مستوى"], "fr": ["Goupilles", "Noël", "60 niveaux"]},
     {"en": "Pull the golden pins in the right order to drop gifts to Santa.",
      "ar": "اسحب المسامير الذهبية بالترتيب الصحيح لإسقاط الهدايا إلى بابا نويل.",
      "fr": "Retirez les goupilles dorées dans le bon ordre pour livrer les cadeaux."}),
    ("fruit-sort", "Fruit Sort", ["puzzle"], 4, False,
     {"en": ["Sorting", "Tubes", "100 levels"], "ar": ["فرز", "أنابيب", "100 مستوى"], "fr": ["Tri", "Tubes", "100 niveaux"]},
     {"en": "Pour fruits between tubes until each tube holds one kind — 100 levels.",
      "ar": "اسكب الفواكه بين الأنابيب حتى يحتوي كل أنبوب على نوع واحد — 100 مستوى.",
      "fr": "Versez les fruits entre les tubes jusqu'à trier chaque sorte — 100 niveaux."}),
    ("block-nova", "Block Nova", ["puzzle"], 4, False,
     {"en": ["Blocks", "10×10", "Endless"], "ar": ["مكعبات", "10×10", "لا نهائي"], "fr": ["Blocs", "10×10", "Sans fin"]},
     {"en": "Drag gem blocks onto the 10×10 board and clear rows, columns and squares.",
      "ar": "اسحب المكعبات إلى لوحة 10×10 وامسح الصفوف والأعمدة والمربعات.",
      "fr": "Glissez les blocs sur la grille 10×10 et effacez lignes, colonnes et carrés."}),
    ("fruit-merge", "Fruit Merge", ["puzzle"], 5, False,
     {"en": ["Merge", "Watermelon", "Endless"], "ar": ["دمج", "بطيخ", "لا نهائي"], "fr": ["Fusion", "Pastèque", "Sans fin"]},
     {"en": "Drop fruits, merge pairs and grow the giant watermelon.",
      "ar": "أسقط الفواكه وادمج المتشابهة حتى تصنع البطيخة العملاقة.",
      "fr": "Laissez tomber les fruits, fusionnez-les et créez la pastèque géante."}),
    ("knife-master", "Knife Master", ["arcade"], 4, False,
     {"en": ["Knife Throwing", "Timing", "75 stages"], "ar": ["رمي سكاكين", "توقيت", "75 مرحلة"], "fr": ["Lancer de couteaux", "Timing", "75 étapes"]},
     {"en": "Time your throws into the spinning log — 75 stages with boss targets.",
      "ar": "وقّت رمياتك في الجذع الدوّار — 75 مرحلة بأهداف زعماء.",
      "fr": "Lancez vos couteaux dans la bûche tournante — 75 étapes avec boss."}),
    ("subway-sprint", "Subway Sprint", ["arcade"], 5, True,
     {"en": ["Runner", "3D", "Trains"], "ar": ["عدّاء", "ثلاثي الأبعاد", "قطارات"], "fr": ["Runner", "3D", "Trains"]},
     {"en": "Dodge trains, jump barriers and grab coins in real-time 3D.",
      "ar": "تفادَ القطارات واقفز فوق الحواجز واجمع العملات بثلاثة أبعاد حقيقية.",
      "fr": "Esquivez les trains, sautez les barrières et ramassez les pièces en 3D."}),
    ("snake-arena", "Snake Arena", ["arcade"], 4, True,
     {"en": [".io Snake", "Arena", "Bots"], "ar": ["ثعبان", "ساحة", "بوتات"], "fr": ["Serpent .io", "Arène", "Bots"]},
     {"en": "Eat glowing orbs, grow huge and trap rival snakes in the arena.",
      "ar": "كُل الكرات المتوهجة واكبر واحبس الثعابين المنافسة في الساحة.",
      "fr": "Mangez les orbes, devenez énorme et piégez les serpents rivaux."}),
    ("screw-sort-master", "Screw Sort Master", ["puzzle"], 4, True,
     {"en": ["Screw Sort", "Bolts", "100 levels"], "ar": ["فرز براغي", "مسامير", "100 مستوى"], "fr": ["Tri de vis", "Boulons", "100 niveaux"]},
     {"en": "Unscrew colored screws into matching toolboxes across 100 levels.",
      "ar": "فكّ البراغي الملونة في صناديق الأدوات المطابقة عبر 100 مستوى.",
      "fr": "Dévissez les vis colorées dans les boîtes assorties sur 100 niveaux."}),
    ("capybara-tycoon", "Capybara Tycoon", ["arcade"], 5, True,
     {"en": ["Idle Clicker", "Tycoon", "Offline earnings"], "ar": ["نقر وخمول", "إمبراطورية", "أرباح الغياب"], "fr": ["Idle Clicker", "Tycoon", "Gains hors ligne"]},
     {"en": "Tap the capybara, build its city and earn melons even while away.",
      "ar": "انقر الكابيبارا وابنِ مدينتها واكسب البطيخ حتى أثناء غيابك.",
      "fr": "Touchez le capybara, bâtissez sa ville et gagnez même hors ligne."}),
    ("word-quest", "Word Quest", ["word"], 5, True,
     {"en": ["Word Connect", "Letter Wheel", "100 levels"], "ar": ["كلمات", "عجلة الحروف", "100 مستوى"], "fr": ["Mots", "Roue de lettres", "100 niveaux"]},
     {"en": "Swipe the letter wheel, find every hidden word and clear 100 levels.",
      "ar": "مرّر عجلة الحروف واعثر على كل الكلمات المخفية وأكمل 100 مستوى.",
      "fr": "Glissez la roue de lettres, trouvez tous les mots cachés sur 100 niveaux."}),
    ("basketball-duel", "Basketball Duel", ["sports"], 5, True,
     {"en": ["Basketball", "1v1 Duel", "60 stages"], "ar": ["كرة سلة", "نزال فردي", "60 مرحلة"], "fr": ["Basket", "Duel 1v1", "60 étapes"]},
     {"en": "Swipe to shoot, clear 60 stages and beat the rival in 1v1 AI duels.",
      "ar": "مرّر للتسديد وأكمل 60 مرحلة واهزم المنافس في نزالات فردية ضد الذكاء الاصطناعي.",
      "fr": "Glissez pour tirer, terminez 60 étapes et battez le rival en duels 1v1 contre l'IA."}),
    ("parking-master", "Parking Master", ["racing"], 5, True,
     {"en": ["Parking", "Driving", "60 levels"], "ar": ["ركن السيارات", "قيادة", "60 مستوى"], "fr": ["Stationnement", "Conduite", "60 niveaux"]},
     {"en": "Steer, brake and slide into the glowing spot across 60 parking levels.",
      "ar": "وجّه وافرمل وانزلق إلى مكان الركن المتوهج عبر 60 مستوى.",
      "fr": "Tournez, freinez et glissez dans la place lumineuse sur 60 niveaux."}),
    ("fashion-studio", "Fashion Studio", ["girls"], 5, True,
     {"en": ["Dress Up", "Fashion", "12 themes"], "ar": ["تلبيس", "أزياء", "12 موضوعًا"], "fr": ["Habillage", "Mode", "12 thèmes"]},
     {"en": "Dress the model with 42 outfits, match 12 fashion themes and shine on the runway.",
      "ar": "ألبسي العارضة 42 قطعة ملابس وطابقي 12 موضوع أزياء وتألقي على منصة العرض.",
      "fr": "Habillez le mannequin avec 42 tenues, respectez 12 thèmes de mode et brillez sur le podium."}),
    ("hidden-treasure", "Hidden Treasure", ["hidden-object"], 5, True,
     {"en": ["Hidden Object", "Seek & Find", "36 levels"], "ar": ["أشياء مخفية", "ابحث واعثر", "36 مستوى"], "fr": ["Objets Cachés", "Cherche et Trouve", "36 niveaux"]},
     {"en": "Search 6 magical scenes and find every hidden treasure across 36 levels.",
      "ar": "ابحث في 6 مشاهد سحرية واعثر على كل كنز مخفي عبر 36 مستوى.",
      "fr": "Explorez 6 scènes magiques et trouvez chaque trésor caché sur 36 niveaux."}),
    ("tower-defense-kingdom", "Tower Defense Kingdom", ["strategy"], 5, True,
     {"en": ["Tower Defense", "Strategy", "30 levels"], "ar": ["الدفاع عن الأبراج", "استراتيجية", "30 مستوى"], "fr": ["Tower Defense", "Stratégie", "30 niveaux"]},
     {"en": "Build 5 tower types, stop goblin hordes and bosses, and defend your castle across 30 levels.",
      "ar": "ابنِ 5 أنواع من الأبراج وأوقف جحافل العفاريت والزعماء ودافع عن قلعتك عبر 30 مستوى.",
      "fr": "Construisez 5 types de tours, arrêtez les hordes et les boss, et défendez votre château sur 30 niveaux."}),
    ("monster-survivors", "Monster Survivors", ["arcade"], 5, True,
     {"en": ["Survivors", "Arena Shooter", "Auto-fire"], "ar": ["النجاة من الوحوش", "ساحة إطلاق نار", "إطلاق تلقائي"], "fr": ["Survie", "Arène de tir", "Tir auto"]},
     {"en": "Steer your hero, auto-shoot monster hordes, collect XP gems and evolve 5 weapons — survive 10 minutes!",
      "ar": "وجّه بطلك وأطلق النار تلقائيًا على جحافل الوحوش واجمع جواهر الخبرة وطوّر 5 أسلحة — انجُ 10 دقائق!",
      "fr": "Guidez votre héros, tirez automatiquement sur les hordes, ramassez les gemmes XP et faites évoluer 5 armes — survivez 10 minutes !"}),
    ("burger-empire", "Burger Empire", ["arcade"], 5, True,
     {"en": ["Cooking", "Restaurant", "40 days"], "ar": ["طبخ", "مطعم", "40 يومًا"], "fr": ["Cuisine", "Restaurant", "40 jours"]},
     {"en": "Cook burgers, fries and shakes, serve the rush across 40 days and upgrade your kitchen.",
      "ar": "اطهِ البرغر والبطاطس والميلك شيك واخدم الازدحام عبر 40 يومًا وطوّر مطبخك.",
      "fr": "Cuisinez burgers, frites et milkshakes, servez le rush sur 40 jours et améliorez votre cuisine."}),
    ("hill-climb-nova", "Hill Climb Nova", ["racing"], 5, True,
     {"en": ["Hill Climb", "Physics Driving", "Flips"], "ar": ["تسلق التلال", "قيادة فيزيائية", "قلبات"], "fr": ["Collines", "Conduite physique", "Saltos"]},
     {"en": "Climb endless hills, grab fuel, flip for bonuses and unlock 6 vehicles and 4 stages.",
      "ar": "تسلّق تلالًا لا نهائية والتقط الوقود واقلب للمكافآت وافتح 6 مركبات و4 مراحل.",
      "fr": "Grimpez des collines infinies, attrapez l'essence, faites des saltos et débloquez 6 véhicules et 4 décors."}),
    ("territory-io-arena", "Territory.io Arena", ["arcade"], 5, True,
     {"en": ["Territory", ".io Arena", "Claim Land"], "ar": ["احتلال الأراضي", "ساحة io", "اقطع المسارات"], "fr": ["Territoire", "Arène .io", "Conquête"]},
     {"en": "Draw trails, close loops to claim land and cut rival trails to rule the arena.",
      "ar": "ارسم المسارات وأغلق الحلقات لاحتلال الأرض واقطع مسارات المنافسين لتسيطر على الساحة.",
      "fr": "Tracez des lignes, fermez des boucles et coupez les lignes rivales pour dominer l'arène."}),
    ("arrow-escape", "Arrow Escape", ["puzzle"], 5, True,
     {"en": ["Arrow Puzzle", "Logic", "100 levels"], "ar": ["ألغاز أسهم", "منطق", "100 مستوى"], "fr": ["Puzzle flèches", "Logique", "100 niveaux"]},
     {"en": "Tap arrow tiles to slide them out in the right order and reveal hidden pictures across 100 levels.",
      "ar": "انقر بلاطات الأسهم لإخراجها بالترتيب الصحيح واكشف الصور المخفية عبر 100 مستوى.",
      "fr": "Touchez les tuiles flèches pour les faire sortir dans le bon ordre et révélez les images cachées sur 100 niveaux."}),
    ("monkey-mart-tycoon", "Monkey Mart Tycoon", ["arcade"], 5, True,
     {"en": ["Idle Tycoon", "Supermarket", "Monkey"], "ar": ["إمبراطورية خاملة", "سوبر ماركت", "قرد"], "fr": ["Tycoon Idle", "Supermarché", "Singe"]},
     {"en": "Stock shelves, serve animal customers, hire monkey helpers and expand your supermarket empire.",
      "ar": "املأ الرفوف واخدم الزبائن من الحيوانات ووظّف قرودًا مساعدة ووسّع إمبراطورية السوبر ماركت.",
      "fr": "Remplissez les rayons, servez les clients animaux, embauchez des singes et agrandissez votre supermarché."}),
    ("penalty-kings", "Penalty Kings", ["sports"], 5, True,
     {"en": ["Penalty Kick", "Soccer", "Tournament"], "ar": ["ركلات جزاء", "كرة قدم", "بطولة"], "fr": ["Penaltys", "Football", "Tournoi"]},
     {"en": "Swipe to shoot penalties with curve, beat AI keepers and win the 8-team Tournament.",
      "ar": "مرّر لتسديد ركلات الجزاء مع التقويس واهزم حراس الذكاء الاصطناعي واربح بطولة 8 منتخبات.",
      "fr": "Glissez pour tirer des penaltys avec effet, battez les gardiens IA et gagnez le Tournoi des 8 équipes."}),
    ("coloring-book-studio", "Coloring Book Studio", ["girls"], 5, True,
     {"en": ["Coloring Pages", "Princess & Unicorn", "12 pages"], "ar": ["صفحات تلوين", "أميرة ووحيد قرن", "12 صفحة"], "fr": ["Coloriage", "Princesse et Licorne", "12 pages"]},
     {"en": "Tap to color 12 cute pages — princess, unicorn, mermaid and mandala — with gradient and glitter paints.",
      "ar": "انقر لتلوين 12 صفحة لطيفة — أميرة ووحيد قرن وحورية بحر وماندالا — بألوان متدرجة ولامعة.",
      "fr": "Touchez pour colorier 12 pages adorables — princesse, licorne, sirène et mandala — en dégradés et paillettes."}),
    ("escape-room-mysteries", "Escape Room Mysteries", ["puzzle"], 5, True,
     {"en": ["Escape Room", "Point & Click", "6 rooms"], "ar": ["غرف الهروب", "انقر وابحث", "6 غرف"], "fr": ["Escape Room", "Point & Click", "6 pièces"]},
     {"en": "Search 6 locked rooms, combine items, crack code locks and escape!",
      "ar": "ابحث في 6 غرف مقفلة وادمج العناصر وفك أقفال الرموز واهرب!",
      "fr": "Fouillez 6 pièces verrouillées, combinez les objets, décodez les cadenas et sortez !"}),
    ("beat-maker-studio", "Beat Maker Studio", ["arcade"], 5, True,
     {"en": ["Beat Maker", "Music Maker", "16-Step Loops"], "ar": ["صنع الإيقاع", "صانع موسيقى", "حلقات 16 خطوة"], "fr": ["Beat Maker", "Création Musicale", "Boucles 16 pas"]},
     {"en": "Tap pads to make beats with 6 instruments, remix presets, unlock kits and share your beat code.",
      "ar": "انقر الوسادات لصنع الإيقاعات بـ6 آلات وأعد مزج الإيقاعات الجاهزة وافتح المجموعات وشارك رمز إيقاعك.",
      "fr": "Touchez les pads pour créer des beats avec 6 instruments, remixez, débloquez des kits et partagez votre code."}),
    ("canyon-rally", "Canyon Rally 3D", ["racing"], 0, True,
     {"en": ["Rally", "3D", "Drift", "10 routes"], "ar": ["رالي", "ثلاثي الأبعاد", "انزلاق", "10 مسارات"], "fr": ["Rallye", "3D", "Dérapage", "10 parcours"]},
     {"en": "Race ten varied circuits against rivals, drift around curves and boost with nitro.", "ar": "تسابق في عشرة مسارات جبلية، وانزلق في المنعطفات واستخدم النيترو لتجاوز منافسيك.", "fr": "Affrontez vos rivaux sur dix parcours de montagne, dérapez et utilisez le nitro."}),
    ("nova-party-cards", "Nova Party Cards", ["cards"], 5, True,
     {"en": ['Card Game', 'Vs AI', '12 Tables'], "ar": ['لعبة ورق', 'ضد الذكاء الاصطناعي', '12 طاولة'], "fr": ['Jeu de Cartes', "Contre l'IA", '12 Tables']},
     {"en": 'Match colors and numbers, stack Storm cards and shout Nova against 3 AI rivals across 12 tournament tables.',
      "ar": 'طابِق الألوان والأرقام وكدّس بطاقات العاصفة واصح نوفا ضد 3 منافسين عبر 12 طاولة بطولة.',
      "fr": 'Associez couleurs et nombres, empilez les Tempêtes et criez Nova contre 3 rivaux IA sur 12 tables de tournoi.'}),
    ("word-groups", "Word Groups", ["word"], 5, True,
     {"en": ['Word Puzzle', 'Daily Challenge', '120 Levels'], "ar": ['ألغاز كلمات', 'تحدٍّ يومي', '120 مستوى'], "fr": ['Jeu de mots', 'Défi quotidien', '120 niveaux']},
     {"en": 'Sort 16 words into 4 hidden groups across 120 levels and a daily puzzle.',
      "ar": 'رتّب 16 كلمة في 4 مجموعات مخفية عبر 120 مستوى ولغز يومي.',
      "fr": 'Triez 16 mots en 4 groupes cachés sur 120 niveaux et un puzzle quotidien.'}),
    ("museum-of-secrets", "Museum of Secrets", ["hidden-object"], 5, True,
     {"en": ['Hidden Object', 'Seek & Find', '48 Levels', 'Spot the Difference'], "ar": ['أشياء مخفية', 'ابحث واعثر', '48 مستوى', 'اكتشف الفروق'], "fr": ['Objets Cachés', 'Cherche et Trouve', '48 niveaux', 'Différences']},
     {"en": 'Search 8 museum halls, match silhouettes and spot differences across 48 levels.', "ar": 'ابحث في 8 قاعات متحف وطابِق الظلال واكتشف الفروق عبر 48 مستوى.', "fr": 'Fouillez 8 salles de musée, associez les silhouettes et trouvez les différences sur 48 niveaux.'}),
    ("mahjong-temple", "Mahjong Temple", ["mahjong"], 5, True,
     {"en": ['Mahjong Solitaire', 'Tile Matching', '120 Layouts', 'Daily Puzzle', 'Zen Mode'], "ar": ['ماهجونغ سوليتير', 'مطابقة بلاطات', '120 تخطيطًا', 'لغز يومي', 'وضع الزن'], "fr": ['Mahjong Solitaire', 'Tuiles à associer', '120 plateaux', 'Puzzle quotidien', 'Mode zen']},
     {"en": 'Classic stacked-tile Mahjong Solitaire: clear 120 guaranteed-solvable layouts across 6 temples.', "ar": 'ماهجونغ سوليتير كلاسيكية بالبلاطات المكدّسة: أخلِ 120 تخطيطًا مضمون الحل عبر 6 معابد.', "fr": 'Mahjong Solitaire classique aux tuiles empilées : videz 120 plateaux toujours solubles dans 6 temples.'}),
    ("crystal-kingdoms", "Crystal Kingdoms", ["strategy"], 5, True,
     {"en": ['Strategy', 'Turn-Based', 'Vs AI', '40 Missions', 'Kingdom Conquest'], "ar": ['استراتيجية', 'بالأدوار', 'ضد الذكاء الاصطناعي', '40 مهمة', 'غزو الممالك'], "fr": ['Stratégie', 'Tour par Tour', "Contre l'IA", '40 Missions', 'Conquête de Royaume']},
     {"en": 'Turn-based strategy vs AI: claim crystal mines, build keeps and conquer 40 missions across 4 realms.', "ar": 'استراتيجية بالأدوار ضد الذكاء الاصطناعي: استولِ على مناجم الكريستال وابنِ الحصون واغزُ 40 مهمة عبر 4 ممالك.', "fr": 'Stratégie au tour par tour vs IA : prenez les mines de cristal, bâtissez des donjons, 40 missions sur 4 royaumes.'}),
    ("garden-gems", "Garden Gems", ["match-3"], 5, True,
     {"en": ['Match-3', 'Garden Puzzle', '120 Levels', 'Daily Puzzle'], "ar": ['مطابقة ثلاثية', 'ألغاز حديقة', '120 مستوى', 'لغز يومي'], "fr": ['Match-3', 'Puzzle Jardin', '120 Niveaux', 'Puzzle Quotidien']},
     {"en": 'Restore 6 blooming gardens in a match-3 adventure: 120 levels, flower bombs, rainbow orbs and a daily puzzle.',
      "ar": 'رمّم 6 حدائق مزهرة في مغامرة مطابقة ثلاثية: 120 مستوى وقنابل زهور وكرات قوس قزح ولغز يومي.',
      "fr": 'Restaurez 6 jardins fleuris dans une aventure match-3 : 120 niveaux, bombes florales, orbes arc-en-ciel et puzzle quotidien.'}),
    ("nova-golf-masters", "Nova Golf Masters", ["sports"], 5, True,
     {"en": ['Golf', 'Sports', '60 Holes', 'Daily Hole', 'Tournament'], "ar": ['غولف', 'رياضة', '60 حفرة', 'حفرة يومية', 'بطولة'], "fr": ['Golf', 'Sport', '60 Trous', 'Trou du Jour', 'Tournoi']},
     {"en": 'Swipe-aim golf across 60 holes and 6 courses: wind, spin, sand, water, slopes and tournament cups.', "ar": 'غولف بالسحب والتصويب عبر 60 حفرة و6 ملاعب: رياح ودوران ورمال وماء ومنحدرات وكؤوس بطولة.', "fr": 'Golf au glisser-viser sur 60 trous et 6 parcours : vent, effet, sable, eau, pentes et coupes de tournoi.'}),
    ("nova-drift-trials", "Nova Drift Trials", ["racing"], 5, True,
     {"en": ['Drift Racing', 'Time Trial', '60 Tracks', 'Ghost Lap', 'Daily Track'], "ar": ['سباق انزلاق', 'ضد الساعة', '60 مسارًا', 'لفة شبحية', 'مسار يومي'], "fr": ['Course Drift', 'Contre-la-montre', '60 Circuits', 'Tour Fantôme', 'Circuit du Jour']},
     {"en": 'Top-down drift time trials: 60 tracks, 6 worlds, ghost laps, medals and cups.', "ar": 'سباقات انزلاق ضد الساعة من الأعلى: 60 مسارًا و6 عوالم ولفات شبحية وميداليات وكؤوس.', "fr": 'Contre-la-montre de dérapage vu du dessus : 60 circuits, 6 mondes, fantômes, médailles et coupes.'}),
    ("salon-makeover-studio", "Salon Makeover Studio", ["girls"], 5, True,
     {"en": ['Makeup Salon', 'Hair Salon', '48 Clients', 'Daily Look'], "ar": ['مكياج', 'صالون شعر', '48 زبونة', 'إطلالة يومية'], "fr": ['Maquillage', 'Salon de coiffure', '48 clientes', 'Look du jour']},
     {"en": 'Style 48 clients across 6 salons: hairstyles, makeup, nails, outfits and a daily look.',
      "ar": 'صمّمي إطلالات 48 زبونة في 6 صالونات: تسريحات شعر ومكياج وأظافر وأزياء وإطلالة يومية.',
      "fr": 'Coiffez et maquillez 48 clientes dans 6 salons : coiffures, maquillage, ongles, tenues et look du jour.'}),
    ("word-search-voyage", "Word Search Voyage", ["word"], 5, True,
     {"en": ['Word Search', 'Daily Puzzle', '120 Levels', 'Brain Game'], "ar": ['البحث عن الكلمات', 'لغز يومي', '120 مستوى', 'لعبة ذكاء'], "fr": ['Mots mêlés', 'Puzzle du jour', '120 niveaux', 'Réflexion']},
     {"en": 'Find hidden words in letter grids across 120 levels, 6 worlds and a daily puzzle.', "ar": 'اعثر على الكلمات المخفية في شبكات الحروف عبر 120 مستوى وستة عوالم ولغز يومي.', "fr": 'Trouve les mots cachés dans des grilles de lettres : 120 niveaux, 6 mondes et un puzzle du jour.'}),
    ("pyramid-peaks", "Pyramid Peaks", ["cards"], 5, True,
     {"en": ['Pyramid Solitaire', 'Card Game', '120 Levels', 'Daily Deal'], "ar": ['سوليتير الهرم', 'لعبة بطاقات', '120 مستوى', 'توزيعة يومية'], "fr": ['Solitaire pyramide', 'Jeu de cartes', '120 niveaux', 'Donne du jour']},
     {"en": 'Pair cards that add up to 13 and clear the pyramid across 120 levels and 6 ancient worlds.', "ar": 'زاوج البطاقات التي مجموعها 13 وأخلِ الهرم عبر 120 مستوى وستة عوالم قديمة.', "fr": 'Associez les cartes qui font 13 et videz la pyramide sur 120 niveaux et 6 mondes anciens.'}),
    ("tile-trio-treasures", "Tile Trio Treasures", ["match-3"], 5, True,
     {"en": ['Match-3', 'Tile Puzzle', '120 Levels', 'Daily Trio'], "ar": ['مطابقة ثلاثية', 'ألغاز بلاطات', '120 مستوى', 'ثلاثي يومي'], "fr": ['Match-3', 'Puzzle tuiles', '120 niveaux', 'Trio du jour']},
     {"en": 'Match 3 identical tiles in your tray and clear treasure piles across 120 levels and 6 magical worlds.', "ar": 'طابِق ثلاث بلاطات متطابقة في صينيتك وأخلِ أكوام الكنوز عبر 120 مستوى وستة عوالم سحرية.', "fr": 'Associez 3 tuiles identiques dans votre plateau et videz les piles de trésors sur 120 niveaux et 6 mondes magiques.'}),
    ("chess-kingdom-masters", "Chess Kingdom Masters", ["strategy"], 5, True,
     {"en": ['Chess', 'Vs Computer', '120 Puzzles', 'Daily Puzzle'], "ar": ['شطرنج', 'ضد الحاسوب', '120 لغزًا', 'لغز يومي'], "fr": ['Échecs', "Contre l'ordinateur", '120 problèmes', 'Problème du jour']},
     {"en": 'Real chess vs 6 royal opponents plus 120 mate puzzles, a daily puzzle and 2-player mode.', "ar": 'شطرنج حقيقي ضد ستة خصوم ملكيين مع 120 لغز كش مات ولغز يومي ووضع لاعبين.', "fr": 'De vrais échecs contre 6 adversaires royaux, 120 problèmes de mat, un problème quotidien et un mode 2 joueurs.'}),
    ("hidden-cats-cozy-city", "Hidden Cats: Cozy City", ["hidden-object"], 5, True,
     {"en": ['Hidden Cats', '120 Levels', 'Daily Hunt', 'Zen Mode'], "ar": ['قطط مختبئة', '120 مستوى', 'بحث يومي', 'وضع هادئ'], "fr": ['Chats cachés', '120 niveaux', 'Chasse du jour', 'Mode zen']},
     {"en": 'Find every cat hiding in 8 cozy illustrated scenes across 120 levels, a daily hunt and zen mode.', "ar": 'اعثر على كل القطط المختبئة في 8 مشاهد دافئة مرسومة عبر 120 مستوى وبحث يومي ووضع هادئ.', "fr": 'Trouvez tous les chats cachés dans 8 scènes douillettes illustrées sur 120 niveaux, une chasse quotidienne et un mode zen.'}),
    ("mahjong-cube-crystal-dimensions", "Mahjong Cube: Crystal Dimensions", ["mahjong"], 5, True,
     {"en": ['Mahjong Cube', '3D Mahjong', '120 Levels', 'Daily Cube'], "ar": ['مكعب الماهجونغ', 'ماهجونغ ثلاثي الأبعاد', '120 مستوى', 'مكعب يومي'], "fr": ['Cube Mahjong', 'Mahjong 3D', '120 niveaux', 'Cube du jour']},
     {"en": 'Rotate the crystal cube and match mahjong tile pairs on all six faces across 120 levels and 6 magical worlds.', "ar": 'أدر المكعب البلوري وطابق أزواج بلاطات الماهجونغ على وجوهه الستة عبر 120 مستوى و6 عوالم سحرية.', "fr": 'Tournez le cube de cristal et associez les paires de tuiles de mahjong sur ses six faces sur 120 niveaux et 6 mondes magiques.'}),
    ("nova-pool-masters", "Nova Pool Masters", ["sports"], 5, True,
     {"en": ['8 Ball Pool', 'Billiards', '60 Racks', 'Vs AI'], "ar": ['بلياردو الكرة 8', 'بلياردو', '60 رفًا', 'ضد الذكاء الاصطناعي'], "fr": ['Billard 8-Ball', 'Billard', '60 Racks', 'Vs IA']},
     {"en": 'Pocket every ball across 60 racks and 6 clubs, then beat AI rivals at 8-ball pool.', "ar": 'أدخل كل الكرات عبر 60 رفًا و6 نوادٍ، ثم اهزم المنافسين في مباريات الكرة 8.', "fr": 'Empochez toutes les billes sur 60 racks et 6 clubs, puis battez les rivaux IA au 8-ball.'}),
    ("cake-atelier-studio", "Cake Atelier: Sweet Decor Studio", ["girls"], 5, True,
     {"en": ['Cake Decorating', '72 Orders', '6 Patisseries', 'Free Style'], "ar": ['تزيين الكعك', '72 طلبًا', '6 محلات', 'أسلوب حر'], "fr": ['Décoration de Gâteau', '72 Commandes', '6 Pâtisseries', 'Style Libre']},
     {"en": 'Decorate dream cakes for 72 orders in 6 patisseries, unlock frostings and toppings, and save free-style creations.', "ar": 'زيّن كعكات الأحلام في 72 طلبًا عبر 6 محلات حلويات، وافتح الكريمات والزينة واحفظ إبداعاتك الحرة.', "fr": 'Décorez des gâteaux de rêve pour 72 commandes dans 6 pâtisseries, débloquez glaçages et décorations, gardez vos créations libres.'}),
    ("tripeaks-treasure-solitaire", "TriPeaks Treasure Solitaire", ["cards"], 5, True,
     {"en": ['TriPeaks Solitaire', '120 Levels', '6 Worlds', 'Daily Peak'], "ar": ['سوليتير القمم', '120 مستوى', '6 عوالم', 'قمة يومية'], "fr": ['Solitaire TriPeaks', '120 Niveaux', '6 Mondes', 'Pic Quotidien']},
     {"en": 'Clear three card peaks in 120 levels across 6 mountain worlds, chain streaks and grab golden cards.', "ar": 'أزل ثلاث قمم من البطاقات في 120 مستوى عبر 6 عوالم جبلية، وابنِ السلاسل واجمع البطاقات الذهبية.', "fr": 'Effacez trois pics de cartes en 120 niveaux dans 6 mondes montagneux, enchaînez les séries et prenez les cartes dorées.'}),
    ("royal-checkers-masters", "Royal Checkers Masters", ["strategy"], 5, True,
     {"en": ['Checkers', '6 Rivals', '120 Puzzles', '2 Players'], "ar": ['ضامة', '6 منافسين', '120 لغزًا', 'لاعبان'], "fr": ['Dames', '6 Rivaux', '120 Puzzles', '2 Joueurs']},
     {"en": 'Classic checkers vs 6 royal AI rivals, 120 capture puzzles, daily challenge and 2-player mode.', "ar": 'ضامة كلاسيكية ضد 6 منافسين ملكيين، 120 لغز أسر، تحدٍّ يومي ووضع لاعبين.', "fr": 'Dames classiques contre 6 rivaux royaux, 120 puzzles de capture, défi quotidien et mode 2 joueurs.'}),
    ("word-balloon-rescue", "Word Balloon Rescue", ["word"], 5, True,
     {"en": ['Hangman', '120 Flights', 'Daily Word', '6 Balloons'], "ar": ['تخمين كلمات', '120 رحلة', 'كلمة اليوم', '6 مناطيد'], "fr": ['Pendu', '120 Vols', 'Mot du Jour', '6 Ballons']},
     {"en": 'Guess the hidden word letter by letter and keep the owl balloon flying through 120 word flights.', "ar": 'خمّن الكلمة المخفية حرفًا بحرف وحافظ على طيران منطاد البومة عبر 120 رحلة كلمات.', "fr": 'Devinez le mot caché lettre par lettre et gardez le ballon du hibou en l\'air sur 120 vols de mots.'}),
    ("crystal-columns-gem-drop", "Crystal Columns: Gem Drop", ["match-3"], 5, True,
     {"en": ['Match 3', '120 Caverns', 'Daily Drop', 'Chain Combos'], "ar": ['مطابقة 3', '120 كهفًا', 'إسقاط اليوم', 'سلاسل'], "fr": ['Match 3', '120 Cavernes', 'Chute du Jour', 'Chaînes']},
     {"en": 'Guide falling columns of three gems, match 3 in any direction and chain combos across 120 crystal caverns.', "ar": 'وجّه أعمدة ساقطة من ثلاث جواهر، وطابِق 3 في أي اتجاه، وسلسِل المجموعات عبر 120 كهفًا بلوريًا.', "fr": "Guidez des colonnes de trois gemmes, alignez-en 3 dans toutes les directions et enchaînez les combos dans 120 cavernes de cristal."}),
    ("mahjong-memory-lantern-pairs", "Mahjong Memory: Lantern Pairs", ["mahjong"], 5, True,
     {"en": ['Memory Pairs', '120 Levels', 'Daily Board', 'Golden Pair'], "ar": ['أزواج الذاكرة', '120 مستوى', 'لوحة اليوم', 'الزوج الذهبي'], "fr": ['Paires Mémoire', '120 Niveaux', 'Plateau du Jour', 'Paire Dorée']},
     {"en": 'Flip mahjong tiles, memorize the board and match every pair across 120 lantern-lit levels.', "ar": 'اقلب بلاطات الماهجونغ، احفظ اللوحة وطابِق كل الأزواج عبر 120 مستوى مضاء بالفوانيس.', "fr": "Retournez les tuiles de mahjong, mémorisez le plateau et associez toutes les paires sur 120 niveaux aux lanternes."}),
    ("difference-detective-world-wonders", "Difference Detective: World Wonders", ["hidden-object"], 5, True,
     {"en": ['Spot the Difference', '120 Cases', 'Daily Case', 'Zen Mode'], "ar": ['اكتشاف الفروقات', '120 قضية', 'قضية اليوم', 'الوضع الهادئ'], "fr": ['Trouve les Différences', '120 Enquêtes', 'Enquête du Jour', 'Mode Zen']},
     {"en": 'Spot sneaky differences between two pictures across 120 cases in six world cities.', "ar": 'اكتشف الفروقات الماكرة بين صورتين في 120 قضية بست مدن عالمية.', "fr": "Repère les différences sournoises entre deux images dans 120 enquêtes à travers six villes du monde."}),
    ("moto-trials-nova", "Moto Trials Nova", ["racing"], 5, True,
     {"en": ['Motocross', '60 Tracks', 'Daily Track', 'Zen Ride'], "ar": ['موتوكروس', '60 مسارًا', 'مسار اليوم', 'قيادة هادئة'], "fr": ['Motocross', '60 Pistes', 'Piste du Jour', 'Balade Zen']},
     {"en": 'Ride 60 wild motocross trials tracks, flip for coins and unlock 6 dirt bikes.', "ar": 'قد في 60 مسار تحديات بريًا، نفّذ الشقلبات وافتح 6 دراجات ترابية.', "fr": "60 pistes de trial sauvages, des saltos et 6 motos à débloquer."}),
    ("nova-archery-masters", "Nova Archery Masters", ["sports"], 5, True,
     {"en": ['Archery', '60 Levels', 'Daily Target', 'Tournament'], "ar": ['رماية', '60 مستوى', 'هدف اليوم', 'بطولة'], "fr": ["Tir à l'Arc", '60 Niveaux', 'Cible du Jour', 'Tournoi']},
     {"en": 'Drag, aim and hit bullseyes across 60 levels, 6 ranges and 6 tournament rivals.', "ar": 'اسحب وصوّب وأصِب المركز في 60 مستوى و6 ميادين وبطولة ضد 6 منافسين.', "fr": "Vise le plein centre sur 60 niveaux, 6 terrains et un tournoi contre 6 rivaux."}),
    ("dream-room-designer", "Dream Room Designer", ["girls"], 5, True,
     {"en": ['Room Decor', '72 Orders', 'Daily Room', 'Free Studio'], "ar": ['تزيين الغرف', '72 طلبًا', 'غرفة اليوم', 'استوديو حر'], "fr": ['Décoration', '72 Commandes', 'Chambre du Jour', 'Studio Libre']},
     {"en": 'Decorate dream rooms for 72 clients: match styles, accents and budgets in 6 neighborhoods.', "ar": 'زيّن غرف الأحلام لـ72 عميلًا: طابق الأساليب واللمسات والميزانيات في 6 أحياء.', "fr": "Décore des chambres de rêve pour 72 clients : styles, accents et budgets dans 6 quartiers."}),
    ("freecell-royal-oasis", "FreeCell Royal Oasis", ["cards"], 5, True,
     {"en": ['FreeCell Solitaire', '120 Levels', '6 Worlds', 'Daily Deal'], "ar": ['سوليتير فري سيل', '120 مستوى', '6 عوالم', 'توزيعة يومية'], "fr": ['Solitaire FreeCell', '120 Niveaux', '6 Mondes', 'Donne Quotidienne']},
     {"en": 'Classic FreeCell solitaire: 120 solver-verified deals in 6 oasis worlds, daily deal and zen mode.', "ar": 'سوليتير فري سيل كلاسيكي: 120 توزيعة مضمونة الحل في 6 عوالم واحات، وتوزيعة يومية ووضع هادئ.', "fr": 'Solitaire FreeCell classique : 120 donnes vérifiées solubles dans 6 mondes oasis, donne quotidienne et mode zen.'}),
    ("nova-fleet-command", "Nova Fleet Command", ["strategy"], 5, True,
     {"en": ['Battleship Strategy', '60 Missions', 'AI Admirals', 'Daily Battle'], "ar": ['استراتيجية بحرية', '60 مهمة', 'أميرالات ذكاء اصطناعي', 'معركة يومية'], "fr": ['Bataille Navale', '60 Missions', 'Amiraux IA', 'Bataille Quotidienne']},
     {"en": 'Battleship strategy: 60 missions in 6 seas, AI admiral duels, sonar, torpedoes and daily battles.', "ar": 'استراتيجية معركة بحرية: 60 مهمة في 6 بحار ومبارزات أميرالات وسونار وطوربيدات ومعارك يومية.', "fr": 'Bataille navale : 60 missions dans 6 mers, duels d\'amiraux IA, sonar, torpilles et batailles quotidiennes.'}),
    ("crossword-kingdoms", "Crossword Kingdoms", ["word"], 5, True,
     {"en": ['Crossword Puzzle', '120 Levels', 'Daily Crossword', 'Word Game'], "ar": ['كلمات متقاطعة', '120 مستوى', 'لغز يومي', 'لعبة كلمات'], "fr": ['Mots Croisés', '120 Niveaux', 'Grille Quotidienne', 'Jeu de Mots']},
     {"en": 'Criss-cross crosswords: 120 levels in 6 kingdoms, golden clues, daily puzzle and zen mode.', "ar": 'كلمات متقاطعة: 120 مستوى في 6 ممالك وحروف ذهبية ولغز يومي ووضع هادئ.', "fr": 'Mots croisés entrelacés : 120 niveaux, 6 royaumes, lettres dorées et grille quotidienne.'}),
    ("potion-cascade-lab", "Potion Cascade Lab", ["match-3"], 5, True,
     {"en": ['Match 3', '120 Levels', 'Daily Puzzle', 'Potion Game'], "ar": ['مطابقة 3', '120 مستوى', 'لغز يومي', 'لعبة جرعات'], "fr": ['Match 3', '120 Niveaux', 'Puzzle Quotidien', 'Jeu de Potions']},
     {"en": 'Magical match-3 potions: 120 levels, 6 labs, rainbow orbs, daily puzzle and zen mode.', "ar": 'مطابقة جرعات سحرية: 120 مستوى و6 مختبرات وكرات قوس قزح ولغز يومي ووضع هادئ.', "fr": 'Match-3 de potions magiques : 120 niveaux, 6 labos, orbes arc-en-ciel, quotidien et zen.'}),
    ("shadow-seekers-silhouette-hunt", "Shadow Seekers: Silhouette Hunt", ["hidden-object"], 5, True,
     {"en": ['Hidden Object', '120 Levels', 'Daily Hunt', 'Silhouette Game'], "ar": ['أشياء مخفية', '120 مستوى', 'بحث يومي', 'لعبة ظلال'], "fr": ['Objets Cachés', '120 Niveaux', 'Chasse Quotidienne', 'Silhouettes']},
     {"en": 'Find hidden objects from their shadows only: 120 levels, 6 scenes, golden bonus, daily hunt and zen mode.', "ar": 'اعثر على الأشياء المخفية من ظلالها فقط: 120 مستوى و6 مشاهد ومكافأة ذهبية وبحث يومي ووضع هادئ.', "fr": "Retrouvez les objets cachés grâce à leurs ombres : 120 niveaux, 6 scènes, bonus doré, quotidien et zen."}),
    ("mahjong-cascade-dragon-falls", "Mahjong Cascade: Dragon Falls", ["mahjong"], 5, True,
     {"en": ['Mahjong', '120 Levels', 'Daily Cascade', 'Dragon Pearls'], "ar": ['ماهجونغ', '120 مستوى', 'شلال يومي', 'لآلئ التنين'], "fr": ['Mahjong', '120 Niveaux', 'Cascade Quotidienne', 'Perles du Dragon']},
     {"en": 'Tap matching mahjong tile groups and ride the waterfall: 120 levels, dragon pearls, stones, daily cascade and zen mode.', "ar": 'اضغط مجموعات بلاطات الماهجونغ المتطابقة واركب الشلال: 120 مستوى ولآلئ تنين وأحجار وشلال يومي ووضع هدوء.', "fr": "Touchez les groupes de tuiles de mahjong identiques et descendez la cascade : 120 niveaux, perles du dragon, pierres, quotidien et zen."}),
    ("nova-bowling-masters", "Nova Bowling Masters", ["sports"], 5, True,
     {"en": ['Bowling', '60 Matches', 'Daily Strike', 'Spin Hook'], "ar": ['بولينغ', '60 مباراة', 'ضربة يومية', 'انحراف دوران'], "fr": ['Bowling', '60 Matchs', 'Strike Quotidien', 'Effet Crochet']},
     {"en": 'Real bowling with strikes, spares and spin hook: 60 matches in 6 neon alleys, daily strike and zen lanes.', "ar": 'بولينغ حقيقي بضربات كاملة وإكمال وانحراف دوران: 60 مباراة في 6 صالات نيون وضربة يومية وممرات هدوء.', "fr": "Vrai bowling avec strikes, spares et effet crochet : 60 matchs dans 6 salles néon, quotidien et zen."}),
    ("nova-rummy-masters", "Nova Rummy Masters", ["cards"], 5, True,
     {"en": ['Rummy', '60 Tables', 'Daily Hand', 'Gin Bonus'], "ar": ['رامي', '60 طاولة', 'يد يومية', 'مكافأة جين'], "fr": ['Rami', '60 Tables', 'Main Quotidienne', 'Bonus Gin']},
     {"en": 'Gin rummy vs AI: build melds, knock and go gin across 60 tables in 6 royal lounges.', "ar": 'رامي ضد الذكاء الاصطناعي: كوّن المجموعات واطرُق وحقق الجين عبر 60 طاولة في 6 صالات ملكية.', "fr": "Gin rummy contre l'IA : combinaisons, frappe et gin sur 60 tables dans 6 salons royaux."}),
    ("reversi-royal-masters", "Reversi Royal Masters", ["strategy"], 5, True,
     {"en": ['Reversi', '60 Matches', '120 Puzzles', 'Daily Puzzle'], "ar": ['ريفيرسي', '60 مباراة', '120 لغزا', 'لغز يومي'], "fr": ['Reversi', '60 Matchs', '120 Puzzles', 'Puzzle Quotidien']},
     {"en": 'Flip discs and capture corners vs AI: 60 matches, 120 endgame puzzles, 6 royal salons.', "ar": 'اقلب الأقراص واستولِ على الأركان ضد الذكاء الاصطناعي: 60 مباراة و120 لغز نهاية لعب و6 صالات ملكية.', "fr": "Retournez les pions et capturez les coins contre l'IA : 60 matchs, 120 puzzles, 6 salons royaux."}),
    ("hangman-legends", "Hangman Legends: Word Adventure", ["word"], 5, True,
     {"en": ['Hangman', '96 Levels', 'Daily Word', 'Word Blitz'], "ar": ['تخمين الكلمات', '96 مرحلة', 'كلمة اليوم', 'سباق الكلمات'], "fr": ['Pendu', '96 Niveaux', 'Mot du Jour', 'Blitz de Mots']},
     {"en": 'Guess letters, protect 7 lanterns: 96 levels, 8 worlds, daily word and word blitz.', "ar": 'خمّن الحروف واحمِ 7 فوانيس: 96 مرحلة و8 عوالم وكلمة يومية وسباق كلمات.', "fr": "Devinez les lettres, protégez 7 lanternes : 96 niveaux, 8 mondes, mot du jour et blitz."}),
    ("gem-chain-prism-voyage", "Gem Chain: Prism Voyage", ["match-3"], 5, True,
     {"en": ['Match 3', '120 Levels', 'Prism Loops', 'Daily Prism'], "ar": ['مطابقة 3', '120 مرحلة', 'حلقات المنشور', 'منشور اليوم'], "fr": ['Match 3', '120 Niveaux', 'Boucles Prisme', 'Prisme du Jour']},
     {"en": 'Drag glowing chains through matching gems: 120 levels, 6 crystal worlds, prism loops and a daily board.', "ar": 'اسحب سلاسل متوهجة عبر الجواهر المتشابهة: 120 مرحلة و6 عوالم بلورية وحلقات منشور ولوحة يومية.', "fr": "Glissez des chaînes lumineuses sur des gemmes identiques : 120 niveaux, 6 mondes de cristal, boucles prisme et plateau quotidien."}),
    ("turbo-wave-riders", "Turbo Wave Riders: Jet Ski Grand Prix", ["racing"], 5, True,
     {"en": ['Jet Ski Racing', '60 Tracks', 'Buoy Slalom', 'Daily Race'], "ar": ['سباق دراجات مائية', '60 مسارًا', 'تعرج العوامات', 'سباق يومي'], "fr": ['Course Jet-Ski', '60 Circuits', 'Slalom Bouées', 'Course du Jour']},
     {"en": 'Slalom your jet ski through buoy gates across 60 tracks and 6 water worlds: boost pads, ramps, whirlpools and a daily race.', "ar": 'عرّج بدراجتك المائية عبر بوابات العوامات في 60 مسارًا و6 عوالم مائية: منصات تسارع ومنحدرات ودوامات وسباق يومي.', "fr": "Slalomez en jet-ski entre les bouées sur 60 circuits et 6 mondes aquatiques : pads turbo, rampes, tourbillons et course quotidienne."}),
    ("royal-jewel-atelier", "Royal Jewel Atelier", ["girls"], 5, True,
     {"en": ['Jewelry Design', '72 Orders', 'Gem Patterns', 'Daily Order'], "ar": ['تصميم مجوهرات', '72 طلبًا', 'أنماط أحجار', 'طلب يومي'], "fr": ['Création de Bijoux', '72 Commandes', 'Motifs de Gemmes', 'Commande du Jour']},
     {"en": 'Craft necklaces, tiaras and rings to match royal orders: copy gem patterns, pick metals and charms across 72 orders in 6 ateliers.', "ar": 'اصنع القلادات والتيجان والخواتم وفق طلبات ملكية: انسخ أنماط الأحجار واختر المعادن والتعليقات في 72 طلبًا داخل 6 مشاغل.', "fr": "Fabriquez colliers, diadèmes et bagues selon des commandes royales : copiez les motifs de gemmes, choisissez métaux et breloques dans 72 commandes et 6 ateliers."}),
    ("mahjong-honeycomb", "Mahjong Honeycomb: Hexa Pairs", ["mahjong"], 5, True,
     {"en": ['Mahjong', '120 Levels', 'Hexa Tiles', 'Daily Hive'], "ar": ['ماهجونغ', '120 مستوى', 'بلاطات سداسية', 'خلية يومية'], "fr": ['Mahjong', '120 niveaux', 'Tuiles hexa', 'Ruche du jour']},
     {"en": 'Clear hexagonal mahjong tiles stacked in a golden honeycomb across 120 levels and 6 gardens, with golden pairs, combos and a daily hive.', "ar": 'أزل بلاطات الماهجونغ السداسية المكدّسة في قرص عسل ذهبي عبر 120 مستوى و6 حدائق، مع أزواج ذهبية وسلاسل وخلية يومية.', "fr": "Éliminez les tuiles hexagonales empilées dans un nid d'abeilles doré sur 120 niveaux et 6 jardins, paires dorées, combos et ruche du jour."}),
    ("hidden-count-seek-tally", "Hidden Count: Seek & Tally", ["hidden-object"], 5, True,
     {"en": ['Hidden Object', '120 Levels', 'Counting', 'Daily Hunt'], "ar": ['أشياء مخفية', '120 مستوى', 'عدّ', 'بحث يومي'], "fr": ['Objets cachés', '120 niveaux', 'Comptage', 'Chasse du jour']},
     {"en": 'Seek, count and tally hidden items across 120 levels and 6 worlds — dodge the decoys and grab the golden bonus.', "ar": 'ابحث وعُدّ العناصر المخفية عبر 120 مستوى و6 عوالم — وتجنّب العناصر الخادعة والتقط المكافأة الذهبية.', "fr": "Cherchez, comptez et additionnez les objets cachés sur 120 niveaux et 6 mondes — attention aux leurres !"}),
    ("nova-darts-masters", "Nova Darts Masters", ["sports"], 5, True,
     {"en": ['Darts', '501', '90 Legs', 'Vs Rival'], "ar": ['سهام', '501', '90 جولة', 'ضد منافس'], "fr": ['Fléchettes', '501', '90 manches', 'Vs Rival']},
     {"en": 'Aim, time the sway and hit treble 20 — 90 legs, 501 duels vs rivals and a daily leg.', "ar": 'صوّب ووقّت الاهتزاز وأصب الثلاثي 20 — 90 جولة ومبارزات 501 وجولة يومية.', "fr": "Visez, maîtrisez le balancement et touchez le triple 20 — 90 manches et duels 501."}),
    ("hearts-royal-masters", "Hearts Royal Masters", ["cards"], 5, True,
     {"en": ['Hearts', 'Queen of Spades', '60 Tables', 'Vs AI'], "ar": ['القلوب', 'ملكة البستوني', '60 طاولة', 'ضد الذكاء'], "fr": ['Hearts', 'Dame de Pique', '60 tables', 'Vs IA']},
     {"en": 'Dodge hearts and the Queen of Spades across 60 royal tables vs 3 AI rivals.', "ar": 'تفادَ القلوب وملكة البستوني عبر 60 طاولة ملكية ضد 3 منافسين.', "fr": "Évitez les cœurs et la Dame de Pique sur 60 tables royales contre 3 rivaux IA."}),
    ("backgammon-royal-masters", "Backgammon Royal Masters", ["strategy"], 5, True,
     {"en": ['Backgammon', 'Doubling Cube', '60 Tables', 'Vs AI'], "ar": ['طاولة', 'مكعب المضاعفة', '60 طاولة', 'ضد الذكاء'], "fr": ['Backgammon', 'Cube doubleur', '60 tables', 'Vs IA']},
     {"en": 'Race checkers home vs 6 AI rivals across 60 royal backgammon tables with the doubling cube.', "ar": 'سابق بقطعك إلى البيت ضد 6 منافسين عبر 60 طاولة ملكية مع مكعب المضاعفة.', "fr": "Ramenez vos pions à la maison contre 6 rivaux IA sur 60 tables royales avec le cube doubleur."}),
    ("marble-serpent-temple", "Marble Serpent Temple", ["match-3"], 5, True,
     {"en": ['Marble Shooter', 'Match 3', '120 Levels', 'Daily Chain'], "ar": ['إطلاق الكرات', 'مطابقة 3', '120 مستوى', 'سلسلة يومية'], "fr": ['Tir de Billes', 'Match 3', '120 niveaux', 'Chaîne quotidienne']},
     {"en": 'Shoot marbles from the stone idol, match 3 to pop the serpent chain across 120 temple levels.', "ar": 'أطلق الكرات من التمثال الحجري وطابق 3 لتفجير سلسلة الثعبان عبر 120 مستوى في المعابد.', "fr": "Tirez des billes depuis l'idole de pierre, alignez-en 3 et éclatez le serpent sur 120 niveaux."}),
    ("anagram-atlas", "Anagram Atlas: Letter Voyage", ["word"], 5, True,
     {"en": ['Anagram', 'Word Game', '120 Levels', 'Daily Atlas'], "ar": ['ترتيب حروف', 'لعبة كلمات', '120 مستوى', 'أطلس يومي'], "fr": ['Anagramme', 'Jeu de Mots', '120 niveaux', 'Atlas quotidien']},
     {"en": 'Unscramble glowing letter tiles across 120 levels and 6 worlds, hunt bonus words and beat the daily atlas.', "ar": 'رتّب بلاطات الحروف المتوهجة عبر 120 مستوى و6 عوالم، واصطد الكلمات الإضافية وتغلّب على أطلس اليوم.', "fr": "Démêlez les tuiles de lettres sur 120 niveaux et 6 mondes, chassez les mots bonus et battez l'atlas du jour."}),
    ("drag-strip-legends", "Drag Strip Legends", ["racing"], 5, True,
     {"en": ['Drag Racing', 'Car Game', '60 Races', 'Daily Drag'], "ar": ['سباق دراغ', 'لعبة سيارات', '60 سباقاً', 'تحدي يومي'], "fr": ['Drag Racing', 'Jeu de Voitures', '60 courses', 'Drag quotidien']},
     {"en": 'Launch on green, shift perfectly and nitro past 60 rivals on 6 drag strips.', "ar": 'انطلق عند الأخضر وبدّل بإتقان وفعّل النيترو لتجاوز 60 منافساً على 6 حلبات.', "fr": "Pars au vert, passe les vitesses parfaitement et dépasse 60 rivaux sur 6 pistes."}),
    ("perfume-atelier", "Perfume Atelier", ["girls"], 5, True,
     {"en": ['Perfume Game', 'Girls Game', '90 Orders', 'Daily Perfume'], "ar": ['لعبة عطور', 'لعبة بنات', '90 طلبًا', 'عطر يومي'], "fr": ['Jeu de Parfum', 'Jeu de Filles', '90 commandes', 'Parfum du Jour']},
     {"en": 'Blend 16 essences to match dream scents in 90 orders across 6 perfume boutiques.', "ar": 'امزج 16 خلاصة لتطابق روائح الأحلام في 90 طلبًا عبر 6 بوتيكات عطور.', "fr": "Mélange 16 essences pour créer des parfums de rêve en 90 commandes dans 6 boutiques."}),
    ("mahjong-rivers", "Mahjong Rivers", ["mahjong"], 5, True,
     {"en": ['Mahjong Game', 'Tile Matching', '120 Levels', 'Daily Board'], "ar": ['لعبة ماهجونغ', 'مطابقة بلاطات', '120 مستوى', 'لوحة يومية'], "fr": ['Jeu de Mahjong', 'Association de Tuiles', '120 niveaux', 'Plateau du Jour']},
     {"en": 'Match mahjong tile pairs in river columns across 120 levels and 6 illustrated rivers.', "ar": 'طابِق أزواج بلاطات الماهجونغ في أعمدة نهرية عبر 120 مستوى و6 أنهار مرسومة.', "fr": "Associez les paires de tuiles de mahjong en colonnes de rivière dans 120 niveaux et 6 rivières illustrées."}),
    ("twin-hunt-hidden-pairs", "Twin Hunt: Hidden Pairs", ["hidden-object"], 5, True,
     {"en": ['Hidden Object', '120 Levels', 'Twin Pairs', 'Daily Hunt'], "ar": ['أشياء مخفية', '120 مستوى', 'أزواج توأم', 'بحث يومي'], "fr": ['Objets cachés', '120 niveaux', 'Paires jumelles', 'Chasse du jour']},
     {"en": 'Every object hides its identical twin: find all hidden pairs across 120 levels and 6 illustrated worlds, dodge decoys and chase the golden pair.', "ar": 'كل عنصر يخفي توأمه المطابق: اعثر على جميع الأزواج المخفية عبر 120 مستوى و6 عوالم مرسومة، وتجنّب الخادعة وطارد الزوج الذهبي.', "fr": "Chaque objet cache son jumeau identique : trouvez toutes les paires cachées sur 120 niveaux et 6 mondes illustrés, évitez les leurres et traquez la paire dorée."}),
    ("nova-tennis-masters", "Nova Tennis Masters", ["sports"], 5, True,
     {"en": ['Tennis', 'Sports', '60 Matches', 'Daily Match'], "ar": ['تنس', 'رياضة', '60 مباراة', 'مباراة يومية'], "fr": ['Tennis', 'Sport', '60 matchs', 'Match quotidien']},
     {"en": 'Drag your racket, hit perfect shots and win 60 tennis matches on 6 courts.', "ar": 'حرّك مضربك وحقّق ضربات مثالية وافز بـ60 مباراة تنس على 6 ملاعب.', "fr": "Glissez votre raquette, frappez des coups parfaits et gagnez 60 matchs sur 6 courts."}),
    ("durak-duel-royal", "Durak Duel Royal", ["cards"], 5, True,
     {"en": ['Durak', 'Trump Suit', '60 Duels', 'Vs AI'], "ar": ['دوراك', 'ورقة رابحة', '60 مبارزة', 'ضد الذكاء'], "fr": ['Durak', 'Atout', '60 duels', 'Vs IA']},
     {"en": 'Attack, defend and empty your hand across 60 royal Durak duels vs AI.', "ar": 'هاجم ودافع وأفرغ يدك عبر 60 مبارزة دوراك ملكية ضد الذكاء الاصطناعي.', "fr": "Attaquez, défendez et videz votre main sur 60 duels Durak royaux vs IA."}),
    ("gomoku-royal-masters", "Gomoku Royal Masters", ["strategy"], 5, True,
     {"en": ['Gomoku', 'Five in a Row', '60 Matches', 'Strategy', 'Vs AI'], "ar": ['غوموكو', 'خمسة في صف', '60 مباراة', 'استراتيجية', 'ضد الذكاء'], "fr": ['Gomoku', 'Cinq en Ligne', '60 matchs', 'Stratégie', 'Vs IA']},
     {"en": 'Line up five stones before the AI in 60 royal Gomoku matches and 60 puzzles.', "ar": 'صُفّ خمسة أحجار قبل الذكاء الاصطناعي في 60 مباراة غوموكو ملكية و60 لغزًا.', "fr": "Alignez cinq pierres avant l'IA dans 60 matchs royaux de Gomoku et 60 puzzles."}),
    ("lantern-blast-festival", "Lantern Blast: Festival of Lights", ["match-3"], 5, True,
     {"en": ['Match 3', 'Blast', '120 Levels', 'Daily Challenge'], "ar": ['مطابقة 3', 'تفجير', '120 مستوى', 'تحدي يومي'], "fr": ['Match 3', 'Éclatement', '120 niveaux', 'Défi quotidien']},
     {"en": 'Tap-to-blast lantern match-3: rockets, bombs, orbs, 120 levels, 6 worlds.', "ar": 'لعبة مطابقة بالتفجير باللمس: صواريخ وقنابل وكرات، 120 مستوى و6 عوالم.', "fr": "Match-3 à éclatement tactile : fusées, bombes, orbes, 120 niveaux, 6 mondes."}),
    ("letter-lagoon-word-trails", "Letter Lagoon: Word Trails", ["word"], 5, True,
     {"en": ['Word Game', 'Letter Trails', '120 Levels', 'Daily Puzzle'], "ar": ['لعبة كلمات', 'مسارات حروف', '120 مستوى', 'لغز يومي'], "fr": ['Jeu de Mots', 'Chemins de Lettres', '120 niveaux', 'Défi quotidien']},
     {"en": 'Swipe letter trails to find hidden words: 120 levels, 6 lagoon worlds, daily puzzle.', "ar": 'مرّر عبر مسارات الحروف لاكتشاف الكلمات المخفية: 120 مستوى و6 عوالم ولغز يومي.', "fr": "Trace des chemins de lettres pour trouver les mots cachés : 120 niveaux, 6 mondes, défi quotidien."}),
    ("blossom-bouquet-atelier", "Blossom Bouquet Atelier", ["girls"], 5, True,
     {"en": ['Flower Game', 'Girls Game', '90 Orders', 'Daily Bouquet'], "ar": ['لعبة زهور', 'لعبة بنات', '90 طلبًا', 'باقة يومية'], "fr": ['Jeu de Fleurs', 'Jeu de Filles', '90 commandes', 'Bouquet du Jour']},
     {"en": 'Arrange 16 flowers into dream bouquets across 90 orders in 6 flower shops.', "ar": 'نسّق 16 زهرة في باقات أحلام عبر 90 طلبًا في 6 متاجر زهور.', "fr": "Compose 16 fleurs en bouquets de rêve sur 90 commandes dans 6 boutiques."}),
    ("nova-kart-grand-prix", "Nova Kart Grand Prix", ["racing"], 5, True,
     {"en": ['Kart Racing', 'Grand Prix', '60 Races', 'Daily Race'], "ar": ['سباق كارت', 'غراند بري', '60 سباقاً', 'سباق يومي'], "fr": ['Karting', 'Grand Prix', '60 Courses', 'Course du Jour']},
     {"en": 'Race 5 rivals on 60 kart circuits: item boxes, boosts, bananas and 8 unlockable karts.', "ar": 'سابق 5 منافسين على 60 حلبة كارت: صناديق أدوات وتسريع وموز و8 كارتات قابلة للفتح.', "fr": "Affronte 5 rivaux sur 60 circuits de kart : boîtes d'objets, boosts, bananes et 8 karts déblocables."}),
    ("mahjong-constellations", "Mahjong Constellations: Star Atlas", ["mahjong"], 5, True,
     {"en": ['Mahjong', 'Constellations', '120 Levels', 'Daily Puzzle'], "ar": ['ماهجونغ', 'كوكبات', '120 مستوى', 'لغز يومي'], "fr": ['Mahjong', 'Constellations', '120 niveaux', 'Défi quotidien']},
     {"en": 'Branch-tip mahjong on star maps: 120 constellations, 6 nebula skies, daily puzzle.', "ar": 'ماهجونغ أطراف الفروع على خرائط النجوم: 120 كوكبة و6 سماوات سديمية ولغز يومي.', "fr": "Mahjong en pointes de branches sur cartes du ciel : 120 constellations, 6 ciels, défi quotidien."}),
    ("impostor-hunt-odd-one-out", 'Impostor Hunt: Odd One Out', ["hidden-object"], 5, True,
     {"en": ['Hidden Object', 'Odd One Out', '120 Levels', 'Daily Hunt'], "ar": ['أشياء مخفية', 'المختلف بينهم', '120 مستوى', 'صيد يومي'], "fr": ['Objets Cachés', "L'Intrus", '120 niveaux', 'Chasse Quotidienne']},
     {"en": 'Spot the disguised impostors hiding in crowds: 120 levels, 6 worlds, daily hunt.', "ar": 'اكتشف الدخلاء المتنكرين وسط الحشود: 120 مستوى و6 عوالم وصيد يومي.', "fr": 'Repère les imposteurs déguisés dans les foules : 120 niveaux, 6 mondes, chasse quotidienne.'}),
    ("aqua-flow-pipe-puzzles", "Aqua Flow: Pipe Puzzles", ["puzzle"], 5, True,
     {"en": ['Puzzle', 'Pipe Puzzle', '120 Levels', 'Daily Puzzle'], "ar": ['ألغاز', 'أنابيب', '120 مستوى', 'لغز يومي'], "fr": ['Puzzle', 'Tuyaux', '120 niveaux', 'Défi quotidien']},
     {"en": 'Rotate pipes and guide the water to every drain: 120 levels, 6 water worlds, daily puzzle.', "ar": 'أدر الأنابيب ووجّه الماء إلى كل مصرف: 120 مستوى و6 عوالم مائية ولغز يومي.', "fr": "Tournez les tuyaux et guidez l'eau vers chaque drain : 120 niveaux, 6 mondes, défi quotidien."}),
    ("nova-home-run-derby", "Nova Home Run Derby", ["sports"], 5, True,
     {"en": ['Sports', 'Baseball', 'Home Run', '60 Rounds'], "ar": ['رياضة', 'بيسبول', 'ضربة منزلية', '60 جولة'], "fr": ['Sport', 'Baseball', 'Circuit', '60 manches']},
     {"en": 'Time your swing and smash home runs: 60 rounds, 6 stadiums, derby rivals and daily challenges.', "ar": 'اضبط توقيت ضربتك وحقق ضربات منزلية: 60 جولة و6 ملاعب ومنافسون وتحديات يومية.', "fr": "Frappe au bon moment et envoie des circuits : 60 manches, 6 stades, rivaux et défis quotidiens."}),
    ("connect-royal-masters", "Connect Royal Masters", ["strategy"], 5, True,
     {"en": ['Strategy', 'Four in a Row', '60 Matches', '60 Puzzles', 'Daily Puzzle'], "ar": ['استراتيجية', 'أربعة في صف', '60 مباراة', '60 لغزًا', 'لغز يومي'], "fr": ['Stratégie', 'Quatre à la Suite', '60 Matchs', '60 Puzzles', 'Puzzle du Jour']},
     {"en": 'Drop discs and connect four in a row: 60 royal matches, 60 win puzzles and a daily challenge.', "ar": 'أسقط الأقراص وصِل أربعة في صف: 60 مباراة ملكية و60 لغز فوز وتحدٍّ يومي.', "fr": "Lâchez vos jetons et alignez-en quatre : 60 matchs royaux, 60 puzzles et un défi quotidien."}),
    ("spider-solitaire-royal", "Spider Solitaire Royal", ["cards"], 5, True,
     {"en": ['Cards', 'Spider Solitaire', '120 Deals', 'Daily Deal'], "ar": ['بطاقات', 'سبايدر سوليتير', '120 توزيعة', 'توزيعة يومية'], "fr": ['Cartes', 'Spider Solitaire', '120 donnes', 'Donne quotidienne']},
     {"en": 'Build King-to-Ace spider sequences: 120 royal deals, 6 tables, daily deal and zen mode.', "ar": 'ابنِ سلاسل العنكبوت من الملك إلى الآس: 120 توزيعة ملكية و6 طاولات وتوزيعة يومية ووضع هادئ.', "fr": 'Construisez des suites du Roi à l\'As : 120 donnes royales, 6 tables, donne quotidienne et mode zen.'}),
    ("orchard-hexa-match", "Orchard Hexa Match", ["match-3"], 5, True,
     {"en": ['Match 3', 'Hexagonal', '120 Levels', 'Daily Challenge'], "ar": ['مطابقة 3', 'سداسية', '120 مستوى', 'تحدي يومي'], "fr": ['Match 3', 'Hexagonal', '120 niveaux', 'Défi quotidien']},
     {"en": 'Hexagonal fruit match-3: swap on a honeycomb, 120 levels, 6 orchards.', "ar": 'مطابقة فواكه سداسية: بدّل على قرص العسل، 120 مستوى و6 بساتين.', "fr": "Match-3 de fruits hexagonal : échangez sur un rayon, 120 niveaux, 6 vergers."}),
    ("word-ladder-voyage", "Word Ladder Voyage", ["word"], 5, True,
     {"en": ['Word Game', 'Word Ladder', '120 Levels', 'Daily Puzzle'], "ar": ['لعبة كلمات', 'سلّم كلمات', '120 مستوى', 'لغز يومي'], "fr": ['Jeu de Mots', 'Échelle de Mots', '120 niveaux', 'Défi quotidien']},
     {"en": 'Change one letter at a time: 120 word ladders, 6 worlds, daily puzzle.', "ar": 'غيّر حرفًا واحدًا في كل خطوة: 120 سلّم كلمات و6 عوالم ولغز يومي.', "fr": "Change une lettre à la fois : 120 échelles de mots, 6 mondes, défi quotidien."}),
    ("balloon-grand-prix", "Balloon Grand Prix: Sky Racers", ["racing"], 5, True,
     {"en": ['Racing Game', 'Balloon Racing', '60 Races', 'Daily Race'], "ar": ['لعبة سباق', 'سباق مناطيد', '60 سباقًا', 'سباق يومي'], "fr": ['Jeu de course', 'Course de ballons', '60 courses', 'Course du jour']},
     {"en": 'Race 5 rival balloons through golden rings: 60 sky races, 6 worlds, daily race.', "ar": 'سابِق 5 مناطيد منافسة عبر الحلقات الذهبية: 60 سباقًا سماويًا و6 عوالم وسباق يومي.', "fr": 'Affronte 5 ballons rivaux à travers les anneaux dorés : 60 courses, 6 mondes, course du jour.'}),
    ("paws-hearts-adoption", "Paws & Hearts Adoption Center", ["girls"], 5, True,
     {"en": ['Pet Game', 'Girls Game', '90 Families', 'Daily Family'], "ar": ['لعبة حيوانات', 'لعبة بنات', '90 أسرة', 'أسرة يومية'], "fr": ["Jeu d'Animaux", 'Jeu de Filles', '90 familles', 'Famille du Jour']},
     {"en": 'Match 16 cute cats and dogs to 90 families in 6 shelters by reading every wish.', "ar": 'طابِق 16 قطة وكلبًا لطيفًا مع 90 أسرة في 6 ملاجئ بقراءة كل أمنية.', "fr": "Associe 16 chats et chiens adorables à 90 familles dans 6 refuges en lisant chaque souhait."}),
    ("mahjong-dominoes-dragon-trail", "Mahjong Dominoes: Dragon Trail", ["mahjong"], 5, True,
     {"en": ['Mahjong', 'Dominoes', '120 Levels', 'Daily Trail'], "ar": ['ماهجونغ', 'دومينو', '120 مستوى', 'مسار يومي'], "fr": ['Mahjong', 'Dominos', '120 niveaux', 'Sentier du jour']},
     {"en": 'Build a winding mahjong domino trail: match either end, 120 levels, 6 worlds, daily trail.', "ar": 'ابنِ مسار دومينو متعرجًا ببلاطات الماهجونغ: طابِق أيَّ طرف، 120 مستوى و6 عوالم ومسار يومي.', "fr": "Construis un sentier de dominos mahjong : associe une extrémité, 120 niveaux, 6 mondes, sentier quotidien."}),
    ("lantern-hunt-midnight-seek", "Lantern Hunt: Midnight Seek", ["hidden-object"], 5, True,
     {"en": ['Hidden Object', 'Lantern Hunt', '120 Levels', 'Daily Hunt'], "ar": ['أشياء مخفية', 'صيد الفانوس', '120 مستوى', 'صيد يومي'], "fr": ['Objets Cachés', 'Lantern Hunt', '120 niveaux', 'Chasse Quotidienne']},
     {"en": 'Sweep your lantern through dark scenes and find hidden objects: 120 levels, 6 night worlds, daily hunt.', "ar": 'مرّر فانوسك عبر مشاهد مظلمة وابحث عن الأشياء المخفية: 120 مستوى و6 عوالم ليلية وصيد يومي.', "fr": 'Balaye les scènes sombres avec ta lanterne et trouve les objets cachés : 120 niveaux, 6 mondes de nuit, chasse quotidienne.'}),
    ("prism-breaker-nova-bricks", "Prism Breaker: Nova Bricks", ["arcade"], 5, True,
     {"en": ['Brick Breaker', '120 Levels', 'Daily Wall', '6 Worlds'], "ar": ['تحطيم طوب', '120 مرحلة', 'جدار يومي', '6 عوالم'], "fr": ['Casse-Briques', '120 Niveaux', 'Mur du Jour', '6 Mondes']},
     {"en": 'Shatter 120 gem walls in 6 worlds with prism explosions, lasers and shields.', "ar": 'حطّم 120 جدار جواهر في 6 عوالم بانفجارات منشورية وليزر ودروع.', "fr": 'Brisez 120 murs de gemmes dans 6 mondes avec explosions prisme, lasers et boucliers.'}),
    ("nonogram-nova-picture-logic", "Nonogram Nova: Picture Logic", ["puzzle"], 5, True,
     {"en": ['Nonogram', 'Picross Puzzle', '180 Levels', 'Daily Picture'], "ar": ['نونوغرام', 'لغز بيكروس', '180 مرحلة', 'صورة يومية'], "fr": ['Nonogramme', 'Puzzle Picross', '180 Niveaux', 'Image du Jour']},
     {"en": 'Paint 180 hidden pictures from number clues in 6 worlds, with daily and zen grids.', "ar": 'ارسم 180 صورة مخفية من أدلة الأرقام في 6 عوالم، مع شبكات يومية وهادئة.', "fr": 'Peignez 180 images cachées grâce aux indices chiffrés dans 6 mondes, avec grilles quotidiennes et zen.'}),
    ("river-rapids-raft-race", "River Rapids: Raft Race", ["racing"], 5, True,
     {"en": ['Rafting Race', '90 Tracks', 'Checkpoint Gates', 'Daily Rapids'], "ar": ['سباق تجديف', '90 مسارًا', 'بوابات تفتيش', 'منحدرات يومية'], "fr": ['Course Rafting', '90 Pistes', 'Portes de Contrôle', 'Rapides du Jour']},
     {"en": 'Race 90 whitewater tracks in 6 river worlds, thread gates and dodge rocks.', "ar": 'سابق في 90 مسار مياه بيضاء في 6 عوالم نهرية، ومرّ عبر البوابات وتجنّب الصخور.', "fr": "Courez 90 pistes d'eaux vives dans 6 mondes fluviaux, franchissez les portes et évitez les rochers."}),
    ("bracelet-atelier-bead-studio", "Bracelet Atelier: Bead Studio", ["girls"], 5, True,
     {"en": ['Bracelet Maker', '135 Orders', '6 Boutiques', 'Daily Design'], "ar": ['صانعة الأساور', '135 طلبًا', '6 بوتيكات', 'تصميم يومي'], "fr": ['Créatrice Bracelets', '135 Commandes', '6 Boutiques', 'Design Quotidien']},
     {"en": 'Copy exact bead patterns in 135 client orders across 6 jewelry boutiques, with charms and daily designs.', "ar": 'انسخي أنماط الخرز الدقيقة في 135 طلب زبونة عبر 6 بوتيكات مجوهرات، مع تعليقات وتصاميم يومية.', "fr": "Copiez des motifs de perles exacts dans 135 commandes clientes dans 6 boutiques de bijoux."}),
    ("nova-golf-greens", "Nova Golf Greens", ["sports"], 5, True,
     {"en": ['Mini Golf', '90 Holes', '6 Courses', 'Daily Hole'], "ar": ['غولف مصغر', '90 حفرة', '6 ملاعب', 'حفرة يومية'], "fr": ['Mini Golf', '90 Trous', '6 Parcours', 'Trou du Jour']},
     {"en": 'Drag-back mini golf across 90 holes and 6 courses: dotted aim, wall bounces, sand, water, slopes and daily holes.', "ar": 'غولف مصغر بالسحب عبر 90 حفرة و6 ملاعب: تصويب منقط وارتداد عن الجدران ورمل وماء ومنحدرات وحفر يومية.', "fr": "Mini-golf au tir en arrière sur 90 trous et 6 parcours : visée en pointillés, rebonds, sable, eau et pentes."}),
    ("honeycomb-spelling-letter-hive", "Honeycomb Spelling: Letter Hive", ["word"], 5, True,
     {"en": ['Spelling Bee', '180 Levels', 'Pangrams', 'Daily Hive'], "ar": ['إملاء', '180 مستوى', 'كلمات شاملة', 'خلية يومية'], "fr": ['Orthographe', '180 Niveaux', 'Pangrammes', 'Ruche du Jour']},
     {"en": 'Spelling-bee honeycomb: build words from 7 letters with the center required, chase pangrams across 180 levels and 6 gardens.', "ar": 'قرص عسل الإملاء: ابنِ كلمات من 7 حروف مع حرف وسط إجباري وطارد الكلمات الشاملة عبر 180 مستوى و6 حدائق.', "fr": "Rayon de miel d'orthographe : formez des mots avec 7 lettres et le centre obligatoire, chassez les pangrammes sur 180 niveaux."}),
    ("fairway-cards-golf-solitaire", "Fairway Cards: Season Suits Golf Solitaire", ["cards"], 5, True,
     {"en": ['Golf Solitaire', '180 Levels', 'Season Suits', 'Daily Deal'], "ar": ['سوليتير غولف', '180 مستوى', 'ألوان الفصول', 'توزيع يومي'], "fr": ['Solitaire Golf', '180 Niveaux', 'Saisons', 'Quotidien']},
     {"en": 'Golf solitaire with Season Suits powers: 180 levels, 6 seasonal courses, daily deal and zen mode.', "ar": 'سوليتير غولف بقوى ألوان الفصول: 180 مستوى و6 ملاعب موسمية وتوزيع يومي ووضع زن.', "fr": 'Solitaire golf aux pouvoirs des saisons : 180 niveaux, 6 parcours, donne quotidienne et zen.'}),
    ("aqua-sort-rainbow-bottles", "Aqua Sort: Rainbow Bottles", ["match-3"], 5, True,
     {"en": ['Water Sort', 'Rainbow Bottles', '180 Levels', 'Daily Bottle'], "ar": ['فرز الماء', 'قارورات قوس قزح', '180 مستوى', 'قارورة يومية'], "fr": ["Tri d'Eau", 'Bouteilles Arc-en-Ciel', '180 Niveaux', 'Bouteille du Jour']},
     {"en": 'Pour rainbow water between glossy bottles and sort every color across 180 levels, 6 worlds, daily bottles and zen mode.', "ar": 'صبّ ماء قوس قزح بين قارورات لامعة وافرِز كل لون عبر 180 مستوى و6 عوالم وقارورات يومية ووضع هادئ.', "fr": "Versez l'eau arc-en-ciel entre des bouteilles brillantes et triez chaque couleur sur 180 niveaux, 6 mondes, bouteille quotidienne et mode zen."}),
    ("mancala-royal-seed-stones", "Mancala Royal: Seed Stones", ["strategy"], 5, True,
     {"en": ['Mancala', 'Seed Stones', '180 Levels', 'Strategy vs AI'], "ar": ['مانكالا', 'بذور الأحجار', '180 مستوى', 'استراتيجية'], "fr": ['Mancala', 'Graines de Pierre', '180 Niveaux', 'Stratégie IA']},
     {"en": 'Sow gem seeds, capture opposite pits and outsmart royal rivals across 180 levels, 6 kingdoms, puzzles, daily and zen.', "ar": 'ازرع بذور الجواهر واسرِ الحفر المقابلة وتفوّق على المنافسين الملكيين عبر 180 مستوى و6 ممالك وألغاز ويومي وهادئ.', "fr": "Semez des graines de gemmes, capturez en face et déjouez les rivaux royaux sur 180 niveaux, 6 royaumes, puzzles, quotidien et zen."}),
    ("mahjong-rings-lantern-orbit", "Mahjong Rings: Lantern Orbit", ["mahjong"], 5, True,
     {"en": ['Mahjong Rings', 'Lantern Orbit', '180 Levels', 'Tile Matching'], "ar": ['حلقات الماهجونغ', 'مدار الفوانيس', '180 مستوى', 'مطابقة القطع'], "fr": ['Mahjong Rings', 'Orbite Lanternes', '180 Niveaux', 'Tuiles Assorties']},
     {"en": 'Rotate glowing rings to align matching mahjong tiles, clear golden pairs and break sealed sectors across 180 levels, 6 lantern worlds, daily and zen.', "ar": 'دوِّر الحلقات المتوهجة لاصطفاف قطع الماهجونغ المتطابقة وأزل الأزواج الذهبية واكسر القطاعات المختومة عبر 180 مستوى و6 عوالم فوانيس ويومي وهادئ.', "fr": "Tournez les anneaux lumineux pour aligner les tuiles de mahjong, effacez les paires dorées et brisez les secteurs scellés sur 180 niveaux, 6 mondes lanternes, quotidien et zen."}),
    ("riddle-relics-clue-seek", "Riddle Relics: Clue Seek", ["hidden-object"], 5, True,
     {"en": ['Riddle Seek', '180 Levels', 'Hidden Relics', 'Daily Riddle'], "ar": ['بحث الألغاز', '180 مستوى', 'آثار مخفية', 'لغز يومي'], "fr": ['Chasse aux Énigmes', '180 Niveaux', 'Reliques Cachées', 'Énigme du Jour']},
     {"en": 'Solve riddle clues to find hidden relics in rich illustrated scenes: 180 levels, 6 worlds, daily riddle and zen mode.', "ar": 'حُلّ ألغازًا وصفية للعثور على آثار مخفية في مشاهد مصوّرة غنية: 180 مستوى و6 عوالم ولغز يومي ووضع هادئ.', "fr": "Résolvez des énigmes pour trouver des reliques cachées dans des scènes illustrées : 180 niveaux, 6 mondes, énigme quotidienne et mode zen."}),
    ("comet-catcher-star-basket", "Comet Catcher: Star Basket", ["arcade"], 5, True,
     {"en": ['Star Catcher', '180 Stages', 'Arcade Reflex', 'Daily Shower'], "ar": ['صيد النجوم', '180 مرحلة', 'آركيد سرعة', 'مطر يومي'], "fr": ['Attrape-Étoiles', '180 Niveaux', 'Arcade Réflexe', 'Pluie du Jour']},
     {"en": 'Slide the golden basket, catch falling stars and gems, dodge bombs across 180 stages and 6 skies.', "ar": 'حرّك السلة الذهبية واصطد النجوم والجواهر المتساقطة وتجنّب القنابل عبر 180 مرحلة و6 سماوات.', "fr": 'Glissez le panier doré, attrapez étoiles et gemmes, évitez les bombes sur 180 niveaux et 6 ciels.'}),
    ("bird-sort-branch-harmony", "Bird Sort: Branch Harmony", ["puzzle"], 5, True,
     {"en": ['Bird Sort', 'Branch Puzzle', '180 Levels', 'Daily Branch'], "ar": ['فرز الطيور', 'ألغاز الأغصان', '180 مستوى', 'غصن اليوم'], "fr": ['Tri Oiseaux', 'Puzzle Branches', '180 Niveaux', 'Branche du Jour']},
     {"en": 'Hop colorful birds between branches and gather every species on its own branch across 180 levels, 6 forests, daily and zen.', "ar": 'اجعل الطيور الملوّنة تقفز بين الأغصان واجمع كل نوع على غصنه عبر 180 مستوى و6 غابات ويومي وهادئ.', "fr": "Faites sauter les oiseaux colorés de branche en branche et rassemblez chaque espèce sur 180 niveaux, 6 forêts, quotidien et zen."}),
    ("number-hive-honey-merge", "Number Hive: Honey Merge", ["match-3"], 5, True,
     {"en": ['Number Merge', 'Honeycomb Puzzle', '180 Levels', 'Daily Hive'], "ar": ['دمج الأرقام', 'ألغاز قرص العسل', '180 مستوى', 'خلية اليوم'], "fr": ['Fusion Nombres', 'Puzzle Rayon de Miel', '180 Niveaux', 'Ruche du Jour']},
     {"en": 'Merge equal number tiles on a golden honeycomb, 2+2=4 up to 1024, across 180 levels, 6 honey worlds, daily and zen.', "ar": 'ادمج بلاطات الأرقام المتساوية على قرص عسل ذهبي، 2+2=4 حتى 1024، عبر 180 مستوى و6 عوالم عسل ويومي وهادئ.', "fr": "Fusionnez les tuiles de nombres égaux sur un rayon de miel doré, 2+2=4 jusqu'à 1024, 180 niveaux, 6 mondes, quotidien et zen."}),
    ("mahjong-sum-garden", "Mahjong Sum Garden", ["mahjong"], 5, True,
     {"en": ['Mahjong Sum', 'Tile Matching', '180 Levels', 'Daily Garden'], "ar": ['مجموع الماهجونغ', 'مطابقة القطع', '180 مستوى', 'حديقة يومية'], "fr": ['Mahjong Somme', 'Tuiles Assorties', '180 Niveaux', 'Jardin Quotidien']},
     {"en": 'Pair mahjong tiles whose numbers add up to the target across 180 levels, 6 blooming gardens, daily and zen.', "ar": 'طابِق قطع الماهجونغ التي يساوي مجموع أرقامها الهدف عبر 180 مستوى و6 حدائق مزهرة ويومي وهادئ.', "fr": "Associez les tuiles de mahjong dont la somme atteint la cible sur 180 niveaux, 6 jardins fleuris, quotidien et zen."}),
    ("gem-cards-royal-rows", "Gem Cards: Royal Rows", ["cards"], 5, True,
     {"en": ['Royal Rows', 'Card Puzzle', '180 Levels', 'Daily Salon'], "ar": ['الصفوف الملكية', 'ألغاز الورق', '180 مستوى', 'صالون يومي'], "fr": ['Rangées Royales', 'Puzzle Cartes', '180 Niveaux', 'Salon du Jour']},
     {"en": 'Place each drawn card into a royal row and build pairs, straights and flushes across 180 levels, 6 gem salons, daily and zen.', "ar": 'ضع كل بطاقة مسحوبة في صف ملكي وابنِ الأزواج والتسلسلات والألوان الموحّدة عبر 180 مستوى و6 صالونات جواهر ويومي وهادئ.', "fr": "Placez chaque carte tirée dans une rangée royale et composez paires, suites et couleurs sur 180 niveaux, 6 salons, quotidien et zen."}),
    ("curling-kings-ice-target", "Curling Kings: Ice Target", ["sports"], 5, True,
     {"en": ['Ice Target', '180 Levels', 'Winter Sports', 'Daily Rink'], "ar": ['هدف جليدي', '180 مستوى', 'رياضات شتوية', 'حلبة يومية'], "fr": ['Cible de Glace', '180 Niveaux', 'Sport d’Hiver', 'Piste du Jour']},
     {"en": 'Drag to aim and slide the curling stone into the glowing house across 180 levels, 6 winter worlds, daily and zen.', "ar": 'اسحب للتصويب ومرّر حجر الكيرلينغ إلى الهدف المتوهج عبر 180 مستوى و6 عوالم شتوية ويومي وهادئ.', "fr": 'Glissez pour viser et lancez la pierre de curling dans la maison lumineuse sur 180 niveaux, 6 mondes hivernaux, quotidien et zen.'}),
    ("neon-lane-racer-coin-rush", "Neon Lane Racer: Coin Rush", ["racing"], 5, True,
     {"en": ['Coin Rush', '180 Levels', 'Traffic Racer', 'Daily Drive'], "ar": ['اندفاع العملات', '180 مستوى', 'سباق المرور', 'قيادة يومية'], "fr": ['Course aux Pièces', '180 Niveaux', 'Course Trafic', 'Course du Jour']},
     {"en": 'Steer your convertible through neon traffic, grab coin trails and nitro boosts across 180 levels, 6 worlds, daily and zen.', "ar": 'قُد سيارتك المكشوفة وسط حركة مرور نيونية واجمع خطوط العملات وانطلاقات النيترو عبر 180 مستوى و6 عوالم ويومي وهادئ.', "fr": 'Conduisez votre cabriolet dans le trafic néon, ramassez pièces et nitro sur 180 niveaux, 6 mondes, quotidien et zen.'}),
    ("melody-ribbons-dance-studio", "Melody Ribbons: Dance Studio", ["girls"], 5, True,
     {"en": ['Rhythm Game', '180 Levels', 'Dance Studio', 'Daily Concert'], "ar": ['لعبة إيقاع', '180 مستوى', 'استوديو رقص', 'حفل يومي'], "fr": ['Jeu de Rythme', '180 Niveaux', 'Studio de Danse', 'Concert Quotidien']},
     {"en": 'Tap heart, star, flower and crown notes on the beat across 180 rhythm levels, 6 dance studios, daily concert and zen.', "ar": 'انقر نغمات القلب والنجمة والزهرة والتاج على الإيقاع عبر 180 مستوى و6 استوديوهات رقص وحفل يومي ووضع هادئ.', "fr": "Touchez les notes cœur, étoile, fleur et couronne en rythme sur 180 niveaux, 6 studios de danse, concert quotidien et zen."}),
    ("category-cascade-word-falls", "Category Cascade: Word Falls", ["word"], 5, True,
     {"en": ['Word Categories', '180 Levels', 'Falling Words', 'Daily Cascade'], "ar": ['أصناف الكلمات', '180 مستوى', 'كلمات ساقطة', 'شلال اليوم'], "fr": ['Catégories de Mots', '180 Niveaux', 'Mots qui Tombent', 'Cascade du Jour']},
     {"en": 'Tap only the falling words that belong to the shown category across 180 levels, 6 waterfall worlds, daily cascade and zen.', "ar": 'انقر فقط الكلمات الساقطة التي تنتمي إلى الصنف المعروض عبر 180 مستوى و6 عوالم شلالات وشلال يومي ووضع هادئ.', "fr": "Touchez seulement les mots qui tombent et appartiennent à la catégorie affichée, sur 180 niveaux, 6 mondes, cascade du jour et zen."}),
    ("beacon-isles-lantern-conquest", "Beacon Isles: Lantern Conquest", ["strategy"], 5, True,
     {"en": ['Lantern Conquest', '180 Levels', 'Strategy Board', 'Daily Conquest'], "ar": ['غزو الفوانيس', '180 مستوى', 'لوحة استراتيجية', 'غزو يومي'], "fr": ['Conquête des Lanternes', '180 Niveaux', 'Plateau Stratégique', 'Conquête du Jour']},
     {"en": 'Pick a lantern colour each turn, annex neighbouring districts and unite the archipelago across 180 levels, 6 island worlds, daily and zen.', "ar": 'اختر لون فانوس في كل دور وضمّ المناطق المجاورة ووحّد الأرخبيل عبر 180 مستوى و6 عوالم جزر ويومي وهادئ.', "fr": "Choisissez une couleur de lanterne à chaque tour, annexez les districts voisins et unissez l'archipel sur 180 niveaux, 6 mondes, quotidien et zen."}),
    ("sky-petal-roll", "Sky Petal Roll", ["arcade"], 0, True, {'en': ['3D', '180 levels', 'Arcade'], 'ar': ['3D', '180 مرحلة', 'Arcade'], 'fr': ['3D', '180 niveaux', 'Arcade'], 'es': ['3D', '180 niveles', 'Arcade'], 'pt': ['3D', '180 níveis', 'Arcade']}, {'en': 'Roll across 180 floating bridges in six sky gardens, gather crystals and leap through golden rings.', 'ar': 'وجّه الكرة على 180 جسراً معلّقاً في ست حدائق سماوية، واجمع البلورات واقفز عبر الحلقات الذهبية.', 'fr': 'Traversez 180 ponts suspendus dans six jardins célestes, récoltez les cristaux et sautez dans les anneaux dorés.', 'es': 'Cruza 180 puentes flotantes en seis jardines celestes, recoge cristales y salta por los aros dorados.', 'pt': 'Atravesse 180 pontes suspensas em seis jardins celestes, colete cristais e salte pelos aros dourados.'}),
]
GAME = {g[0]: g for g in GAMES}
SELECTION = ["jewel-quest", "subway-sprint", "bubble-pop-kingdom", "capybara-tycoon",
             "snake-arena", "knife-master", "fruit-merge", "mahjong-garden"]
MOST_PLAYED = ["jewel-quest", "subway-sprint", "bubble-pop-kingdom", "mahjong-garden",
               "solitaire-royal", "snake-arena", "knife-master", "capybara-tycoon"]
NEWEST = ["sky-petal-roll", "beacon-isles-lantern-conquest", "category-cascade-word-falls", "melody-ribbons-dance-studio", "neon-lane-racer-coin-rush", "curling-kings-ice-target", "gem-cards-royal-rows", "mahjong-sum-garden", "number-hive-honey-merge", "bird-sort-branch-harmony", "comet-catcher-star-basket", "riddle-relics-clue-seek", "mahjong-rings-lantern-orbit", "mancala-royal-seed-stones", "aqua-sort-rainbow-bottles", "fairway-cards-golf-solitaire", "honeycomb-spelling-letter-hive", "nova-golf-greens", "bracelet-atelier-bead-studio", "river-rapids-raft-race", "nonogram-nova-picture-logic", "prism-breaker-nova-bricks", "lantern-hunt-midnight-seek", "mahjong-dominoes-dragon-trail", "paws-hearts-adoption", "balloon-grand-prix", "word-ladder-voyage", "orchard-hexa-match", "connect-royal-masters", "spider-solitaire-royal", "nova-home-run-derby", "aqua-flow-pipe-puzzles", "impostor-hunt-odd-one-out", "mahjong-constellations", "blossom-bouquet-atelier", "nova-kart-grand-prix", "letter-lagoon-word-trails", "lantern-blast-festival", "gomoku-royal-masters", "durak-duel-royal", "nova-tennis-masters", "twin-hunt-hidden-pairs", "mahjong-rivers", "perfume-atelier", "drag-strip-legends", "anagram-atlas", "marble-serpent-temple", "backgammon-royal-masters", "hearts-royal-masters", "nova-darts-masters", "hidden-count-seek-tally", "mahjong-honeycomb", "royal-jewel-atelier", "turbo-wave-riders", "gem-chain-prism-voyage", "hangman-legends", "reversi-royal-masters", "nova-rummy-masters", "nova-bowling-masters", "mahjong-cascade-dragon-falls", "shadow-seekers-silhouette-hunt", "potion-cascade-lab", "crossword-kingdoms", "nova-fleet-command", "freecell-royal-oasis", "dream-room-designer", "nova-archery-masters", "moto-trials-nova", "difference-detective-world-wonders", "mahjong-memory-lantern-pairs", "crystal-columns-gem-drop", "word-balloon-rescue", "royal-checkers-masters", "tripeaks-treasure-solitaire", "cake-atelier-studio", "nova-pool-masters", "mahjong-cube-crystal-dimensions", "hidden-cats-cozy-city", "chess-kingdom-masters", "tile-trio-treasures", "pyramid-peaks", "word-search-voyage", "salon-makeover-studio", "nova-drift-trials", "nova-golf-masters", "garden-gems", "mahjong-temple", "crystal-kingdoms", "museum-of-secrets", "word-groups", "nova-party-cards", "canyon-rally", "beat-maker-studio", "escape-room-mysteries", "coloring-book-studio", "penalty-kings", "monkey-mart-tycoon", "arrow-escape", "territory-io-arena", "hill-climb-nova", "burger-empire", "monster-survivors", "tower-defense-kingdom", "hidden-treasure", "fashion-studio", "parking-master", "basketball-duel", "word-quest", "capybara-tycoon", "screw-sort-master", "snake-arena",
          "knife-master", "fruit-merge", "block-nova"]

# --- Featured carousel (owner 2026-12-13): 10 rotating featured games ---
# MANUAL OVERRIDE: Rachid can pin games here anytime by just telling Baxter
# their names; pinned slugs come first, in this order. Empty = fully auto.
FEATURED_MANUAL = []
FEATURED_LABELS = {
    "en": ("Featured games", "Previous featured game", "Next featured game"),
    "ar": ("الألعاب المميزة", "اللعبة المميزة السابقة", "اللعبة المميزة التالية"),
    "fr": ("Jeux à la une", "Jeu à la une précédent", "Jeu à la une suivant"),
    "es": ("Juegos destacados", "Juego destacado anterior", "Juego destacado siguiente"),
    "pt": ("Jogos em destaque", "Jogo em destaque anterior", "Jogo em destaque seguinte"),
}
_FEATURED_CACHE = None
def _featured_data():
    """Real play counts + real ratings from the counters worker, fetched at
    build time (chunked 40 like portal.js). Falls back to the last real
    snapshot in tools/featured_cache.json so an offline regen never breaks
    or invents numbers. GPN_FEATURED_OFFLINE=1 forces the snapshot."""
    global _FEATURED_CACHE
    if _FEATURED_CACHE is not None:
        return _FEATURED_CACHE
    import json as _j, os as _o
    cache_path = _o.path.join(ROOT, "tools", "featured_cache.json")
    counts, ratings = {}, {}
    if not _o.environ.get("GPN_FEATURED_OFFLINE"):
        import urllib.request, urllib.parse
        def _get(path):
            for _try in range(2):
                try:
                    _req = urllib.request.Request(VIEWS_API + path,
                            headers={"User-Agent": "GoPlayNova-Build/1.0"})
                    with urllib.request.urlopen(_req, timeout=6) as r:
                        return _j.loads(r.read().decode("utf-8"))
                except Exception:
                    pass
            return None
        slugs = [g[0] for g in GAMES]
        for i in range(0, len(slugs), 40):
            chunk = slugs[i:i + 40]
            m = _get("/counts?slugs=" + urllib.parse.quote(
                ",".join("game-" + s for s in chunk)))
            if isinstance(m, dict):
                for s in chunk:
                    v = m.get("game-" + s)
                    if isinstance(v, (int, float)):
                        counts[s] = v
            m = _get("/ratings?slugs=" + urllib.parse.quote(",".join(chunk)))
            if isinstance(m, dict):
                for s in chunk:
                    v = m.get(s)
                    if isinstance(v, dict) and v.get("count"):
                        ratings[s] = {"avg": float(v["avg"]), "count": int(v["count"])}
        if counts:
            try:
                with open(cache_path, "w", encoding="utf-8") as f:
                    _j.dump({"counts": counts, "ratings": ratings}, f,
                            ensure_ascii=False, sort_keys=True)
            except Exception:
                pass
    if not counts and _o.path.exists(cache_path):
        try:
            with open(cache_path, encoding="utf-8") as f:
                snap = _j.load(f)
            counts, ratings = snap.get("counts", {}), snap.get("ratings", {})
        except Exception:
            pass
    _FEATURED_CACHE = (counts, ratings)
    return _FEATURED_CACHE

def featured_games(limit=10):
    """Hybrid selection, no duplicates, category-balanced (max 2/category
    in the auto fill): owner pins first, then round-robin from most-played
    (real counters), highest real-rated (Bayesian-smoothed so one 5-star
    vote cannot dominate), and newest releases."""
    counts, ratings = _featured_data()
    picked, cat_count = [], {}
    def take(slug, cap=True):
        if slug not in GAME or slug in picked or len(picked) >= limit:
            return False
        cat = GAME[slug][2][0]
        if cap and cat_count.get(cat, 0) >= 2:
            return False
        picked.append(slug)
        cat_count[cat] = cat_count.get(cat, 0) + 1
        return True
    for s in FEATURED_MANUAL:
        take(s, cap=False)
    played = sorted((s for s in counts if counts[s] > 0),
                    key=lambda s: -counts[s])
    rated = sorted(ratings,
                   key=lambda s: -((ratings[s]["avg"] * ratings[s]["count"] + 10.5)
                                   / (ratings[s]["count"] + 3)))
    pools = [played, rated, list(NEWEST)]
    idx = [0, 0, 0]
    while len(picked) < limit:
        progressed = False
        for pi, pool in enumerate(pools):
            if len(picked) >= limit:
                break
            while idx[pi] < len(pool):
                slug = pool[idx[pi]]; idx[pi] += 1
                if take(slug):
                    progressed = True
                    break
        if not progressed:
            break
    for s in SELECTION + MOST_PLAYED + [g[0] for g in latest_games()]:
        if len(picked) >= limit:
            break
        take(s, cap=False)
    return picked[:limit]


def latest_games(limit=None):
    """Newest-first catalogue order (owner rule 2026-12-12).

    NEWEST is the explicit publish-order list: every new game is prepended
    there, so the homepage All Games section (capped at
    ALL_GAMES_HOME_CAP) always shows the latest games and older ones are
    pushed out automatically, remaining on the dedicated All Games page.
    Games not listed in NEWEST are the oldest titles; they follow in
    reverse catalogue order so the full ordering stays complete.
    """
    slugs = [s for s in NEWEST if s in GAME]
    slugs += [g[0] for g in reversed(GAMES) if g[0] not in slugs]
    games = [GAME[s] for s in slugs]
    return games[:limit] if limit else games

# slug -> tint, icon svg path, names, short desc, long desc per lang
CATS = {
    "puzzle": ("#8b5cf6", "M9 3a2 2 0 0 1 4 0v2h5a2 2 0 0 1 2 2v5h-2a2 2 0 1 0 0 4h2v5a2 2 0 0 1-2 2h-5v-2a2 2 0 1 0-4 0v2H4a2 2 0 0 1-2-2v-5h2a2 2 0 1 0 0-4H2V7a2 2 0 0 1 2-2h5V3z",
        {"en": "Puzzle", "ar": "ألغاز", "fr": "Puzzle"},
        {"en": "Brain-teasing puzzles for every taste — match, sort, merge and solve.",
         "ar": "ألغاز ممتعة لكل الأذواق — طابِق وافرز وادمج وحلّ.",
         "fr": "Des puzzles pour tous les goûts — associez, triez, fusionnez, résolvez."}),
    "arcade": ("#22d3ee", "M7 11a5 5 0 0 1 10 0v3h3a2 2 0 0 1 2 2v3a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-3a2 2 0 0 1 2-2h3v-3zm5-9a3 3 0 0 1 3 3v6h-6V5a3 3 0 0 1 3-3z",
        {"en": "Arcade", "ar": "آركيد", "fr": "Arcade"},
        {"en": "Fast, fun arcade action — runners, snakes, knives and clickers.",
         "ar": "أكشن آركيد سريع وممتع — عدّاؤون وثعابين وسكاكين ونقر.",
         "fr": "De l'arcade rapide et fun — runners, serpents, couteaux et clickers."}),
    "match-3": ("#ec4899", "M12 2l7 6-7 14L5 8l7-6zm0 3.2L8.6 8h6.8L12 5.2zM7 10l5 8.4L17 10H7z",
        {"en": "Match-3", "ar": "المطابقة الثلاثية", "fr": "Match-3"},
        {"en": "Swap, match and blast sparkling gems in colorful match-3 levels.",
         "ar": "بادِل وطابِق وفجّر الجواهر المتلألئة في مستويات ملونة.",
         "fr": "Échangez, associez et faites exploser les gemmes sur des niveaux colorés."}),
    "mahjong": ("#34d399", "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm7 4l4 5-4 5-4-5 4-5z",
        {"en": "Mahjong", "ar": "ماهجونغ", "fr": "Mahjong"},
        {"en": "Relaxing mahjong tile games — link matching tiles and clear the garden.",
         "ar": "ألعاب بلاطات ماهجونغ مريحة — صِل البلاطات المتطابقة وأخلِ الحديقة.",
         "fr": "Des jeux de tuiles mahjong relaxants — reliez les tuiles et videz le jardin."}),
    "cards": ("#f59e0b", "M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm6 4l2.2 4.4L19 12l-4.8.6L12 17l-2.2-4.4L5 12l4.8-.6L12 7z",
        {"en": "Cards", "ar": "ألعاب الورق", "fr": "Cartes"},
        {"en": "Classic card games in your browser — solitaire and more, free forever.",
         "ar": "ألعاب ورق كلاسيكية في متصفحك — سوليتير والمزيد، مجانًا دائمًا.",
         "fr": "Des jeux de cartes classiques dans le navigateur — solitaire et plus, gratuits."}),
    "racing": ("#fb7185", "M5 21V4a1 1 0 0 1 1-1h11l-2.5 4L17 11H7v10H5z",
        {"en": "Racing", "ar": "سباقات", "fr": "Course"},
        {"en": "Racing thrills — climb hills, park with precision and chase records.",
         "ar": "إثارة السباقات — اصعد التلال واركن بدقة وطارد الأرقام القياسية.",
         "fr": "Frissons de course — gravissez les collines et garez-vous avec précision."}),
}
CAT_ORDER = ["puzzle", "arcade", "match-3", "mahjong", "cards", "racing",
             "girls", "sports", "strategy", "hidden-object", "word"]

UI = {
    "en": dict(dir="ltr", lang_label="🌐 EN", play_now="Play now", featured="Featured games",
        lang_aria="Language", selection="Our selection", new_games="New games",
        most_played="Most Played", all_games="All Games", games_word="games", game_word="game",
        plus="PLUS", search_ph="Search games…", search_label="Search games", menu="Menu",
        close="Close", categories="Categories", legal="Legal", languages="Languages",
        privacy="Privacy Policy", terms="Terms of Service", about="About Us", contact="Contact",
        cookies="Cookie Policy", footer_about="Free online games in your browser — no download, no sign-up. Play on mobile and desktop, in English, Arabic, French, Spanish and Portuguese.",
        rights="© 2026 GoPlayNova. All rights reserved.", tagline="Free online games — no download, no sign-up.",
        read_more="Read more", read_less="Read less", new_ribbon="NEW", related="Related", popular="Popular",
        details="Game details", tags="Tags", play="Play", free_badge="100% free · No download · No sign-up",
        seo_h1="Play Free Online Games",
        seo_p1="GoPlayNova is a free online games portal where you can play fun HTML5 browser games instantly — no download, no installation and no sign-up. Every game runs right in your browser, so you can start playing in seconds on your phone, tablet or computer, at home or on the go.",
        seo_p2="Our library is growing week by week: Jewel Quest, a match-3 adventure with 100 levels; Bubble Pop Kingdom, a bubble shooter with 120 levels; Mahjong Garden with 90 levels; Solitaire Royal with a daily challenge; Santa Gift Rescue, Fruit Sort, Block Nova, Fruit Merge, Knife Master, the 3D endless runner Subway Sprint, Snake Arena, Screw Sort Master and the idle clicker Capybara Tycoon. We focus on the categories players love most — puzzle, match-3, mahjong, cards, racing and arcade — and every title is free, with progress saved in your own browser.",
        seo_p3="GoPlayNova is available in English, Arabic, French, Spanish and Portuguese. Pick a game, press Play, and enjoy — that is all there is to it.",
        cat_title="{cat} Games — Play Free Online | GoPlayNova",
        cat_desc="Play free {cat} games online on GoPlayNova — no download, no sign-up. {desc} Instant play on mobile, tablet and desktop.",
        faq_h="About {cat} games",
        faq_q1="What are {cat} games?", faq_q2="Are these games really free?",
        faq_q3="Can I play on my phone?", faq_q4="Do I need to download or sign up?",
        faq_a2="Yes — every game on GoPlayNova is 100% free to play in your browser.",
        faq_a3="Yes. All our games are built for phones first and also play great on tablet and desktop.",
        faq_a4="No download and no sign-up. Press Play and the game starts instantly; your progress is saved in your browser.",
        gq1="What is {title}?", gq2="Can I play {title} on mobile?", gq3="Is {title} free?",
        gq4="Can I play {title} in fullscreen?",
        ga2="Yes — {title} is designed for phones with touch controls and a fullscreen play mode, and it also works on tablet and desktop.",
        ga3="Yes, {title} is completely free: no download, no sign-up, no account. Your progress is saved in your browser.",
        ga4="Yes. Press Play and the game opens in fullscreen for an app-like experience; use the back button in the game to return here.",
        no_results="No games found", results_for="Results",
        follow_us="Follow us", scroll_more="Show more games"),
    "ar": dict(dir="rtl", lang_label="🌐 عربي", play_now="العب الآن", featured="الألعاب المميزة",
        lang_aria="اللغة", selection="مختاراتنا", new_games="ألعاب جديدة",
        most_played="الأكثر لعبًا", all_games="جميع الألعاب", games_word="ألعاب", game_word="لعبة",
        plus="المزيد", search_ph="ابحث عن لعبة…", search_label="البحث عن الألعاب", menu="القائمة",
        close="إغلاق", categories="التصنيفات", legal="روابط قانونية", languages="اللغات",
        privacy="سياسة الخصوصية", terms="شروط الاستخدام", about="من نحن", contact="اتصل بنا",
        cookies="سياسة ملفات تعريف الارتباط", footer_about="ألعاب مجانية على الإنترنت في متصفحك — بدون تحميل وبدون تسجيل. العب على الهاتف والحاسوب بالإنجليزية والعربية والفرنسية والإسبانية والبرتغالية.",
        rights="© 2026 GoPlayNova. جميع الحقوق محفوظة.", tagline="ألعاب مجانية على الإنترنت — بدون تحميل وبدون تسجيل.",
        read_more="اقرأ المزيد", read_less="اقرأ أقل", new_ribbon="جديد", related="ذات صلة", popular="الأكثر شعبية",
        details="تفاصيل اللعبة", tags="الوسوم", play="العب", free_badge="مجاني 100% · بدون تحميل · بدون تسجيل",
        seo_h1="العب ألعابًا مجانية على الإنترنت",
        seo_p1="GoPlayNova هو موقع ألعاب مجانية على الإنترنت يتيح لك لعب ألعاب متصفح HTML5 ممتعة فورًا — بدون تحميل وبدون تثبيت وبدون تسجيل. تعمل كل لعبة مباشرة في متصفحك، لتبدأ اللعب خلال ثوانٍ على هاتفك أو جهازك اللوحي أو حاسوبك، في المنزل أو أثناء التنقل.",
        seo_p2="تتنامى مكتبتنا أسبوعًا بعد أسبوع: Jewel Quest مغامرة المطابقة الثلاثية بـ100 مستوى، وBubble Pop Kingdom لعبة إطلاق الفقاعات بـ120 مستوى، وMahjong Garden بـ90 مستوى، وSolitaire Royal بتحدٍّ يومي، وSanta Gift Rescue وFruit Sort وBlock Nova وFruit Merge وKnife Master والعدّاء ثلاثي الأبعاد Subway Sprint وSnake Arena وScrew Sort Master ولعبة النقر Capybara Tycoon. نركز على التصنيفات التي يحبها اللاعبون — الألغاز والمطابقة الثلاثية والماهجونغ والورق والسباقات والآركيد — وكل لعبة مجانية وتقدمك محفوظ في متصفحك.",
        seo_p3="يتوفر GoPlayNova بالإنجليزية والعربية والفرنسية والإسبانية والبرتغالية. اختر لعبة واضغط العب واستمتع — هذا كل ما في الأمر.",
        cat_title="ألعاب {cat} — العب مجانًا على الإنترنت | GoPlayNova",
        cat_desc="العب ألعاب {cat} مجانًا على الإنترنت في GoPlayNova — بدون تحميل وبدون تسجيل. {desc} لعب فوري على الهاتف والجهاز اللوحي والحاسوب.",
        faq_h="حول ألعاب {cat}",
        faq_q1="ما هي ألعاب {cat}؟", faq_q2="هل هذه الألعاب مجانية فعلًا؟",
        faq_q3="هل يمكنني اللعب على هاتفي؟", faq_q4="هل أحتاج إلى التحميل أو التسجيل؟",
        faq_a2="نعم — كل لعبة في GoPlayNova مجانية 100% في متصفحك.",
        faq_a3="نعم. جميع ألعابنا مصممة للهواتف أولًا وتعمل بشكل رائع على الجهاز اللوحي والحاسوب أيضًا.",
        faq_a4="بدون تحميل وبدون تسجيل. اضغط العب وتبدأ اللعبة فورًا، وتقدمك محفوظ في متصفحك.",
        gq1="ما هي لعبة {title}؟", gq2="هل يمكنني لعب {title} على الهاتف؟", gq3="هل لعبة {title} مجانية؟",
        gq4="هل يمكنني لعب {title} بملء الشاشة؟",
        ga2="نعم — لعبة {title} مصممة للهواتف بتحكم باللمس ووضع ملء الشاشة، وتعمل أيضًا على الجهاز اللوحي والحاسوب.",
        ga3="نعم، لعبة {title} مجانية تمامًا: بدون تحميل وبدون تسجيل وبدون حساب. تقدمك محفوظ في متصفحك.",
        ga4="نعم. اضغط العب وتفتح اللعبة بملء الشاشة لتجربة تشبه التطبيقات، واستخدم زر الرجوع داخل اللعبة للعودة إلى هنا.",
        no_results="لا توجد ألعاب مطابقة", results_for="النتائج",
        follow_us="تابعنا", scroll_more="عرض المزيد من الألعاب"),
    "fr": dict(dir="ltr", lang_label="🌐 FR", play_now="Jouer", featured="Jeu à la une",
        lang_aria="Langue", selection="Notre sélection", new_games="Nouveaux jeux",
        most_played="Les plus joués", all_games="Tous les jeux", games_word="jeux", game_word="jeu",
        plus="PLUS", search_ph="Rechercher un jeu…", search_label="Rechercher des jeux", menu="Menu",
        close="Fermer", categories="Catégories", legal="Légal", languages="Langues",
        privacy="Politique de confidentialité", terms="Conditions d'utilisation", about="À propos", contact="Contact",
        cookies="Politique relative aux cookies", footer_about="Des jeux gratuits en ligne dans votre navigateur — sans téléchargement ni inscription. Jouez sur mobile et ordinateur, en anglais, arabe, français, espagnol et portugais.",
        rights="© 2026 GoPlayNova. Tous droits réservés.", tagline="Jeux gratuits en ligne — sans téléchargement, sans inscription.",
        read_more="Lire la suite", read_less="Réduire", new_ribbon="NOUVEAU", related="Similaires", popular="Populaires",
        details="Détails du jeu", tags="Étiquettes", play="Jouer", free_badge="100 % gratuit · Sans téléchargement · Sans inscription",
        seo_h1="Jeux Gratuits en Ligne — Jouez Sans Téléchargement",
        seo_p1="GoPlayNova est un portail de jeux gratuits en ligne où vous pouvez jouer à des jeux HTML5 par navigateur, instantanément — sans téléchargement, sans installation et sans inscription. Chaque jeu fonctionne directement dans votre navigateur : vous pouvez commencer à jouer en quelques secondes sur votre téléphone, votre tablette ou votre ordinateur, à la maison ou en déplacement.",
        seo_p2="Notre catalogue grandit semaine après semaine : Jewel Quest, aventure match-3 de 100 niveaux ; Bubble Pop Kingdom, tir de bulles de 120 niveaux ; Mahjong Garden, 90 niveaux ; Solitaire Royal et son défi quotidien ; Santa Gift Rescue, Fruit Sort, Block Nova, Fruit Merge, Knife Master, le runner 3D Subway Sprint, Snake Arena, Screw Sort Master et l'idle clicker Capybara Tycoon. Nous misons sur les catégories préférées des joueurs — puzzle, match-3, mahjong, cartes, course et arcade — et chaque jeu est gratuit, progression sauvegardée dans votre navigateur.",
        seo_p3="GoPlayNova est disponible en anglais, arabe, français, espagnol et portugais. Choisissez un jeu, appuyez sur Jouer, et amusez-vous — c'est tout.",
        cat_title="Jeux de {cat} — Gratuits en Ligne | GoPlayNova",
        cat_desc="Jouez gratuitement à des jeux de {cat} en ligne sur GoPlayNova — sans téléchargement ni inscription. {desc} Jeu instantané sur mobile, tablette et ordinateur.",
        faq_h="À propos des jeux de {cat}",
        faq_q1="Que sont les jeux de {cat} ?", faq_q2="Ces jeux sont-ils vraiment gratuits ?",
        faq_q3="Puis-je jouer sur mon téléphone ?", faq_q4="Faut-il télécharger ou s'inscrire ?",
        faq_a2="Oui — chaque jeu sur GoPlayNova est 100 % gratuit dans votre navigateur.",
        faq_a3="Oui. Tous nos jeux sont pensés pour le mobile d'abord et fonctionnent aussi très bien sur tablette et ordinateur.",
        faq_a4="Sans téléchargement ni inscription. Appuyez sur Jouer et le jeu démarre instantanément ; votre progression est sauvegardée dans votre navigateur.",
        gq1="Qu'est-ce que {title} ?", gq2="Puis-je jouer à {title} sur mobile ?", gq3="{title} est-il gratuit ?",
        gq4="Puis-je jouer à {title} en plein écran ?",
        ga2="Oui — {title} est conçu pour le mobile avec des contrôles tactiles et un mode plein écran, et fonctionne aussi sur tablette et ordinateur.",
        ga3="Oui, {title} est entièrement gratuit : sans téléchargement, sans inscription, sans compte. Votre progression est sauvegardée dans votre navigateur.",
        ga4="Oui. Appuyez sur Jouer et le jeu s'ouvre en plein écran pour une expérience proche d'une application ; utilisez le bouton retour du jeu pour revenir ici.",
        no_results="Aucun jeu trouvé", results_for="Résultats",
        follow_us="Suivez-nous", scroll_more="Voir plus de jeux"),
}

# ES/PT translations (hand-written, tools/i18n/portal_es_pt.json)
import json as _json
with open(os.path.join(ROOT, "tools/i18n/portal_es_pt.json"), encoding="utf-8") as _f:
    _I18N = _json.load(_f)
for _l in ("es", "pt"):
    UI[_l] = _I18N["ui"][_l]
    for _c in CATS:
        CATS[_c][2][_l] = _I18N["cats"][_c]["name"][_l]
        CATS[_c][3][_l] = _I18N["cats"][_c]["desc"][_l]
    for _g in GAMES:
        _g[5][_l] = _I18N["games"][_g[0]]["tags"][_l]
        _g[6][_l] = _I18N["games"][_g[0]]["desc"][_l]
LANG_NAMES = _I18N["lang_names"]
with open(os.path.join(ROOT, "tools/i18n/cats_new.json"), encoding="utf-8") as _f:
    for _slug, _c in _json.load(_f).items():
        CATS[_slug] = (_c["color"], "", _c["name"], _c["desc"])
LEGAL_PAGES = ["privacy", "terms", "about", "contact", "cookies"]

ARTICLES_UI = {
 "en": dict(articles="Articles", discover_more="Discover More", views="views",
   read_article="Read article", published="Published",
   art_index_title="Gaming Articles — News, Guides & Industry | GoPlayNova",
   art_index_desc="Daily gaming articles on GoPlayNova: free online games, new Android games, trending titles, PlayStation, Xbox, PC gaming, esports competitions, the gaming market and development tools.",
   art_intro="Everything gaming, A to Z — published daily: free online games and new Android releases, trending titles, PlayStation, Xbox and PC gaming, global esports competitions, game companies, market budgets, profits and revenues, HTML5 technology and development tools.",
   art_more_h="More articles", art_play_h="Play free now", art_cta="Discover all free online games", plays="plays"),
 "ar": dict(articles="المقالات", discover_more="اكتشف المزيد", views="مشاهدة",
   read_article="اقرأ المقال", published="نُشر في",
   art_index_title="مقالات الألعاب — أخبار وأدلة وصناعة الجيمينج | GoPlayNova",
   art_index_desc="مقالات ألعاب يومية في GoPlayNova: ألعاب مجانية على الإنترنت وألعاب أندرويد جديدة وألعاب رائجة وبلايستيشن وإكس بوكس وألعاب الحاسوب ومنافسات الرياضات الإلكترونية وسوق الألعاب وأدوات التطوير.",
   art_intro="كل ما يتعلق بعالم الألعاب من الألف إلى الياء — يُنشر يوميًا: ألعاب مجانية على الإنترنت وإصدارات أندرويد جديدة وألعاب رائجة وبلايستيشن وإكس بوكس وألعاب الحاسوب والمنافسات العالمية للرياضات الإلكترونية وشركات الألعاب وميزانيات السوق وأرباحه ومداخيله وتقنية HTML5 وأدوات التطوير.",
   art_more_h="مقالات أخرى", art_play_h="العب مجانًا الآن", art_cta="اكتشف جميع الألعاب المجانية على الإنترنت", plays="مرة لعب"),
 "fr": dict(articles="Articles", discover_more="Découvrir plus", views="vues",
   read_article="Lire l'article", published="Publié le",
   art_index_title="Articles jeux vidéo — actus, guides et industrie | GoPlayNova",
   art_index_desc="Articles jeux vidéo quotidiens sur GoPlayNova : jeux gratuits en ligne, nouveaux jeux Android, titres tendance, PlayStation, Xbox, jeux PC, compétitions esport, marché du jeu et outils de développement.",
   art_intro="Tout l'univers du jeu vidéo, de A à Z — publié chaque jour : jeux gratuits en ligne et nouveautés Android, titres tendance, PlayStation, Xbox et jeux PC, compétitions esport mondiales, entreprises du jeu, budgets, profits et revenus du marché, technologie HTML5 et outils de développement.",
   art_more_h="Plus d'articles", art_play_h="Jouez gratuitement", art_cta="Découvrez tous les jeux gratuits en ligne", plays="parties"),
 "es": dict(articles="Artículos", discover_more="Descubrir más", views="visitas",
   read_article="Leer artículo", published="Publicado el",
   art_index_title="Artículos de videojuegos — noticias, guías e industria | GoPlayNova",
   art_index_desc="Artículos diarios de videojuegos en GoPlayNova: juegos gratis online, nuevos juegos Android, títulos en tendencia, PlayStation, Xbox, juegos de PC, competiciones de esports, el mercado del videojuego y herramientas de desarrollo.",
   art_intro="Todo sobre videojuegos, de la A a la Z — publicado a diario: juegos gratis online y novedades de Android, títulos en tendencia, PlayStation, Xbox y juegos de PC, competiciones mundiales de esports, empresas de videojuegos, presupuestos, beneficios e ingresos del mercado, tecnología HTML5 y herramientas de desarrollo.",
   art_more_h="Más artículos", art_play_h="Juega gratis ahora", art_cta="Descubre todos los juegos gratis online", plays="partidas"),
 "pt": dict(articles="Artigos", discover_more="Descobrir mais", views="visualizações",
   read_article="Ler artigo", published="Publicado em",
   art_index_title="Artigos de games — notícias, guias e indústria | GoPlayNova",
   art_index_desc="Artigos diários de games no GoPlayNova: jogos grátis online, novos jogos Android, títulos em alta, PlayStation, Xbox, jogos de PC, competições de esports, o mercado de games e ferramentas de desenvolvimento.",
   art_intro="Tudo sobre games, de A a Z — publicado diariamente: jogos grátis online e novidades de Android, títulos em alta, PlayStation, Xbox e jogos de PC, competições mundiais de esports, empresas de games, orçamentos, lucros e receitas do mercado, tecnologia HTML5 e ferramentas de desenvolvimento.",
   art_more_h="Mais artigos", art_play_h="Jogue grátis agora", art_cta="Descubra todos os jogos grátis online", plays="jogadas"),
}
for _l in LANGS:
    UI[_l].update(ARTICLES_UI[_l])

# Dedicated All Games page (owner order 2026-12-12): homepage section is
# capped at ALL_GAMES_HOME_CAP; the full catalogue lives on its own page.
ALL_GAMES_UI = {
 "en": dict(discover_all="Discover all games",
   all_title="All Free Online Games — Play Instantly, No Download | GoPlayNova",
   all_desc="Browse every free online game on GoPlayNova: puzzle, match-3, mahjong, cards, racing, arcade, girls, sports, strategy, hidden-object and word games. Play instantly in your browser — no download, no sign-up.",
   all_intro="The complete GoPlayNova catalogue in one place: free online games for phone, tablet and desktop, from relaxing puzzles and match-3 adventures to racing, sports, strategy and word games. Every title plays instantly in your browser with no download and no sign-up, and new games are added all the time.",
   all_faq_h="About our free online games",
   all_q1="How many free games can I play here?", all_q2="Do the games work on mobile?",
   all_q3="Are new games added regularly?",
   all_a1="This page lists the whole catalogue, and it grows as new games are published. Use the categories or search to find a favourite fast.",
   all_a2="Yes — every game is built phone-first with touch controls and a fullscreen mode, and also plays well on tablet and desktop.",
   all_a3="Yes. We publish new free browser games regularly across all categories, so check back often for fresh titles."),
 "ar": dict(discover_all="اكتشف جميع الألعاب",
   all_title="جميع الألعاب المجانية على الإنترنت — العب فورًا بدون تحميل | GoPlayNova",
   all_desc="تصفح جميع الألعاب المجانية على الإنترنت في GoPlayNova: ألغاز ومطابقة ثلاثية وماهجونغ وألعاب ورق وسباقات وآركيد وألعاب بنات ورياضة واستراتيجية وأشياء مخفية وكلمات. العب فورًا في متصفحك بدون تحميل وبدون تسجيل.",
   all_intro="كتالوج GoPlayNova الكامل في مكان واحد: ألعاب مجانية على الإنترنت للهاتف والجهاز اللوحي والحاسوب، من الألغاز المريحة ومغامرات المطابقة الثلاثية إلى السباقات والرياضة والاستراتيجية وألعاب الكلمات. تعمل كل لعبة فورًا في متصفحك بدون تحميل وبدون تسجيل، وتُضاف ألعاب جديدة باستمرار.",
   all_faq_h="حول ألعابنا المجانية على الإنترنت",
   all_q1="كم عدد الألعاب المجانية التي يمكنني لعبها هنا؟", all_q2="هل تعمل الألعاب على الهاتف؟",
   all_q3="هل تُضاف ألعاب جديدة بانتظام؟",
   all_a1="تعرض هذه الصفحة الكتالوج كاملًا، ويكبر مع نشر ألعاب جديدة. استخدم التصنيفات أو البحث للوصول إلى لعبتك المفضلة بسرعة.",
   all_a2="نعم — كل لعبة مصممة للهاتف أولًا بتحكم باللمس ووضع ملء الشاشة، وتعمل جيدًا على الجهاز اللوحي والحاسوب أيضًا.",
   all_a3="نعم. ننشر ألعاب متصفح مجانية جديدة بانتظام في جميع التصنيفات، فعد إلينا كثيرًا لاكتشاف عناوين جديدة."),
 "fr": dict(discover_all="Découvrez tous les jeux",
   all_title="Tous les jeux gratuits en ligne — Jouez sans téléchargement | GoPlayNova",
   all_desc="Parcourez tous les jeux gratuits en ligne de GoPlayNova : puzzle, match-3, mahjong, cartes, course, arcade, filles, sport, stratégie, objets cachés et jeux de mots. Jouez instantanément dans votre navigateur, sans téléchargement ni inscription.",
   all_intro="Le catalogue complet de GoPlayNova au même endroit : des jeux gratuits en ligne pour mobile, tablette et ordinateur, des puzzles relaxants et aventures match-3 à la course, au sport, à la stratégie et aux jeux de mots. Chaque titre se joue instantanément dans votre navigateur, sans téléchargement ni inscription, et de nouveaux jeux arrivent régulièrement.",
   all_faq_h="À propos de nos jeux gratuits en ligne",
   all_q1="Combien de jeux gratuits puis-je jouer ici ?", all_q2="Les jeux fonctionnent-ils sur mobile ?",
   all_q3="De nouveaux jeux sont-ils ajoutés régulièrement ?",
   all_a1="Cette page présente tout le catalogue, qui grandit à chaque nouveau jeu publié. Utilisez les catégories ou la recherche pour trouver vite un favori.",
   all_a2="Oui — chaque jeu est pensé mobile d'abord, avec contrôles tactiles et plein écran, et fonctionne aussi très bien sur tablette et ordinateur.",
   all_a3="Oui. Nous publions régulièrement de nouveaux jeux de navigateur gratuits dans toutes les catégories, revenez souvent découvrir les nouveautés."),
 "es": dict(discover_all="Descubre todos los juegos",
   all_title="Todos los juegos gratis online — Juega sin descargar | GoPlayNova",
   all_desc="Explora todos los juegos gratis online de GoPlayNova: puzles, match-3, mahjong, cartas, carreras, arcade, chicas, deportes, estrategia, objetos ocultos y juegos de palabras. Juega al instante en tu navegador, sin descargar y sin registrarte.",
   all_intro="El catálogo completo de GoPlayNova en un solo lugar: juegos gratis online para móvil, tableta y ordenador, desde puzles relajantes y aventuras match-3 hasta carreras, deportes, estrategia y juegos de palabras. Cada título se juega al instante en tu navegador, sin descargar y sin registrarte, y añadimos juegos nuevos continuamente.",
   all_faq_h="Sobre nuestros juegos gratis online",
   all_q1="¿Cuántos juegos gratis puedo jugar aquí?", all_q2="¿Funcionan los juegos en el móvil?",
   all_q3="¿Se añaden juegos nuevos con regularidad?",
   all_a1="Esta página muestra todo el catálogo, que crece con cada juego nuevo publicado. Usa las categorías o el buscador para encontrar tu favorito rápidamente.",
   all_a2="Sí: cada juego está pensado primero para el móvil, con controles táctiles y pantalla completa, y también funciona muy bien en tableta y ordenador.",
   all_a3="Sí. Publicamos juegos de navegador gratis nuevos con regularidad en todas las categorías, así que vuelve a menudo para descubrir novedades."),
 "pt": dict(discover_all="Descubra todos os jogos",
   all_title="Todos os jogos grátis online — Jogue sem baixar | GoPlayNova",
   all_desc="Explore todos os jogos grátis online do GoPlayNova: quebra-cabeças, match-3, mahjong, cartas, corrida, arcade, meninas, esportes, estratégia, objetos escondidos e jogos de palavras. Jogue instantaneamente no navegador, sem baixar e sem cadastro.",
   all_intro="O catálogo completo do GoPlayNova em um só lugar: jogos grátis online para celular, tablet e computador, de quebra-cabeças relaxantes e aventuras match-3 a corrida, esportes, estratégia e jogos de palavras. Cada título joga instantaneamente no seu navegador, sem baixar e sem cadastro, e novos jogos são adicionados continuamente.",
   all_faq_h="Sobre nossos jogos grátis online",
   all_q1="Quantos jogos grátis posso jogar aqui?", all_q2="Os jogos funcionam no celular?",
   all_q3="Novos jogos são adicionados regularmente?",
   all_a1="Esta página lista todo o catálogo, que cresce a cada novo jogo publicado. Use as categorias ou a busca para encontrar um favorito rapidamente.",
   all_a2="Sim — cada jogo é feito primeiro para celular, com controles de toque e tela cheia, e também funciona muito bem em tablet e computador.",
   all_a3="Sim. Publicamos novos jogos de navegador grátis regularmente em todas as categorias, então volte sempre para descobrir novidades."),
}
for _l in LANGS:
    UI[_l].update(ALL_GAMES_UI[_l])

# ------------------------------------------------------------- helpers ----
def esc(s):
    return html.escape(s, quote=True)

def cat_games(cat):
    return [g for g in GAMES if cat in g[2]]

def home_dir(lang):
    return "" if lang == "en" else lang + "/"

def game_dir(lang, slug):
    return home_dir(lang) + "games/" + slug + "/"

def cat_dir(lang, cat):
    return home_dir(lang) + "categories/" + cat + "/"

def all_games_dir(lang):
    return home_dir(lang) + "all-games/"

def legal_path(lang, page):
    return home_dir(lang) + page + ".html"

def rel(from_dir, target):
    """Relative href from a page directory (root-relative, '' = root) to a
    root-relative target path (dir targets end with '/')."""
    if target == "" or target.endswith("/"):
        r = os.path.relpath(target.rstrip("/") or ".", from_dir.rstrip("/") or ".")
        return "./" if r == "." else r + "/"
    return os.path.relpath(target, from_dir.rstrip("/") or ".")

def favicon_links(from_dir):
    """Full favicon set (owner 2026-12-11): root .ico for Google/browsers
    that probe /favicon.ico, PNG 16/32/48, apple-touch 180."""
    return ('<link rel="icon" href="%s" sizes="48x48">\n'
            '<link rel="icon" href="%s" sizes="32x32" type="image/png">\n'
            '<link rel="icon" href="%s" sizes="16x16" type="image/png">\n'
            '<link rel="apple-touch-icon" href="%s">\n'
            % (rel(from_dir, "favicon.ico"),
               rel(from_dir, "assets/images/ui/favicon-32.png"),
               rel(from_dir, "assets/images/ui/favicon-16.png"),
               rel(from_dir, "assets/images/ui/apple-touch-icon.png")))

def ensure_favicon(s, from_dir):
    s = re.sub(r'<link rel="(?:icon|apple-touch-icon)"[^>]*>\n?', "", s)
    if "</head>" not in s:
        return s
    return s.replace("</head>", favicon_links(from_dir) + "</head>", 1)

def thumb(slug):
    return THUMB_OVERRIDE.get(slug, "assets/images/%s/thumbnail.webp" % slug)

def thumb_url(slug, from_dir):
    if slug in THUMB_OVERRIDE:
        return MEDIA_BASE + "/" + thumb(slug)
    if slug in LOCAL_THUMB_GAMES:
        return rel(from_dir, thumb(slug))
    return MEDIA_BASE + "/" + thumb(slug)

def thumb_variant_url(slug, from_dir, variant):
    """480w card / 960w hero WebP variants on R2 (PageSpeed 2026-12-13:
    originals are 1280w ~123KB median shown at ~180px; card median 33.6KB).
    Variants sit beside the original as thumbnail-card/-hero.webp."""
    path = thumb(slug)
    vpath = re.sub(r"thumbnail(?:-v\d+)?\.webp$",
                   "thumbnail-%s.webp" % variant, path)
    if slug == "sky-petal-roll": vpath = vpath.replace(".webp", "-v3.webp")
    return MEDIA_BASE + "/" + vpath

def stars_html(slug):
    # Real player ratings only (owner 2026-12-13): hidden placeholder,
    # portal.js fills it from the counters worker once ratings exist.
    # No editorial/fake stars.
    return '<span class="stars" data-rating="%s" hidden></span>' % slug

RATE_LABELS = {
    "en": ("Rate this game", "No ratings yet — be the first to rate it"),
    "ar": ("قيّم هذه اللعبة", "لا توجد تقييمات بعد — كن أول من يقيّم هذه اللعبة"),
    "fr": ("Notez ce jeu", "Aucune note pour le moment — soyez le premier à noter ce jeu"),
    "es": ("Valora este juego", "Aún no hay valoraciones — sé el primero en valorar este juego"),
    "pt": ("Avalie este jogo", "Ainda sem avaliações — seja o primeiro a avaliar este jogo"),
}

def rate_box_html(lang, slug):
    h, none = RATE_LABELS.get(lang, RATE_LABELS["en"])
    btns = "".join(
        '<button type="button" class="rate-star" data-stars="%d" aria-label="%d">★</button>' % (i, i)
        for i in range(1, 6))
    return ('<div class="rate-box" data-rate-box="%s"><h2>%s</h2>'
            '<div class="rate-stars" role="radiogroup" aria-label="%s">%s</div>'
            '<p class="rate-status" data-rate-status>%s</p></div>') % (slug, h, h, btns, none)

def card(g, lang, from_dir, lazy=True):
    slug, title, cats, stars, is_new, tags, desc = g
    href = rel(from_dir, game_dir(lang, slug))
    img = thumb_url(slug, from_dir)
    ribbon = ('<span class="ribbon">%s</span>' % esc(UI[lang]["new_ribbon"])) if is_new else ""
    return (
        '<article class="card" data-tags="%s" data-game="%s">'
        '<a class="thumb" href="%s"><picture><source type="image/avif" '
        'srcset="%s 336w" sizes="(max-width:640px) 45vw, 220px">'
        '<img src="%s" srcset="%s 336w, %s 480w, %s 1280w" '
        'sizes="(max-width:640px) 45vw, 220px" alt="%s" width="480" height="270" '
        'decoding="async"%s></picture>%s</a>'
        '<div class="card-body"><h3><a href="%s">%s</a></h3>%s<p>%s</p>'
        '<span class="card-meta"><span class="cat-tag">%s</span>'
        '<span class="plays" data-plays="game-%s" hidden>'
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>'
        '<b class="plays-n"></b><span>%s</span></span></span></div></article>'
    ) % (esc(" ".join(tags[lang]).lower()), slug, href,
         re.sub(r"\.webp$", ".avif",
                thumb_variant_url(slug, from_dir, "card-336")),
         thumb_variant_url(slug, from_dir, "card-336b"),
         thumb_variant_url(slug, from_dir, "card-336b"),
         thumb_variant_url(slug, from_dir, "card"), img,
         esc("%s — %s" % (title, desc[lang])), ' loading="lazy" fetchpriority="low"' if lazy else ' fetchpriority="high"',
         ribbon, href, esc(title), stars_html(slug), esc(desc[lang]),
         esc(CATS[cats[0]][2][lang]), slug, esc(UI[lang]["plays"]))

CAT_ICON_FILE = {"match-3": "cat-match3", "hidden-object": "cat-hidden", "word": "cat-word"}
def icon(slug, color):
    f = CAT_ICON_FILE.get(slug, "cat-" + slug)
    return ('<span class="cat-ico" style="--ico:%s"><img src="%s/assets/images/ui/%s-112.webp" '
            'srcset="%s/assets/images/ui/%s-112.webp 112w, %s/assets/images/ui/%s-160.webp 160w" '
            'sizes="56px" alt="" width="96" height="96" loading="lazy" decoding="async" fetchpriority="low"></span>') % (color, MEDIA_BASE, f, MEDIA_BASE, f, MEDIA_BASE, f)

# Real generated PNG icons (owner order 2026-12-11) for the three
# non-category drawer/section entries, same style as category icons, on R2.
SECTION_ICONS = {"new_games": ("icon-new-games", "#ffd94d"),
                 "most_played": ("icon-most-played", "#fb7185"),
                 "all_games": ("icon-all-games", "#22d3ee"),
                 "articles": ("icon-articles", "#a78bfa"),
                 "apps_store": ("icon-apps-store", "#22c55e")}
def section_icon(key):
    f, color = SECTION_ICONS[key]
    return ('<span class="cat-ico" style="--ico:%s"><img src="%s/assets/images/ui/%s-112.webp" '
            'srcset="%s/assets/images/ui/%s-112.webp 112w, %s/assets/images/ui/%s-160.webp 160w" '
            'sizes="56px" alt="" width="96" height="96" loading="lazy" decoding="async" fetchpriority="low"></span>') % (color, MEDIA_BASE, f, MEDIA_BASE, f, MEDIA_BASE, f)
def section_icon_img(key, cls="sec-ico"):
    f, _ = SECTION_ICONS[key]
    return ('<img class="%s" src="%s/assets/images/ui/%s-112.webp" '
            'srcset="%s/assets/images/ui/%s-112.webp 112w, %s/assets/images/ui/%s-160.webp 160w" '
            'sizes="56px" alt="" width="96" height="96" loading="lazy" decoding="async" fetchpriority="low">') % (cls, MEDIA_BASE, f, MEDIA_BASE, f, MEDIA_BASE, f)

APPS_STORE_URL = "https://apps.goplaynova.com"
APPS_PROMO = {
 "en": dict(title="Free Open-Source Apps & Games Store", desc="Discover free and open-source apps and games, plus famous apps through their official links — no APK files, just safe official sources.", btn="Visit the store", drawer="Apps Store", alt="Smartphone surrounded by colorful app tiles, a game controller and an open padlock"),
 "ar": dict(title="متجر التطبيقات والألعاب المجانية مفتوحة المصدر", desc="اكتشف تطبيقات وألعابًا مجانية ومفتوحة المصدر، إضافة إلى تطبيقات مشهورة عبر روابطها الرسمية — دون ملفات APK، ومن مصادر رسمية آمنة فقط.", btn="زيارة المتجر", drawer="متجر التطبيقات", alt="هاتف ذكي تحيط به أيقونات تطبيقات ملونة ويد تحكم وقفل مفتوح"),
 "fr": dict(title="Boutique d'applications et de jeux gratuits open source", desc="Découvrez des applications et des jeux gratuits et open source, ainsi que des applications célèbres via leurs liens officiels — sans fichiers APK, uniquement des sources officielles sûres.", btn="Visiter la boutique", drawer="Boutique d'apps", alt="Smartphone entouré de tuiles colorées, une manette de jeu et un cadenas ouvert"),
 "es": dict(title="Tienda de aplicaciones y juegos gratuitos de código abierto", desc="Descubre aplicaciones y juegos gratuitos y de código abierto, además de aplicaciones famosas mediante sus enlaces oficiales: sin archivos APK, solo fuentes oficiales seguras.", btn="Visitar la tienda", drawer="Tienda de apps", alt="Teléfono rodeado de iconos coloridos, un mando de juego y un candado abierto"),
 "pt": dict(title="Loja de aplicativos e jogos grátis de código aberto", desc="Descubra aplicativos e jogos grátis e de código aberto, além de aplicativos famosos pelos seus links oficiais — sem arquivos APK, apenas fontes oficiais seguras.", btn="Visitar a loja", drawer="Loja de apps", alt="Celular cercado por ícones coloridos, um controle de jogo e um cadeado aberto"),
}
# Store capsule (owner 2026-12-17): small animated pill on the homepage
# linking to store.goplaynova.com. Inline CSS, transform-only animation,
# reduced-motion safe — no extra request, no PageSpeed cost.
STORE_CAPSULE = {
 "en": ("", "🛒 Visit our store — buy ready-made games"),
 "ar": ("ar/", "🛒 زوروا متجرنا لشراء ألعاب جاهزة"),
 "fr": ("fr/", "🛒 Visitez notre boutique — achetez des jeux prêts à l’emploi"),
 "es": ("es/", "🛒 Visita nuestra tienda: compra juegos listos para usar"),
 "pt": ("pt/", "🛒 Visite nossa loja — compre jogos prontos"),
}
def store_capsule(lang):
    path, txt = STORE_CAPSULE[lang]
    return ("<style>.gpn-store-cap-wrap{text-align:center;margin:14px auto 4px}"
      ".gpn-store-cap{position:relative;display:inline-flex;align-items:center;gap:8px;overflow:hidden;"
      "padding:11px 22px;border-radius:999px;background:linear-gradient(135deg,#be123c,#f43f5e 55%%,#ffb703);"
      "color:#fff;font-weight:900;font-size:15px;line-height:1.25;text-decoration:none;"
      "box-shadow:0 10px 24px rgba(190,18,60,.35),inset 0 1px 0 rgba(255,255,255,.55);"
      "animation:gpnStorePulse 2.2s ease-in-out infinite;will-change:transform}"
      ".gpn-store-cap::after{content:'';position:absolute;inset:0;background:linear-gradient(115deg,transparent 30%%,rgba(255,255,255,.45) 48%%,transparent 62%%);transform:translateX(-120%%);animation:gpnStoreShine 2.8s ease-in-out infinite;pointer-events:none}"
      ".gpn-store-cap:hover{transform:translateY(-2px) scale(1.03)}"
      ".gpn-store-cap:focus-visible{outline:3px solid #ffb703;outline-offset:3px}"
      "@keyframes gpnStorePulse{0%%,100%%{transform:scale(1)}50%%{transform:scale(1.045)}}"
      "@keyframes gpnStoreShine{0%%,55%%{transform:translateX(-120%%)}85%%,100%%{transform:translateX(120%%)}}"
      "@media(prefers-reduced-motion:reduce){.gpn-store-cap,.gpn-store-cap::after{animation:none}}</style>"
      '<div class="gpn-store-cap-wrap"><a class="gpn-store-cap" rel="noopener" '
      'href="https://store.goplaynova.com/%s">%s</a></div>' % (path, esc(txt)))

def apps_promo_card(lang):
    t = APPS_PROMO[lang]
    return ('<section class="apps-promo" data-section="apps-store">'
      '<a class="apps-promo-art" href="%s" aria-label="%s">'
      '<img src="%s/assets/images/ui/apps-store-promo-768.webp" '
      'srcset="%s/assets/images/ui/apps-store-promo-480.webp 480w, %s/assets/images/ui/apps-store-promo-768.webp 768w, %s/assets/images/ui/apps-store-promo-1100.webp 1100w" '
      'sizes="(max-width:640px) calc(100vw - 32px), 460px" alt="%s" width="1100" height="619" loading="lazy" decoding="async" fetchpriority="low"></a>'
      '<div class="apps-promo-body"><h2>%s</h2><p>%s</p>'
      '<a class="apps-promo-btn" href="%s">%s</a></div></section>'
      % (APPS_STORE_URL, esc(t["btn"]), MEDIA_BASE, MEDIA_BASE, MEDIA_BASE, MEDIA_BASE,
         esc(t["alt"]), esc(t["title"]), esc(t["desc"]), APPS_STORE_URL, esc(t["btn"])))

def articles_dir(lang):
    return home_dir(lang) + "articles/"

def article_dir(lang, slug):
    return articles_dir(lang) + slug + "/"

def article_hero(art):
    return MEDIA_BASE + "/assets/images/articles/" + art["hero"]

def article_inline(art):
    return MEDIA_BASE + "/assets/images/articles/" + art["inline"]

def article_variant(url, variant):
    """480w card / 960w hero article variants on R2 (PageSpeed 2026-12-13)."""
    return re.sub(r"\.webp$", "-%s.webp" % variant, url)

def validate_article_images(art):
    """Owner rule 2026-12-11: every NEW article has exactly two images —
    two real, or one real + one AI-generated, never two generated.
    Legacy articles without an inline image stay valid/unchanged."""
    kinds = {k: art.get(k) for k in ("hero_kind", "inline_kind")}
    for name, kind in kinds.items():
        if kind is not None and kind not in ("real", "generated"):
            raise ValueError("%s: %s must be 'real' or 'generated', got %r"
                             % (art.get("slug", "?"), name, kind))
    if not art.get("inline"):
        return
    if not kinds["hero_kind"] or not kinds["inline_kind"]:
        raise ValueError("%s: inline image requires hero_kind and inline_kind"
                         % art.get("slug", "?"))
    if kinds["hero_kind"] == kinds["inline_kind"] == "generated":
        raise ValueError("%s: two AI-generated images are forbidden; use "
                         "real+real or real+generated" % art.get("slug", "?"))
    alt = art.get("inline_alt") or {}
    missing = [l for l in LANGS if not str(alt.get(l, "")).strip()]
    if missing:
        raise ValueError("%s: inline_alt missing for %s"
                         % (art.get("slug", "?"), ", ".join(missing)))

def views_html(slug, lang):
    """Real view count placeholder; filled by views JS, hidden on failure.
    Never seeded with a fake number."""
    return ('<span class="views" data-views="%s" hidden>'
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5c5 0 9.3 3 11 7-1.7 4-6 7-11 7S2.7 16 1 12c1.7-4 6-7 11-7zm0 2C8.2 7 4.8 9 3.2 12 4.8 15 8.2 17 12 17s7.2-2 8.8-5C19.2 9 15.8 7 12 7zm0 1.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z" fill="currentColor"/></svg>'
            '<b class="views-n"></b><span>%s</span></span>') % (slug, esc(UI[lang]["views"]))

def article_card(art, lang, from_dir):
    """BIG article card (owner spec): near hero-card size, much bigger than
    game cards; hero image prominent, title + excerpt + date + views."""
    t = art["i18n"][lang]
    href = rel(from_dir, article_dir(lang, art["slug"]))
    return (
        '<article class="art-card">'
        '<a class="art-thumb" href="%s"><img src="%s" srcset="%s 480w, %s 640w, %s 960w, %s 1280w" '
        'sizes="(max-width:640px) 86vw, 560px" alt="%s" width="960" height="540" '
        'loading="lazy" decoding="async" fetchpriority="low"></a>'
        '<div class="art-body"><time datetime="%s">%s</time>'
        '<h3><a href="%s">%s</a></h3><p>%s</p>'
        '<div class="art-meta">%s<a class="art-read" href="%s">%s</a></div>'
        '</div></article>'
    ) % (href, article_variant(article_hero(art), "card-640"),
         article_variant(article_hero(art), "card"),
         article_variant(article_hero(art), "card-640"),
         article_variant(article_hero(art), "hero"), article_hero(art),
         esc(t["title"]), art["date"], art["date"],
         href, esc(t["title"]), esc(t["excerpt"]),
         views_html(art["slug"], lang), href, esc(UI[lang]["read_article"]))

def views_script():
    return """<script>(function(){var els=document.querySelectorAll('[data-views]');if(!els.length)return;
var slugs=[];els.forEach(function(e){if(slugs.indexOf(e.dataset.views)<0)slugs.push(e.dataset.views);});
function fmt(n){try{return new Intl.NumberFormat(document.documentElement.lang).format(n);}catch(e){return String(n);}}
function show(map){els.forEach(function(e){var n=map[e.dataset.views];if(typeof n==='number'){e.querySelector('.views-n').textContent=fmt(n);e.hidden=false;}});}
var get=(window.__gpnCounts&&window.__gpnCounts.fetch)||function(sl){return fetch('%s/counts?slugs='+encodeURIComponent(sl.join(','))).then(function(r){if(!r.ok)throw 0;return r.json();});};get(slugs).then(show).catch(function(){});
var hit=document.body&&document.body.dataset.hitArticle;
if(hit){try{if(!sessionStorage.getItem('gpn-view-'+hit)){sessionStorage.setItem('gpn-view-'+hit,'1');
fetch('%s/hit',{method:'POST',keepalive:true,priority:'low',headers:{'Content-Type':'application/json'},body:JSON.stringify({slug:hit})})
.then(function(r){return r.json();}).then(function(d){var m={};m[d.slug]=d.views;show(m);}).catch(function(){});}}catch(e){}}
})();</script>""" % (VIEWS_API, VIEWS_API)

def search_index_json(lang):
    """PageSpeed iter6: one shared JSON per language instead of inlining
    33-47KB of index into every portal page. Entries carry no href;
    portal.js builds it from the slug + page language. Written to
    assets/search-index-{lang}.json by main(); chrome() references it
    with a content-hash query so catalogue changes bust the cache."""
    entries = []
    for g in GAMES:
        slug, title, cats, stars, is_new, tags, desc = g
        entries.append({
            "t": title,
            "i": thumb_variant_url(slug, "", "card-160"),
            "k": (title + " " + " ".join(CATS[c][2][lang] for c in cats) + " " +
                  " ".join(tags[lang]) + " " + slug.replace("-", " ")).lower(),
            "c": CATS[cats[0]][2][lang],
            "s": slug, "d": desc[lang], "n": 1 if is_new else 0,
        })
    return json.dumps(entries, ensure_ascii=False, separators=(",", ":"))

_SEARCH_INDEX_CACHE = {}
def search_index_ref(lang, from_dir):
    if lang not in _SEARCH_INDEX_CACHE:
        body = search_index_json(lang)
        _SEARCH_INDEX_CACHE[lang] = (
            body, hashlib.sha256(body.encode("utf-8")).hexdigest()[:8])
    return (rel(from_dir, "assets/search-index-%s.json" % lang)
            + "?v=" + _SEARCH_INDEX_CACHE[lang][1])

def write_search_indexes():
    for lang in LANGS:
        search_index_ref(lang, "")
        write("assets/search-index-%s.json" % lang,
              _SEARCH_INDEX_CACHE[lang][0])

def chrome(lang, from_dir, equiv):
    """Header + drawer + search. equiv: {lang: root-relative path of this page}."""
    ui = UI[lang]
    home = rel(from_dir, home_dir(lang))
    lang_names = LANG_NAMES[lang]
    lang_pop = "".join(
        '<a href="%s" hreflang="%s"%s>%s<span>%s</span>%s</a>'
        % (rel(from_dir, equiv[l]), l,
           ' aria-current="true"' if l == lang else "", FLAGS[l], lang_names[l],
           '<span class="tick" aria-hidden="true">✓</span>' if l == lang else "")
        for l in LANGS)
    drawer_cats = "".join(
        '<a class="drawer-link" href="%s">%s<span>%s</span><span class="count">%d</span></a>'
        % (rel(from_dir, cat_dir(lang, c)), icon(c, CATS[c][0]),
           esc(CATS[c][2][lang]), len(cat_games(c)))
        for c in sorted(CAT_ORDER, key=lambda c: -len(CATS[c][2][lang])))
    legal = "".join('<a class="drawer-link plain" href="%s">%s</a>'
                    % (rel(from_dir, legal_path(lang, p)), esc(ui[p])) for p in sorted(LEGAL_PAGES, key=lambda p: -len(ui[p])))
    langs = "".join('<a class="drawer-link plain%s" href="%s" hreflang="%s">%s<span>%s</span></a>'
                    % (" active" if l == lang else "", rel(from_dir, equiv[l]), l,
                       FLAGS[l], LANG_NAMES[lang][l]) for l in sorted(LANGS, key=lambda l: -len(LANG_NAMES[lang][l])))
    return f"""<header class="site-header">
  <div class="header-in">
    <button class="icon-btn" id="menuBtn" type="button" aria-label="{esc(ui['menu'])}" aria-expanded="false" aria-controls="drawer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18v2H3zm0 5h18v2H3zm0 5h18v2H3z" fill="currentColor"/></svg></button>
    <a class="brand" href="{home}"><img src="{rel(from_dir, 'assets/images/ui/logo-96.webp')}" alt="GoPlayNova logo" width="34" height="34"><span class="logo">GoPlayNova</span></a>
    <div class="header-actions">
      <button class="icon-btn" id="searchBtn" type="button" aria-label="{esc(ui['search_label'])}" aria-expanded="false" aria-controls="searchBar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 2a8 8 0 1 0 4.9 14.3l5 5 1.4-1.4-5-5A8 8 0 0 0 10 2zm0 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12z" fill="currentColor"/></svg></button>
      <button class="icon-btn" id="themeBtn" type="button" aria-label="Light mode" title="Light mode">☀️</button>
      <span class="lang-wrap"><button class="icon-btn" id="langBtn" type="button" aria-label="{esc(ui['lang_aria'])}" aria-haspopup="true" aria-expanded="false" aria-controls="langPop"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm7.9 6h-3.2a15.6 15.6 0 0 0-1.5-3.4A8 8 0 0 1 19.9 8zM12 4.1c.9 1.1 1.7 2.5 2.2 3.9H9.8c.5-1.4 1.3-2.8 2.2-3.9zM4.1 8a8 8 0 0 1 4.7-3.4A15.6 15.6 0 0 0 7.3 8H4.1zm-.1 2h2.9a16.7 16.7 0 0 0 0 4H4a8 8 0 0 1 0-4zm.1 6h3.2c.3 1.2.8 2.4 1.5 3.4A8 8 0 0 1 4.1 16zm7.9 3.9c-.9-1.1-1.7-2.5-2.2-3.9h4.4c-.5 1.4-1.3 2.8-2.2 3.9zm2.5-5.9H9.5a14.8 14.8 0 0 1 0-4h5a14.8 14.8 0 0 1 0 4zm.7 5.4c.7-1 1.2-2.2 1.5-3.4h3.2a8 8 0 0 1-4.7 3.4zm1.5-5.4a16.7 16.7 0 0 0 0-4h2.9a8 8 0 0 1 0 4h-2.9z" fill="currentColor"/></svg></button><span class="lang-pop" id="langPop" role="menu" aria-label="{esc(ui['languages'])}" hidden>{lang_pop}</span></span>
    </div>
  </div>
  <div class="search-bar" id="searchBar" hidden>
    <div class="search-in">
      <input type="search" id="searchInput" placeholder="{esc(ui['search_ph'])}" aria-label="{esc(ui['search_label'])}" autocomplete="off">
      <div class="search-results" id="searchResults" role="listbox" aria-label="{esc(ui['results_for'])}"></div>
    </div>
  </div>
</header>
<div class="scrim" id="scrim" hidden></div>
<aside class="drawer" id="drawer" aria-label="{esc(ui['menu'])}">
  <div class="drawer-head">
    <a class="brand" href="{home}"><img src="{rel(from_dir, 'assets/images/ui/logo-96.webp')}" alt="" width="32" height="32"><span class="logo">GoPlayNova</span></a>
    <button class="icon-btn" id="drawerClose" type="button" aria-label="{esc(ui['close'])}">✕</button>
  </div>
  <nav class="drawer-nav">
    <a class="drawer-link" href="{home}#new-games">{section_icon('new_games')}<span>{esc(ui['new_games'])}</span></a>
    <a class="drawer-link" href="{home}#most-played">{section_icon('most_played')}<span>{esc(ui['most_played'])}</span></a>
    <a class="drawer-link" href="{rel(from_dir, all_games_dir(lang))}">{section_icon('all_games')}<span>{esc(ui['all_games'])}</span><span class="count">{len(GAMES)}</span></a>
    <a class="drawer-link" href="{rel(from_dir, articles_dir(lang))}">{section_icon('articles')}<span>{esc(ui['articles'])}</span><span class="count">{len(ARTICLES)}</span></a>
    <a class="drawer-link" href="{APPS_STORE_URL}">{section_icon('apps_store')}<span>{esc(APPS_PROMO[lang]['drawer'])}</span></a>
    <div class="drawer-head-row"><span class="orn" aria-hidden="true"></span><p class="drawer-head-title">{esc(ui['categories'])}</p><span class="orn" aria-hidden="true"></span></div>
    {drawer_cats}
    <div class="drawer-head-row"><span class="orn" aria-hidden="true"></span><p class="drawer-head-title">{esc(ui['legal'])}</p><span class="orn" aria-hidden="true"></span></div>
    {legal}
    <div class="drawer-head-row"><span class="orn" aria-hidden="true"></span><p class="drawer-head-title">{esc(ui['languages'])}</p><span class="orn" aria-hidden="true"></span></div>
    {langs}
  </nav>
  <div class="play-stats play-stats-drawer" data-play-stats hidden></div>
  <p class="drawer-foot">{esc(ui['rights'])}</p>
</aside>
<script type="application/json" id="gpn-search-index" data-src="{search_index_ref(lang, from_dir)}"></script>"""

def social_card(lang):
    """Footer social card. Hidden while SOCIAL_LINKS are empty (no dead
    links); filling a URL activates that icon on the next generator run."""
    ui = UI[lang]
    active = [(k, SOCIAL_LINKS[k]) for k in SOCIAL_META if SOCIAL_LINKS.get(k)]
    btns = []
    for key, (name, color, path) in SOCIAL_META.items():
        svg = ('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="%s" fill="currentColor"/></svg>' % path)
        url = SOCIAL_LINKS.get(key, "")
        if url:
            btns.append('<a class="social-btn" style="--brand:%s" href="%s" target="_blank" '
                        'rel="noopener" aria-label="%s">%s</a>' % (color, esc(url), name, svg))
        else:
            btns.append('<span class="social-btn" style="--brand:%s" aria-hidden="true">%s</span>'
                        % (color, svg))
    ld = ""
    if active:
        ld = ('<script type="application/ld+json">%s</script>' % json.dumps(
            {"@context": "https://schema.org", "@type": "Organization",
             "name": "GoPlayNova", "url": BASE + "/",
             "sameAs": [u for _, u in active]}, ensure_ascii=False))
    return ('<div class="social-card"%s><div class="social-in">'
            '<h4>%s</h4><div class="social-btns">%s</div></div></div>%s'
            % ("" if active else " hidden", esc(ui["follow_us"]), "".join(btns), ld))

def footer(lang, from_dir, social=True):
    ui = UI[lang]
    home = rel(from_dir, home_dir(lang))
    cat_links = [(ui['most_played'], home + "#most-played"), (ui['all_games'], rel(from_dir, all_games_dir(lang))),
                 (ui['articles'], rel(from_dir, articles_dir(lang)))] + \
        [(CATS[c][2][lang], rel(from_dir, cat_dir(lang, c))) for c in CAT_ORDER]
    cat_links.sort(key=lambda x: -len(x[0]))
    cats = "".join('<li><a href="%s">%s</a></li>' % (href, esc(label)) for label, href in cat_links)
    legal = "".join('<li><a href="%s">%s</a></li>' % (rel(from_dir, legal_path(lang, p)), esc(ui[p]))
                    for p in sorted(LEGAL_PAGES, key=lambda p: -len(ui[p])))
    legal += '<li><a href="%s">%s</a></li>' % (store_url(lang), esc(STORE_LABEL[lang]))
    langs = "".join('<li><a class="foot-lang" href="%s" hreflang="%s">%s<span>%s</span></a></li>' % (rel(from_dir, home_dir(l)), l,
                    FLAGS[l], LANG_NAMES[lang][l])
                    for l in sorted(LANGS, key=lambda l: -len(LANG_NAMES[lang][l])))
    return f"""<footer class="site-footer">
  <div class="footer-in">
    <div>
      <div class="footer-brand"><img src="{rel(from_dir, 'assets/images/ui/logo-96.webp')}" alt="GoPlayNova logo" width="34" height="34"><span class="logo">GoPlayNova</span></div>
      <p class="footer-about">{esc(ui['footer_about'])}</p>
    </div>
    <nav aria-label="{esc(ui['categories'])}"><p class="footer-title">{esc(ui['categories'])}</p><ul>
{cats}</ul></nav>
    <nav aria-label="{esc(ui['legal'])}"><p class="footer-title">{esc(ui['legal'])}</p><ul>{legal}</ul></nav>
    <nav aria-label="{esc(ui['languages'])}"><p class="footer-title">{esc(ui['languages'])}</p><ul>{langs}</ul></nav>
  </div>
  {social_card(lang) if social else ""}
  <div class="footer-bottom"><span>{esc(ui['rights'])}</span><span>{esc(ui['tagline'])}</span><a class="apps-foot-link" href="{APPS_STORE_URL}">{esc(APPS_PROMO[lang]['drawer'])}</a></div>
</footer>"""

def scripts(from_dir):
    return ('<script defer src="%s"></script>\n<script defer src="%s"></script>'
            % (rel(from_dir, "assets/js/site.js") + SITE_Q, rel(from_dir, "assets/js/portal.js") + JS_Q))

def read(path):
    with open(os.path.join(ROOT, path), encoding="utf-8") as f:
        return f.read()

def write(path, content):
    # Owner 2026-12-12: a stray game card was appended after </html> on the
    # homepages during rapid publishes and rendered below the footer.
    # Never write anything after the closing </html> tag.
    if path.endswith(".html") and "</html>" in content:
        content = content[:content.rfind("</html>") + len("</html>")] + "\n"
    full = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w", encoding="utf-8") as f:
        f.write(content)

# PageSpeed iter4: inline critical CSS on homepages, full sheet async.
# Extracted from style.css at build time (allowlist, source order kept) so
# it can never drift from the real sheet; data-css-v stamps the sheet hash.
_CRITICAL_ALLOW = None
def critical_css():
    global _CRITICAL_ALLOW
    if _CRITICAL_ALLOW is not None:
        return _CRITICAL_ALLOW
    import importlib.util
    spec = importlib.util.spec_from_file_location(
        "extract_critical", os.path.join(ROOT, "tools", "extract_critical.py"))
    mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
    _CRITICAL_ALLOW = mod.extract(read("assets/css/style.css"))
    return _CRITICAL_ALLOW

def head_of(path):
    s = read(path)
    s = s[:s.index("</head>") + len("</head>")]
    # Drop JSON-LD ListItems for deleted games (Traffic Racer, owner 2026-12-11)
    s = re.sub(r"\s*\{\s*\"@type\": \"ListItem\",\s*\"position\": \d+,\s*"
               r"\"url\": \"[^\"]*/games/traffic-racer/\",\s*\"name\": \"[^\"]*\"\s*\},",
               "", s)
    n = [0]
    def _renum(m):
        n[0] += 1
        return '"position": %d,' % n[0]
    s = re.sub(r'"position": \d+,', _renum, s)
    s = ensure_favicon(ensure_ga(version_css(s)), os.path.dirname(path) + ("/" if os.path.dirname(path) else ""))
    if os.path.basename(path) == "index.html" and os.path.dirname(path) in ("", "ar", "fr", "es", "pt"):
        # homepage: critical inline + async full sheet (idempotent)
        s = re.sub(r'<style id="gpn-critical"[^>]*>.*?</style>\n?', "", s, flags=re.S)
        s = re.sub(r'<link rel="preload" href="[^"]*assets/css/style\.css\?v=[A-Za-z0-9]+" as="style">\n?', "", s)
        s = re.sub(r'<link rel="stylesheet" href="([^"]*assets/css/style\.css\?v=[A-Za-z0-9]+)" media="print"[^>]*>\n?', r'<link rel="stylesheet" href="\1">', s)
        s = re.sub(r'<noscript><link rel="stylesheet" href="[^"]*assets/css/style\.css\?v=[A-Za-z0-9]+"></noscript>\n?', "", s)
        def _trio(m):
            href = m.group(1)
            # iter6: no <link rel=preload as=style> — it competed with
            # the LCP hero image; the async sheet fetches on its own.
            return ('<style id="gpn-critical" data-css-v="%s">%s</style>\n'
                    '<link rel="stylesheet" href="%s" media="print" onload="this.media=\'all\'">\n'
                    '<noscript><link rel="stylesheet" href="%s"></noscript>'
                    % (CSS_Q[3:], critical_css(), href, href))
        s = re.sub(r'<link rel="stylesheet" href="([^"]*assets/css/style\.css\?v=[A-Za-z0-9]+)">', _trio, s, count=1)
        # hero preload: first featured-carousel slide only (LCP); the other
        # nine slides stay lazy so they never compete with it.
        _first = featured_games()[0]
        if _first == "subway-sprint":
            _hb = MEDIA_BASE + "/assets/images/subway-sprint/v8/thumbnail-hero-672.avif"
            pre = ('<link rel="preload" as="image" type="image/avif" href="%s" imagesrcset="%s 672w" '
                   'imagesizes="(max-width:640px) calc(100vw - 32px), 1148px" fetchpriority="high">' % (_hb, _hb))
        else:
            _hb = thumb_variant_url(_first, "", "hero-672")
            pre = ('<link rel="preload" as="image" type="image/webp" href="%s" imagesrcset="%s 672w, %s 768w, %s 960w" '
                   'imagesizes="(max-width:640px) calc(100vw - 32px), 1148px" fetchpriority="high">'
                   % (_hb, _hb, thumb_variant_url(_first, "", "hero-768"),
                      thumb_variant_url(_first, "", "hero")))
        s = re.sub(r'<link rel="preload" as="image"[^>]*>\n?', "", s)
        s = s.replace("</head>", pre + "\n</head>", 1)
    return s

def count_label(lang, n):
    return "%d %s" % (n, UI[lang]["game_word"] if n == 1 else UI[lang]["games_word"])

# --------------------------------------------------------------- pages ----
def scroll_row(cards_html, lang):
    """Horizontal row + transparent chevron button at the end edge so new
    players see it scrolls sideways (flips in RTL via CSS logical props)."""
    arrow = ('<button class="row-arrow" type="button" aria-label="%s">'
             '<svg viewBox="0 0 24 24" aria-hidden="true">'
             '<path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" '
             'stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'
             % esc(UI[lang]["scroll_more"]))
    return ('<div class="row-wrap"><div class="row-scroll"><div class="row-track">%s</div></div>%s</div>'
            % (cards_html, arrow))

def more_tile(lang, href):
    return ('<a class="plus-tile" href="%s"><span class="plus-ico">＋</span><span>%s</span></a>'
            % (href, esc(UI[lang]["plus"])))

def section_head(title, extra="", icon_key=None):
    """Centered section title flanked by decorative ornaments (owner order
    2026-12-11), optionally with a real PNG icon beside the title.
    Extra (free badge / game count) sits centered under it."""
    ico = section_icon_img(icon_key) if icon_key else ""
    return ('<div class="section-head"><div class="title-row">'
            '<span class="orn" aria-hidden="true"></span>%s<h2>%s</h2>'
            '<span class="orn" aria-hidden="true"></span></div>%s</div>'
            % (ico, esc(title), extra))

def build_home(lang):
    ui = UI[lang]
    from_dir = home_dir(lang)
    equiv = {l: home_dir(l) for l in LANGS}
    sel = "".join(card(GAME[s], lang, from_dir) for s in SELECTION[:ROW_CAP])
    if len(SELECTION) > ROW_CAP:
        sel += more_tile(lang, rel(from_dir, all_games_dir(lang)))
    flabel, fprev, fnext = FEATURED_LABELS[lang]
    slides = []
    for i, slug in enumerate(featured_games()):
        g = GAME[slug]
        if slug == "subway-sprint":
            pic = ('<picture><source type="image/avif" srcset="%s/assets/images/subway-sprint/v8/thumbnail-hero-672.avif 672w" '
                   'sizes="(max-width:640px) calc(100vw - 32px), 1148px">' % MEDIA_BASE)
            pic_end = "</picture>"
        else:
            pic, pic_end = "", ""
        loading = 'fetchpriority="high"' if i == 0 else 'loading="lazy" fetchpriority="low" decoding="async"'
        slides.append(
            '<article class="hero-slide%s" data-hero-slide data-slug="%s" aria-roledescription="slide" aria-label="%d / 10">'
            '%s<img class="hero-art" src="%s" srcset="%s 672w, %s 768w, %s 960w, %s 1280w" '
            'sizes="(max-width:640px) calc(100vw - 32px), 1148px" alt="%s" width="960" height="540" %s>%s'
            '<div class="hero-shade" aria-hidden="true"></div>'
            '<div class="hero-body"><span class="hero-kicker">★ %s</span>'
            '<h2>%s</h2><p>%s</p>'
            '<div class="hero-row"><a class="hero-play" href="%s">▶ %s</a>%s'
            '<span class="plays" data-plays="game-%s" hidden>'
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>'
            '<b class="plays-n"></b><span>%s</span></span></div></div></article>'
            % (" is-active" if i == 0 else "", slug, i + 1, pic,
               thumb_variant_url(slug, from_dir, "hero-672"),
               thumb_variant_url(slug, from_dir, "hero-672"),
               thumb_variant_url(slug, from_dir, "hero-768"),
               thumb_variant_url(slug, from_dir, "hero"),
               thumb_url(slug, from_dir), esc(g[1]), loading, pic_end,
               esc(flabel), esc(g[1]), esc(g[6][lang]),
               rel(from_dir, game_dir(lang, slug)), esc(ui["play_now"]),
               stars_html(slug), slug, esc(ui["plays"])))
    dots = "".join(
        '<button class="hero-dot%s" type="button" data-hero-dot="%d" aria-label="%s %d"></button>'
        % (" is-active" if i == 0 else "", i, esc(flabel), i + 1) for i in range(len(slides)))
    hero = ('<section class="hero hero-carousel" data-hero-carousel aria-roledescription="carousel" aria-label="%s">'
            '<div class="hero-track">%s</div>'
            '<button class="hero-arrow hero-prev" type="button" data-hero-prev aria-label="%s">'
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'
            '<button class="hero-arrow hero-next" type="button" data-hero-next aria-label="%s">'
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'
            '<div class="hero-dots">%s</div></section>'
            % (esc(flabel), "".join(slides), esc(fprev), esc(fnext), dots))
    blocks = []
    for c in CAT_ORDER:
        games = cat_games(c)
        if not games:
            continue
        collage = "".join('<img src="%s" alt="" width="480" height="270" loading="lazy" decoding="async" fetchpriority="low">' % thumb_variant_url(g[0], from_dir, "card-160")
                          for g in games[:4])
        row = "".join(card(g, lang, from_dir) for g in games[:ROW_CAP])
        plus = more_tile(lang, rel(from_dir, cat_dir(lang, c)))
        blocks.append(f"""<section class="cat-block" data-section="cat:{c}" data-cat="{c}" style="--tint:{CATS[c][0]}">
      <div class="cat-banner">{icon(c, CATS[c][0])}
        <div class="title-row"><span class="orn" aria-hidden="true"></span><h2>{esc(CATS[c][2][lang])}</h2><span class="orn" aria-hidden="true"></span></div>
        <span class="game-count">{count_label(lang, len(games))}</span>
        <div class="collage" aria-hidden="true">{collage}</div>
      </div>
      {scroll_row(row + plus, lang)}
    </section>""")
    new_row = "".join(card(GAME[s], lang, from_dir) for s in NEWEST[:ROW_CAP])
    if len(NEWEST) > ROW_CAP:
        new_row += more_tile(lang, rel(from_dir, all_games_dir(lang)))
    pop_row = "".join(card(GAME[s], lang, from_dir) for s in MOST_PLAYED[:ROW_CAP])
    if len(MOST_PLAYED) > ROW_CAP:
        pop_row += more_tile(lang, rel(from_dir, all_games_dir(lang)))
    all_grid = "".join(card(g, lang, from_dir) for g in latest_games(ALL_GAMES_HOME_CAP))
    body = f"""<body>
{chrome(lang, from_dir, equiv)}
<main class="wrap">
  {hero}
  <div class="all-games-cta"><a class="all-games-btn" href="{rel(from_dir, all_games_dir(lang))}">{section_icon_img('all_games', 'all-games-ico')}<span>{esc(ui['all_games'])}</span><span class="all-games-count">{len(GAMES)}</span></a></div>
  {store_capsule(lang)}
  {apps_promo_card(lang)}
  <section class="section selection" data-section="selection">
    {section_head(ui['selection'], '<span class="free-badge">' + esc(ui['free_badge']) + '</span>')}
    {scroll_row(sel, lang)}
  </section>
  {''.join(blocks)}
  <div class="promo-tiles" data-section="promo">
    <a class="promo-tile promo-new" href="#new-games">{section_icon_img('new_games', 'promo-ico')}{esc(ui['new_games'])}</a>
    <a class="promo-tile promo-pop" href="#most-played">{section_icon_img('most_played', 'promo-ico')}{esc(ui['most_played'])}</a>
  </div>
  <section class="section" id="new-games" data-section="new">
    {section_head(ui['new_games'], icon_key='new_games')}
    {scroll_row(new_row, lang)}
  </section>
  <section class="section" id="most-played" data-section="most">
    {section_head(ui['most_played'], icon_key='most_played')}
    <div class="play-stats" data-play-stats hidden></div>
    {scroll_row(pop_row, lang)}
  </section>
  <section class="section" id="articles" data-section="articles">
    {section_head(ui['articles'], icon_key='articles')}
    {scroll_row(''.join(article_card(a, lang, from_dir) for a in ARTICLES[:10]) + '<a class="art-more" href="' + rel(from_dir, articles_dir(lang)) + '">' + section_icon_img('articles', 'art-more-ico') + '<span>' + esc(ui['discover_more']) + '</span></a>', lang)}
  </section>
  <section class="section" id="all-games" data-section="all">
    {section_head(ui['all_games'], '<span class="game-count">' + count_label(lang, len(GAMES)) + '</span>', icon_key='all_games')}
    <div class="grid">{all_grid}</div>
    <div class="all-games-cta"><a class="all-games-btn" href="{rel(from_dir, all_games_dir(lang))}">{section_icon_img('all_games', 'all-games-ico')}<span>{esc(ui['discover_all'])}</span><span class="all-games-count">{len(GAMES)}</span></a></div>
  </section>
  <section class="seo-card">
    <h1>{esc(ui['seo_h1'])}</h1>
    <p>{esc(ui['seo_p1'])}</p>
    <div class="seo-more" id="seoMore" hidden><p>{esc(ui['seo_p2'])}</p><p>{esc(ui['seo_p3'])}</p></div>
    <button class="read-more" id="seoToggle" type="button" aria-expanded="false"
      data-more="{esc(ui['read_more'])}" data-less="{esc(ui['read_less'])}">{esc(ui['read_more'])}</button>
  </section>
</main>
{footer(lang, from_dir)}
{scripts(from_dir)}
{views_script()}
</body>
</html>
"""
    write(from_dir + "index.html", refresh_hreflang(head_of(from_dir + "index.html"), equiv) + "\n" + body)

def build_category(lang, cat):
    ui = UI[lang]
    tint, path, names, descs = CATS[cat]
    from_dir = cat_dir(lang, cat)
    equiv = {l: cat_dir(l, cat) for l in LANGS}
    games = cat_games(cat)
    title = ui["cat_title"].format(cat=names[lang])
    desc = ui["cat_desc"].format(cat=names[lang], desc=descs[lang])
    url = "%s/%s" % (BASE, from_dir)
    hreflang = "".join('<link rel="alternate" hreflang="%s" href="%s/%s">\n' % (l, BASE, equiv[l])
                       for l in LANGS)
    hreflang += '<link rel="alternate" hreflang="x-default" href="%s/%s">\n' % (BASE, equiv["en"])
    items = [{"@type": "ListItem", "position": i + 1,
              "url": "%s/%s" % (BASE, game_dir(lang, g[0])), "name": g[1]}
             for i, g in enumerate(games)]
    ld = json.dumps({"@context": "https://schema.org", "@type": "CollectionPage",
                     "name": title, "description": desc, "url": url, "inLanguage": lang,
                     "mainEntity": {"@type": "ItemList", "itemListElement": items}},
                    ensure_ascii=False)
    og_img = (MEDIA_BASE + "/" + thumb(games[0][0])) if games else \
             MEDIA_BASE + "/assets/images/ui/" + CAT_ICON_FILE.get(cat, "cat-" + cat) + ".png"
    head = f"""<!DOCTYPE html>
<html lang="{lang}"{' dir="rtl"' if ui['dir'] == 'rtl' else ''}>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="{url}">
{hreflang}<meta property="og:type" content="website">
<meta property="og:site_name" content="GoPlayNova">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{og_img}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(title)}">
<meta name="twitter:description" content="{esc(desc)}">
<meta name="twitter:image" content="{og_img}">
{favicon_links(from_dir)}
<script>(function(){{try{{if(localStorage.getItem('gpn-theme')==='light')document.documentElement.setAttribute('data-theme','light');}}catch(e){{}}}})();</script>
{RESOURCE_HINTS}<link rel="stylesheet" href="{rel(from_dir, 'assets/css/style.css')}{CSS_Q}">
<script type="application/ld+json">{ld}</script>
<link rel="manifest" href="{rel(from_dir, 'manifest.json')}">
<meta name="theme-color" content="#0b1026">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
{GA_SNIPPET}</head>"""
    collage = "".join('<img src="%s" alt="" width="480" height="270" loading="lazy" decoding="async" fetchpriority="low">' % thumb_variant_url(g[0], from_dir, "card-160")
                      for g in games[:4])
    tags = []
    for g in games:
        for t in g[5][lang]:
            if t not in tags:
                tags.append(t)
    chips = "".join('<button class="chip" type="button" data-filter="%s">%s</button>'
                    % (esc(t.lower()), esc(t)) for t in tags[:10])
    grid = "".join(card(g, lang, from_dir, lazy=i >= 4) for i, g in enumerate(games))
    faq = "".join("<h3>%s</h3><p>%s</p>" % (esc(q), esc(a)) for q, a in [
        (ui["faq_q1"].format(cat=names[lang]), descs[lang]),
        (ui["faq_q2"], ui["faq_a2"]), (ui["faq_q3"], ui["faq_a3"]), (ui["faq_q4"], ui["faq_a4"])])
    body = f"""<body>
{chrome(lang, from_dir, equiv)}
<main class="wrap">
  <section class="cat-hero" style="--tint:{tint}">
    {icon(cat, tint)}
    <div class="title-row"><span class="orn" aria-hidden="true"></span><h1>{esc(names[lang])}</h1><span class="orn" aria-hidden="true"></span></div>
    <p class="cat-hero-desc">{esc(descs[lang])}</p>
    <span class="game-count">{count_label(lang, len(games))}</span>
    <div class="collage" aria-hidden="true">{collage}</div>
  </section>
  <div class="chips chips-scroll" id="tagChips">{chips}</div>
  <section class="section"><h2 class="sr-only">{esc(names[lang])}</h2><div class="grid" id="catGrid">{grid}</div></section>
  <section class="seo-card"><h2>{esc(ui['faq_h'].format(cat=names[lang]))}</h2>{faq}</section>
</main>
{footer(lang, from_dir)}
{scripts(from_dir)}
</body>
</html>
"""
    write(from_dir + "index.html", head + "\n" + body)

# Extra rich description / how-to-play paragraphs (owner audit 2026-12-13:
# every game page must carry a rich unique professional description +
# explicit how-to-play + FAQ below the stage in all 5 languages).
# Data lives in tools/extra_desc.json so regen always keeps it.
try:
    with open(os.path.join(ROOT, "tools", "extra_desc.json"), encoding="utf-8") as _f:
        EXTRA_DESC = json.load(_f)
except Exception:
    EXTRA_DESC = {}
HOWTO_H = {"en": "How to play", "ar": "طريقة اللعب", "fr": "Comment jouer",
           "es": "Cómo jugar", "pt": "Como jogar"}

def extra_desc_block(lang, slug):
    txt = EXTRA_DESC.get(slug, {}).get(lang)
    if not txt:
        return ""
    return ('<!--gpn-extra-desc--><h2>%s</h2><p>%s</p><!--/gpn-extra-desc-->'
            % (esc(HOWTO_H[lang]), esc(txt)))

# SEO expansion + internal/external links (owner order 2026-12-14: every
# game description 600-800 words/lang to help indexing; natural internal
# links to category + related games inside the text; external block to the
# open-source apps store). Expansion copy lives in tools/seo_expand.json
# {slug: {lang: [[heading, para, ...], ...]}} so regen always keeps it.
try:
    with open(os.path.join(ROOT, "tools", "seo_expand.json"), encoding="utf-8") as _f:
        SEO_EXPAND = json.load(_f)
except Exception:
    SEO_EXPAND = {}

def seo_expand_block(lang, slug):
    secs = SEO_EXPAND.get(slug, {}).get(lang)
    if not secs:
        return ""
    out = []
    for sec in secs:
        out.append("<h2>%s</h2>" % esc(sec[0]))
        out += ["<p>%s</p>" % esc(p) for p in sec[1:]]
    return "<!--gpn-seo-expand-->" + "".join(out) + "<!--/gpn-seo-expand-->"

SEO_LINK_TXT = {
 "en": dict(
   more=["For more {cat} games like this one, browse our full {catlink} collection, then try {g1}, {g2} and {g3} — three free online games our players return to again and again.",
         "If {title} kept you hooked, keep exploring: our {catlink} shelf is packed with free games to play instantly, starting with {g1}, {g2} and {g3}.",
         "Looking for your next favorite? Dive into more {catlink} on GoPlayNova, or jump straight into {g1}, {g2} and {g3} — all free, no download and no sign-up."],
   cat="free {cat} games",
   apps_h="More free open-source apps and games",
   apps_p="Beyond the browser, our sister store collects free open-source apps and games for Android and beyond, each linking to its official source. Visit {link} to discover privacy-friendly tools and games you can install with confidence.",
   apps_a="apps.goplaynova.com — free open-source apps and games store"),
 "ar": dict(
   more=["للمزيد من ألعاب {cat} المشابهة لهذه اللعبة، تصفّح مجموعتنا الكاملة في {catlink}، ثم جرّب {g1} و{g2} و{g3}، ثلاث ألعاب مجانية أونلاين يعود إليها لاعبونا مرارًا.",
         "إذا أعجبتك {title}، واصل الاستكشاف: رفّ {catlink} عندنا مليء بالألعاب المجانية الجاهزة للعب فورًا، بدءًا من {g1} و{g2} و{g3}.",
         "تبحث عن لعبتك المفضلة التالية؟ اكتشف المزيد من {catlink} على GoPlayNova، أو انتقل مباشرة إلى {g1} و{g2} و{g3}، كلها مجانية وبدون تحميل أو تسجيل."],
   cat="ألعاب {cat} مجانية",
   apps_h="المزيد من التطبيقات والألعاب المجانية مفتوحة المصدر",
   apps_p="إلى جانب ألعاب المتصفح، يجمع متجرنا الشقيق تطبيقات وألعابًا مجانية مفتوحة المصدر لأندرويد وغيره، وكل عنصر فيه يرتبط بمصدره الرسمي. زر {link} لاكتشاف أدوات وألعاب تحترم خصوصيتك وتثبّتها بثقة.",
   apps_a="apps.goplaynova.com — متجر التطبيقات والألعاب المجانية مفتوحة المصدر"),
 "fr": dict(
   more=["Pour plus de jeux {cat} comme celui-ci, parcourez notre collection complète de {catlink}, puis essayez {g1}, {g2} et {g3} — trois jeux gratuits en ligne auxquels nos joueurs reviennent sans cesse.",
         "Si {title} vous a accroché, continuez l'exploration : notre rayon {catlink} regorge de jeux gratuits à lancer instantanément, à commencer par {g1}, {g2} et {g3}.",
         "En quête de votre prochain favori ? Découvrez d'autres {catlink} sur GoPlayNova, ou lancez directement {g1}, {g2} et {g3} — tous gratuits, sans téléchargement ni inscription."],
   cat="jeux {cat} gratuits",
   apps_h="Plus d'applications et de jeux gratuits open source",
   apps_p="Au-delà du navigateur, notre boutique sœur rassemble des applications et des jeux gratuits open source pour Android et plus, chacun relié à sa source officielle. Visitez {link} pour découvrir des outils et des jeux respectueux de votre vie privée, à installer en confiance.",
   apps_a="apps.goplaynova.com — boutique d'applications et jeux gratuits open source"),
 "es": dict(
   more=["Para más juegos de {cat} como este, explora nuestra colección completa de {catlink} y prueba {g1}, {g2} y {g3}: tres juegos gratis online a los que nuestros jugadores vuelven una y otra vez.",
         "Si {title} te ha enganchado, sigue explorando: nuestro estante de {catlink} está lleno de juegos gratis listos para jugar al instante, empezando por {g1}, {g2} y {g3}.",
         "¿Buscas tu próximo favorito? Descubre más {catlink} en GoPlayNova o entra directamente en {g1}, {g2} y {g3}: todos gratis, sin descarga ni registro."],
   cat="juegos de {cat} gratis",
   apps_h="Más aplicaciones y juegos gratis de código abierto",
   apps_p="Más allá del navegador, nuestra tienda hermana reúne aplicaciones y juegos gratis de código abierto para Android y más, cada uno enlazado a su fuente oficial. Visita {link} para descubrir herramientas y juegos que respetan tu privacidad e instalarlos con confianza.",
   apps_a="apps.goplaynova.com — tienda de aplicaciones y juegos gratis de código abierto"),
 "pt": dict(
   more=["Para mais jogos de {cat} como este, explore nossa coleção completa de {catlink} e experimente {g1}, {g2} e {g3} — três jogos grátis online aos quais nossos jogadores voltam sempre.",
         "Se {title} prendeu você, continue explorando: nossa prateleira de {catlink} está cheia de jogos grátis prontos para jogar na hora, começando por {g1}, {g2} e {g3}.",
         "Procurando seu próximo favorito? Descubra mais {catlink} no GoPlayNova ou entre direto em {g1}, {g2} e {g3} — todos grátis, sem download e sem cadastro."],
   cat="jogos de {cat} grátis",
   apps_h="Mais aplicativos e jogos grátis de código aberto",
   apps_p="Além do navegador, nossa loja irmã reúne aplicativos e jogos grátis de código aberto para Android e mais, cada um ligado à sua fonte oficial. Visite {link} para descobrir ferramentas e jogos que respeitam sua privacidade e instalá-los com confiança.",
   apps_a="apps.goplaynova.com — loja de aplicativos e jogos grátis de código aberto"),
}

def seo_links_block(lang, slug, from_dir):
    g = GAME[slug]
    cat = g[2][0]
    cat_name = CATS[cat][2].get(lang) or CATS[cat][2]["en"]
    peers = [x[0] for x in GAMES if x[0] != slug and cat in x[2]]
    if not peers:
        peers = [s for s in SELECTION if s != slug]
    start = int(hashlib.md5(slug.encode()).hexdigest(), 16) % len(peers)
    picks = [peers[(start + i * 3) % len(peers)] for i in range(min(3, len(peers)))]
    while len(picks) < 3:
        picks.append(picks[-1])
    txt = SEO_LINK_TXT[lang]
    variant = int(hashlib.md5((slug + lang).encode()).hexdigest(), 16) % 3
    def glink(s):
        return '<a href="%s">%s</a>' % (rel(from_dir, game_dir(lang, s)), esc(GAME[s][1]))
    catlink = '<a href="%s">%s</a>' % (rel(from_dir, cat_dir(lang, cat)),
                                       esc(txt["cat"].format(cat=cat_name)))
    more = txt["more"][variant].format(cat=cat_name, catlink=catlink, title=esc(g[1]),
                                       g1=glink(picks[0]), g2=glink(picks[1]), g3=glink(picks[2]))
    apps = txt["apps_p"].format(
        link='<a href="https://apps.goplaynova.com" rel="noopener">%s</a>' % esc(txt["apps_a"]))
    return ("<!--gpn-seo-links--><p>%s</p><h2>%s</h2><p>%s</p><!--/gpn-seo-links-->"
            % (more, esc(txt["apps_h"]), apps))

def below_stage(lang, slug, from_dir):
    ui = UI[lang]
    g = GAME[slug]
    title = g[1]
    tag_links = "".join('<a class="chip" href="%s">%s</a>'
                        % (rel(from_dir, cat_dir(lang, c)), esc(CATS[c][2][lang])) for c in g[2])
    tag_links += "".join('<span class="chip static">%s</span>' % esc(t) for t in g[5][lang])
    if set(g[2]) & {"puzzle", "match-3", "mahjong", "cards"}:
        tag_links += ('<a class="chip" href="%s">🛒 %s</a>'
                      % (store_url(lang), esc(STORE_LABEL[lang])))
    related = [x for x in GAMES if x[0] != slug and set(x[2]) & set(g[2])]
    for s in SELECTION:
        if len(related) >= 6:
            break
        if s != slug and GAME[s] not in related:
            related.append(GAME[s])
    tabs = []
    for key, label, slugs in [("related", ui["related"], [x[0] for x in related[:6]]),
                              ("popular", ui["popular"], [s for s in MOST_PLAYED if s != slug][:6]),
                              ("new", ui["new_games"], [s for s in NEWEST if s != slug][:6])]:
        cards = "".join(card(GAME[s], lang, from_dir) for s in slugs)
        tabs.append((key, label, cards))
    tab_btns = "".join('<button class="tab-btn%s" type="button" role="tab" data-tab="%s" aria-selected="%s">%s</button>'
                       % (" active" if i == 0 else "", k, "true" if i == 0 else "false", esc(label))
                       for i, (k, label, _) in enumerate(tabs))
    # related-grid: game inline CSS reuses .grid/.card/.thumb/.stars and
    # sits after style.css; shield rules in style.css scope .tab-panel cards.
    tab_panels = "".join('<div class="tab-panel" data-panel="%s"%s><div class="grid related-grid">%s</div></div>'
                         % (k, "" if i == 0 else " hidden", cards)
                         for i, (k, label, cards) in enumerate(tabs))
    faq = "".join("<h3>%s</h3><p>%s</p>" % (esc(q.format(title=title)), esc(a.format(title=title)))
                  for q, a in [(ui["gq1"], g[6][lang]), (ui["gq2"], ui["ga2"]),
                               (ui["gq3"], ui["ga3"]), (ui["gq4"], ui["ga4"])])
    return f"""<!--gpn-below-->
    <div class="details-card"><h2>{esc(ui['details'])}</h2>{faq}</div>
    <h2 class="tags-h">{esc(ui['tags'])}</h2>
    <div class="chips">{tag_links}</div>
    <div class="tabs" role="tablist">{tab_btns}</div>
    {tab_panels}
    <!--/gpn-below-->"""

def hreflang_block(equiv):
    out = "".join('<link rel="alternate" hreflang="%s" href="%s/%s">\n' % (l, BASE, equiv[l])
                  for l in equiv)
    return out + '<link rel="alternate" hreflang="x-default" href="%s/%s">\n' % (BASE, equiv["en"])

def refresh_hreflang(s, equiv):
    s = re.sub(r'<link rel="alternate" hreflang="[^"]*" href="[^"]*">>?\n?', "", s)
    return s.replace('<link rel="canonical"', hreflang_block(equiv) + '<link rel="canonical"', 1) \
        if 'hreflang="x-default"' not in s else s

def version_css(s):
    return re.sub(r'(assets/css/style.css)(\?v=[A-Za-z0-9]+)?"', r'\1' + CSS_Q + '"', s)


def ensure_root_links(s, from_dir):
    """Normalize root asset links to the page depth (non-EN game pages are
    one level deeper than EN; copied templates carry the EN ../../ depth,
    which 404s manifest/CSS/portal.js - Mahjong Temple, 2026-12-12)."""
    s = re.sub(r'href="(?:\.\./)*manifest\.json"',
               'href="%s"' % rel(from_dir, "manifest.json"), s)
    s = re.sub(r'href="(?:\.\./)*assets/css/style\.css(?:\?v=[A-Za-z0-9]+)?"',
               ('href="%s' + CSS_Q + '"') % rel(from_dir, "assets/css/style.css"), s)
    s = re.sub(r'src="(?:\.\./)*assets/js/portal\.js(?:\?v=[A-Za-z0-9]+)?"',
               ('src="%s' + JS_Q + '"') % rel(from_dir, "assets/js/portal.js"), s)
    s = re.sub(r'src="(?:\.\./)*assets/js/gpn-pause\.js(?:\?v=[A-Za-z0-9]+)?"',
               ('src="%s' + PAUSE_Q + '"') % rel(from_dir, "assets/js/gpn-pause.js"), s)
    # Shared style.css carries theme + normal-mode stage-width rules; a game
    # page without the link (Salon Makeover, 2026-12-13) misses both.
    if "assets/css/style.css" not in s and "</head>" in s:
        s = s.replace("</head>", '<link rel="stylesheet" href="%s">\n</head>'
                      % (rel(from_dir, "assets/css/style.css") + CSS_Q), 1)
    return s

THEME_INIT = ("<script>(function(){try{if(localStorage.getItem('gpn-theme')==='light')"
              "document.documentElement.setAttribute('data-theme','light');}catch(e){}})();</script>")

def ensure_theme(s, from_dir):
    """Theme consistency (owner 2026-12-13): every game page must read the
    portal gpn-theme toggle and load the shared stylesheet, so below-stage
    text/details follow light/dark like the rest of the site. Gomoku and
    Salon shipped without the init (Salon also without style.css) and
    stayed dark in light mode."""
    if "</head>" not in s:
        return s
    if "gpn-theme" not in s:
        s = s.replace("</head>", THEME_INIT + "\n</head>", 1)
    if "assets/css/style.css" not in s:
        s = s.replace("</head>", '<link rel="stylesheet" href="%s%s">\n</head>'
                      % (rel(from_dir, "assets/css/style.css"), CSS_Q), 1)
    return s

def ensure_pause(s, from_dir):
    """Universal pause (owner 2026-12-13): music kept playing when scrolling
    to the text / going back and there was no pause button. gpn-pause.js is
    loaded synchronously in <head> (before game code) on every game page:
    HUD pause button, gameplay timers/rAF + music freeze, auto-pause when
    the stage scrolls out of view or the page hides, resume only on an
    explicit tap, back/exit stops music. Fingerprinted like other shared
    assets; never remove on regen."""
    if "</head>" not in s:
        return s
    if "gpn-pause.js" not in s:
        s = s.replace("</head>", '<script src="%s%s"></script>\n</head>'
                      % (rel(from_dir, "assets/js/gpn-pause.js"), PAUSE_Q), 1)
    return s

# SEO head overrides (Search Console audit 2026-12-16): Sky Petal Roll shipped
# with a short title repeated identically in all five languages, unlike every
# other game. Keep long, translated, keyword-rich titles + unique meta
# descriptions; patch_game_page re-applies them so regeneration cannot revert.
SEO_HEAD_OVERRIDE = {
    "sky-petal-roll": {
        'en': ('Sky Petal Roll — Free 3D Arcade Ball Game Online, 180 Levels, No Download | GoPlayNova',
             'Play Sky Petal Roll free online: roll a glossy ball across 180 floating bridges in six sky gardens, gather crystals, leap through golden rings and dodge crimson walls. Free 3D arcade game, no download, no sign-up, on mobile and desktop.'),
        'ar': ('Sky Petal Roll — لعبة أركيد ثلاثية الأبعاد مجانية على الإنترنت، 180 مرحلة دون تحميل | GoPlayNova',
             'العب Sky Petal Roll مجانًا على الإنترنت: وجّه الكرة على 180 جسرًا معلّقًا في ست حدائق سماوية، واجمع البلورات واقفز عبر الحلقات الذهبية وتفادَ الجدران القرمزية. لعبة أركيد ثلاثية الأبعاد مجانية دون تحميل ودون تسجيل، على الهاتف والحاسوب.'),
        'fr': ("Sky Petal Roll — Jeu d'arcade 3D gratuit en ligne, 180 niveaux, sans téléchargement | GoPlayNova",
             "Jouez à Sky Petal Roll gratuitement en ligne : faites rouler la bille sur 180 ponts suspendus dans six jardins célestes, récoltez les cristaux, sautez dans les anneaux dorés et évitez les murs cramoisis. Jeu d'arcade 3D gratuit, sans téléchargement ni inscription, sur mobile et ordinateur."),
        'es': ('Sky Petal Roll — Juego arcade 3D gratis online, 180 niveles, sin descargar | GoPlayNova',
             'Juega a Sky Petal Roll gratis online: haz rodar la bola por 180 puentes flotantes en seis jardines celestes, recoge cristales, salta por los aros dorados y esquiva los muros carmesí. Juego arcade 3D gratis, sin descargar y sin registrarte, en móvil y ordenador.'),
        'pt': ('Sky Petal Roll — Jogo arcade 3D grátis online, 180 níveis, sem baixar | GoPlayNova',
             'Joga Sky Petal Roll grátis online: faz a bola rolar por 180 pontes suspensas em seis jardins celestes, colete cristais, salte pelos aros dourados e desvia dos muros carmesim. Jogo arcade 3D grátis, sem baixar e sem registo, no telemóvel e no computador.'),
    },
}

def ensure_seo_head(s, slug, lang):
    ov = SEO_HEAD_OVERRIDE.get(slug, {}).get(lang)
    if not ov or "</head>" not in s:
        return s
    title, desc = ov
    s = re.sub(r"<title>[^<]*</title>", "<title>" + esc(title) + "</title>", s, count=1)
    for pat in (r'(<meta name="description" content=")[^"]*(")',
                r'(<meta property="og:description" content=")[^"]*(")',
                r'(<meta name="twitter:description" content=")[^"]*(")'):
        s = re.sub(pat, lambda m: m.group(1) + esc(desc) + m.group(2), s, count=1)
    for pat in (r'(<meta property="og:title" content=")[^"]*(")',
                r'(<meta name="twitter:title" content=")[^"]*(")'):
        s = re.sub(pat, lambda m: m.group(1) + esc(title) + m.group(2), s, count=1)
    return s

def patch_game_page(lang, slug):
    path = game_dir(lang, slug) + "index.html"
    from_dir = game_dir(lang, slug)
    s = refresh_hreflang(ensure_root_links(version_css(read(path)), from_dir),
                         {l: game_dir(l, slug) for l in LANGS})
    # refresh below-stage additions inside game-info (keep original h1 + long desc)
    s = re.sub(r"<!--gpn-below-->.*?<!--/gpn-below-->\s*", "", s, flags=re.S)
    s = re.sub(r"<!--gpn-extra-desc-->.*?<!--/gpn-extra-desc-->\s*", "", s, flags=re.S)
    s = re.sub(r"<!--gpn-seo-expand-->.*?<!--/gpn-seo-expand-->\s*", "", s, flags=re.S)
    s = re.sub(r"<!--gpn-seo-links-->.*?<!--/gpn-seo-links-->\s*", "", s, flags=re.S)
    # rate-first (owner 2026-12-13): rating widget is the first section
    # below the stage, before the descriptive text.
    s = re.sub(r'<p class="rate-status" data-rate-status>[^<]*</p>(</div>\s*<div class="rate-box")', r"\1", s)
    s = re.sub(r'<div class="rate-box" data-rate-box="[^"]*">.*?</p></div>\s*', "", s, flags=re.S)
    _anchors = [a for a in ('<div class="page-under">', '<section class="game-info">') if a in s]
    if _anchors:
        _a = min(_anchors, key=lambda a: s.find(a))
        s = s.replace(_a, rate_box_html(lang, slug) + "\n  " + _a, 1)
    m = re.search(r'(<section class="game-info">.*?)(\s*</section>)', s, flags=re.S)
    if m:
        s = s[:m.start()] + m.group(1).rstrip() + "\n    " + extra_desc_block(lang, slug) + seo_expand_block(lang, slug) + seo_links_block(lang, slug, from_dir) + "\n    " + below_stage(lang, slug, from_dir) + "\n  " + m.group(2).strip() + s[m.end():]
    else:  # page-under variant: add a game-info section before the footer
        block = rate_box_html(lang, slug) + '\n<section class="game-info">\n    ' + below_stage(lang, slug, from_dir) + "\n  </section>\n"
        if '<footer class="site-footer">' in s:
            s = s.replace('<footer class="site-footer">', block + '<footer class="site-footer">', 1)
        else:  # no footer at all (Subway Sprint): add block + footer before scripts end
            s = s.replace("</body>", block + footer(lang, from_dir, social=False) + "\n</body>", 1)
    # footer
    s = re.sub(r'<footer class="site-footer">.*?</footer>',
               lambda _: footer(lang, from_dir, social=False), s, count=1, flags=re.S)
    s = re.sub(r'(assets/js/portal\.js)(\?v=[A-Za-z0-9]+)?"', r'\1' + JS_Q + '"', s)
    # portal.js include (tabs) — once
    if "portal.js" not in s:
        s = s.replace("</body>", '<script src="%s"></script>\n</body>'
                      % (rel(from_dir, "assets/js/portal.js") + JS_Q), 1)
    write(path, ensure_seo_head(ensure_pause(ensure_fs_exit(ensure_lp_guard(ensure_favicon(ensure_ga(ensure_theme(normalize_back(s, lang, from_dir), from_dir)), from_dir))), from_dir), slug, lang))

def patch_legal(lang, page):
    path = legal_path(lang, page)
    from_dir = home_dir(lang)
    equiv = {l: legal_path(l, page) for l in LANGS}
    s = refresh_hreflang(ensure_root_links(version_css(read(path)), from_dir), equiv)
    s = re.sub(r'<header class="site-header">.*?</header>\s*'
               r'(?:<div class="scrim".*?</aside>\s*)?'
               r'(?:<script type="application/json" id="gpn-search-index"[^>]*>.*?</script>\s*)*',
               lambda _: chrome(lang, from_dir, equiv) + "\n", s, count=1, flags=re.S)
    s = re.sub(r'<footer class="site-footer">.*?</footer>', lambda _: footer(lang, from_dir),
               s, count=1, flags=re.S)
    s = re.sub(r'(assets/js/portal\.js)(\?v=[A-Za-z0-9]+)?"', r'\1' + JS_Q + '"', s)
    if "portal.js" not in s:
        s = s.replace("</body>", '<script src="%s"></script>\n</body>'
                      % (rel(from_dir, "assets/js/portal.js") + JS_Q), 1)
    write(path, ensure_favicon(ensure_ga(s), from_dir))

def article_head(lang, from_dir, equiv, title, desc, og_img, ld, og_type="website"):
    ui = UI[lang]
    url = "%s/%s" % (BASE, from_dir)
    return f"""<!DOCTYPE html>
<html lang="{lang}"{' dir="rtl"' if ui['dir'] == 'rtl' else ''}>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="{url}">
{hreflang_block(equiv)}<meta property="og:type" content="{og_type}">
<meta property="og:site_name" content="GoPlayNova">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{og_img}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(title)}">
<meta name="twitter:description" content="{esc(desc)}">
<meta name="twitter:image" content="{og_img}">
{favicon_links(from_dir)}
<script>(function(){{try{{if(localStorage.getItem('gpn-theme')==='light')document.documentElement.setAttribute('data-theme','light');}}catch(e){{}}}})();</script>
{RESOURCE_HINTS}<link rel="stylesheet" href="{rel(from_dir, 'assets/css/style.css')}{CSS_Q}">
<script type="application/ld+json">{ld}</script>
<link rel="manifest" href="{rel(from_dir, 'manifest.json')}">
<meta name="theme-color" content="#0b1026">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
{GA_SNIPPET}</head>"""

def build_all_games(lang):
    """Dedicated full-catalogue page (owner 2026-12-12). Homepage All Games
    is capped at ALL_GAMES_HOME_CAP; every game lives here."""
    ui = UI[lang]
    from_dir = all_games_dir(lang)
    equiv = {l: all_games_dir(l) for l in LANGS}
    items = [{"@type": "ListItem", "position": i + 1,
              "url": "%s/%s" % (BASE, game_dir(lang, g[0])), "name": g[1]}
             for i, g in enumerate(GAMES)]
    ld = json.dumps({"@context": "https://schema.org", "@type": "CollectionPage",
                     "name": ui["all_title"], "description": ui["all_desc"],
                     "url": "%s/%s" % (BASE, from_dir), "inLanguage": lang,
                     "mainEntity": {"@type": "ItemList", "itemListElement": items}},
                    ensure_ascii=False)
    og_img = MEDIA_BASE + "/" + thumb(GAMES[0][0])
    head = article_head(lang, from_dir, equiv, ui["all_title"], ui["all_desc"], og_img, ld)
    chips = "".join('<a class="chip" href="%s">%s</a>' % (rel(from_dir, cat_dir(lang, c)), esc(CATS[c][2][lang]))
                    for c in CAT_ORDER if cat_games(c))
    grid = "".join(card(g, lang, from_dir, lazy=i >= 4) for i, g in enumerate(GAMES))
    faq = "".join("<h3>%s</h3><p>%s</p>" % (esc(q), esc(a)) for q, a in [
        (ui["all_q1"], ui["all_a1"]), (ui["all_q2"], ui["all_a2"]),
        (ui["all_q3"], ui["all_a3"]), (ui["faq_q4"], ui["faq_a4"])])
    body = f"""<body>
{chrome(lang, from_dir, equiv)}
<main class="wrap">
  <section class="cat-hero" style="--tint:#22d3ee">
    {section_icon('all_games')}
    <div class="title-row"><span class="orn" aria-hidden="true"></span><h1>{esc(ui['all_games'])}</h1><span class="orn" aria-hidden="true"></span></div>
    <p class="cat-hero-desc">{esc(ui['all_intro'])}</p>
    <span class="game-count">{count_label(lang, len(GAMES))}</span>
  </section>
  <div class="chips chips-scroll">{chips}</div>
  <section class="section"><div class="grid">{grid}</div></section>
  <section class="seo-card"><h2>{esc(ui['all_faq_h'])}</h2>{faq}</section>
</main>
{footer(lang, from_dir)}
{scripts(from_dir)}
{views_script()}
</body>
</html>
"""
    write(from_dir + "index.html", head + "\n" + body)

def build_articles_index(lang):
    ui = UI[lang]
    from_dir = articles_dir(lang)
    equiv = {l: articles_dir(l) for l in LANGS}
    items = [{"@type": "ListItem", "position": i + 1,
              "url": "%s/%s" % (BASE, article_dir(lang, a["slug"])),
              "name": a["i18n"][lang]["title"]} for i, a in enumerate(ARTICLES)]
    ld = json.dumps({"@context": "https://schema.org", "@type": "CollectionPage",
                     "name": ui["art_index_title"], "description": ui["art_index_desc"],
                     "url": "%s/%s" % (BASE, from_dir), "inLanguage": lang,
                     "mainEntity": {"@type": "ItemList", "itemListElement": items}},
                    ensure_ascii=False)
    head = article_head(lang, from_dir, equiv, ui["art_index_title"],
                        ui["art_index_desc"], article_hero(ARTICLES[0]), ld)
    cards = "".join(article_card(a, lang, from_dir) for a in ARTICLES)
    body = f"""<body>
{chrome(lang, from_dir, equiv)}
<main class="wrap">
  <section class="cat-hero" style="--tint:#a78bfa">
    {section_icon('articles')}
    <div class="title-row"><span class="orn" aria-hidden="true"></span><h1>{esc(ui['articles'])}</h1><span class="orn" aria-hidden="true"></span></div>
    <p class="cat-hero-desc">{esc(ui['art_intro'])}</p>
  </section>
  <section class="section"><div class="art-grid">{cards}</div></section>
</main>
{footer(lang, from_dir)}
{scripts(from_dir)}
{views_script()}
</body>
</html>
"""
    write(from_dir + "index.html", head + "\n" + body)

def render_article_body(art, lang, from_dir):
    validate_article_images(art)
    out = []
    h2_seen = 0
    for kind, text in art["i18n"][lang]["body"]:
        t = esc(text)
        t = re.sub(r"\{game:([a-z0-9-]+)\|([^}]+)\}",
                   lambda m: '<a href="%s">%s</a>' % (rel(from_dir, game_dir(lang, m.group(1))), m.group(2)), t)
        t = re.sub(r"\{cat:([a-z0-9-]+)\|([^}]+)\}",
                   lambda m: '<a href="%s">%s</a>' % (rel(from_dir, cat_dir(lang, m.group(1))), m.group(2)), t)
        t = re.sub(r"\{articles\|([^}]+)\}",
                   lambda m: '<a href="%s">%s</a>' % (rel(from_dir, articles_dir(lang)), m.group(1)), t)
        out.append("<h2>%s</h2>" % t if kind == "h2" else "<p>%s</p>" % t)
        if kind == "h2":
            h2_seen += 1
            if h2_seen == 2 and art.get("inline"):
                out.append(
                    '<figure class="art-inline"><img src="%s" srcset="%s 640w, %s 768w, %s 960w, %s 1280w" '
                    'sizes="(max-width:640px) 92vw, 860px" alt="%s" '
                    'width="960" height="540" loading="lazy" decoding="async" fetchpriority="low">'
                    "</figure>"
                    % (article_variant(article_inline(art), "hero-sm"),
                       article_variant(article_inline(art), "hero-sm"),
                       article_variant(article_inline(art), "hero-768"),
                       article_variant(article_inline(art), "hero"),
                       article_inline(art), esc(art["inline_alt"][lang])))
    return "\n".join(out)


def article_cta(lang, from_dir):
    """Prominent portal CTA on article pages (owner order 2026-12-11):
    Google arrivals via an article must discover this is a games portal."""
    href = rel(from_dir, all_games_dir(lang))
    return ('<div class="art-cta"><a class="all-games-btn" href="%s">%s'
            '<span>%s</span><span class="all-games-count">%d</span></a></div>'
            % (href, section_icon_img('all_games', 'all-games-ico'),
               esc(UI[lang]['art_cta']), len(GAMES)))

def build_article(lang, art):
    validate_article_images(art)
    ui = UI[lang]
    t = art["i18n"][lang]
    from_dir = article_dir(lang, art["slug"])
    equiv = {l: article_dir(l, art["slug"]) for l in LANGS}
    url = "%s/%s" % (BASE, from_dir)
    ld = json.dumps({"@context": "https://schema.org", "@type": "Article",
                     "headline": t["title"], "description": t["seo_desc"],
                     "image": article_hero(art), "url": url, "inLanguage": lang,
                     "datePublished": art["date"], "dateModified": art["date"],
                     "author": {"@type": "Organization", "name": "GoPlayNova"},
                     "publisher": {"@type": "Organization", "name": "GoPlayNova",
                                   "url": BASE + "/"}},
                    ensure_ascii=False)
    head = article_head(lang, from_dir, equiv, t["seo_title"], t["seo_desc"],
                        article_hero(art), ld, og_type="article")
    others = [a for a in ARTICLES if a["slug"] != art["slug"]][:4]
    more = "".join(article_card(a, lang, from_dir) for a in others)
    play = "".join(card(GAME[slug], lang, from_dir) for slug in art.get("related", [])
                   if slug in GAME)
    body = f"""<body data-hit-article="{art['slug']}">
{chrome(lang, from_dir, equiv)}
<main class="wrap">
  <article class="art-page">
    <img class="art-hero" src="{article_variant(article_hero(art), 'hero-sm')}" srcset="{article_variant(article_hero(art), 'hero-sm')} 640w, {article_variant(article_hero(art), 'hero-768')} 768w, {article_variant(article_hero(art), 'hero')} 960w, {article_hero(art)} 1280w" sizes="(max-width:640px) 92vw, 860px" alt="{esc(t['title'])}" width="960" height="540" fetchpriority="high">
    <div class="art-page-head">
      <h1>{esc(t['title'])}</h1>
      <div class="art-meta"><span>{esc(ui['published'])} <time datetime="{art['date']}">{art['date']}</time></span>{views_html(art['slug'], lang)}</div>
      <p class="art-lead">{esc(t['excerpt'])}</p>
    </div>
    {article_cta(lang, from_dir)}
    <div class="art-content">
{render_article_body(art, lang, from_dir)}
    </div>
    {article_cta(lang, from_dir)}
  </article>
  <section class="section">
    {section_head(ui['art_play_h'])}
    {scroll_row(play, lang)}
  </section>
  <section class="section">
    {section_head(ui['art_more_h'], icon_key='articles')}
    <div class="art-grid">{more}</div>
  </section>
</main>
{footer(lang, from_dir)}
{scripts(from_dir)}
{views_script()}
</body>
</html>
"""
    write(from_dir + "index.html", head + "\n" + body)

def build_sitemap():
    # lastmod honesty (SC audit 2026-12-16): only claim a date we know.
    # Articles carry their real date; listing pages change when a new
    # article lands, so they take the newest article date. Game/legal
    # pages omit lastmod rather than claiming a stale shared date.
    newest = max((a.get("date", "") for a in ARTICLES), default="")
    groups = []
    groups.append(({l: home_dir(l) for l in LANGS}, "1.0", newest))
    groups.append(({l: all_games_dir(l) for l in LANGS}, "0.9", newest))
    for c in CAT_ORDER:
        groups.append(({l: cat_dir(l, c) for l in LANGS}, "0.8", newest))
    for g in GAMES:
        groups.append(({l: game_dir(l, g[0]) for l in LANGS}, "0.9", ""))
    groups.append(({l: articles_dir(l) for l in LANGS}, "0.8", newest))
    for a in ARTICLES:
        groups.append(({l: article_dir(l, a["slug"]) for l in LANGS}, "0.7", a.get("date", "")))
    for p in LEGAL_PAGES:
        groups.append(({l: legal_path(l, p) for l in LANGS}, "0.4", ""))
    out = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
           'xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    for equiv, prio, lastmod in groups:
        for lang in equiv:
            out.append("  <url>")
            out.append("    <loc>%s/%s</loc>" % (BASE, equiv[lang]))
            for l in equiv:
                out.append('    <xhtml:link rel="alternate" hreflang="%s" href="%s/%s"/>'
                           % (l, BASE, equiv[l]))
            out.append('    <xhtml:link rel="alternate" hreflang="x-default" href="%s/%s"/>'
                       % (BASE, equiv["en"]))
            if lastmod:
                out.append("    <lastmod>%s</lastmod>" % lastmod)
            out.append("    <priority>%s</priority>" % prio)
            out.append("  </url>")
    out.append("</urlset>")
    write("sitemap.xml", "\n".join(out) + "\n")
    return sum(len(e) for e, _, _ in groups)


def build_llms():
    """llms.txt (PageSpeed agentic-browsing audit 2026-12-13): Markdown with
    an H1 and real [text](url) links — bare URLs counted as no links.
    Generated from portal data so the game total never goes stale."""
    out = ["# GoPlayNova", "",
           "> GoPlayNova is a free online games portal with %d games. All games "
           "play instantly in the browser on phone, tablet and desktop — no "
           "downloads, no sign-up, no login. The site is published in five "
           "languages: English (default), Arabic, French, Spanish and "
           "Portuguese." % len(GAMES), "",
           "## Languages", "",
           "- [English](%s/)" % BASE,
           "- [Arabic (العربية)](%s/ar/)" % BASE,
           "- [French (Français)](%s/fr/)" % BASE,
           "- [Spanish (Español)](%s/es/)" % BASE,
           "- [Portuguese (Português)](%s/pt/)" % BASE, "",
           "## Games", "",
           "- [All games](%s/all-games/)" % BASE,
           "- [New games](%s/#new-games)" % BASE,
           "- [Most played games](%s/#most-played)" % BASE, "",
           "## Game categories", ""]
    _cat_label = {"cards": "Card games", "girls": "Games for girls",
                  "hidden-object": "Hidden object games"}
    for c in CAT_ORDER:
        out.append("- [%s](%s/categories/%s/)" % (
            _cat_label.get(c, CATS[c][2]["en"] + " games"), BASE, c))
    out += ["", "## Popular games", ""]
    _seen = set()
    for slug in NEWEST[:3] + MOST_PLAYED[:10]:
        if slug in _seen or slug not in GAME:
            continue
        _seen.add(slug)
        g = GAME[slug]
        out.append("- [%s](%s/games/%s/): %s" % (g[1], BASE, g[0], g[6]["en"]))
    out += ["", "## Articles", "",
            "Gaming news, trends and guides, published daily in five languages:",
            "", "- [Articles](%s/articles/)" % BASE]
    for a in ARTICLES[:5]:
        out.append("- [%s](%s/articles/%s/)" % (a["i18n"]["en"]["title"], BASE, a["slug"]))
    out += ["", "## About", "",
            "- [About](%s/about.html)" % BASE,
            "- [Contact](%s/contact.html)" % BASE,
            "- [Privacy Policy](%s/privacy.html)" % BASE,
            "- [Terms](%s/terms.html)" % BASE,
            "- [Cookie Policy](%s/cookies.html)" % BASE,
            "- [Sitemap](%s/sitemap.xml)" % BASE, ""]
    write("llms.txt", "\n".join(out))


# --- counts single source of truth (owner 2026-12-13) -----------------------
# EVERY total/category count on every page derives from GAMES below:
# drawer, hero/discover buttons, All Games section+page, category chips and
# headers, article CTA. Never hard-code a number; production patches that
# edit pages textually must run tools/check_counts.py before publishing.
TOTAL_GAMES = len(GAMES)
CAT_COUNTS = {c: len([g for g in GAMES if g[2] and g[2][0] == c]) for c in CAT_ORDER}

def validate_counts():
    assert sum(CAT_COUNTS.values()) == TOTAL_GAMES, (CAT_COUNTS, TOTAL_GAMES)
    slugs = [g[0] for g in GAMES]
    assert len(set(slugs)) == len(slugs), "duplicate game slug in GAMES"
    for g in GAMES:
        assert g[2] and g[2][0] in CAT_COUNTS, g[0]
    return TOTAL_GAMES

def main():
    validate_counts()
    write_search_indexes()
    for a in ARTICLES:
        validate_article_images(a)
    for lang in LANGS:
        build_home(lang)
        build_all_games(lang)
        for cat in CAT_ORDER:
            build_category(lang, cat)
        for page in LEGAL_PAGES:
            patch_legal(lang, page)
        build_articles_index(lang)
        for a in ARTICLES:
            build_article(lang, a)
        for g in GAMES:
            patch_game_page(lang, g[0])
    n = build_sitemap()
    build_llms()
    print("portal built: 5 homes, %d category pages, %d legal, %d game pages, sitemap %d urls"
          % (len(CAT_ORDER) * 5, len(LEGAL_PAGES) * 5, len(GAMES) * 5, n))
    # Root-cause guard (2026-12-13, 373 stale-count violations at 109 games
    # from partial textual publishes): a build is not done until the counts
    # guard passes on the whole tree. Textual per-game patches that bypass
    # this generator must run tools/check_counts.py themselves pre-publish.
    import subprocess, sys
    guard = os.path.join(os.path.dirname(os.path.abspath(__file__)), "check_counts.py")
    rc = subprocess.call([sys.executable, guard])
    if rc != 0:
        raise SystemExit("COUNTS GUARD FAILED after build - do not publish")

if __name__ == "__main__":
    main()
