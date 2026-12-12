#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import os, json, html, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from strings import STRINGS
from seo import SEO
from data import BANKS, THEMES
BASE = os.path.expanduser("~/workspace/word-search-build")
MEDIA = "https://pub-4fb020d95d7547a49f4fcc62f6c7b1ce.r2.dev/assets/images/word-search-voyage/"
R2 = "https://pub-4fb020d95d7547a49f4fcc62f6c7b1ce.r2.dev"
GA = ('<script async src="https://www.googletagmanager.com/gtag/js?id=G-JJ5V0YMNY5"></script>\n'
      "<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}"
      "gtag('js',new Date());gtag('config','G-JJ5V0YMNY5');</script>")
LANGS = ["en", "ar", "fr", "es", "pt"]
LOCALE = {"en": "en_US", "ar": "ar_SA", "fr": "fr_FR", "es": "es_ES", "pt": "pt_PT"}
def url(lang): return "https://goplaynova.com/" + ("" if lang == "en" else lang + "/") + "games/word-search-voyage/"
def rel(lang): return "../../" if lang == "en" else "../../../"
def home(lang): return rel(lang) + ("" if lang == "en" else lang + "/")
portal = json.load(open(os.path.join(BASE, "remote/tools/i18n/portal_es_pt.json"), encoding="utf-8"))
RELATED = [
 ("word-quest", "Word Quest", "word",
  {"en": "Swipe the letter wheel, find every hidden word and clear 100 levels.",
   "ar": "مرّر عجلة الحروف واعثر على كل الكلمات المخفية وأكمل 100 مستوى.",
   "fr": "Glissez la roue de lettres, trouvez tous les mots cachés sur 100 niveaux."}),
 ("word-groups", "Word Groups", "word",
  {"en": "Sort 16 words into 4 hidden groups across 120 levels and a daily puzzle.",
   "ar": "رتّب 16 كلمة في 4 مجموعات مخفية عبر 120 مستوى ولغز يومي.",
   "fr": "Triez 16 mots en 4 groupes cachés sur 120 niveaux et un puzzle quotidien."}),
 ("jewel-quest", "Jewel Quest", "match-3",
  {"en": "Swap sparkling gems and forge color bombs across 100 temple levels.",
   "ar": "بادِل الجواهر المتلألئة واصنع قنابل الألوان عبر 100 مستوى في المعبد.",
   "fr": "Échangez les gemmes et créez des bombes de couleur sur 100 niveaux."}),
 ("mahjong-garden", "Mahjong Garden", "mahjong",
  {"en": "Link matching tiles with two turns or less across 90 garden levels.",
   "ar": "صِل البلاطات المتطابقة بمنعطفين أو أقل عبر 90 مستوى في الحديقة.",
   "fr": "Reliez les tuiles identiques en deux virages max sur 90 niveaux."}),
]
CATNAMES = {"word": {"en": "Word Games", "ar": "ألعاب الكلمات", "fr": "Jeux de mots", "es": "Juegos de palabras", "pt": "Jogos de palavras"},
 "match-3": {"en": "Match-3", "ar": "المطابقة الثلاثية", "fr": "Match-3", "es": "Match-3", "pt": "Match-3"},
 "mahjong": {"en": "Mahjong", "ar": "ماهجونغ", "fr": "Mahjong", "es": "Mahjong", "pt": "Mahjong"}}
def esc(s): return html.escape(s, quote=True)
def card_html(lang, slug, title, cat, desc3):
    desc = desc3.get(lang) or portal["games"][slug]["desc"][lang]
    href = "../" + slug + "/"
    return ('<article class="card" data-game="%s"><a class="thumb" href="%s">'
      '<img src="%s/assets/images/%s/thumbnail.webp" alt="%s" width="1280" height="720" loading="lazy"></a>'
      '<div class="card-body"><h3><a href="%s">%s</a></h3><span class="stars" aria-hidden="true">★★★★★</span>'
      '<p>%s</p><span class="card-meta"><span class="cat-tag">%s</span>'
      '<span class="plays" data-plays="game-%s" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>'
      '<b class="plays-n"></b><span>%s</span></span></span></div></article>'
      ) % (slug, href, R2, slug, esc(title + " — " + desc), href, esc(title), esc(desc),
           esc(CATNAMES[cat][lang]), slug, esc(SEO[lang]["plays"]))
def below(lang):
    e = SEO[lang]
    out = ["".join("<p>%s</p>" % esc(p) for p in e["p"])]
    out.append("<!--gpn-below-->")
    faq = "".join("<h3>%s</h3><p>%s</p>" % (esc(q), esc(a)) for q, a in e["faq"])
    out.append('<div class="details-card"><h2>%s</h2>%s</div>' % (esc(e["details"]), faq))
    chips = '<a class="chip" href="%scategories/word/">%s</a>' % (home(lang), esc(e["cat_name"]))
    chips += "".join('<span class="chip static">%s</span>' % esc(t) for t in e["tags"])
    out.append('<h2 class="tags-h">%s</h2><div class="chips">%s</div>' % (esc(e["tags_h"]), chips))
    cards = "".join(card_html(lang, *r) for r in RELATED)
    out.append('<div class="tabs" role="tablist"><button class="tab-btn active" type="button" role="tab" data-tab="related" aria-selected="true">%s</button></div>'
               '<div class="tab-panel" data-panel="related"><div class="grid">%s</div></div>' % (esc(e["related"]), cards))
    out.append("<!--/gpn-below-->")
    return "\n".join(out)
tpl = open(os.path.join(BASE, "src/template.html"), encoding="utf-8").read()
core = open(os.path.join(BASE, "src/core.js"), encoding="utf-8").read()
gamejs = open(os.path.join(BASE, "src/game.js"), encoding="utf-8").read()
for lang in LANGS:
    e = SEO[lang]
    hreflang = "\n".join('<link rel="alternate" hreflang="%s" href="%s">' % (l, url(l)) for l in LANGS)
    hreflang += '\n<link rel="alternate" hreflang="x-default" href="%s">' % url("en")
    jsonld = json.dumps({"@context": "https://schema.org", "@type": "VideoGame", "name": "Word Search Voyage",
      "url": url(lang), "inLanguage": lang, "description": e["desc"], "genre": "Word Puzzle",
      "gamePlatform": "Web browser", "applicationCategory": "Game", "operatingSystem": "Any",
      "image": MEDIA + "thumbnail.webp",
      "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"}},
      ensure_ascii=False)
    faq_ld = json.dumps({"@context": "https://schema.org", "@type": "FAQPage",
      "mainEntity": [{"@type": "Question", "name": q,
        "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in e["faq"]]},
      ensure_ascii=False)
    jsonld = jsonld + '</script>\n<script type="application/ld+json">' + faq_ld
    page = tpl
    repl = {"%%LANG%%": lang, "%%DIR%%": "rtl" if lang == "ar" else "ltr", "%%TITLE%%": esc(e["title"]),
      "%%DESC%%": esc(e["desc"]), "%%KEYWORDS%%": esc(e["keywords"]), "%%HREFLANG%%": hreflang,
      "%%CANONICAL%%": url(lang), "%%MEDIA%%": MEDIA, "%%LOCALE%%": LOCALE[lang], "%%REL%%": rel(lang),
      "%%HOME%%": home(lang) if lang != "en" else "../../", "%%JSONLD%%": jsonld, "%%GA%%": GA,
      "%%H1%%": esc(e["h1"]), "%%BELOW%%": below(lang),
      "%%STRINGS%%": json.dumps(STRINGS[lang], ensure_ascii=False),
      "%%BANKS%%": json.dumps(BANKS, ensure_ascii=False),
      "%%THEMES%%": json.dumps(THEMES),
      "%%CORE%%": core, "%%GAMEJS%%": gamejs,
      "%%BACK_LABEL%%": esc(STRINGS[lang]["back"]), "%%SOUND_LABEL%%": esc(STRINGS[lang]["sound"]),
      "%%FS_LABEL%%": esc(STRINGS[lang]["fullscreen"]), "%%AUDIO%%": R2 + "/assets/audio/word-search-voyage/"}
    for k, v in repl.items(): page = page.replace(k, v)
    assert "%%" not in page, [l for l in page.splitlines() if "%%" in l][:3]
    outdir = os.path.join(BASE, "out", "" if lang == "en" else lang, "games/word-search-voyage")
    os.makedirs(outdir, exist_ok=True)
    open(os.path.join(outdir, "index.html"), "w", encoding="utf-8").write(page)
    print(lang, len(page))
