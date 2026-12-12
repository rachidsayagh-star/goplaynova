# -*- coding: utf-8 -*-
"""Textually patch portal pages fetched from remote head: add Nova Golf Masters card
to homepage (hidden-object row, New row, All Games), category page, search index,
counts, sitemap, generator entry and ES/PT portal strings."""
import os, re, json, html, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from strings import SEO, CARD, S
BASE = os.path.expanduser("~/workspace/golf-build")
R2 = "https://pub-4fb020d95d7547a49f4fcc62f6c7b1ce.r2.dev"
LANGS = ["en","ar","fr","es","pt"]
RIBBON = {"en":"NEW","ar":"جديد","fr":"NOUVEAU","es":"NUEVO","pt":"NOVO"}
CATNAME = {"en":"Sports","ar":"رياضة","fr":"Sport","es":"Deportes","pt":"Esportes"}
COUNT2 = {"en":"3 games","ar":"3 ألعاب","fr":"3 jeux","es":"3 juegos","pt":"3 jogos"}
COUNT1 = {"en":"2 games","ar":"2 ألعاب","fr":"2 jeux","es":"2 juegos","pt":"2 jogos"}
TOTAL32 = {"en":"36 games","ar":"36 ألعاب","fr":"36 jeux","es":"36 juegos","pt":"36 jogos"}
TOTAL33 = {"en":"37 games","ar":"37 ألعاب","fr":"37 jeux","es":"37 juegos","pt":"37 jogos"}
def esc(s): return html.escape(s, quote=True)
def card(lang, prefix):
    tags = " ".join(t.lower() for t in SEO[lang]["tags"])
    href = prefix + "games/nova-golf-masters/"
    return ('<article class="card" data-tags="%s" data-game="nova-golf-masters"><a class="thumb" href="%s">'
      '<img src="%s/assets/images/nova-golf-masters/thumbnail.webp" alt="%s" width="1280" height="720" loading="lazy">'
      '<span class="ribbon">%s</span></a><div class="card-body"><h3><a href="%s">%s</a></h3>'
      '<span class="stars" aria-hidden="true">★★★★★</span><p>%s</p>'
      '<span class="card-meta"><span class="cat-tag">%s</span>'
      '<span class="plays" data-plays="game-nova-golf-masters" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>'
      '<b class="plays-n"></b><span>%s</span></span></span></div></article>'
      ) % (esc(tags), href, R2, esc(S[lang]["title"]+" — "+CARD[lang]), RIBBON[lang], href,
           esc(S[lang]["title"]), esc(CARD[lang]), esc(CATNAME[lang]), esc(SEO[lang]["plays"]))
def insert_before_card(s, slug, occurrence, newcard):
    idx = [m.start() for m in re.finditer(r'<article class="card"[^>]*data-game="%s"' % slug, s)]
    assert len(idx) > occurrence, (slug, len(idx))
    i = idx[occurrence]
    return s[:i] + newcard + s[i:]
def insert_after_card(s, slug, occurrence, newcard):
    idx = [m.start() for m in re.finditer(r'<article class="card"[^>]*data-game="%s"' % slug, s)]
    i = idx[occurrence]
    j = s.index("</article>", i) + len("</article>")
    return s[:j] + newcard + s[j:]
def patch_home(lang):
    path = os.path.join(BASE,"remote", "" if lang=="en" else lang, "index.html")
    s = open(path,encoding="utf-8").read()
    assert "nova-golf-masters" not in s
    c = card(lang,"")
    # hidden-object category row: before first hidden-treasure card
    s = insert_before_card(s,"basketball-duel",0,c)
    # New games row: before first word-groups card that follows the New heading.
    # word-groups cards order: word row, new row, all games -> occurrence 1
    s = insert_before_card(s,"garden-gems",1,c)
    # All Games: after last word-groups card (occurrence 2)
    s = insert_after_card(s,"garden-gems",2,c)
    # search index: append after word-groups object
    entry = {"t":S[lang]["title"],"h":"games/nova-golf-masters/",
             "i":R2+"/assets/images/nova-golf-masters/thumbnail.webp",
             "k":"nova golf masters golf sports "+" ".join(t.lower() for t in SEO[lang]["tags"])+" "+S[lang]["title"].lower(),
             "c":CATNAME[lang]}
    m = re.search(r'\{"t": "(?:Garden Gems|جواهر الحديقة|Joyaux du Jardin|Gemas del Jardín|Gemas do Jardim)".*?\}\]</script>', s, re.S)
    assert m, "search index"
    s = s[:m.end()-len("]</script>")] + ", " + json.dumps(entry,ensure_ascii=False) + "]</script>" + s[m.end():]
    # drawer count for hidden-object 1 -> 2
    s2 = re.sub(r'(categories/sports/"><span class="cat-ico".*?<span class="count">)2(</span>)', r'\g<1>3\g<2>', s, count=1, flags=re.S)
    assert s2 != s, "drawer count"; s = s2
    # hidden section game-count: first COUNT1 after hidden heading
    hi = s.find(CATNAME[lang]+"</h2>")
    assert hi > 0, "hidden heading"
    ci = s.find('<span class="game-count">'+COUNT1[lang]+"</span>", hi)
    assert ci > 0, "hidden game-count"
    s = s[:ci] + '<span class="game-count">'+COUNT2[lang]+"</span>" + s[ci+len('<span class="game-count">'+COUNT1[lang]+"</span>"):]
    # total
    assert TOTAL32[lang] in s, "total32"
    s = s.replace(TOTAL32[lang], TOTAL33[lang])
    dest = os.path.join(BASE,"out", "" if lang=="en" else lang, "index.html")
    os.makedirs(os.path.dirname(dest),exist_ok=True)
    open(dest,"w",encoding="utf-8").write(s)
    print("home",lang,s.count('data-game="nova-golf-masters"'))
def patch_cat(lang):
    path = os.path.join(BASE,"remote", "" if lang=="en" else lang, "categories/sports/index.html")
    s = open(path,encoding="utf-8").read()
    assert "nova-golf-masters" not in s
    s = insert_before_card(s,"basketball-duel",0,card(lang,"../../"))
    # game-count 1 -> 2 (only occurrence in category page head section)
    assert ('<span class="game-count">'+COUNT1[lang]+"</span>") in s
    s = s.replace('<span class="game-count">'+COUNT1[lang]+"</span>",
                  '<span class="game-count">'+COUNT2[lang]+"</span>",1)
    # drawer count hidden 1->2
    s2 = re.sub(r'(cat-sports\.png".*?<span class="count">)2(</span>)', r'\g<1>3\g<2>', s, count=1, flags=re.S)
    assert s2 != s, "cat drawer"; s = s2
    # search index + ItemList LD
    entry = {"t":S[lang]["title"],"h":("../../" if lang=="en" else "../../")+"games/nova-golf-masters/",
             "i":R2+"/assets/images/nova-golf-masters/thumbnail.webp",
             "k":"nova golf masters golf sports "+" ".join(t.lower() for t in SEO[lang]["tags"])+" "+S[lang]["title"].lower(),
             "c":CATNAME[lang]}
    i = s.find('id="gpn-search-index"')
    if i > 0:
        j = s.find("]</script>", i)
        s = s[:j] + ", " + json.dumps(entry,ensure_ascii=False) + s[j:]
    u = "https://goplaynova.com/" + ("" if lang=="en" else lang+"/") + "games/nova-golf-masters/"
    import re as _re
    s2 = _re.sub(r'("position": 2, "url": "[^"]*penalty-kings/", "name": "[^"]*")\}\]\}',
                 r'\1}, {"@type": "ListItem", "position": 3, "url": "' + u + '", "name": "' + S[lang]["title"] + '"}]}', s, count=1)
    assert s2 != s, "cat LD"; s = s2
    if TOTAL32[lang] in s: s = s.replace(TOTAL32[lang], TOTAL33[lang])
    # add filter chips for new tags not present
    chips = "".join('<button class="chip" type="button" data-filter="%s">%s</button>' % (esc(t.lower()),esc(t))
                    for t in SEO[lang]["tags"] if ('data-filter="%s"' % esc(t.lower())) not in s)
    if chips:
        s = s.replace('</div>\n  <section class="section"><div class="grid" id="catGrid">',
                      chips+'</div>\n  <section class="section"><div class="grid" id="catGrid">',1)
    dest = os.path.join(BASE,"out", "" if lang=="en" else lang, "categories/sports/index.html")
    os.makedirs(os.path.dirname(dest),exist_ok=True)
    open(dest,"w",encoding="utf-8").write(s)
    print("cat",lang,s.count('data-game="nova-golf-masters"'))
def patch_sitemap():
    s = open(os.path.join(BASE,"remote/sitemap.xml"),encoding="utf-8").read()
    assert "nova-golf-masters" not in s
    urls = []
    for lang in LANGS:
        u = "https://goplaynova.com/" + ("" if lang=="en" else lang+"/") + "games/nova-golf-masters/"
        urls.append("  <url><loc>%s</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>" % u)
    # insert after word-groups urls if present, else before </urlset>
    s = s.replace("</urlset>", "\n".join(urls)+"\n</urlset>")
    open(os.path.join(BASE,"out/sitemap.xml"),"w",encoding="utf-8").write(s)
    print("sitemap urls", s.count("<url>"))
def patch_generator():
    s = open(os.path.join(BASE,"remote/tools/build_portal.py"),encoding="utf-8").read()
    assert "nova-golf-masters" not in s
    entry = '''    ("nova-golf-masters", "Nova Golf Masters", ["sports"], 5, True,
     {"en": %r, "ar": %r, "fr": %r},
     {"en": %r, "ar": %r, "fr": %r}),
''' % (SEO["en"]["tags"], SEO["ar"]["tags"], SEO["fr"]["tags"], CARD["en"], CARD["ar"], CARD["fr"])
    anchor = "]\nGAME = {g[0]: g for g in GAMES}"
    assert anchor in s
    s = s.replace(anchor, entry + anchor, 1)
    s = s.replace('NEWEST = ["garden-gems",', 'NEWEST = ["nova-golf-masters", "garden-gems",', 1)
    dest = os.path.join(BASE,"out/tools/build_portal.py")
    os.makedirs(os.path.dirname(dest),exist_ok=True)
    open(dest,"w",encoding="utf-8").write(s)
    print("generator ok")
def patch_portal_json():
    p = json.load(open(os.path.join(BASE,"remote/tools/i18n/portal_es_pt.json"),encoding="utf-8"))
    assert "nova-golf-masters" not in p["games"]
    p["games"]["nova-golf-masters"] = {"tags":{"es":SEO["es"]["tags"],"pt":SEO["pt"]["tags"]},
                                       "desc":{"es":CARD["es"],"pt":CARD["pt"]}}
    dest = os.path.join(BASE,"out/tools/i18n/portal_es_pt.json")
    os.makedirs(os.path.dirname(dest),exist_ok=True)
    open(dest,"w",encoding="utf-8").write(json.dumps(p,ensure_ascii=False,indent=1))
    print("portal json ok")
if __name__ == "__main__":
    for lang in LANGS: patch_home(lang); patch_cat(lang)
    patch_sitemap(); patch_generator(); patch_portal_json()
