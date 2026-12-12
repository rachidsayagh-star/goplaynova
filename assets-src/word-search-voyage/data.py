# -*- coding: utf-8 -*-
# Word banks: 12 themes x 14 words per language, hand-written.
# Display form kept; grid form normalized in core.js (accents stripped, uppercase).
THEMES = ["animals", "fruits", "colors", "nature", "ocean", "space",
          "food", "sports", "music", "travel", "school", "weather"]

BANKS = {
"en": {
 "animals": ["LION","TIGER","ZEBRA","PANDA","KOALA","HORSE","EAGLE","SHARK","WHALE","MONKEY","RABBIT","TURTLE","PENGUIN","GIRAFFE"],
 "fruits": ["APPLE","MANGO","PEACH","GRAPE","LEMON","MELON","BERRY","CHERRY","BANANA","ORANGE","PAPAYA","KIWI","PLUM","FIG"],
 "colors": ["RED","BLUE","GREEN","GOLD","PINK","PURPLE","ORANGE","SILVER","VIOLET","INDIGO","CORAL","IVORY","AMBER","JADE"],
 "nature": ["RIVER","FOREST","MOUNTAIN","VALLEY","ISLAND","DESERT","MEADOW","CANYON","GLACIER","VOLCANO","WATERFALL","LAKE","CLIFF","GROVE"],
 "ocean": ["WAVE","CORAL","PEARL","SHELL","TIDE","REEF","ANCHOR","SAILOR","HARBOR","LAGOON","OCTOPUS","DOLPHIN","SEAHORSE","CURRENT"],
 "space": ["STAR","MOON","MARS","COMET","ORBIT","GALAXY","NEBULA","ROCKET","PLANET","METEOR","ECLIPSE","COSMOS","ASTEROID","TELESCOPE"],
 "food": ["PIZZA","PASTA","SUSHI","BREAD","CHEESE","HONEY","SALAD","SOUP","CAKE","BURGER","PANCAKE","WAFFLE","MUFFIN","TOAST"],
 "sports": ["SOCCER","TENNIS","GOLF","BOXING","SKIING","SURFING","CYCLING","RUNNING","SWIMMING","BASEBALL","VOLLEYBALL","KARATE","ARCHERY","FENCING"],
 "music": ["PIANO","GUITAR","VIOLIN","DRUMS","FLUTE","TRUMPET","HARP","CELLO","BANJO","MELODY","RHYTHM","CHORUS","OPERA","JAZZ"],
 "travel": ["TRAIN","PLANE","HOTEL","BEACH","MAP","TICKET","VOYAGE","ISLAND","CASTLE","MARKET","BRIDGE","TOWER","SAFARI","HARBOR"],
 "school": ["BOOK","PENCIL","RULER","DESK","CLASS","LESSON","TEACHER","STUDENT","LIBRARY","SCIENCE","HISTORY","MATH","ART","MUSIC"],
 "weather": ["RAIN","SNOW","WIND","STORM","CLOUD","SUNNY","FROST","THUNDER","RAINBOW","BREEZE","HAIL","FOG","LIGHTNING","SEASON"],
},
"ar": {
 "animals": ["أسد","نمر","حصان","جمل","ذئب","ثعلب","غزال","فيل","زرافة","قرد","أرنب","سلحفاة","بطريق","صقر"],
 "fruits": ["تفاح","موز","عنب","برتقال","ليمون","بطيخ","خوخ","كرز","مانجو","تين","رمان","فراولة","أناناس","كمثرى"],
 "colors": ["أحمر","أزرق","أخضر","أصفر","وردي","بنفسجي","ذهبي","فضي","برتقالي","أبيض","أسود","بني","رمادي","سماوي"],
 "nature": ["نهر","غابة","جبل","وادي","جزيرة","صحراء","بحيرة","شلال","بركان","سهل","كهف","قمة","واحة","شاطئ"],
 "ocean": ["موج","مرجان","لؤلؤ","صدف","سفينة","شعاب","مرساة","بحار","ميناء","خليج","أخطبوط","دلفين","قرش","حوت"],
 "space": ["نجم","قمر","مريخ","مذنب","مدار","مجرة","سديم","صاروخ","كوكب","شهاب","كسوف","كون","فضاء","تلسكوب"],
 "food": ["بيتزا","معكرونة","خبز","جبن","عسل","سلطة","حساء","كعك","برغر","فطيرة","أرز","تمر","زيتون","قهوة"],
 "sports": ["كرة","تنس","غولف","ملاكمة","تزلج","ركمجة","دراجة","جري","سباحة","كاراتيه","رماية","مبارزة","مصارعة","قفز"],
 "music": ["بيانو","غيتار","كمان","طبل","ناي","بوق","قيثارة","عود","لحن","إيقاع","كورال","أوبرا","جاز","أغنية"],
 "travel": ["قطار","طائرة","فندق","شاطئ","خريطة","تذكرة","رحلة","جزيرة","قلعة","سوق","جسر","برج","سفاري","ميناء"],
 "school": ["كتاب","قلم","مسطرة","مكتب","فصل","درس","معلم","طالب","مكتبة","علوم","تاريخ","رياضيات","رسم","موسيقى"],
 "weather": ["مطر","ثلج","ريح","عاصفة","غيمة","مشمس","صقيع","رعد","قوس","نسيم","برد","ضباب","برق","موسم"],
},
"fr": {
 "animals": ["LION","TIGRE","ZEBRE","PANDA","KOALA","CHEVAL","AIGLE","REQUIN","BALEINE","SINGE","LAPIN","TORTUE","PINGOUIN","GIRAFE"],
 "fruits": ["POMME","MANGUE","PECHE","RAISIN","CITRON","MELON","CERISE","BANANE","ORANGE","PAPAYE","KIWI","PRUNE","FIGUE","POIRE"],
 "colors": ["ROUGE","BLEU","VERT","DORE","ROSE","VIOLET","ORANGE","ARGENT","INDIGO","CORAIL","IVOIRE","AMBRE","JADE","NOIR"],
 "nature": ["RIVIERE","FORET","MONTAGNE","VALLEE","ILE","DESERT","PRAIRIE","CANYON","GLACIER","VOLCAN","CASCADE","LAC","FALAISE","BOIS"],
 "ocean": ["VAGUE","CORAIL","PERLE","COQUILLE","MAREE","RECIF","ANCRE","MARIN","PORT","LAGON","POULPE","DAUPHIN","HIPPOCAMPE","COURANT"],
 "space": ["ETOILE","LUNE","MARS","COMETE","ORBITE","GALAXIE","NEBULEUSE","FUSEE","PLANETE","METEORE","ECLIPSE","COSMOS","ASTEROIDE","TELESCOPE"],
 "food": ["PIZZA","PATES","SUSHI","PAIN","FROMAGE","MIEL","SALADE","SOUPE","GATEAU","BURGER","CREPE","GAUFRE","MUFFIN","TOAST"],
 "sports": ["FOOT","TENNIS","GOLF","BOXE","SKI","SURF","VELO","COURSE","NATATION","BASEBALL","VOLLEY","KARATE","TIR","ESCRIME"],
 "music": ["PIANO","GUITARE","VIOLON","TAMBOUR","FLUTE","TROMPETTE","HARPE","CELLO","BANJO","MELODIE","RYTHME","CHORALE","OPERA","JAZZ"],
 "travel": ["TRAIN","AVION","HOTEL","PLAGE","CARTE","BILLET","VOYAGE","ILE","CHATEAU","MARCHE","PONT","TOUR","SAFARI","PORT"],
 "school": ["LIVRE","CRAYON","REGLE","BUREAU","CLASSE","LECON","PROF","ELEVE","BIBLIOTHEQUE","SCIENCE","HISTOIRE","MATHS","ART","MUSIQUE"],
 "weather": ["PLUIE","NEIGE","VENT","ORAGE","NUAGE","SOLEIL","GEL","TONNERRE","ARC","BRISE","GRELE","BROUILLARD","ECLAIR","SAISON"],
},
"es": {
 "animals": ["LEON","TIGRE","CEBRA","PANDA","KOALA","CABALLO","AGUILA","TIBURON","BALLENA","MONO","CONEJO","TORTUGA","PINGUINO","JIRAFA"],
 "fruits": ["MANZANA","MANGO","MELOCOTON","UVA","LIMON","MELON","CEREZA","PLATANO","NARANJA","PAPAYA","KIWI","CIRUELA","HIGO","PERA"],
 "colors": ["ROJO","AZUL","VERDE","DORADO","ROSA","MORADO","NARANJA","PLATA","INDIGO","CORAL","MARFIL","AMBAR","JADE","NEGRO"],
 "nature": ["RIO","BOSQUE","MONTANA","VALLE","ISLA","DESIERTO","PRADO","CANON","GLACIAR","VOLCAN","CASCADA","LAGO","ACANTILADO","ARBOLEDA"],
 "ocean": ["OLA","CORAL","PERLA","CONCHA","MAREA","ARRECIFE","ANCLA","MARINERO","PUERTO","LAGUNA","PULPO","DELFIN","CABALLITO","CORRIENTE"],
 "space": ["ESTRELLA","LUNA","MARTE","COMETA","ORBITA","GALAXIA","NEBULOSA","COHETE","PLANETA","METEORO","ECLIPSE","COSMOS","ASTEROIDE","TELESCOPIO"],
 "food": ["PIZZA","PASTA","SUSHI","PAN","QUESO","MIEL","ENSALADA","SOPA","PASTEL","HAMBURGUESA","TORTITA","GOFRE","MUFFIN","TOSTADA"],
 "sports": ["FUTBOL","TENIS","GOLF","BOXEO","ESQUI","SURF","CICLISMO","CARRERA","NATACION","BEISBOL","VOLEIBOL","KARATE","TIRO","ESGRIMA"],
 "music": ["PIANO","GUITARRA","VIOLIN","TAMBOR","FLAUTA","TROMPETA","ARPA","CHELO","BANJO","MELODIA","RITMO","CORO","OPERA","JAZZ"],
 "travel": ["TREN","AVION","HOTEL","PLAYA","MAPA","BILLETE","VIAJE","ISLA","CASTILLO","MERCADO","PUENTE","TORRE","SAFARI","PUERTO"],
 "school": ["LIBRO","LAPIZ","REGLA","ESCRITORIO","CLASE","LECCION","PROFESOR","ALUMNO","BIBLIOTECA","CIENCIA","HISTORIA","MATES","ARTE","MUSICA"],
 "weather": ["LLUVIA","NIEVE","VIENTO","TORMENTA","NUBE","SOLEADO","HELADA","TRUENO","ARCOIRIS","BRISA","GRANIZO","NIEBLA","RELAMPAGO","ESTACION"],
},
"pt": {
 "animals": ["LEAO","TIGRE","ZEBRA","PANDA","COALA","CAVALO","AGUIA","TUBARAO","BALEIA","MACACO","COELHO","TARTARUGA","PINGUIM","GIRAFA"],
 "fruits": ["MACA","MANGA","PESSEGO","UVA","LIMAO","MELAO","CEREJA","BANANA","LARANJA","MAMAO","KIWI","AMEIXA","FIGO","PERA"],
 "colors": ["VERMELHO","AZUL","VERDE","DOURADO","ROSA","ROXO","LARANJA","PRATA","INDIGO","CORAL","MARFIM","AMBAR","JADE","PRETO"],
 "nature": ["RIO","FLORESTA","MONTANHA","VALE","ILHA","DESERTO","PRADO","CANION","GELEIRA","VULCAO","CASCATA","LAGO","PENHASCO","BOSQUE"],
 "ocean": ["ONDA","CORAL","PEROLA","CONCHA","MARE","RECIFE","ANCORA","MARINHEIRO","PORTO","LAGOA","POLVO","GOLFINHO","CAVALO","CORRENTE"],
 "space": ["ESTRELA","LUA","MARTE","COMETA","ORBITA","GALAXIA","NEBULOSA","FOGUETE","PLANETA","METEORO","ECLIPSE","COSMOS","ASTEROIDE","TELESCOPIO"],
 "food": ["PIZZA","MASSA","SUSHI","PAO","QUEIJO","MEL","SALADA","SOPA","BOLO","HAMBURGUER","PANQUECA","WAFFLE","MUFFIN","TORRADA"],
 "sports": ["FUTEBOL","TENIS","GOLFE","BOXE","ESQUI","SURFE","CICLISMO","CORRIDA","NATACAO","BEISEBOL","VOLEI","KARATE","TIRO","ESGRIMA"],
 "music": ["PIANO","GUITARRA","VIOLINO","TAMBOR","FLAUTA","TROMPETE","HARPA","VIOLONCELO","BANJO","MELODIA","RITMO","CORO","OPERA","JAZZ"],
 "travel": ["TREM","AVIAO","HOTEL","PRAIA","MAPA","BILHETE","VIAGEM","ILHA","CASTELO","MERCADO","PONTE","TORRE","SAFARI","PORTO"],
 "school": ["LIVRO","LAPIS","REGUA","MESA","AULA","LICAO","PROFESSOR","ALUNO","BIBLIOTECA","CIENCIA","HISTORIA","MATEMATICA","ARTE","MUSICA"],
 "weather": ["CHUVA","NEVE","VENTO","TEMPESTADE","NUVEM","SOL","GEADA","TROVAO","ARCOIRIS","BRISA","GRANIZO","NEVOEIRO","RELAMPAGO","ESTACAO"],
},
}

# fix accidental non-words
BANKS["ar"]["sports"][5] = "أمواج"
BANKS["pt"]["ocean"][12] = "CAVALO-MARINHO".replace("-MARINHO", "")  # keep <=9 letters: CAVALO dup guard below
BANKS["pt"]["ocean"][12] = "ESTRELA-DO-MAR".split("-")[0] + "MAR"  # ESTRELAMAR too long -> use below
BANKS["pt"]["ocean"][12] = "MEDUSA"
BANKS["es"]["ocean"][12] = "MEDUSA"
