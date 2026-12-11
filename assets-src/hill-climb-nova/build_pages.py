#!/usr/bin/env python3
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
BASE = "https://rachidsayagh-star.github.io/goplaynova"
SEO = {
 "en": dict(locale="en_US",
  title="Hill Climb Nova — Free Hill Climb Racing Game Online | GoPlayNova",
  desc="Play Hill Climb Nova free online: drive jeeps, buggies and monster trucks over endless hills, grab fuel and coins, flip for bonuses and unlock the desert, snow and moon. No download!",
  kw="hill climb nova, hill climb racing, hill climb game, physics driving game, offroad game, free online games, play online free",
  h1="Hill Climb Nova — Climb, Flip & Drive as Far as You Can",
  long="The hills are calling! In Hill Climb Nova, a free physics hill-climb racing game you play online, you drive a trusty jeep over endless rolling hills where gravity is your biggest rival. Feather the gas and brake pedals to climb steep slopes, launch off crests, and rotate in mid-air to land perfect flips for bonus coins. Grab every red fuel can before your tank runs dry, collect coin trails and gems, and push your distance record further with every run. Spend your coins on 6 unlockable vehicles — dune buggy, pickup, Moto X, monster truck and safari van — upgrade engine, tires, fuel tank and grip across 10 tiers each, and open 4 stages from sunny countryside to desert dunes, snowy peaks and the low-gravity Moon. Beat 12 missions, the seeded daily challenge, streak gifts, star chests and 8 achievements. Everything saves in your browser: no download, no account, just press Play.",
  how="How to play: hold the GAS pedal to accelerate and climb, hold BRAKE to slow down or reverse. In the air, GAS tilts you back and BRAKE tilts you forward — land a full flip for +150 coins, but never land on the driver's head. Watch the fuel bar and grab red cans to keep going. On phone, Play opens fullscreen like an Android game."),
 "ar": dict(locale="ar_SA",
  title="Hill Climb Nova — لعبة تسلق تلال وسباق سيارات مجانية أونلاين | GoPlayNova",
  desc="العب Hill Climb Nova مجانًا أونلاين: قد الجيب والباغي وشاحنة الوحش فوق تلال لا نهائية، والتقط الوقود والعملات واقلب لتحصل على مكافآت وافتح الصحراء والثلج والقمر. بدون تحميل!",
  kw="ألعاب أونلاين مجانية, لعبة تسلق التلال, سباق سيارات, لعبة قيادة, ألعاب سيارات مجانية, العب أونلاين",
  h1="Hill Climb Nova — تسلّق واقلب وقد إلى أبعد مسافة",
  long="التلال تناديك! في لعبة Hill Climb Nova، لعبة سباق تسلق تلال فيزيائية مجانية تلعبها أونلاين، تقود سيارة جيب فوق تلال متموجة لا نهائية حيث الجاذبية هي خصمك الأكبر. وازِن بين دواستي البنزين والفرامل لتسلق المنحدرات الشديدة، وانطلق من القمم، ودر في الهواء لتهبط بقلبات مثالية تمنحك عملات إضافية. التقط كل عبوة وقود حمراء قبل أن يفرغ خزانك، واجمع مسارات العملات والجواهر، وادفع رقمك القياسي أبعد مع كل جولة. أنفق عملاتك على 6 مركبات قابلة للفتح — باغي الرمال والبيك أب ودراجة موتو وشاحنة الوحش وحافلة السفاري — وطوّر المحرك والإطارات وخزان الوقود والتماسك عبر 10 مستويات لكل منها، وافتح 4 مراحل من الريف المشمس إلى كثبان الصحراء وقمم الثلج والقمر منخفض الجاذبية. أنجز 12 مهمة والتحدي اليومي وهدايا السلسلة وصناديق النجوم و8 إنجازات. كل شيء يُحفظ في متصفحك: بدون تحميل وبدون حساب، فقط اضغط العب.",
  how="طريقة اللعب: اضغط مطولًا على دواسة البنزين للتسارع والتسلق، واضغط الفرامل للإبطاء أو الرجوع. في الهواء، البنزين يميل بك إلى الخلف والفرامل إلى الأمام — اهبط بقلبة كاملة لتحصل على 150 عملة، لكن لا تهبط أبدًا على رأس السائق. راقب شريط الوقود والتقط العبوات الحمراء للاستمرار. على الهاتف، يفتح زر العب وضع ملء الشاشة مثل لعبة أندرويد."),
 "fr": dict(locale="fr_FR",
  title="Hill Climb Nova — Jeu de course en collines gratuit en ligne | GoPlayNova",
  desc="Jouez à Hill Climb Nova gratuitement en ligne : conduisez jeep, buggy et monster truck sur des collines infinies, attrapez essence et pièces, faites des saltos et débloquez désert, neige et Lune. Sans téléchargement !",
  kw="hill climb nova, jeu de course, collines, jeu de conduite physique, jeux gratuits en ligne, jouer en ligne gratuit",
  h1="Hill Climb Nova — Grimpez, faites des saltos, allez le plus loin",
  long="Les collines vous appellent ! Dans Hill Climb Nova, jeu de course en collines physique gratuit en ligne, vous conduisez une jeep sur des collines ondulantes infinies où la gravité est votre plus grand rival. Dosez gaz et frein pour grimper les pentes raides, décollez des crêtes et tournez en l'air pour atterrir des saltos parfaits et gagner des pièces bonus. Attrapez chaque bidon rouge avant la panne sèche, ramassez pièces et gemmes, et repoussez votre record à chaque course. Dépensez vos pièces pour 6 véhicules — buggy des dunes, pick-up, Moto X, monster truck et van safari — améliorez moteur, pneus, réservoir et adhérence sur 10 niveaux chacun, et ouvrez 4 décors, de la campagne ensoleillée aux dunes du désert, aux pics enneigés et à la Lune en faible gravité. Relevez 12 missions, le défi du jour, les cadeaux de série, les coffres d'étoiles et 8 succès. Tout est sauvegardé dans votre navigateur : sans téléchargement, sans compte, appuyez sur Jouer.",
  how="Comment jouer : maintenez GAZ pour accélérer et grimper, FREIN pour ralentir ou reculer. En l'air, GAZ vous penche en arrière et FREIN en avant — atterrissez un salto complet pour +150 pièces, mais jamais sur la tête du conducteur. Surveillez la jauge et attrapez les bidons rouges. Sur mobile, Jouer ouvre le plein écran comme un jeu Android."),
 "es": dict(locale="es_ES",
  title="Hill Climb Nova — Juego de carreras en colinas gratis online | GoPlayNova",
  desc="Juega a Hill Climb Nova gratis online: conduce jeep, buggy y monster truck por colinas infinitas, recoge combustible y monedas, haz giros y desbloquea desierto, nieve y Luna. ¡Sin descargar!",
  kw="hill climb nova, carreras en colinas, juego de conducción, juegos gratis online, jugar online gratis",
  h1="Hill Climb Nova — Sube, gira y llega lo más lejos posible",
  long="¡Las colinas te llaman! En Hill Climb Nova, un juego gratuito de carreras en colinas con físicas que juegas online, conduces un jeep por colinas onduladas infinitas donde la gravedad es tu mayor rival. Dosifica gas y freno para subir cuestas empinadas, salta desde las cimas y gira en el aire para aterrizar giros perfectos y ganar monedas extra. Recoge cada bidón rojo antes de quedarte sin combustible, junta monedas y gemas y supera tu récord en cada carrera. Gasta tus monedas en 6 vehículos — buggy de dunas, pickup, Moto X, monster truck y furgoneta safari — mejora motor, neumáticos, depósito y agarre en 10 niveles cada uno, y abre 4 escenarios: campo soleado, dunas del desierto, picos nevados y la Luna con baja gravedad. Completa 12 misiones, el desafío diario, regalos por racha, cofres de estrellas y 8 logros. Todo se guarda en tu navegador: sin descargar, sin cuenta, solo pulsa Jugar.",
  how="Cómo jugar: mantén el GAS para acelerar y subir, y el FRENO para frenar o retroceder. En el aire, el GAS te inclina hacia atrás y el FRENO hacia adelante: aterriza un giro completo para +150 monedas, pero nunca sobre la cabeza del conductor. Vigila el combustible y recoge los bidones rojos. En el móvil, Jugar abre pantalla completa como un juego Android."),
 "pt": dict(locale="pt_PT",
  title="Hill Climb Nova — Jogo de corrida nas colinas grátis online | GoPlayNova",
  desc="Jogue Hill Climb Nova grátis online: dirija jipe, buggy e monster truck por colinas infinitas, pegue combustível e moedas, faça piruetas e desbloqueie deserto, neve e Lua. Sem baixar!",
  kw="hill climb nova, corrida nas colinas, jogo de direção, jogos grátis online, jogar online grátis",
  h1="Hill Climb Nova — Suba, vire e vá o mais longe que puder",
  long="As colinas estão chamando! Em Hill Climb Nova, um jogo gratuito de corrida nas colinas com física que você joga online, você dirige um jipe por colinas onduladas infinitas onde a gravidade é sua maior rival. Dosifique acelerador e freio para subir ladeiras íngremes, decole dos topos e gire no ar para pousar piruetas perfeitas e ganhar moedas bônus. Pegue cada galão vermelho antes de secar o tanque, junte moedas e gemas e supere seu recorde a cada corrida. Gaste suas moedas em 6 veículos — buggy das dunas, picape, Moto X, monster truck e van safari — melhore motor, pneus, tanque e aderência em 10 níveis cada, e abra 4 cenários: campo ensolarado, dunas do deserto, picos de neve e a Lua com baixa gravidade. Complete 12 missões, o desafio diário, presentes por sequência, baús de estrelas e 8 conquistas. Tudo fica salvo no navegador: sem baixar, sem conta, é só apertar Jogar.",
  how="Como jogar: segure o acelerador para acelerar e subir, e o FREIO para frear ou dar ré. No ar, o acelerador inclina para trás e o freio para frente — pouse uma pirueta completa para +150 moedas, mas nunca sobre a cabeça do motorista. Fique de olho no combustível e pegue os galões vermelhos. No celular, Jogar abre em tela cheia como um jogo Android."),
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
                .replace("%%CANONICAL%%", f"{BASE}/{prefix}games/hill-climb-nova/")
                .replace("%%H1%%", seo["h1"]).replace("%%LONG%%", seo["long"])
                .replace("%%HOW%%", seo["how"])
                .replace("%%HOME%%", home).replace("%%ROOT%%", root)
                .replace("%%T%%", json.dumps(i18n[lang], ensure_ascii=False))
                .replace("%%CORE%%", core).replace("%%GAMEJS%%", game))
        out = os.path.join(ROOT, prefix, "games/hill-climb-nova")
        os.makedirs(out, exist_ok=True)
        open(os.path.join(out, "index.html"), "w", encoding="utf-8").write(html)
        print("wrote", out, len(html))
if __name__ == "__main__":
    main()
