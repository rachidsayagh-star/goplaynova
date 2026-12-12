/* Crystal Kingdoms UI */
(function(){
"use strict";
var T=window.CK_T,M=window.CK_MEDIA,A=window.CK_AUDIO,C=window.CKCore;
var $=function(id){return document.getElementById(id);};
var UNIT_TYPES=["knight","archer","mage","siege"];
var BANNER_FILES=["banner-blue.png","banner-red.png","banner-green.png","banner-violet.png"];
var BANNER_STARS=[0,15,40,75],THEME_STARS=[0,25,55,90];
var REALM_TILES=["tile-grass.webp","tile-desert.webp","tile-snow.webp","tile-arcane.webp"];
var BLOCK_TILES=["tile-mountain.webp","tile-mountain.webp","tile-water.webp","tile-lava.webp"];
var REALM_BG=["realm-emerald.webp","realm-desert.webp","realm-frost.webp","realm-arcane.webp"];
var save;
try{save=JSON.parse(localStorage.getItem("crystalKingdomsV1")||"null");}catch(e){}
if(!save)save={coins:120,stars:{},unlocked:1,banner:0,theme:0,streak:0,lastGift:"",dailyDone:{},
 ach:{},stats:{wins:0,mines:0,keeps:0,dailyWins:0},chests:0,sound:true,onboarded:false};
function persist(){try{localStorage.setItem("crystalKingdomsV1",JSON.stringify(save));}catch(e){}}
function totalStars(){return Object.keys(save.stars).reduce(function(a,k){return a+save.stars[k];},0);}
function fmt(s,o){return s.replace(/\{(\w+)\}/g,function(_,k){return o[k];});}
function todayStr(d){d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
var audio={},music=null;
function snd(n){if(!save.sound)return;try{if(!audio[n])audio[n]=new Audio(A+n+".mp3");
 audio[n].currentTime=0;audio[n].play().catch(function(){});}catch(e){}}
function startMusic(){if(!save.sound||music)return;try{music=new Audio(A+"music.mp3");
 music.loop=true;music.volume=0.35;music.play().catch(function(){});}catch(e){}}
var battle=null,mode=null,selUnit=null,selKeep=null,reach=[],phase="idle",armed=null,busy=false;
function note(s){$("hudNote").textContent=s||"";}
function cap(id,img,txt){$(id).innerHTML='<img src="'+M+img+'" alt="">'+txt;}
function refreshHud(){
 cap("capCoins","icon-coin.png",save.coins);
 cap("capStars","icon-star.png",totalStars()+" / 120");
 cap("capStreak","icon-calendar.png",save.streak);
 $("btnSound").textContent=save.sound?"🔊":"🔇";
 $("menuSub").textContent=T.sub;
 $("btnContinue").innerHTML='<img src="'+M+'icon-swords.png" alt="">'+
   (save.unlocked>1?fmt(T.continue,{n:Math.min(save.unlocked,40)}):T.campaign+" · "+fmt(T.mission,{n:1}));
 var td=todayStr();
 $("btnDaily").innerHTML='<img src="'+M+'icon-crystal.png" alt="">'+T.daily+(save.dailyDone[td]?" ✓":"");
 $("btnGift").innerHTML='<img src="'+M+'icon-chest.png" alt="">'+T.gift+(save.lastGift!==td?" ●":"");
 var chestsAvail=Math.floor(totalStars()/30)-save.chests;
 $("btnChest").innerHTML='<img src="'+M+'icon-star.png" alt="">'+T.chest+(chestsAvail>0?" ●":"");
}
function showPanel(html){$("panelBody").innerHTML=html;$("panel").style.display="flex";}
function hidePanel(){$("panel").style.display="none";}
function toMenu(){battle=null;$("gameView").style.display="none";$("menu").style.display="flex";
 hidePanel();refreshHud();note("");}
function fullscreen(){try{var st=$("stage");
 if(document.fullscreenElement)document.exitFullscreen();
 else if(st.requestFullscreen)st.requestFullscreen().catch(function(){});}catch(e){}}
function tryFs(){try{var st=$("stage");if(!document.fullscreenElement&&st.requestFullscreen)
 st.requestFullscreen().catch(function(){});}catch(e){}}
/* ---------- battle setup ---------- */
function startBattle(kind,seed,params,label){
 mode={kind:kind,seed:seed,params:params,label:label};
 battle=C.newGame(seed,params);selUnit=null;selKeep=null;reach=[];phase="idle";armed=null;busy=false;
 $("menu").style.display="none";$("gameView").style.display="flex";hidePanel();
 startMusic();snd("click");render();note(T.yourTurn);
}
function missionSeed(m){return 900001+m*7919;}
function playMission(m){tryFs();startBattle("campaign",missionSeed(m),C.missionParams(m),
 fmt(T.mission,{n:m})+" · "+T.realms[C.missionParams(m).realm].split(" ")[0]);mode.mission=m;}
function continueCampaign(){playMission(Math.min(save.unlocked,40));}
function daily(dateStr){dateStr=dateStr||todayStr();tryFs();
 var p=C.missionParams(12+(C.dailySeed(dateStr)%18));p.realm=C.dailySeed(dateStr)%4;p.mission=0;
 startBattle("daily",C.dailySeed(dateStr),p,T.daily);mode.date=dateStr;}
function skirmish(tier){tryFs();var seed=(Date.now()%100000000)>>>0;
 startBattle("skirmish",seed,C.skirmishParams(tier,seed),T.tiers[tier]);mode.tier=tier;}
/* ---------- rendering ---------- */
function tileImg(x,y){var t=battle.tiles[C.idx(x,y)],realm=save.themeSet?save.theme:battle.params.realm;
 if(t===2)return BLOCK_TILES[battle.params.realm];
 if(t===1)return "tile-forest.webp";
 return REALM_TILES[realm];}
function render(){
 if(!battle)return;
 cap("capMission","icon-banner.png",mode.label);
 cap("capGold","icon-coin.png",battle.res[0].gold);
 cap("capCrys","icon-crystal.png",battle.res[0].crys);
 cap("capTurn","icon-swords.png",fmt(T.turn,{n:battle.turn})+"/"+battle.params.turnLimit);
 $("gridWrap").style.backgroundImage="url("+M+REALM_BG[battle.params.realm]+")";
 var hl={},atk={};
 if(phase==="move")reach.forEach(function(p){hl[C.idx(p.x,p.y)]=1;});
 if(selUnit&&(phase==="move"||phase==="attack"))
  C.targetsFrom(battle,selUnit,selUnit.x,selUnit.y).forEach(function(t){atk[C.idx(t.x,t.y)]=t;});
 if(armed==="build")buildTiles().forEach(function(p){hl[C.idx(p.x,p.y)]=1;});
 var html="";
 for(var y=0;y<C.H;y++)for(var x=0;x<C.W;x++){
  var i=C.idx(x,y),own=battle.owner[i],u=C.unitAt(battle,x,y),k=C.keepAt(battle,x,y),mn=C.mineAt(battle,x,y);
  var cls="cell"+(own===0?" own0":own===1?" own1":"")+(hl[i]?" hl":"")+(atk[i]?" atk":"")+
    (selUnit&&u===selUnit?" sel":"");
  html+='<div class="'+cls+'" data-x="'+x+'" data-y="'+y+'" style="background-image:url('+M+tileImg(x,y)+')"><div class="tint"></div>';
  if(mn)html+='<img class="spr small" src="'+M+'mine.png" alt="">';
  if(k){var kf=k.owner===-1?"keep-neutral.png":"keep-"+k.level+(k.owner===1?"-red":"")+".png";
   html+='<img class="spr" src="'+M+kf+'" alt="">';
   if(k.owner===0)html+='<img class="flag" src="'+M+BANNER_FILES[save.banner]+'" alt="">';
   html+='<span class="klvl">'+(k.capital?"♛ ":"")+"★".repeat(k.level)+'</span>';
   html+='<div class="hp keep"><i style="width:'+Math.max(0,k.hp/k.max*100)+'%"></i></div>';}
  if(u){html+='<img class="spr" src="'+M+"unit-"+u.type+(u.side===1?"-red":"")+'.png" alt="">';
   if(u.side===0&&u.acted)html+='<div class="acted"></div>';
   html+='<div class="hp'+(u.side===1?" enemy":"")+'"><i style="width:'+Math.max(0,u.hp/C.UNITS[u.type].hp*100)+'%"></i></div>';}
  html+="</div>";
 }
 $("grid").innerHTML=html;
 Array.prototype.forEach.call($("grid").children,function(cell){
  cell.onclick=function(){tapCell(+cell.getAttribute("data-x"),+cell.getAttribute("data-y"));};});
 renderActions();
}
function buildTiles(){var out=[];
 for(var y=0;y<C.H;y++)for(var x=0;x<C.W;x++){
  if(battle.tiles[C.idx(x,y)]===0&&battle.owner[C.idx(x,y)]===0&&!C.unitAt(battle,x,y)&&
     !C.keepAt(battle,x,y)&&!C.mineAt(battle,x,y)&&
     (battle.keeps.some(function(k){return k.owner===0&&Math.abs(k.x-x)+Math.abs(k.y-y)<=2;})||
      battle.units.some(function(u){return u.side===0&&Math.abs(u.x-x)+Math.abs(u.y-y)<=1;})))
   out.push({x:x,y:y});}
 return out;}
function actBtn(img,label,sub,fn,dis,cls){return '<button class="act-btn '+(cls||"")+'" '+(dis?"disabled":"")+
 ' onclick="CK.'+fn+'"><img src="'+M+img+'" alt="">'+label+(sub?"<small>"+sub+"</small>":"")+"</button>";}
function renderActions(){
 if(!battle)return;
 var info=T.tapKeep,row="",prow="";
 var keep=selKeep||battle.keeps.filter(function(k){return k.owner===0&&k.capital;})[0];
 if(selUnit){var ui=UNIT_TYPES.indexOf(selUnit.type);
  info=T.units[ui]+" · HP "+selUnit.hp+"/"+C.UNITS[selUnit.type].hp;}
 else if(selKeep)info=(selKeep.capital?T.capital:T.keep)+" · "+fmt(T.level,{n:selKeep.level})+
   " · HP "+selKeep.hp+"/"+selKeep.max;
 var inc=C.income(battle,0);
 info+=" · "+fmt(T.income,{g:inc.gold,c:inc.crys})+" · "+fmt(T.territory,{n:Math.round(C.territory(battle,0)/63*100)});
 $("selInfo").textContent=armed==="meteor"?T.meteorHint:armed==="build"?T.buildHint:info;
 UNIT_TYPES.forEach(function(type,i){var c=C.UNITS[type];
  row+=actBtn("unit-"+type+".png",T.units[i],c.gold+"g"+(c.crys?" · "+c.crys+"c":""),
   "recruit('"+type+"')",busy||!C.canAfford(battle,0,c));});
 $("actRow").innerHTML=row;
 var upCost=keep&&keep.level===1?"55g · 2c":keep&&keep.level===2?"95g · 4c":"MAX";
 prow+=actBtn("keep-1.png",T.upgrade,upCost,"upgrade()",busy||!keep||keep.level>=3);
 prow+=actBtn("keep-3.png",T.build,"85g · 3c","armBuild()",busy,false);
 ["meteor","heal","inspire"].forEach(function(p,i){var pw=C.POWERS[p],cd=battle.powerCd[0][p];
  prow+=actBtn(["icon-meteor.png","icon-heal.png","icon-horn.png"][i],T.powerNames[i],
   cd>0?("⏳"+cd):pw.crys+"c","power('"+p+"')",busy||cd>0||battle.res[0].crys<pw.crys,
   armed===p?"armed":"");});
 prow+='<button class="act-btn end" '+(busy?"disabled":"")+' onclick="CK.endTurn()">'+T.endTurn+"</button>";
 $("powerRow").innerHTML=prow;
}
/* ---------- interactions ---------- */
function clearSel(){selUnit=null;reach=[];phase="idle";}
function tapCell(x,y){
 if(!battle||busy||battle.winner>=0)return;
 if(armed==="meteor"){armed=null;
  if(C.usePower(battle,0,"meteor",x,y)){snd("power");afterAction();}render();return;}
 if(armed==="build"){armed=null;
  if(C.buildKeep(battle,0,x,y)){snd("capture");afterAction();}else snd("click");render();return;}
 var u=C.unitAt(battle,x,y),k=C.keepAt(battle,x,y);
 // attack target?
 if(selUnit&&(phase==="move"||phase==="attack")){
  var ts=C.targetsFrom(battle,selUnit,selUnit.x,selUnit.y)
    .filter(function(t){return t.x===x&&t.y===y;});
  if(ts.length){var ev=C.attack(battle,selUnit,ts[0]);snd(ev.captured?"capture":"attack");
   clearSel();afterAction();render();return;}
 }
 // move?
 if(selUnit&&phase==="move"&&reach.some(function(p){return p.x===x&&p.y===y;})){
  var mv=C.moveUnit(battle,selUnit,x,y);snd(mv==="mine"?"capture":"move");
  if(C.targetsFrom(battle,selUnit,x,y).length){phase="attack";reach=[];}
  else{selUnit.acted=true;clearSel();}
  afterAction();render();return;
 }
 if(u&&u.side===0&&!u.acted){selUnit=u;selKeep=null;reach=C.reachable(battle,u);phase="move";snd("click");render();return;}
 if(k&&k.owner===0){selKeep=k;clearSel();snd("click");render();return;}
 clearSel();selKeep=null;render();
}
function recruit(type){
 if(busy||!battle)return;
 var keeps=battle.keeps.filter(function(k){return k.owner===0;});
 if(selKeep)keeps=[selKeep].concat(keeps.filter(function(k){return k!==selKeep;}));
 for(var i=0;i<keeps.length;i++){var u=C.recruit(battle,0,type,keeps[i]);
  if(u){snd("recruit");render();return;}}
 snd("click");
}
function upgrade(){if(busy||!battle)return;
 var keep=selKeep||battle.keeps.filter(function(k){return k.owner===0&&k.capital;})[0];
 if(C.upgradeKeep(battle,0,keep))snd("capture");render();}
function armBuild(){armed=armed==="build"?null:"build";clearSel();render();}
function power(p){if(busy||!battle)return;
 if(p==="meteor"){armed=armed==="meteor"?null:"meteor";clearSel();render();return;}
 if(C.usePower(battle,0,p)){snd("power");afterAction();}render();}
function afterAction(){checkAch();if(battle.winner>=0)finishBattle();}
function endTurn(){
 if(busy||!battle||battle.winner>=0)return;
 clearSel();armed=null;busy=true;note(T.enemyTurn);render();
 C.endTurn(battle);
 if(battle.winner>=0){busy=false;finishBattle();render();return;}
 setTimeout(function(){
  var evs=C.aiTurn(battle,1,battle.params.aiSkill,C.rng(battle.seed+battle.turn*999));
  snd(evs.some(function(e){return e.kind==="attack";})?"attack":"move");
  C.endTurn(battle);busy=false;
  if(battle.winner>=0){finishBattle();render();return;}
  note(T.yourTurn);render();
 },650);
}
function finishBattle(){
 var won=battle.winner===0;
 save.stats.mines+=battle.stats.minesTaken;save.stats.keeps+=battle.stats.captures;
 var stars=0,reward=0;
 if(won){save.stats.wins++;reward=40+battle.turn;
  if(mode.kind==="campaign"){stars=C.starsFor(battle);
   if(stars>(save.stars[mode.mission]||0))save.stars[mode.mission]=stars;
   if(mode.mission>=save.unlocked&&save.unlocked<40)save.unlocked=mode.mission+1;
   reward+=stars*25;}
  if(mode.kind==="daily"&&!save.dailyDone[mode.date]){save.dailyDone[mode.date]=1;save.stats.dailyWins++;reward+=60;}
  if(mode.kind==="skirmish")reward+=mode.tier*30;
  save.coins+=reward;}
 checkAch();persist();refreshHud();snd(won?"win":"lose");
 if(won)confetti();
 var starHtml=mode.kind==="campaign"&&won?'<div class="win-stars">'+"★".repeat(stars)+
   '<span class="dim">'+"★".repeat(3-stars)+"</span></div>":"";
 var nextBtn=won&&mode.kind==="campaign"&&mode.mission<40?
   '<button class="big-btn" onclick="CK.playMission('+(mode.mission+1)+')">'+T.next+"</button>":"";
 var retryFn=mode.kind==="campaign"?"CK.playMission("+mode.mission+")":
   mode.kind==="daily"?"CK.daily('"+mode.date+"')":"CK.skirmish("+mode.tier+")";
 showPanel('<img class="mascot-sm" src="'+M+'mascot.png" alt=""><h3>'+(won?T.victory:T.defeat)+"</h3>"+
  starHtml+'<p class="how-p">'+(won?(mode.kind==="daily"?T.dailyDone:T.winSub):T.loseSub)+"</p>"+
  (won?'<p class="how-p"><img src="'+M+'icon-coin.png" style="width:20px;vertical-align:-4px"> +'+reward+"</p>":"")+
  nextBtn+'<button class="big-btn ghost" onclick="'+retryFn+'">'+T.retry+"</button>"+
  '<button class="big-btn ghost" onclick="CK.toMenu()">'+T.menuBtn+"</button>");
}
function confetti(){var stage=$("stage");
 for(var i=0;i<26;i++){var im=document.createElement("img");
  im.src=M+(i%2?"icon-star.png":"icon-crystal.png");im.className="confetti";
  im.style.left=(Math.random()*94)+"%";im.style.width=(18+Math.random()*20)+"px";
  im.style.animationDelay=(Math.random()*0.7)+"s";stage.appendChild(im);
  (function(el){setTimeout(function(){el.remove();},3800);})(im);}}
function pauseGame(){if(!battle)return;
 showPanel('<h3>'+mode.label+'</h3><p class="how-p">'+T.onb1+"</p>"+
 '<button class="big-btn" onclick="CK.hidePanel()">▶</button>'+
 '<button class="big-btn ghost" onclick="CK.howto()">'+T.howto+"</button>"+
 '<button class="big-btn ghost" onclick="CK.toMenu()">'+T.menuBtn+"</button>");}
/* ---------- meta panels ---------- */
function campaignGrid(){snd("click");var html="<h3>"+T.campaign+"</h3>";
 for(var r=0;r<4;r++){html+="<h4>"+T.realms[r]+"</h4><div class=\"lvl-grid\">";
  for(var i=1;i<=10;i++){var m=r*10+i,locked=m>save.unlocked,st=save.stars[m]||0;
   html+='<button class="lvl'+(locked?" locked":"")+'" '+(locked?"disabled":"")+
    ' onclick="CK.playMission('+m+')"><img src="'+M+REALM_BG[r]+'" alt=""><span>'+m+
    "</span><small>"+(locked?"🔒":"★".repeat(st)+"☆".repeat(3-st))+"</small></button>";}
  html+="</div>";}
 html+='<button class="big-btn ghost" onclick="CK.hidePanel()">'+T.menuBtn+"</button>";
 showPanel(html);}
function skirmishPanel(){var html="<h3>"+T.skirmish+"</h3>";
 T.tiers.forEach(function(t,i){html+='<button class="big-btn'+(i?" ghost":"")+
  '" onclick="CK.skirmish('+i+')"><img src="'+M+'icon-swords.png" alt="">'+t+" "+"★".repeat(i+1)+"</button>";});
 html+='<button class="big-btn ghost" onclick="CK.hidePanel()">'+T.menuBtn+"</button>";showPanel(html);}
function calendar(){var now=new Date(),y=now.getFullYear(),mo=now.getMonth();
 var days=new Date(y,mo+1,0).getDate(),html="<h3>"+T.calendar+"</h3><div class=\"cal-grid\">";
 for(var d=1;d<=days;d++){var ds=y+"-"+String(mo+1).padStart(2,"0")+"-"+String(d).padStart(2,"0");
  var future=d>now.getDate();
  html+='<button class="cal'+(save.dailyDone[ds]?" done":"")+(d===now.getDate()?" today":"")+'" '+
   (future?"disabled":"")+' onclick="CK.daily(\''+ds+'\')">'+d+(save.dailyDone[ds]?" ★":"")+"</button>";}
 html+='</div><button class="big-btn ghost" onclick="CK.hidePanel()">'+T.menuBtn+"</button>";showPanel(html);}
function claimGift(){var td=todayStr();if(save.lastGift===td){note(fmt(T.streak,{n:save.streak}));return;}
 var yest=todayStr(new Date(Date.now()-86400000));
 save.streak=save.lastGift===yest?save.streak+1:1;save.lastGift=td;
 var reward=30+save.streak*10;save.coins+=reward;persist();refreshHud();snd("gift");confetti();
 showPanel('<img class="mascot-sm" src="'+M+'icon-chest.png" alt=""><h3>'+T.gift+"</h3>"+
  '<p class="how-p">'+T.giftSub+"<br>"+fmt(T.streak,{n:save.streak})+"</p>"+
  '<p class="how-p"><img src="'+M+'icon-coin.png" style="width:20px;vertical-align:-4px"> +'+reward+"</p>"+
  '<button class="big-btn" onclick="CK.hidePanel()">'+T.claim+"</button>");}
function claimChest(){var avail=Math.floor(totalStars()/30)-save.chests;
 if(avail<=0){note(T.chest+" · "+totalStars()+"/"+(Math.floor(totalStars()/30)*30+30)+" ★");return;}
 save.chests++;var reward=150;save.coins+=reward;persist();refreshHud();snd("chest");confetti();
 showPanel('<img class="mascot-sm" src="'+M+'icon-chest.png" alt=""><h3>'+T.chest+"</h3>"+
  '<p class="how-p">'+T.chestSub+"</p>"+
  '<p class="how-p"><img src="'+M+'icon-coin.png" style="width:20px;vertical-align:-4px"> +'+reward+"</p>"+
  '<button class="big-btn" onclick="CK.hidePanel()">'+T.claim+"</button>");}
function collection(){var ts=totalStars(),html="<h3>"+T.collection+"</h3><h4>"+T.bannerH+'</h4><div class="col-row">';
 BANNER_FILES.forEach(function(f,i){var un=ts>=BANNER_STARS[i];
  html+='<button class="col-item'+(save.banner===i?" sel":"")+'" '+(un?"":"disabled")+
   ' onclick="CK.pickBanner('+i+')"><img src="'+M+f+'" alt=""><span>'+T.banners[i]+"</span><small>"+
   (save.banner===i?T.selected:un?"":fmt(T.unlockStars,{n:BANNER_STARS[i]}))+"</small></button>";});
 html+='</div><h4>'+T.themeH+'</h4><div class="col-row">';
 REALM_BG.forEach(function(f,i){var un=ts>=THEME_STARS[i];
  html+='<button class="col-item'+(save.theme===i?" sel":"")+'" '+(un?"":"disabled")+
   ' onclick="CK.pickTheme('+i+')"><img class="scene-thumb" src="'+M+f+'" alt=""><span>'+T.themes[i]+"</span><small>"+
   (save.theme===i?T.selected:un?"":fmt(T.unlockStars,{n:THEME_STARS[i]}))+"</small></button>";});
 html+='</div><button class="big-btn ghost" onclick="CK.hidePanel()">'+T.menuBtn+"</button>";showPanel(html);}
function pickBanner(i){save.banner=i;persist();snd("click");collection();}
function pickTheme(i){save.theme=i;save.themeSet=true;persist();snd("click");collection();}
function achState(){var ts=totalStars();return [
 save.stats.wins>=1,save.stats.mines>=10,save.stats.keeps>=5,save.unlocked>10,
 save.unlocked>20,(save.stars[40]||0)>0,save.stats.dailyWins>=5,ts>=60];}
function checkAch(){var st=achState(),changed=false;
 st.forEach(function(un,i){if(un&&!save.ach[i]){save.ach[i]=1;changed=true;save.coins+=50;}});
 if(changed){persist();refreshHud();}}
function achievements(){var st=achState(),html="<h3>"+T.achievements+"</h3>";
 T.ach.forEach(function(a,i){html+='<div class="ach'+(st[i]?" un":"")+'"><img src="'+M+
  ["icon-swords.png","icon-crystal.png","keep-1.png","icon-banner.png","icon-star.png","icon-trophy.png","icon-calendar.png","icon-chest.png"][i]+
  '" alt=""><div><b>'+a[0]+"</b><small>"+a[1]+"</small></div><span>"+(st[i]?"★":"☆")+"</span></div>";});
 html+='<button class="big-btn ghost" onclick="CK.hidePanel()">'+T.menuBtn+"</button>";showPanel(html);}
function howto(){showPanel('<img class="mascot-sm" src="'+M+'mascot.png" alt=""><h3>'+T.howto+"</h3>"+
 '<p class="how-p">'+T.onb1+'</p><p class="how-p">'+T.onb2+'</p><p class="how-p">'+T.onb3+"</p>"+
 '<div class="col-row">'+UNIT_TYPES.map(function(t,i){return '<div class="col-item"><img src="'+M+"unit-"+t+
  '.png" alt=""><span>'+T.units[i]+"</span><small>"+T.unitDesc[i]+"</small></div>";}).join("")+"</div>"+
 '<button class="big-btn" onclick="CK.hidePanel()">'+T.start+"</button>");}
function toggleSound(){save.sound=!save.sound;persist();refreshHud();
 if(!save.sound&&music){music.pause();music=null;}else startMusic();}
function startOnboard(){save.onboarded=true;persist();$("onboard").style.display="none";snd("click");}
window.CK={continueCampaign:continueCampaign,campaignGrid:campaignGrid,skirmishPanel:skirmishPanel,
 skirmish:skirmish,daily:daily,calendar:calendar,claimGift:claimGift,claimChest:claimChest,
 collection:collection,pickBanner:pickBanner,pickTheme:pickTheme,achievements:achievements,
 howto:howto,toMenu:toMenu,hidePanel:hidePanel,playMission:playMission,recruit:recruit,
 upgrade:upgrade,armBuild:armBuild,power:power,endTurn:endTurn,pauseGame:pauseGame,
 toggleSound:toggleSound,fullscreen:fullscreen,startOnboard:startOnboard};
refreshHud();
setTimeout(function(){$("splash").classList.add("hide");
 if(!save.onboarded)$("onboard").style.display="flex";},1600);
$("splash").onclick=function(){$("splash").classList.add("hide");
 if(!save.onboarded)$("onboard").style.display="flex";};
/* QA hooks */
window.CK._state=function(){return{battle:battle,mode:mode,save:save};};
var q=new URLSearchParams(location.search);
if(q.get("qa")==="battle"){save.onboarded=true;playMission(+(q.get("m")||3));$("splash").classList.add("hide");}
if(q.get("qa")==="win"){save.onboarded=true;playMission(1);$("splash").classList.add("hide");
 battle.winner=0;finishBattle();}
if(q.get("qa")){save.onboarded=true;$("onboard").style.display="none";}
})();
