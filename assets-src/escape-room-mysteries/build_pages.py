#!/usr/bin/env python3
import json, os, sys
BASE_DIR=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(os.path.dirname(BASE_DIR))
sys.path.insert(0,BASE_DIR)
from strings import T
tpl=open(os.path.join(BASE_DIR,"game_template.html"),encoding="utf-8").read()
js=open(os.path.join(BASE_DIR,"game.js"),encoding="utf-8").read()
SEO={
"en":dict(locale="en_US",
 title="Escape Room Mysteries — Free Escape Room Game Online | GoPlayNova",
 desc="Play Escape Room Mysteries free online: point-and-click escape rooms — haunted library, pirate cabin, mad scientist lab, pharaoh tomb, space station and detective office. Find clues, combine items, crack codes! No download.",
 kw="escape room game, escape game, point and click, puzzle adventure, room escape, hidden clues, code lock puzzle, free online games, play online free",
 h1="Escape Room Mysteries — Search, Solve and Escape 6 Rooms",
 p1="Welcome to Escape Room Mysteries, a free point-and-click escape room game you play online in your browser! You are locked inside six beautifully illustrated rooms: a haunted library, a pirate captain's cabin, a mad scientist laboratory, a pharaoh's tomb, a space station and a 1940s detective office. Tap objects to search them, collect keys, candles, crowbars and potions, combine items in your bag, read the clues and crack the 4-digit code locks to open every door.",
 p2="How to play: tap anything that looks interesting — bookshelves, barrels, machines, statues. Items you find go into your bag; tap one item then another to combine them, like lighting a candle with matches. Stuck? Spend coins on a hint that highlights the next object. Escape fast with few hints to earn 3 stars, unlock the next room, come back daily for the Daily Room remix with new codes, claim streak gifts, open star chests and earn 8 achievements. Progress saves in your browser: no download, no sign-up, just press Play. On phone, Play opens fullscreen like an Android game."),
"ar":dict(locale="ar_SA",
 title="Escape Room Mysteries — لعبة غرف الهروب المجانية على الإنترنت | GoPlayNova",
 desc="العب Escape Room Mysteries مجانًا على الإنترنت: غرف هروب بالنقر — مكتبة مسكونة ومقصورة قرصان ومختبر عالم مجنون ومقبرة فرعون ومحطة فضائية ومكتب محقق. اعثر على الأدلة وادمج العناصر وفك الرموز! دون تحميل.",
 kw="لعبة غرف الهروب, لعبة هروب, ألغاز مغامرات, الهروب من الغرفة, أدلة مخفية, أقفال رموز, ألعاب ألغاز, ألعاب أونلاين مجانية, العب أونلاين مجانا",
 h1="Escape Room Mysteries — ابحث وحلّ واهرب من 6 غرف",
 p1="مرحبًا بك في Escape Room Mysteries، لعبة غرف هروب مجانية بالنقر تلعبها على الإنترنت في متصفحك! أنت محبوس داخل ست غرف مرسومة بعناية: مكتبة مسكونة ومقصورة قبطان قراصنة ومختبر عالم مجنون ومقبرة فرعون ومحطة فضائية ومكتب محقق من الأربعينيات. انقر الأشياء للبحث فيها، واجمع المفاتيح والشموع والعتلات والجرعات، وادمج العناصر في حقيبتك، واقرأ الأدلة وفك أقفال الرموز المكوّنة من 4 أرقام لفتح كل باب.",
 p2="طريقة اللعب: انقر كل ما يبدو مثيرًا للاهتمام — الرفوف والبراميل والآلات والتماثيل. تدخل العناصر التي تجدها إلى حقيبتك؛ انقر عنصرًا ثم آخر لدمجهما، مثل إشعال شمعة بأعواد الثقاب. علقت؟ أنفق العملات على تلميح يُبرز العنصر التالي. اهرب بسرعة وبتلميحات قليلة لكسب 3 نجوم، وافتح الغرفة التالية، وعد يوميًا من أجل غرفة اليوم برموز جديدة، واستلم هدايا الاستمرارية، وافتح صناديق النجوم، وحقّق 8 إنجازات. يُحفظ تقدمك في متصفحك: دون تحميل ودون تسجيل، فقط اضغط العب. وعلى الهاتف يفتح اللعب بملء الشاشة مثل لعبة أندرويد."),
"fr":dict(locale="fr_FR",
 title="Escape Room Mysteries — Jeu d'Escape Room Gratuit en Ligne | GoPlayNova",
 desc="Jouez à Escape Room Mysteries gratuitement en ligne : escape rooms en point-and-click — bibliothèque hantée, cabine de pirate, labo de savant fou, tombe de pharaon, station spatiale et bureau de détective. Indices, objets, codes ! Sans téléchargement.",
 kw="jeu escape room, jeu d'évasion, point and click, aventure puzzle, s'échapper de la pièce, indices cachés, cadenas à code, jeux en ligne gratuits, jouer en ligne gratuit",
 h1="Escape Room Mysteries — Fouillez, Résolvez et Sortez de 6 Pièces",
 p1="Bienvenue dans Escape Room Mysteries, un jeu d'escape room gratuit en point-and-click dans votre navigateur ! Vous êtes enfermé dans six pièces magnifiquement illustrées : une bibliothèque hantée, la cabine d'un capitaine pirate, le laboratoire d'un savant fou, la tombe d'un pharaon, une station spatiale et un bureau de détective des années 1940. Touchez les objets pour les fouiller, ramassez clés, bougies, pieds-de-biche et potions, combinez les objets dans votre sac, lisez les indices et décodez les cadenas à 4 chiffres pour ouvrir chaque porte.",
 p2="Comment jouer : touchez tout ce qui semble intéressant — étagères, tonneaux, machines, statues. Les objets trouvés vont dans votre sac ; touchez-en un puis un autre pour les combiner, comme allumer une bougie avec des allumettes. Bloqué ? Dépensez des pièces pour un indice qui surligne le prochain objet. Sortez vite avec peu d'indices pour gagner 3 étoiles, débloquez la pièce suivante, revenez chaque jour pour la Pièce du Jour avec de nouveaux codes, réclamez des cadeaux de série, ouvrez des coffres étoiles et obtenez 8 trophées. Progression sauvegardée dans le navigateur : sans téléchargement, sans inscription, appuyez sur Jouer. Sur mobile, le plein écran donne une vraie sensation d'application Android."),
"es":dict(locale="es_ES",
 title="Escape Room Mysteries — Juego de Escape Room Gratis Online | GoPlayNova",
 desc="Juega a Escape Room Mysteries gratis online: salas de escape point-and-click — biblioteca embrujada, camarote pirata, laboratorio del científico loco, tumba del faraón, estación espacial y oficina del detective. ¡Pistas, objetos y códigos! Sin descargar.",
 kw="juego escape room, juego de escape, point and click, aventura de puzles, escapar de la sala, pistas ocultas, cerradura con código, juegos gratis online, jugar online gratis",
 h1="Escape Room Mysteries — Busca, Resuelve y Escapa de 6 Salas",
 p1="¡Bienvenido a Escape Room Mysteries, un juego de escape room gratis point-and-click en tu navegador! Estás encerrado en seis salas preciosamente ilustradas: una biblioteca embrujada, el camarote de un capitán pirata, el laboratorio de un científico loco, la tumba de un faraón, una estación espacial y una oficina de detective de los años 40. Toca los objetos para buscar, recoge llaves, velas, palancas y pociones, combina objetos en tu bolsa, lee las pistas y descifra las cerraduras de 4 dígitos para abrir cada puerta.",
 p2="Cómo jugar: toca todo lo que parezca interesante: estantes, barriles, máquinas, estatuas. Los objetos van a tu bolsa; toca uno y luego otro para combinarlos, como encender una vela con cerillas. ¿Atascado? Gasta monedas en una pista que resalta el siguiente objeto. Escapa rápido con pocas pistas para ganar 3 estrellas, desbloquea la siguiente sala, vuelve cada día por la Sala del Día con códigos nuevos, reclama regalos de racha, abre cofres estrella y consigue 8 premios. Tu progreso se guarda en el navegador: sin descargar, sin registro, solo pulsa Jugar. En el móvil, la pantalla completa se siente como un juego de Android."),
"pt":dict(locale="pt_PT",
 title="Escape Room Mysteries — Jogo de Escape Room Grátis Online | GoPlayNova",
 desc="Jogue Escape Room Mysteries grátis online: salas de fuga point-and-click — biblioteca assombrada, cabine do pirata, laboratório do cientista louco, túmulo do faraó, estação espacial e escritório do detetive. Pistas, itens e códigos! Sem download.",
 kw="jogo escape room, jogo de fuga, point and click, aventura de puzzles, escapar da sala, pistas escondidas, fechadura com código, jogos grátis online, jogar online grátis",
 h1="Escape Room Mysteries — Procure, Resolva e Escape de 6 Salas",
 p1="Bem-vindo ao Escape Room Mysteries, um jogo de escape room grátis point-and-click no seu navegador! Está preso em seis salas lindamente ilustradas: uma biblioteca assombrada, a cabine de um capitão pirata, o laboratório de um cientista louco, o túmulo de um faraó, uma estação espacial e um escritório de detetive dos anos 40. Toque nos objetos para procurar, recolha chaves, velas, pés de cabra e poções, combine itens na bolsa, leia as pistas e decifre as fechaduras de 4 dígitos para abrir cada porta.",
 p2="Como jogar: toque em tudo o que parecer interessante — prateleiras, barris, máquinas, estátuas. Os itens vão para a sua bolsa; toque num e depois noutro para os combinar, como acender uma vela com fósforos. Preso? Gaste moedas numa dica que destaca o próximo objeto. Escape depressa com poucas dicas para ganhar 3 estrelas, desbloqueie a sala seguinte, volte todos os dias para a Sala do Dia com códigos novos, resgate presentes de sequência, abra baús estrela e conquiste 8 prémios. O progresso fica guardado no navegador: sem download, sem registo, basta carregar em Jogar. No telemóvel, o ecrã inteiro parece um jogo Android."),
}
for lang in ["en","ar","fr","es","pt"]:
    s=SEO[lang]
    rel="../../" if lang=="en" else "../../../"
    home="../../"
    canon="https://rachidsayagh-star.github.io/goplaynova/"+("" if lang=="en" else lang+"/")+"games/escape-room-mysteries/"
    html=tpl.replace("%%LANG%%",lang).replace("%%DIR%%",' dir="rtl"' if lang=="ar" else "")
    html=html.replace("%%TITLE%%",s["title"]).replace("%%DESC%%",s["desc"])
    html=html.replace("%%KEYWORDS%%",s["kw"]).replace("%%CANON%%",canon)
    html=html.replace("%%LOCALE%%",s["locale"]).replace("%%REL%%",rel).replace("%%HOME%%",home)
    html=html.replace("%%H1%%",s["h1"]).replace("%%P1%%",s["p1"]).replace("%%P2%%",s["p2"])
    html=html.replace("%%TJSON%%",json.dumps(T[lang],ensure_ascii=False))
    html=html.replace("%%GAMEJS%%",js)
    out=os.path.join(ROOT,"games/escape-room-mysteries/index.html") if lang=="en" \
        else os.path.join(ROOT,lang,"games/escape-room-mysteries/index.html")
    os.makedirs(os.path.dirname(out),exist_ok=True)
    open(out,"w",encoding="utf-8").write(html)
    print(out,len(html))
