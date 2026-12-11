#!/usr/bin/env python3
import json, os, sys
BASE_DIR=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(os.path.dirname(BASE_DIR))
sys.path.insert(0,BASE_DIR)
from strings import T
tpl=open(os.path.join(BASE_DIR,"game_template.html"),encoding="utf-8").read()
js=open(os.path.join(BASE_DIR,"game.js"),encoding="utf-8").read()
SEO={
"en":dict(locale="en_US",
 title="Beat Maker Studio — Free Beat Maker & Music Maker Game Online | GoPlayNova",
 desc="Play Beat Maker Studio free online: tap pads to make beats with drums, bass, synth, piano, guitar and vocals. 16-step loop sequencer, 6 preset beats, 4 unlockable kits, 12 recreate-the-beat challenges and shareable beat codes. No download!",
 kw="beat maker, music maker game, make beats online, drum machine, loop maker, beat making game, music game, dj game, free online games, play online free",
 h1="Beat Maker Studio — Make Beats with 6 Instruments",
 p1="Welcome to Beat Maker Studio, a free beat maker game you play online in your browser! Tap the glowing pads to build your own loop: 6 instruments (drums, bass, synth, piano, guitar and vocals) across 16 steps. Press play and DJ Nova bounces to your groove. Speed it up or slow it down with the tempo slider, hit Random for instant inspiration, or load one of 6 preset beats — Sunny Pop, Neon Drive, Rock Stage, Jazz Café, Funk Groove and Chill Wave — and remix them your way.",
 p2="How to play: tap any pad to switch that note on or off, tap an instrument icon to preview its sound, and press Play Beat to hear your loop. Earn coins to unlock the Electro, Rock and Jazz kits, each with its own real recorded-style samples. Test your ear in 12 Recreate the Beat challenges: listen to the target, rebuild it on the pads and earn up to 3 stars. Come back daily for the Daily Beat, claim streak gifts, open star chests, earn 8 achievements, save 3 beats in slots and share your creation with a beat code friends can load. Progress saves in your browser: no download, no sign-up, just press Play. On phone, Play opens fullscreen like an Android game."),
"ar":dict(locale="ar_SA",
 title="Beat Maker Studio — لعبة صنع الإيقاعات والموسيقى المجانية على الإنترنت | GoPlayNova",
 desc="العب Beat Maker Studio مجانًا على الإنترنت: انقر الوسادات لصنع الإيقاعات بالطبول والباس والسينث والبيانو والغيتار والغناء. مُسلسِل حلقات من 16 خطوة و6 إيقاعات جاهزة و4 مجموعات قابلة للفتح و12 تحديًا لإعادة صنع الإيقاع ورموز مشاركة. دون تحميل!",
 kw="لعبة صنع الإيقاع, صانع موسيقى, صنع إيقاعات أونلاين, آلة طبول, لعبة موسيقى, لعبة دي جي, ألعاب موسيقية, ألعاب أونلاين مجانية, العب أونلاين مجانا",
 h1="Beat Maker Studio — اصنع الإيقاعات بـ6 آلات موسيقية",
 p1="مرحبًا بك في Beat Maker Studio، لعبة صنع إيقاعات مجانية تلعبها على الإنترنت في متصفحك! انقر الوسادات المتوهجة لبناء حلقتك الموسيقية: 6 آلات (طبول وباس وسينث وبيانو وغيتار وغناء) عبر 16 خطوة. اضغط التشغيل وسيتراقص الدي جي نوفا مع إيقاعك. سرّع أو أبطئ بمنزلق السرعة، أو اضغط العشوائي لإلهام فوري، أو حمّل واحدًا من 6 إيقاعات جاهزة — بوب مشمس وقيادة نيون ومسرح الروك ومقهى الجاز وإيقاع الفانك وموجة هادئة — وأعد مزجها على طريقتك.",
 p2="طريقة اللعب: انقر أي وسادة لتشغيل تلك النغمة أو إيقافها، وانقر أيقونة آلة لسماع صوتها، واضغط شغّل الإيقاع لسماع حلقتك. اكسب العملات لفتح مجموعات الإلكترو والروك والجاز، ولكل منها عيناتها الصوتية الخاصة. اختبر أذنك في 12 تحديًا لإعادة صنع الإيقاع: استمع إلى الهدف وأعد بناءه على الوسادات واكسب حتى 3 نجوم. عد يوميًا من أجل إيقاع اليوم، واستلم هدايا الاستمرارية، وافتح صناديق النجوم، وحقّق 8 إنجازات، واحفظ 3 إيقاعات وشارك إبداعك برمز يمكن لأصدقائك تحميله. يُحفظ تقدمك في متصفحك: دون تحميل ودون تسجيل، فقط اضغط العب. وعلى الهاتف يفتح اللعب بملء الشاشة مثل لعبة أندرويد."),
"fr":dict(locale="fr_FR",
 title="Beat Maker Studio — Jeu de Création de Beats et Musique Gratuit en Ligne | GoPlayNova",
 desc="Jouez à Beat Maker Studio gratuitement en ligne : touchez les pads pour créer des beats avec batterie, basse, synthé, piano, guitare et voix. Séquenceur 16 pas, 6 beats prédéfinis, 4 kits à débloquer, 12 défis et codes de partage. Sans téléchargement !",
 kw="beat maker, jeu de musique, créer des beats en ligne, boîte à rythmes, jeu dj, création musicale, jeux en ligne gratuits, jouer en ligne gratuit",
 h1="Beat Maker Studio — Créez des Beats avec 6 Instruments",
 p1="Bienvenue dans Beat Maker Studio, un jeu de création de beats gratuit dans votre navigateur ! Touchez les pads lumineux pour construire votre boucle : 6 instruments (batterie, basse, synthé, piano, guitare et voix) sur 16 pas. Lancez la lecture et DJ Nova danse sur votre groove. Accélérez ou ralentissez avec le tempo, touchez Aléatoire pour une inspiration instantanée, ou chargez l'un des 6 beats prédéfinis — Pop Soleil, Néon Drive, Scène Rock, Café Jazz, Groove Funk et Vague Chill — et remixez-les à votre façon.",
 p2="Comment jouer : touchez un pad pour activer ou couper la note, touchez l'icône d'un instrument pour l'écouter, et appuyez sur Jouer le beat. Gagnez des pièces pour débloquer les kits Electro, Rock et Jazz, chacun avec ses propres samples. Testez votre oreille dans 12 défis Reproduis le Beat : écoutez la cible, reconstruisez-la et gagnez jusqu'à 3 étoiles. Revenez chaque jour pour le Beat du Jour, réclamez des cadeaux de série, ouvrez des coffres étoiles, obtenez 8 trophées, sauvegardez 3 beats et partagez votre création avec un code. Progression sauvegardée dans le navigateur : sans téléchargement, sans inscription. Sur mobile, le plein écran donne une vraie sensation d'application Android."),
"es":dict(locale="es_ES",
 title="Beat Maker Studio — Juego Gratis de Crear Beats y Música Online | GoPlayNova",
 desc="Juega a Beat Maker Studio gratis online: toca los pads para crear beats con batería, bajo, sintetizador, piano, guitarra y voces. Secuenciador de 16 pasos, 6 beats predefinidos, 4 kits desbloqueables, 12 desafíos y códigos para compartir. ¡Sin descargar!",
 kw="beat maker, juego de música, crear beats online, caja de ritmos, juego dj, crear música, juegos gratis online, jugar online gratis",
 h1="Beat Maker Studio — Crea Beats con 6 Instrumentos",
 p1="¡Bienvenido a Beat Maker Studio, un juego gratis de crear beats en tu navegador! Toca los pads brillantes para construir tu bucle: 6 instrumentos (batería, bajo, sintetizador, piano, guitarra y voces) en 16 pasos. Pulsa reproducir y DJ Nova bailará con tu ritmo. Acelera o frena con el tempo, toca Aleatorio para inspirarte al instante, o carga uno de los 6 beats predefinidos — Pop Soleado, Neón Drive, Escenario Rock, Café Jazz, Groove Funk y Onda Chill — y remezclalos a tu manera.",
 p2="Cómo jugar: toca un pad para activar o silenciar la nota, toca el icono de un instrumento para escucharlo y pulsa Reproducir beat. Gana monedas para desbloquear los kits Electro, Rock y Jazz, cada uno con sus propios samples. Pon a prueba tu oído en 12 desafíos Recrea el Beat: escucha el objetivo, reconstrúyelo y gana hasta 3 estrellas. Vuelve cada día por el Beat del Día, reclama regalos de racha, abre cofres estrella, consigue 8 premios, guarda 3 beats y comparte tu creación con un código. Tu progreso se guarda en el navegador: sin descargar, sin registro. En el móvil, la pantalla completa se siente como un juego de Android."),
"pt":dict(locale="pt_PT",
 title="Beat Maker Studio — Jogo Grátis de Criar Beats e Música Online | GoPlayNova",
 desc="Jogue Beat Maker Studio grátis online: toque nos pads para criar beats com bateria, baixo, sintetizador, piano, guitarra e vozes. Sequenciador de 16 passos, 6 beats predefinidos, 4 kits desbloqueáveis, 12 desafios e códigos de partilha. Sem download!",
 kw="beat maker, jogo de música, criar beats online, caixa de ritmos, jogo dj, criar música, jogos grátis online, jogar online grátis",
 h1="Beat Maker Studio — Crie Beats com 6 Instrumentos",
 p1="Bem-vindo ao Beat Maker Studio, um jogo grátis de criar beats no seu navegador! Toque nos pads brilhantes para construir o seu loop: 6 instrumentos (bateria, baixo, sintetizador, piano, guitarra e vozes) em 16 passos. Carregue em tocar e o DJ Nova dança com o seu ritmo. Acelere ou abrande com o tempo, toque em Aleatório para inspiração instantânea, ou carregue um dos 6 beats predefinidos — Pop Solar, Neon Drive, Palco Rock, Café Jazz, Groove Funk e Onda Chill — e remisture-os à sua maneira.",
 p2="Como jogar: toque num pad para ligar ou desligar a nota, toque no ícone de um instrumento para o ouvir e carregue em Tocar o beat. Ganhe moedas para desbloquear os kits Electro, Rock e Jazz, cada um com os seus samples. Teste o ouvido em 12 desafios Recrie o Beat: ouça o alvo, reconstrua-o e ganhe até 3 estrelas. Volte todos os dias para o Beat do Dia, resgate presentes de sequência, abra baús estrela, conquiste 8 prémios, guarde 3 beats e partilhe a sua criação com um código. O progresso fica guardado no navegador: sem download, sem registo. No telemóvel, o ecrã inteiro parece um jogo Android."),
}
for lang in ["en","ar","fr","es","pt"]:
    s=SEO[lang]
    rel="../../" if lang=="en" else "../../../"
    home="../../"
    canon="https://goplaynova.com/"+("" if lang=="en" else lang+"/")+"games/beat-maker-studio/"
    html=tpl.replace("%%LANG%%",lang).replace("%%DIR%%",' dir="rtl"' if lang=="ar" else "")
    html=html.replace("%%TITLE%%",s["title"]).replace("%%DESC%%",s["desc"])
    html=html.replace("%%KEYWORDS%%",s["kw"]).replace("%%CANON%%",canon)
    html=html.replace("%%LOCALE%%",s["locale"]).replace("%%REL%%",rel).replace("%%HOME%%",home)
    html=html.replace("%%H1%%",s["h1"]).replace("%%P1%%",s["p1"]).replace("%%P2%%",s["p2"])
    html=html.replace("%%TJSON%%",json.dumps(T[lang],ensure_ascii=False))
    html=html.replace("%%GAMEJS%%",js)
    out=os.path.join(ROOT,"games/beat-maker-studio/index.html") if lang=="en" \
        else os.path.join(ROOT,lang,"games/beat-maker-studio/index.html")
    os.makedirs(os.path.dirname(out),exist_ok=True)
    open(out,"w",encoding="utf-8").write(html)
    print(out,len(html))
