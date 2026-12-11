#!/usr/bin/env python3
"""Emit 5 localized Fashion Studio pages from template.html."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
BASE = "https://goplaynova.com"
tpl = open(os.path.join(HERE, "template.html"), encoding="utf-8").read()

SEO = {
 "en": dict(dir="", root="../../", back="../../", og="en_US",
   title="Fashion Studio — Free Dress Up Game for Girls Online | GoPlayNova",
   desc="Play Fashion Studio free online: dress up the model with 42 outfits, hairstyles, makeup and accessories, match 12 fashion themes and shine on the runway. No download!",
   kw="dress up game, fashion game, girls games, dress up games free online, makeup game, fashion studio, outfit maker, runway game, princess dress up",
   h1="Fashion Studio — Dress Up &amp; Runway Game",
   info="""<p>Fashion Studio is a free dress-up game for girls that you can play instantly in your browser. Style the model with 42 wardrobe pieces — hairstyles, makeup, tops, skirts, jeans, dresses, shoes and accessories — then walk the runway and let the judges score your look.</p>
    <h2>How to play Fashion Studio</h2>
    <p>Choose one of 12 fashion challenge themes such as Red Carpet, Beach Party, Winter Gala, Disco Night or Princess Ball. Dress the model with pieces that match the theme, then press <strong>Runway Show</strong>: camera flashes, applause and a star rating with coins. Earn coins to unlock every outfit, complete the Daily Look, open star chests and collect achievements. In Free Style mode there are no rules — create any look you love and save a photo of it.</p>
    <p>Fashion Studio is 100% free with no download and no sign-up, and your wardrobe and progress are saved in your browser. It plays beautifully on phones, tablets and desktop.</p>"""),
 "ar": dict(dir=' dir="rtl"', root="../../../", back="../../", og="ar_SA",
   title="Fashion Studio — لعبة تلبيس وأزياء مجانية للبنات على الإنترنت | GoPlayNova",
   desc="العب Fashion Studio مجانًا على الإنترنت: ألبسي العارضة 42 قطعة من الملابس وتسريحات الشعر والمكياج والإكسسوارات، وطابقي 12 موضوع أزياء وتألقي على منصة العرض. بدون تحميل!",
   kw="لعبة تلبيس, ألعاب بنات, ألعاب أزياء, لعبة مكياج, تلبيس مجاني على الإنترنت, فساتين, منصة عرض أزياء, لعبة أميرة",
   h1="Fashion Studio — لعبة التلبيس وعرض الأزياء",
   info="""<p>Fashion Studio هي لعبة تلبيس مجانية للبنات يمكنك لعبها فورًا في متصفحك. نسّقي إطلالة العارضة بـ42 قطعة ملابس — تسريحات شعر ومكياج وبلوزات وتنانير وجينز وفساتين وأحذية وإكسسوارات — ثم امشي على منصة العرض ودعي الحكام يقيّمون إطلالتك.</p>
    <h2>طريقة لعب Fashion Studio</h2>
    <p>اختاري واحدًا من 12 موضوع تحدي أزياء مثل السجادة الحمراء وحفلة الشاطئ وحفل الشتاء وليلة الديسكو وحفل الأميرة. ألبسي العارضة قطعًا تناسب الموضوع، ثم اضغطي <strong>عرض الأزياء</strong>: ومضات كاميرات وتصفيق وتقييم بالنجوم والعملات. اكسبي العملات لفتح جميع الملابس، وأكملي إطلالة اليوم، وافتحي صناديق النجوم واجمعي الإنجازات. في وضع الأسلوب الحر لا توجد قواعد — ابتكري أي إطلالة تحبينها واحفظي صورة لها.</p>
    <p>لعبة Fashion Studio مجانية 100% بدون تحميل وبدون تسجيل، وخزانة ملابسك وتقدمك محفوظان في متصفحك. تعمل بشكل رائع على الهواتف والأجهزة اللوحية والحاسوب.</p>"""),
 "fr": dict(dir="", root="../../../", back="../../", og="fr_FR",
   title="Fashion Studio — Jeu d'Habillage Gratuit pour Filles en Ligne | GoPlayNova",
   desc="Jouez à Fashion Studio gratuitement en ligne : habillez le mannequin avec 42 tenues, coiffures, maquillage et accessoires, respectez 12 thèmes de mode et brillez sur le podium. Sans téléchargement !",
   kw="jeu d'habillage, jeu de mode, jeux de filles, habillage gratuit en ligne, jeu de maquillage, fashion studio, défilé de mode, robe de princesse",
   h1="Fashion Studio — Jeu d'Habillage et Défilé",
   info="""<p>Fashion Studio est un jeu d'habillage gratuit pour filles, jouable instantanément dans votre navigateur. Stylisez le mannequin avec 42 pièces de garde-robe — coiffures, maquillage, hauts, jupes, jeans, robes, chaussures et accessoires — puis défilez sur le podium et laissez les juges noter votre look.</p>
    <h2>Comment jouer à Fashion Studio</h2>
    <p>Choisissez l'un des 12 thèmes de défi mode comme Tapis Rouge, Fête à la Plage, Gala d'Hiver, Nuit Disco ou Bal de Princesse. Habillez le mannequin avec des pièces assorties au thème, puis appuyez sur <strong>Défilé</strong> : flashs d'appareils photo, applaudissements et note en étoiles avec des pièces. Gagnez des pièces pour débloquer toutes les tenues, terminez le Look du Jour, ouvrez des coffres d'étoiles et collectionnez les succès. En mode Style Libre, aucune règle : créez le look de vos rêves et enregistrez une photo.</p>
    <p>Fashion Studio est 100 % gratuit, sans téléchargement ni inscription, et votre garde-robe et votre progression sont sauvegardées dans votre navigateur. Il fonctionne parfaitement sur mobile, tablette et ordinateur.</p>"""),
 "es": dict(dir="", root="../../../", back="../../", og="es_ES",
   title="Fashion Studio — Juego de Vestir Gratis para Niñas Online | GoPlayNova",
   desc="Juega a Fashion Studio gratis online: viste a la modelo con 42 prendas, peinados, maquillaje y accesorios, sigue 12 temas de moda y brilla en la pasarela. ¡Sin descargar!",
   kw="juego de vestir, juego de moda, juegos para niñas, vestir gratis online, juego de maquillaje, fashion studio, pasarela, vestido de princesa",
   h1="Fashion Studio — Juego de Vestir y Pasarela",
   info="""<p>Fashion Studio es un juego de vestir gratuito para niñas que puedes jugar al instante en tu navegador. Crea el look de la modelo con 42 prendas: peinados, maquillaje, blusas, faldas, vaqueros, vestidos, zapatos y accesorios. Después camina por la pasarela y deja que los jueces puntúen tu look.</p>
    <h2>Cómo jugar a Fashion Studio</h2>
    <p>Elige uno de los 12 temas de desafío de moda, como Alfombra Roja, Fiesta en la Playa, Gala de Invierno, Noche Disco o Baile de Princesa. Viste a la modelo con prendas que combinen con el tema y pulsa <strong>Desfile</strong>: flashes de cámaras, aplausos y una puntuación con estrellas y monedas. Gana monedas para desbloquear todas las prendas, completa el Look del Día, abre cofres de estrellas y colecciona logros. En el modo Estilo Libre no hay reglas: crea el look que más te guste y guarda una foto.</p>
    <p>Fashion Studio es 100 % gratuito, sin descargar y sin registrarse, y tu armario y tu progreso se guardan en tu navegador. Funciona de maravilla en móviles, tabletas y ordenador.</p>"""),
 "pt": dict(dir="", root="../../../", back="../../", og="pt_PT",
   title="Fashion Studio — Jogo de Vestir Grátis para Meninas Online | GoPlayNova",
   desc="Jogue Fashion Studio grátis online: vista a modelo com 42 peças, penteados, maquiagem e acessórios, siga 12 temas de moda e brilhe na passarela. Sem baixar!",
   kw="jogo de vestir, jogo de moda, jogos para meninas, vestir grátis online, jogo de maquiagem, fashion studio, passarela, vestido de princesa",
   h1="Fashion Studio — Jogo de Vestir e Passarela",
   info="""<p>Fashion Studio é um jogo de vestir gratuito para meninas que você pode jogar instantaneamente no navegador. Monte o look da modelo com 42 peças — penteados, maquiagem, blusas, saias, jeans, vestidos, sapatos e acessórios — depois ande na passarela e deixe os jurados avaliarem seu look.</p>
    <h2>Como jogar Fashion Studio</h2>
    <p>Escolha um dos 12 temas de desafio de moda, como Tapete Vermelho, Festa na Praia, Gala de Inverno, Noite Disco ou Baile da Princesa. Vista a modelo com peças que combinem com o tema e toque em <strong>Desfile</strong>: flashes de câmeras, aplausos e avaliação com estrelas e moedas. Ganhe moedas para desbloquear todas as peças, complete o Look do Dia, abra baús de estrelas e colecione conquistas. No modo Estilo Livre não há regras: crie o look que quiser e salve uma foto.</p>
    <p>Fashion Studio é 100% gratuito, sem baixar e sem cadastro, e seu guarda-roupa e progresso ficam salvos no navegador. Funciona perfeitamente em celulares, tablets e computador.</p>"""),
}
for lang, s in SEO.items():
    path = ("games/fashion-studio" if lang == "en" else f"{lang}/games/fashion-studio")
    canon = f"{BASE}/{path}/"
    hreflang = "".join(
        f'<link rel="alternate" hreflang="{l}" href="{BASE}/'
        + ("games/fashion-studio" if l == "en" else f"{l}/games/fashion-studio")
        + '/">\n' for l in ["en", "ar", "fr", "es", "pt"])
    hreflang += f'<link rel="alternate" hreflang="x-default" href="{BASE}/games/fashion-studio/">\n'
    html = (tpl.replace("{{LANG}}", lang).replace("{{DIR}}", s["dir"])
            .replace("{{TITLE}}", s["title"]).replace("{{DESC}}", s["desc"])
            .replace("{{KEYWORDS}}", s["kw"]).replace("{{HREFLANG}}", hreflang)
            .replace("{{CANONICAL}}", canon).replace("{{OGLOCALE}}", s["og"])
            .replace("{{ROOT}}", s["root"]).replace("{{BACK}}", s["back"])
            .replace("{{H1}}", s["h1"]).replace("{{INFO}}", s["info"]))
    out = os.path.join(ROOT, path, "index.html")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, "w", encoding="utf-8").write(html)
    print(out, len(html))
