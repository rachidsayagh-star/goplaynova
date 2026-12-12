/* Nova Party Cards — UI */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const MEDIA="https://pub-4fb020d95d7547a49f4fcc62f6c7b1ce.r2.dev/assets/images/nova-party-cards/";
const AUDIO="https://pub-4fb020d95d7547a49f4fcc62f6c7b1ce.r2.dev/assets/audio/nova-party-cards/";
const T=window.NPC_STRINGS, LANG=document.documentElement.lang||"en";
const fmt=(s,o)=>s.replace(/\{(\w+)\}/g,(m,k)=>o&&o[k]!==undefined?o[k]:m);
const todayStr=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");};
const ydayStr=()=>{const d=new Date(Date.now()-864e5);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");};
let S;
try{S=JSON.parse(localStorage.getItem("novaPartySaveV1"))||null;}catch(e){S=null;}
if(!S)S={coins:150,stars:{},tableStars:{},unlockedTable:1,achv:{},streak:0,lastGift:"",chests:0,
 dailyDone:{},sound:1,back:"purple",backs:{purple:1},theme:"party",themes:{party:1},
 avatar:"girl",avatars:{girl:1,boy:1,fox:1,penguin:1},roundsWon:0,novaCount:0,hintsDay:"",hintsUsed:0,seenHow:0};
function save(){try{localStorage.setItem("novaPartySaveV1",JSON.stringify(S));}catch(e){}}
const totalStars=()=>Object.values(S.tableStars).reduce((a,b)=>a+b,0)+(S.dailyStars||0);
const AVATARS=["girl","boy","fox","penguin","panda","frog","owl","robot"];
const AV_PRICE={panda:150,frog:200,owl:350,robot:600};
const BACKS=["purple","teal","pink","royal"]; const BACK_PRICE={teal:200,pink:400,royal:800};
const THEMES=["party","ocean","candy"]; const THEME_PRICE={ocean:250,candy:450};
const THEME_FILTER={party:"none",ocean:"hue-rotate(55deg) saturate(1.15)",candy:"hue-rotate(-65deg) saturate(1.25)"};
/* audio */
let actx=null,master=null;const buffers={};
function audioInit(){if(actx)return;try{actx=new (window.AudioContext||window.webkitAudioContext)();
 master=actx.createGain();master.gain.value=S.sound?0.9:0;master.connect(actx.destination);}catch(e){}}
async function loadSnd(name){if(buffers[name]||!actx)return buffers[name];
 try{const r=await fetch(AUDIO+name+".mp3");buffers[name]=await actx.decodeAudioData(await r.arrayBuffer());}catch(e){}
 return buffers[name];}
async function snd(name,vol){if(!S.sound)return;audioInit();if(!actx)return;
 if(actx.state==="suspended")actx.resume();
 const b=await loadSnd(name);if(!b)return;
 const src=actx.createBufferSource();src.buffer=b;
 const g=actx.createGain();g.gain.value=vol||0.8;src.connect(g);g.connect(master);src.start();}
let musicSrc=null;
async function music(){if(musicSrc||!S.sound)return;audioInit();if(!actx)return;
 const b=await loadSnd("music");if(!b||musicSrc)return;
 musicSrc=actx.createBufferSource();musicSrc.buffer=b;musicSrc.loop=true;
 const g=actx.createGain();g.gain.value=0.35;musicSrc.connect(g);g.connect(master);musicSrc.start();}
function buzz(ms){try{if(navigator.vibrate)navigator.vibrate(ms);}catch(e){}}
/* game state */
let mode=null,tableIdx=0,roster=["panda","fox","owl"],target=200,matchScores=[0,0,0,0],roundNo=0;
let st=null,rng=npcRng(Date.now()%2147483647),busy=false,novaTimer=null,novaPending=false,pendingWild=null;
const names=()=>[T.you,...roster.map(r=>T[r])];
const avatarOf=p=>p===0?S.avatar:roster[p-1];
function msg(t){$("msg").textContent=t;}
function hud(){$("coinN").textContent=S.coins;$("starN").textContent=totalStars();
 $("soundBtn").textContent=S.sound?"🔊":"🔇";
 $("menuCoins").textContent=S.coins;$("menuStars").textContent=totalStars();}
function show(id){document.querySelectorAll(".ov").forEach(o=>o.style.display=o.id===id?"flex":"none");}
function cardImg(card){
 if(card.type==="wild")return MEDIA+"card-wild.png";
 if(card.type==="wildstorm")return MEDIA+"card-wild.png";
 if(card.type==="storm")return MEDIA+"card-storm.png";
 if(card.type==="reverse")return MEDIA+"card-reverse.png";
 if(card.type==="shield")return MEDIA+"card-shield.png";
 return MEDIA+"card-"+card.color+".png";}
function cardLabel(card){
 if(card.type==="num")return String(card.value);
 if(card.type==="storm")return "+2"; if(card.type==="wildstorm")return "+4";
 if(card.type==="wild")return "★"; return "";}
function cardEl(card,opts){
 opts=opts||{};const b=document.createElement("button");b.className="pcard"+(opts.cls?" "+opts.cls:"");
 b.setAttribute("aria-label",(card.color!=="wild"?T[card.color]+" ":"")+(card.type==="num"?card.value:T[card.type]));
 b.innerHTML='<img src="'+cardImg(card)+'" alt="">'+
  (card.type==="num"?'<span class="pnum">'+card.value+'</span><span class="pnum small tl">'+card.value+'</span><span class="pnum small br">'+card.value+"</span>":"")+
  (cardLabel(card)&&card.type!=="num"?'<span class="pact">'+cardLabel(card)+"</span>":"")+
  (card.color!=="wild"&&card.type!=="num"?'<span class="pdot dot-'+card.color+'"></span>':"");
 if(opts.onClick)b.onclick=opts.onClick;
 return b;}
function render(){
 if(!st)return;
 // opponents
 const opp=$("opps");opp.innerHTML="";
 for(let p=1;p<4;p++){
  const d=document.createElement("div");d.className="opp"+(st.turn===p&&!st.finished?" active":"");
  const backs=Math.min(st.hands[p].length,10);
  d.innerHTML='<img class="opp-av" src="'+MEDIA+"avatar-"+avatarOf(p)+'.png" alt="">'+
   '<div class="opp-name">'+names()[p]+'</div>'+
   '<div class="opp-meta">'+fmt(T.cards_left,{n:st.hands[p].length})+" · "+matchScores[p]+"</div>"+
   '<div class="mini-backs">'+("<img src=\""+MEDIA+"back-"+S.back+'.png" alt="">').repeat(backs)+"</div>";
  opp.appendChild(d);}
 // center
 const top=st.discard[st.discard.length-1];
 const disc=$("discard");disc.innerHTML="";disc.appendChild(cardEl(top,{cls:"big"}));
 $("deckCount").textContent=st.deck.length;
 $("deckImg").src=MEDIA+"back-"+S.back+".png";
 const chip=$("colorChip");chip.className="color-chip dot-"+st.activeColor;
 $("colorName").textContent=T[st.activeColor];
 $("dirArrow").textContent=st.dir===1?"⟳":"⟲";
 $("pendingBadge").style.display=st.pending>0?"inline-flex":"none";
 $("pendingBadge").textContent="+"+st.pending;
 $("roundInfo").textContent=fmt(T.round,{n:roundNo})+" · "+T.total_score+": "+matchScores[0]+" / "+target;
 // player
 $("playerAv").src=MEDIA+"avatar-"+S.avatar+".png";
 $("playerName").textContent=T.you+" · "+matchScores[0];
 const hand=$("hand");hand.innerHTML="";
 const myTurn=st.turn===0&&!st.finished&&!busy;
 st.hands[0].forEach((card,i)=>{
  const playable=myTurn&&npcPlayable(card,top,st.activeColor,st.pending)&&(st.drewCardId===null||st.drewCardId===card.id);
  const el=cardEl(card,{cls:(playable?"playable":"")+(st.drewCardId===card.id?" drawn":""),
    onClick:()=>playerPlay(card)});
  el.style.zIndex=i;el.dataset.cardId=card.id;
  if(!playable&&myTurn)el.classList.add("dim");
  hand.appendChild(el);});
 $("drawBtn").disabled=!myTurn||st.drewCardId!==null;
 $("passBtn").style.display=(myTurn&&st.drewCardId!==null)?"flex":"none";
 $("hintBtn").disabled=!myTurn;
 $("novaBtn").classList.toggle("pulse",novaPending);
 hud();}
function confetti(){
 const layer=$("confetti");layer.innerHTML="";layer.style.display="block";
 const imgs=["icon-star.png","icon-balloons.png","icon-coin.png","icon-crown.png"];
 for(let i=0;i<36;i++){const im=document.createElement("img");im.src=MEDIA+imgs[i%4];im.alt="";
  im.style.left=(Math.random()*96)+"%";im.style.animationDelay=(Math.random()*0.7)+"s";
  im.style.width=(18+Math.random()*26)+"px";layer.appendChild(im);}
 setTimeout(()=>{layer.style.display="none";layer.innerHTML="";},3400);}
function checkAchv(){
 const cond={a1:S.roundsWon>=1,a2:S.roundsWon>=10,a3:S.roundsWon>=50,
  a4:S.unlockedTable>=4,a5:!!S.tableStars[11],a6:S.streak>=7,a7:S.novaCount>=10,a8:totalStars()>=30};
 for(const k in cond)if(cond[k]&&!S.achv[k]){S.achv[k]=1;S.coins+=50;snd("unlock");msg(T[k]+" +50 🪙");}
 save();}
function startMatch(m,tIdx){
 mode=m;tableIdx=tIdx||0;matchScores=[0,0,0,0];roundNo=0;
 if(m==="tournament"){const tb=NPC_TABLES[tableIdx];roster=tb.roster.slice();target=tb.target;}
 else if(m==="daily"){const seed=npcHash("nova-daily-"+todayStr());const r=npcRng(seed);
  const pool=["panda","frog","fox","penguin","owl"];roster=[0,1,2].map(()=>pool[Math.floor(r()*pool.length)]);target=1;}
 else{roster=["panda","fox","owl"];target=200;}
 show(null);music();startRound();}
function startRound(){
 roundNo++;busy=false;novaPending=false;pendingWild=null;
 const seed=mode==="daily"?npcHash("nova-daily-"+todayStr()+"-round"+roundNo):(Date.now()%2147483647)+roundNo*7919;
 st=npcCreateRound(seed);rng=npcRng(seed^0x9e3779b9);
 snd("shuffle");render();msg(T.your_turn);
 if(st.turn!==0)aiLoop();}
function playerPlay(card){
 if(!st||busy||st.turn!==0||st.finished)return;
 const top=st.discard[st.discard.length-1];
 if(!npcPlayable(card,top,st.activeColor,st.pending)||(st.drewCardId!==null&&st.drewCardId!==card.id)){
  snd("invalid");buzz(40);msg(st.pending>0?fmt(T.draw_penalty,{n:st.pending}):T.hint_none);return;}
 if(card.color==="wild"){pendingWild=card;show("colorOv");snd("click");return;}
 doPlay(0,card.id,card.color);}
function doPlay(p,cardId,color){
 const before=st.hands[p].length;
 const r=npcPlay(st,p,cardId,color,rng);if(!r.ok)return;
 const card=st.discard[st.discard.length-1];
 snd(card.color==="wild"?"wild":card.type==="num"?"card":"special");buzz(18);
 handleEvents(r.events,p);render();
 if(st.finished){roundEnd();return;}
 if(p===0&&st.hands[0].length===1&&before>1)armNova();
 afterTurn();}
function armNova(){
 novaPending=true;render();
 clearTimeout(novaTimer);
 novaTimer=setTimeout(()=>{
  if(novaPending&&st&&!st.finished&&st.hands[0].length===1){
   novaPending=false;msg(T.nova_missed);snd("invalid");buzz([60,40,60]);
   npcDrawCardsSafe(0,2);render();}
 },4500);}
function npcDrawCardsSafe(p,n){
 // use core draw mechanics via pending trick
 const oldPending=st.pending,oldTurn=st.turn;
 st.pending=n;st.turn=p;const keepDrew=st.drewCardId;st.drewCardId=null;
 npcDraw(st,p,rng);st.pending=oldPending;st.turn=oldTurn;st.drewCardId=keepDrew;}
function handleEvents(events,p){
 for(const e of events){
  if(e.type==="shield")msg(fmt(T.skipped,{name:names()[e.target]}));
  else if(e.type==="reverse")msg(T.reversed);
  else if(e.type==="storm")msg(fmt(T.draw_penalty,{n:e.pending}));
  else if(e.type==="nova"&&e.player!==0){msg(fmt(T.nova_shout,{name:names()[e.player]}));snd("nova");}
  else if(e.type==="penaltyDraw")msg(fmt(T.storm_hit,{name:names()[e.player],n:e.count}));}}
function afterTurn(){
 if(st.finished)return;
 if(st.turn===0){msg(st.pending>0?fmt(T.draw_penalty,{n:st.pending}):T.your_turn);render();}
 else aiLoop();}
async function aiLoop(){
 if(busy)return;busy=true;render();
 while(st&&!st.finished&&st.turn!==0){
  const p=st.turn;msg(fmt(T.ai_turn,{name:names()[p]}));render();
  await new Promise(r=>setTimeout(r,750+Math.random()*550));
  if(!st||st.finished)break;
  const mv=npcAiChoose(st,p,roster[p-1],rng);
  if(mv.action==="play"){const r=npcPlay(st,p,mv.cardId,mv.color,rng);
   const card=st.discard[st.discard.length-1];
   snd(card.color==="wild"?"wild":card.type==="num"?"card":"special");
   handleEvents(r.events,p);}
  else if(mv.action==="draw"){const r=npcDraw(st,p,rng);snd("draw");handleEvents(r.events,p);
   render();await new Promise(r2=>setTimeout(r2,450));
   if(st.turn===p&&st.drewCardId!==null){const mv2=npcAiChoose(st,p,roster[p-1],rng);
    if(mv2.action==="play"){const r2=npcPlay(st,p,mv2.cardId,mv2.color,rng);snd("card");handleEvents(r2.events,p);}
    else npcPass(st,p);}}
  else npcPass(st,p);
  render();}
 busy=false;render();
 if(st&&st.finished)roundEnd();
 else if(st&&st.turn===0)msg(st.pending>0?fmt(T.draw_penalty,{n:st.pending}):T.your_turn);}
function roundEnd(){
 clearTimeout(novaTimer);novaPending=false;
 const scores=npcRoundScores(st);
 for(let p=0;p<4;p++)matchScores[p]+=scores[p];
 const iWon=st.winner===0;
 if(iWon){S.roundsWon++;snd("win");confetti();buzz([60,40,120]);}
 else snd("lose");
 render();
 const matchOver=mode==="daily"||matchScores.some(s=>s>=target);
 setTimeout(()=>{
  $("endTitle").textContent=iWon?T.round_win.replace("{n}",scores[0]):fmt(T.round_lose,{name:names()[st.winner]});
  let body=names().map((n,p)=>n+": "+matchScores[p]).join(" · ");
  let coins=0,stars=0;
  if(matchOver){
   const champ=matchScores.indexOf(Math.max(...matchScores));
   const iChamp=champ===0;
   $("endTitle").textContent=iChamp?T.match_win:fmt(T.match_lose,{name:names()[champ]});
   if(iChamp){
    if(mode==="tournament"){const tb=NPC_TABLES[tableIdx];coins=tb.reward;
     const margin=matchScores[0]-Math.max(matchScores[1],matchScores[2],matchScores[3]);
     stars=margin>=150?3:margin>=70?2:1;
     if(stars>(S.tableStars[tableIdx]||0))S.tableStars[tableIdx]=stars;
     if(tableIdx+2>S.unlockedTable&&tableIdx<11)S.unlockedTable=tableIdx+2;}
    else if(mode==="daily"){coins=120;stars=3;
     if(!S.dailyDone[todayStr()]){S.dailyDone[todayStr()]=1;S.dailyStars=(S.dailyStars||0)+1;}}
    else{coins=80;stars=matchScores[0]>=300?3:2;}
    S.coins+=coins;confetti();snd("unlock");}
   else if(mode==="daily"&&iWon){coins=60;S.coins+=coins;}
   body+="\n"+(coins?fmt(T.win_coins,{n:coins})+" ":"")+(stars?fmt(T.stars_earned,{n:stars}):"");
   $("nextBtn").style.display="none";$("rematchBtn").style.display="flex";
  }else{$("nextBtn").style.display="flex";$("rematchBtn").style.display="none";}
  $("endBody").textContent=body;
  $("endImg").src=MEDIA+(iWon||matchScores[0]===Math.max(...matchScores)?"icon-trophy.png":"icon-balloons.png");
  save();checkAchv();hud();show("endOv");
 },900);}
/* menu builders */
function openMenu(){hud();$("giftDot").style.display=S.lastGift!==todayStr()?"block":"none";show("menuOv");}
function openTables(){
 const g=$("tableGrid");g.innerHTML="";
 NPC_TABLES.forEach((tb,i)=>{
  const locked=i+1>S.unlockedTable;const stars=S.tableStars[i]||0;
  const b=document.createElement("button");b.className="table-card"+(locked?" locked":"");
  b.innerHTML='<img src="'+MEDIA+"avatar-"+tb.roster[2]+'.png" alt=""><b>'+fmt(T.table,{n:i+1})+"</b>"+
   "<small>"+tb.roster.map(r=>T[r]).join(" · ")+"</small>"+
   "<small>"+fmt(T.target,{n:tb.target})+" · "+fmt(T.reward,{n:tb.reward})+" 🪙</small>"+
   '<span class="tstars">'+"★".repeat(stars)+"☆".repeat(3-stars)+"</span>"+
   (locked?"<small>🔒 "+T.locked+"</small>":"");
  b.onclick=()=>{if(locked){snd("invalid");return;}snd("click");startMatch("tournament",i);};
  g.appendChild(b);});
 show("tablesOv");}
function openDaily(){
 const cal=$("calGrid");cal.innerHTML="";
 const now=new Date(),y=now.getFullYear(),m=now.getMonth();
 const first=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate();
 for(let i=0;i<first;i++)cal.appendChild(document.createElement("span"));
 for(let d=1;d<=days;d++){
  const key=y+"-"+String(m+1).padStart(2,"0")+"-"+String(d).padStart(2,"0");
  const s=document.createElement("span");s.className="cal-day"+(S.dailyDone[key]?" done":"")+(d===now.getDate()?" today":"");
  s.textContent=S.dailyDone[key]?"★":d;cal.appendChild(s);}
 $("dailyInfo").textContent=S.dailyDone[todayStr()]?T.daily_done:T.daily_how;
 show("dailyOv");}
function openGifts(){
 const ready=S.lastGift!==todayStr();
 $("giftInfo").textContent=fmt(T.streak,{n:S.streak})+(ready?" · "+T.gift_ready:" · "+T.come_tomorrow);
 const cal=$("giftCal");cal.innerHTML="";
 for(let i=1;i<=7;i++){const d=document.createElement("div");
  d.innerHTML='<img src="'+MEDIA+'icon-gift.png" alt=""><span>'+i+"</span>";
  if(i<=((S.streak-1)%7)+1&&S.streak>0)d.className="done";cal.appendChild(d);}
 $("claimBtn").disabled=!ready;
 const chests=Math.floor(totalStars()/6)-S.chests;
 $("chestInfo").textContent=chests>0?fmt(T.chest_ready,{n:chests}):T.chest_hint;
 $("chestBtn").disabled=chests<=0;show("giftsOv");}
function openAchv(){
 const w=$("achvList");w.innerHTML="";
 for(let i=1;i<=8;i++){const got=S.achv["a"+i];
  const d=document.createElement("div");d.className="row-item"+(got?"":" locked-row");
  d.innerHTML='<img src="'+MEDIA+(got?"icon-trophy.png":"icon-star.png")+'" alt=""><span class="grow"><b>'+T["a"+i]+"</b></span><span>"+(got?"+50 🪙":"🔒")+"</span>";
  w.appendChild(d);}
 show("achvOv");}
function shopRow(img,title,price,owned,equipped,onClick){
 const d=document.createElement("button");d.className="row-item shop-row";
 d.innerHTML='<img src="'+img+'" alt=""><span class="grow"><b>'+title+"</b></span><span>"+
  (equipped?"✔ "+T.equipped:owned?T.equip:price+" 🪙")+"</span>";
 d.onclick=onClick;return d;}
function openShop(){
 const w=$("shopList");w.innerHTML="";
 const h=t=>{const e=document.createElement("h3");e.className="shop-h";e.textContent=t;w.appendChild(e);};
 h(T.backs);
 BACKS.forEach(b=>w.appendChild(shopRow(MEDIA+"back-"+b+".png",T["back_"+b],BACK_PRICE[b]||0,!!S.backs[b],S.back===b,()=>{
  if(S.backs[b]){S.back=b;}else if(S.coins>=BACK_PRICE[b]){S.coins-=BACK_PRICE[b];S.backs[b]=1;S.back=b;snd("unlock");confetti();}
  else{msg(fmt(T.need_coins,{n:BACK_PRICE[b]}));snd("invalid");return;}
  save();hud();openShop();if(st)render();})));
 h(T.themes);
 THEMES.forEach(t=>w.appendChild(shopRow(MEDIA+"bg-table.webp",T["theme_"+t],THEME_PRICE[t]||0,!!S.themes[t],S.theme===t,()=>{
  if(S.themes[t]){S.theme=t;}else if(S.coins>=THEME_PRICE[t]){S.coins-=THEME_PRICE[t];S.themes[t]=1;S.theme=t;snd("unlock");confetti();}
  else{msg(fmt(T.need_coins,{n:THEME_PRICE[t]}));snd("invalid");return;}
  save();applyTheme();hud();openShop();})));
 h(T.avatars);
 AVATARS.forEach(a=>w.appendChild(shopRow(MEDIA+"avatar-"+a+".png",T[a]||a,AV_PRICE[a]||0,!!S.avatars[a],S.avatar===a,()=>{
  if(S.avatars[a]){S.avatar=a;}else if(S.coins>=AV_PRICE[a]){S.coins-=AV_PRICE[a];S.avatars[a]=1;S.avatar=a;snd("unlock");confetti();}
  else{msg(fmt(T.need_coins,{n:AV_PRICE[a]}));snd("invalid");return;}
  save();hud();openShop();if(st)render();})));
 show("shopOv");}
function applyTheme(){$("bgImg").style.filter=THEME_FILTER[S.theme]||"none";}
/* wiring */
document.querySelectorAll("[data-t]").forEach(e=>{e.textContent=T[e.dataset.t]||"";});
$("quickBtn").onclick=()=>{snd("click");startMatch("quick");};
$("tourneyBtn").onclick=()=>{snd("click");openTables();};
$("dailyBtn").onclick=()=>{snd("click");openDaily();};
$("dailyPlayBtn").onclick=()=>{snd("click");startMatch("daily");};
$("giftsBtn").onclick=()=>{snd("click");openGifts();};
$("achvBtn").onclick=()=>{snd("click");openAchv();};
$("shopBtn").onclick=()=>{snd("click");openShop();};
$("howBtn").onclick=()=>{snd("click");show("howOv");};
document.querySelectorAll(".close-ov").forEach(b=>b.onclick=()=>{snd("click");if(st&&!st.finished)show(null);else openMenu();});
$("menuBtn").onclick=()=>{snd("click");openMenu();};
$("drawBtn").onclick=drawAction;$("deckBtn").onclick=drawAction;
function drawAction(){
 if(!st||busy||st.turn!==0||st.finished||st.drewCardId!==null)return;
 const r=npcDraw(st,0,rng);snd("draw");handleEvents(r.events,0);render();
 if(st.drewCardId!==null)msg(T.your_turn);else afterTurn();}
$("passBtn").onclick=()=>{if(npcPass(st,0).ok){snd("click");render();afterTurn();}};
$("hintBtn").onclick=()=>{
 if(!st||busy||st.turn!==0)return;
 if(S.hintsDay!==todayStr()){S.hintsDay=todayStr();S.hintsUsed=0;}
 if(S.hintsUsed>=3){if(S.coins<10){msg(fmt(T.need_coins,{n:10}));return;}S.coins-=10;}
 S.hintsUsed++;save();hud();
 const id=npcHint(st,0);
 if(id===null){msg(T.hint_none);snd("invalid");return;}
 snd("special");msg(T.hint_cost+" · "+fmt(T.free_hints,{n:Math.max(0,3-S.hintsUsed)}));
 const el=document.querySelector('[data-card-id="'+id+'"]');
 if(el){el.classList.add("hinted");setTimeout(()=>el.classList.remove("hinted"),1800);}};
$("novaBtn").onclick=()=>{
 if(novaPending){novaPending=false;clearTimeout(novaTimer);S.novaCount++;S.coins+=20;save();
  snd("nova");confetti();msg(T.nova_bonus);checkAchv();render();}
 else snd("click");};
document.querySelectorAll(".color-pick").forEach(b=>b.onclick=()=>{
 const c=b.dataset.color;show(null);
 if(pendingWild){const card=pendingWild;pendingWild=null;doPlay(0,card.id,c);}});
$("nextBtn").onclick=()=>{show(null);startRound();};
$("rematchBtn").onclick=()=>{show(null);startMatch(mode,tableIdx);};
$("endMenuBtn").onclick=openMenu;
$("claimBtn").onclick=()=>{
 if(S.lastGift===todayStr())return;
 S.streak=S.lastGift===ydayStr()?S.streak+1:1;S.lastGift=todayStr();
 S.coins+=40+Math.min(S.streak,7)*15;save();snd("coin");confetti();checkAchv();hud();openGifts();};
$("chestBtn").onclick=()=>{
 const chests=Math.floor(totalStars()/6)-S.chests;if(chests<=0)return;
 S.chests+=chests;S.coins+=chests*150;save();snd("unlock");confetti();hud();openGifts();};
$("soundBtn").onclick=()=>{S.sound=S.sound?0:1;save();hud();
 if(master)master.gain.value=S.sound?0.9:0;
 if(S.sound){snd("click");music();}};
$("fsBtn").onclick=()=>{try{if(document.fullscreenElement)document.exitFullscreen();
 else document.documentElement.requestFullscreen().catch(()=>{});}catch(e){}};
$("backBtn").onclick=e=>{if(document.fullscreenElement){e.preventDefault();
 document.exitFullscreen().then(()=>location.href=$("backBtn").href).catch(()=>location.href=$("backBtn").href);}};
$("playFab").onclick=()=>{audioInit();music();
 try{if(!document.fullscreenElement&&window.innerWidth<900)document.documentElement.requestFullscreen().catch(()=>{});}catch(e){}
 openMenu();};
/* splash */
applyTheme();hud();
let splashGone=false;
function hideSplash(){if(splashGone)return;splashGone=true;$("splash").style.display="none";
 if(!S.seenHow){S.seenHow=1;save();show("howOv");}else openMenu();}
$("splash").onclick=hideSplash;setTimeout(hideSplash,1900);
/* preload key media */
["bg-table.webp","thumbnail.webp","card-red.png","card-blue.png","card-green.png","card-yellow.png",
 "card-wild.png","card-storm.png","card-reverse.png","card-shield.png","back-"+S.back+".png"].forEach(f=>{
 const i=new Image();i.src=MEDIA+f;});
window.__npc={get st(){return st;},startMatch,render,S};
})();
