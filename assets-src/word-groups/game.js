(function(){
"use strict";
var T=window.WG_STRINGS, LANG=window.WG_LANG, MEDIA=window.WG_MEDIA, AUDIO=window.WG_AUDIO;
var $=function(id){return document.getElementById(id);};
document.querySelectorAll("[data-t]").forEach(function(el){var k=el.getAttribute("data-t");if(T[k])el.textContent=T[k];});
var SAVE_KEY="wordGroupsSaveV1";
var save;
try{save=JSON.parse(localStorage.getItem(SAVE_KEY))||{};}catch(e){save={};}
save=Object.assign({coins:60,stars:{},unlocked:1,dailyDone:{},lastGift:"",streak:0,lastDaily:"",chestsClaimed:0,theme:"library",mascot:"owl",sound:true,seenOnb:false,solved:0,perfect:0,noHint:0},save);
function persist(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(save));}catch(e){}}
function totalStars(){return Object.values(save.stars).reduce(function(a,b){return a+b;},0);}
var THEMES=[["library",0],["garden",30],["ocean",80],["desert",150],["night",240]];
var MASCOTS=[["owl",0],["fox",40],["cat",110],["robot",200]];
// audio
var sounds={},music=null;
function sfx(name){if(!save.sound)return;try{if(!sounds[name])sounds[name]=new Audio(AUDIO+name+".mp3");sounds[name].currentTime=0;var pr=sounds[name].play();if(pr&&pr.catch)pr.catch(function(){});}catch(e){}}
function startMusic(){if(!save.sound||music)return;try{music=new Audio(AUDIO+"music.mp3");music.loop=true;music.volume=.35;var pr=music.play();if(pr&&pr.catch)pr.catch(function(){});}catch(e){}}
function todayStr(d){d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function addDays(str,n){var d=new Date(str+"T12:00:00");d.setDate(d.getDate()+n);return todayStr(d);}
// state
var mode="level", level=1, puzzle=null, remaining=[], solvedGroups=[], selected=[], mistakes=0, hintsUsed=0, hintStep=0, dailyDate="";
function refreshWallet(){
  $("coinN").textContent=save.coins;$("starN").textContent=totalStars();
  $("menuCoins").textContent=save.coins;$("menuStars").textContent=totalStars();
  $("menuStreak").textContent=save.streak+" "+T.streak;
  $("playLabel").textContent=(save.unlocked>1?T.continue_btn:T.play)+" · "+T.level+" "+Math.min(save.unlocked,WG_LEVELS);
  $("soundBtn").textContent=save.sound?"🔊":"🔇";
  $("bgImg").src=MEDIA+"bg-"+save.theme+".webp";
  $("mascotImg").src=MEDIA+"mascot-"+save.mascot+".png";
  var giftReady=save.lastGift!==todayStr();
  var chestReady=Math.floor(totalStars()/30)>save.chestsClaimed;
  $("giftDot").style.display=(giftReady||chestReady)?"block":"none";
  $("dailyDot").style.display=save.dailyDone[todayStr()]?"none":"block";
}
function showOv(id){document.querySelectorAll(".ov").forEach(function(o){o.style.display="none";});if(id)$(id).style.display="flex";}
function fs(){var st=$("stage");try{if(document.fullscreenElement)document.exitFullscreen();else if(st.requestFullscreen)st.requestFullscreen();}catch(e){}}
$("fsBtn").onclick=function(){sfx("click");fs();};
$("fsBtn2").onclick=function(){sfx("click");fs();};
$("soundBtn").onclick=function(){save.sound=!save.sound;persist();refreshWallet();if(save.sound){sfx("click");startMusic();}else if(music){music.pause();music=null;}};
$("backBtn").addEventListener("click",function(){try{if(document.fullscreenElement)document.exitFullscreen();}catch(e){}});
function confetti(){
  var c=$("confetti");c.innerHTML="";c.style.display="block";
  var imgs=["icon-star.png","icon-coin.png","icon-heart.png","mascot-"+save.mascot+".png"];
  for(var i=0;i<36;i++){var im=document.createElement("img");im.src=MEDIA+imgs[i%imgs.length];
    im.style.left=(Math.random()*94)+"%";im.style.width=(18+Math.random()*26)+"px";
    im.style.animationDelay=(Math.random()*.7)+"s";c.appendChild(im);}
  setTimeout(function(){c.style.display="none";c.innerHTML="";},3800);
}
function tileFont(w){var n=w.length;return n<=5?"17px":n<=7?"15px":n<=9?"13.5px":n<=11?"12px":"10.5px";}
function renderBoard(){
  var board=$("board");board.innerHTML="";
  remaining.forEach(function(tile,idx){
    var b=document.createElement("button");b.className="tile"+(selected.indexOf(idx)>=0?" sel":"");
    b.textContent=tile.w;b.style.fontSize=tileFont(tile.w);
    if(tile.glow)b.classList.add("hintGlow");
    b.onclick=function(){toggleTile(idx);};
    board.appendChild(b);
  });
  var sv=$("solved");sv.innerHTML="";
  solvedGroups.forEach(function(gi){
    var g=puzzle.groups[gi],d=document.createElement("div");
    d.className="solved-row g"+gi;
    d.innerHTML="<b></b><span></span>";
    d.querySelector("b").textContent=g.c;
    d.querySelector("span").textContent=g.w.join(" · ");
    sv.appendChild(d);
  });
  var hearts=$("hearts");hearts.innerHTML="";
  for(var i=0;i<4;i++){var im=document.createElement("img");im.src=MEDIA+"icon-heart.png";im.alt="";if(i>=4-mistakes)im.className="off";hearts.appendChild(im);}
  $("submitBtn").disabled=selected.length!==4;
}
function setMsg(m){$("msg").textContent=m;}
function toggleTile(idx){
  var p=selected.indexOf(idx);
  if(p>=0){selected.splice(p,1);sfx("tap");}
  else{if(selected.length>=4)return;selected.push(idx);sfx("select");}
  renderBoard();
}
function startPuzzle(p,label){
  puzzle=p;remaining=p.tiles.map(function(t){return{w:t.w,g:t.g};});
  solvedGroups=[];selected=[];mistakes=0;hintsUsed=0;hintStep=0;
  $("levelLabel").textContent=label;setMsg(T.tagline);
  showOv(null);renderBoard();startMusic();
}
function startLevel(n){mode="level";level=n;startPuzzle(wgLevel(LANG,n),T.level+" "+n);}
function startDaily(date){mode="daily";dailyDate=date;startPuzzle(wgDaily(LANG,date),T.daily+" · "+date);}
function startPractice(){mode="practice";startPuzzle(wgPractice(LANG,(Math.random()*1e9)|0),T.practice);}
function endGame(won){
  var stars=won?wgStars(mistakes):0, coins=0;
  if(won){
    save.solved++;if(mistakes===0)save.perfect++;if(hintsUsed===0)save.noHint++;
    coins=20+stars*10;
    if(mode==="level"){
      if(!save.stars[level]||stars>save.stars[level])save.stars[level]=stars;
      if(level>=save.unlocked&&save.unlocked<WG_LEVELS)save.unlocked=level+1;
    }else if(mode==="daily"){
      if(!save.dailyDone[dailyDate]){
        save.dailyDone[dailyDate]=stars;coins+=30;
        if(dailyDate===todayStr()){
          save.streak=(save.lastDaily===addDays(todayStr(),-1))?save.streak+1:1;
          save.lastDaily=todayStr();
        }
      }
    }
    save.coins+=coins;
  }
  persist();refreshWallet();
  $("endImg").src=MEDIA+(won?"icon-trophy.png":"mascot-"+save.mascot+".png");
  $("endTitle").textContent=won?(mode==="daily"?T.daily_done:mode==="practice"?T.practice_done:T.level_done):T.lose;
  $("endStars").textContent=won?("★★★".slice(0,stars)+"☆☆☆".slice(0,3-stars)):"";
  var body="";
  if(won)body="+"+coins+" "+T.coins_earned+(mode==="daily"?"\n"+save.streak+" "+T.streak:"");
  else body=T.group_names+"\n"+puzzle.groups.map(function(g){return g.c+": "+g.w.join(", ");}).join("\n");
  $("endBody").textContent=body;
  $("nextBtn").style.display=(won&&mode==="level"&&level<WG_LEVELS)||(won&&mode==="practice")?"flex":"none";
  $("nextBtn").querySelector("span").textContent=mode==="practice"?T.practice:T.next;
  $("retryBtn").style.display=won&&mode!=="level"?"none":"flex";
  showOv("endOv");
  if(won){sfx("win");setTimeout(function(){sfx("coin");},350);confetti();}else sfx("lose");
}
$("submitBtn").onclick=function(){
  if(selected.length!==4){setMsg(T.pick4);return;}
  var selGroups=selected.map(function(i){return remaining[i].g;});
  var res=wgJudge(selGroups);
  if(res.win){
    solvedGroups.push(res.group);
    remaining=remaining.filter(function(t){return t.g!==res.group;});
    selected=[];sfx("group");setMsg(T.correct+" "+puzzle.groups[res.group].c);
    renderBoard();
    if(solvedGroups.length===4)setTimeout(function(){endGame(true);},650);
  }else{
    mistakes++;sfx(res.oneAway?"oneaway":"invalid");
    setMsg(res.oneAway?T.one_away:T.wrong);
    document.querySelectorAll(".tile.sel").forEach(function(el){el.classList.add("shake");});
    selected=[];setTimeout(renderBoard,420);
    if(mistakes>=4)setTimeout(function(){endGame(false);},700);
  }
};
$("shuffleBtn").onclick=function(){sfx("shuffle");remaining=wgShuffle(remaining,Math.random);selected=[];renderBoard();};
$("clearBtn").onclick=function(){sfx("tap");selected=[];renderBoard();};
$("hintBtn").onclick=function(){
  var left=puzzle.groups.map(function(g,i){return i;}).filter(function(i){return solvedGroups.indexOf(i)<0;});
  if(!left.length)return;
  if(save.coins<20){setMsg(T.need_coins+" "+T.hint_cost);sfx("invalid");return;}
  save.coins-=20;hintsUsed++;persist();refreshWallet();sfx("hint");
  var gi=left[hintStep%left.length];
  if(hintStep%2===0){setMsg(T.hint_cat+" "+puzzle.groups[gi].c);}
  else{
    var words=remaining.filter(function(t){return t.g===gi;}).slice(0,2);
    remaining.forEach(function(t){t.glow=words.indexOf(t)>=0;});
    setMsg(T.hint_words+" "+words.map(function(t){return t.w;}).join(" · "));
    setTimeout(function(){remaining.forEach(function(t){t.glow=false;});renderBoard();},3500);
  }
  hintStep++;renderBoard();
};
$("menuBtn").onclick=function(){sfx("click");refreshWallet();showOv("menuOv");};
$("playBtn").onclick=function(){sfx("click");startLevel(Math.min(save.unlocked,WG_LEVELS));};
$("dailyBtn").onclick=function(){sfx("click");startDaily(todayStr());};
$("practiceBtn").onclick=function(){sfx("click");startPractice();};
$("nextBtn").onclick=function(){sfx("click");if(mode==="practice")startPractice();else startLevel(level+1);};
$("retryBtn").onclick=function(){sfx("click");if(mode==="daily")startDaily(dailyDate);else if(mode==="practice")startPractice();else startLevel(level);};
$("endMenuBtn").onclick=function(){sfx("click");refreshWallet();showOv("menuOv");};
document.querySelectorAll(".close-ov").forEach(function(b){b.onclick=function(){sfx("click");refreshWallet();showOv("menuOv");};});
$("levelsBtn").onclick=function(){
  sfx("click");var g=$("levelGrid");g.innerHTML="";
  for(var n=1;n<=WG_LEVELS;n++){(function(n){
    var b=document.createElement("button");b.className="lvl-btn"+(n>save.unlocked?" locked":"")+(n===save.unlocked?" current":"");
    b.innerHTML=n+"<small>"+(save.stars[n]?"★".repeat(save.stars[n]):"")+"</small>";
    b.onclick=function(){if(n<=save.unlocked){sfx("click");startLevel(n);}};
    g.appendChild(b);
  })(n);}
  showOv("levelsOv");
};
$("archiveBtn").onclick=function(){
  sfx("click");var g=$("calGrid");g.innerHTML="";
  for(var i=29;i>=0;i--){(function(i){
    var date=addDays(todayStr(),-i),d=new Date(date+"T12:00:00");
    var b=document.createElement("button");
    b.className="cal-day"+(save.dailyDone[date]?" done":"")+(i===0?" today":"");
    b.textContent=(i===0?T.today:d.getDate()+"/"+(d.getMonth()+1))+(save.dailyDone[date]?" ★":"");
    b.onclick=function(){sfx("click");startDaily(date);};
    g.appendChild(b);
  })(i);}
  showOv("archiveOv");
};
function renderGifts(){
  var today=todayStr(),ready=save.lastGift!==today;
  $("giftInfo").textContent=ready?T.gift_ready:T.come_tomorrow;
  $("claimBtn").disabled=!ready;$("claimBtn").style.opacity=ready?1:.5;
  var gc=$("giftCal");gc.innerHTML="";
  var cycle=((save.streak)%7);
  for(var i=0;i<7;i++){var d=document.createElement("div");if(i<cycle)d.className="done";
    d.innerHTML="<img src='"+MEDIA+"icon-coin.png' alt=''>"+(30+i*10);gc.appendChild(d);}
  var chests=Math.floor(totalStars()/30),chestReady=chests>save.chestsClaimed;
  $("chestInfo").textContent=chestReady?T.chest_ready:(T.chest_hint+" "+totalStars()+" ★");
  $("chestBtn").disabled=!chestReady;$("chestBtn").style.opacity=chestReady?1:.5;
}
$("giftsBtn").onclick=function(){sfx("click");renderGifts();showOv("giftsOv");};
$("claimBtn").onclick=function(){
  if(save.lastGift===todayStr())return;
  save.lastGift=todayStr();save.coins+=30+((save.streak)%7)*10;
  persist();refreshWallet();renderGifts();sfx("coin");confetti();
};
$("chestBtn").onclick=function(){
  if(Math.floor(totalStars()/30)<=save.chestsClaimed)return;
  save.chestsClaimed++;save.coins+=100;persist();refreshWallet();renderGifts();sfx("unlock");confetti();
};
var ACHV=[
 ["a1",function(){return save.solved>=1;}],["a2",function(){return save.perfect>=1;}],
 ["a3",function(){return save.unlocked>=25;}],["a4",function(){return save.unlocked>=60;}],
 ["a5",function(){return Object.keys(save.stars).length>=WG_LEVELS;}],
 ["a6",function(){return save.streak>=7;}],["a7",function(){return totalStars()>=100;}],
 ["a8",function(){return save.noHint>=10;}]];
$("achvBtn").onclick=function(){
  sfx("click");var list=$("achvList");list.innerHTML="";
  ACHV.forEach(function(a){
    var done=a[1](),d=document.createElement("div");
    d.className="row-item"+(done?"":" locked-row");
    d.innerHTML="<img src='"+MEDIA+(done?"icon-trophy.png":"icon-star.png")+"' alt=''><span class='grow'></span><b>"+(done?"✓":"")+"</b>";
    d.querySelector(".grow").textContent=T[a[0]];list.appendChild(d);
  });
  showOv("achvOv");
};
function renderCollection(){
  var list=$("collectionList");list.innerHTML="";
  var h=document.createElement("div");h.className="shop-h";h.textContent=T.themes;list.appendChild(h);
  THEMES.forEach(function(th){
    var unlocked=totalStars()>=th[1],d=document.createElement("div");
    d.className="row-item"+(unlocked?"":" locked-row");
    d.innerHTML="<img class='thumb' src='"+MEDIA+"bg-"+th[0]+".webp' alt=''><span class='grow'></span>";
    d.querySelector(".grow").textContent=T["theme_"+th[0]]+(unlocked?"":" · "+th[1]+" "+T.locked_stars);
    var b=document.createElement("button");
    b.textContent=save.theme===th[0]?T.equipped:T.equip;b.disabled=!unlocked||save.theme===th[0];
    b.onclick=function(){save.theme=th[0];persist();refreshWallet();renderCollection();sfx("unlock");};
    d.appendChild(b);list.appendChild(d);
  });
  var h2=document.createElement("div");h2.className="shop-h";h2.textContent=T.mascots;list.appendChild(h2);
  MASCOTS.forEach(function(m){
    var unlocked=totalStars()>=m[1],d=document.createElement("div");
    d.className="row-item"+(unlocked?"":" locked-row");
    d.innerHTML="<img src='"+MEDIA+"mascot-"+m[0]+".png' alt=''><span class='grow'></span>";
    d.querySelector(".grow").textContent=T["mascot_"+m[0]]+(unlocked?"":" · "+m[1]+" "+T.locked_stars);
    var b=document.createElement("button");
    b.textContent=save.mascot===m[0]?T.equipped:T.equip;b.disabled=!unlocked||save.mascot===m[0];
    b.onclick=function(){save.mascot=m[0];persist();refreshWallet();renderCollection();sfx("unlock");};
    d.appendChild(b);list.appendChild(d);
  });
}
$("collectionBtn").onclick=function(){sfx("click");renderCollection();showOv("collectionOv");};
$("howBtn").onclick=function(){sfx("click");showOv("howOv");};
// onboarding
var onbStep=0;
function renderOnb(){
  var steps=[[T.onb1_t,T.onb1+" "+T.example,"mascot-owl.png"],[T.onb2_t,T.onb2,"icon-heart.png"],[T.onb3_t,T.onb3,"icon-calendar.png"]];
  $("onbTitle").textContent=steps[onbStep][0];
  $("onbBody").textContent=steps[onbStep][1];
  $("onbImg").src=MEDIA+steps[onbStep][2];
  document.querySelectorAll(".onb-dots i").forEach(function(d,i){d.className=i===onbStep?"on":"";});
  $("onbBtn").querySelector("span").textContent=onbStep===2?T.onb_start:T.onb_next;
}
$("onbBtn").onclick=function(){
  sfx("click");
  if(onbStep<2){onbStep++;renderOnb();}
  else{save.seenOnb=true;persist();refreshWallet();showOv("menuOv");}
};
// splash
var splashDone=false;
function hideSplash(){
  if(splashDone)return;splashDone=true;
  $("splash").style.display="none";
  refreshWallet();
  if(!save.seenOnb){onbStep=0;renderOnb();showOv("onbOv");}
  else showOv("menuOv");
}
$("splash").addEventListener("click",hideSplash);
setTimeout(hideSplash,1800);
// preload a level behind splash/menu so board is never empty
mode="level";level=Math.min(save.unlocked,WG_LEVELS);
puzzle=wgLevel(LANG,level);remaining=puzzle.tiles.slice();solvedGroups=[];selected=[];mistakes=0;
$("levelLabel").textContent=T.level+" "+level;setMsg(T.tagline);renderBoard();refreshWallet();
})();
