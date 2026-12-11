"use strict";
const MEDIA="https://pub-4fb020d95d7547a49f4fcc62f6c7b1ce.r2.dev/assets/images/escape-room-mysteries/";
const AUDIO="https://pub-4fb020d95d7547a49f4fcc62f6c7b1ce.r2.dev/assets/audio/escape-room-mysteries/";
const $=id=>document.getElementById(id);
const fmt=(s,o)=>s.replace(/\{(\w+)\}/g,(m,k)=>o[k]!==undefined?o[k]:m);
const todayStr=()=>{const d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();};
function seedRand(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return()=>{h=Math.imul(h^h>>>15,2246822507);h=Math.imul(h^h>>>13,3266489909);return((h^=h>>>16)>>>0)/4294967296;};}

/* ---------- room data ----------
 act: examine|take|use|code|door ; use: item needed (auto-used if held, consumed if eat)
 code: reqFlag must be set before keypad; give: item granted; flag: set on success */
const ROOMS=[
{img:"room-library.webp",code:"4729",steps:["shelf","globe","desk","combine","corner","safe","door"],hs:[
 {id:"shelf",x:2,y:38,w:20,h:17,act:"examine",give:"silverkey",txt:"lib_shelf"},
 {id:"globe",x:11,y:86,w:21,h:14,act:"use",item:"silverkey",eat:1,give:"matches",txt:"lib_globe",fail:"lib_globe_fail"},
 {id:"desk",x:27,y:78,w:17,h:14,act:"take",give:"candle",txt:"lib_desk"},
 {id:"corner",x:52,y:66,w:17,h:17,act:"use",item:"litcandle",txt:"lib_corner",fail:"lib_corner_fail"},
 {id:"safe",x:46,y:88,w:20,h:12,act:"code",reqFlag:"corner",give:"goldenkey",txt:"lib_safe",fail:"lib_corner_fail"},
 {id:"clock",x:19,y:6,w:19,h:18,act:"examine",decoy:1,txt:"lib_clock"},
 {id:"fire",x:1,y:80,w:19,h:15,act:"examine",decoy:1,txt:"lib_fire"},
 {id:"door",x:69,y:42,w:30,h:50,act:"door",item:"goldenkey"}]},
{img:"room-pirate.webp",code:"1835",steps:["hammock","barrel","chest","door"],hs:[
 {id:"map",x:27,y:60,w:30,h:17,act:"examine",decoy:1,txt:"pir_map"},
 {id:"hammock",x:2,y:30,w:42,h:20,act:"examine",give:"crowbar",txt:"pir_hammock"},
 {id:"barrel",x:0,y:58,w:17,h:18,act:"use",item:"crowbar",give:"oilcan",txt:"pir_barrel",fail:"pir_barrel_fail"},
 {id:"chest",x:2,y:84,w:40,h:16,act:"code",reqItem:"oilcan",give:"goldenkey",txt:"pir_chest",fail:"pir_chest_fail"},
 {id:"wheel",x:44,y:5,w:31,h:18,act:"examine",decoy:1,txt:"pir_wheel"},
 {id:"port",x:74,y:2,w:26,h:17,act:"examine",decoy:1,txt:"pir_port"},
 {id:"door",x:64,y:42,w:35,h:52,act:"door",item:"goldenkey"}]},
{img:"room-lab.webp",code:"6250",steps:["bench","machine","cabinet","plant","locker","door"],hs:[
 {id:"bench",x:72,y:86,w:26,h:14,act:"take",give:"battery",txt:"lab_bench"},
 {id:"machine",x:4,y:7,w:36,h:22,act:"use",item:"battery",eat:1,txt:"lab_machine",fail:"lab_machine_fail"},
 {id:"cabinet",x:37,y:32,w:20,h:14,act:"code",reqFlag:"machine",give:"potion",txt:"lab_cabinet",fail:"lab_machine_fail"},
 {id:"plant",x:0,y:54,w:15,h:15,act:"use",item:"potion",eat:1,give:"silverkey",txt:"lab_plant",fail:"lab_plant_fail"},
 {id:"locker",x:2,y:78,w:22,h:15,act:"use",item:"silverkey",eat:1,give:"fuse",txt:"lab_locker",fail:"lab_locker_fail"},
 {id:"jars",x:0,y:42,w:32,h:11,act:"examine",decoy:1,txt:"lab_jars"},
 {id:"door",x:55,y:3,w:43,h:36,act:"door",item:"fuse",txt:"lab_door_use"}]},
{img:"room-tomb.webp",code:"3071",steps:["statue","sarco","disc","wall","chest","door"],hs:[
 {id:"statue",x:8,y:32,w:26,h:20,act:"examine",give:"scarab",txt:"tom_statue"},
 {id:"sarco",x:20,y:52,w:48,h:24,act:"use",item:"scarab",eat:1,give:"gem",txt:"tom_sarco",fail:"tom_sarco_fail"},
 {id:"disc",x:36,y:0,w:42,h:13,act:"use",item:"gem",eat:1,txt:"tom_disc",fail:"tom_disc_fail"},
 {id:"wall",x:19,y:6,w:17,h:20,act:"examine",txt:"tom_wall"},
 {id:"chest",x:66,y:60,w:34,h:20,act:"code",reqFlag:"disc",give:"goldenkey",txt:"tom_chest",fail:"tom_chest_fail"},
 {id:"jars",x:72,y:43,w:27,h:15,act:"examine",decoy:1,txt:"tom_jars"},
 {id:"door",x:42,y:20,w:30,h:27,act:"door",item:"goldenkey"}]},
{img:"room-space.webp",code:"8842",steps:["tools","panel","console","cabinet","robot","door"],hs:[
 {id:"tools",x:8,y:70,w:20,h:15,act:"take",give:"screwdriver",txt:"spa_locker"},
 {id:"panel",x:20,y:20,w:18,h:15,act:"use",item:"screwdriver",give:"chip",txt:"spa_panel",fail:"spa_panel_fail"},
 {id:"console",x:0,y:5,w:20,h:24,act:"use",item:"chip",eat:1,txt:"spa_console",fail:"spa_console_fail"},
 {id:"cabinet",x:24,y:86,w:20,h:14,act:"code",reqFlag:"console",give:"battery",txt:"spa_cabinet",fail:"spa_console_fail"},
 {id:"robot",x:0,y:44,w:28,h:20,act:"use",item:"battery",eat:1,give:"keycard",txt:"spa_robot",fail:"spa_robot_fail"},
 {id:"window",x:42,y:6,w:56,h:36,act:"examine",decoy:1,txt:"spa_window"},
 {id:"door",x:45,y:58,w:42,h:42,act:"door",item:"keycard"}]},
{img:"room-detective.webp",code:"1947",code2:"2212",steps:["board","files","desk","photo","safe","door"],hs:[
 {id:"board",x:2,y:48,w:36,h:22,act:"examine",txt:"det_board"},
 {id:"files",x:0,y:70,w:34,h:17,act:"code",reqFlag:"board",give:"brasskey",txt:"det_files",fail:"det_board"},
 {id:"desk",x:44,y:86,w:24,h:14,act:"use",item:"brasskey",eat:1,give:"magnifier",txt:"det_desk",fail:"det_desk_fail"},
 {id:"photo",x:50,y:80,w:26,h:13,act:"use",item:"magnifier",txt:"det_photo",fail:"det_photo_fail"},
 {id:"safe",x:36,y:62,w:20,h:17,act:"code",codeId:"code2",reqFlag:"photo",give:"goldenkey",txt:"det_safe",fail:"det_photo_fail"},
 {id:"phone",x:29,y:79,w:20,h:13,act:"examine",decoy:1,txt:"det_phone"},
 {id:"hat",x:2,y:70,w:14,h:12,act:"examine",decoy:1,txt:"det_hat"},
 {id:"door",x:57,y:50,w:28,h:32,act:"door",item:"goldenkey"}]},
];
const COMBINES={"candle+matches":"litcandle","matches+candle":"litcandle"};

/* ---------- save ---------- */
let S;
try{S=JSON.parse(localStorage.getItem("escapeRoomSaveV1"))||null;}catch(e){S=null;}
if(!S)S={coins:150,stars:[0,0,0,0,0,0],best:[0,0,0,0,0,0],achv:{},streak:0,lastGift:"",giftDays:{},
 dailyDone:"",dailyCount:0,chestsClaimed:0,sound:true};
const save=()=>{try{localStorage.setItem("escapeRoomSaveV1",JSON.stringify(S));}catch(e){}};
const totalStars=()=>S.stars.reduce((a,b)=>a+b,0);
const escapedCount=()=>S.stars.filter(s=>s>0).length;

/* ---------- audio ---------- */
const AU={};let musicEl=null;
function sfx(n){if(!S.sound)return;try{if(!AU[n])AU[n]=new Audio(AUDIO+n+".mp3");AU[n].currentTime=0;AU[n].play().catch(()=>{});}catch(e){}}
function music(on){if(on&&S.sound){if(!musicEl){musicEl=new Audio(AUDIO+"music.mp3");musicEl.loop=true;musicEl.volume=.5;}musicEl.play().catch(()=>{});}
 else if(musicEl)musicEl.pause();}

/* ---------- state ---------- */
let room=-1,isDaily=false,flags={},inv=[],sel=null,codes={},hintsUsed=0,t0=0,timerInt=null,playing=false;
const roomCode=(r,id)=>codes[id||"code"]||r[id||"code"]||r.code;
function msg(t){$("msg").textContent=t;}
function subCodes(t){return t.replace("{c1}",codes.code).replace("{c2}",codes.code2||"");}
function hud(){$("hudCoins").textContent=S.coins;$("hudStars").textContent=totalStars();
 $("hudRoom").textContent=room>=0?T["r"+room]:T.rooms;
 $("goalTxt").textContent=fmt(T.goal,{n:escapedCount()});
 $("goalBar").style.width=(escapedCount()/6*100)+"%";
 const chests=Math.floor(totalStars()/6)-S.chestsClaimed;
 $("chestBadge").style.display=chests>0?"flex":"none";$("chestBadge").textContent=chests;
 const gift=S.lastGift!==todayStr();
 $("giftBadge").style.display=gift?"flex":"none";$("giftBadge").textContent="1";
 $("soundBtn").textContent=S.sound?"🔊":"🔇";}
function show(id){["menuOv","giftsOv","achvOv","winOv","codeOv"].forEach(o=>$(o).classList.toggle("hidden",o!==id));}

/* ---------- menu ---------- */
function buildMenu(){const g=$("roomGrid");g.innerHTML="";
 ROOMS.forEach((r,i)=>{const locked=i>0&&S.stars[i-1]===0;
  const b=document.createElement("button");b.className="room-card";
  b.innerHTML=`<img src="${MEDIA}${r.img}" alt=""><span>${T["r"+i]}</span>
   <em class="room-stars">${"★".repeat(S.stars[i])}${"☆".repeat(3-S.stars[i])}</em>
   ${locked?`<em class="lock-badge">🔒</em>`:""}
   ${S.best[i]?`<em class="best-badge">⏱ ${fmtTime(S.best[i])}</em>`:""}`;
  b.onclick=()=>{if(locked){msg(T.lockedRoom);sfx("error");return;}startRoom(i,false);};
  g.appendChild(b);});
 const rnd=seedRand(todayStr());const di=Math.floor(rnd()*6);
 $("dailyBtn").innerHTML=`<img src="${MEDIA}icon-calendar.png" alt=""><span class="grow"><b>${T.daily}: ${T["r"+di]}</b><small>${S.dailyDone===todayStr()?T.dailyAgain:T.play}</small></span>`;
 $("dailyBtn").onclick=()=>startRoom(di,true);
 hud();}
function fmtTime(s){return Math.floor(s/60)+":"+String(s%60).padStart(2,"0");}

/* ---------- gameplay ---------- */
function startRoom(i,daily){room=i;isDaily=daily;flags={};inv=[];sel=null;hintsUsed=0;playing=true;
 const r=ROOMS[i];
 if(daily){const rnd=seedRand(todayStr()+"room"+i);
  const mk=()=>String(1000+Math.floor(rnd()*9000));
  codes={code:mk(),code2:mk()};}
 else codes={code:r.code,code2:r.code2||""};
 $("sceneImg").src=MEDIA+r.img;
 const hs=$("hotspots");hs.innerHTML="";
 r.hs.forEach(h=>{const b=document.createElement("button");b.className="hotspot";b.id="hs-"+h.id;
  b.style.left=h.x+"%";b.style.top=h.y+"%";b.style.width=h.w+"%";b.style.height=h.h+"%";
  b.setAttribute("aria-label",h.id);b.onclick=()=>tapHotspot(h);hs.appendChild(b);});
 renderInv();show(null);msg(T["r"+i+"i"]);hud();
 t0=Date.now();clearInterval(timerInt);
 timerInt=setInterval(()=>{if(playing)$("hudTime").textContent=fmtTime(Math.floor((Date.now()-t0)/1000));},500);
 $("hudTime").textContent="0:00";sfx("click");music(true);
 try{if(document.fullscreenEnabled&&!document.fullscreenElement)document.documentElement.requestFullscreen().catch(()=>{});}catch(e){}}
function renderInv(){const bar=$("invBar");bar.innerHTML="";
 if(!inv.length){bar.innerHTML=`<span class="inv-empty">🎒</span>`;return;}
 inv.forEach(it=>{const b=document.createElement("button");b.className="inv-item"+(sel===it?" sel":"");
  b.innerHTML=`<img src="${MEDIA}item-${it}.png" alt=""><small>${T["it_"+it]}</small>`;
  b.onclick=()=>tapItem(it);bar.appendChild(b);});}
function give(it){if(!inv.includes(it)){inv.push(it);renderInv();sfx("pickup");}}
function tapItem(it){sfx("click");
 if(sel&&sel!==it){const res=COMBINES[sel+"+"+it];
  if(res){inv=inv.filter(x=>x!==sel&&x!==it);sel=null;give(res);
   msg(fmt(T.combineOk,{x:T["it_"+res]}));sfx("unlock");renderInv();return;}
  msg(T.combineNo);sel=it;renderInv();return;}
 sel=(sel===it?null:it);renderInv();
 if(sel)msg(T["it_"+it]+" — "+T.selectFirst);}
function tapHotspot(h){if(!playing)return;const r=ROOMS[room];
 if(flags[h.id]&&!h.decoy){msg(T.nothing);return;}
 if(h.act==="door"){
  if(inv.includes(h.item)){if(h.txt)msg(T[h.txt]);winRoom();}
  else{msg(T.doorLocked);sfx("error");shake(h.id);}return;}
 if(h.act==="code"){
  if(h.reqFlag&&!flags[h.reqFlag]){msg(subCodes(T[h.fail]));sfx("error");return;}
  if(h.reqItem&&!inv.includes(h.reqItem)){msg(subCodes(T[h.fail]));sfx("error");return;}
  openKeypad(h);return;}
 if(h.act==="use"){
  if(!inv.includes(h.item)){msg(subCodes(T[h.fail]));sfx("error");shake(h.id);return;}
  flags[h.id]=1;if(h.eat)inv=inv.filter(x=>x!==h.item);
  msg(subCodes(T[h.txt]));sfx("unlock");
  if(h.give)give(h.give);renderInv();sparkle(h);return;}
 /* examine / take */
 msg(subCodes(T[h.txt]));sfx("click");
 if(!h.decoy){flags[h.id]=1;if(h.give)give(h.give);sparkle(h);}}
function shake(id){const el=$("hs-"+id);if(!el)return;el.classList.remove("shake");void el.offsetWidth;el.classList.add("shake");}
function sparkle(h){const sc=$("sceneWrap");
 for(let i=0;i<8;i++){const s=document.createElement("img");s.src=MEDIA+"icon-star.png";s.className="spark";
  s.style.left=(h.x+h.w/2)+"%";s.style.top=(h.y+h.h/2)+"%";
  s.style.setProperty("--dx",(Math.random()*90-45)+"px");s.style.setProperty("--dy",(Math.random()*-70-10)+"px");
  sc.appendChild(s);setTimeout(()=>s.remove(),900);}}
/* keypad */
let padTarget=null,padVal="";
function openKeypad(h){padTarget=h;padVal="";$("codeTitle").textContent=T.codeTitle;padDraw();show("codeOv");sfx("click");}
function padDraw(){$("codeDots").textContent="●".repeat(padVal.length)+"○".repeat(4-padVal.length);}
function padKey(k){sfx("click");
 if(k==="C")padVal="";else if(k==="⌫")padVal=padVal.slice(0,-1);
 else if(padVal.length<4)padVal+=k;
 padDraw();
 if(padVal.length===4){const want=roomCode(ROOMS[room],padTarget.codeId);
  if(padVal===want){const h=padTarget;flags[h.id]=1;show(null);msg(subCodes(T[h.txt]));sfx("unlock");
   if(h.give)give(h.give);sparkle(h);}
  else{msg(T.codeWrong);sfx("error");padVal="";setTimeout(padDraw,350);}}}
/* hint */
function useHint(){if(!playing)return;
 if(S.coins<30){msg(fmt(T.needCoins,{n:30}));sfx("error");return;}
 const r=ROOMS[room];let target=null;
 for(const st of r.steps){
  if(st==="combine"){if(!inv.includes("litcandle")&&!flags.corner){target="desk";break;}continue;}
  if(!flags[st]&&st!=="door"){target=st;break;}
  if(st==="door"&&!flags.door){target="door";break;}}
 if(!target)return;
 S.coins-=30;hintsUsed++;save();hud();sfx("pickup");
 msg(fmt(T.hintNext,{x:T["r"+room]}));
 const el=$("hs-"+target);if(el){el.classList.remove("hint-pulse");void el.offsetWidth;el.classList.add("hint-pulse");
  setTimeout(()=>el.classList.remove("hint-pulse"),2600);}}
/* win */
function winRoom(){playing=false;clearInterval(timerInt);sfx("door");setTimeout(()=>sfx("win"),350);
 const secs=Math.floor((Date.now()-t0)/1000);
 const stars=(secs<180&&hintsUsed<=1)?3:(secs<360&&hintsUsed<=3)?2:1;
 const coins=60+stars*20+(isDaily&&S.dailyDone!==todayStr()?100:0);
 S.coins+=coins;
 if(!isDaily){if(stars>S.stars[room])S.stars[room]=stars;
  if(!S.best[room]||secs<S.best[room])S.best[room]=secs;}
 if(isDaily&&S.dailyDone!==todayStr()){S.dailyDone=todayStr();S.dailyCount++;}
 checkAchv(secs);save();hud();confetti();
 $("winStars").textContent="★".repeat(stars)+"☆".repeat(3-stars);
 $("winText").textContent=fmt(T.winText,{t:fmtTime(secs),h:hintsUsed,c:coins});
 $("nextBtn").style.display=(!isDaily&&room<5)?"":"none";
 show("winOv");}
function confetti(){const st=$("stage");
 for(let i=0;i<36;i++){const c=document.createElement("img");
  c.src=MEDIA+(i%3?"icon-star.png":"icon-coin.png");c.className="confetti";
  c.style.left=Math.random()*96+"%";c.style.width=(16+Math.random()*18)+"px";
  c.style.animationDuration=(1.6+Math.random()*1.6)+"s";c.style.animationDelay=(Math.random()*.5)+"s";
  st.appendChild(c);setTimeout(()=>c.remove(),3800);}}
function checkAchv(secs){const un=(id,cond)=>{if(cond&&!S.achv[id])S.achv[id]=1;};
 un("a1",escapedCount()>=1||isDaily);un("a2",escapedCount()>=3);un("a3",escapedCount()>=6);
 un("a4",hintsUsed===0);un("a5",secs<120);un("a6",S.dailyCount>=1);
 un("a7",S.streak>=7);un("a8",totalStars()>=15);}

/* ---------- gifts / chests / achievements ---------- */
function buildGifts(){const today=todayStr();const can=S.lastGift!==today;
 const reward=50+((S.streak)%7)*10;
 $("giftInfo").textContent=fmt(T.streakDays,{n:S.streak})+(can?"":" — "+T.comeTomorrow);
 $("claimBtn").disabled=!can;$("claimBtn").textContent=T.claim+" 🪙"+reward;
 const cal=$("giftCal");cal.innerHTML="";
 for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);
  const key=d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();
  const div=document.createElement("div");div.textContent=d.getDate();
  if(S.giftDays[key])div.className="done";if(i===0)div.className+=" today";cal.appendChild(div);}
 const chests=Math.floor(totalStars()/6)-S.chestsClaimed;
 $("chestInfo").textContent=chests>0?fmt(T.chestReady,{n:chests}):T.chestHint;
 $("chestBtn").disabled=chests<=0;}
function claimGift(){const today=todayStr();if(S.lastGift===today)return;
 const y=new Date();y.setDate(y.getDate()-1);
 const yk=y.getFullYear()+"-"+(y.getMonth()+1)+"-"+y.getDate();
 S.streak=(S.lastGift===yk)?S.streak+1:1;
 S.coins+=50+((S.streak-1)%7)*10;S.lastGift=today;S.giftDays[today]=1;
 if(S.streak>=7)S.achv.a7=1;save();hud();buildGifts();sfx("win");confetti();}
function openChest(){const chests=Math.floor(totalStars()/6)-S.chestsClaimed;
 if(chests<=0)return;S.chestsClaimed++;S.coins+=150;save();hud();buildGifts();sfx("win");confetti();}
function buildAchv(){const list=$("achvList");list.innerHTML="";
 for(let i=1;i<=8;i++){const got=!!S.achv["a"+i];
  const d=document.createElement("div");d.className="row-item";
  d.innerHTML=`<img src="${MEDIA}icon-trophy.png" alt="" style="${got?"":"filter:grayscale(1);opacity:.45"}">
   <span class="grow"><b>${T["a"+i]}</b><small>${got?T.unlocked:T.lockedAchv}</small></span>`;
  list.appendChild(d);}}

/* ---------- wire up ---------- */
function init(){
 document.querySelectorAll("[data-t]").forEach(el=>{el.textContent=T[el.dataset.t]||el.dataset.t;});
 buildMenu();msg(T.how);hud();
 let splashGone=false;
 const hideSplash=()=>{if(splashGone)return;splashGone=true;$("splash").style.display="none";music(true);};
 $("splash").onclick=hideSplash;setTimeout(hideSplash,1900);
 $("menuBtn").onclick=()=>{playing=false;clearInterval(timerInt);buildMenu();show("menuOv");msg(T.how);hud();sfx("click");};
 $("playBtn").onclick=()=>{show(null);sfx("click");music(true);
  try{if(document.fullscreenEnabled&&!document.fullscreenElement)document.documentElement.requestFullscreen().catch(()=>{});}catch(e){}};
 $("giftsBtn").onclick=()=>{buildGifts();show("giftsOv");sfx("click");};
 $("achvBtn").onclick=()=>{buildAchv();show("achvOv");sfx("click");};
 $("claimBtn").onclick=claimGift;$("chestBtn").onclick=openChest;
 $("hintBtn").onclick=useHint;
 $("soundBtn").onclick=()=>{S.sound=!S.sound;save();hud();music(S.sound);};
 $("nextBtn").onclick=()=>startRoom(Math.min(5,room+1),false);
 $("replayBtn").onclick=()=>startRoom(room,isDaily);
 $("winMenuBtn").onclick=()=>{buildMenu();show("menuOv");msg(T.how);};
 document.querySelectorAll(".close-ov").forEach(b=>b.onclick=()=>{show(playing?null:"menuOv");sfx("click");});
 document.querySelectorAll(".pad-key").forEach(b=>b.onclick=()=>padKey(b.dataset.k));
 $("backBtn").addEventListener("click",()=>{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});});
 ROOMS.forEach(r=>{const im=new Image();im.src=MEDIA+r.img;});
}
document.addEventListener("DOMContentLoaded",init);
