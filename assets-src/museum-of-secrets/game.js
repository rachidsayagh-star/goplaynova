/* Museum of Secrets UI */
(function(){
const T=window.MOS_T, LANG=window.MOS_LANG;
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fmt=(s,o)=>s.replace(/\{(\w+)\}/g,(m,k)=>o[k]);
let save;
try{save=JSON.parse(localStorage.getItem("museumSecretsV1"))||{}}catch(e){save={}}
save=Object.assign({coins:120,stars:{},unlocked:1,best:0,sound:true,relaxed:false,frame:0,lens:0,theme:0,lastGift:"",streak:0,lastDay:"",dailyDone:{},chests:0,ach:{},found:0,onboarded:false},save);
function persist(){try{localStorage.setItem("museumSecretsV1",JSON.stringify(save))}catch(e){}}
const totalStars=()=>Object.values(save.stars).reduce((a,b)=>a+b,0);
const todayStr=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
/* audio */
const sounds={};let musicEl=null;
function sfx(name){if(!save.sound)return;try{if(!sounds[name])sounds[name]=new Audio(AUDIO+name+".mp3");sounds[name].currentTime=0;sounds[name].play().catch(()=>{})}catch(e){}}
function music(on){try{if(on&&save.sound){if(!musicEl){musicEl=new Audio(AUDIO+"music.mp3");musicEl.loop=true;musicEl.volume=.35}musicEl.play().catch(()=>{})}else if(musicEl)musicEl.pause()}catch(e){}}
/* state */
let cur=null,found=new Set(),timeLeft=0,timer=null,wrongs=0,hintsUsed=0,score=0,playing=false,zoom=1,panX=0,panY=0;
function note(msg){$("hudNote").textContent=msg||""}
function hud(){
  $("capCoins").innerHTML='<img src="'+MEDIA+'icon-coin.png" alt="">'+save.coins;
  $("capStars").innerHTML='<img src="'+MEDIA+'icon-star.png" alt="">'+totalStars();
  $("capStreak").innerHTML='<img src="'+MEDIA+'icon-calendar.png" alt="">'+save.streak;
  $("btnSound").textContent=save.sound?"🔊":"🔇";
  $("btnMode").textContent=save.relaxed?T.relaxed:T.timed;
}
function show(id){["menu","gameView"].forEach(v=>$(v).style.display=v===id?"flex":"none");$("panel").style.display="none"}
function menuBg(){$("menu").style.backgroundImage="url("+MEDIA+"scene-"+SCENE_IDS[save.theme]+".webp)"}
function renderMenu(){
  hud();menuBg();show("menu");music(true);
  const next=Math.min(save.unlocked,TOTAL_LEVELS);
  $("btnContinue").innerHTML="▶ "+esc(T.continue_)+" · "+esc(T.level)+" "+next;
  $("menuSub").textContent=T.tagline;
  const giftReady=save.lastGift!==todayStr();
  $("btnGift").innerHTML='<img src="'+MEDIA+'icon-heart.png" alt="">'+esc(T.gift)+(giftReady?" •":"");
  const chestReady=Math.floor(totalStars()/30)>save.chests;
  $("btnChest").innerHTML='<img src="'+MEDIA+'icon-chest.png" alt="">'+esc(T.chest)+(chestReady?" •":"");
  $("btnDaily").innerHTML='<img src="'+MEDIA+'icon-calendar.png" alt="">'+esc(T.daily);
}
function panel(html){$("panelBody").innerHTML=html;$("panel").style.display="flex"}
function closePanel(){$("panel").style.display="none";renderMenu()}
function levelGrid(){
  let h="<h3>"+esc(T.levels)+"</h3><div class='lvl-grid'>";
  for(let i=0;i<TOTAL_LEVELS;i++){
    const locked=i+1>save.unlocked, st=save.stars[i]||0, d=levelDef(i);
    h+="<button class='lvl"+(locked?" locked":"")+"' data-lvl='"+i+"' "+(locked?"disabled":"")+"><img src='"+MEDIA+"scene-"+SCENE_IDS[d.scene]+".webp' alt=''><span>"+(i+1)+(d.diff?" ◐":"")+"</span><small>"+"★".repeat(st)+"</small></button>";
  }
  panel(h+"</div><button class='big-btn ghost' onclick='MOS.closePanel()'>"+esc(T.close)+"</button>");
  document.querySelectorAll("[data-lvl]").forEach(b=>b.onclick=()=>startLevel(levelDef(+b.dataset.lvl)));
}
function calendar(){
  const now=new Date(),y=now.getFullYear(),m=now.getMonth(),days=new Date(y,m+1,0).getDate();
  let h="<h3>"+esc(T.calendar)+" · "+esc(T.daily)+"</h3><div class='cal-grid'>";
  for(let d=1;d<=days;d++){
    const ds=y+"-"+String(m+1).padStart(2,"0")+"-"+String(d).padStart(2,"0");
    const future=d>now.getDate(), done=save.dailyDone[ds];
    h+="<button class='cal"+(done?" done":"")+(ds===todayStr()?" today":"")+"' data-day='"+ds+"' "+(future?"disabled":"")+">"+d+(done?" ★":"")+"</button>";
  }
  panel(h+"</div><button class='big-btn ghost' onclick='MOS.closePanel()'>"+esc(T.close)+"</button>");
  document.querySelectorAll("[data-day]").forEach(b=>b.onclick=()=>startLevel(dailyDef(b.dataset.day)));
}
function collection(){
  const ts=totalStars();let h="<h3>"+esc(T.collection)+"</h3><h4>"+esc(T.frame)+"</h4><div class='col-row'>";
  FRAME_STARS.forEach((need,i)=>{const un=ts>=need;
    h+="<button class='col-item"+(save.frame===i?" sel":"")+"' data-frame='"+i+"' "+(un?"":"disabled")+"><img src='"+MEDIA+"icon-frame.png' alt='' style='filter:drop-shadow(0 0 6px "+FRAME_CSS[i]+")'><span>"+esc(T.frame_names[i])+"</span><small>"+(un?(save.frame===i?esc(T.selected):esc(T.select)):esc(fmt(T.unlockstars,{n:need})))+"</small></button>"});
  h+="</div><h4>"+esc(T.lens)+"</h4><div class='col-row'>";
  LENS_STARS.forEach((need,i)=>{const un=ts>=need;
    h+="<button class='col-item"+(save.lens===i?" sel":"")+"' data-lens='"+i+"' "+(un?"":"disabled")+"><img src='"+MEDIA+"icon-lens.png' alt='' style='filter:drop-shadow(0 0 6px "+LENS_COLORS[i]+")'><span>"+esc(T.lens_names[i])+"</span><small>"+(un?(save.lens===i?esc(T.selected):esc(T.select)):esc(fmt(T.unlockstars,{n:need})))+"</small></button>"});
  h+="</div><h4>"+esc(T.theme)+"</h4><div class='col-row'>";
  SCENE_IDS.forEach((s,i)=>{const un=save.unlocked>i*6;
    h+="<button class='col-item"+(save.theme===i?" sel":"")+"' data-theme='"+i+"' "+(un?"":"disabled")+"><img class='scene-thumb' src='"+MEDIA+"scene-"+s+".webp' alt=''><span>"+esc(T.scenes[i])+"</span><small>"+(un?(save.theme===i?esc(T.selected):esc(T.select)):esc(T.locked))+"</small></button>"});
  panel(h+"</div><button class='big-btn ghost' onclick='MOS.closePanel()'>"+esc(T.close)+"</button>");
  document.querySelectorAll("[data-frame]").forEach(b=>b.onclick=()=>{save.frame=+b.dataset.frame;persist();sfx("click");collection()});
  document.querySelectorAll("[data-lens]").forEach(b=>b.onclick=()=>{save.lens=+b.dataset.lens;persist();sfx("click");collection()});
  document.querySelectorAll("[data-theme]").forEach(b=>b.onclick=()=>{save.theme=+b.dataset.theme;persist();sfx("click");menuBg();collection()});
}
function achievements(){
  let h="<h3>"+esc(T.achievements)+"</h3>";
  T.ach_names.forEach((n,i)=>{const un=save.ach[i];
    h+="<div class='ach"+(un?" un":"")+"'><img src='"+MEDIA+"icon-trophy.png' alt=''><div><b>"+esc(n)+"</b><small>"+esc(T.ach_desc[i])+"</small></div><span>"+(un?"★":"☆")+"</span></div>"});
  panel(h+"<button class='big-btn ghost' onclick='MOS.closePanel()'>"+esc(T.close)+"</button>");
}
function howto(){
  panel("<h3>"+esc(T.howto)+"</h3><img class='mascot-sm' src='"+MEDIA+"mascot.png' alt=''>"+T.howto_text.map(p=>"<p class='how-p'>"+esc(p)+"</p>").join("")+"<button class='big-btn ghost' onclick='MOS.closePanel()'>"+esc(T.close)+"</button>");
}
function unlockAch(i){if(!save.ach[i]){save.ach[i]=1;save.coins+=30;note(T.new_ach+" "+T.ach_names[i]);sfx("chest");persist()}}
function checkAch(def,noHint){
  const done=Object.keys(save.stars).length;
  if(done>=1)unlockAch(0);if(done>=10)unlockAch(1);if(done>=24)unlockAch(2);if(done>=48)unlockAch(3);
  if(def.daily)unlockAch(4);if(save.streak>=3)unlockAch(5);if(noHint)unlockAch(6);if(def.diff)unlockAch(7);
}
function claimGift(){
  if(save.lastGift===todayStr()){note(T.claimed);return}
  const yest=new Date(Date.now()-864e5);const ys=yest.getFullYear()+"-"+String(yest.getMonth()+1).padStart(2,"0")+"-"+String(yest.getDate()).padStart(2,"0");
  save.streak=(save.lastDay===ys)?save.streak+1:1;save.lastDay=todayStr();save.lastGift=todayStr();
  const amt=40+Math.min(6,save.streak-1)*15;save.coins+=amt;persist();sfx("gift");note(fmt(T.gift_msg,{n:amt}));renderMenu();
}
function claimChest(){
  if(Math.floor(totalStars()/30)<=save.chests){note(T.chest+" · "+totalStars()+"/"+((save.chests+1)*30)+" ★");return}
  save.chests++;save.coins+=150;persist();sfx("chest");note(fmt(T.chest_msg,{n:150}));renderMenu();
}
/* gameplay */
function startLevel(def){
  cur=def;found=new Set();wrongs=0;hintsUsed=0;score=0;playing=true;zoom=1;panX=0;panY=0;
  timeLeft=def.time;show("gameView");music(true);hud();
  $("capLevel").textContent=def.daily?T.daily:T.level+" "+(def.index+1);
  $("capScene").textContent=T.scenes[def.scene];
  note(def.diff?T.diffhint:(def.items.some(i=>i.sil)?T.silhouette:T.listround));
  renderScene();renderTray();updateTimer();
  clearInterval(timer);timer=setInterval(()=>{if(!playing||save.relaxed)return;timeLeft--;updateTimer();if(timeLeft<=0)lose()},1000);
  const st=document.getElementById("stage");if(st.requestFullscreen&&document.fullscreenElement!==st){/* only on explicit play gesture handled by buttons */}
}
function sceneHTML(def,withObjects){
  let h="<img class='scene-img' src='"+MEDIA+"scene-"+SCENE_IDS[def.scene]+".webp' alt='' draggable='false'>";
  if(withObjects)def.items.forEach((it,k)=>{
    h+="<img class='obj"+(found.has(k)?" found-obj":"")+"' data-obj='"+k+"' src='"+MEDIA+"obj-"+it.id+".png' alt='' draggable='false' style='left:"+it.x+"%;top:"+it.y+"%;width:"+def.size+"%'>";
  });
  return h;
}
function renderScene(){
  const wrap=$("sceneWrap");wrap.style.borderColor=FRAME_CSS[save.frame];
  if(cur.diff){
    wrap.innerHTML="<div class='diff-col'><div class='diff-pane' data-pane='top'><div class='scene-inner'>"+sceneHTML(cur,true)+"</div></div><div class='diff-pane' data-pane='bottom'><div class='scene-inner'>"+sceneHTML(cur,false)+"</div></div></div>";
  }else{
    wrap.innerHTML="<div class='scene-inner' id='sceneInner'>"+sceneHTML(cur,true)+"</div>";
  }
  applyZoom();bindSceneInput();
}
function applyZoom(){
  document.querySelectorAll(".scene-inner").forEach(el=>{el.style.transform="translate("+panX+"px,"+panY+"px) scale("+zoom+")"});
}
function renderTray(){
  const tray=$("tray");
  if(cur.diff){tray.innerHTML="<span class='tray-msg'>◐ "+esc(T.diff)+" · "+fmt(T.found_of,{a:found.size,b:cur.count})+"</span>";return}
  tray.innerHTML=cur.items.map((it,k)=>{
    const name=T.objects[OBJ_IDS.indexOf(it.id)];
    return "<span class='chip-item"+(found.has(k)?" done":"")+"'><img src='"+MEDIA+"obj-"+it.id+".png' alt='' class='"+(it.sil&&!found.has(k)?"sil":"")+"'><small>"+(it.sil&&!found.has(k)?"?":esc(name))+"</small></span>";
  }).join("");
}
function updateTimer(){
  const m=Math.floor(Math.max(0,timeLeft)/60),s=Math.max(0,timeLeft)%60;
  $("capTime").innerHTML='<img src="'+MEDIA+'obj-hourglass.png" alt="">'+(save.relaxed?"∞":m+":"+String(s).padStart(2,"0"));
  $("capFound").textContent=found.size+"/"+cur.count;
}
function collect(k,el){
  if(found.has(k))return;found.add(k);save.found++;score+=100;sfx("find");
  document.querySelectorAll("[data-obj='"+k+"']").forEach(o=>o.classList.add("found-obj","pop"));
  note(T.found+" "+T.objects[OBJ_IDS.indexOf(cur.items[k].id)]);renderTray();updateTimer();persist();
  if(found.size>=cur.count)setTimeout(win,450);
}
function wrongTap(x,y,wrap){
  wrongs++;sfx("wrong");note(T.wrong);
  if(!save.relaxed){timeLeft=Math.max(0,timeLeft-5);updateTimer();if(timeLeft<=0)lose()}
  const r=document.createElement("div");r.className="wrong-ring";r.style.left=x+"px";r.style.top=y+"px";wrap.appendChild(r);setTimeout(()=>r.remove(),500);
}
function bindSceneInput(){
  const wrap=$("sceneWrap");let pointers=new Map(),startDist=0,startZoom=1,moved=0,lastX=0,lastY=0,lastTap=0,suppressUntil=0;
  wrap.onpointerdown=e=>{pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;lastX=e.clientX;lastY=e.clientY;
    if(pointers.size===2){const p=[...pointers.values()];startDist=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);startZoom=zoom}
    wrap.setPointerCapture(e.pointerId)};
  wrap.onpointermove=e=>{
    if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size===2){const p=[...pointers.values()];const d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);
      zoom=Math.min(3,Math.max(1,startZoom*d/Math.max(1,startDist)));moved+=10;clampPan();applyZoom();return}
    const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;
    if(Math.abs(dx)+Math.abs(dy)>2)moved+=Math.abs(dx)+Math.abs(dy);
    if(zoom>1&&moved>6){panX+=dx;panY+=dy;clampPan();applyZoom()}
  };
  function clampPan(){const r=wrap.getBoundingClientRect();const mx=r.width*(zoom-1),my=r.height*(zoom-1);
    panX=Math.min(0,Math.max(-mx,panX));panY=Math.min(0,Math.max(-my,panY));if(zoom===1){panX=0;panY=0}}
  wrap.onpointerup=e=>{
    pointers.delete(e.pointerId);
    if(moved>8||!playing)return;
    const now=Date.now();
    if(now-lastTap<320){zoom=zoom>1?1:2;panX=0;panY=0;applyZoom();lastTap=0;suppressUntil=now+400;return}
    lastTap=now;
    setTimeout(()=>{if(Date.now()<suppressUntil)return;handleTap(e)},330);
  };
  wrap.onpointercancel=e=>pointers.delete(e.pointerId);
  wrap.onwheel=e=>{e.preventDefault();zoom=Math.min(3,Math.max(1,zoom+(e.deltaY<0?.2:-.2)));clampPan();applyZoom()};
  function handleTap(e){
    if(!playing)return;
    const pane=e.target.closest(".diff-pane")||wrap;
    const rect=pane.getBoundingClientRect();
    /* convert tap to scene % accounting zoom/pan (transform-origin 0 0) */
    const px=((e.clientX-rect.left)-panX)/zoom/rect.width*100;
    const py=((e.clientY-rect.top)-panY)/zoom/rect.height*100;
    let best=-1,bestD=1e9;
    cur.items.forEach((it,k)=>{if(found.has(k))return;
      const dx=(px-it.x),dy=(py-it.y)*(rect.width/rect.height);
      const d=Math.hypot(dx,dy);if(d<bestD){bestD=d;best=k}});
    const radius=cur.size*0.85;
    if(best>=0&&bestD<=radius)collect(best);
    else wrongTap(e.clientX-wrap.getBoundingClientRect().left,e.clientY-wrap.getBoundingClientRect().top,wrap);
  }
}
function spend(n){if(save.coins<n){note(T.needcoins);sfx("wrong");return false}save.coins-=n;persist();hud();return true}
function hint(){
  if(!playing)return;const left=cur.items.map((it,k)=>k).filter(k=>!found.has(k));if(!left.length)return;
  if(!spend(25))return;hintsUsed++;sfx("hint");
  const k=left[Math.floor(Math.random()*left.length)],it=cur.items[k];
  zoom=Math.max(zoom,1.6);
  const wrap=$("sceneWrap"),r=wrap.getBoundingClientRect();
  panX=-(it.x/100*r.width*zoom-r.width/2);panY=-(it.y/100*r.height*zoom-r.height/2);
  const mx=r.width*(zoom-1),my=r.height*(zoom-1);
  panX=Math.min(0,Math.max(-mx,panX));panY=Math.min(0,Math.max(-my,panY));applyZoom();
  const ring=document.createElement("div");ring.className="hint-ring";ring.style.borderColor=LENS_COLORS[save.lens];
  ring.style.left=(it.x/100*r.width*zoom+panX)+"px";ring.style.top=((cur.diff?it.y/2:it.y)/100*r.height*zoom+panY)+"px";
  wrap.appendChild(ring);setTimeout(()=>ring.remove(),1600);
}
function reveal(){
  if(!playing)return;const left=cur.items.map((it,k)=>k).filter(k=>!found.has(k));if(!left.length)return;
  if(!spend(60))return;hintsUsed++;collect(left[0]);
}
function timePlus(){if(!playing||save.relaxed)return;if(!spend(30))return;timeLeft+=30;updateTimer();sfx("hint")}
function starsEarned(){
  if(save.relaxed)return wrongs===0?3:2;
  const frac=timeLeft/cur.time;
  if(frac>.35&&wrongs<=2)return 3;if(frac>.12&&wrongs<=6)return 2;return 1;
}
function win(){
  playing=false;clearInterval(timer);sfx("win");
  const st=starsEarned();score+=st*50+(save.relaxed?0:timeLeft);
  const coinGain=20+st*10;save.coins+=coinGain;
  if(cur.daily){save.dailyDone[cur.daily]=st;if(cur.daily===todayStr()&&save.lastDay!==todayStr()){/* streak via gift */}}
  else{save.stars[cur.index]=Math.max(save.stars[cur.index]||0,st);
    if(cur.index+2>save.unlocked)save.unlocked=Math.min(TOTAL_LEVELS,cur.index+2);}
  if(score>save.best)save.best=score;
  persist();checkAch(cur,hintsUsed===0);persist();hud();
  confetti();
  const nextBtn=(!cur.daily&&cur.index+1<TOTAL_LEVELS)?"<button class='big-btn' onclick='MOS.next()'>"+esc(T.next)+" ▶</button>":"";
  panel("<img class='mascot-sm' src='"+MEDIA+"mascot.png' alt=''><h3>"+esc(cur.daily?T.daily_done:T.win)+"</h3>"+
    "<div class='win-stars'>"+"★".repeat(st)+"<span class='dim'>"+"★".repeat(3-st)+"</span></div>"+
    "<p class='how-p'>"+esc(T.score)+": "+score+" · "+esc(T.best)+": "+save.best+"<br>+"+coinGain+" "+esc(T.coins)+"</p>"+
    nextBtn+"<button class='big-btn ghost' onclick='MOS.replay()'>"+esc(T.replay)+"</button>"+
    "<button class='big-btn ghost' onclick='MOS.closePanel()'>"+esc(T.menu)+"</button>");
}
function lose(){
  if(!playing)return;playing=false;clearInterval(timer);sfx("lose");
  panel("<img class='mascot-sm' src='"+MEDIA+"mascot.png' alt=''><h3>"+esc(T.lose)+"</h3><p class='how-p'>"+fmt(T.found_of,{a:found.size,b:cur.count})+"</p>"+
    "<button class='big-btn' onclick='MOS.replay()'>"+esc(T.tryagain)+"</button>"+
    "<button class='big-btn ghost' onclick='MOS.closePanel()'>"+esc(T.menu)+"</button>");
}
function confetti(){
  const stage=$("stage");const imgs=["icon-star.png","icon-coin.png","obj-ruby.png","obj-crown.png","icon-lens.png"];
  for(let i=0;i<28;i++){const im=document.createElement("img");im.src=MEDIA+imgs[i%imgs.length];im.className="confetti";
    im.style.left=Math.random()*94+"%";im.style.animationDelay=(Math.random()*.5)+"s";im.style.width=(18+Math.random()*22)+"px";
    stage.appendChild(im);setTimeout(()=>im.remove(),3200)}
}
function pauseGame(){
  if(!playing)return;playing=false;
  panel("<h3>"+esc(T.pause)+"</h3><button class='big-btn' onclick='MOS.resume()'>"+esc(T.resume)+"</button>"+
    "<button class='big-btn ghost' onclick='MOS.replay()'>"+esc(T.restart)+"</button>"+
    "<button class='big-btn ghost' onclick='MOS.quit()'>"+esc(T.quit)+"</button>");
}
window.MOS={
  closePanel,levelGrid,calendar,collection,achievements,howto,claimGift,claimChest,hint,reveal,timePlus,pauseGame,
  play(){sfx("click");const st=$("stage");if(st.requestFullscreen)st.requestFullscreen().catch(()=>{});startLevel(levelDef(Math.min(save.unlocked,TOTAL_LEVELS)-1))},
  daily(){sfx("click");startLevel(dailyDef(todayStr()))},
  next(){sfx("click");startLevel(levelDef(cur.index+1))},
  replay(){sfx("click");startLevel(cur.daily?dailyDef(cur.daily):levelDef(cur.index))},
  resume(){$("panel").style.display="none";playing=true},
  quit(){clearInterval(timer);playing=false;renderMenu()},
  toggleSound(){save.sound=!save.sound;persist();hud();music(save.sound)},
  toggleMode(){save.relaxed=!save.relaxed;persist();hud();if(cur)updateTimer()},
  fullscreen(){const st=$("stage");if(document.fullscreenElement)document.exitFullscreen();else if(st.requestFullscreen)st.requestFullscreen().catch(()=>{})},
  startOnboard(){save.onboarded=true;persist();$("onboard").style.display="none";renderMenu()}
};
document.addEventListener("DOMContentLoaded",()=>{
  hud();renderMenu();
  /* splash */
  setTimeout(()=>{const sp=$("splash");if(sp){sp.classList.add("hide");setTimeout(()=>sp.remove(),600)}},1700);
  $("splash").onclick=()=>{const sp=$("splash");if(sp)sp.remove()};
  if(!save.onboarded)$("onboard").style.display="flex";
});
})();
