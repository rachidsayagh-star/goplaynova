/* Hill Climb Nova — game shell */
const $=id=>document.getElementById(id);
const IMG="https://pub-4fb020d95d7547a49f4fcc62f6c7b1ce.r2.dev/assets/images/hill-climb-nova/";
const AUDIO="https://pub-4fb020d95d7547a49f4fcc62f6c7b1ce.r2.dev/assets/audio/hill-climb-nova/";
let save;try{save=JSON.parse(localStorage.getItem("hillClimbNovaSaveV1"))||null}catch(e){save=null}
if(!save)save={coins:250,best:{},veh:"jeep",env:"country",ownedVeh:["jeep"],ownedEnv:["country"],
 up:{engine:0,tires:0,fuel:0,grip:0},sound:true,streak:0,lastGift:"",cal:{},missions:{},achv:{},
 totalDist:0,totalFlips:0,totalCoins:0,runs:0,chests:0,dailyDone:""};
function persist(){try{localStorage.setItem("hillClimbNovaSaveV1",JSON.stringify(save))}catch(e){}}
const todayStr=()=>new Date().toISOString().slice(0,10);
function sfx(n){if(!save.sound)return;try{const a=new Audio(AUDIO+n+".mp3");a.volume=.8;a.play().catch(()=>{})}catch(e){}}
let musicEl=null,engineEl=null;
function music(on){if(on&&save.sound){if(!musicEl){musicEl=new Audio(AUDIO+"music.mp3");musicEl.loop=true;musicEl.volume=.32}musicEl.play().catch(()=>{})}else if(musicEl)musicEl.pause()}
function engineSnd(on,rpm){if(on&&save.sound){if(!engineEl){engineEl=new Audio(AUDIO+"engine.mp3");engineEl.loop=true;engineEl.volume=.4}engineEl.playbackRate=.7+Math.min(1.1,rpm||0);engineEl.play().catch(()=>{})}else if(engineEl)engineEl.pause()}
/* ---------- assets ---------- */
const IMGS={};
function loadImg(key,src){const i=new Image();i.crossOrigin="anonymous";i.src=IMG+src;IMGS[key]=i;return i}
ENVS.forEach(e=>{loadImg("bg-"+e.id,"bg-"+e.id+".webp");loadImg("ground-"+e.id,"ground-"+e.id+".webp")});
VEHICLES.forEach(v=>loadImg("veh-"+v.id,"veh-"+v.id+".png"));
["wheel","item-fuel","item-coin","item-gem","item-chest","item-star","item-gift","item-flag","item-sign"].forEach(k=>loadImg(k,k+".png"));
/* ---------- state ---------- */
let mode="menu",terr=null,veh=null,env=null,st=null,cam={x:0,y:0};
let fuel=0,fuelMax=1,coinsRun=0,flipsRun=0,airBest=0,runSeed=1,dailyMode=false,dailyTarget=0;
let pickups=[],particles=[],input={gas:false,brake:false},lastTs=0,ended=false,lowFuelWarned=false;
const UPG=[{id:"engine",icon:"🚀"},{id:"tires",icon:"🛞"},{id:"fuel",icon:"⛽"},{id:"grip",icon:"🧲"}];
const upCost=l=>Math.round(150*Math.pow(1.75,l));
const MISSIONS=[
 {id:"m1",goal:300,reward:300},{id:"m2",goal:800,reward:600},{id:"m3",goal:1500,reward:1200},
 {id:"m4",goal:2500,reward:2500},{id:"m5",goal:1,reward:400,flip:1},{id:"m6",goal:5,reward:1000,flip:1},
 {id:"m7",goal:15,reward:2500,flip:1},{id:"m8",goal:100,reward:500,coin:1},{id:"m9",goal:500,reward:1500,coin:1},
 {id:"m10",goal:3,reward:800,air:1},{id:"m11",goal:10000,reward:3000,total:1},{id:"m12",goal:50000,reward:8000,total:1}];
const ACHV=[{id:"a1"},{id:"a2"},{id:"a3"},{id:"a4"},{id:"a5"},{id:"a6"},{id:"a7"},{id:"a8"}];
function achvDone(id){
 const best=Math.max(0,...Object.values(save.best));
 switch(id){case"a1":return save.runs>=1;case"a2":return best>=1000;case"a3":return best>=2500;
 case"a4":return save.totalFlips>=10;case"a5":return save.ownedVeh.length>=4;case"a6":return save.ownedEnv.length>=4;
 case"a7":return save.totalCoins>=10000;case"a8":return save.streak>=7}return false}
function checkAchv(){ACHV.forEach(a=>{if(!save.achv[a.id]&&achvDone(a.id)){save.achv[a.id]=1;save.coins+=250;banner("🏅 "+T.achvUnlocked+" +250");sfx("unlock")}});persist()}
/* ---------- UI text ---------- */
document.querySelectorAll("[data-t]").forEach(el=>{el.textContent=T[el.dataset.t]||""});
$("playBtn").textContent="▶ "+T.play;$("dailyBtn").textContent="📅 "+T.daily;
$("upgBtn").textContent="⬆️ "+T.upgrades;$("misBtn").textContent="🎯 "+T.missions;
$("giftsBtn").textContent="🎁 "+T.gifts;$("achvBtn").textContent="🏅 "+T.achv;
$("panelClose").textContent=T.close;$("retryBtn").textContent="↻ "+T.retry;
$("endMenuBtn").textContent=T.menu;$("pauseMenuBtn").textContent=T.menu;$("resumeBtn").textContent="▶ "+T.resume;
$("soundBtn").textContent=save.sound?"🔊":"🔇";
function banner(txt){const b=$("banner");b.textContent=txt;b.style.opacity=1;clearTimeout(b._t);b._t=setTimeout(()=>b.style.opacity=0,1600)}
function confetti(){const stg=$("stage");for(let i=0;i<26;i++){const im=document.createElement("img");
 im.src=IMG+(i%3?"item-coin.png":"item-star.png");im.className="confetti";
 im.style.left=Math.random()*94+"%";im.style.width=(18+Math.random()*20)+"px";
 im.style.animationDuration=(1.4+Math.random()*1.4)+"s";stg.appendChild(im);
 setTimeout(()=>im.remove(),3200)}}
function hud(){
 $("hudDist").textContent=Math.max(0,Math.floor(st?st.x:0))+" m";
 $("hudCoins").textContent=save.coins+coinsRun;
 const b=save.best[save.env]||0;$("hudBest").textContent=b+" m";
 const f=Math.max(0,fuel/fuelMax);$("fuelFill").style.width=(f*100)+"%";
 $("fuelBar").classList.toggle("low",mode==="play"&&f<.22);
}
/* ---------- menu pickers ---------- */
function renderPickers(){
 $("envRow").innerHTML=ENVS.map(e=>{
  const owned=save.ownedEnv.includes(e.id);
  return `<button class="pick ${save.env===e.id?"sel":""} ${owned?"":"locked"}" data-env="${e.id}">
   <img src="${IMG}bg-${e.id}.webp" alt="">${T["env_"+e.id]}<br>${owned?"✓":`<span class="price">🪙 ${e.price}</span>`}</button>`}).join("");
 $("vehRow").innerHTML=VEHICLES.map(v=>{
  const owned=save.ownedVeh.includes(v.id);
  return `<button class="pick ${save.veh===v.id?"sel":""} ${owned?"":"locked"}" data-veh="${v.id}">
   <img src="${IMG}veh-${v.id}.png" alt="">${T["veh_"+v.id]}<br>${owned?"✓":`<span class="price">🪙 ${v.price}</span>`}</button>`}).join("");
 document.querySelectorAll("[data-env]").forEach(b=>b.onclick=()=>{const e=ENVS.find(x=>x.id===b.dataset.env);
  if(save.ownedEnv.includes(e.id)){save.env=e.id;sfx("click")}
  else if(save.coins>=e.price){save.coins-=e.price;save.ownedEnv.push(e.id);save.env=e.id;sfx("unlock");confetti()}
  else{sfx("crash");return}persist();renderPickers();hud();preview()});
 document.querySelectorAll("[data-veh]").forEach(b=>b.onclick=()=>{const v=VEHICLES.find(x=>x.id===b.dataset.veh);
  if(save.ownedVeh.includes(v.id)){save.veh=v.id;sfx("click")}
  else if(save.coins>=v.price){save.coins-=v.price;save.ownedVeh.push(v.id);save.veh=v.id;sfx("unlock");confetti()}
  else{sfx("crash");return}persist();renderPickers();hud();preview();checkAchv()});
 const best=Math.max(0,...Object.values(save.best));
 $("menuBest").textContent="🏆 "+T.best+": "+best+" m   ·   🪙 "+save.coins;
}
/* ---------- panels ---------- */
function openPanel(title,html){$("panelTitle").textContent=title;$("panelBody").innerHTML=html;
 $("menuOv").classList.add("hidden");$("panelOv").classList.remove("hidden")}
$("panelClose").onclick=()=>{$("panelOv").classList.add("hidden");showMenu()};
$("upgBtn").onclick=()=>{const html=UPG.map(u=>{const l=save.up[u.id],max=l>=10,cost=upCost(l);
 return `<div class="row-item"><span style="font-size:30px">${u.icon}</span><div class="grow">
 <b>${T["u_"+u.id]} <span class="pips">${"●".repeat(l)}${"○".repeat(10-l)}</span></b>
 <small>${T["u_"+u.id+"_d"]}</small></div>
 <button class="buy-btn" data-up="${u.id}" ${max||save.coins<cost?"disabled":""}>${max?T.maxed:"🪙 "+cost}</button></div>`}).join("");
 openPanel("⬆️ "+T.upgrades,html);
 document.querySelectorAll("[data-up]").forEach(b=>b.onclick=()=>{const id=b.dataset.up,c=upCost(save.up[id]);
  if(save.coins>=c&&save.up[id]<10){save.coins-=c;save.up[id]++;persist();sfx("unlock");$("upgBtn").onclick();hud()}})};
$("misBtn").onclick=()=>{const best=Math.max(0,...Object.values(save.best));
 const html=MISSIONS.map(m=>{let prog=m.flip?save.totalFlips:m.coin?save.totalCoins:m.air?(save.bestAir||0):m.total?save.totalDist:best;
  const done=prog>=m.goal,claimed=save.missions[m.id];
  return `<div class="row-item"><img src="${IMG}item-star.png"><div class="grow"><b>${T[m.id]}</b>
  <small>${Math.min(Math.floor(prog),m.goal)} / ${m.goal}</small></div>
  ${claimed?`<b>✓</b>`:`<button class="buy-btn" data-mis="${m.id}" ${done?"":"disabled"}>🪙 ${m.reward}</button>`}</div>`}).join("");
 openPanel("🎯 "+T.missions,html);
 document.querySelectorAll("[data-mis]").forEach(b=>b.onclick=()=>{const m=MISSIONS.find(x=>x.id===b.dataset.mis);
  save.missions[m.id]=1;save.coins+=m.reward;persist();sfx("win");confetti();$("misBtn").onclick();hud()})};
$("giftsBtn").onclick=()=>{
 const today=todayStr(),canClaim=save.lastGift!==today;
 const reward=100+((save.streak)%7)*50;
 let cal="";const now=new Date();
 for(let i=13;i>=0;i--){const d=new Date(now-i*864e5),k=d.toISOString().slice(0,10);
  cal+=`<div class="${save.cal[k]?"done":""} ${k===today?"today":""}">${d.getDate()}${save.cal[k]?" ✓":""}</div>`}
 openPanel("🎁 "+T.gifts,`<p>🔥 ${T.streak}: ${save.streak}</p><div class="cal">${cal}</div>
  <button class="big-btn" id="claimBtn" ${canClaim?"":"disabled"}>${canClaim?"🎁 "+T.claim+" 🪙 "+reward:T.comeTomorrow}</button>`);
 const cb=$("claimBtn");if(cb&&canClaim)cb.onclick=()=>{
  const yest=new Date(Date.now()-864e5).toISOString().slice(0,10);
  save.streak=save.lastGift===yest?save.streak+1:1;save.lastGift=today;save.cal[today]=1;
  save.coins+=reward;persist();sfx("win");confetti();checkAchv();$("giftsBtn").onclick();hud()}};
$("achvBtn").onclick=()=>{openPanel("🏅 "+T.achv,ACHV.map(a=>
 `<div class="row-item"><img src="${IMG}item-gem.png" style="${save.achv[a.id]?"":"filter:grayscale(1);opacity:.45"}">
  <div class="grow"><b>${T[a.id]}</b><small>${save.achv[a.id]?"✓ +250":"🪙 250"}</small></div></div>`).join(""))};
/* ---------- run setup ---------- */
function setupPickups(seed){
 pickups=[];const rnd=mulberry32(seed^0x9e37);
 let fx=150;while(fx<6000){pickups.push({type:"fuel",x:fx,taken:false});fx+=fuelGapAt(fx)}
 let cx=60;while(cx<6000){const n=4+Math.floor(rnd()*5),arc=rnd()<.5;
  for(let i=0;i<n;i++)pickups.push({type:rnd()<.06?"gem":"coin",x:cx+i*2.2,dy:arc?Math.sin(i/(n-1)*Math.PI)*2.4:0,taken:false});
  cx+=55+rnd()*90}
}
function startRun(daily){
 dailyMode=!!daily;ended=false;coinsRun=0;flipsRun=0;airBest=0;lowFuelWarned=false;particles=[];
 env=ENVS.find(e=>e.id===save.env);veh=VEHICLES.find(v=>v.id===save.veh);
 if(daily){const d=todayStr();runSeed=[...d].reduce((a,c)=>a*31+c.charCodeAt(0),7);
  dailyTarget=600+(runSeed%900);banner("📅 "+T.dailyGoal.replace("{n}",dailyTarget))}
 else runSeed=Math.floor(Math.random()*1e9);
 terr=makeTerrain(runSeed,env.rough);setupPickups(runSeed);
 st=newVehicleState();st.y=terr(st.x)+veh.wr+.7;
 fuelMax=fuel=34+save.up.fuel*3.5;
 cam.x=st.x;cam.y=st.y;
 mode="play";save.runs++;persist();
 $("menuOv").classList.add("hidden");$("endOv").classList.add("hidden");$("pauseOv").classList.add("hidden");
 music(true);hud();
 try{const el=$("stage");if(el.requestFullscreen&&!document.fullscreenElement)el.requestFullscreen().catch(()=>{})}catch(e){}
}
function endRun(reason){
 if(ended)return;ended=true;mode="end";engineSnd(false);
 const dist=Math.max(0,Math.floor(st.x));
 const isBest=dist>(save.best[env.id]||0);
 if(isBest)save.best[env.id]=dist;
 save.totalDist+=dist;save.totalFlips+=flipsRun;save.totalCoins+=coinsRun;
 save.bestAir=Math.max(save.bestAir||0,Math.round(airBest));
 let bonus=0;
 const chestAt=Math.floor(save.totalDist/5000);
 if(chestAt>save.chests){bonus=500*(chestAt-save.chests);save.chests=chestAt}
 let dailyBonus=0;
 if(dailyMode&&dist>=dailyTarget&&save.dailyDone!==todayStr()){dailyBonus=800;save.dailyDone=todayStr()}
 save.coins+=coinsRun+bonus+dailyBonus;persist();
 $("endTitle").textContent=reason==="crash"?"💥 "+T.crashed:reason==="fuel"?"⛽ "+T.outOfFuel:"🏁 "+T.finished;
 $("endStars").textContent=dist>=2000?"⭐⭐⭐":dist>=1000?"⭐⭐☆":dist>=400?"⭐☆☆":"☆☆☆";
 $("endText").innerHTML=`📏 ${dist} m ${isBest?"· 🏆 "+T.newBest:""}<br>🪙 +${coinsRun}`+
  (flipsRun?`<br>🤸 ${T.flips}: ${flipsRun}`:"")+
  (bonus?`<br>🎁 ${T.starChest} +${bonus}`:"")+(dailyBonus?`<br>📅 ${T.daily} +${dailyBonus}`:"");
 $("endOv").classList.remove("hidden");
 if(reason==="crash")sfx("crash");else{sfx("win");confetti()}
 checkAchv();hud();
}
/* ---------- input ---------- */
function bindPedal(el,key){const on=e=>{e.preventDefault();input[key]=true;el.classList.add("on")};
 const off=e=>{e.preventDefault();input[key]=false;el.classList.remove("on")};
 el.addEventListener("pointerdown",on);el.addEventListener("pointerup",off);
 el.addEventListener("pointerleave",off);el.addEventListener("pointercancel",off);
 el.addEventListener("contextmenu",e=>e.preventDefault())}
bindPedal($("gasBtn"),"gas");bindPedal($("brakeBtn"),"brake");
addEventListener("keydown",e=>{if(e.key==="ArrowRight"||e.key==="d")input.gas=true;
 if(e.key==="ArrowLeft"||e.key==="a")input.brake=true;
 if(e.key===" "&&mode==="menu")startRun(false)});
addEventListener("keyup",e=>{if(e.key==="ArrowRight"||e.key==="d")input.gas=false;
 if(e.key==="ArrowLeft"||e.key==="a")input.brake=false});
$("playBtn").onclick=()=>startRun(false);
$("dailyBtn").onclick=()=>startRun(true);
$("retryBtn").onclick=()=>startRun(dailyMode);
function showMenu(){mode="menu";engineSnd(false);music(false);renderPickers();preview();
 $("endOv").classList.add("hidden");$("pauseOv").classList.add("hidden");$("menuOv").classList.remove("hidden");hud()}
$("endMenuBtn").onclick=showMenu;$("pauseMenuBtn").onclick=showMenu;
$("pauseBtn").onclick=()=>{if(mode==="play"){mode="pause";engineSnd(false);$("pauseOv").classList.remove("hidden")}};
$("resumeBtn").onclick=()=>{if(mode==="pause"){mode="play";$("pauseOv").classList.add("hidden")}};
$("soundBtn").onclick=()=>{save.sound=!save.sound;persist();
 $("soundBtn").textContent=save.sound?"🔊":"🔇";if(!save.sound){music(false);engineSnd(false)}else if(mode==="play")music(true)};
$("fsBtn").onclick=()=>{try{if(document.fullscreenElement)document.exitFullscreen();
 else $("stage").requestFullscreen().catch(()=>{})}catch(e){}};
$("backBtn").onclick=e=>{if(document.fullscreenElement){e.preventDefault();document.exitFullscreen()}};
/* ---------- rendering ---------- */
const cv=$("cv"),ctx=cv.getContext("2d");
function resize(){const r=$("boardWrap").getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);
 cv.width=Math.round(r.width*d);cv.height=Math.round(r.height*d)}
addEventListener("resize",resize);
function preview(){ /* static scene behind menu */
 env=ENVS.find(e=>e.id===save.env);veh=VEHICLES.find(v=>v.id===save.veh);
 terr=makeTerrain(12345,env.rough);setupPickups(12345);
 st=newVehicleState();st.x=14;st.y=terr(14)+veh.wr+.55;cam.x=16;cam.y=st.y+1;draw();
}
function draw(){
 const W=cv.width,H=cv.height;if(!W)return;
 const scale=W/26; /* metres across */
 const camX=cam.x,camY=cam.y;
 const sx=x=>(x-camX)*scale+W*.38, sy=y=>H*.62-(y-camY)*scale;
 /* background parallax */
 const bg=IMGS["bg-"+env.id];
 if(bg&&bg.complete&&bg.naturalWidth){const bw=H*1.15,bh=H;
  let off=-((camX*scale*.18)%bw);if(off>0)off-=bw;
  for(let x=off;x<W;x+=bw)ctx.drawImage(bg,x,0,bw,bh)}
 else{ctx.fillStyle="#87ceeb";ctx.fillRect(0,0,W,H)}
 /* terrain */
 const x0=camX-W/scale,x1=camX+W/scale;
 ctx.beginPath();ctx.moveTo(sx(x0),H+4);
 for(let x=x0;x<=x1;x+=.7)ctx.lineTo(sx(x),sy(terr(x)));
 ctx.lineTo(sx(x1),H+4);ctx.closePath();
 const gt=IMGS["ground-"+env.id];
 if(gt&&gt.complete&&gt.naturalWidth){const pat=ctx.createPattern(gt,"repeat");
  ctx.save();ctx.translate(-((camX*scale)%512),((camY*scale)%512));ctx.fillStyle=pat;
  ctx.translate(((camX*scale)%512),-((camY*scale)%512));ctx.fill();ctx.restore()}
 else{ctx.fillStyle="#5da244";ctx.fill()}
 /* surface highlight */
 ctx.beginPath();for(let x=x0;x<=x1;x+=.7){const px=sx(x),py=sy(terr(x));x===x0?ctx.moveTo(px,py):ctx.lineTo(px,py)}
 ctx.strokeStyle="rgba(255,255,255,.35)";ctx.lineWidth=Math.max(2,scale*.07);ctx.stroke();
 /* distance signs */
 ctx.textAlign="center";
 for(let m=100;m<x1;m+=100){if(m<x0)continue;const px=sx(m),py=sy(terr(m));
  const si=IMGS["item-sign"];if(si&&si.complete)ctx.drawImage(si,px-scale*.55,py-scale*1.5,scale*1.1,scale*1.1);
  ctx.fillStyle="#fff";ctx.font=`900 ${Math.round(scale*.42)}px system-ui`;
  ctx.strokeStyle="rgba(0,0,0,.55)";ctx.lineWidth=3;
  ctx.strokeText(m+"m",px,py-scale*1.62);ctx.fillText(m+"m",px,py-scale*1.62)}
 /* pickups */
 for(const p of pickups){if(p.taken||p.x<x0||p.x>x1)continue;
  const py=sy(terr(p.x)+1.05+(p.dy||0)),px=sx(p.x);
  if(p.type==="fuel"){const im=IMGS["item-fuel"];const s=scale*1.25;
   if(im&&im.complete)ctx.drawImage(im,px-s/2,py-s,s,s);
   ctx.fillStyle="#fff";ctx.font=`900 ${Math.round(scale*.4)}px system-ui`;
   ctx.strokeStyle="rgba(0,0,0,.5)";ctx.lineWidth=3;ctx.strokeText("⛽",px,py-s-4);ctx.fillText("⛽",px,py-s-4)}
  else{const im=IMGS[p.type==="gem"?"item-gem":"item-coin"];const s=scale*(p.type==="gem"?.95:.8);
   const bob=Math.sin(performance.now()/300+p.x)*scale*.06;
   if(im&&im.complete)ctx.drawImage(im,px-s/2,py-s/2+bob,s,s)}}
 /* particles */
 for(const pt of particles){ctx.globalAlpha=Math.max(0,pt.life);
  if(pt.img){const s=scale*pt.size;ctx.drawImage(pt.img,sx(pt.x)-s/2,sy(pt.y)-s/2,s,s)}
  else{ctx.fillStyle=pt.color;ctx.beginPath();ctx.arc(sx(pt.x),sy(pt.y),scale*pt.size,0,7);ctx.fill()}}
 ctx.globalAlpha=1;
 /* vehicle */
 if(st){ctx.save();ctx.translate(sx(st.x),sy(st.y));ctx.rotate(-st.ang);
  const bw=veh.bodyW*scale,img=IMGS["veh-"+veh.id];
  const bh=img&&img.naturalWidth?bw*img.naturalHeight/img.naturalWidth:bw*.55;
  /* wheels first (behind body bottom edge) */
  const wrPx=veh.wr*scale,wheel=IMGS.wheel;
  for(const off of[-veh.wb/2,veh.wb/2]){ctx.save();ctx.translate(off*scale,veh.wr*scale*.92);
   ctx.rotate(st.wheelRot);
   if(wheel&&wheel.complete)ctx.drawImage(wheel,-wrPx,-wrPx,wrPx*2,wrPx*2);
   ctx.restore()}
  if(img&&img.complete&&img.naturalWidth)ctx.drawImage(img,-bw/2,-bh+veh.wr*scale*1.55,bw,bh);
  ctx.restore()}
}
/* ---------- main loop ---------- */
function frame(ts){
 requestAnimationFrame(frame);
 const dt=Math.min(.033,(ts-lastTs)/1000||.016);lastTs=ts;
 if(mode==="play"&&st){
  const sub=2;
  for(let i=0;i<sub;i++){
   const ev=stepVehicle(st,input,dt/sub,{veh,env,terr,up:save.up});
   if(ev.flip){flipsRun++;coinsRun+=150;banner("🤸 "+T.flip+" +150");sfx("flip");
    for(let k=0;k<10;k++)particles.push({x:st.x,y:st.y+1.5,vx:(Math.random()-.5)*6,vy:Math.random()*5,life:1,size:.5,img:IMGS["item-star"]})}
   if(ev.headHit){endRun("crash");break}
  }
  if(mode==="play"){
   fuel-=dt*(input.gas?1:.55);
   airBest=Math.max(airBest,st.airTime);
   if(fuel<fuelMax*.22&&!lowFuelWarned){lowFuelWarned=true;banner("⛽ "+T.lowFuel)}
   /* pickups */
   for(const p of pickups){if(p.taken)continue;
    if(Math.abs(p.x-st.x)<1.5&&Math.abs((terr(p.x)+1.05+(p.dy||0))-st.y)<2.1){
     p.taken=true;
     if(p.type==="fuel"){fuel=fuelMax;lowFuelWarned=false;banner("⛽ "+T.fueled);sfx("fuel")}
     else{coinsRun+=p.type==="gem"?50:10;sfx("coin");
      particles.push({x:p.x,y:st.y+1.4,vx:0,vy:2.5,life:.8,size:.55,img:IMGS["item-star"]})}}}
   if(st.grounded&&input.gas&&Math.abs(st.vx)>3&&Math.random()<.5)
    particles.push({x:st.x-Math.cos(st.ang)*1.4,y:terr(st.x)+.25,vx:-st.vx*.25,vy:1.2,life:.7,size:.16,color:"rgba(210,190,160,.8)"});
   if(fuel<=0&&st.grounded&&Math.hypot(st.vx,st.vy)<.45)endRun("fuel");
   engineSnd(true,Math.abs(st.vx)/veh.top+(input.gas?.35:0));
   cam.x+=(st.x+st.vx*.35-cam.x)*Math.min(1,dt*4);
   cam.y+=(st.y+1.2-cam.y)*Math.min(1,dt*3.2);
   hud();
  }
 }
 for(const pt of particles){pt.x+=pt.vx*dt;pt.y+=pt.vy*dt;pt.vy-=6*dt;pt.life-=dt*1.1}
 particles=particles.filter(p=>p.life>0);
 if(mode!=="menu"||st)draw();
}
/* ---------- boot ---------- */
resize();setTimeout(resize,60);
renderPickers();preview();hud();
requestAnimationFrame(frame);
(function(){const splash=$("splash");let gone=false;
 const dismiss=()=>{if(gone)return;gone=true;splash.style.display="none";sfx("splash");showMenu()};
 splash.onclick=dismiss;setTimeout(dismiss,1800)})();
