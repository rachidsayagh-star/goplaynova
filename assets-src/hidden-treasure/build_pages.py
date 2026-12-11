#!/usr/bin/env python3
"""Emit 5 localized Hidden Treasure pages from template.html."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
BASE = "https://goplaynova.com"
tpl = open(os.path.join(HERE, "template.html"), encoding="utf-8").read()

SEO = {
 "en": dict(dir="", root="../../", back="../../", og="en_US",
   title="Hidden Treasure — Free Hidden Object Game Online | GoPlayNova",
   desc="Play Hidden Treasure free online: search 6 magical scenes, find every hidden object across 36 levels, use hints and zoom, and open star chests. No download!",
   kw="hidden object game, hidden objects, find hidden objects, hidden treasure, seek and find, spot the difference, puzzle adventure, free online games",
   h1="Hidden Treasure — Hidden Object Adventure",
   info="""<p>Hidden Treasure is a free hidden-object game you can play instantly in your browser. Explore six richly detailed scenes — Pirate Cove, Ancient Temple, Royal Palace, Enchanted Forest, Sunken Ship and Grand Bazaar — and find every object on the list, from golden keys and treasure maps to crystal balls and magic lamps.</p>
    <h2>How to play Hidden Treasure</h2>
    <p>Look at the list under the scene and tap each hidden object when you spot it. Pinch or double-tap to zoom in and drag to look around the scene. Clear 36 levels in Timed mode for star ratings, or switch to Relaxed mode and search at your own pace. Stuck on an object? Use a Hint to make it glow, or Reveal to flash everything that is left. Play the Daily Scene every day, keep your gift streak alive, open star chests and collect achievements.</p>
    <p>Hidden Treasure is 100% free with no download and no sign-up, and your progress is saved in your browser. It plays beautifully on phones, tablets and desktop.</p>"""),
 "ar": dict(dir=' dir="rtl"', root="../../../", back="../../", og="ar_SA",
   title="Hidden Treasure — لعبة الأشياء المخفية المجانية على الإنترنت | GoPlayNova",
   desc="العب Hidden Treasure مجانًا على الإنترنت: ابحث في 6 مشاهد سحرية واعثر على كل عنصر مخفي عبر 36 مستوى، واستخدم التلميحات والتكبير وافتح صناديق النجوم. بدون تحميل!",
   kw="لعبة الأشياء المخفية, أشياء مخفية, ابحث عن الأشياء, الكنز المخفي, ألعاب بحث, ألغاز, ألعاب مجانية على الإنترنت",
   h1="Hidden Treasure — مغامرة الأشياء المخفية",
   info="""<p>Hidden Treasure هي لعبة أشياء مخفية مجانية يمكنك لعبها فورًا في متصفحك. استكشف ستة مشاهد غنية بالتفاصيل — خليج القراصنة والمعبد القديم والقصر الملكي والغابة المسحورة والسفينة الغارقة والبازار الكبير — واعثر على كل عنصر في القائمة، من المفاتيح الذهبية وخرائط الكنز إلى الكرات البلورية والمصابيح السحرية.</p>
    <h2>طريقة لعب Hidden Treasure</h2>
    <p>انظر إلى القائمة أسفل المشهد واضغط كل عنصر مخفي عندما ترصده. قرّب بإصبعين أو اضغط مرتين للتكبير واسحب للنظر حول المشهد. أكمل 36 مستوى في وضع المؤقّت للحصول على النجوم، أو بدّل إلى الوضع الهادئ وابحث على مهلك. علقت عند عنصر؟ استخدم التلميح ليُضيء، أو الإظهار ليومض كل ما تبقى. العب مشهد اليوم كل يوم، وحافظ على سلسلة هداياك، وافتح صناديق النجوم واجمع الإنجازات.</p>
    <p>لعبة Hidden Treasure مجانية 100% بدون تحميل وبدون تسجيل، وتقدمك محفوظ في متصفحك. تعمل بشكل رائع على الهواتف والأجهزة اللوحية والحاسوب.</p>"""),
 "fr": dict(dir="", root="../../../", back="../../", og="fr_FR",
   title="Hidden Treasure — Jeu d'Objets Cachés Gratuit en Ligne | GoPlayNova",
   desc="Jouez à Hidden Treasure gratuitement en ligne : explorez 6 scènes magiques, trouvez chaque objet caché sur 36 niveaux, utilisez indices et zoom, ouvrez des coffres d'étoiles. Sans téléchargement !",
   kw="jeu d'objets cachés, objets cachés, cherche et trouve, trésor caché, jeu d'observation, puzzle aventure, jeux gratuits en ligne",
   h1="Hidden Treasure — Aventure d'Objets Cachés",
   info="""<p>Hidden Treasure est un jeu d'objets cachés gratuit, jouable instantanément dans votre navigateur. Explorez six scènes richement détaillées — Crique des Pirates, Temple Ancien, Palais Royal, Forêt Enchantée, Navire Coulé et Grand Bazar — et trouvez chaque objet de la liste, des clés dorées et cartes au trésor aux boules de cristal et lampes magiques.</p>
    <h2>Comment jouer à Hidden Treasure</h2>
    <p>Regardez la liste sous la scène et touchez chaque objet caché dès que vous le repérez. Pincez ou touchez deux fois pour zoomer et glissez pour explorer la scène. Terminez 36 niveaux en mode Chrono pour gagner des étoiles, ou passez en mode Détente et cherchez à votre rythme. Bloqué sur un objet ? Utilisez un Indice pour le faire briller, ou Révéler pour faire clignoter tout ce qui reste. Jouez la Scène du Jour chaque jour, gardez votre série de cadeaux, ouvrez des coffres d'étoiles et collectionnez les succès.</p>
    <p>Hidden Treasure est 100 % gratuit, sans téléchargement ni inscription, et votre progression est sauvegardée dans votre navigateur. Il fonctionne parfaitement sur mobile, tablette et ordinateur.</p>"""),
 "es": dict(dir="", root="../../../", back="../../", og="es_ES",
   title="Hidden Treasure — Juego de Objetos Ocultos Gratis Online | GoPlayNova",
   desc="Juega a Hidden Treasure gratis online: explora 6 escenas mágicas, encuentra cada objeto oculto en 36 niveles, usa pistas y zoom y abre cofres de estrellas. ¡Sin descargar!",
   kw="juego de objetos ocultos, objetos ocultos, busca y encuentra, tesoro escondido, juego de observación, aventura puzzle, juegos gratis online",
   h1="Hidden Treasure — Aventura de Objetos Ocultos",
   info="""<p>Hidden Treasure es un juego de objetos ocultos gratuito que puedes jugar al instante en tu navegador. Explora seis escenas llenas de detalles — Caleta Pirata, Templo Antiguo, Palacio Real, Bosque Encantado, Barco Hundido y Gran Bazar — y encuentra cada objeto de la lista, desde llaves doradas y mapas del tesoro hasta bolas de cristal y lámparas mágicas.</p>
    <h2>Cómo jugar a Hidden Treasure</h2>
    <p>Mira la lista bajo la escena y toca cada objeto oculto cuando lo veas. Pellizca o toca dos veces para acercar y arrastra para explorar la escena. Completa 36 niveles en modo Con tiempo para ganar estrellas, o cambia al modo Relajado y busca a tu ritmo. ¿Atascado con un objeto? Usa una Pista para iluminarlo o Revelar para mostrar todo lo que queda. Juega la Escena del Día cada día, mantén tu racha de regalos, abre cofres de estrellas y colecciona logros.</p>
    <p>Hidden Treasure es 100 % gratuito, sin descargar y sin registrarse, y tu progreso se guarda en tu navegador. Funciona de maravilla en móviles, tabletas y ordenador.</p>"""),
 "pt": dict(dir="", root="../../../", back="../../", og="pt_PT",
   title="Hidden Treasure — Jogo de Objetos Escondidos Grátis Online | GoPlayNova",
   desc="Jogue Hidden Treasure grátis online: explore 6 cenários mágicos, encontre cada objeto escondido em 36 níveis, use dicas e zoom e abra baús de estrelas. Sem baixar!",
   kw="jogo de objetos escondidos, objetos escondidos, procure e ache, tesouro escondido, jogo de observação, aventura puzzle, jogos grátis online",
   h1="Hidden Treasure — Aventura de Objetos Escondidos",
   info="""<p>Hidden Treasure é um jogo de objetos escondidos gratuito que você pode jogar instantaneamente no navegador. Explore seis cenários cheios de detalhes — Enseada Pirata, Templo Antigo, Palácio Real, Floresta Encantada, Navio Afundado e Grande Bazar — e encontre cada objeto da lista, de chaves douradas e mapas do tesouro a bolas de cristal e lâmpadas mágicas.</p>
    <h2>Como jogar Hidden Treasure</h2>
    <p>Veja a lista abaixo do cenário e toque em cada objeto escondido quando o encontrar. Aperte com dois dedos ou toque duas vezes para ampliar e arraste para explorar o cenário. Complete 36 níveis no modo Com tempo para ganhar estrelas, ou mude para o modo Relaxado e procure no seu ritmo. Travou num objeto? Use uma Dica para iluminá-lo ou Revelar para mostrar tudo o que resta. Jogue a Cena do Dia todos os dias, mantenha sua sequência de presentes, abra baús de estrelas e colecione conquistas.</p>
    <p>Hidden Treasure é 100% gratuito, sem baixar e sem cadastro, e seu progresso fica salvo no navegador. Funciona perfeitamente em celulares, tablets e computador.</p>"""),
}
for lang, s in SEO.items():
    path = ("games/hidden-treasure" if lang == "en" else f"{lang}/games/hidden-treasure")
    canon = f"{BASE}/{path}/"
    hreflang = "".join(
        f'<link rel="alternate" hreflang="{l}" href="{BASE}/'
        + ("games/hidden-treasure" if l == "en" else f"{l}/games/hidden-treasure")
        + '/">\n' for l in ["en", "ar", "fr", "es", "pt"])
    hreflang += f'<link rel="alternate" hreflang="x-default" href="{BASE}/games/hidden-treasure/">\n'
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
