# -*- coding: utf-8 -*-
import os, json, html, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from strings import S, SEO, OBJ_NAMES, SCENE_NAMES
BASE = os.path.expanduser("~/workspace/museum-build")
MEDIA = "https://pub-4fb020d95d7547a49f4fcc62f6c7b1ce.r2.dev/assets/images/museum-of-secrets/"
R2 = "https://pub-4fb020d95d7547a49f4fcc62f6c7b1ce.r2.dev"
LANGS = ["en","ar","fr","es","pt"]
LOCALE = {"en":"en_US","ar":"ar_SA","fr":"fr_FR","es":"es_ES","pt":"pt_PT"}
def url(lang): return "https://goplaynova.com/" + ("" if lang=="en" else lang+"/") + "games/museum-of-secrets/"
def rel(lang): return "../../" if lang=="en" else "../../../"
def home(lang): return rel(lang) + ("" if lang=="en" else lang+"/")
portal = json.load(open(os.path.join(BASE,"remote/tools/i18n/portal_es_pt.json"),encoding="utf-8"))
RELATED = [
 ("hidden-treasure","Hidden Treasure","hidden-object",
  {"en":"Search 6 magical scenes and find every hidden treasure across 36 levels.",
   "ar":"ابحث في 6 مشاهد سحرية واعثر على كل كنز مخفي عبر 36 مستوى.",
   "fr":"Explorez 6 scènes magiques et trouvez chaque trésor caché sur 36 niveaux."}),
 ("escape-room-mysteries","Escape Room Mysteries","puzzle",
  {"en":"Search 6 locked rooms, combine items, crack code locks and escape!",
   "ar":"ابحث في 6 غرف مقفلة وادمج العناصر وفك أقفال الرموز واهرب!",
   "fr":"Fouillez 6 pièces verrouillées, combinez les objets, décodez les cadenas et sortez !"}),
 ("jewel-quest","Jewel Quest","match-3",
  {"en":"Swap sparkling gems and forge color bombs across 100 temple levels.",
   "ar":"بادِل الجواهر المتلألئة واصنع قنابل الألوان عبر 100 مستوى في المعبد.",
   "fr":"Échangez les gemmes et créez des bombes de couleur sur 100 niveaux."}),
 ("mahjong-garden","Mahjong Garden","mahjong",
  {"en":"Link matching tiles with two turns or less across 90 garden levels.",
   "ar":"صِل البلاطات المتطابقة بمنعطفين أو أقل عبر 90 مستوى في الحديقة.",
   "fr":"Reliez les tuiles identiques en deux virages max sur 90 niveaux."}),
]
CATNAMES = {"hidden-object":{"en":"Hidden Object","ar":"أشياء مخفية","fr":"Objets Cachés","es":"Objetos Ocultos","pt":"Objetos Escondidos"},
 "puzzle":{"en":"Puzzle","ar":"ألغاز","fr":"Puzzle","es":"Puzles","pt":"Puzzles"},
 "match-3":{"en":"Match-3","ar":"المطابقة الثلاثية","fr":"Match-3","es":"Match-3","pt":"Match-3"},
 "mahjong":{"en":"Mahjong","ar":"ماهجونغ","fr":"Mahjong","es":"Mahjong","pt":"Mahjong"}}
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
      ) % (slug, href, R2, slug, esc(title+" — "+desc), href, esc(title), esc(desc),
           esc(CATNAMES[cat][lang]), slug, esc(SEO[lang]["plays"]))
def below(lang):
    e = SEO[lang]
    out = ["".join("<p>%s</p>" % esc(p) for p in e["p"])]
    out.append("<!--gpn-below-->")
    faq = "".join("<h3>%s</h3><p>%s</p>" % (esc(q), esc(a)) for q,a in e["faq"])
    out.append('<div class="details-card"><h2>%s</h2>%s</div>' % (esc(e["details"]), faq))
    chips = '<a class="chip" href="%scategories/hidden-object/">%s</a>' % (home(lang), esc(e["cat"]))
    chips += "".join('<span class="chip static">%s</span>' % esc(t) for t in e["tags"])
    out.append('<h2 class="tags-h">%s</h2><div class="chips">%s</div>' % (esc(e["tagsh"]), chips))
    cards = "".join(card_html(lang,*r) for r in RELATED)
    out.append('<div class="tabs" role="tablist"><button class="tab-btn active" type="button" role="tab" data-tab="related" aria-selected="true">%s</button></div><div class="tab-panel" data-panel="related"><div class="grid">%s</div></div><!--/gpn-below-->' % (esc(e["related"]), cards))
    return "\n".join(out)
def main():
    tpl = open(os.path.join(BASE,"src/template.html"),encoding="utf-8").read()
    core = open(os.path.join(BASE,"src/core.js"),encoding="utf-8").read()
    game = open(os.path.join(BASE,"src/game.js"),encoding="utf-8").read()
    hreflang = "\n".join('<link rel="alternate" hreflang="%s" href="%s">' % (l,url(l)) for l in LANGS)
    hreflang += '\n<link rel="alternate" hreflang="x-default" href="%s">' % url("en")
    for lang in LANGS:
        e, t = SEO[lang], S[lang]
        tdata = dict(t); tdata["objects"] = OBJ_NAMES[lang]; tdata["scenes"] = SCENE_NAMES[lang]
        ld = {"@context":"https://schema.org","@type":"VideoGame","name":t["title"],"url":url(lang),
              "inLanguage":lang,"description":e["desc"],"genre":["Hidden Object","Puzzle","Adventure"],
              "gamePlatform":["Web browser","Mobile","Desktop"],"applicationCategory":"Game",
              "operatingSystem":"Any (HTML5)","image":MEDIA+"thumbnail.webp","isAccessibleForFree":True,
              "offers":{"@type":"Offer","price":"0","priceCurrency":"USD"},
              "publisher":{"@type":"Organization","name":"GoPlayNova"}}
        page = tpl
        repl = {"%%LANG%%":lang,"%%DIR%%":"rtl" if lang=="ar" else "ltr","%%TITLE%%":esc(e["title"]),
          "%%H1%%":esc(e["title"].split(" | ")[0]),"%%DESC%%":esc(e["desc"]),"%%KW%%":esc(e["kw"]),
          "%%HREFLANG%%":hreflang,"%%URL%%":url(lang),"%%THUMB%%":MEDIA+"thumbnail.webp",
          "%%LOCALE%%":LOCALE[lang],"%%REL%%":rel(lang),"%%HOME%%":home(lang),
          "%%LD%%":json.dumps(ld,ensure_ascii=False),"%%MEDIA%%":MEDIA,
          "%%GAMETITLE%%":esc(t["title"]),"%%BACK%%":esc(t["menu"]),"%%SOUND%%":esc(t["sound"]),
          "%%LEVELS%%":esc(t["levels"]),"%%CALENDAR%%":esc(t["calendar"]),"%%COLLECTION%%":esc(t["collection"]),
          "%%ACH%%":esc(t["achievements"]),"%%HOWTO%%":esc(t["howto"]),"%%HINT%%":esc(t["hint"]),
          "%%REVEAL%%":esc(t["reveal"]),"%%TIMEPLUS%%":esc(t["timeplus"]),
          "%%ONB1%%":esc(t["onb1"]),"%%ONB2%%":esc(t["onb2"]),"%%ONB3%%":esc(t["onb3"]),
          "%%START%%":esc(t["start"]),"%%BELOW%%":below(lang),
          "%%TDATA%%":json.dumps(tdata,ensure_ascii=False),"%%CORE%%":core,"%%GAME%%":game}
        for k,v in repl.items(): page = page.replace(k,v)
        assert "%%" not in page, [x for x in page.split("%%") if len(x)<30][:3]
        dest = os.path.join(BASE,"out", "" if lang=="en" else lang, "games/museum-of-secrets/index.html")
        os.makedirs(os.path.dirname(dest),exist_ok=True)
        open(dest,"w",encoding="utf-8").write(page)
        print(lang, len(page))
if __name__=="__main__": main()
