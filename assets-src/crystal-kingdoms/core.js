/* Crystal Kingdoms core logic — pure, testable in Node and browser. */
(function(root){
"use strict";
var W=7,H=9;
var UNITS={
 knight:{hp:7,atk:3,move:3,range:1,gold:30,crys:0},
 archer:{hp:5,atk:2,move:3,range:2,gold:35,crys:0},
 mage:{hp:4,atk:3,move:2,range:2,gold:25,crys:2},
 siege:{hp:8,atk:2,move:2,range:2,gold:60,crys:2,keepBonus:4}
};
var POWERS={meteor:{crys:3,cd:4},heal:{crys:2,cd:4},inspire:{crys:2,cd:5}};
function rng(seed){var a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function idx(x,y){return y*W+x;} function inB(x,y){return x>=0&&y>=0&&x<W&&y<H;}
function dist(a,b){return Math.abs(a.x-b.x)+Math.abs(a.y-b.y);}
function missionParams(m){var realm=Math.floor((m-1)/10),t=(m-1)%10;
 return {mission:m,realm:realm,turnLimit:36,mines:4+(m%3),neutral:1+Math.floor(m/14),
  obstacles:5+realm+(t>6?1:0),aiSkill:0.42+m*0.013,aiIncome:0.70+m*0.012,
  aiGold:55+m*3,aiUnits:2+Math.floor(m/9),playerGold:100};}
function skirmishParams(tier,seed){var m=[4,14,26,40][tier];
 var p=missionParams(m);p.mission=0;p.realm=seed%4;p.aiSkill=[0.38,0.6,0.84,1.1][tier];
 p.aiIncome=[0.68,0.88,1.08,1.42][tier];p.aiGold=[50,80,120,200][tier];p.aiUnits=[2,3,4,6][tier];return p;}
function connected(tiles,a,b){var seen={},q=[a];seen[idx(a.x,a.y)]=1;
 while(q.length){var c=q.shift();if(c.x===b.x&&c.y===b.y)return true;
  [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){var x=c.x+d[0],y=c.y+d[1];
   if(inB(x,y)&&!seen[idx(x,y)]&&tiles[idx(x,y)]!==2){seen[idx(x,y)]=1;q.push({x:x,y:y});}});}
 return false;}
function newGame(seed,params){
 var R=rng(seed),tiles=[],owner=[],i;
 for(i=0;i<W*H;i++){tiles.push(0);owner.push(-1);}
 var pCap={x:1,y:8},aCap={x:5,y:0};
 var reserved={};[pCap,aCap,{x:0,y:8},{x:2,y:8},{x:1,y:7},{x:4,y:0},{x:6,y:0},{x:5,y:1}].forEach(function(p){reserved[idx(p.x,p.y)]=1;});
 var mines=[],keeps=[{x:pCap.x,y:pCap.y,owner:0,level:2,hp:16,max:16,capital:true},
                     {x:aCap.x,y:aCap.y,owner:1,level:2,hp:16,max:16,capital:true}];
 function freeSpot(minD,maxD,from){for(var tries=0;tries<300;tries++){var x=Math.floor(R()*W),y=Math.floor(R()*H);
   if(reserved[idx(x,y)])continue;var d=dist({x:x,y:y},from||{x:3,y:4});
   if(d<minD||d>maxD)continue;reserved[idx(x,y)]=1;return{x:x,y:y};}return null;}
 for(i=0;i<params.mines;i++){var ms=freeSpot(2,7);if(ms)mines.push({x:ms.x,y:ms.y,owner:-1});}
 for(i=0;i<params.neutral;i++){var ks=freeSpot(3,6);if(ks)keeps.push({x:ks.x,y:ks.y,owner:-1,level:1,hp:10,max:10,capital:false});}
 var placed=0,guard=0;
 while(placed<params.obstacles&&guard++<400){var x=Math.floor(R()*W),y=Math.floor(R()*H);
  if(reserved[idx(x,y)]||tiles[idx(x,y)]!==0)continue;
  tiles[idx(x,y)]=2;
  if(!connected(tiles,pCap,aCap)||mines.some(function(mn){return !connected(tiles,pCap,mn);})){tiles[idx(x,y)]=0;continue;}
  placed++;}
 // forests (passable, slow, defensive)
 for(i=0;i<7;i++){var fx=Math.floor(R()*W),fy=Math.floor(R()*H);
  if(!reserved[idx(fx,fy)]&&tiles[idx(fx,fy)]===0)tiles[idx(fx,fy)]=1;}
 var units=[],id=1;
 function addUnit(side,type,x,y){units.push({id:id++,side:side,type:type,x:x,y:y,hp:UNITS[type].hp,acted:false});}
 addUnit(0,"knight",2,8);addUnit(0,"archer",1,7);addUnit(0,"knight",0,8);
 var aiTypes=["knight","archer","knight","mage","siege","archer"],aiSpots=[{x:4,y:0},{x:5,y:1},{x:6,y:0},{x:6,y:1},{x:4,y:1},{x:3,y:0}];
 for(i=0;i<Math.min(params.aiUnits,aiSpots.length);i++)addUnit(1,aiTypes[i],aiSpots[i].x,aiSpots[i].y);
 // starting territory around capitals
 [[1,8],[0,8],[2,8],[1,7],[0,7],[2,7]].forEach(function(p){owner[idx(p[0],p[1])]=0;});
 [[5,0],[4,0],[6,0],[5,1],[4,1],[6,1]].forEach(function(p){owner[idx(p[0],p[1])]=1;});
 return {seed:seed,params:params,tiles:tiles,owner:owner,mines:mines,keeps:keeps,units:units,
  res:[{gold:params.playerGold,crys:3},{gold:params.aiGold,crys:3}],
  turn:1,side:0,winner:-1,powerCd:[{meteor:0,heal:0,inspire:0},{meteor:0,heal:0,inspire:0}],
  stats:{kills:0,captures:0,minesTaken:0,powers:0}};
}
function unitAt(s,x,y){return s.units.filter(function(u){return u.x===x&&u.y===y;})[0]||null;}
function keepAt(s,x,y){return s.keeps.filter(function(k){return k.x===x&&k.y===y;})[0]||null;}
function mineAt(s,x,y){return s.mines.filter(function(m){return m.x===x&&m.y===y;})[0]||null;}
function territory(s,side){return s.owner.filter(function(o){return o===side;}).length;}
function income(s,side){var keeps=s.keeps.filter(function(k){return k.owner===side;});
 var mines=s.mines.filter(function(m){return m.owner===side;}).length;
 var gold=16+keeps.reduce(function(a,k){return a+8+k.level*4;},0)+Math.floor(territory(s,side)/5);
 var crys=mines+keeps.filter(function(k){return k.level>=3;}).length;
 if(side===1)gold=Math.round(gold*s.params.aiIncome);
 return {gold:gold,crys:crys};}
function reachable(s,u){var mp=UNITS[u.type].move,cost={},prev={},q=[{x:u.x,y:u.y,c:0}];
 cost[idx(u.x,u.y)]=0;
 while(q.length){q.sort(function(a,b){return a.c-b.c;});var c=q.shift();
  [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){var x=c.x+d[0],y=c.y+d[1];
   if(!inB(x,y))return;var t=s.tiles[idx(x,y)];if(t===2)return;
   if(keepAt(s,x,y))return;
   var occ=unitAt(s,x,y);if(occ&&occ.side!==u.side)return;
   var nc=c.c+(t===1?2:1);if(nc>mp)return;
   if(cost[idx(x,y)]===undefined||nc<cost[idx(x,y)]){cost[idx(x,y)]=nc;prev[idx(x,y)]=idx(c.x,c.y);q.push({x:x,y:y,c:nc});}});}
 var out=[];Object.keys(cost).forEach(function(k){var i=+k,x=i%W,y=Math.floor(i/W);
  if(unitAt(s,x,y)&&!(x===u.x&&y===u.y))return;
  out.push({x:x,y:y,cost:cost[k]});});
 return out;}
function claim(s,side,x,y){[[0,0],[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){
 var nx=x+d[0],ny=y+d[1];if(inB(nx,ny)&&s.tiles[idx(nx,ny)]!==2&&!keepAt(s,nx,ny))s.owner[idx(nx,ny)]=side;});}
function moveUnit(s,u,x,y){u.x=x;u.y=y;claim(s,u.side,x,y);
 var m=mineAt(s,x,y);if(m&&m.owner!==u.side){m.owner=u.side;if(u.side===0)s.stats.minesTaken++;return "mine";}
 return "move";}
function targetsFrom(s,u,x,y){var r=UNITS[u.type].range,out=[];
 s.units.forEach(function(e){if(e.side!==u.side&&Math.abs(e.x-x)+Math.abs(e.y-y)<=r)out.push({kind:"unit",unit:e,x:e.x,y:e.y});});
 s.keeps.forEach(function(k){if(k.owner!==u.side&&Math.abs(k.x-x)+Math.abs(k.y-y)<=r)out.push({kind:"keep",keep:k,x:k.x,y:k.y});});
 return out;}
function damage(s,attacker,defTile){var d=UNITS[attacker.type].atk;
 if(s.tiles[defTile]===1)d=Math.max(1,d-1);return d;}
function attack(s,u,t){var ev={kind:"attack",by:u.side};
 if(t.kind==="unit"){var e=t.unit,d=damage(s,u,idx(e.x,e.y));e.hp-=d;ev.dmg=d;ev.x=e.x;ev.y=e.y;
  if(u.type==="mage"){s.units.slice().forEach(function(o){if(o.side!==u.side&&o!==e&&dist(o,e)===1){o.hp-=1;}});}
  s.units=s.units.filter(function(o){if(o.hp<=0&&o.side===1&&u.side===0)s.stats.kills++;return o.hp>0;});
  if(e.hp>0&&dist(e,u)<=UNITS[e.type].range&&!(UNITS[u.type].range>1&&UNITS[e.type].range===1)){
   var cd=Math.max(1,Math.floor(UNITS[e.type].atk/2));u.hp-=cd;ev.counter=cd;
   s.units=s.units.filter(function(o){return o.hp>0;});}
 }else{var k=t.keep,d2=UNITS[u.type].atk+(UNITS[u.type].keepBonus||0);
  if(k.level>=3)d2=Math.max(1,d2-1);k.hp-=d2;ev.dmg=d2;ev.x=k.x;ev.y=k.y;
  if(k.hp<=0){var wasCap=k.capital;k.owner=u.side;k.level=Math.max(1,k.level-1);
   k.max=10+k.level*3;k.hp=Math.ceil(k.max/2);claim(s,u.side,k.x,k.y);
   ev.captured=true;if(u.side===0)s.stats.captures++;
   if(wasCap)s.winner=u.side;}}
 u.acted=true;return ev;}
function canAfford(s,side,c){return s.res[side].gold>=c.gold&&s.res[side].crys>=(c.crys||0);}
function pay(s,side,c){s.res[side].gold-=c.gold;s.res[side].crys-=(c.crys||0);}
function unitCap(s,side){return 5+s.keeps.filter(function(k){return k.owner===side;}).length*2;}
function recruit(s,side,type,keep){var c=UNITS[type];
 if(!keep||keep.owner!==side||!canAfford(s,side,c))return null;
 if(s.units.filter(function(u){return u.side===side;}).length>=unitCap(s,side))return null;
 var spots=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]].map(function(d){return{x:keep.x+d[0],y:keep.y+d[1]};})
  .filter(function(p){return inB(p.x,p.y)&&s.tiles[idx(p.x,p.y)]!==2&&!unitAt(s,p.x,p.y)&&!keepAt(s,p.x,p.y);});
 if(!spots.length)return null;pay(s,side,c);
 var u={id:Math.max.apply(null,s.units.map(function(o){return o.id;}).concat([0]))+1,
  side:side,type:type,x:spots[0].x,y:spots[0].y,hp:c.hp,acted:true};
 s.units.push(u);claim(s,side,u.x,u.y);return u;}
function upgradeKeep(s,side,k){if(!k||k.owner!==side||k.level>=3)return false;
 var c=k.level===1?{gold:55,crys:2}:{gold:95,crys:4};
 if(!canAfford(s,side,c))return false;pay(s,side,c);k.level++;k.max=10+k.level*3;k.hp=Math.min(k.max,k.hp+5);return true;}
function buildKeep(s,side,x,y){var c={gold:85,crys:3};
 if(!canAfford(s,side,c)||!inB(x,y)||s.tiles[idx(x,y)]!==0||unitAt(s,x,y)||keepAt(s,x,y)||mineAt(s,x,y))return false;
 if(s.owner[idx(x,y)]!==side)return false;
 var near=s.keeps.some(function(k){return k.owner===side&&dist(k,{x:x,y:y})<=2;})||
          s.units.some(function(u){return u.side===side&&dist(u,{x:x,y:y})<=1;});
 if(!near)return false;pay(s,side,c);
 s.keeps.push({x:x,y:y,owner:side,level:1,hp:13,max:13,capital:false});claim(s,side,x,y);return true;}
function usePower(s,side,name,x,y){var p=POWERS[name];
 if(!p||s.powerCd[side][name]>0||s.res[side].crys<p.crys)return false;
 if(name==="meteor"&&(x===undefined))return false;
 s.res[side].crys-=p.crys;s.powerCd[side][name]=p.cd;
 if(side===0)s.stats.powers++;
 if(name==="meteor"){s.units.slice().forEach(function(u){if(u.side!==side&&Math.abs(u.x-x)+Math.abs(u.y-y)<=1)u.hp-=3;});
  s.units=s.units.filter(function(u){return u.hp>0;});
  var k=keepAt(s,x,y);if(k&&k.owner!==side&&!k.capital){k.hp-=2;if(k.hp<=0){k.owner=side;k.level=1;k.max=13;k.hp=7;claim(s,side,k.x,k.y);}}}
 if(name==="heal")s.units.forEach(function(u){if(u.side===side)u.hp=Math.min(UNITS[u.type].hp,u.hp+2);});
 if(name==="inspire")s.units.forEach(function(u){if(u.side===side)u.acted=false;});
 return true;}
function score(s,side){return s.keeps.filter(function(k){return k.owner===side;}).length*30+
 s.mines.filter(function(m){return m.owner===side;}).length*12+territory(s,side)+
 s.units.filter(function(u){return u.side===side;}).reduce(function(a,u){return a+u.hp;},0);}
function startTurn(s,side){s.side=side;var inc=income(s,side);
 s.res[side].gold+=inc.gold;s.res[side].crys+=inc.crys;
 s.units.forEach(function(u){if(u.side===side)u.acted=false;});
 Object.keys(s.powerCd[side]).forEach(function(k){if(s.powerCd[side][k]>0)s.powerCd[side][k]--;});
 // keep aura heals
 s.units.forEach(function(u){if(u.side===side&&s.keeps.some(function(k){return k.owner===side&&dist(k,u)<=1;}))
  u.hp=Math.min(UNITS[u.type].hp,u.hp+1);});
 return inc;}
function endTurn(s){if(s.winner>=0)return s.winner;
 if(s.side===0){startTurn(s,1);}else{s.turn++;
  if(s.turn>s.params.turnLimit){s.winner=score(s,0)>score(s,1)?0:1;return s.winner;}
  startTurn(s,0);}
 return s.winner;}
/* AI / bot: plays one full turn for `side` at given skill 0..1.1 */
function aiTurn(s,side,skill,R){var events=[];R=R||rng(s.seed+s.turn*77+side*131);
 var myKeeps=function(){return s.keeps.filter(function(k){return k.owner===side;});};
 // powers
 if(skill>0.55&&s.powerCd[side].meteor===0&&s.res[side].crys>=POWERS.meteor.crys){
  var best=null,bn=0;
  s.units.filter(function(u){return u.side!==side;}).forEach(function(e){
   var n=s.units.filter(function(o){return o.side!==side&&dist(o,e)<=1;}).length;
   if(n>bn){bn=n;best=e;}});
  if(best&&bn>=2&&usePower(s,side,"meteor",best.x,best.y))events.push({kind:"power",name:"meteor",x:best.x,y:best.y,by:side});}
 if(s.powerCd[side].heal===0&&s.res[side].crys>=POWERS.heal.crys&&
    s.units.filter(function(u){return u.side===side&&u.hp<=UNITS[u.type].hp-2;}).length>=2){
  if(usePower(s,side,"heal"))events.push({kind:"power",name:"heal",by:side});}
 // recruit: keep army growing, mix by need
 var guard=0;
 while(guard++<4){var mine=s.units.filter(function(u){return u.side===side;});
  if(mine.length>=unitCap(s,side))break;
  var want=mine.length<3?"knight":(R()<0.35?"archer":(R()<0.3&&s.res[side].crys>=4?"mage":(R()<0.25?"siege":"knight")));
  if(!canAfford(s,side,UNITS[want]))want="knight";
  if(!canAfford(s,side,UNITS[want]))break;
  var ks=myKeeps().sort(function(a,b){return (b.capital?1:0)-(a.capital?1:0);});
  var done=false;for(var i=0;i<ks.length;i++){var u=recruit(s,side,want,ks[i]);
   if(u){events.push({kind:"recruit",type:want,x:u.x,y:u.y,by:side});done=true;break;}}
  if(!done)break;}
 // upgrade / build occasionally
 if(R()<skill*0.5){var up=myKeeps().filter(function(k){return k.level<3;})[0];
  if(up&&upgradeKeep(s,side,up))events.push({kind:"upgrade",x:up.x,y:up.y,by:side});}
 // units act
 var actors=s.units.filter(function(u){return u.side===side&&!u.acted;});
 actors.forEach(function(u){if(s.winner>=0||u.hp<=0||u.acted)return;
  var reach=reachable(s,u),bestScore=-1e9,best=null;
  var objectives=[];
  s.mines.forEach(function(m){if(m.owner!==side)objectives.push({x:m.x,y:m.y,w:m.owner===-1?26:34});});
  s.keeps.forEach(function(k){if(k.owner!==side)objectives.push({x:k.x,y:k.y,w:k.capital?30+skill*26:(k.owner===-1?24:32)});});
  s.units.forEach(function(e){if(e.side!==side)objectives.push({x:e.x,y:e.y,w:14});});
  reach.forEach(function(p){var sc=0;
   var m=mineAt(s,p.x,p.y);if(m&&m.owner!==side)sc+=m.owner===-1?60:85;
   if(s.owner[idx(p.x,p.y)]!==side)sc+=4;
   if(s.tiles[idx(p.x,p.y)]===1)sc+=3;
   var nearest=1e9,nw=0;
   objectives.forEach(function(o){var d=Math.abs(o.x-p.x)+Math.abs(o.y-p.y);
    var v=o.w-d*(7+skill*5);if(v>nw){nw=v;nearest=d;}});
   sc+=nw;
   // attacks available from p
   targetsFrom(s,u,p.x,p.y).forEach(function(t){var v=0;
    if(t.kind==="unit"){var d=damage(s,u,idx(t.x,t.y));v=22+d*7+(t.unit.hp<=d?55:0);
     if(UNITS[t.unit.type].range>1)v+=8;}
    else{var d2=UNITS[u.type].atk+(UNITS[u.type].keepBonus||0);
     v=26+d2*6+(t.keep.hp<=d2?(t.keep.capital?500:90):0);}
    sc+=v*(0.55+skill*0.6);});
   // danger: standing next to many enemies when weak
   var danger=s.units.filter(function(e){return e.side!==side&&dist(e,p)<=1;}).length;
   if(u.hp<=3)sc-=danger*10*(1.1-skill*0.5);
   sc+=(R()-0.5)*(14-skill*10);
   if(sc>bestScore){bestScore=sc;best=p;}});
  if(!best){u.acted=true;return;}
  var from={x:u.x,y:u.y};
  var mv=moveUnit(s,u,best.x,best.y);
  events.push({kind:mv,by:side,from:from,to:{x:best.x,y:best.y},type:u.type});
  var ts=targetsFrom(s,u,u.x,u.y);
  if(ts.length){ts.sort(function(a,b){
    function val(t){if(t.kind==="unit")return damage(s,u,idx(t.x,t.y))*7+(t.unit.hp<=damage(s,u,idx(t.x,t.y))?55:0);
     return 20+(t.keep.capital?200:40)+(t.keep.hp<=UNITS[u.type].atk+(UNITS[u.type].keepBonus||0)?90:0);}
    return val(b)-val(a);});
   if(R()<0.25+skill*0.75){var ev=attack(s,u,ts[0]);events.push(ev);}else u.acted=true;
  }else u.acted=true;});
 return events;}
function starsFor(s){if(s.winner!==0)return 0;
 if(s.turn<=s.params.turnLimit*0.45)return 3;
 if(s.turn<=s.params.turnLimit*0.72)return 2;return 1;}
function dailySeed(dateStr){var h=2166136261;for(var i=0;i<dateStr.length;i++){h^=dateStr.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
var api={W:W,H:H,UNITS:UNITS,POWERS:POWERS,rng:rng,missionParams:missionParams,skirmishParams:skirmishParams,
 newGame:newGame,reachable:reachable,targetsFrom:targetsFrom,moveUnit:moveUnit,attack:attack,
 recruit:recruit,upgradeKeep:upgradeKeep,buildKeep:buildKeep,usePower:usePower,canAfford:canAfford,
 income:income,territory:territory,score:score,startTurn:startTurn,endTurn:endTurn,aiTurn:aiTurn,
 starsFor:starsFor,dailySeed:dailySeed,unitAt:unitAt,keepAt:keepAt,mineAt:mineAt,unitCap:unitCap,idx:idx};
if(typeof module!=="undefined"&&module.exports)module.exports=api;root.CKCore=api;
})(typeof window!=="undefined"?window:globalThis);
