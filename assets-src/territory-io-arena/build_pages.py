#!/usr/bin/env python3
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
BASE = "https://goplaynova.com"
SEO = {
 "en": dict(locale="en_US",
  title="Territory.io Arena — Free .io Territory Game Online | GoPlayNova",
  desc="Play Territory.io Arena free online: steer your cube, draw trails, close loops to claim land, cut rival trails and conquer the biggest share of the arena. No download!",
  kw="territory.io arena, paper io game, territory game, io games, claim territory, free online games, play online free",
  h1="Territory.io Arena — Claim Land, Cut Trails, Rule the Arena",
  long="Welcome to Territory.io Arena, a free .io territory game you play online in your browser! You start with a tiny patch of land and one brave cube. Venture outside your borders to draw a glowing trail, then loop back home to claim everything inside — grass, lava, ice, candy and galaxy tiles all become yours. Eight rival cubes roam the arena with their own plans: cut across their exposed trails to eliminate them and steal their land, but guard your own trail, because one touch from a rival ends your run. Watch the live leaderboard and minimap, grow from a speck to an empire, and chase rank #1. Unlock 8 adorable skins — knight, cat, robot, frog, panda, fox, ghost and dragon — complete 12 missions, the seeded daily challenge, streak gifts, star chests and 8 achievements. Everything saves in your browser: no download, no account, just press Play.",
  how="How to play: swipe (or use arrow keys / WASD) to steer your cube. Leave your territory to draw a trail and return home to claim the enclosed land. Cross a rival's trail to eliminate them; never cross your own trail or leave the arena. The bigger your share of the arena, the higher your rank. On phone, Play opens fullscreen like an Android game."),
 "ar": dict(locale="ar_SA",
  title="Territory.io Arena — لعبة احتلال الأراضي المجانية أونلاين | GoPlayNova",
  desc="العب Territory.io Arena مجانًا أونلاين: وجّه مكعبك وارسم المسارات وأغلق الحلقات لاحتلال الأرض واقطع مسارات المنافسين واستولِ على أكبر حصة من الساحة. بدون تحميل!",
  kw="ألعاب أونلاين مجانية, لعبة احتلال الأراضي, ألعاب io, لعبة الورق, احتلال المنطقة, العب أونلاين",
  h1="Territory.io Arena — احتل الأرض واقطع المسارات وسيطر على الساحة",
  long="مرحبًا بك في Territory.io Arena، لعبة احتلال أراضٍ مجانية من نوع io تلعبها أونلاين في متصفحك! تبدأ بقطعة أرض صغيرة ومكعب شجاع واحد. غامر خارج حدودك لرسم مسار متوهج، ثم عد إلى منطقتك لتستولي على كل ما بداخل الحلقة — العشب والحمم والجليد والحلوى والمجرة تصبح كلها لك. ثمانية مكعبات منافسة تجوب الساحة بخططها الخاصة: اقطع مساراتها المكشوفة لإقصائها وسرقة أراضيها، لكن احمِ مسارك، لأن لمسة واحدة من منافس تنهي جولتك. راقب لوحة الترتيب الحية والخريطة المصغرة، واكبر من نقطة صغيرة إلى إمبراطورية، وطارد الترتيب الأول. افتح 8 شخصيات لطيفة — الفارس والقط والروبوت والضفدع والباندا والثعلب والشبح والتنين — وأنجز 12 مهمة والتحدي اليومي وهدايا السلسلة وصناديق النجوم و8 إنجازات. كل شيء يُحفظ في متصفحك: بدون تحميل وبدون حساب، فقط اضغط العب.",
  how="طريقة اللعب: اسحب (أو استخدم الأسهم) لتوجيه مكعبك. غادر منطقتك لرسم مسار وعد إليها لاحتلال الأرض المحصورة. اعبر مسار منافس لإقصائه، ولا تعبر مسارك أبدًا ولا تغادر الساحة. كلما كبرت حصتك من الساحة ارتفع ترتيبك. على الهاتف، يفتح زر العب وضع ملء الشاشة مثل لعبة أندرويد."),
 "fr": dict(locale="fr_FR",
  title="Territory.io Arena — Jeu .io de territoire gratuit en ligne | GoPlayNova",
  desc="Jouez à Territory.io Arena gratuitement en ligne : dirigez votre cube, tracez des lignes, fermez des boucles pour conquérir le terrain, coupez les lignes rivales et dominez l'arène. Sans téléchargement !",
  kw="territory.io arena, jeu paper io, jeu de territoire, jeux io, jeux gratuits en ligne, jouer en ligne gratuit",
  h1="Territory.io Arena — Conquérez, coupez, dominez l'arène",
  long="Bienvenue dans Territory.io Arena, un jeu .io de conquête de territoire gratuit dans votre navigateur ! Vous commencez avec un minuscule bout de terrain et un cube courageux. Sortez de vos frontières pour tracer une ligne lumineuse, puis revenez chez vous pour capturer tout l'intérieur — herbe, lave, glace, bonbons et galaxie deviennent à vous. Huit cubes rivaux parcourent l'arène avec leurs propres plans : coupez leurs lignes exposées pour les éliminer et voler leurs terres, mais protégez votre ligne, car un seul contact d'un rival termine votre partie. Surveillez le classement en direct et la mini-carte, grandissez d'un point à un empire et visez la première place. Débloquez 8 personnages adorables — chevalier, chat, robot, grenouille, panda, renard, fantôme et dragon — relevez 12 missions, le défi du jour, les cadeaux de série, les coffres d'étoiles et 8 succès. Tout est sauvegardé dans votre navigateur : sans téléchargement, sans compte, appuyez sur Jouer.",
  how="Comment jouer : glissez (ou utilisez les flèches) pour diriger votre cube. Sortez de votre territoire pour tracer une ligne et revenez pour capturer la zone fermée. Traversez la ligne d'un rival pour l'éliminer ; ne traversez jamais la vôtre et ne sortez pas de l'arène. Plus votre part est grande, meilleur est votre rang. Sur mobile, Jouer ouvre le plein écran comme un jeu Android."),
 "es": dict(locale="es_ES",
  title="Territory.io Arena — Juego .io de territorio gratis online | GoPlayNova",
  desc="Juega a Territory.io Arena gratis online: dirige tu cubo, traza líneas, cierra círculos para conquistar tierra, corta las líneas rivales y domina la arena. ¡Sin descargar!",
  kw="territory.io arena, juego paper io, juego de territorio, juegos io, juegos gratis online, jugar online gratis",
  h1="Territory.io Arena — Conquista tierra, corta líneas, domina la arena",
  long="¡Bienvenido a Territory.io Arena, un juego .io gratuito de conquista de territorio en tu navegador! Empiezas con un pedacito de tierra y un cubo valiente. Sal de tus fronteras para trazar una línea brillante y vuelve a casa para conquistar todo el interior: hierba, lava, hielo, dulces y galaxia serán tuyos. Ocho cubos rivales recorren la arena con sus propios planes: corta sus líneas expuestas para eliminarlos y robar su tierra, pero protege tu línea, porque un solo toque de un rival termina tu partida. Vigila la clasificación en vivo y el minimapa, crece de un punto a un imperio y persigue el puesto número uno. Desbloquea 8 personajes adorables — caballero, gato, robot, rana, panda, zorro, fantasma y dragón — completa 12 misiones, el desafío diario, regalos por racha, cofres de estrellas y 8 logros. Todo se guarda en tu navegador: sin descargar, sin cuenta, solo pulsa Jugar.",
  how="Cómo jugar: desliza (o usa las flechas) para dirigir tu cubo. Sal de tu territorio para trazar una línea y vuelve para conquistar la zona cerrada. Cruza la línea de un rival para eliminarlo; nunca cruces la tuya ni salgas de la arena. Cuanto mayor sea tu parte, mejor tu puesto. En el móvil, Jugar abre pantalla completa como un juego Android."),
 "pt": dict(locale="pt_PT",
  title="Territory.io Arena — Jogo .io de território grátis online | GoPlayNova",
  desc="Jogue Territory.io Arena grátis online: dirija seu cubo, trace linhas, feche círculos para conquistar terra, corte as linhas rivais e domine a arena. Sem baixar!",
  kw="territory.io arena, jogo paper io, jogo de território, jogos io, jogos grátis online, jogar online grátis",
  h1="Territory.io Arena — Conquiste terra, corte linhas, domine a arena",
  long="Bem-vindo ao Territory.io Arena, um jogo .io gratuito de conquista de território no seu navegador! Você começa com um pedacinho de terra e um cubo corajoso. Saia das suas fronteiras para traçar uma linha brilhante e volte para casa para conquistar tudo dentro do círculo: grama, lava, gelo, doces e galáxia serão seus. Oito cubos rivais percorrem a arena com seus próprios planos: corte as linhas expostas deles para eliminá-los e roubar suas terras, mas proteja a sua linha, porque um único toque de um rival encerra sua partida. Acompanhe a classificação ao vivo e o minimapa, cresça de um ponto a um império e persiga o primeiro lugar. Desbloqueie 8 personagens adoráveis — cavaleiro, gato, robô, sapo, panda, raposa, fantasma e dragão — complete 12 missões, o desafio diário, presentes por sequência, baús de estrelas e 8 conquistas. Tudo fica salvo no navegador: sem baixar, sem conta, é só apertar Jogar.",
  how="Como jogar: deslize (ou use as setas) para dirigir seu cubo. Saia do seu território para traçar uma linha e volte para conquistar a área fechada. Cruze a linha de um rival para eliminá-lo; nunca cruze a sua nem saia da arena. Quanto maior sua parte, melhor sua posição. No celular, Jogar abre em tela cheia como um jogo Android."),
}
def main():
    tmpl = open(os.path.join(HERE, "template.html"), encoding="utf-8").read()
    core = open(os.path.join(HERE, "core.js"), encoding="utf-8").read()
    game = open(os.path.join(HERE, "game.js"), encoding="utf-8").read()
    i18n = json.load(open(os.path.join(HERE, "i18n.json"), encoding="utf-8"))
    for lang, seo in SEO.items():
        prefix = "" if lang == "en" else lang + "/"
        root = "../../" if lang == "en" else "../../../"
        home = root if lang == "en" else "../../../" + lang + "/"
        html = (tmpl.replace("%%LANG%%", lang)
                .replace("%%DIR%%", ' dir="rtl"' if lang == "ar" else "")
                .replace("%%TITLE%%", seo["title"]).replace("%%DESC%%", seo["desc"])
                .replace("%%KEYWORDS%%", seo["kw"]).replace("%%LOCALE%%", seo["locale"])
                .replace("%%CANONICAL%%", f"{BASE}/{prefix}games/territory-io-arena/")
                .replace("%%H1%%", seo["h1"]).replace("%%LONG%%", seo["long"])
                .replace("%%HOW%%", seo["how"])
                .replace("%%HOME%%", home).replace("%%ROOT%%", root)
                .replace("%%T%%", json.dumps(i18n[lang], ensure_ascii=False))
                .replace("%%CORE%%", core).replace("%%GAME%%", game))
        out = os.path.join(ROOT, prefix, "games", "territory-io-arena")
        os.makedirs(out, exist_ok=True)
        open(os.path.join(out, "index.html"), "w", encoding="utf-8").write(html)
        print("wrote", prefix + "games/territory-io-arena/index.html", len(html))
if __name__ == "__main__":
    main()
