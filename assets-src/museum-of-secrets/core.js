"use strict";
/* Museum of Secrets — original hidden-object adventure for GoPlayNova */
const MEDIA="https://pub-4fb020d95d7547a49f4fcc62f6c7b1ce.r2.dev/assets/images/museum-of-secrets/";
const AUDIO="https://pub-4fb020d95d7547a49f4fcc62f6c7b1ce.r2.dev/assets/audio/museum-of-secrets/";
const SCENE_IDS=["egypt","medieval","space","ocean","dino","art","inventor","garden"];
const OBJ_IDS=["scarab","key","watch","magnifier","ruby","coin","feather","ink","lantern","telescope","compass","hourglass","helmet","shield","crown","chest","pearls","goblet","rocket","saturn","astro-helmet","crystal","badge","satellite","egg","ammonite","amber","flower","butterfly","watering-can","palette","brush","violin","camera","globe","knight"];
/* anchor slots (% of scene box), spread over shelves/pedestals/floor, min separation verified by tests */
const ANCHORS=[[15,14],[85,13],[50,10],[24,30],[76,31],[12,47],[88,48],[38,44],[63,56],[16,66],[84,68],[45,74],[68,84],[27,88]];
const ANCHORS_B=ANCHORS.map(a=>[100-a[0],a[1]]);
/* pools avoid objects already prominent in that scene's own artwork (ambiguity guard) */
const POOLS={
 egypt:["key","watch","ruby","feather","ink","lantern","compass","hourglass","pearls","goblet","crystal","badge","amber","knight","camera","globe"],
 medieval:["scarab","watch","magnifier","ruby","feather","ink","lantern","telescope","compass","hourglass","crystal","badge","amber","flower","butterfly","knight"],
 space:["key","watch","magnifier","ruby","coin","feather","lantern","compass","hourglass","pearls","goblet","amber","butterfly","palette","violin","knight"],
 ocean:["scarab","key","watch","magnifier","ruby","feather","ink","lantern","telescope","hourglass","helmet","crown","crystal","badge","flower","knight"],
 dino:["key","watch","magnifier","ruby","coin","feather","ink","lantern","compass","crown","goblet","crystal","badge","palette","camera","globe"],
 art:["scarab","key","watch","magnifier","ruby","coin","lantern","telescope","compass","hourglass","helmet","crown","pearls","goblet","crystal","knight"],
 inventor:["scarab","ruby","coin","feather","lantern","compass","hourglass","helmet","shield","crown","pearls","goblet","crystal","amber","flower","butterfly"],
 garden:["scarab","key","watch","magnifier","ruby","coin","ink","lantern","telescope","compass","hourglass","crown","goblet","crystal","badge","knight"]};
const TOTAL_LEVELS=48;
function rng(seed){let a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffle(arr,r){const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function levelDef(i){
  const scene=i%8, round=Math.floor(i/8);
  const diff=(i%6===5);
  const count=diff?5+Math.min(2,round):6+round;
  const r=rng(1000+i*7919);
  const pool=shuffle(POOLS[SCENE_IDS[scene]],r).slice(0,count);
  const anchors=shuffle(scene%2?ANCHORS_B:ANCHORS,r).slice(0,count);
  const silRatio=diff?0:[0,0,.34,.5,.66,.8][round];
  const items=pool.map((id,k)=>({id,x:anchors[k][0],y:anchors[k][1],sil:k<Math.round(count*silRatio)}));
  return {index:i,scene,round,diff,count,items,size:11.5-round*0.55,time:120+count*18};
}
function dailyDef(dateStr){
  let h=0;for(const c of dateStr)h=(h*31+c.charCodeAt(0))>>>0;
  const r=rng(h);const scene=Math.floor(r()*8);const diff=(h%4===3);
  const count=diff?6:9;
  const pool=shuffle(POOLS[SCENE_IDS[scene]],r).slice(0,count);
  const anchors=shuffle(scene%2?ANCHORS_B:ANCHORS,r).slice(0,count);
  const items=pool.map((id,k)=>({id,x:anchors[k][0],y:anchors[k][1],sil:!diff&&k%3===2}));
  return {index:-1,scene,round:2,diff,count,items,size:10.4,time:120+count*18,daily:dateStr};
}
const FRAME_STARS=[0,30,70,110], LENS_STARS=[0,15,50,90];
const LENS_COLORS=["#ffd94d","#ff5d7a","#5db4ff","#4ade80"];
const FRAME_CSS=["#8a5a2b","#f5c542","#a5f3fc","#c084fc"];
if(typeof module!=="undefined"&&module.exports){module.exports={levelDef,dailyDef,POOLS,ANCHORS,OBJ_IDS,SCENE_IDS,TOTAL_LEVELS};}
