"use strict";
/*CORE-START*/
// ---------- Pure game logic (unit-tested headlessly) ----------
function mulberry32(seed){let a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
// Obstacle types: barrier/cones = jump, overhead = roll, train = lane blocker (length in metres)
const OBS={
  barrier:{len:1.2,need:'jump'},
  cones:{len:1.2,need:'jump'},
  overhead:{len:1.2,need:'roll'},
  train:{len:16,need:'block'}
};
// A "row" is {dist, cells:[type|null,type|null,type|null]}. Fairness: BFS over
// z-slices; a slice is passable in a lane with an action if no obstacle there
// forbids it. Lane changes need ~5m of travel; jump/roll can start anywhere.
function rowPassable(row,lane,action){
  const c=row.cells[lane]; if(!c) return true;
  const need=OBS[c].need;
  if(need==='block') return false;
  if(need==='jump') return action==='jump';
  if(need==='roll') return action==='roll';
  return true;
}
function survivable(rows){
  // rows sorted by dist; trains extend OBS.train.len beyond their dist.
  const slices=[];
  for(const r of rows){
    const end=r.dist+Math.max(...r.cells.map(c=>c?OBS[c].len:0));
    slices.push({dist:r.dist,row:r,end});
  }
  // state: set of "lane" reachable just after each slice; check overlap windows
  let reachable=new Set([0,1,2]);
  let prevEnd=-10;
  for(const s of slices){
    const gap=s.dist-prevEnd; // metres to reposition before this slice
    const canShift=gap>=9?2:(gap>=4.5?1:0);
    const next=new Set();
    for(let lane=0;lane<3;lane++){
      let fromOk=false;
      for(const pl of reachable) if(Math.abs(pl-lane)<=canShift) fromOk=true;
      if(!fromOk) continue;
      for(const act of ['run','jump','roll']){
        if(rowPassable(s.row,lane,act)){next.add(lane);break;}
      }
    }
    if(next.size===0) return false;
    reachable=next; prevEnd=Math.max(prevEnd,s.end);
  }
  return true;
}
// Generate one obstacle row at distance d. difficulty 0..1.
function genRow(rng,d,diff){
  const cells=[null,null,null];
  const roll=rng();
  const trainP=0.10+diff*0.16;
  if(roll<trainP){
    // one train (sometimes two at high difficulty, never three)
    const lanes=[0,1,2].sort(()=>rng()-0.5);
    cells[lanes[0]]='train';
    if(diff>0.45&&rng()<0.4) cells[lanes[1]]='train';
    // other free lanes may get a jump/roll obstacle, but keep >=1 fully free lane
    const free=lanes.filter(l=>!cells[l]);
    if(free.length>1&&rng()<0.5) cells[free[0]]=rng()<0.6?'barrier':'overhead';
  }else if(roll<trainP+0.30){
    // uniform-action wall: same need across blocked lanes (jump all / roll all)
    const type=rng()<0.55?(rng()<0.75?'barrier':'cones'):'overhead';
    const n=rng()<0.35+diff*0.4?3:2;
    const lanes=[0,1,2].sort(()=>rng()-0.5);
    for(let i=0;i<n;i++) cells[lanes[i]]=type;
  }else{
    // mixed: block 1-2 lanes, always leave a free lane
    const lanes=[0,1,2].sort(()=>rng()-0.5);
    const n=rng()<0.3+diff*0.45?2:1;
    for(let i=0;i<n;i++){
      const r=rng();
      cells[lanes[i]]=r<0.45?'barrier':(r<0.7?'overhead':'cones');
    }
  }
  return {dist:d,cells};
}
// Generate a whole segment stream and prove it survivable (retry rows that break it).
function genTrack(rng,startDist,count,diffFn){
  const rows=[]; let d=startDist;
  for(let i=0;i<count;i++){
    const diff=diffFn(d);
    let row=null;
    for(let tries=0;tries<24;tries++){
      const cand=genRow(rng,d,diff);
      if(survivable(rows.concat([cand]))){row=cand;break;}
    }
    if(!row) row={dist:d,cells:[null,null,null]};
    rows.push(row);
    d+=Math.max(13,26-diff*11)*(0.85+rng()*0.4);
  }
  return {rows,nextDist:d};
}
// Collision: player state vs obstacle type. jumpH in metres (0 = grounded).
function collides(type,jumpH,rolling,flying){
  if(flying) return false;
  const need=OBS[type].need;
  if(need==='block') return true;
  if(need==='jump') return jumpH<(type==='cones'?0.80:1.0);
  if(need==='roll') return !rolling||jumpH>0.28;
  return false;
}
// Missions: 40, types cycle, targets scale. stat keys map to run/lifetime stats.
const MISSION_TYPES=['distRun','coinsRun','scoreRun','nearRun','powerRun','distTotal','coinsTotal','runs'];
function missionDef(i){ // i = 0..39
  const type=MISSION_TYPES[i%MISSION_TYPES.length];
  const tier=Math.floor(i/MISSION_TYPES.length); // 0..4
  const targets={
    distRun:[400,900,1600,2600,4000],
    coinsRun:[30,70,130,220,350],
    scoreRun:[1500,4000,9000,18000,32000],
    nearRun:[3,8,15,25,40],
    powerRun:[2,5,9,14,20],
    distTotal:[2000,6000,15000,35000,70000],
    coinsTotal:[200,600,1500,3500,7000],
    runs:[3,10,25,50,100]
  };
  return {i,type,target:targets[type][tier],reward:60+tier*50+(i%8)*10,theme:Math.min(2,Math.floor(i/14))};
}
function missionProgress(def,run,life){
  switch(def.type){
    case 'distRun': return Math.floor(run.dist);
    case 'coinsRun': return run.coins;
    case 'scoreRun': return Math.floor(run.score);
    case 'nearRun': return run.near;
    case 'powerRun': return run.powers;
    case 'distTotal': return Math.floor(life.dist);
    case 'coinsTotal': return life.coins;
    case 'runs': return life.runs;
  }
  return 0;
}
const CHAR_COSTS=[0,300,600,1000,1500,2500];
const HEADSTART_COSTS={magnet:80,shield:100,sneakers:80,jetpack:150};
function buyCharacter(save,idx){
  if(save.owned[idx]){save.char=idx;return {ok:true,equipped:true};}
  const cost=CHAR_COSTS[idx];
  if(save.coins<cost) return {ok:false,reason:'coins'};
  save.coins-=cost; save.owned[idx]=true; save.char=idx;
  return {ok:true,bought:true};
}
function streakReward(streak){return [50,75,100,150,200,300,500][Math.min(streak,7)-1]||50;}
function dailyTarget(dateStr){const r=mulberry32(hashStr('subway-daily-'+dateStr));return 6000+Math.floor(r()*6000);}
function dateKey(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
/*CORE-END*/
const $=id=>document.getElementById(id);
const assetRoot=document.currentScript.dataset.assetRoot;
const siteRoot=assetRoot.replace(/assets\/$/,'');
const mediaRoot='https://pub-4fb020d95d7547a49f4fcc62f6c7b1ce.r2.dev/assets/';
const IMG=mediaRoot+'images/subway-sprint/v8/', AUD=mediaRoot+'audio/subway-sprint/v8/';
const MODELS=mediaRoot+'models/subway-sprint/v8/';
const I18N={
en:{loadingRunner:'Loading runner…',chaseStarted:'Police pursuit! Avoid another collision',escapedChase:'You escaped the police!',tapStart:'Tap to start',tagline:'Dodge the trains, grab the coins, and sprint as far as you can!',play:'Play',missions:'Missions',daily:'Daily challenge',runners:'Runners',gifts:'Gifts & calendar',chestReady:'Chest ready!',missionsNote:'Complete missions in any run to earn coins. A chest opens every 10 missions!',yourCoins:'Your coins',close:'Close',retry:'↻ Run again',menu:'Menu',pauseTitle:'Paused',resume:'Resume',chestTitle:'⭐ Mission Chest!',claim:'🎁 Claim',
landingGrace:'Safe landing',score:'Score',best:'Best',dist:'Distance',coinsEarned:'Coins',newBest:'🎉 New personal best!',runOver:'🏁 Run over!',crashed:'💥 Crash!',dailyWin:'🏆 Daily challenge complete!',dailyTarget:'Daily target',target:'Target',nearMiss:'Near miss +25',shieldSaved:'🛡 Shield saved you!',powerNames:{magnet:'🧲 Magnet',shield:'🛡 Shield',sneakers:'👟 Sneakers',jetpack:'🚀 Jetpack'},
charNames:['Nova','Violet','Sunny','Ginger','Azure','Jade'],owned:'Selected',select:'Select',
missionText:{distRun:'Run {n} m in one run',coinsRun:'Collect {n} coins in one run',scoreRun:'Score {n} in one run',nearRun:'{n} near-misses in one run',powerRun:'Use {n} power-ups in one run',distTotal:'Run {n} m in total',coinsTotal:'Collect {n} coins in total',runs:'Finish {n} runs'},
missionDone:'🎯 Mission complete! +{n} 🪙',chestText:'You completed {n} missions! The chest holds {c} coins and a head-start power-up.',chestClaimed:'+{c} 🪙 and a head-start power-up!',
giftReady:'Your daily gift is ready — day {n} of your streak!',giftClaimed:'+{n} 🪙 claimed! Come back tomorrow to grow your streak.',giftDone:'Today\'s gift is claimed. Streak: {n} day(s). Daily challenge target: {t}.',
statsLine:'Best score <b>{b}</b> · Best distance <b>{d} m</b> · Runs <b>{r}</b> · Missions <b>{m}/40</b>',
overLine:'Score <b>{s}</b> · Distance <b>{d} m</b> · Coins <b>+{c} 🪙</b><br>Best <b>{b}</b>',
headstart:'Head-start',notEnough:'Not enough coins!',bought:'{n} armed for your next run!',go:'GO!',getReady:'Get ready…',
long:document.querySelector('[data-i18n="long"]').textContent,how:document.querySelector('[data-i18n="how"]').textContent,detailsTitle:'About Subway Sprint',details:document.querySelector('[data-i18n="details"]').textContent},
ar:{loadingRunner:'جارٍ تحميل العدّاء…',chaseStarted:'الشرطة تطاردك! تفادَ اصطدامًا آخر',escapedChase:'نجحت في الإفلات من الشرطة!',tapStart:'انقر للبدء',tagline:'تفادَ القطارات، اجمع العملات، واركض إلى أبعد مسافة ممكنة!',play:'العب',missions:'المهام',daily:'التحدي اليومي',runners:'العدّاؤون',gifts:'الهدايا والتقويم',chestReady:'الصندوق جاهز!',missionsNote:'أكمل المهام في أي جولة لتكسب العملات. يفتح صندوق كل 10 مهام!',yourCoins:'عملاتك',close:'إغلاق',retry:'↻ اركض مجددًا',menu:'القائمة',pauseTitle:'إيقاف مؤقت',resume:'استئناف',chestTitle:'⭐ صندوق المهام!',claim:'🎁 استلم',
landingGrace:'هبوط آمن',score:'النقاط',best:'الأفضل',dist:'المسافة',coinsEarned:'العملات',newBest:'🎉 رقم قياسي جديد!',runOver:'🏁 انتهت الجولة!',crashed:'💥 اصطدام!',dailyWin:'🏆 اكتمل التحدي اليومي!',dailyTarget:'هدف اليوم',target:'الهدف',nearMiss:'نجاة قريبة +25',shieldSaved:'🛡 أنقذك الدرع!',powerNames:{magnet:'🧲 مغناطيس',shield:'🛡 درع',sneakers:'👟 حذاء خارق',jetpack:'🚀 حقيبة نفاثة'},
charNames:['نوفا','فيوليت','صني','جينجر','أزور','جايد'],owned:'مختار',select:'اختيار',
missionText:{distRun:'اركض {n} متر في جولة واحدة',coinsRun:'اجمع {n} عملة في جولة واحدة',scoreRun:'حقق {n} نقطة في جولة واحدة',nearRun:'{n} نجاة قريبة في جولة واحدة',powerRun:'استخدم {n} قوى خارقة في جولة واحدة',distTotal:'اركض {n} متر في المجموع',coinsTotal:'اجمع {n} عملة في المجموع',runs:'أنهِ {n} جولة'},
missionDone:'🎯 اكتملت المهمة! +{n} 🪙',chestText:'أكملت {n} مهمة! في الصندوق {c} عملة وقوة بداية.',chestClaimed:'+{c} 🪙 وقوة بداية!',
giftReady:'هديتك اليومية جاهزة — اليوم {n} من سلسلتك!',giftClaimed:'استلمت +{n} 🪙! عُد غدًا لتكبر سلسلتك.',giftDone:'استُلمت هدية اليوم. السلسلة: {n} يوم. هدف التحدي اليومي: {t}.',
statsLine:'أفضل نقاط <b>{b}</b> · أفضل مسافة <b>{d} م</b> · الجولات <b>{r}</b> · المهام <b>{m}/40</b>',
overLine:'النقاط <b>{s}</b> · المسافة <b>{d} م</b> · العملات <b>+{c} 🪙</b><br>الأفضل <b>{b}</b>',
headstart:'قوة بداية',notEnough:'عملات غير كافية!',bought:'{n} جاهزة لجولتك القادمة!',go:'انطلق!',getReady:'استعد…',
long:'مسارات المدينة تناديك! «سباق المترو» لعبة ركض لا نهائي مجانية تلعبها على الإنترنت: اركض على ثلاثة مسارات، بدّل المسار لتتفادى القطارات، اقفز فوق الحواجز، انزلق تحت اللافتات، واجمع كل عملة تستطيعها. كلما ركضت أبعد ازدادت السرعة — اجمع نقاط النجاة القريبة، وحلّق بالحقيبة النفاثة عبر خطوط العملات، ودع المغناطيس يشفط الذهب. طارِد رقمك القياسي، وأكمل 40 مهمة عبر أجواء النهار والغروب والليل، وتغلّب على تحدٍّ يومي جديد، وأنفق عملاتك على 6 عدّائين — كل شيء محفوظ في متصفحك، بلا تحميل وبلا حساب، فقط اضغط العب.',
how:'طريقة اللعب: اسحب أو استخدم الأسهم لتبديل المسار، اسحب لأعلى أو اضغط المسافة للقفز، واسحب لأسفل للانزلاق. يبدأ الشرطي وكلبه بمطاردتك عند الاصطدام الأول؛ تفادَ أي اصطدام آخر لمدة 12 ثانية للإفلات منهما. الحواجز والأقماع تُقفز فوقها، واللافتات العلوية يُانزلق تحتها، والقطارات تسدّ مسارها كاملًا — بدّل المسار أو خذ درعًا! العملات تزيد نقاطك ومحفظتك. القوى على المسار تمنحك مغناطيس عملات ودرعًا ضد الاصطدام وحذاءً خارقًا لقفزات عملاقة أو طيرانًا بالحقيبة النفاثة. النجاة القريبة ووقت الطيران الطويل يمنحان نقاطًا إضافية. تُكمل المهام داخل أي جولة، وكل 10 مهام تفتح صندوق عملات.',
detailsTitle:'عن سباق المترو',details:'«سباق المترو» لعبة ركض لا نهائي بثلاثة مسارات على طراز ألعاب المترو الشهيرة، أعيد بناؤها للمتصفح بثلاثي أبعاد حقيقي: ست شخصيات عدّاءة متحركة بالكامل وقطارات مجسّمة وحواجز ومدينة نيون ذات عمق حقيقي تتنقل بين النهار والغروب والليل أثناء الركض. تُولَّد أنماط العوائق بضمان العدالة — يوجد دائمًا مسار للنجاة — فكل اصطدام سببه توقيتك لا جدار مستحيل. الوضع اللا نهائي مطاردة خالصة للأرقام، و40 مهمة تطلب المسافة والعملات والنجاة القريبة والقوى والنقاط الكبيرة، وتحدٍّ يومي يمنح كل لاعب المسار والهدف نفسيهما كل يوم مع تقويم شهري وهدايا سلسلة الأيام. العملات تشتري عدّائين جددًا وقوى بداية، وصناديق المهام تبقي المكافآت متدفقة. تقدمك محفوظ في متصفحك. بلا تحميل وبلا تسجيل — العب مجانًا على الهاتف والحاسوب.'},
fr:{loadingRunner:'Chargement du coureur…',chaseStarted:'Police à vos trousses ! Évitez un autre choc',escapedChase:'Vous avez semé la police !',tapStart:'Touche pour commencer',tagline:'Évite les trains, ramasse les pièces et cours le plus loin possible !',play:'Jouer',missions:'Missions',daily:'Défi du jour',runners:'Coureurs',gifts:'Cadeaux & calendrier',chestReady:'Coffre prêt !',missionsNote:'Termine des missions pendant tes courses pour gagner des pièces. Un coffre s\'ouvre toutes les 10 missions !',yourCoins:'Tes pièces',close:'Fermer',retry:'↻ Recourir',menu:'Menu',pauseTitle:'Pause',resume:'Reprendre',chestTitle:'⭐ Coffre de missions !',claim:'🎁 Récupérer',
landingGrace:'Atterrissage protégé',score:'Score',best:'Record',dist:'Distance',coinsEarned:'Pièces',newBest:'🎉 Nouveau record !',runOver:'🏁 Course terminée !',crashed:'💥 Crash !',dailyWin:'🏆 Défi du jour réussi !',dailyTarget:'Objectif du jour',target:'Objectif',nearMiss:'Frôlé +25',shieldSaved:'🛡 Le bouclier t\'a sauvé !',powerNames:{magnet:'🧲 Aimant',shield:'🛡 Bouclier',sneakers:'👟 Super baskets',jetpack:'🚀 Jetpack'},
charNames:['Nova','Violette','Sunny','Ginger','Azure','Jade'],owned:'Choisi',select:'Choisir',
missionText:{distRun:'Cours {n} m en une course',coinsRun:'Ramasse {n} pièces en une course',scoreRun:'Marque {n} points en une course',nearRun:'{n} frôlements en une course',powerRun:'Utilise {n} pouvoirs en une course',distTotal:'Cours {n} m au total',coinsTotal:'Ramasse {n} pièces au total',runs:'Termine {n} courses'},
missionDone:'🎯 Mission terminée ! +{n} 🪙',chestText:'Tu as terminé {n} missions ! Le coffre contient {c} pièces et un pouvoir de départ.',chestClaimed:'+{c} 🪙 et un pouvoir de départ !',
giftReady:'Ton cadeau du jour est prêt — jour {n} de ta série !',giftClaimed:'+{n} 🪙 récupérées ! Reviens demain pour agrandir ta série.',giftDone:'Cadeau du jour récupéré. Série : {n} jour(s). Objectif du défi : {t}.',
statsLine:'Record <b>{b}</b> · Distance max <b>{d} m</b> · Courses <b>{r}</b> · Missions <b>{m}/40</b>',
overLine:'Score <b>{s}</b> · Distance <b>{d} m</b> · Pièces <b>+{c} 🪙</b><br>Record <b>{b}</b>',
headstart:'Pouvoir de départ',notEnough:'Pas assez de pièces !',bought:'{n} prêt pour ta prochaine course !',go:'GO !',getReady:'Prêt…',
long:'Les voies de la ville t\'appellent ! Subway Sprint est un jeu de course sans fin gratuit à jouer en ligne : cours sur trois voies de métro, change de voie pour éviter les trains, saute les barrières, glisse sous les panneaux et ramasse toutes les pièces. Plus tu cours, plus ça va vite — enchaîne les frôlements, vole au jetpack dans les traînées de pièces et laisse l\'aimant aspirer l\'or. Bats ton record, termine 40 missions de jour, au coucher du soleil et de nuit, relève un défi quotidien et dépense tes pièces pour 6 coureurs — tout est sauvegardé dans ton navigateur, sans téléchargement ni compte, appuie sur Jouer.',
how:'Comment jouer : glisse ou utilise les flèches pour changer de voie, glisse vers le haut ou appuie sur Espace pour sauter, glisse vers le bas pour glisser. Après un premier choc, évite un autre choc pendant 12 secondes pour semer la police et son chien. Les barrières et les cônes se sautent, les panneaux suspendus se passent en glissant, et les trains bloquent toute leur voie — change de voie ou prends un bouclier ! Les pièces augmentent ton score et ton portefeuille. Les pouvoirs sur la voie donnent un aimant à pièces, un bouclier anti-crash, des super baskets pour des sauts géants ou un vol en jetpack. Les frôlements et les longs vols rapportent des bonus. Les missions se terminent pendant n\'importe quelle course, et toutes les 10 missions un coffre de pièces s\'ouvre.',
detailsTitle:'À propos de Subway Sprint',details:'Subway Sprint est un runner sans fin à 3 voies dans le style des célèbres jeux de métro, reconstruit pour le navigateur en vraie 3D temps réel : six coureurs entièrement animés, des trains volumétriques et une ville néon avec une vraie profondeur qui passe du jour au coucher du soleil puis à la nuit pendant ta course. Les obstacles sont générés avec une garantie d\'équité — un chemin de survie existe toujours — donc chaque crash vient de ton timing, jamais d\'un mur impossible. Le mode sans fin est une pure chasse au record ; 40 missions demandent distance, pièces, frôlements, pouvoirs et gros scores ; et un défi quotidien donne à chaque joueur la même piste et le même objectif chaque jour, avec calendrier mensuel et cadeaux de série. Les pièces achètent de nouveaux coureurs et des pouvoirs de départ, et les coffres de missions font pleuvoir les récompenses. Ta progression est sauvegardée dans ton navigateur. Sans téléchargement ni inscription — joue gratuitement sur mobile et ordinateur.'},
es:{loadingRunner:'Cargando corredor…',chaseStarted:'¡La policía te persigue! Evita otro choque',escapedChase:'¡Escapaste de la policía!',tapStart:'Toca para empezar',tagline:'¡Esquiva los trenes, recoge las monedas y corre lo más lejos que puedas!',play:'Jugar',missions:'Misiones',daily:'Desafío diario',runners:'Corredores',gifts:'Regalos y calendario',chestReady:'¡Cofre listo!',missionsNote:'Completa misiones en cualquier carrera para ganar monedas. ¡Un cofre se abre cada 10 misiones!',yourCoins:'Tus monedas',close:'Cerrar',retry:'↻ Correr otra vez',menu:'Menú',pauseTitle:'Pausa',resume:'Continuar',chestTitle:'⭐ ¡Cofre de misiones!',claim:'🎁 Reclamar',
landingGrace:'Aterrizaje seguro',score:'Puntos',best:'Récord',dist:'Distancia',coinsEarned:'Monedas',newBest:'🎉 ¡Nuevo récord personal!',runOver:'🏁 ¡Fin de la carrera!',crashed:'💥 ¡Choque!',dailyWin:'🏆 ¡Desafío diario completado!',dailyTarget:'Objetivo diario',target:'Objetivo',nearMiss:'Casi chocas +25',shieldSaved:'🛡 ¡El escudo te salvó!',powerNames:{magnet:'🧲 Imán',shield:'🛡 Escudo',sneakers:'👟 Zapatillas turbo',jetpack:'🚀 Mochila cohete'},
charNames:['Nova','Violeta','Sunny','Ginger','Azure','Jade'],owned:'Elegido',select:'Elegir',
missionText:{distRun:'Corre {n} m en una carrera',coinsRun:'Recoge {n} monedas en una carrera',scoreRun:'Consigue {n} puntos en una carrera',nearRun:'{n} casi-choques en una carrera',powerRun:'Usa {n} poderes en una carrera',distTotal:'Corre {n} m en total',coinsTotal:'Recoge {n} monedas en total',runs:'Termina {n} carreras'},
missionDone:'🎯 ¡Misión completada! +{n} 🪙',chestText:'¡Completaste {n} misiones! El cofre guarda {c} monedas y un poder inicial.',chestClaimed:'¡+{c} 🪙 y un poder inicial!',
giftReady:'Tu regalo diario está listo: ¡día {n} de tu racha!',giftClaimed:'¡+{n} 🪙 reclamadas! Vuelve mañana para hacer crecer tu racha.',giftDone:'Regalo de hoy reclamado. Racha: {n} día(s). Objetivo del desafío diario: {t}.',
statsLine:'Récord <b>{b}</b> · Distancia máxima <b>{d} m</b> · Carreras <b>{r}</b> · Misiones <b>{m}/40</b>',
overLine:'Puntos <b>{s}</b> · Distancia <b>{d} m</b> · Monedas <b>+{c} 🪙</b><br>Récord <b>{b}</b>',
headstart:'Poder inicial',notEnough:'¡No tienes monedas suficientes!',bought:'¡{n} listo para tu próxima carrera!',go:'¡VAMOS!',getReady:'Prepárate…',
long:'¡Las vías de la ciudad te llaman! Subway Sprint es un juego de correr sin fin gratis para jugar online: corre por tres vías de metro, cambia de carril para esquivar los trenes, salta las barreras, deslízate bajo los letreros y recoge todas las monedas que puedas. Cuanto más corres, más rápido va todo: encadena casi-choques, vuela con la mochila cohete por hileras de monedas y deja que el imán aspire el oro. Supera tu récord, completa 40 misiones entre el día, el atardecer y la noche, vence un desafío diario nuevo y gasta tus monedas en 6 corredores desbloqueables. Todo se guarda en tu navegador: sin descargar, sin cuenta, solo pulsa Jugar. Es uno de los juegos gratis online más divertidos para móvil y ordenador.',
how:'Cómo jugar: desliza o usa las flechas para cambiar de carril, desliza hacia arriba o pulsa Espacio para saltar, y desliza hacia abajo para rodar. Tras el primer choque, el policía y su perro te perseguirán: evita otro choque durante 12 segundos para escapar. Las barreras y los conos se saltan, los letreros altos se pasan rodando por debajo, y los trenes bloquean todo su carril: ¡cambia de vía o coge un escudo! Las monedas suman puntos y llenan tu monedero. Los poderes de la vía te dan un imán de monedas, un escudo antichoque, zapatillas turbo para saltos gigantes o un vuelo con mochila cohete. Los casi-choques y el tiempo en el aire dan puntos extra. Las misiones se completan en cualquier carrera, y cada 10 misiones se abre un cofre de monedas.',
detailsTitle:'Acerca de Subway Sprint',details:'Subway Sprint es un runner sin fin de 3 carriles al estilo de los famosos juegos de metro, reconstruido para el navegador en 3D en tiempo real: seis corredores totalmente animados, trenes y barreras con volumen, y una ciudad de neón con profundidad real que pasa del día al atardecer y a la noche mientras corres. Los obstáculos se generan con garantía de justicia: siempre existe un camino para sobrevivir, así que cada choque es culpa de tu sincronización, nunca de un muro imposible. El modo sin fin es pura caza de récords; 40 misiones piden distancia, monedas, casi-choques, poderes y grandes puntuaciones; y un desafío diario da a cada jugador la misma pista y el mismo objetivo cada día, con calendario mensual y regalos por racha. Las monedas compran nuevos corredores y poderes iniciales, y los cofres de misiones mantienen las recompensas. Tu progreso se guarda en tu navegador. Sin descargar y sin registrarte: juega gratis en móvil y ordenador, uno de los mejores juegos gratis online de correr.'},
pt:{loadingRunner:'A carregar o corredor…',chaseStarted:'A polícia está atrás de ti! Evita outra colisão',escapedChase:'Escapaste da polícia!',tapStart:'Toca para começar',tagline:'Desvia dos trens, apanha as moedas e corre o mais longe que conseguires!',play:'Jogar',missions:'Missões',daily:'Desafio diário',runners:'Corredores',gifts:'Presentes e calendário',chestReady:'Baú pronto!',missionsNote:'Completa missões em qualquer corrida para ganhar moedas. Um baú abre a cada 10 missões!',yourCoins:'As tuas moedas',close:'Fechar',retry:'↻ Correr outra vez',menu:'Menu',pauseTitle:'Pausa',resume:'Continuar',chestTitle:'⭐ Baú de missões!',claim:'🎁 Reclamar',
landingGrace:'Aterragem segura',score:'Pontos',best:'Recorde',dist:'Distância',coinsEarned:'Moedas',newBest:'🎉 Novo recorde pessoal!',runOver:'🏁 Fim da corrida!',crashed:'💥 Colisão!',dailyWin:'🏆 Desafio diário completo!',dailyTarget:'Objetivo diário',target:'Objetivo',nearMiss:'Quase bateste +25',shieldSaved:'🛡 O escudo salvou-te!',powerNames:{magnet:'🧲 Íman',shield:'🛡 Escudo',sneakers:'👟 Ténis turbo',jetpack:'🚀 Mochila a jato'},
charNames:['Nova','Violeta','Sunny','Ginger','Azure','Jade'],owned:'Escolhido',select:'Escolher',
missionText:{distRun:'Corre {n} m numa corrida',coinsRun:'Apanha {n} moedas numa corrida',scoreRun:'Faz {n} pontos numa corrida',nearRun:'{n} quase-colisões numa corrida',powerRun:'Usa {n} poderes numa corrida',distTotal:'Corre {n} m no total',coinsTotal:'Apanha {n} moedas no total',runs:'Termina {n} corridas'},
missionDone:'🎯 Missão completa! +{n} 🪙',chestText:'Completaste {n} missões! O baú guarda {c} moedas e um poder inicial.',chestClaimed:'+{c} 🪙 e um poder inicial!',
giftReady:'O teu presente diário está pronto: dia {n} da tua sequência!',giftClaimed:'+{n} 🪙 reclamadas! Volta amanhã para fazer crescer a sequência.',giftDone:'Presente de hoje reclamado. Sequência: {n} dia(s). Objetivo do desafio diário: {t}.',
statsLine:'Recorde <b>{b}</b> · Distância máxima <b>{d} m</b> · Corridas <b>{r}</b> · Missões <b>{m}/40</b>',
overLine:'Pontos <b>{s}</b> · Distância <b>{d} m</b> · Moedas <b>+{c} 🪙</b><br>Recorde <b>{b}</b>',
headstart:'Poder inicial',notEnough:'Moedas insuficientes!',bought:'{n} pronto para a tua próxima corrida!',go:'VAMOS!',getReady:'Prepara-te…',
long:'As linhas da cidade chamam por ti! Subway Sprint é um jogo de corrida sem fim grátis para jogar online: corre por três vias de metro, muda de faixa para desviar dos trens, salta as barreiras, desliza por baixo dos letreiros e apanha todas as moedas que conseguires. Quanto mais corres, mais rápido fica: encadeia quase-colisões, voa com a mochila a jato por filas de moedas e deixa o íman aspirar o ouro. Bate o teu recorde, completa 40 missões entre o dia, o pôr do sol e a noite, vence um desafio diário novo e gasta as moedas em 6 corredores desbloqueáveis. Tudo fica guardado no teu navegador: sem descarregar, sem conta, basta tocar em Jogar. É um dos jogos grátis online mais divertidos para telemóvel e computador.',
how:'Como jogar: desliza ou usa as setas para mudar de faixa, desliza para cima ou prime Espaço para saltar, e desliza para baixo para rolar. Depois da primeira colisão, o polícia e o cão perseguem-te: evita outra colisão durante 12 segundos para escapar. As barreiras e os cones saltam-se, os letreiros altos passam-se a rolar por baixo, e os trens bloqueiam a faixa inteira: muda de via ou apanha um escudo! As moedas somam pontos e enchem a carteira. Os poderes na via dão-te um íman de moedas, um escudo anticolisão, ténis turbo para saltos gigantes ou um voo de mochila a jato. As quase-colisões e o tempo no ar dão pontos extra. As missões completam-se em qualquer corrida, e a cada 10 missões abre um baú de moedas.',
detailsTitle:'Sobre o Subway Sprint',details:'Subway Sprint é um runner sem fim de 3 faixas ao estilo dos famosos jogos de metro, reconstruído para o navegador em 3D em tempo real: seis corredores totalmente animados, trens e barreiras com volume, e uma cidade néon com profundidade real que passa do dia ao pôr do sol e à noite enquanto corres. Os obstáculos são gerados com garantia de justiça: existe sempre um caminho para sobreviver, por isso cada colisão é culpa do teu timing, nunca de um muro impossível. O modo sem fim é pura caça ao recorde; 40 missões pedem distância, moedas, quase-colisões, poderes e grandes pontuações; e um desafio diário dá a cada jogador a mesma pista e o mesmo objetivo todos os dias, com calendário mensal e presentes de sequência. As moedas compram novos corredores e poderes iniciais, e os baús de missões mantêm as recompensas a fluir. O progresso fica guardado no navegador. Sem descarregar e sem registo: joga grátis no telemóvel e no computador, um dos melhores jogos grátis online de corrida.'}
};
let lang='en';
function t(k){return (I18N[lang]&&I18N[lang][k])||I18N.en[k]||k;}
function fmt(s,o){return String(s).replace(/\{(\w+)\}/g,(m,k)=>o[k]!==undefined?o[k]:m);}

// ---------- Save ----------
const SAVE_KEY='subwaySprintSaveV1';
let save={coins:0,best:0,bestDist:0,char:0,owned:[true,false,false,false,false,false],
  missionsDone:new Array(40).fill(false),chestsClaimed:0,
  life:{dist:0,coins:0,runs:0,near:0,powers:0},
  dailyDone:{},streak:0,lastGift:'',head:{},sound:true,lang:'en'};
try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(s)save=Object.assign(save,s);}catch(e){}
function persist(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(save));}catch(e){}}
lang=['en','ar','fr','es','pt'].includes(document.documentElement.lang)?document.documentElement.lang:'en';

// ---------- Assets & audio ----------
const SFX={};
const enhanced=new Set(['step','jump','slide','land','crash','pain']);
const volumes={step:.38,jump:.54,slide:.62,land:.57,crash:.70,pain:1,coin:.65,horn:.52,whoosh:.48};
['coin','jump','slide','whoosh','crash','powerup','click','chest','win','gameover','shield','step','land','horn','pain'].forEach(n=>{
  const count=n==='coin'||n==='step'?3:1;
  SFX[n]={next:0,pool:Array.from({length:count},()=>{
    const a=new Audio(AUD+n+(n==='pain'?'-v3':enhanced.has(n)?'-v2':'')+'.mp3');a.preload='auto';a.volume=volumes[n]??.72;return a;
  })};
});
const music=new Audio(AUD+'music.mp3');music.loop=true;music.volume=.38;
const wind=new Audio(AUD+'wind.mp3');wind.loop=true;wind.volume=0;
const city=new Audio(AUD+'city-v2.mp3');city.loop=true;city.volume=.27;
function sfx(n,rate){
  if(!save.sound||!SFX[n])return;
  try{const group=SFX[n],a=group.pool[group.next++%group.pool.length];a.playbackRate=rate||1;a.currentTime=0;a.play().catch(()=>{});}catch(e){}
}
function musicOn(on){
  if(on&&save.sound){music.play().catch(()=>{});city.play().catch(()=>{});}
  else{music.pause();wind.pause();city.pause();for(const group of Object.values(SFX)){for(const sound of group.pool)sound.pause();}}
}
function buzz(p){try{if(navigator.vibrate)navigator.vibrate(p);}catch(e){}}

/*CORE2-START*/
// Pure feel/animation logic (unit-tested headlessly)
function animFor(st,jumpH,rolling,jetpack,dead){
  if(dead)return 'crash';
  if(jetpack>0)return 'fly';
  if(rolling>0)return 'roll';
  if(jumpH>0.04)return 'jump';
  return 'run';
}
// A completed swipe always gets the full arc, even when the finger lifts immediately.
const JUMP_SPEED=11.4, JUMP_GRAVITY=26, SLIDE_DURATION=0.78;
function stepJump(s,dt){
  s.h+=s.vy*dt-0.5*JUMP_GRAVITY*dt*dt;
  s.vy-=JUMP_GRAVITY*dt;
  if(s.h<=0){s.h=0;const impact=-s.vy;s.vy=0;return impact;}
  return 0;
}
// Input buffer: actions pressed slightly early still register.
function makeBuffer(){return {q:[]};}
function bufferPush(buf,action,now){buf.q.push({action,now});if(buf.q.length>4)buf.q.shift();}
function bufferTake(buf,now,canRun){
  buf.q=buf.q.filter(e=>now-e.now<0.18);
  for(let i=0;i<buf.q.length;i++){
    if(canRun(buf.q[i].action)){const a=buf.q[i].action;buf.q.splice(i,1);return a;}
  }
  return null;
}
// Spring lane movement (fast attack, slight overshoot settle)
function stepLane(s,dt){ // s={pos,vel,target}
  const acc=(s.target-s.pos)*110-s.vel*15;
  s.vel+=acc*dt;s.pos+=s.vel*dt;
  return s;
}
/*CORE2-END*/


// ---------- Game state (logic preserved from the 2D version) ----------
let state='menu'; // menu | ready | running | paused | over
let mode='endless';
let rng=Math.random, dailySeedStr='';
let playerDist=0,speed=0,score=0,runCoins=0,runNear=0,runPowers=0,airTime=0;
let lane=1,lanePos=1,laneVel=0,jumpH=0,vy=0,rolling=0,menuScroll=0;
let rows=[],coinsArr=[],powersArr=[],nextRowDist=60,nextCoinDist=30;
let pow={magnet:0,shield:false,sneakers:0,jetpack:0};
function siteThemeIndex(){return document.documentElement.getAttribute('data-theme')==='light'?0:2;}
let themeIdx=siteThemeIndex(),trailT=0,readyT=0,dailyTargetScore=0,themeLock=themeIdx;
let dead=false,dtScale=1,crashType='',crashDirection=1,crashTravel=0,fallKind='',impactSpeed=13.5,chaseTime=0,stumbleT=0,hitGrace=0,jetpackLandingPending=false,jetpackGrace=0;
let inputBuf=makeBuffer(),clockT=0,fovPulse=0,camDip=0,landSquash=0;
let view=null;

function diffAt(d){return Math.min(1,d/2600);}
function ensureTrack(){
  while(nextRowDist<playerDist+190){
    const seg=genTrack(rng,nextRowDist,6,diffAt);
    const tail=rows.filter(r=>r.dist>playerDist-30).concat(seg.rows);
    if(survivable(tail)){rows=rows.concat(seg.rows);}
    else{
      let d=nextRowDist;
      for(let i=0;i<6;i++){rows.push(genRow(rng,d,0.2));d+=24;}
      seg.nextDist=d;
    }
    nextRowDist=seg.nextDist;
  }
  while(nextCoinDist<playerDist+190){
    const spread=spawnCoins(nextCoinDist); nextCoinDist+=Math.max(14,spread+3)+rng()*10;
  }
  rows=rows.filter(r=>r.dist+18>playerDist-6);
  coinsArr=coinsArr.filter(c=>!c.got&&c.dist>playerDist-6);
  powersArr=powersArr.filter(p=>!p.got&&p.dist>playerDist-6);
}
function spawnCoins(d){
  const kind=rng(),expectedSpeed=Math.min(33,Math.sqrt(13.5*13.5+2*.32*d));
  if(kind<0.12&&playerDist>120){
    const types=['magnet','shield','sneakers','jetpack'];
    powersArr.push({dist:d+6,lane:Math.floor(rng()*3),type:types[Math.floor(rng()*4)],got:false});
    return 12;
  }
  const laneC=Math.floor(rng()*3);
  if(kind<0.55){
    const n=5+Math.floor(rng()*5),step=Math.max(2,expectedSpeed*.095);
    for(let i=0;i<n;i++)coinsArr.push({dist:d+i*step,lane:laneC,h:0.7,got:false});
    return n*step;
  }
  if(kind<0.8){
    // A jump covers increasingly more track at higher speed. Space the entire arc
    // across that distance and place each coin at the corresponding jump height.
    const span=expectedSpeed*(2*JUMP_SPEED/JUMP_GRAVITY),n=11;
    for(let i=0;i<n;i++){
      const f=i/(n-1);
      coinsArr.push({dist:d+span*f,lane:laneC,h:.7+2.35*Math.sin(f*Math.PI),got:false});
    }
    return span;
  }
  let l=laneC,step=Math.max(2.2,expectedSpeed*.105);
  for(let i=0;i<9;i++){
    coinsArr.push({dist:d+i*step,lane:l,h:.7,got:false});
    if(i%3===2)l=Math.max(0,Math.min(2,l+(rng()<0.5?-1:1)));
  }
  return 9*step;
}
function startRun(m){
  if(!view||!view.streetRunner.mixer){
    if(view&&view.streetRunner.loadError)view.streetRunner.load();
    note(t('loadingRunner'));return;
  }
  mode=m;
  rng=(m==='daily')?mulberry32(hashStr('subway-track-'+dailySeedStr)):Math.random;
  playerDist=0;speed=13.5;score=0;runCoins=0;runNear=0;runPowers=0;airTime=0;
  lane=1;lanePos=1;laneVel=0;jumpH=0;vy=0;rolling=0;dead=false;dtScale=1;crashType="";crashTravel=0;fallKind="";chaseTime=0;stumbleT=0;hitGrace=0;jetpackLandingPending=false;jetpackGrace=0;inputBuf=makeBuffer();touchStart=null;
  rows=[];coinsArr=[];powersArr=[];
  nextRowDist=55;nextCoinDist=24;
  if(m==='endless'){
    rows.push({dist:36,cells:[null,'barrier',null]},{dist:63,cells:[null,'overhead',null]});
    nextRowDist=90;
    for(let i=0;i<=6;i++){
      const u=i/6;
      coinsArr.push({dist:30+12*u,lane:1,h:0.65+2.2*4*u*(1-u),got:false});
    }
    nextCoinDist=76;
  }
  pow={magnet:0,shield:false,sneakers:0,jetpack:0};
  for(const k of Object.keys(save.head||{})){
    if(save.head[k]>0){save.head[k]--;applyPower(k,true);}
  }
  themeLock=siteThemeIndex();
  themeIdx=themeLock;
  dailyTargetScore=(m==='daily')?dailyTarget(dailySeedStr):0;
  ensureTrack();
  state='ready';readyT=0.9;
  hideOverlays();note(t('getReady'));
  musicOn(true);updateHUD();
  if(view)view.onRunStart();
}
function applyPower(type,headstart){
  if(type==='magnet')pow.magnet=9;
  else if(type==='shield')pow.shield=true;
  else if(type==='sneakers')pow.sneakers=11;
  else if(type==='jetpack'){pow.jetpack=4.2;jetpackLandingPending=false;jetpackGrace=0;}
  if(!headstart){runPowers++;save.life.powers++;}
}
function hitObstacle(type,row,hitLane){
  if(pow.jetpack>0||jetpackLandingPending||jetpackGrace>0||hitGrace>0)return false;
  if(pow.shield){
    pow.shield=false;sfx('shield');note(t('shieldSaved'));buzz(60);
    if(view){view.shake(.14,.25);view.burst(0x7dd3fc,16);}
    row.cells[hitLane]=null;
    return false;
  }
  impactSpeed=speed;
  crashDirection=laneVel<-.15?-1:laneVel>.15?1:hitLane===2?-1:1;
  fallKind=Math.abs(laneVel)>1.2?'side':jumpH>.35?'air':type==='train'?'direct':type==='overhead'?'head':'trip';
  if(chaseTime>0)return true;
  chaseTime=12;stumbleT=.42;hitGrace=.78;
  speed=Math.max(13.5,speed*.78);
  inputBuf=makeBuffer();sfx('crash',1.15);setTimeout(()=>sfx('pain',1.02),125);buzz([45,30,45]);
  note(t('chaseStarted'));
  if(view){view.impact(type);view.shake(.16,.3);}
  if(type==='train'){
    // Preserve the train and move to a genuinely open neighboring lane.
    const safe=[0,1,2].filter(l=>row.cells[l]!=='train').sort((a,b)=>Math.abs(a-hitLane)-Math.abs(b-hitLane))[0];
    if(safe!==undefined){lane=safe;laneVel=(safe-lanePos)*4;}
  }else row.cells[hitLane]=null;
  return false;
}
function endRun(crashed,type){
  state='over';dead=crashed;crashType=type||'';crashTravel=0;inputBuf=makeBuffer();touchStart=null;musicOn(false);
  sfx(crashed?'crash':'gameover');if(crashed)setTimeout(()=>sfx('pain',.92),145);
  if(crashed){buzz([50,35,90]);dtScale=1;
    if(view){view.deadAt=view.time;view.shake(type==='train'?.32:.21,.40);view.impact(type);}

  }
  save.life.runs++;
  save.coins+=runCoins;
  const finalScore=Math.floor(score);
  let newBest=false;
  if(finalScore>save.best){save.best=finalScore;newBest=true;}
  if(playerDist>save.bestDist)save.bestDist=Math.floor(playerDist);
  const run={dist:playerDist,coins:runCoins,score:finalScore,near:runNear,powers:runPowers};
  const newly=[];
  for(let i=0;i<40;i++){
    if(save.missionsDone[i])continue;
    const def=missionDef(i);
    if(missionProgress(def,run,save.life)>=def.target){
      save.missionsDone[i]=true;save.coins+=def.reward;newly.push(def);
    }
  }
  let dailyWin=false;
  if(mode==='daily'&&finalScore>=dailyTargetScore){
    dailyWin=true;
    if(!save.dailyDone[dailySeedStr])save.dailyDone[dailySeedStr]=finalScore;
    else save.dailyDone[dailySeedStr]=Math.max(save.dailyDone[dailySeedStr],finalScore);
  }
  persist();
  if(!crashed&&(newBest||dailyWin||newly.length)){sfx('win');confetti();}
  $('overTitle').textContent=dailyWin?t('dailyWin'):(newBest?t('newBest'):(crashed?t('crashed'):t('runOver')));
  const stars=$('overStars');
  if(mode==='daily'){
    stars.style.display='flex';
    const n=finalScore>=dailyTargetScore*1.6?3:(finalScore>=dailyTargetScore?2:(finalScore>=dailyTargetScore*0.6?1:0));
    stars.innerHTML=[1,2,3].map(i=>'<span class="s'+i+(i>n?' off':'')+'">★</span>').join('');
  }else stars.style.display='none';
  let html=fmt(t('overLine'),{s:finalScore,d:Math.floor(playerDist),c:runCoins,b:save.best});
  if(mode==='daily')html+='<br>'+t('dailyTarget')+': <b>'+dailyTargetScore+'</b>';
  for(const def of newly)html+='<br>'+fmt(t('missionDone'),{n:def.reward});
  $('overText').innerHTML=html;
  setTimeout(()=>{if(state==='over'){showOverlay('overOverlay');if(crashed&&(newBest||dailyWin||newly.length)){sfx('win');confetti();}}},crashed?1500:650);
  refreshMenu();
}
function confetti(){if(view)view.confettiRain();}
function floater(text,color){if(view)view.floater(text,color);}

// ---------- Input actions ----------
function canExecute(action){
  if(state!=='running')return false;
  if(action==='jump')return jumpH<=0.01&&pow.jetpack<=0;
  if(action==='left')return lane>0;
  if(action==='right')return lane<2;
  return true;
}
function execute(action){
  if(action==='left'&&lane>0){lane--;sfx('whoosh',1.15);}
  else if(action==='right'&&lane<2){lane++;sfx('whoosh',1.15);}
  else if(action==='jump'){
    if(pow.jetpack>0||jumpH>0.01)return;
    rolling=0;
    vy=pow.sneakers>0?13.6:JUMP_SPEED;
    jumpH=0.02;sfx('jump');if(view)view.dust(7);
  }
  else if(action==='roll'){
    if(jumpH>0.05)vy=-17;
    if(rolling<=0)sfx('slide');
    rolling=SLIDE_DURATION;
  }
}
function move(dir){
  if(state!=='running')return;
  if(dir==='roll')inputBuf.q=inputBuf.q.filter(e=>e.action!=='jump');
  if(canExecute(dir))execute(dir);
  else if(dir==='jump'&&vy<0&&jumpH<1.2&&!inputBuf.q.some(e=>e.action==='jump'))bufferPush(inputBuf,dir,clockT);
}

// ---------- Update ----------
function update(dt){
  clockT+=dt;
  if(state==='menu'){menuScroll+=dt*7;lanePos+=(1-lanePos)*dt*4;laneVel=0;return;}
  if(state==='ready'){
    readyT-=dt;
    if(readyT<=0){state='running';note(t('go'));buzz(25);}
    return;
  }
  if(state==='over'){
    speed=Math.max(0,speed-dt*48);
    const travel=Math.min(Math.max(0,.65-crashTravel),speed*dt*.14);
    if(crashType!=='train'){playerDist+=travel;crashTravel+=travel;}
    const ls={pos:lanePos,vel:laneVel,target:lane};stepLane(ls,dt);lanePos=ls.pos;laneVel=ls.vel;
    if(jumpH>0){vy-=40*dt;jumpH=Math.max(0,jumpH+vy*dt);}
    return;
  }
  if(state!=='running')return;
  const wasChased=chaseTime>0;
  chaseTime=Math.max(0,chaseTime-dt);stumbleT=Math.max(0,stumbleT-dt);hitGrace=Math.max(0,hitGrace-dt);jetpackGrace=Math.max(0,jetpackGrace-dt);
  if(wasChased&&chaseTime===0)note(t('escapedChase'));
  const act=bufferTake(inputBuf,clockT,canExecute);
  if(act)execute(act);
  speed=Math.min(33,speed+dt*0.32);
  const spd=speed*(pow.jetpack>0?1.45:1);
  playerDist+=spd*dt;
  score+=spd*dt*2.2;
  save.life.dist+=spd*dt;
  if(themeLock<0){
    const nt=Math.floor(playerDist/700)%3;
    if(nt!==themeIdx){themeIdx=nt;if(view)view.setTheme(nt);}
  }
  const ls={pos:lanePos,vel:laneVel,target:lane};stepLane(ls,dt);lanePos=ls.pos;laneVel=ls.vel;
  if(pow.jetpack>0){
    pow.jetpack-=dt;jumpH+=(3.4-jumpH)*Math.min(1,dt*5);vy=0;
    trailT-=dt;if(trailT<=0){trailT=0.14;coinsArr.push({dist:playerDist+16,lane:lane,h:3.1,got:false,trail:true});}
    if(pow.jetpack<=0){pow.jetpack=0;vy=0;jetpackLandingPending=true;}
  }else if(jumpH>0||vy>0){
    const s={h:jumpH,vy:vy};
    const impact=stepJump(s,dt);
    jumpH=s.h;vy=s.vy;airTime+=dt;
    if(impact>0){
      if(jetpackLandingPending){jetpackLandingPending=false;jetpackGrace=2.6;note(t('landingGrace'));}
      if(airTime>0.95){score+=40;floater('+40','#9be7ff');}
      airTime=0;sfx('land',impact>13?0.85:1.05);
      landSquash=1;camDip=Math.min(0.16,impact*0.012);
      if(view)view.dust(impact>12?16:9);
      if(impact>12)buzz(18);
    }
  }
  if(rolling>0)rolling-=dt;
  for(const k of ['magnet','sneakers'])if(pow[k]>0)pow[k]-=dt;
  ensureTrack();
  const flying=pow.jetpack>0||jetpackLandingPending||jetpackGrace>0;
  for(const c of coinsArr){
    if(c.got)continue;
    const rel=c.dist-playerDist;
    if(pow.magnet>0&&rel>0&&rel<17&&!c.trail){c.lane+=(lanePos-c.lane)*dt*7;c.h+=(0.8-c.h)*dt*7;}
    if(Math.abs(rel)<1.15&&Math.abs(c.lane-lanePos)<0.55&&Math.abs(c.h-(jumpH+0.7))<1.25){
      c.got=true;runCoins++;save.life.coins++;score+=10;sfx('coin',1+Math.random()*0.15);
      if(view)view.spark(8);
    }
  }
  for(const p of powersArr){
    if(p.got)continue;
    const rel=p.dist-playerDist;
    if(Math.abs(rel)<1.3&&Math.abs(p.lane-lanePos)<0.6&&jumpH<2.6){
      p.got=true;applyPower(p.type,false);sfx('powerup');buzz(40);
      note(t('powerNames')[p.type]);
      if(view){view.burst(0xffd94d,16);view.pulse(0xffd94d);}
    }
  }
  for(const r of rows){
    for(let l=0;l<3;l++){
      const type=r.cells[l];if(!type)continue;
      const len=OBS[type].len;
      const front=r.dist-playerDist;
      if(type==='train'&&l===lane&&!r.horned&&front<44&&front>30){
        r.horned=true;sfx('horn');buzz(30);
      }
      const inZone=front<0.7&&front>-len-0.2;
      if(inZone&&Math.abs(l-lanePos)<0.52){
        if(collides(type,jumpH,rolling>0,flying)){
          if(hitObstacle(type,r,l)){endRun(true,type);return;}
        }
      }
      if(!r['nm'+l]&&front<-0.4&&front>-2&&Math.abs(l-lanePos)>=0.6&&Math.abs(l-lanePos)<1.6&&type!=='train'){
        r['nm'+l]=true;runNear++;save.life.near++;score+=25;
        sfx('whoosh',1.3);buzz(15);fovPulse=1;
        floater(t('nearMiss'),'#9be7ff');
      }
    }
  }
  if(save.sound){
    if(wind.paused)wind.play().catch(()=>{});
    const f=(speed-13.5)/19.5;
    wind.volume=Math.max(0,Math.min(0.55,f*0.55));
    wind.playbackRate=0.8+f*0.8;
  }
  updateHUD();
}


// ---------- Three.js 3D view ----------
const LANE_W=2.3, VIEW_AHEAD=118;
const laneX3=l=>(l-1)*LANE_W;
const OUTFITS=[
 {skin:'#f2b183',hair:'#2b2118',capColor:'#e23b3b',hoodieColor:'#14b8a6',pantsColor:'#2e3a67',shoeColor:'#0891b2',accessory:'cap'},
 {skin:'#ffd9c0',hair:'#7c3aed',capColor:'#8b5cf6',hoodieColor:'#8b5cf6',pantsColor:'#3b2d5e',shoeColor:'#ec4899',accessory:'bun'},
 {skin:'#8d5524',hair:'#1a120b',capColor:'#facc15',hoodieColor:'#f97316',pantsColor:'#14532d',shoeColor:'#eab308',accessory:'cap'},
 {skin:'#ffcba8',hair:'#ea580c',capColor:'#22c55e',hoodieColor:'#22c55e',pantsColor:'#6b4423',shoeColor:'#e2e8f0',accessory:'none'},
 {skin:'#c7d2e0',hair:'#64748b',capColor:'#3b82f6',hoodieColor:'#3b82f6',pantsColor:'#334155',shoeColor:'#94a3b8',accessory:'robotHead'},
 {skin:'#d8b4a0',hair:'#9aa3b2',capColor:'#ec4899',hoodieColor:'#ec4899',pantsColor:'#5b21b6',shoeColor:'#e2e8f0',accessory:'catEars'}
];
const THEMES3=[
 {sky:0x87c5ee,fog:0xa8d4f0,hemiSky:0xcfe8ff,hemiGnd:0x8a7a5f,hemi:1.08,dir:0xfff2d8,dirI:1.18,facade:0.12,lamp:0.0,stars:0,sun:0xfff3b0,sunY:26},
 {sky:0xf59e6c,fog:0xf2a97e,hemiSky:0xffd9b0,hemiGnd:0x6b4a3a,hemi:0.92,dir:0xffb37a,dirI:1.02,facade:0.55,lamp:0.55,stars:0.15,sun:0xffdf8a,sunY:9},
 {sky:0x101736,fog:0x1a2148,hemiSky:0x4a5aa8,hemiGnd:0x1c2038,hemi:0.74,dir:0x9db8ff,dirI:0.68,facade:1.0,lamp:1.0,stars:1,sun:0xe8eeff,sunY:30}
];

let softDotTex=null;
function softDot(){
  if(softDotTex)return softDotTex;
  const c=document.createElement('canvas');c.width=c.height=64;
  const g=c.getContext('2d');
  const grad=g.createRadialGradient(32,32,2,32,32,30);
  grad.addColorStop(0,'rgba(255,255,255,1)');
  grad.addColorStop(0.55,'rgba(255,255,255,0.55)');
  grad.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=grad;g.fillRect(0,0,64,64);
  softDotTex=new THREE.CanvasTexture(c);
  return softDotTex;
}
class ParticlePool{
  constructor(scene,n,size,additive,soft){
    this.n=n;this.pos=new Float32Array(n*3);this.col=new Float32Array(n*3);
    this.vel=new Float32Array(n*3);this.life=new Float32Array(n);this.maxLife=new Float32Array(n);this.opacity=new Float32Array(n);
    this.grav=new Float32Array(n);this.head=0;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(this.pos,3));
    g.setAttribute('color',new THREE.BufferAttribute(this.col,3));
    g.setAttribute('particleAlpha',new THREE.BufferAttribute(this.opacity,1));
    const m=new THREE.PointsMaterial({size:size,vertexColors:true,transparent:true,opacity:0.95,
      map:soft?softDot():null,alphaTest:soft?0.01:0,
      depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending,sizeAttenuation:true});
    m.onBeforeCompile=shader=>{
      shader.vertexShader='attribute float particleAlpha; varying float vParticleAlpha;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\nvParticleAlpha=particleAlpha;');
      shader.fragmentShader='varying float vParticleAlpha;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=vParticleAlpha;');
    };
    this.points=new THREE.Points(g,m);this.points.frustumCulled=false;
    for(let i=0;i<n;i++){this.pos[i*3+1]=-50;}
    scene.add(this.points);
  }
  spawn(x,y,z,vx,vy,vz,life,color,grav){
    const i=this.head;this.head=(this.head+1)%this.n;
    this.pos.set([x,y,z],i*3);this.vel.set([vx,vy,vz],i*3);
    const c=new THREE.Color(color);this.col.set([c.r,c.g,c.b],i*3);this.opacity[i]=1;
    this.life[i]=life;this.maxLife[i]=life;this.grav[i]=grav||0;
  }
  update(dt){
    for(let i=0;i<this.n;i++){
      if(this.life[i]<=0)continue;
      this.life[i]-=dt;
      if(this.life[i]<=0){this.pos[i*3+1]=-50;this.opacity[i]=0;continue;}
      this.opacity[i]=Math.min(1,this.life[i]/.18);
      this.vel[i*3+1]-=this.grav[i]*dt;
      this.pos[i*3]+=this.vel[i*3]*dt;
      this.pos[i*3+1]+=this.vel[i*3+1]*dt;
      this.pos[i*3+2]+=this.vel[i*3+2]*dt;
    }
    this.points.geometry.attributes.position.needsUpdate=true;
    this.points.geometry.attributes.color.needsUpdate=true;
    this.points.geometry.attributes.particleAlpha.needsUpdate=true;
  }
}

function box(w,h,d,mat,x,y,z){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  m.position.set(x||0,y||0,z||0);return m;
}

class View3D{
  constructor(container){
    this.container=container;
    this.renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
    const small=Math.min(screen.width,screen.height)<520;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,small?1.5:2));
    this.renderer.outputEncoding=THREE.sRGBEncoding;
    container.appendChild(this.renderer.domElement);
    this.scene=new THREE.Scene();
    this.scene.background=new THREE.Color(THEMES3[0].sky);
    this.scene.fog=new THREE.Fog(THEMES3[0].fog,42,125);
    this.camera=new THREE.PerspectiveCamera(62,540/884,0.1,320);
    this.hemi=new THREE.HemisphereLight(0xcfe8ff,0x8a7a5f,0.95);this.scene.add(this.hemi);
    this.dir=new THREE.DirectionalLight(0xfff2d8,0.95);this.dir.position.set(10,24,14);this.scene.add(this.dir);
    this.themeCur=JSON.parse(JSON.stringify(THEMES3[0]));
    this.themeFrom=null;this.themeTo=THEMES3[0];this.themeT=1;
    this.shakeMag=0;this.shakeT=0;this.phase=0;this.prevStepSin=0;this.time=0;
    this.floaters=[];this.impactFlash=0;this.chaseZoom=0;
    this.flashEl=document.createElement('div');
    this.flashEl.style.cssText='position:absolute;inset:0;pointer-events:none;opacity:0;z-index:4;background:radial-gradient(ellipse at center,transparent 35%,#c14c3a99 100%);';
    container.appendChild(this.flashEl);
    for(let i=0;i<8;i++){
      const d=document.createElement('div');
      d.style.cssText='position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);font:800 21px system-ui,sans-serif;color:#ffd94d;text-shadow:0 2px 8px rgba(10,14,38,.9);pointer-events:none;opacity:0;z-index:5;white-space:nowrap';
      container.appendChild(d);this.floaters.push({el:d,t:9});
    }
    this.loadTextures();
    this.buildWorld();
    this.buildCharacter(save.char);
    this.resize();
    window.addEventListener('resize',()=>this.resize());
    if(window.ResizeObserver)new ResizeObserver(()=>this.resize()).observe(container);
    this.lastTs=performance.now();
    const loop=ts=>{
      requestAnimationFrame(loop);
      const rawDt=Math.min(0.05,(ts-this.lastTs)/1000||0.016);this.lastTs=ts;
      if(state!=='paused')update(rawDt*dtScale);
      this.render(rawDt);
    };
    requestAnimationFrame(loop);
  }
  loadTextures(){
    const tl=new THREE.TextureLoader();
    const load=(name,rx,ry)=>{
      const t=tl.load(IMG+name);
      t.encoding=THREE.sRGBEncoding;t.anisotropy=4;
      if(rx){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry||1);}
      return t;
    };
    this.tex={
      facade:[load('tex-facade-1.webp'),load('tex-facade-2.webp'),load('tex-facade-3.webp')],
      gravel:load('tex-gravel.webp',4,46),
      concrete:load('tex-concrete.webp',1,46),
      glow:load('glow.png'),
      shadow:load('shadow.png'),
      pow:{}
    };
    for(const k of ['magnet','shield','sneakers','jetpack'])this.tex.pow[k]=load(k+'.png');
  }
  resize(){
    const w=this.container.clientWidth||540,h=this.container.clientHeight||884;
    this.renderer.setSize(w,h);
    this.camera.aspect=w/h;this.camera.updateProjectionMatrix();
  }
  buildWorld(){
    const S=this.scene;
    const gravelMat=new THREE.MeshLambertMaterial({map:this.tex.gravel});
    const bed=new THREE.Mesh(new THREE.PlaneGeometry(13.5,170),gravelMat);
    bed.rotation.x=-Math.PI/2;bed.position.set(0,-0.06,-62);S.add(bed);this.bed=bed;
    const outer=new THREE.Mesh(new THREE.PlaneGeometry(220,220),
      new THREE.MeshLambertMaterial({color:0x2c3247}));
    outer.rotation.x=-Math.PI/2;outer.position.set(0,-0.14,-70);S.add(outer);
    // rails: 3 tracks + 2 passing tracks
    const railMat=new THREE.MeshPhongMaterial({color:0xb9c4d6,shininess:90,specular:0xffffff});
    const railGeo=new THREE.BoxGeometry(0.09,0.14,170);
    for(const tx of [-7.1,-LANE_W,0,LANE_W,7.1])for(const off of [-0.72,0.72]){
      const r=new THREE.Mesh(railGeo,railMat);r.position.set(tx+off,0.07,-62);S.add(r);
    }
    // sleepers (instanced, recycled by modulo in render)
    const slGeo=new THREE.BoxGeometry(2.0,0.09,0.34);
    const slMat=new THREE.MeshLambertMaterial({color:0x5a4230});
    this.sleepers=new THREE.InstancedMesh(slGeo,slMat,5*64);
    this.sleepers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.sleepers.frustumCulled=false;S.add(this.sleepers);
    // platforms
    const concMat=new THREE.MeshLambertMaterial({map:this.tex.concrete,color:0xa6acb4});
    const concSide=new THREE.MeshLambertMaterial({color:0x8b93a5});
    for(const sx of [-1,1]){
      const p=new THREE.Mesh(new THREE.BoxGeometry(2.7,0.55,170),
        [concSide,concSide,concMat,concSide,concSide,concSide]);
      p.position.set(sx*5.05,0.22,-62);S.add(p);
    }
    // buildings both sides (pooled, recycled)
    this.facadeMats=this.tex.facade.map(t=>new THREE.MeshLambertMaterial({
      map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:0.12}));
    const roofMat=new THREE.MeshLambertMaterial({color:0x232946});
    this.buildings=[];
    const brng=mulberry32(12345);
    for(let side=-1;side<=1;side+=2){
      for(let i=0;i<10;i++){
        const h=10+brng()*17,w=7+brng()*4;
        const mat=this.facadeMats[Math.floor(brng()*3)];
        const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,11),
          [mat,mat,roofMat,roofMat,mat,mat]);
        b.position.set(side*(17.0+brng()*2.4),h/2-0.2,-i*13.5);
        b.userData={side,spacing:13.5,idx:i};
        b.add(RailScenery.building(w,h,side,i));
        S.add(b);this.buildings.push(b);
      }
    }
    this.footbridge=RailScenery.footbridge();
    S.add(this.footbridge);
    this.streetDetails=[];this.cityCars=[];
    this.chase=new SubwayChase(S,MODELS);
    const roadMat=new THREE.MeshLambertMaterial({color:0x333b43});
    const stripeMat=new THREE.MeshLambertMaterial({color:0xa8aeac});
    for(const side of [-1,1]){
      S.add(box(3.5,.08,170,roadMat,side*11.1,-.015,-62));
      S.add(box(.11,.025,170,stripeMat,side*9.43,.04,-62));
      for(let i=0;i<5;i++){
        const detail=RailScenery.streetDetail(i);detail.position.set(side*8.75,.05,-i*24);
        if(side<0)detail.rotation.y=Math.PI;
        detail.userData={idx:i,count:5};S.add(detail);this.streetDetails.push(detail);
      }
      for(let i=0;i<3;i++){
        const car=RailScenery.cityCar(i+ (side>0?1:0));car.position.x=side*11.1;
        car.rotation.y=side>0?0:Math.PI;S.add(car);
        this.cityCars.push({car,side,phase:i*44+ (side>0?8:0),speed:5+i*1.4});
      }
    }
    new THREE.GLTFLoader().load(MODELS+'city-car.glb',gltf=>{
      const bounds=new THREE.Box3().setFromObject(gltf.scene),size=bounds.getSize(new THREE.Vector3());
      const scale=1.72/Math.max(size.x,.1);
      const palette=[0x718dba,0xd1a15c,0xbabfc2,0x9a4349,0x567f73,0x494e5e];
      for(const [index,item] of this.cityCars.entries()){
        const model=gltf.scene.clone(true);model.scale.setScalar(scale);
        model.position.y=-bounds.min.y*scale+.04;
        model.traverse(o=>{
          if(!o.isMesh)return;
          if(Array.isArray(o.material))o.material=o.material.map(m=>{const copy=m.clone();if(copy.name.startsWith('Car_Paint'))copy.color.setHex(palette[index]);return copy;});
          else{const copy=o.material.clone();if(copy.name.startsWith('Car_Paint'))copy.color.setHex(palette[index]);o.material=copy;}
        });
        item.car.clear();item.car.add(model);
      }
    },undefined,error=>console.warn('Traffic model unavailable',error));
    // distant skyline silhouettes
    this.skylineMat=new THREE.MeshBasicMaterial({color:0x3a4a7a});
    for(let i=0;i<14;i++){
      const h=16+((i*37)%23);
      const t=box(7+((i*13)%6),h,4,this.skylineMat,-52+i*8,h/2-1,-128);
      S.add(t);
    }
    // sun / moon + stars
    this.sunSprite=new THREE.Sprite(new THREE.SpriteMaterial({map:this.tex.glow,color:0xfff3b0,
      transparent:true,opacity:0.95,depthWrite:false,fog:false}));
    this.sunSprite.scale.set(30,30,1);this.sunSprite.position.set(-24,26,-135);S.add(this.sunSprite);
    const starPos=new Float32Array(260*3);
    const srng=mulberry32(777);
    for(let i=0;i<260;i++){starPos.set([(srng()-0.5)*190,18+srng()*55,-120-srng()*30],i*3);}
    const starGeo=new THREE.BufferGeometry();
    starGeo.setAttribute('position',new THREE.BufferAttribute(starPos,3));
    this.starMat=new THREE.PointsMaterial({color:0xffffff,size:0.55,transparent:true,opacity:0,fog:false,depthWrite:false});
    S.add(new THREE.Points(starGeo,this.starMat));
    // overhead wire gantries (pooled)
    this.gantries=[];
    const steel=new THREE.MeshLambertMaterial({color:0x46506e});
    for(let i=0;i<6;i++){
      const g=new THREE.Group();
      g.add(box(0.22,6.4,0.22,steel,-4.4,3.2,0));
      g.add(box(0.22,6.4,0.22,steel,4.4,3.2,0));
      g.add(box(9.4,0.3,0.3,steel,0,6.3,0));
      for(const tx of [-LANE_W,0,LANE_W])g.add(box(0.05,0.05,26,steel,tx,5.9,-13));
      S.add(g);this.gantries.push(g);
    }
    // platform lamps (pooled) with glow
    this.lamps=[];
    for(let i=0;i<10;i++){
      const g=new THREE.Group();
      g.add(box(0.12,3.6,0.12,steel,0,1.8,0));
      const head=box(0.34,0.16,0.34,new THREE.MeshBasicMaterial({color:0xffe9a8}),0,3.66,0);
      g.add(head);
      const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:this.tex.glow,color:0xffd98a,
        transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));
      glow.scale.set(3.4,3.4,1);glow.position.y=3.66;g.add(glow);
      g.userData.glow=glow;
      S.add(g);this.lamps.push(g);
    }
    // obstacle pools
    this.barrierPool=[];this.overPool=[];this.conePool=[];
    for(const [pool,count,make] of [[this.barrierPool,12,RailScenery.barrier],[this.overPool,8,RailScenery.overhead]]){
      for(let i=0;i<count;i++){
        const obstacle=make();
        obstacle.visible=false;S.add(obstacle);pool.push(obstacle);
      }
    }
    const coneMat=new THREE.MeshLambertMaterial({color:0xf97316});
    const coneWhite=new THREE.MeshLambertMaterial({color:0xffffff});
    for(let i=0;i<8;i++){
      const g=new THREE.Group();
      for(let k=-1;k<=1;k++){
        const cone=new THREE.Mesh(new THREE.ConeGeometry(0.3,0.85,12),coneMat);
        cone.position.set(k*0.62,0.43,0);g.add(cone);
        const band=new THREE.Mesh(new THREE.CylinderGeometry(0.19,0.23,0.18,12),coneWhite);
        band.position.set(k*0.62,0.45,0);g.add(band);
        g.add(box(0.55,0.06,0.55,coneMat,k*0.62,0.03,0));
      }
      g.visible=false;S.add(g);this.conePool.push(g);
    }
    // trains (pooled) + passing trains
    this.trainPool=[];
    for(let i=0;i<7;i++){const tr=this.makeTrain();tr.visible=false;S.add(tr);this.trainPool.push(tr);}
    this.passing=[];
    for(let i=0;i<2;i++){
      const tr=this.makeTrain();tr.visible=false;S.add(tr);
      this.passing.push({g:tr,active:false,z:0,side:i?1:-1,speed:30,wait:4+i*7});
    }
    // coins: gold body + raised rim + embossed star on both faces (instanced)
    const coinGeo=new THREE.CylinderGeometry(0.34,0.34,0.09,24);
    coinGeo.rotateX(Math.PI/2);
    const coinMat=new THREE.MeshPhongMaterial({color:0xffc21f,emissive:0xa86e00,emissiveIntensity:0.55,
      shininess:90,specular:0xfff2b0});
    const rimMat=new THREE.MeshPhongMaterial({color:0xe09a00,emissive:0x8a5a00,emissiveIntensity:0.5,
      shininess:90,specular:0xffe9a8});
    const starMat=new THREE.MeshPhongMaterial({color:0xffe066,emissive:0xb97e00,emissiveIntensity:0.65,
      shininess:90,specular:0xffffff});
    const starShape=new THREE.Shape();
    for(let i=0;i<10;i++){
      const a=Math.PI/2+i*Math.PI/5,r=i%2?0.1:0.21;
      const px=Math.cos(a)*r,py=Math.sin(a)*r;
      if(i===0)starShape.moveTo(px,py);else starShape.lineTo(px,py);
    }
    starShape.closePath();
    const coinStarGeo=new THREE.ExtrudeGeometry(starShape,{depth:0.035,bevelEnabled:false});
    this.coinMesh=new THREE.InstancedMesh(coinGeo,coinMat,170);
    this.coinRim=new THREE.InstancedMesh(new THREE.TorusGeometry(0.3,0.045,10,28),rimMat,170);
    this.coinStar=new THREE.InstancedMesh(coinStarGeo,starMat,340);
    for(const m of [this.coinMesh,this.coinRim,this.coinStar]){
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled=false;S.add(m);
    }
    // power-up billboards
    this.powPool=[];
    for(let i=0;i<6;i++){
      const sp=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthWrite:false}));
      sp.scale.set(1.15,1.15,1);sp.visible=false;S.add(sp);
      const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:this.tex.glow,color:0xffd94d,
        transparent:true,opacity:0.55,depthWrite:false,blending:THREE.AdditiveBlending}));
      glow.scale.set(2.3,2.3,1);glow.visible=false;S.add(glow);
      this.powPool.push({sp,glow});
    }
    // particles
    this.dustP=new ParticlePool(S,180,0.23,false,true);
    this.sparkP=new ParticlePool(S,220,0.18,true,true);
    this.flameP=new ParticlePool(S,220,0.55,true,true);
    this.confettiP=new ParticlePool(S,320,0.22,false);
    this.impactRings=Array.from({length:3},()=>{
      const ring=new THREE.Mesh(new THREE.RingGeometry(.78,1,36),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,color:0xffb66b}));
      ring.rotation.x=-Math.PI/2;ring.visible=false;S.add(ring);return {ring,age:1};
    });
    // wind streaks
    this.windN=42;this.windPos=new Float32Array(this.windN*6);this.windSeed=[];
    for(let i=0;i<this.windN;i++)this.windSeed.push({x:(Math.random()-0.5)*11,y:0.4+Math.random()*4.6,z:-Math.random()*40});
    const windGeo=new THREE.BufferGeometry();this.windGeo=windGeo;
    windGeo.setAttribute('position',new THREE.BufferAttribute(this.windPos,3));
    this.windMat=new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:0});
    const windLines=new THREE.LineSegments(windGeo,this.windMat);
    windLines.frustumCulled=false;S.add(windLines);
    // blob shadow
    this.blob=new THREE.Mesh(new THREE.PlaneGeometry(1.15,1.15),
      new THREE.MeshBasicMaterial({map:this.tex.shadow,transparent:true,opacity:0.55,depthWrite:false}));
    this.blob.rotation.x=-Math.PI/2;this.blob.position.y=0.03;S.add(this.blob);
  }
  makeTrain(){return RailScenery.train(this.tex.glow);}
  buildCharacter(idx){
    if(this.streetRunner){
      this.char.idx=idx;this.streetRunner.setOutfit(idx);return;
    }
    const root=new THREE.Group();
    this.streetRunner=new StreetRunner(root,MODELS+"nova.glb");
    this.streetRunner.setOutfit(idx);
    const mat=c=>new THREE.MeshLambertMaterial({color:c});
    // jetpack tanks on the back (world +Z, toward camera)
    const jet=new THREE.Group();jet.visible=false;
    const tankMat=new THREE.MeshPhongMaterial({color:0xd7dee9,shininess:70});
    for(const sx of [-0.18,0.18]){
      const tank=new THREE.Mesh(new THREE.CylinderGeometry(0.11,0.11,0.55,12),tankMat);
      tank.position.set(sx,1.32,0.4);jet.add(tank);
      const capTop=new THREE.Mesh(new THREE.SphereGeometry(0.11,12,10),mat(0xe8573a));
      capTop.position.set(sx,1.6,0.4);jet.add(capTop);
      const noz=new THREE.Mesh(new THREE.ConeGeometry(0.09,0.17,12),mat(0xf97316));
      noz.rotation.x=Math.PI;noz.position.set(sx,0.98,0.4);jet.add(noz);
    }
    root.add(jet);
    // shield bubble + magnet ring
    const bubble=new THREE.Mesh(new THREE.SphereGeometry(1.08,24,18),
      new THREE.MeshPhongMaterial({color:0x7dd3fc,transparent:true,opacity:0.28,
        shininess:100,specular:0xffffff,depthWrite:false,side:THREE.DoubleSide}));
    bubble.position.y=1.02;bubble.visible=false;root.add(bubble);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(0.88,0.045,10,36),
      new THREE.MeshBasicMaterial({color:0xff5544,transparent:true,opacity:0.85}));
    ring.rotation.x=Math.PI/2.3;ring.position.y=0.98;ring.visible=false;root.add(ring);
    this.scene.add(root);
    this.stepT=0;this.stepSide=0;
    this.char={root,jet,bubble,ring,idx};

  }
  setTheme(idx){this.themeFrom=JSON.parse(JSON.stringify(this.themeCur));this.themeTo=THEMES3[idx];this.themeT=0;}
  onRunStart(){this.setTheme(themeIdx);this.themeT=1;this.applyTheme(THEMES3[themeIdx]);this.buildCharacter(save.char);}
  shake(mag,dur){this.shakeMag=Math.max(this.shakeMag,mag);this.shakeT=Math.max(this.shakeT,dur);}
  playerPos(){return {x:laneX3(lanePos),y:jumpH,z:0};}
  dust(n){const p=this.playerPos();
    for(let i=0;i<n;i++)this.dustP.spawn(p.x+(Math.random()-0.5)*0.5,0.08+Math.random()*0.15,0.25,
      (Math.random()-0.5)*1.6,0.7+Math.random()*1.4,2.2+Math.random()*2.4,0.45+Math.random()*0.4,0xd8c9a8,1.2);}
  spark(n){const p=this.playerPos();
    for(let i=0;i<n;i++)this.sparkP.spawn(p.x,0.9+jumpH,0,
      (Math.random()-0.5)*3.4,Math.random()*2.6,(Math.random()-0.5)*3.4,0.35+Math.random()*0.3,0xffd94d,5);}
  burst(color,n){const p=this.playerPos();
    for(let i=0;i<n;i++){const a=Math.random()*6.28,v=1.6+Math.random()*3.2;
      this.sparkP.spawn(p.x,1+jumpH,0,Math.cos(a)*v,Math.random()*3.4,Math.sin(a)*v,0.5+Math.random()*0.4,color,6);}}
  pulse(color){
    const item=this.impactRings.find(x=>x.age>=.5)||this.impactRings[0],p=this.playerPos();
    item.ring.position.set(p.x,.13,0);item.ring.material.color.setHex(color);item.ring.scale.setScalar(.18);item.ring.visible=true;item.age=0;
  }
  impact(type){
    this.impactFlash=1;this.dust(22);this.pulse(0xffb66b);
    const p=this.playerPos(),count=type==='train'?30:16;
    for(let i=0;i<count;i++){
      const angle=Math.random()*Math.PI*2,velocity=1.5+Math.random()*3.8;
      this.sparkP.spawn(p.x,.32+jumpH+Math.random()*.45,0,Math.cos(angle)*velocity,1+Math.random()*3,Math.sin(angle)*velocity,.3+Math.random()*.35,0xffb85d,8);
    }
  }
  confettiRain(){
    const cols=[0xffd94d,0x22d3ee,0xf472b6,0x7ee2a0,0x8b5cf6,0xff8a5c];
    for(let i=0;i<130;i++)
      this.confettiP.spawn((Math.random()-0.5)*9,5.5+Math.random()*2.5,-2-Math.random()*7,
        (Math.random()-0.5)*1.6,-0.6-Math.random(),(Math.random()-0.5)*1.6,
        1.8+Math.random()*1.2,cols[i%cols.length],3.2);
  }
  floater(text,color){
    const f=this.floaters.find(o=>o.t>1)||this.floaters[0];
    f.t=0;f.el.textContent=text;f.el.style.color=color||'#ffd94d';
    f.el.style.left=(50+(lanePos-1)*17)+'%';
  }
  applyTheme(th){
    this.themeCur=JSON.parse(JSON.stringify(th));
    this.scene.background.setHex(th.sky);
    this.scene.fog.color.setHex(th.fog);
    this.hemi.color.setHex(th.hemiSky);this.hemi.groundColor.setHex(th.hemiGnd);
    this.hemi.intensity=th.hemi;
    this.dir.color.setHex(th.dir);this.dir.intensity=th.dirI;
    for(const m of this.facadeMats)m.emissiveIntensity=th.facade;
    for(const tr of this.trainPool.concat(this.passing.map(p=>p.g))){
      tr.userData.sideMat.emissiveIntensity=0.1+th.facade*0.5;
      tr.userData.frontMat.emissiveIntensity=0.08+th.facade*0.4;
    }
    for(const l of this.lamps)l.userData.glow.material.opacity=th.lamp*0.85;
    this.starMat.opacity=th.stars;
    this.sunSprite.material.color.setHex(th.sun);
    this.sunSprite.position.y=th.sunY;
    this.skylineMat.color.setHex(th.sky).multiplyScalar(0.62);
  }
  render(rawDt){
    this.time+=rawDt;
    const t=this.time;
    const dist=state==='menu'?menuScroll:playerDist;
    const spdF=state==='running'?Math.max(0,Math.min(1,(speed-13.5)/19.5)):0;
    // theme lerp
    if(this.themeT<1){
      this.themeT=Math.min(1,this.themeT+rawDt/1.4);
      const a=this.themeFrom,b=this.themeTo,k=this.themeT;
      const mix=(x,y)=>new THREE.Color(x).lerp(new THREE.Color(y),k).getHex();
      this.applyTheme({sky:mix(a.sky,b.sky),fog:mix(a.fog,b.fog),hemiSky:mix(a.hemiSky,b.hemiSky),
        hemiGnd:mix(a.hemiGnd,b.hemiGnd),hemi:a.hemi+(b.hemi-a.hemi)*k,dir:mix(a.dir,b.dir),
        dirI:a.dirI+(b.dirI-a.dirI)*k,facade:a.facade+(b.facade-a.facade)*k,
        lamp:a.lamp+(b.lamp-a.lamp)*k,stars:a.stars+(b.stars-a.stars)*k,
        sun:mix(a.sun,b.sun),sunY:a.sunY+(b.sunY-a.sunY)*k});
    }
    // scrolling ground textures + sleepers
    this.tex.gravel.offset.y=(dist/ (170/46))%1;
    this.tex.concrete.offset.y=(dist/(170/46))%1;
    const m4=new THREE.Matrix4();
    let si=0;
    const slSpacing=1.1,slCount=64;
    const baseOff=-(dist%slSpacing);
    for(const tx of [-7.1,-LANE_W,0,LANE_W,7.1]){
      for(let i=0;i<slCount;i++){
        m4.makeTranslation(tx,0.02,6-i*slSpacing-baseOff);
        this.sleepers.setMatrixAt(si++,m4);
      }
    }
    this.sleepers.instanceMatrix.needsUpdate=true;
    this.footbridge.position.z=14-(((98-dist)%152+152)%152);
    // recycled scenery
    const recycle=(obj,spacing,offset)=>{
      const span=spacing*obj.userData.count;
      let rel=((obj.userData.idx*spacing+offset-dist)%span+span)%span;
      obj.position.z=8-rel;
    };
    for(const b of this.buildings){b.userData.count=10;recycle(b,13.5,0);}
    this.gantries.forEach((g,i)=>{g.userData={idx:i,count:6};recycle(g,26,10);});
    this.lamps.forEach((l,i)=>{
      l.userData.idx=Math.floor(i/2);l.userData.count=5;
      recycle(l,24,6);
      l.position.x=(i%2?1:-1)*4.15;l.position.y=0.5;
    });
    for(const detail of this.streetDetails)recycle(detail,24,4);
    for(const item of this.cityCars){
      if(state!=='paused')item.phase+=rawDt*item.speed*item.side;
      item.car.position.z=12-(((item.phase-dist)%132+132)%132);
    }
    // passing trains
    for(const p of this.passing){
      if(!p.active){
        p.wait-=rawDt;
        if(p.wait<=0&&(state==='running'||state==='menu')){
          p.active=true;p.z=-150;p.side=Math.random()<0.5?-1:1;p.speed=26+Math.random()*14;
          p.g.visible=true;p.g.position.x=p.side*7.1;
          p.g.rotation.y=p.side>0?0:0;
        }
      }else{
        const relSpeed=p.speed+(state==='running'?speed:7);
        p.z+=relSpeed*rawDt;
        p.g.position.z=p.z;
        if(p.z>-30&&p.z<-16&&state==='running'&&!p.whooshed){p.whooshed=true;sfx('whoosh',0.8);this.shake(0.05,0.2);}
        if(p.z>26){p.active=false;p.g.visible=false;p.whooshed=false;p.wait=5+Math.random()*9;}
      }
    }
    // entities
    let bi=0,oi=0,ci2=0,ti=0,pi=0,coinI=0;
    const dummy=new THREE.Object3D();
    if(state!=='menu'){
      for(const r of rows){
        const rel=r.dist-playerDist;
        if(rel>VIEW_AHEAD||rel<-20)continue;
        for(let l=0;l<3;l++){
          const type=r.cells[l];if(!type)continue;
          const x=laneX3(l);
          if(type==='train'&&ti<this.trainPool.length){
            const tr=this.trainPool[ti++];
            tr.visible=true;tr.position.set(x,0,-(rel+8));
            const warn=tr.userData.warn;
            warn.material.opacity=(l===lane&&rel<46&&rel>-2)?0.45+0.4*Math.sin(t*14):0;
          }else if(type==='barrier'&&bi<this.barrierPool.length){
            const g=this.barrierPool[bi++];g.visible=true;g.position.set(x,0,-rel);
          }else if(type==='overhead'&&oi<this.overPool.length){
            const g=this.overPool[oi++];g.visible=true;g.position.set(x,0,-rel);
          }else if(type==='cones'&&ci2<this.conePool.length){
            const g=this.conePool[ci2++];g.visible=true;g.position.set(x,0,-rel);
          }
        }
      }
      for(const c of coinsArr){
        if(c.got)continue;
        const rel=c.dist-playerDist;
        if(rel>VIEW_AHEAD||rel<-4||coinI>=170)continue;
        dummy.position.set(laneX3(c.lane),c.h+Math.sin(t*3.2+c.dist*1.3)*0.055,-rel);
        dummy.rotation.set(0,t*5.2+c.dist*0.7,0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        this.coinMesh.setMatrixAt(coinI,dummy.matrix);
        this.coinRim.setMatrixAt(coinI,dummy.matrix);
        dummy.translateZ(0.045);dummy.updateMatrix();
        this.coinStar.setMatrixAt(coinI*2,dummy.matrix);
        dummy.translateZ(-0.09);dummy.rotateY(Math.PI);dummy.updateMatrix();
        this.coinStar.setMatrixAt(coinI*2+1,dummy.matrix);
        coinI++;
      }
      for(const p of powersArr){
        if(p.got)continue;
        const rel=p.dist-playerDist;
        if(rel>VIEW_AHEAD||rel<-4||pi>=this.powPool.length)continue;
        const slot=this.powPool[pi++];
        slot.sp.material.map=this.tex.pow[p.type];
        slot.sp.visible=true;slot.glow.visible=true;
        const y=1.05+Math.sin(t*4+p.dist)*0.14;
        slot.sp.position.set(laneX3(p.lane),y,-rel);
        slot.glow.position.copy(slot.sp.position);
      }
    }
    for(let i=bi;i<this.barrierPool.length;i++)this.barrierPool[i].visible=false;
    for(let i=oi;i<this.overPool.length;i++)this.overPool[i].visible=false;
    for(let i=ci2;i<this.conePool.length;i++)this.conePool[i].visible=false;
    for(let i=ti;i<this.trainPool.length;i++)this.trainPool[i].visible=false;
    for(let i=pi;i<this.powPool.length;i++){this.powPool[i].sp.visible=false;this.powPool[i].glow.visible=false;}
    this.coinMesh.count=coinI;this.coinRim.count=coinI;this.coinStar.count=coinI*2;
    this.coinMesh.instanceMatrix.needsUpdate=true;
    this.coinRim.instanceMatrix.needsUpdate=true;
    this.coinStar.instanceMatrix.needsUpdate=true;
    this.animateCharacter(rawDt,t,spdF);
    // particles
    for(const item of this.impactRings){
      if(!item.ring.visible)continue;
      item.age+=rawDt;const f=Math.min(1,item.age/.5);
      item.ring.scale.setScalar(.18+f*1.9);item.ring.material.opacity=.60*(1-f);
      item.ring.visible=f<1;
    }
    this.impactFlash=Math.max(0,this.impactFlash-rawDt*3);
    this.flashEl.style.opacity=(this.impactFlash*.8).toFixed(3);
    this.dustP.update(rawDt);this.sparkP.update(rawDt);
    this.flameP.update(rawDt);this.confettiP.update(rawDt);
    if(pow.jetpack>0&&state==='running'){
      const p=this.playerPos();
      for(let i=0;i<3;i++)
        this.flameP.spawn(p.x+(Math.random()-0.5)*0.3,jumpH+0.75,0.45,
          (Math.random()-0.5)*0.8,-4.5-Math.random()*2,1.6,0.3+Math.random()*0.18,
          Math.random()<0.5?0xff8a2a:0xffd94d,-2);
    }
    // wind streaks
    const windA=state==='running'?Math.max(0,spdF-0.2)*0.5:0;
    this.windMat.opacity=windA;
    if(windA>0){
      for(let i=0;i<this.windN;i++){
        const s=this.windSeed[i];
        s.z+=(26+speed*1.6)*rawDt;
        if(s.z>7){s.z=-38-Math.random()*6;s.x=(Math.random()-0.5)*11;s.y=0.4+Math.random()*4.6;}
        this.windPos.set([s.x,s.y,s.z,s.x,s.y,s.z+1.6+spdF*2.2],i*6);
      }
      this.windGeo.attributes.position.needsUpdate=true;
    }
    // camera
    fovPulse*=Math.pow(0.02,rawDt);
    camDip*=Math.pow(0.001,rawDt);
    const targetFov=62+spdF*8+fovPulse*4-(pow.jetpack>0?3:0);
    if(Math.abs(this.camera.fov-targetFov)>0.05){
      this.camera.fov+=(targetFov-this.camera.fov)*Math.min(1,rawDt*5);
      this.camera.updateProjectionMatrix();
    }
    let shX=0,shY=0;
    if(this.shakeT>0){
      this.shakeT-=rawDt;
      const m=this.shakeMag*Math.max(0,this.shakeT*2.2);
      shX=(Math.random()-0.5)*m;shY=(Math.random()-0.5)*m;
      if(this.shakeT<=0)this.shakeMag=0;
    }
    const px=laneX3(lanePos);
    const camY=3.15+jumpH*0.42-camDip+(state==='menu'?Math.sin(t*0.7)*0.14:0);
    this.chaseZoom+=((chaseTime>0?1:0)-this.chaseZoom)*Math.min(1,rawDt*5);
    this.camera.position.set(px*.58+shX,camY+shY+.26*this.chaseZoom,6.6+1.45*this.chaseZoom);
    this.camera.lookAt(px*0.86,1.25+jumpH*0.3,-9);
    this.camera.rotation.z+=-laneVel*0.02;
    // blob shadow
    this.blob.position.x=px;
    const bs=1-Math.min(0.5,jumpH*0.11);
    this.blob.scale.set(bs,bs,1);
    this.blob.material.opacity=0.55-Math.min(0.32,jumpH*0.07);
    // floaters
    for(const f of this.floaters){
      if(f.t>1.1){f.el.style.opacity=0;continue;}
      f.t+=rawDt;
      f.el.style.top=(38-f.t*9)+'%';
      f.el.style.opacity=Math.max(0,1-f.t/1.1);
      f.el.style.transform='translate(-50%,-50%) scale('+(f.t<0.14?0.7+f.t*2.6:1.06)+')';
    }
    this.renderer.render(this.scene,this.camera);
  }
  animateCharacter(rawDt,t,spdF){
    const c=this.char;if(!c)return;
    if(c.idx!==save.char)this.buildCharacter(save.char);
    const ch=this.char;
    const grounded=jumpH<=0.01&&pow.jetpack<=0;
    // map gameplay state -> runner-character animation state
    let mode='idle',speedIn=0;
    if(dead&&state==='over')mode='crash';
    else if(stumbleT>0&&state==='running'&&grounded){mode='stumble';speedIn=5.2;}
    else if(pow.jetpack>0&&state==='running')mode='jetpack';
    else if(rolling>0&&state==='running')mode='roll';
    else if(jumpH>0.04&&state==='running')mode='jump';
    else if(state==='running'){mode='run';speedIn=6+Math.max(0,speed-13.5)*0.16;}
    else if(state==='menu'||state==='ready'){mode='run';speedIn=5.2;}
    else if(state==='over'){mode='idle';}
    // footsteps + foot dust synced to the character's stride cadence
    if(state==='running'&&grounded&&rolling<=0&&stumbleT<=0){
      const cycles=Math.max(1.22,Math.min(2.45,1.22+speedIn*0.085));
      this.stepT-=rawDt;
      if(this.stepT<=0){
        this.stepT=0.5/cycles;this.stepSide=1-this.stepSide;
        sfx('step',(this.stepSide?.94:1.05)+Math.random()*.04);this.dust(1);
      }
    }
    if(rolling>0&&state==='running'&&grounded&&Math.random()<0.25)this.dust(1);
    ch.root.position.set(laneX3(lanePos),jumpH,0);
    ch.root.rotation.z=THREE.MathUtils.clamp(-laneVel*0.05,-0.22,0.22);
    ch.root.rotation.y=THREE.MathUtils.clamp(-laneVel*0.045,-0.2,0.2);
    ch.jet.visible=pow.jetpack>0;
    ch.bubble.visible=pow.shield;
    if(pow.shield)ch.bubble.scale.setScalar(1+Math.sin(t*7)*0.05);
    ch.ring.visible=pow.magnet>0;
    if(pow.magnet>0)ch.ring.rotation.z=t*6;
    const motion={
      mode:mode,speed:speedIn,laneLean:THREE.MathUtils.clamp(-laneVel*.55,-1,1),
      verticalVelocity:vy,grounded,crashType,crashDirection,fallKind,impactSpeed,stumbleT
    };
    const animationDt=state==='paused'?0:rawDt;
    this.streetRunner.update(animationDt,motion,pow.sneakers>0);
    this.chase.update(animationDt,chaseTime>0&&(state==='running'||state==='paused'||state==='over'),chaseTime,laneX3(lanePos),speed,state);
  }
}


// ---------- Boot 3D view ----------
try{view=new View3D($('game'));view.applyTheme(THEMES3[siteThemeIndex()]);}
catch(e){document.getElementById('hudNote').textContent='WebGL is not available on this device.';}

function syncPortalTheme(){
  const next=siteThemeIndex();
  themeLock=next;
  if(themeIdx!==next){themeIdx=next;if(view)view.setTheme(next);}
}
window.addEventListener('storage',e=>{
  if(e.key==='gpn-theme'){
    document.documentElement.setAttribute('data-theme',e.newValue==='light'?'light':'dark');
    syncPortalTheme();
  }
});
new MutationObserver(syncPortalTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});

// ---------- UI ----------
const OVERLAYS=['startOverlay','missionsOverlay','charsOverlay','overOverlay','pauseOverlay','giftOverlay','chestOverlay'];
function hideOverlays(){OVERLAYS.forEach(id=>$(id).classList.add('hidden'));}
function showOverlay(id){hideOverlays();$(id).classList.remove('hidden');}
let noteTimer=0;
function note(msg){$('hudNote').textContent=msg;clearTimeout(noteTimer);noteTimer=setTimeout(()=>{$('hudNote').textContent='';},2100);}
function missionsDoneCount(){return save.missionsDone.filter(Boolean).length;}
function chestReady(){return Math.floor(missionsDoneCount()/10)>save.chestsClaimed;}
function updateHUD(){
  $('hudScore').textContent=t('score')+': '+Math.floor(score);
  $('hudCoins').textContent='🪙 '+(save.coins+runCoins);
  const act=[];
  if(pow.magnet>0)act.push('🧲 '+Math.ceil(pow.magnet));
  if(pow.shield)act.push('🛡');
  if(pow.sneakers>0)act.push('👟 '+Math.ceil(pow.sneakers));
  if(pow.jetpack>0)act.push('🚀 '+Math.ceil(pow.jetpack));
  if(jetpackLandingPending)act.push('🛡');
  else if(jetpackGrace>0)act.push('🛡 '+Math.ceil(jetpackGrace));
  if(mode==='daily'&&(state==='running'||state==='ready'))act.push('🎯 '+dailyTargetScore);
  if(chaseTime>0)act.unshift('🚨 '+Math.ceil(chaseTime)+'s');
  $('hudPow').textContent=act.join(' · ');
}
function refreshMenu(){
  $('heroChar').src=IMG+'char-'+(save.char+1)+'.png';
  $('missionCount').textContent=missionsDoneCount()+'/40';
  $('chestBtn').style.display=chestReady()?'':'none';
  $('statsBox').innerHTML=fmt(t('statsLine'),{b:save.best,d:save.bestDist,r:save.life.runs,m:missionsDoneCount()});
  buildShop();updateHUD();
}
function buildShop(){
  const row=$('shopRow');row.innerHTML='';
  for(const k of ['magnet','shield','sneakers','jetpack']){
    const b=document.createElement('button');
    const armed=(save.head[k]||0)>0;
    b.className=armed?'armed':'';
    b.innerHTML='<img src="'+IMG+k+'.png" alt="">'+t('powerNames')[k]+'<span>'+(armed?'✓':HEADSTART_COSTS[k]+' 🪙')+'</span>';
    b.title=t('headstart');
    b.onclick=()=>{
      if(armed){save.head[k]--;save.coins+=HEADSTART_COSTS[k];}
      else{
        if(save.coins<HEADSTART_COSTS[k]){note(t('notEnough'));return;}
        save.coins-=HEADSTART_COSTS[k];save.head[k]=(save.head[k]||0)+1;
        note(fmt(t('bought'),{n:t('powerNames')[k]}));
      }
      sfx('click');persist();refreshMenu();
    };
    row.appendChild(b);
  }
}
function buildMissions(){
  const list=$('missionList');list.innerHTML='';
  const run={dist:0,coins:0,score:0,near:0,powers:0};
  for(let i=0;i<40;i++){
    const def=missionDef(i);
    const done=save.missionsDone[i];
    const prog=Math.min(def.target,missionProgress(def,run,save.life));
    const div=document.createElement('div');
    div.className='mission'+(done?' done':'');
    div.innerHTML='<span class="num">'+(done?'✓':i+1)+'</span><span class="grow">'+
      fmt(t('missionText')[def.type],{n:def.target.toLocaleString()})+
      '<span class="prog">'+prog.toLocaleString()+' / '+def.target.toLocaleString()+'</span></span>'+
      '<span class="rew">+'+def.reward+' 🪙</span>';
    list.appendChild(div);
  }
}
function buildChars(){
  $('charCoins').textContent=save.coins;
  const grid=$('charGrid');grid.innerHTML='';
  for(let i=0;i<6;i++){
    const b=document.createElement('button');
    b.className='char-card'+(save.char===i?' sel':'');
    const label=save.char===i?t('owned'):(save.owned[i]?t('select'):CHAR_COSTS[i]+' 🪙');
    b.innerHTML='<img src="'+IMG+'char-'+(i+1)+'.png" alt="">'+t('charNames')[i]+
      '<span class="'+(save.owned[i]?'owned':'price')+'">'+label+'</span>';
    b.onclick=()=>{
      const r=buyCharacter(save,i);
      if(!r.ok){note(t('notEnough'));return;}
      sfx(r.bought?'chest':'click');persist();buildChars();refreshMenu();
    };
    grid.appendChild(b);
  }
}
// Gifts: daily streak + daily-challenge calendar (current month)
function todayStr(){return dateKey(new Date());}
function buildGifts(){
  const today=todayStr();
  const canClaim=save.lastGift!==today;
  const yest=dateKey(new Date(Date.now()-864e5));
  const nextStreak=save.lastGift===yest?save.streak+1:1;
  $('giftText').textContent=canClaim
    ?fmt(t('giftReady'),{n:nextStreak})
    :fmt(t('giftDone'),{n:save.streak,t:dailyTarget(today)});
  const box=$('giftBox');
  if(canClaim){
    box.style.display='';
    box.innerHTML='<span class="reward-line">+'+streakReward(nextStreak)+' 🪙</span><br><button id="giftClaimBtn">'+t('claim')+'</button>';
    $('giftClaimBtn').onclick=()=>{
      save.streak=nextStreak;save.lastGift=today;
      save.coins+=streakReward(nextStreak);
      sfx('chest');persist();buildGifts();refreshMenu();
      note(fmt(t('giftClaimed'),{n:streakReward(nextStreak)}));
    };
  }else box.style.display='none';
  // calendar
  const now=new Date(),y=now.getFullYear(),m=now.getMonth();
  $('calHead').textContent=now.toLocaleDateString(lang,{month:'long',year:'numeric'});
  const grid=$('calGrid');grid.innerHTML='';
  const firstDow=new Date(y,m,1).getDay();
  const days=new Date(y,m+1,0).getDate();
  for(let i=0;i<firstDow;i++){const s=document.createElement('button');s.className='blank';grid.appendChild(s);}
  for(let d=1;d<=days;d++){
    const key=y+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0');
    const b=document.createElement('button');
    const done=save.dailyDone[key]!==undefined;
    b.className=done?'done':(key===today?'today':(d>now.getDate()?'locked':''));
    b.innerHTML=d+(done?'<span class="sub">👑 '+save.dailyDone[key]+'</span>':'');
    if(key===today)b.onclick=()=>{dailySeedStr=today;goFullscreen();startRun('daily');};
    grid.appendChild(b);
  }
}
function openChest(){
  const n=missionsDoneCount();
  $('chestText').textContent=fmt(t('chestText'),{n:n,c:300});
  showOverlay('chestOverlay');
}
$('chestClaimBtn').onclick=()=>{
  save.chestsClaimed++;save.coins+=300;
  const types=['magnet','shield','sneakers','jetpack'];
  const k=types[Math.floor(Math.random()*4)];
  save.head[k]=(save.head[k]||0)+1;
  sfx('chest');confetti();persist();
  note(fmt(t('chestClaimed'),{c:300}));
  showOverlay('startOverlay');refreshMenu();
};
$('chestCloseBtn').onclick=()=>{showOverlay('startOverlay');refreshMenu();};
$('chestBtn').onclick=openChest;

// ---------- Language ----------
function setLang(l){
  lang=l;save.lang=l;persist();
  document.documentElement.lang=l;
  document.documentElement.dir=l==='ar'?'rtl':'ltr';
  document.querySelectorAll('[data-i18n]').forEach(el=>{el.textContent=t(el.dataset.i18n);});
  $('backBtn').href=siteRoot+(l==='en'?'':l+'/');
    refreshMenu();
  if(!$('missionsOverlay').classList.contains('hidden'))buildMissions();
  if(!$('charsOverlay').classList.contains('hidden'))buildChars();
  if(!$('giftOverlay').classList.contains('hidden'))buildGifts();
}
$('backBtn').addEventListener('click',e=>{
  if(document.fullscreenElement){
    e.preventDefault();
    const href=$('backBtn').href;
    document.exitFullscreen().catch(()=>{}).finally(()=>{location.href=href;});
  }
});
$('soundBtn').onclick=()=>{
  save.sound=!save.sound;persist();
  $('soundBtn').textContent=save.sound?'🔊':'🔇';
  musicOn(save.sound&&(state==='running'||state==='ready'));
};
function goFullscreen(){
  const st=$('stage');
  try{
    if(!document.fullscreenElement&&st.requestFullscreen)st.requestFullscreen().catch(()=>{});
  }catch(e){}
}
$('fullBtn').onclick=()=>{
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  else goFullscreen();
};
function pauseGame(){
  if(state!=='running')return;
  state='paused';musicOn(false);showOverlay('pauseOverlay');
}
$('pauseBtn').onclick=()=>{if(state==='running')pauseGame();};
$('resumeBtn').onclick=()=>{hideOverlays();state='running';musicOn(true);};
$('pauseRetryBtn').onclick=()=>startRun(mode);
$('pauseMenuBtn').onclick=()=>{state='menu';menuScroll=playerDist;dead=false;chaseTime=0;stumbleT=0;hitGrace=0;pow={magnet:0,shield:false,sneakers:0,jetpack:0};showOverlay('startOverlay');refreshMenu();};

// ---------- Menu buttons ----------
$('playBtn').onclick=()=>{goFullscreen();startRun('endless');};
$('missionsPlayBtn').onclick=()=>{goFullscreen();startRun('endless');};
$('dailyBtn').onclick=()=>{dailySeedStr=todayStr();goFullscreen();startRun('daily');};
$('giftDailyBtn').onclick=()=>{dailySeedStr=todayStr();goFullscreen();startRun('daily');};
$('missionsBtn').onclick=()=>{buildMissions();showOverlay('missionsOverlay');};
$('missionsCloseBtn').onclick=()=>{showOverlay('startOverlay');refreshMenu();};
$('charsBtn').onclick=()=>{buildChars();showOverlay('charsOverlay');};
$('charsCloseBtn').onclick=()=>{showOverlay('startOverlay');refreshMenu();};
$('giftBtn').onclick=()=>{buildGifts();showOverlay('giftOverlay');};
$('giftCloseBtn').onclick=()=>{showOverlay('startOverlay');refreshMenu();};
$('overRetryBtn').onclick=()=>startRun(mode);
$('overMenuBtn').onclick=()=>{state='menu';menuScroll=playerDist;dead=false;chaseTime=0;stumbleT=0;hitGrace=0;pow={magnet:0,shield:false,sneakers:0,jetpack:0};showOverlay('startOverlay');refreshMenu();};

// ---------- Input (low threshold, fires mid-swipe, buffered) ----------
let touchStart=null;
const gameEl=$('game');
function readSwipe(e){
  if(!touchStart||touchStart.id!==e.pointerId||touchStart.fired||state!=='running')return;
  const dx=e.clientX-touchStart.x,dy=e.clientY-touchStart.y;
  const ax=Math.abs(dx),ay=Math.abs(dy);
  if(Math.max(ax,ay)<18)return;
  // Ambiguous diagonals wait for a clearer direction; screen coordinates are independent of RTL.
  if(Math.min(ax,ay)>Math.max(ax,ay)*.78 && Math.max(ax,ay)<38)return;
  touchStart.fired=true;
  move(ax>ay?(dx>0?'right':'left'):(dy<0?'jump':'roll'));
}
gameEl.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||state!=='running'||touchStart)return;
  touchStart={id:e.pointerId,x:e.clientX,y:e.clientY,fired:false};
  if(gameEl.setPointerCapture)gameEl.setPointerCapture(e.pointerId);
});
gameEl.addEventListener('pointermove',e=>{
  if(touchStart&&e.pointerId===touchStart.id){touchStart.lx=e.clientX;touchStart.ly=e.clientY;}
  readSwipe(e);
});
gameEl.addEventListener('pointerup',e=>{
  if(!touchStart||e.pointerId!==touchStart.id)return;
  // Strict touch (owner 2026-12-13): decide from the last stable move sample,
  // never from lift-off coordinates, so releasing cannot jitter the direction.
  if(touchStart.lx!==undefined)readSwipe({pointerId:e.pointerId,clientX:touchStart.lx,clientY:touchStart.ly});
  touchStart=null;
});
gameEl.addEventListener('pointercancel',e=>{if(touchStart?.id===e.pointerId)touchStart=null;});
gameEl.addEventListener('lostpointercapture',e=>{if(touchStart?.id===e.pointerId)touchStart=null;});
document.addEventListener('keydown',e=>{
  if(e.repeat)return;
  if(e.key==='ArrowLeft'||e.key==='a')move('left');
  else if(e.key==='ArrowRight'||e.key==='d')move('right');
  else if(e.key==='ArrowUp'||e.key==='w'||e.key===' '){move('jump');e.preventDefault();}
  else if(e.key==='ArrowDown'||e.key==='s')move('roll');
  else if(e.key==='Escape'||e.key==='p'){if(state==='running')pauseGame();else if(state==='paused')$('resumeBtn').click();}
});
// ---------- Splash + init ----------
let splashDone=false;
function endSplash(){
  if(splashDone)return;splashDone=true;
  $('splash').classList.add('gone');
  setTimeout(()=>{$('splash').style.display='none';},500);
  showOverlay('startOverlay');refreshMenu();
}
$('splash').addEventListener('click',endSplash);
setTimeout(endSplash,1750);
$('soundBtn').textContent=save.sound?'🔊':'🔇';
dailySeedStr=todayStr();
setLang(lang);
showOverlay('startOverlay');refreshMenu();
