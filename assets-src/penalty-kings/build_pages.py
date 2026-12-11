#!/usr/bin/env python3
import json, os
ROOT=os.path.expanduser("~/workspace/goplaynova")
SRC=os.path.join(ROOT,"assets-src/penalty-kings")
tpl=open(os.path.join(SRC,"game_template.html"),encoding="utf-8").read()
js=open(os.path.join(SRC,"game.js"),encoding="utf-8").read()

T={
"en":dict(tapStart="Tap to start",how="Swipe up from the ball to shoot — curve your swipe to bend the ball into the corners. Beat 8 national teams in the Tournament, curl free kicks over the wall, and complete the daily challenge!",
 shop="Shop",daily="Daily",gifts="Gifts",achv="Awards",menu="Menu",tourney="Tournament",freekick="Free Kicks",
 round="Round {n}/8",scoreTarget="Score {n} goals",swipeHint="👆 Swipe up from the ball to shoot!",
 goal="GOAL",saved="Saved by the keeper!",post="Off the post!",wall="Blocked by the wall!",miss="Missed!",
 matchWon="Match won!",matchLost="Match lost",champion="CHAMPION!",championText="You conquered all 8 teams!",
 scoredOf="You scored {a} of {b} penalties",nextMatch="Next match ▶",retry="Retry match",playAgain="Play again ▶",
 points="pts",dailyDone="Daily challenge complete — chest earned!",
 balls="Balls",kits="Kits",stadiums="Stadiums",ball0="Classic Ball",ball1="Fire Ball",ball2="Galaxy Ball",ball3="Golden Ball",
 kit0="Red Kit",kit1="Blue Kit",kit2="Gold Kit",stad0="Day Stadium",stad1="Night Stadium",
 owned="Owned",selected="Selected ✓",select="Select",locked="Locked",
 dailyGift="Daily gift",streakDays="Day streak: {n}",comeTomorrow="Come back tomorrow",claim="Claim",
 starChest="Star chest",chestReady="{n} chest ready to open!",chestHint="Win matches & daily challenges",
 team0="Morocco",team1="Japan",team2="USA",team3="Netherlands",team4="Spain",team5="Germany",team6="Argentina",team7="Brazil",
 a1="First Goal — score a penalty",a2="Striker — score 25 goals",a3="Penalty King — score 100 goals",
 a4="On Fire — 5 goals in a row",a5="Champion — win the Tournament",a6="Semifinalist — reach round 5",
 a7="Loyal — 7-day gift streak",a8="Collector — own all 4 balls",lockedAchv="Locked",unlocked="Unlocked ✓",close="Close"),
"ar":dict(tapStart="انقر للبدء",how="مرّر إصبعك من الكرة إلى الأعلى للتسديد — واجعل التمرير منحنيًا لتقويس الكرة نحو الزوايا. اهزم 8 منتخبات في البطولة، وسدّد الركلات الحرة فوق الحائط، وأكمل التحدي اليومي!",
 shop="المتجر",daily="اليومي",gifts="الهدايا",achv="الجوائز",menu="القائمة",tourney="البطولة",freekick="الركلات الحرة",
 round="الجولة {n}/8",scoreTarget="سجّل {n} أهداف",swipeHint="👆 مرّر من الكرة إلى الأعلى للتسديد!",
 goal="هدف",saved="تصدّى لها الحارس!",post="اصطدمت بالقائم!",wall="اصطدمت بالحائط!",miss="خارج المرمى!",
 matchWon="فزت بالمباراة!",matchLost="خسرت المباراة",champion="البطل!",championText="لقد قهرت المنتخبات الثمانية كلها!",
 scoredOf="سجّلت {a} من {b} ركلات جزاء",nextMatch="المباراة التالية ▶",retry="إعادة المباراة",playAgain="العب مجددًا ▶",
 points="نقطة",dailyDone="اكتمل التحدي اليومي — ربحت صندوقًا!",
 balls="الكرات",kits="الأطقم",stadiums="الملاعب",ball0="الكرة الكلاسيكية",ball1="كرة النار",ball2="كرة المجرة",ball3="الكرة الذهبية",
 kit0="الطقم الأحمر",kit1="الطقم الأزرق",kit2="الطقم الذهبي",stad0="ملعب النهار",stad1="ملعب الليل",
 owned="مملوك",selected="مُختار ✓",select="اختيار",locked="مقفل",
 dailyGift="هدية يومية",streakDays="أيام متتالية: {n}",comeTomorrow="عد غدًا",claim="استلام",
 starChest="صندوق النجوم",chestReady="{n} صندوق جاهز للفتح!",chestHint="اربح المباريات والتحديات اليومية",
 team0="المغرب",team1="اليابان",team2="أمريكا",team3="هولندا",team4="إسبانيا",team5="ألمانيا",team6="الأرجنتين",team7="البرازيل",
 a1="الهدف الأول — سجّل ركلة جزاء",a2="المهاجم — سجّل 25 هدفًا",a3="ملك الجزاء — سجّل 100 هدف",
 a4="مشتعل — 5 أهداف متتالية",a5="البطل — اربح البطولة",a6="نصف النهائي — بلّغ الجولة 5",
 a7="المخلص — هدايا 7 أيام متتالية",a8="الجامع — امتلك الكرات الأربع",lockedAchv="مقفل",unlocked="تم الفتح ✓",close="إغلاق"),
"fr":dict(tapStart="Touchez pour commencer",how="Glissez vers le haut depuis le ballon pour tirer — courbez le geste pour enrouler le ballon dans les coins. Battez 8 équipes nationales en Tournoi, enroulez les coups francs par-dessus le mur et relevez le défi quotidien !",
 shop="Boutique",daily="Quotidien",gifts="Cadeaux",achv="Trophées",menu="Menu",tourney="Tournoi",freekick="Coups Francs",
 round="Manche {n}/8",scoreTarget="Marquez {n} buts",swipeHint="👆 Glissez vers le haut depuis le ballon !",
 goal="BUT",saved="Arrêté par le gardien !",post="Sur le poteau !",wall="Bloqué par le mur !",miss="À côté !",
 matchWon="Match gagné !",matchLost="Match perdu",champion="CHAMPION !",championText="Vous avez vaincu les 8 équipes !",
 scoredOf="Vous avez marqué {a} penaltys sur {b}",nextMatch="Match suivant ▶",retry="Rejouer le match",playAgain="Rejouer ▶",
 points="pts",dailyDone="Défi quotidien terminé — coffre gagné !",
 balls="Ballons",kits="Tenues",stadiums="Stades",ball0="Ballon Classique",ball1="Ballon de Feu",ball2="Ballon Galaxie",ball3="Ballon Doré",
 kit0="Tenue Rouge",kit1="Tenue Bleue",kit2="Tenue Dorée",stad0="Stade de Jour",stad1="Stade de Nuit",
 owned="Possédé",selected="Sélectionné ✓",select="Choisir",locked="Verrouillé",
 dailyGift="Cadeau quotidien",streakDays="Jours de suite : {n}",comeTomorrow="Revenez demain",claim="Réclamer",
 starChest="Coffre étoile",chestReady="{n} coffre prêt à ouvrir !",chestHint="Gagnez des matchs et défis quotidiens",
 team0="Maroc",team1="Japon",team2="USA",team3="Pays-Bas",team4="Espagne",team5="Allemagne",team6="Argentine",team7="Brésil",
 a1="Premier But — marquez un penalty",a2="Buteur — 25 buts",a3="Roi du Penalty — 100 buts",
 a4="En Feu — 5 buts de suite",a5="Champion — gagnez le Tournoi",a6="Demi-finaliste — manche 5",
 a7="Fidèle — 7 jours de cadeaux",a8="Collectionneur — les 4 ballons",lockedAchv="Verrouillé",unlocked="Débloqué ✓",close="Fermer"),
"es":dict(tapStart="Toca para empezar",how="Desliza hacia arriba desde el balón para tirar: curva el gesto para meter el balón en las esquinas. Vence a 8 selecciones en el Torneo, lanza tiros libres por encima de la barrera y completa el reto diario.",
 shop="Tienda",daily="Diario",gifts="Regalos",achv="Premios",menu="Menú",tourney="Torneo",freekick="Tiros Libres",
 round="Ronda {n}/8",scoreTarget="Marca {n} goles",swipeHint="👆 ¡Desliza hacia arriba desde el balón!",
 goal="¡GOL",saved="¡Parada del portero!",post="¡Al poste!",wall="¡Bloqueado por la barrera!",miss="¡Fuera!",
 matchWon="¡Partido ganado!",matchLost="Partido perdido",champion="¡CAMPEÓN!",championText="¡Conquistaste las 8 selecciones!",
 scoredOf="Marcaste {a} de {b} penaltis",nextMatch="Siguiente partido ▶",retry="Reintentar partido",playAgain="Jugar otra vez ▶",
 points="pts",dailyDone="Reto diario completado: ¡cofre ganado!",
 balls="Balones",kits="Equipaciones",stadiums="Estadios",ball0="Balón Clásico",ball1="Balón de Fuego",ball2="Balón Galaxia",ball3="Balón Dorado",
 kit0="Equipación Roja",kit1="Equipación Azul",kit2="Equipación Dorada",stad0="Estadio de Día",stad1="Estadio de Noche",
 owned="Tuyo",selected="Seleccionado ✓",select="Elegir",locked="Bloqueado",
 dailyGift="Regalo diario",streakDays="Días seguidos: {n}",comeTomorrow="Vuelve mañana",claim="Reclamar",
 starChest="Cofre estrella",chestReady="¡{n} cofre listo para abrir!",chestHint="Gana partidos y retos diarios",
 team0="Marruecos",team1="Japón",team2="EE. UU.",team3="Países Bajos",team4="España",team5="Alemania",team6="Argentina",team7="Brasil",
 a1="Primer Gol — marca un penalti",a2="Delantero — 25 goles",a3="Rey del Penalti — 100 goles",
 a4="En Racha — 5 goles seguidos",a5="Campeón — gana el Torneo",a6="Semifinalista — ronda 5",
 a7="Fiel — 7 días de regalos",a8="Coleccionista — los 4 balones",lockedAchv="Bloqueado",unlocked="Desbloqueado ✓",close="Cerrar"),
"pt":dict(tapStart="Toque para começar",how="Deslize para cima a partir da bola para chutar — curve o gesto para colocar a bola nos cantos. Vença 8 seleções no Torneio, bata livres por cima da barreira e complete o desafio diário!",
 shop="Loja",daily="Diário",gifts="Presentes",achv="Prémios",menu="Menu",tourney="Torneio",freekick="Livres Diretos",
 round="Ronda {n}/8",scoreTarget="Marque {n} golos",swipeHint="👆 Deslize para cima a partir da bola!",
 goal="GOLO",saved="Defesa do guarda-redes!",post="No poste!",wall="Bloqueado pela barreira!",miss="Para fora!",
 matchWon="Jogo ganho!",matchLost="Jogo perdido",champion="CAMPEÃO!",championText="Conquistou as 8 seleções!",
 scoredOf="Marcou {a} de {b} penáltis",nextMatch="Próximo jogo ▶",retry="Repetir jogo",playAgain="Jogar outra vez ▶",
 points="pts",dailyDone="Desafio diário completo — baú ganho!",
 balls="Bolas",kits="Equipamentos",stadiums="Estádios",ball0="Bola Clássica",ball1="Bola de Fogo",ball2="Bola Galáxia",ball3="Bola Dourada",
 kit0="Equipamento Vermelho",kit1="Equipamento Azul",kit2="Equipamento Dourado",stad0="Estádio de Dia",stad1="Estádio de Noite",
 owned="Seu",selected="Selecionado ✓",select="Escolher",locked="Bloqueado",
 dailyGift="Presente diário",streakDays="Dias seguidos: {n}",comeTomorrow="Volte amanhã",claim="Resgatar",
 starChest="Baú estrela",chestReady="{n} baú pronto para abrir!",chestHint="Vença jogos e desafios diários",
 team0="Marrocos",team1="Japão",team2="EUA",team3="Países Baixos",team4="Espanha",team5="Alemanha",team6="Argentina",team7="Brasil",
 a1="Primeiro Golo — marque um penálti",a2="Avançado — 25 golos",a3="Rei do Penálti — 100 golos",
 a4="Em Chamas — 5 golos seguidos",a5="Campeão — vença o Torneio",a6="Semifinalista — ronda 5",
 a7="Fiel — 7 dias de presentes",a8="Colecionador — as 4 bolas",lockedAchv="Bloqueado",unlocked="Desbloqueado ✓",close="Fechar"),
}

SEO={
"en":dict(locale="en_US",
 title="Penalty Kings — Free Soccer Penalty Kick Game Online | GoPlayNova",
 desc="Play Penalty Kings free online: swipe to shoot penalties with curve, beat AI goalkeepers, win the 8-team Tournament, curl free kicks over the wall and unlock balls, kits and stadiums. No download!",
 kw="penalty kings, penalty kick game, soccer penalty game, football penalty, free kick game, soccer game, football game, goalkeeper game, free online games, play online free, sports games",
 h1="Penalty Kings — Swipe, Curve and Score Against the Keeper",
 p1="Welcome to Penalty Kings, a free soccer penalty game you play online in your browser! Stand on the penalty spot, swipe up from the ball to shoot, and bend your swipe to curl the ball into the top corners where no goalkeeper can reach. The keeper reads your shot and dives — the better your placement, the harder the save. Climb the Tournament ladder against 8 national teams from Morocco to Brazil, each with a smarter, faster goalkeeper.",
 p2="How to play: swipe up from the ball — direction aims the shot, speed adds power, and a curved swipe bends the ball in flight. In Free Kick mode, lift the ball over the defensive wall or curl it around. Earn coins for every goal, open star chests, claim daily gifts, complete the seeded daily challenge, earn 8 achievements and unlock fire, galaxy and golden balls, new kits and a floodlit night stadium. Progress saves in your browser: no download, no sign-up, just press Play. On phone, Play opens fullscreen like an Android game."),
"ar":dict(locale="ar_SA",
 title="Penalty Kings — لعبة ركلات جزاء كرة قدم مجانية على الإنترنت | GoPlayNova",
 desc="العب Penalty Kings مجانًا على الإنترنت: مرّر للتسديد مع التقويس، وتغلّب على حراس المرمى بالذكاء الاصطناعي، واربح بطولة 8 منتخبات، وسدّد الركلات الحرة فوق الحائط وافتح كرات وأطقمًا وملاعب. دون تحميل!",
 kw="ركلات جزاء, لعبة ركلات جزاء, كرة قدم, لعبة كرة قدم, ركلات حرة, حارس مرمى, ألعاب أونلاين مجانية, العب أونلاين مجانا, ألعاب رياضية, العاب كرة قدم",
 h1="Penalty Kings — مرّر وقوّس وسجّل في مرمى الحارس",
 p1="مرحبًا بك في Penalty Kings، لعبة ركلات جزاء كرة قدم مجانية تلعبها على الإنترنت في متصفحك! قف على نقطة الجزاء ومرّر إصبعك من الكرة إلى الأعلى للتسديد، واجعل التمرير منحنيًا لتقويس الكرة نحو الزوايا العليا حيث لا يصل أي حارس. يقرأ الحارس تسديدتك ويرتمي — وكلما كان توجيهك أدقّ صعُب التصدي. اصعد سلّم البطولة ضد 8 منتخبات من المغرب إلى البرازيل، لكل منها حارس أذكى وأسرع.",
 p2="طريقة اللعب: مرّر من الكرة إلى الأعلى — الاتجاه يوجّه التسديدة والسرعة تضيف القوة والتمرير المنحني يقوّس الكرة في الهواء. وفي وضع الركلات الحرة ارفع الكرة فوق الحائط الدفاعي أو قوّسها حوله. اكسب العملات مع كل هدف وافتح صناديق النجوم واستلم الهدايا اليومية وأكمل التحدي اليومي وحقّق 8 إنجازات وافتح كرات النار والمجرة والذهبية وأطقمًا جديدة وملعبًا ليليًا مضاءً. يُحفظ تقدمك في متصفحك: دون تحميل ودون تسجيل، فقط اضغط العب. وعلى الهاتف يفتح اللعب بملء الشاشة مثل لعبة أندرويد."),
"fr":dict(locale="fr_FR",
 title="Penalty Kings — Jeu de Penaltys de Football Gratuit en Ligne | GoPlayNova",
 desc="Jouez à Penalty Kings gratuitement en ligne : glissez pour tirer des penaltys avec effet, battez les gardiens IA, gagnez le Tournoi des 8 équipes, enroulez les coups francs par-dessus le mur et débloquez ballons, tenues et stades. Sans téléchargement !",
 kw="penalty kings, jeu de penaltys, penalty football, coup franc, jeu de football, gardien de but, jeux en ligne gratuits, jouer en ligne gratuit, jeux de sport",
 h1="Penalty Kings — Glissez, Enroulez et Marquez face au Gardien",
 p1="Bienvenue dans Penalty Kings, un jeu de penaltys de football gratuit dans votre navigateur ! Placez-vous sur le point de penalty, glissez vers le haut depuis le ballon pour tirer, et courbez le geste pour enrouler le ballon dans les lucarnes hors de portée du gardien. Le gardien lit votre tir et plonge — plus votre placement est précis, plus l'arrêt est difficile. Grimpez le Tournoi contre 8 équipes nationales, du Maroc au Brésil, chacune avec un gardien plus malin et plus rapide.",
 p2="Comment jouer : glissez vers le haut depuis le ballon — la direction vise, la vitesse donne la puissance et un geste courbé enroule le ballon en vol. En mode Coups Francs, faites passer le ballon par-dessus le mur ou contournez-le. Gagnez des pièces à chaque but, ouvrez des coffres étoiles, réclamez des cadeaux quotidiens, relevez le défi du jour, obtenez 8 trophées et débloquez les ballons feu, galaxie et doré, de nouvelles tenues et un stade de nuit sous les projecteurs. Progression sauvegardée dans le navigateur : sans téléchargement, sans inscription, appuyez sur Jouer. Sur mobile, le plein écran donne une vraie sensation d'application Android."),
"es":dict(locale="es_ES",
 title="Penalty Kings — Juego de Penaltis de Fútbol Gratis Online | GoPlayNova",
 desc="Juega a Penalty Kings gratis online: desliza para tirar penaltis con efecto, vence a porteros con IA, gana el Torneo de 8 selecciones, lanza tiros libres por encima de la barrera y desbloquea balones, equipaciones y estadios. ¡Sin descargar!",
 kw="penalty kings, juego de penaltis, penalti fútbol, tiro libre, juego de fútbol, portero, juegos gratis online, jugar online gratis, juegos de deportes",
 h1="Penalty Kings — Desliza, Curva y Marca ante el Portero",
 p1="¡Bienvenido a Penalty Kings, un juego de penaltis de fútbol gratis en tu navegador! Colócate en el punto de penalti, desliza hacia arriba desde el balón para tirar y curva el gesto para meter el balón en las escuadras donde ningún portero llega. El portero lee tu tiro y se lanza: cuanto mejor coloques el balón, más difícil será la parada. Sube en el Torneo contra 8 selecciones, de Marruecos a Brasil, cada una con un portero más listo y rápido.",
 p2="Cómo jugar: desliza hacia arriba desde el balón: la dirección apunta, la velocidad da potencia y un gesto curvo dobla el balón en el aire. En el modo Tiros Libres, eleva el balón por encima de la barrera o rodéala con efecto. Gana monedas con cada gol, abre cofres estrella, reclama regalos diarios, completa el reto del día, consigue 8 premios y desbloquea los balones de fuego, galaxia y dorado, nuevas equipaciones y un estadio nocturno con focos. Tu progreso se guarda en el navegador: sin descargar, sin registro, solo pulsa Jugar. En el móvil, la pantalla completa se siente como un juego de Android."),
"pt":dict(locale="pt_PT",
 title="Penalty Kings — Jogo de Penáltis de Futebol Grátis Online | GoPlayNova",
 desc="Jogue Penalty Kings grátis online: deslize para bater penáltis com efeito, vença guarda-redes com IA, ganhe o Torneio de 8 seleções, bata livres por cima da barreira e desbloqueie bolas, equipamentos e estádios. Sem download!",
 kw="penalty kings, jogo de penáltis, penálti futebol, livre direto, jogo de futebol, guarda-redes, jogos grátis online, jogar online grátis, jogos de desporto",
 h1="Penalty Kings — Deslize, Curve e Marque frente ao Guarda-Redes",
 p1="Bem-vindo ao Penalty Kings, um jogo de penáltis de futebol grátis no seu navegador! Coloque-se na marca de penálti, deslize para cima a partir da bola para chutar e curve o gesto para colocar a bola nos ângulos superiores onde nenhum guarda-redes chega. O guarda-redes lê o seu remate e mergulha — quanto melhor a colocação, mais difícil a defesa. Suba no Torneio contra 8 seleções, de Marrocos ao Brasil, cada uma com um guarda-redes mais esperto e rápido.",
 p2="Como jogar: deslize para cima a partir da bola — a direção aponta, a velocidade dá potência e um gesto curvo dobra a bola em voo. No modo Livres Diretos, eleve a bola por cima da barreira ou contorne-a com efeito. Ganhe moedas com cada golo, abra baús estrela, resgate presentes diários, complete o desafio do dia, conquiste 8 prémios e desbloqueie as bolas de fogo, galáxia e dourada, novos equipamentos e um estádio noturno com projetores. O progresso fica guardado no navegador: sem download, sem registo, basta carregar em Jogar. No telemóvel, o ecrã inteiro parece um jogo Android."),
}

for lang in ["en","ar","fr","es","pt"]:
    s=SEO[lang]
    rel="../../" if lang=="en" else "../../../"
    home="../../" if lang=="en" else "../"
    canon="https://goplaynova.com/"+("" if lang=="en" else lang+"/")+"games/penalty-kings/"
    html=tpl.replace("%%LANG%%",lang).replace("%%DIR%%",' dir="rtl"' if lang=="ar" else "")
    html=html.replace("%%TITLE%%",s["title"]).replace("%%DESC%%",s["desc"])
    html=html.replace("%%KEYWORDS%%",s["kw"]).replace("%%CANON%%",canon)
    html=html.replace("%%LOCALE%%",s["locale"]).replace("%%REL%%",rel).replace("%%HOME%%",home)
    html=html.replace("%%H1%%",s["h1"]).replace("%%P1%%",s["p1"]).replace("%%P2%%",s["p2"])
    html=html.replace("%%TJSON%%",json.dumps(T[lang],ensure_ascii=False))
    html=html.replace("%%GAMEJS%%",js)
    out=os.path.join(ROOT,"games/penalty-kings/index.html") if lang=="en" \
        else os.path.join(ROOT,lang,"games/penalty-kings/index.html")
    os.makedirs(os.path.dirname(out),exist_ok=True)
    open(out,"w",encoding="utf-8").write(html)
    print(out,len(html))
