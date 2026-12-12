/* Nova Drift Trials browser game. Core logic lives in core.js (NDT). */
(function(){
"use strict";
var CORE = window.NDT;
var T = window.NDT_T, LANG = window.NDT_LANG, MEDIA = window.NDT_MEDIA, AUDIO = window.NDT_AUDIO;
function $(id){ return document.getElementById(id); }
function fmt(s, o){ return s.replace(/\{(\w+)\}/g, function(m, k){ return o[k] !== undefined ? o[k] : m; }); }
var save = null;
try { save = JSON.parse(localStorage.getItem("ndtSaveV1")) || null; } catch(e){ save = null; }
if (!save) save = { coins:150, tracks:{}, best:{}, ghosts:{}, car:0, trail:0, tire:0, tiresOwned:[0],
  sound:true, seenOnboard:false, streak:0, lastDay:"", giftDay:"", chestStars:0, daily:{},
  stats:{ finishes:0, golds:0, drifts:0, dailyDone:0 }, ach:{} };
function persist(){ try { localStorage.setItem("ndtSaveV1", JSON.stringify(save)); } catch(e){} }
function totalStars(){ return Object.values(save.tracks).reduce(function(a,b){return a+b;},0); }
function worldStars(w){ var s=0; for(var i=0;i<10;i++) s += save.tracks[w*10+i]||0; return s; }
function worldUnlocked(w){ return w===0 || totalStars() >= w*14; }
function worldsUnlocked(){ var n=0; for(var w=0;w<6;w++) if(worldUnlocked(w)) n++; return n; }
function trackUnlocked(i){ var w=Math.floor(i/10); if(!worldUnlocked(w)) return false;
  return i%10===0 || (save.tracks[i-1]||0) > 0; }
function todayStr(d){ d=d||new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
/* streak */
(function(){ var today=todayStr();
  if(save.lastDay!==today){ var y=new Date(); y.setDate(y.getDate()-1);
    save.streak = (save.lastDay===todayStr(y)) ? save.streak+1 : 1;
    save.lastDay=today; persist(); } })();
/* audio */
var sndCache={};
function snd(name){ if(!save.sound) return;
  try{ var a=sndCache[name]; if(!a){ a=new Audio(AUDIO+name+".mp3"); sndCache[name]=a; }
    a.currentTime=0; a.play().catch(function(){}); }catch(e){} }
var engineEl=null, driftEl=null;
function engine(on){ try{
  if(!engineEl){ engineEl=new Audio(AUDIO+"engine.mp3"); engineEl.loop=true; engineEl.volume=0.0; }
  if(!driftEl){ driftEl=new Audio(AUDIO+"drift.mp3"); driftEl.loop=true; driftEl.volume=0.0; }
  if(on&&save.sound){ engineEl.play().catch(function(){}); driftEl.play().catch(function(){}); }
  else { engineEl.pause(); driftEl.pause(); }
}catch(e){} }
function img(n,cls){ var ext=(n.indexOf("world-")===0||n.indexOf("tex-")===0||n==="bg-menu")?".webp":".png";
  return '<img class="'+(cls||"")+'" src="'+MEDIA+n+ext+'" alt="">'; }
/* images for canvas */
var IMGS={}, IMG_NAMES=["cone","barrier","oil","boost","flag","mascot","trophy","chest","coin","medal",
 "tire","flame","smoke","tires","crate","orb","splash","stopwatch","icon-map","icon-calendar",
 "car-0","car-1","car-2","car-3","car-4","car-5","world-0","world-1","world-2","world-3","world-4","world-5",
 "tex-asphalt","tex-curb","tex-checker"];
IMG_NAMES.forEach(function(n){ var im=new Image(); im.crossOrigin="anonymous";
  im.onload=function(){ if(track&&(n.indexOf("world-")===0||n.indexOf("tex-")===0||n==="flag"||n==="tires"||n==="crate")) prerenderRoad(); };
  im.src=MEDIA+n+((n.indexOf("world-")===0||n.indexOf("tex-")===0)?".webp":".png"); IMGS[n]=im; });
/* state */
var mode="menu", track=null, trackIndex=0, isDaily=false, dailyDate="";
var st=null, input={left:false,right:false,gas:false,brake:false,hand:false};
var countdownT=0, paused=false, particles=[], ghostRec=[], ghostPlay=null, lapStartT=0, lastTs=0, rafId=0;
var roadCanvas=null, noteTimer=0;
var cv=$("cv"), ctx=cv.getContext("2d");
function refreshHud(){
  $("capCoins").innerHTML=img("coin")+save.coins;
  $("capStars").innerHTML=img("medal")+totalStars()+"/180";
  $("capStreak").innerHTML=img("flame")+fmt(T.streak,{n:save.streak});
  $("btnSound").textContent=save.sound?"🔊":"🔇";
  var nxt=nextTrackPos();
  $("btnContinue").innerHTML=img("flag")+(nxt===0?T.play:fmt(T.continueTrack,{n:nxt+1}));
  $("menuSub").textContent=T.sub;
  var done=!!save.daily[todayStr()];
  $("btnDaily").innerHTML=img("stopwatch")+T.daily+(done?" ✓":"");
  $("btnGift").innerHTML=img("chest")+T.gift+(save.giftDay===todayStr()?" ✓":"");
  var chestReady=Math.floor(totalStars()/30)>save.chestStars;
  $("btnChest").innerHTML=img("trophy")+T.chest+(chestReady?" !":"");
}
function nextTrackPos(){ for(var i=0;i<60;i++) if(trackUnlocked(i)&&!(save.tracks[i]>0)) return i;
  for(var j=0;j<60;j++) if(trackUnlocked(j)&&(save.tracks[j]||0)<3) return j; return 59; }
function note(s){ $("hudNote").textContent=s||""; }
function raceNote(s){ var el=$("raceNote"); el.textContent=s; el.style.opacity=1;
  clearTimeout(noteTimer); noteTimer=setTimeout(function(){ el.style.opacity=0; },1600); }
function showPanel(html){ $("panelBody").innerHTML=html; $("panel").style.display="flex"; }
function hidePanel(){ $("panel").style.display="none"; }
function panelBtn(label,fn,ghost){ return '<button class="big-btn'+(ghost?" ghost":"")+'" onclick="NDT.'+fn+'">'+label+"</button>"; }
function confetti(){ var stage=$("stage"), names=["medal","coin","flag","flame","orb"];
  for(var i=0;i<26;i++){ var el=document.createElement("img");
    el.src=MEDIA+names[i%names.length]+".png"; el.className="confetti";
    el.style.left=(Math.random()*94)+"%"; el.style.width=(20+Math.random()*22)+"px";
    el.style.animationDelay=(Math.random()*0.7)+"s"; stage.appendChild(el);
    (function(e){ setTimeout(function(){ e.remove(); },3800); })(el); } }
/* ---------- race ---------- */
function prerenderRoad(){
  roadCanvas=document.createElement("canvas"); roadCanvas.width=CORE.W; roadCanvas.height=CORE.H;
  var c=roadCanvas.getContext("2d");
  var bg=IMGS["world-"+track.world];
  if(bg.complete&&bg.naturalWidth) c.drawImage(bg,0,0,CORE.W,CORE.H);
  else { c.fillStyle="#1c1445"; c.fillRect(0,0,CORE.W,CORE.H); }
  function strokePath(width,style,dash){
    c.beginPath();
    for(var i=0;i<=track.N;i++){ var p=track.pts[i%track.N];
      if(i===0)c.moveTo(p.x,p.y); else c.lineTo(p.x,p.y); }
    c.lineWidth=width; c.strokeStyle=style; c.lineJoin="round"; c.lineCap="round";
    c.setLineDash(dash||[]); c.stroke(); c.setLineDash([]);
  }
  var curb=IMGS["tex-curb"], asph=IMGS["tex-asphalt"], chk=IMGS["tex-checker"];
  var curbPat=(curb.complete&&curb.naturalWidth)?c.createPattern(curb,"repeat"):"#e11d48";
  var asphPat=(asph.complete&&asph.naturalWidth)?c.createPattern(asph,"repeat"):"#2b2b3a";
  strokePath(track.road*2+14,curbPat);
  strokePath(track.road*2,asphPat);
  strokePath(4,"rgba(255,255,255,0.75)",[16,20]);
  /* start line */
  var p0=track.pts[0];
  c.save(); c.translate(p0.x,p0.y); c.rotate(p0.ang);
  if(chk.complete&&chk.naturalWidth) c.drawImage(chk,-9,-track.road,18,track.road*2);
  else { c.fillStyle="#fff"; c.fillRect(-9,-track.road,18,track.road*2); }
  c.restore();
  /* checkpoint flags */
  for(var k=1;k<CORE.CHECKPOINTS;k++){ var p=track.pts[Math.floor(k*track.N/CORE.CHECKPOINTS)];
    var nx=-Math.sin(p.ang), ny=Math.cos(p.ang);
    drawImgC(c,"flag",p.x+nx*(track.road+12),p.y+ny*(track.road+12),30,30,0,0.95);
    drawImgC(c,"flag",p.x-nx*(track.road+12),p.y-ny*(track.road+12),30,30,0,0.95);
  }
  /* decorative tires/crates outside corners */
  var r=CORE.rng(track.seed^0x9e37);
  for(var d=0;d<10;d++){ var q=track.pts[Math.floor(r()*track.N)];
    var side=r()<0.5?-1:1, off=side*(track.road+34+r()*36);
    var x=q.x-Math.sin(q.ang)*off, y=q.y+Math.cos(q.ang)*off;
    if(x>24&&x<CORE.W-24&&y>24&&y<CORE.H-24)
      drawImgC(c,r()<0.5?"tires":"crate",x,y,40,40,r()*0.8-0.4,0.95); }
}
function drawImgC(c,name,x,y,w,h,rot,alpha){
  var im=IMGS[name]; if(!im||!im.complete||!im.naturalWidth) return;
  c.save(); c.translate(x,y); if(rot)c.rotate(rot);
  if(alpha!==undefined)c.globalAlpha=alpha;
  c.drawImage(im,-w/2,-h/2,w,h); c.restore();
}
function startRace(idx,daily,dateStr){
  isDaily=!!daily; dailyDate=dateStr||todayStr();
  trackIndex=idx;
  track=daily?CORE.dailyTrack(dailyDate):CORE.trackDef(idx);
  track.props.forEach(function(p){p.hit=false;});
  st=CORE.newRace(track); particles=[]; ghostRec=[]; lapStartT=0;
  ghostPlay=(!daily&&save.ghosts[idx])?save.ghosts[idx]:null;
  mode="countdown"; countdownT=3.2; paused=false;
  $("menu").style.display="none"; $("gameView").style.display="flex"; hidePanel();
  prerenderRoad(); updateGameHud(); note(T.ghost);
  try{ if(document.documentElement.requestFullscreen&&!document.fullscreenElement)
    $("stage").requestFullscreen().catch(function(){}); }catch(e){}
  engine(true);
  cancelAnimationFrame(rafId); lastTs=0; rafId=requestAnimationFrame(loop);
}
function updateGameHud(){
  if(!track||!st) return;
  $("capTrack").textContent=isDaily?T.daily:fmt(T.track,{n:trackIndex+1});
  $("capLap").textContent=fmt(T.lap,{a:Math.min(st.lap,track.laps),b:track.laps});
  $("capTime").textContent=fmt(T.time,{n:CORE.fmtTime(st.time)});
  $("capGold").textContent="🥇 "+CORE.fmtTime(track.medals.gold);
  $("selInfo").textContent=T.worldNames[track.world]+" · "+fmt(T.laps,{n:track.laps})+
    " · "+fmt(T.speed,{n:Math.round(st.speed*0.55)});
}
function loop(ts){
  rafId=requestAnimationFrame(loop);
  if(!lastTs) lastTs=ts;
  var dt=Math.min(0.05,(ts-lastTs)/1000); lastTs=ts;
  if(paused){ draw(); return; }
  if(mode==="countdown"){
    var prev=Math.ceil(countdownT); countdownT-=dt;
    var cur=Math.ceil(countdownT);
    var el=$("countdown"); el.style.display="flex";
    el.textContent=countdownT>0.2?String(Math.max(1,cur)):T.countGo;
    if(cur!==prev&&cur>=1) snd("count");
    if(countdownT<=0){ mode="race"; snd("go");
      setTimeout(function(){ el.style.display="none"; },650); }
    draw(); return;
  }
  if(mode!=="race"){ draw(); return; }
  var steps=2, sdt=dt/steps;
  for(var i=0;i<steps;i++){
    CORE.step(track,st,input,sdt,save.car,save.tire);
    handleEvents();
    if(st.finished) break;
  }
  /* ghost record (current lap, 10 Hz) */
  if(st.time-lapStartT>=ghostRec.length*0.1)
    ghostRec.push([Math.round(st.x),Math.round(st.y),Math.round(st.ang*100)/100]);
  /* particles */
  spawnParticles(dt);
  particles=particles.filter(function(p){ p.life-=dt; p.x+=p.vx*dt; p.y+=p.vy*dt; return p.life>0; });
  /* engine/drift sound */
  if(engineEl&&save.sound){ engineEl.volume=0.10+Math.min(0.16,st.speed/2400);
    engineEl.playbackRate=0.75+Math.min(1.15,st.speed/300);
    driftEl.volume=st.wasDrifting?0.22:0.0; }
  updateGameHud(); draw();
  if(st.finished) finishRace();
}
function handleEvents(){
  while(st.events.length){ var e=st.events.shift();
    if(e==="boost") snd("boost");
    else if(e==="cone") snd("cone");
    else if(e==="crash") snd("crash");
    else if(e==="oil"){ snd("oil"); raceNote("🛢️"); }
    else if(e==="checkpoint") snd("checkpoint");
    else if(e==="lap"){ snd("lap");
      if(st.lap===track.laps) raceNote(T.finalLap);
      /* save best-lap ghost candidate */
      var lapT=st.bestLap;
      if(!isDaily&&lapT&&(!save.bestLap||!save.bestLap[trackIndex]||lapT<save.bestLap[trackIndex])){
        save.bestLap=save.bestLap||{}; save.bestLap[trackIndex]=lapT;
        save.ghosts[trackIndex]=ghostRec.slice(); persist(); }
      ghostRec=[]; lapStartT=st.time; }
  }
}
var TRAIL_IMG=["smoke","flame","orb","splash","medal"];
function spawnParticles(dt){
  if(!st||st.speed<40) return;
  var drifting=st.wasDrifting, boosting=st.boostT>0;
  if(!drifting&&!boosting&&Math.random()>0.25) return;
  var bx=st.x-Math.cos(st.ang)*24, by=st.y-Math.sin(st.ang)*24;
  particles.push({x:bx+(Math.random()-0.5)*12,y:by+(Math.random()-0.5)*12,
    vx:-st.vx*0.12+(Math.random()-0.5)*30,vy:-st.vy*0.12+(Math.random()-0.5)*30,
    life:0.55+Math.random()*0.4,max:0.95,size:drifting?30:22,
    img:boosting?"flame":TRAIL_IMG[save.trail]});
  if(particles.length>140) particles.splice(0,particles.length-140);
}
function draw(){
  if(!track||!st) return;
  if(roadCanvas) ctx.drawImage(roadCanvas,0,0);
  else { ctx.fillStyle="#141033"; ctx.fillRect(0,0,CORE.W,CORE.H); }
  /* props */
  track.props.forEach(function(p){
    if(p.kind==="boost") drawImgC(ctx,"boost",p.x,p.y,54,54,p.ang+Math.PI/2,0.95);
    else if(p.kind==="oil") drawImgC(ctx,"oil",p.x,p.y,52,52,0,0.92);
    else if(p.kind==="cone") drawImgC(ctx,"cone",p.x,p.y,34,34,p.hit?1.2:0,p.hit?0.55:1);
    else if(p.kind==="barrier") drawImgC(ctx,"barrier",p.x,p.y,52,34,p.ang,1);
    else if(p.kind==="crate") drawImgC(ctx,"crate",p.x,p.y,40,40,p.ang,1);
  });
  /* next checkpoint marker */
  var cpIdx=Math.floor(((st.cp+1)%CORE.CHECKPOINTS)*track.N/CORE.CHECKPOINTS);
  var cp=track.pts[cpIdx], pulse=1+Math.sin(performance.now()/180)*0.18;
  drawImgC(ctx,"orb",cp.x,cp.y,34*pulse,34*pulse,0,0.9);
  /* particles under car */
  particles.forEach(function(p){ drawImgC(ctx,p.img,p.x,p.y,p.size,p.size,0,Math.max(0,p.life/p.max)*0.75); });
  /* ghost */
  if(ghostPlay&&mode==="race"){
    var gi=Math.floor((st.time-lapStartT)/0.1);
    if(gi>=0&&gi<ghostPlay.length){ var g=ghostPlay[gi];
      drawCar(g[0],g[1],g[2],0.38); }
  }
  /* player shadow + car */
  drawCar(st.x+4,st.y+6,st.ang,0.35,true);
  drawCar(st.x,st.y,st.ang,1,false);
}
function drawCar(x,y,ang,alpha,shadow){
  var im=IMGS["car-"+save.car]; if(!im||!im.complete||!im.naturalWidth) return;
  ctx.save(); ctx.translate(x,y); ctx.rotate(ang+Math.PI/2); ctx.globalAlpha=alpha;
  if(shadow) ctx.filter="brightness(0)";
  ctx.drawImage(im,-21,-36,42,72); ctx.restore();
}
function finishRace(){
  mode="done"; engine(false); snd("win"); confetti();
  var time=st.time, stars=CORE.starsFor(track,time), medal=CORE.medalFor(track,time);
  var coins=30+stars*25+(medal==="gold"?40:medal==="silver"?20:medal==="bronze"?10:0);
  var isNewBest=false, cupHtml="";
  save.coins+=coins; save.stats.finishes++; save.stats.drifts+=st.drifts;
  if(medal==="gold") save.stats.golds++;
  if(isDaily){ if(!save.daily[dailyDate]){ save.daily[dailyDate]=stars; save.stats.dailyDone++; } }
  else {
    if(stars>(save.tracks[trackIndex]||0)) save.tracks[trackIndex]=stars;
    if(!save.best[trackIndex]||time<save.best[trackIndex]){ save.best[trackIndex]=time; isNewBest=true; }
    var w=Math.floor(trackIndex/10), tier=CORE.cupTier(worldStars(w));
    if(tier!=="none") cupHtml='<p class="how-p">'+img("trophy")+ " "+fmt(T.cupSub,{c:T.worldNames[w]})+"</p>";
  }
  checkAchievements(); persist(); refreshHud();
  var starStr="★★★".slice(0,stars)+'<span class="dim">'+"★★★".slice(0,3-stars)+"</span>";
  var html=img("mascot","mascot-sm")+"<h3>"+T.victory+"</h3>"+
    '<div class="win-stars">'+starStr+"</div>"+
    '<p class="how-p">'+img("medal")+" "+T.medalNames[medal]+" · "+CORE.fmtTime(time)+
    (isNewBest?"<br><b>"+T.newBest+"</b>":"")+"<br>"+T.winSub+"<br>"+
    fmt(T.coinsEarned,{n:coins})+" · 🥇 "+CORE.fmtTime(track.medals.gold)+"</p>"+cupHtml;
  if(!isDaily&&trackIndex<59&&trackUnlocked(trackIndex+1))
    html+=panelBtn(img("flag")+T.next,"nextTrack()");
  html+=panelBtn(T.retry,"retry()",true)+panelBtn(T.menuBtn,"toMenu()",true);
  showPanel(html);
}
function checkAchievements(){
  var s={finishes:save.stats.finishes,golds:save.stats.golds,worldsUnlocked:worldsUnlocked(),
    cups:[0,1,2,3,4,5].filter(function(w){return CORE.cupTier(worldStars(w))!=="none";}).length,
    dailyDone:save.stats.dailyDone,stars:totalStars(),drifts:save.stats.drifts};
  CORE.ACH.forEach(function(fn,i){ if(!save.ach[i]&&fn(s)){ save.ach[i]=true; save.coins+=50; } });
}
/* ---------- panels ---------- */
function tracks(){
  snd("click"); var html="<h3>"+T.tracks+"</h3>";
  for(var w=0;w<6;w++){
    var un=worldUnlocked(w), tier=CORE.cupTier(worldStars(w));
    html+='<div class="world-h">'+img("world-"+w)+"<div><b>"+T.worldNames[w]+"</b><small>"+
      (un?fmt(T.cupStars,{a:worldStars(w)})+" · "+T.cup+(tier!=="none"?" 🏆 "+T.medalNames[tier]:"")
         :fmt(T.lockedWorld,{n:w*14}))+"</small></div></div>";
    if(un){ html+='<div class="lvl-grid">';
      for(var i=0;i<10;i++){ var idx=w*10+i, un2=trackUnlocked(idx), stv=save.tracks[idx]||0;
        html+='<button class="lvl'+(un2?"":" locked")+'" '+(un2?'onclick="NDT.playTrack('+idx+')"':"disabled")+">"+
          img("world-"+w)+"<span>"+(idx+1)+"</span><small>"+
          (un2?("★★★".slice(0,stv)+"☆☆☆".slice(0,3-stv)):"🔒")+"</small></button>"; }
      html+="</div>"; }
  }
  html+=panelBtn(T.menuBtn,"closePanel()",true);
  showPanel(html);
}
function calendar(){
  snd("click"); var now=new Date(), y=now.getFullYear(), m=now.getMonth();
  var days=new Date(y,m+1,0).getDate();
  var html=img("icon-calendar","mascot-sm")+"<h3>"+T.calendar+"</h3><p class='how-p'>"+T.calendarSub+"</p>"+
    '<div class="cal-grid">';
  for(var d=1;d<=days;d++){ var ds=y+"-"+String(m+1).padStart(2,"0")+"-"+String(d).padStart(2,"0");
    var done=save.daily[ds], isToday=ds===todayStr(), future=ds>todayStr();
    html+='<button class="cal'+(done?" done":"")+(isToday?" today":"")+'" '+
      (future?"disabled":'onclick="NDT.playDaily(\''+ds+'\')"')+">"+d+(done?" ★":"")+"</button>"; }
  html+="</div>"+panelBtn(img("stopwatch")+T.playDaily,"playDaily('"+todayStr()+"')")+
    panelBtn(T.menuBtn,"closePanel()",true);
  showPanel(html);
}
function garage(){
  snd("click"); var stars=totalStars();
  var html="<h3>"+T.garage+"</h3><h4>"+T.carsH+"</h4>"+'<div class="col-row" style="grid-template-columns:repeat(3,1fr)">';
  CORE.CARS.forEach(function(c,i){ var un=stars>=c.stars;
    html+='<button class="col-item'+(save.car===i?" sel":"")+'" '+(un?'onclick="NDT.pickCar('+i+')"':"disabled")+">"+
      img("car-"+i)+"<span>"+T.carNames[i]+"</span><small>"+
      (save.car===i?T.selected:un?"⚡"+Math.round(c.sp*100):fmt(T.unlockStars,{n:c.stars}))+"</small></button>"; });
  html+="</div><h4>"+T.trailsH+'</h4><div class="col-row" style="grid-template-columns:repeat(3,1fr)">';
  CORE.TRAILS.forEach(function(c,i){ var un=stars>=c.stars;
    html+='<button class="col-item'+(save.trail===i?" sel":"")+'" '+(un?'onclick="NDT.pickTrail('+i+')"':"disabled")+">"+
      img(TRAIL_IMG[i])+"<span>"+T.trailNames[i]+"</span><small>"+
      (save.trail===i?T.selected:un?"✓":fmt(T.unlockStars,{n:c.stars}))+"</small></button>"; });
  html+="</div><h4>"+T.tiresH+'</h4><div class="col-row" style="grid-template-columns:repeat(2,1fr)">';
  CORE.TIRES.forEach(function(c,i){ var owned=save.tiresOwned.indexOf(i)>=0;
    html+='<button class="col-item'+(save.tire===i?" sel":"")+'" onclick="NDT.pickTire('+i+')">'+
      img("tire")+"<span>"+T.tireNames[i]+"</span><small>"+T.tireDesc[i]+"<br>"+
      (save.tire===i?T.selected:owned?"✓":fmt(T.unlockCoins,{n:c.coins}))+"</small></button>"; });
  html+="</div>"+panelBtn(T.menuBtn,"closePanel()",true);
  showPanel(html);
}
function achievements(){
  snd("click"); checkAchievements(); persist();
  var html=img("trophy","mascot-sm")+"<h3>"+T.achievements+"</h3>";
  T.ach.forEach(function(a,i){ var un=!!save.ach[i];
    html+='<div class="ach'+(un?" un":"")+'">'+img("medal")+"<div><b>"+a[0]+"</b><small>"+a[1]+
      "</small></div><span>"+(un?"★":"☆")+"</span></div>"; });
  html+=panelBtn(T.menuBtn,"closePanel()",true);
  showPanel(html);
}
function howto(){
  snd("click");
  showPanel(img("mascot","mascot-sm")+"<h3>"+T.howto+"</h3>"+
    T.onb.map(function(p){return '<p class="how-p">'+p+"</p>";}).join("")+
    panelBtn(T.start,"closePanel()"));
}
function claimGift(){
  if(save.giftDay===todayStr()){ note(T.dailyDone); return; }
  save.giftDay=todayStr(); var coins=60+save.streak*15; save.coins+=coins;
  snd("gift"); persist(); refreshHud(); confetti();
  showPanel(img("chest","mascot-sm")+"<h3>"+T.gift+"</h3><p class='how-p'>"+T.giftSub+"<br>"+
    fmt(T.coinsEarned,{n:coins})+"</p>"+panelBtn(T.claim,"closePanel()"));
}
function claimChest(){
  var ready=Math.floor(totalStars()/30);
  if(ready<=save.chestStars){ note(fmt(T.unlockStars,{n:(save.chestStars+1)*30})); return; }
  save.chestStars=ready; var coins=200; save.coins+=coins;
  snd("chest"); persist(); refreshHud(); confetti();
  showPanel(img("chest","mascot-sm")+"<h3>"+T.chest+"</h3><p class='how-p'>"+T.chestSub+"<br>"+
    fmt(T.coinsEarned,{n:coins})+"</p>"+panelBtn(T.claim,"closePanel()"));
}
function pauseGame(){
  if(mode!=="race"&&mode!=="countdown") return;
  paused=true; engine(false); snd("click");
  showPanel(img("mascot","mascot-sm")+"<h3>"+T.pause+"</h3>"+
    panelBtn(T.resume,"resume()")+panelBtn(T.restart,"retry()",true)+
    panelBtn(T.quit,"toMenu()",true));
}
/* ---------- input ---------- */
function bindBtn(id,key){
  var el=$(id);
  function on(e){ e.preventDefault(); input[key]=true; el.classList.add("on"); }
  function off(e){ if(e)e.preventDefault(); input[key]=false; el.classList.remove("on"); }
  el.addEventListener("pointerdown",on);
  el.addEventListener("pointerup",off);
  el.addEventListener("pointerleave",off);
  el.addEventListener("pointercancel",off);
  el.addEventListener("contextmenu",function(e){e.preventDefault();});
}
bindBtn("btnLeft","left"); bindBtn("btnRight","right"); bindBtn("btnDrift","hand");
bindBtn("btnBrake","brake"); bindBtn("btnGas","gas");
var KEYMAP={ArrowLeft:"left",KeyA:"left",ArrowRight:"right",KeyD:"right",
  ArrowUp:"gas",KeyW:"gas",ArrowDown:"brake",KeyS:"brake",Space:"hand",ShiftLeft:"hand"};
document.addEventListener("keydown",function(e){ var k=KEYMAP[e.code];
  if(k){ input[k]=true; if(mode==="race") e.preventDefault(); } });
document.addEventListener("keyup",function(e){ var k=KEYMAP[e.code]; if(k) input[k]=false; });
/* ---------- public API ---------- */
var api={
  continuePlay:function(){ snd("click"); startRace(nextTrackPos(),false); },
  playTrack:function(i){ snd("click"); startRace(i,false); },
  tracks:tracks, calendar:calendar, garage:garage, achievements:achievements, howto:howto,
  daily:function(){ snd("click"); startRace(-1,true,todayStr()); },
  playDaily:function(ds){ snd("click"); startRace(-1,true,ds); },
  claimGift:claimGift, claimChest:claimChest, pauseGame:pauseGame,
  resume:function(){ hidePanel(); paused=false; engine(true); },
  retry:function(){ hidePanel(); paused=false; startRace(trackIndex,isDaily,dailyDate); },
  nextTrack:function(){ startRace(Math.min(59,trackIndex+1),false); },
  toMenu:function(){ mode="menu"; paused=false; engine(false); hidePanel();
    $("gameView").style.display="none"; $("menu").style.display="flex";
    cancelAnimationFrame(rafId); refreshHud(); note(""); },
  closePanel:function(){ snd("click"); hidePanel(); refreshHud(); },
  pickCar:function(i){ save.car=i; snd("unlock"); persist(); garage(); },
  pickTrail:function(i){ save.trail=i; snd("unlock"); persist(); garage(); },
  pickTire:function(i){ if(save.tiresOwned.indexOf(i)>=0){ save.tire=i; snd("click"); }
    else if(save.coins>=CORE.TIRES[i].coins){ save.coins-=CORE.TIRES[i].coins;
      save.tiresOwned.push(i); save.tire=i; snd("unlock"); }
    else { snd("crash"); return; }
    persist(); refreshHud(); garage(); },
  toggleSound:function(){ save.sound=!save.sound; persist(); refreshHud();
    if(!save.sound) engine(false); else if(mode==="race") engine(true); },
  fullscreen:function(){ try{ if(document.fullscreenElement) document.exitFullscreen();
    else $("stage").requestFullscreen().catch(function(){}); }catch(e){} },
  startOnboard:function(){ save.seenOnboard=true; persist();
    $("onboard").style.display="none"; snd("click"); }
};
window.NDT=api;
/* splash + onboard + QA hooks */
refreshHud();
var splash=$("splash");
function hideSplash(){ splash.classList.add("hide");
  setTimeout(function(){ splash.style.display="none";
    if(!save.seenOnboard) $("onboard").style.display="flex"; },520); }
splash.addEventListener("click",hideSplash);
setTimeout(hideSplash,1750);
var qa=new URLSearchParams(location.search).get("qa");
if(qa){ save.seenOnboard=true; splash.style.display="none"; $("onboard").style.display="none";
  if(qa==="game"||qa==="win"){ var qi=parseInt(new URLSearchParams(location.search).get("t")||"0",10);
    /* unlock for QA screenshot only (not persisted) */
    for(var i=0;i<qi;i++) save.tracks[i]=3;
    startRace(qi,false);
    if(qa==="game"){ mode="race"; countdownT=0; $("countdown").style.display="none";
      /* drive bot for ~4s to get an action shot */
      for(var s=0;s<240;s++){ CORE.step(track,st,CORE.botInput(track,st,0.9),1/60,save.car,save.tire);
        st.events.length=0; }
      lapStartT=0; paused=true; draw(); }
    if(qa==="win"){ mode="race"; countdownT=0; $("countdown").style.display="none";
      var guard=0; while(!st.finished&&guard++<60*180){
        CORE.step(track,st,CORE.botInput(track,st,0.95),1/60,save.car,save.tire);
        st.events.length=0; }
      draw(); finishRace(); }
  }
  if(qa==="tracks") tracks();
  if(qa==="garage") garage();
}
})();
