"use strict";
const MEDIA="https://goplaynova.com/assets/images/beat-maker-studio/";
const AUDIO="https://goplaynova.com/assets/audio/beat-maker-studio/";
const $=id=>document.getElementById(id);
const fmt=(s,o)=>s.replace(/\{(\w+)\}/g,(m,k)=>o[k]!==undefined?o[k]:m);
const todayStr=()=>{const d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();};
function seedRand(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return()=>{h=Math.imul(h^h>>>15,2246822507);h=Math.imul(h^h>>>13,3266489909);return((h^=h>>>16)>>>0)/4294967296;};}
const ROWS=["drums","bass","synth","piano","guitar","vocals"];
const COLORS=["#f43f5e","#f59e0b","#22d3ee","#a78bfa","#34d399","#f472b6"];
const KITS=[{id:"pop",price:0},{id:"electro",price:300},{id:"rock",price:500},{id:"jazz",price:800}];
const NOTES=[0,0,3,5,7,7,10,12,12,10,7,5,3,5,7,12]; // pentatonic-ish per step
const rowFromStr=s=>s.split("").map(c=>c==="1"?1:0);
const PRESETS=[
 {kit:0,bpm:112,rows:["1000100010001000","1000001010000010","0010001000100010","1000000010000000","0000100000001000","0000000010000000"]},
 {kit:1,bpm:128,rows:["1010101010101010","1000100010001000","0011001100110011","0000000000000000","1000000001000000","0000100000001000"]},
 {kit:2,bpm:96,rows:["1000101010001010","1010000010100000","0000000000000000","1000001000001000","1110111011101110","0000000010000000"]},
 {kit:3,bpm:84,rows:["0010001000100010","1000001001000000","0000100000001000","1010001010100010","0001000100010001","1000000000001000"]},
 {kit:0,bpm:104,rows:["1001001010010010","1010101001010101","0000101000001010","0000000010000000","0010001000100010","0000000000000000"]},
 {kit:3,bpm:76,rows:["1000000010000000","1000000000001000","0010000000100000","1000100001000010","0000001000000010","0000100000000000"]}];
function challengeTarget(i){const r=seedRand("beat-ch-"+i);const density=0.14+i*0.012;const rows=[];
 for(let y=0;y<6;y++){let s="";for(let x=0;x<16;x++){let p=density*(y===0?1.5:y===1?1.1:0.8);
  if(x%4===0&&y<2)p+=0.35;s+=r()<p?"1":"0";}rows.push(s);}return rows;}
function dailyTarget(){const r=seedRand("beat-daily-"+todayStr());const rows=[];
 for(let y=0;y<6;y++){let s="";for(let x=0;x<16;x++){let p=0.16*(y===0?1.5:0.85);if(x%4===0&&y<2)p+=0.3;s+=r()<p?"1":"0";}rows.push(s);}return rows;}
function matchPct(a,b){let hit=0,tot=0,extra=0;for(let y=0;y<6;y++)for(let x=0;x<16;x++){
 if(b[y][x]==="1"){tot++;if(a[y][x])hit++;}else if(a[y][x])extra++;}
 return tot?Math.max(0,Math.round(100*(hit-0.5*extra)/tot)):0;}
function encodeBeat(grid,kit,bpm){let bits="";for(let y=0;y<6;y++)for(let x=0;x<16;x++)bits+=grid[y][x]?"1":"0";
 let code="";for(let i=0;i<bits.length;i+=5)code+=parseInt(bits.substr(i,5).padEnd(5,"0"),2).toString(32);
 return "BM"+kit+"-"+bpm+"-"+code.toUpperCase();}
function decodeBeat(str){const m=/^BM([0-3])-(\d{2,3})-([0-9A-V]{20})$/i.exec((str||"").trim());if(!m)return null;
 let bits="";for(const c of m[3])bits+=parseInt(c,32).toString(2).padStart(5,"0");
 const grid=[];for(let y=0;y<6;y++){grid.push([]);for(let x=0;x<16;x++)grid[y].push(bits[y*16+x]==="1"?1:0);}
 return{grid,kit:+m[1],bpm:Math.min(160,Math.max(70,+m[2]))};}
/* save */
let S;try{S=JSON.parse(localStorage.getItem("beatMakerSaveV1"))||null;}catch(e){S=null;}
if(!S)S={coins:150,kits:[1,0,0,0],kit:0,stars:{},dailyDone:"",streak:0,lastGift:"",chests:0,achv:{},slots:[null,null,null],plays:0,presets:0,sound:1};
const save=()=>{try{localStorage.setItem("beatMakerSaveV1",JSON.stringify(S));}catch(e){}};
let grid=PRESETS[0].rows.map(rowFromStr),bpm=112,playing=false,mode="free",chIdx=0,target=null,listening=false;
const totalStars=()=>Object.values(S.stars).reduce((a,b)=>a+b,0);
const chDone=()=>Object.keys(S.stars).filter(k=>k[0]==="c").length;
/* audio */
let AC=null,buffers={},master=null;
function audio(){if(!AC){AC=new(window.AudioContext||window.webkitAudioContext)();
 master=AC.createGain();master.gain.value=S.sound?0.9:0;master.connect(AC.destination);}
 if(AC.state==="suspended")AC.resume();return AC;}
async function loadSample(name){if(buffers[name])return buffers[name];
 const r=await fetch(AUDIO+name+".mp3");const b=await r.arrayBuffer();
 buffers[name]=await audio().decodeAudioData(b);return buffers[name];}
function playSample(name,rate,when,vol){const b=buffers[name];if(!b)return;
 const src=AC.createBufferSource();src.buffer=b;src.playbackRate.value=rate||1;
 const g=AC.createGain();g.gain.value=vol||0.9;src.connect(g);g.connect(master);src.start(when||AC.currentTime);}
async function ensureKit(kit){audio();await Promise.all(ROWS.map(r=>loadSample(KITS[kit].id+"-"+r)));}
function ui(name){audio();loadSample(name).then(()=>playSample(name,1,0,0.8)).catch(()=>{});}
/* sequencer: lookahead scheduler */
let step=0,nextTime=0,timer=null;
const stepDur=()=>60/bpm/4;
function schedule(){while(nextTime<AC.currentTime+0.14){
 const g=listening?target.map(rowFromStr):grid,kit=KITS[S.kit].id,st=step,when=nextTime;
 for(let y=0;y<6;y++)if(g[y][st]){const rate=y===0?1:Math.pow(2,NOTES[st]/12);
  playSample(kit+"-"+ROWS[y],rate,when,y===0?1:0.75);}
 const delay=Math.max(0,(when-AC.currentTime)*1000);
 setTimeout(()=>highlight(st),delay);
 step=(step+1)%16;nextTime+=stepDur();}}
async function startPlay(listen){await ensureKit(S.kit);listening=!!listen;playing=true;step=0;
 nextTime=AC.currentTime+0.06;timer=setInterval(schedule,27);schedule();updatePlayBtn();}
function stopPlay(){playing=false;listening=false;clearInterval(timer);highlight(-1);updatePlayBtn();}
function highlight(st){document.querySelectorAll(".pad").forEach(p=>{
 p.classList.toggle("now",+p.dataset.x===st);});
 document.querySelectorAll(".step-dot").forEach((d,i)=>d.classList.toggle("now",i===st));
 if(st>=0&&st%4===0){const m=$("mascot");m.classList.remove("bounce");void m.offsetWidth;m.classList.add("bounce");}}
function updatePlayBtn(){$("playBtn").textContent=playing?T.pause:T.play;}
/* UI build */
function buildGrid(){const w=$("grid");w.innerHTML="";
 ROWS.forEach((row,y)=>{const r=document.createElement("div");r.className="seq-row";
  const lab=document.createElement("button");lab.className="row-lab";lab.title=T["inst_"+row];
  lab.innerHTML='<img src="'+MEDIA+"inst-"+row+'.png" alt="">';
  lab.onclick=async()=>{await ensureKit(S.kit);playSample(KITS[S.kit].id+"-"+row,row==="drums"?1:Math.pow(2,7/12),0,0.9);};
  r.appendChild(lab);
  for(let x=0;x<16;x++){const p=document.createElement("button");p.className="pad"+(x%4===0?" beat":"");
   p.dataset.x=x;p.dataset.y=y;p.style.setProperty("--c",COLORS[y]);
   p.setAttribute("aria-label",T["inst_"+row]+" "+(x+1));
   if(grid[y][x])p.classList.add("on");
   p.onclick=()=>{grid[y][x]=grid[y][x]?0:1;p.classList.toggle("on",!!grid[y][x]);
    if(grid[y][x]){ensureKit(S.kit).then(()=>playSample(KITS[S.kit].id+"-"+row,y===0?1:Math.pow(2,NOTES[x]/12),0,0.85));}
    msg("");};
   r.appendChild(p);}
  w.appendChild(r);});
 const dots=$("stepDots");dots.innerHTML="";
 for(let x=0;x<16;x++){const d=document.createElement("span");d.className="step-dot"+(x%4===0?" beat":"");dots.appendChild(d);}}
function refreshGrid(){document.querySelectorAll(".pad").forEach(p=>{
 p.classList.toggle("on",!!grid[+p.dataset.y][+p.dataset.x]);});}
function msg(s){$("msg").textContent=s;}
function hud(){$("hudCoins").textContent=S.coins;$("hudStars").textContent=totalStars();
 $("goalTxt").textContent=fmt(T.goal,{n:totalStars(),c:chDone()});
 $("goalBar").style.width=Math.min(100,totalStars()/36*100)+"%";
 $("bpmVal").textContent=bpm+" BPM";$("bpm").value=bpm;
 const giftReady=S.lastGift!==todayStr(),chests=Math.floor(totalStars()/6)-S.chests;
 $("giftBadge").style.display=giftReady?"flex":"none";$("giftBadge").textContent="!";
 $("chestBadge").style.display=chests>0?"flex":"none";$("chestBadge").textContent=chests;}
function confetti(){const st=$("stage");for(let i=0;i<36;i++){const c=document.createElement("img");
 c.src=MEDIA+(i%3?"icon-star.png":"icon-coin.png");c.className="confetti";
 c.style.left=Math.random()*96+"%";c.style.width=(16+Math.random()*20)+"px";
 c.style.animationDuration=(1.4+Math.random()*1.4)+"s";st.appendChild(c);
 setTimeout(()=>c.remove(),3200);}}
function award(id){if(!S.achv[id]){S.achv[id]=1;S.coins+=50;save();}}
function checkAchv(){const on=grid.flat().reduce((a,b)=>a+b,0);
 if(S.plays>0&&on>=8)award("a1");if(S.presets>0)award("a2");
 if(chDone()>=3)award("a3");if(Object.values(S.stars).some(v=>v>=3))award("a4");
 if(S.kits.reduce((a,b)=>a+b,0)>=3)award("a5");if(S.dailyDone)award("a6");
 if(S.streak>=7)award("a7");if(totalStars()>=24)award("a8");}
/* overlays */
function show(id){document.querySelectorAll(".overlay").forEach(o=>o.classList.add("hidden"));
 if(id)$(id).classList.remove("hidden");}
function rowItem(img,title,sub,btn,fn,disabled){const b=document.createElement("button");b.className="row-item";
 b.innerHTML='<img src="'+MEDIA+img+'" alt=""><span class="grow"><b>'+title+"</b><small>"+sub+"</small></span>"+
 (btn?'<span class="buy-btn">'+btn+"</span>":"");
 if(disabled)b.disabled=true;b.onclick=fn;return b;}
function openMenu(){stopPlay();const g=$("presetGrid");g.innerHTML="";
 PRESETS.forEach((p,i)=>{const c=document.createElement("button");c.className="room-card";
  c.innerHTML='<img src="'+MEDIA+'icon-vinyl.png" alt=""><span>'+T["p"+i]+"</span><i class='room-stars'>"+p.bpm+" BPM</i>";
  c.onclick=()=>{if(S.kits[p.kit])S.kit=p.kit;bpm=p.bpm;grid=p.rows.map(rowFromStr);mode="free";
   S.presets++;save();show(null);buildGrid();hud();msg(T["p"+i]);startPlay(false);checkAchv();};
  g.appendChild(c);});
 const d=$("dailyBtn");d.innerHTML='<img src="'+MEDIA+'icon-gift.png" alt=""><span class="grow"><b>'+T.daily+
  "</b><small>"+(S.dailyDone===todayStr()?T.dailyAgain:T.chHow)+"</small></span>";
 d.onclick=()=>startChallenge(-1);
 show("menuOv");}
function openKits(){const w=$("kitList");w.innerHTML="";
 KITS.forEach((k,i)=>{const owned=S.kits[i];
  w.appendChild(rowItem("icon-vinyl.png",T["kit_"+k.id],owned?(S.kit===i?"▶":""):k.price+" 🪙",
   owned?T.unlocked:k.price+" 🪙",async()=>{
    if(owned){S.kit=i;save();await ensureKit(i);openKits();msg(T["kit_"+k.id]);}
    else if(S.coins>=k.price){S.coins-=k.price;S.kits[i]=1;S.kit=i;save();ui("unlock");confetti();hud();openKits();checkAchv();}
    else msg(fmt(T.needCoins,{n:k.price}));}));});
 show("kitsOv");}
function openChallenges(){const w=$("chGrid");w.innerHTML="";
 for(let i=0;i<12;i++){const st=S.stars["c"+i]||0;const c=document.createElement("button");c.className="room-card";
  c.innerHTML='<img src="'+MEDIA+'icon-star.png" alt=""><span>'+T.challenge+" "+(i+1)+"</span><i class='room-stars'>"+
   "★".repeat(st)+"☆".repeat(3-st)+"</i>";
  c.onclick=()=>startChallenge(i);w.appendChild(c);}
 show("chOv");}
function startChallenge(i){mode=i<0?"daily":"challenge";chIdx=i;
 target=i<0?dailyTarget():challengeTarget(i);
 grid=ROWS.map(()=>Array(16).fill(0));show(null);buildGrid();hud();
 msg((i<0?T.daily:T.challenge+" "+(i+1))+" — "+T.listen);
 $("chBar").style.display="flex";startPlay(true);}
function checkChallenge(){if(!target)return;const pct=matchPct(grid,target);
 msg(fmt(T.match,{n:pct}));
 if(pct<70){ui("pop");msg(fmt(T.match,{n:pct})+" — "+T.chFail);return;}
 const stars=pct>=95?3:pct>=85?2:1,key=mode==="daily"?"d"+todayStr():"c"+chIdx;
 const prev=S.stars[key]||0;if(stars>prev)S.stars[key]=stars;
 let coins=40+stars*30;
 if(mode==="daily"&&S.dailyDone!==todayStr()){S.dailyDone=todayStr();coins+=100;msg(T.dailyDone);}
 S.coins+=coins;save();stopPlay();ui("win");confetti();hud();checkAchv();
 $("winStars").textContent="★".repeat(stars)+"☆".repeat(3-stars);
 $("winText").textContent=fmt(T.match,{n:pct})+" · "+fmt(T.chWin,{c:coins});
 show("winOv");}
function openShare(){$("shareCode").value=encodeBeat(grid,S.kit,bpm);show("shareOv");}
function openGifts(){const today=todayStr(),ready=S.lastGift!==today;
 $("giftInfo").textContent=fmt(T.streakDays,{n:S.streak})+(ready?"":" · "+T.comeTomorrow);
 const cal=$("giftCal");cal.innerHTML="";
 for(let i=1;i<=7;i++){const d=document.createElement("div");d.textContent=i+"🎁";
  if(i<=S.streak%7||(S.streak>=7&&i===7))d.className="done";cal.appendChild(d);}
 $("claimBtn").textContent=T.claim;$("claimBtn").disabled=!ready;
 const chests=Math.floor(totalStars()/6)-S.chests;
 $("chestInfo").textContent=chests>0?fmt(T.chestReady,{n:chests}):T.chestHint;
 $("chestBtn").disabled=chests<=0;show("giftsOv");}
function openAchv(){const w=$("achvList");w.innerHTML="";
 for(let i=1;i<=8;i++){const got=S.achv["a"+i];
  w.appendChild(rowItem(got?"icon-trophy.png":"icon-star.png",T["a"+i],got?"+50 🪙":T.lockedAchv,"",()=>{}));}
 show("achvOv");}
/* init */
document.querySelectorAll("[data-t]").forEach(e=>{e.textContent=T[e.dataset.t]||"";});
buildGrid();hud();updatePlayBtn();
document.querySelectorAll(".slot-btn").forEach((b,i)=>{b.textContent=fmt(b.dataset.act==="save"?T.saveSlot:T.loadSlot,{n:(i%3)+1});});
$("soundBtn").textContent=S.sound?"🔊":"🔇";
let splashGone=false;
function hideSplash(){if(splashGone)return;splashGone=true;$("splash").style.display="none";openMenu();}
$("splash").onclick=hideSplash;setTimeout(hideSplash,1900);
$("playBtn").onclick=()=>{if(playing)stopPlay();else{S.plays++;save();startPlay(false);checkAchv();hud();}};
$("bpm").oninput=e=>{bpm=+e.target.value;$("bpmVal").textContent=bpm+" BPM";};
$("clearBtn").onclick=()=>{grid=ROWS.map(()=>Array(16).fill(0));refreshGrid();ui("pop");};
$("randomBtn").onclick=()=>{const r=Math.random;grid=ROWS.map((_,y)=>Array.from({length:16},(_,x)=>{
 let p=y===0?0.32:y===1?0.22:0.14;if(x%4===0&&y<2)p+=0.4;return r()<p?1:0;}));
 refreshGrid();ui("click");if(!playing)startPlay(false);};
$("menuBtn").onclick=openMenu;$("kitsBtn").onclick=openKits;$("chBtn").onclick=openChallenges;
$("shareBtn").onclick=openShare;$("giftsBtn").onclick=openGifts;$("achvBtn").onclick=openAchv;
$("listenBtn").onclick=()=>{if(playing&&listening)stopPlay();else startPlay(true);};
$("checkBtn").onclick=checkChallenge;
$("exitChBtn").onclick=()=>{mode="free";target=null;$("chBar").style.display="none";stopPlay();openMenu();};
$("copyBtn").onclick=()=>{$("shareCode").select();
 if(navigator.clipboard)navigator.clipboard.writeText($("shareCode").value);
 msg(T.copied);ui("coin");};
$("loadBtn").onclick=()=>{const d=decodeBeat($("loadCode").value);
 if(!d){msg(T.badCode);return;}grid=d.grid;bpm=d.bpm;if(S.kits[d.kit])S.kit=d.kit;
 mode="free";$("chBar").style.display="none";show(null);buildGrid();hud();startPlay(false);};
document.querySelectorAll(".slot-btn").forEach((b,i)=>{b.onclick=()=>{
 if(b.dataset.act==="save"){S.slots[i]=encodeBeat(grid,S.kit,bpm);save();msg(T.saved);ui("coin");}
 else{const d=S.slots[i]&&decodeBeat(S.slots[i]);if(d){grid=d.grid;bpm=d.bpm;
  if(S.kits[d.kit])S.kit=d.kit;show(null);buildGrid();hud();startPlay(false);}}}});
$("claimBtn").onclick=()=>{const today=todayStr();if(S.lastGift===today)return;
 const y=new Date(Date.now()-864e5);const yStr=y.getFullYear()+"-"+(y.getMonth()+1)+"-"+y.getDate();
 S.streak=S.lastGift===yStr?S.streak+1:1;S.lastGift=today;
 S.coins+=30+Math.min(S.streak,7)*10;save();ui("coin");confetti();hud();openGifts();checkAchv();};
$("chestBtn").onclick=()=>{const chests=Math.floor(totalStars()/6)-S.chests;if(chests<=0)return;
 S.chests+=chests;S.coins+=chests*120;save();ui("unlock");confetti();hud();openGifts();};
$("soundBtn").onclick=()=>{S.sound=S.sound?0:1;save();
 $("soundBtn").textContent=S.sound?"🔊":"🔇";if(master)master.gain.value=S.sound?0.9:0;};
$("backBtn").onclick=e=>{stopPlay();if(document.fullscreenElement){e.preventDefault();
 document.exitFullscreen().then(()=>location.href=$("backBtn").href);}};
document.querySelectorAll(".close-ov").forEach(b=>b.onclick=()=>show(null));
$("winMenuBtn").onclick=openMenu;
$("nextBtn").onclick=()=>{if(mode==="challenge"&&chIdx<11)startChallenge(chIdx+1);else openChallenges();};
$("replayBtn").onclick=()=>{show(null);msg(T.chHow);};
$("freeBtn").onclick=()=>{mode="free";target=null;$("chBar").style.display="none";show(null);};
document.addEventListener("visibilitychange",()=>{if(document.hidden)stopPlay();});
