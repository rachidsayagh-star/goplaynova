# One-time builder: ES/PT game + legal pages from EN templates (2026-12-11, 5-language expansion)
import json, os, re, glob
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://rachidsayagh-star.github.io/goplaynova"
seo = json.load(open(f"{ROOT}/tools/i18n/game_seo_es_pt.json", encoding="utf-8"))
games_i18n = {}
for f in glob.glob(f"{ROOT}/tools/i18n/games*_es_pt.json"):
    games_i18n.update(json.load(open(f, encoding="utf-8")))
legal_meta = json.load(open(f"{ROOT}/tools/i18n/legal_meta.json", encoding="utf-8"))
LOCALE = {"es": "es_ES", "pt": "pt_BR"}

def js_dict(d, en_src):
    # function signatures from EN dict
    sigs = {}
    for m in re.finditer(r'(\w+):\(([^)]*)\)\s*=>', en_src): sigs[m.group(1)] = "(" + m.group(2) + ")"
    for m in re.finditer(r'(\w+):([A-Za-z_$][\w$]*)\s*=>', en_src): sigs.setdefault(m.group(1), m.group(2))
    parts = []
    for k, v in d.items():
        if isinstance(v, str) and ("=>" in v.split("`")[0] and v.strip().split("=>")[0].strip().replace("(", "").replace(")", "").replace(",", "").replace(" ", "").isalnum()):
            parts.append(f"{k}:{v}")  # arrow-function source
        elif isinstance(v, str) and "${" in v and k in sigs:
            parts.append(f"{k}:{sigs[k]}=>`{v}`")
        else:
            parts.append(f"{k}:{json.dumps(v, ensure_ascii=False)}")
    return "{" + ",".join(parts) + "}"

for slug, langs in seo.items():
    en = open(f"{ROOT}/games/{slug}/index.html", encoding="utf-8").read()
    for lang in ("es", "pt"):
        s = en
        m = langs[lang]
        s = s.replace('<html lang="en">', f'<html lang="{lang}">', 1)
        s = re.sub(r'<title>.*?</title>', f"<title>{m['title']}</title>", s, count=1)
        for name, val in [("description", m["desc"]), ("keywords", m["keywords"])]:
            s = re.sub(r'(<meta name="%s" content=")[^"]*(")' % name, r"\g<1>" + val.replace("\\", "\\\\") + r"\g<2>", s, count=1)
        url = f"{BASE}/{lang}/games/{slug}/"
        s = re.sub(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{url}">', s, count=1)
        for prop, val in [("og:title", m["title"]), ("og:description", m["desc"]), ("og:url", url), ("og:locale", LOCALE[lang])]:
            s = re.sub(r'(<meta property="%s" content=")[^"]*(")' % prop, r"\g<1>" + val.replace("\\", "\\\\") + r"\g<2>", s, count=1)
        for name, val in [("twitter:title", m["title"]), ("twitter:description", m["desc"])]:
            s = re.sub(r'(<meta name="%s" content=")[^"]*(")' % name, r"\g<1>" + val.replace("\\", "\\\\") + r"\g<2>", s, count=1)
        s = s.replace(f'"url": "{BASE}/games/{slug}/"', f'"url": "{url}"')
        s = s.replace('"inLanguage": "en"', f'"inLanguage": "{lang}"')
        s = re.sub(r'("description": ")[^"]*(")', r"\g<1>" + m["desc"].replace("\\", "\\\\") + r"\g<2>", s, count=1)
        # depth: games/<slug>/ -> <lang>/games/<slug>/
        s = s.replace('"../../', '"../../../').replace("'../../", "'../../../")
        s = re.sub(r'let lang\s*=\s*"en"', f'let lang = "{lang}"', s, count=1)
        # game-info h1 + paragraph
        s = re.sub(r'(<section class="game-info">\s*<h1>).*?(</h1>)', r"\g<1>" + m["h1"] + r"\g<2>", s, count=1, flags=re.S)
        s = re.sub(r'(<section class="game-info">.*?</h1>\s*<p>).*?(</p>)', r"\g<1>" + m["long"] + r"\g<2>", s, count=1, flags=re.S)
        # inject i18n dict
        d = dict(games_i18n[slug][lang])
        if "play" in d and "cont" not in d: d["cont"] = "Continuar"
        en_dict_src = en[en.index("I18N"):]
        inj = f"{lang}:{js_dict(d, en_dict_src)},"
        s = re.sub(r'(const I18N\s*=\s*\{)', r"\g<1>" + inj.replace("\\", "\\\\"), s, count=1)
        out = f"{ROOT}/{lang}/games/{slug}"
        os.makedirs(out, exist_ok=True)
        open(f"{out}/index.html", "w", encoding="utf-8").write(s)
    print("game", slug)

for lang in ("es", "pt"):
    for page in ("privacy", "terms", "about", "contact", "cookies"):
        s = open(f"{ROOT}/{page}.html", encoding="utf-8").read()
        frag = open(f"{ROOT}/tools/i18n/legal_{lang}_{page}.html", encoding="utf-8").read()
        meta = legal_meta[lang][page]
        s = s.replace('<html lang="en">', f'<html lang="{lang}">', 1)
        s = re.sub(r'<title>.*?</title>', f"<title>{meta['title']}</title>", s, count=1)
        s = re.sub(r'(<meta name="description" content=")[^"]*(")', r"\g<1>" + meta["desc"].replace("\\", "\\\\") + r"\g<2>", s, count=1)
        url = f"{BASE}/{lang}/{page}.html"
        s = re.sub(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{url}">', s, count=1)
        s = re.sub(r'(<meta property="og:url" content=")[^"]*(")', r"\g<1>" + url + r"\g<2>", s, count=1)
        s = s.replace('"assets/', '"../assets/').replace('"manifest.json', '"../manifest.json')
        s = re.sub(r'<main class="page">.*?</main>', '<main class="page">\n' + frag + '\n</main>', s, count=1, flags=re.S)
        open(f"{ROOT}/{lang}/{page}.html", "w", encoding="utf-8").write(s)
    print("legal", lang)
