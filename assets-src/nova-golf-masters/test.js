const NG = require("./core.js");
let pass=0, fail=0; const fails=[];
function ok(c,m){ if(c)pass++; else {fail++; fails.push(m);} }
// greedy bot: search angle/power/club/spin minimizing final distance
function botStroke(hole,pos,t0,noise,rnd){
  const base=Math.atan2(hole.hole.y-pos.y,hole.hole.x-pos.x);
  const dist=Math.hypot(hole.hole.x-pos.x,hole.hole.y-pos.y);
  let best=null;
  const clubs = dist<150?[3,2]:dist<330?[1,2,3]:[0,1];
  for(const club of clubs)
   for(let ai=-10;ai<=10;ai++){ const ang=base+ai*0.035;
    for(let pi=0;pi<=14;pi++){ const pow=0.08+pi*(0.92/14);
     for(const spin of (club===3?[0]:[-1,0,1])){
      const r=NG.simulateShot(hole,pos,ang,pow,club,spin,t0||0);
      let score=r.holed?-10000:Math.hypot(r.x-hole.hole.x,r.y-hole.hole.y)+(r.water?420:0)+(r.surface==="sand"?26:0)+(r.surface==="rough"?12:0);
      if(!best||score<best.score)best={score,ang,pow,club,spin,r};
     }}}
  if(noise){ // human-ish execution error
    const ang=best.ang+(rnd()-0.5)*2*noise.ang, pow=Math.max(0.04,Math.min(1,best.pow*(1+(rnd()-0.5)*2*noise.pow)));
    best.r=NG.simulateShot(hole,pos,ang,pow,best.club,best.spin,t0||0);
  }
  return best;
}
function playHole(hole,noise,seed){
  const rnd=NG.mulberry32(seed||1234);
  let pos={...hole.tee}, strokes=0, t=0;
  while(strokes<hole.maxStrokes){
    const b=botStroke(hole,pos,t,noise,rnd); strokes++; t+=3.7;
    if(b.r.holed)return{strokes,holed:true};
    if(b.r.water){strokes++; if(strokes>=hole.maxStrokes)break; continue;} // penalty, drop at same spot
    pos={x:b.r.x,y:b.r.y};
  }
  return{strokes,holed:false};
}
const t0=Date.now();
let worst=[];
for(let c=0;c<6;c++)for(let h=0;h<10;h++){
  const hole=NG.makeHole(c,h);
  const r=playHole(hole,null);
  worst.push({c,h,par:hole.par,strokes:r.strokes,holed:r.holed});
  ok(r.holed&&r.strokes<=hole.par+2,`hole ${c}-${h} bot strokes ${r.strokes} par ${hole.par} holed ${r.holed}`);
}
console.log("bot exact:",worst.map(w=>`${w.strokes}/${w.par}`).join(" "));
// human noise: complete within maxStrokes mostly
let humanOk=0,humanN=0; const QUICK=process.argv.includes("--quick");
for(let c=0;c<6;c++)for(let h=0;h<10;h++){
  const hole=NG.makeHole(c,h);
  for(let s=0;s<(QUICK?1:3);s++){ humanN++; const r=playHole(hole,{ang:0.02,pow:0.05},9000+c*100+h*10+s); if(r.holed)humanOk++; }
}
console.log(`human-noise completion ${humanOk}/${humanN}`);
ok(humanOk/humanN>=0.9,"human completion >=90%");
// daily determinism 365 days
const seen=new Set();
for(let i=0;i<(QUICK?60:365);i++){
  const d=new Date(Date.UTC(2027,0,1+i)).toISOString().slice(0,10);
  const a=NG.dailyHole(d),b=NG.dailyHole(d);
  ok(JSON.stringify(a)===JSON.stringify(b),"daily deterministic "+d);
  seen.add(a.seed);
  const r=playHole(a,null);
  ok(r.holed&&r.strokes<=a.par+3,`daily ${d} course${a.course} strokes ${r.strokes}/${a.par}`);
}
ok(seen.size===(QUICK?60:365),"daily seeds unique");
// wind/hazard/slope unit checks
{
  const hole=NG.makeHole(5,9); hole.wind={x:3,y:0,str:3,ang:0}; hole.hazards=[];hole.slopes=[];hole.movers=[];
  const calm=JSON.parse(JSON.stringify(hole)); calm.wind={x:0,y:0,str:0,ang:0};
  const a=NG.simulateShot(hole,{x:270,y:700},-Math.PI/2,0.8,0,0,0);
  const b=NG.simulateShot(calm,{x:270,y:700},-Math.PI/2,0.8,0,0,0);
  ok(a.x>b.x+8,`wind pushes ball (${a.x.toFixed(0)} vs ${b.x.toFixed(0)})`);
  const spinR=NG.simulateShot(calm,{x:270,y:700},-Math.PI/2,0.8,0,2,0);
  const spinL=NG.simulateShot(calm,{x:270,y:700},-Math.PI/2,0.8,0,-2,0);
  ok(Math.abs(spinR.x-spinL.x)>15,`spin curves (${spinR.x.toFixed(0)} vs ${spinL.x.toFixed(0)})`);
  // water hazard detection
  const wh=NG.makeHole(2,5); const w=wh.hazards.find(z=>z.type==="water");
  if(w){ ok(NG.surfaceAt(wh,w.x,w.y)==="water","water surface");
    const r=NG.simulateShot(wh,{x:w.x,y:w.y+150},-Math.PI/2,0.32,3,0,0);
    ok(r.water||r.y>w.y,"rolling into water flagged or stopped short"); }
  // sand slows more than fairway
  const sh=NG.makeHole(0,0); sh.hazards=[{type:"sand",x:270,y:480,rx:200,ry:200,rot:0}];sh.slopes=[];sh.movers=[];sh.wind={x:0,y:0,str:0,ang:0};
  const fh=JSON.parse(JSON.stringify(sh)); fh.hazards=[];
  const rs=NG.simulateShot(sh,{x:270,y:700},-Math.PI/2,0.7,3,0,0);
  const rf=NG.simulateShot(fh,{x:270,y:700},-Math.PI/2,0.7,3,0,0);
  ok(rs.y>rf.y+30,`sand friction (${rs.y.toFixed(0)} vs ${rf.y.toFixed(0)})`);
  // slope pushes ball
  const sl=JSON.parse(JSON.stringify(fh)); sl.slopes=[{x:270,y:520,rx:160,ry:160,rot:0,dx:1,dy:0,pow:120}];
  const rsl=NG.simulateShot(sl,{x:270,y:700},-Math.PI/2,0.55,3,0,0);
  ok(rsl.x>rf.x+10,`slope deflects (${rsl.x.toFixed(0)} vs ${rf.x.toFixed(0)})`);
  // putt into cup from close range
  const ph=NG.makeHole(0,0); ph.hazards=[];ph.slopes=[];ph.movers=[];ph.wind={x:0,y:0,str:0,ang:0};
  const start={x:ph.hole.x,y:ph.hole.y+90};
  let holed=false;
  for(let p=0.1;p<0.6;p+=0.02){ if(NG.simulateShot(ph,start,-Math.PI/2,p,3,0,0).holed){holed=true;break;} }
  ok(holed,"close putt can hole out");
  // no NaN / out of bounds fuzz
  const rnd=NG.mulberry32(42);
  for(let i=0;i<400;i++){
    const hole2=NG.makeHole(i%6,i%10);
    const r=NG.simulateShot(hole2,{x:60+rnd()*420,y:80+rnd()*680},rnd()*6.28,0.05+rnd()*0.95,i%4,Math.floor(rnd()*5)-2,rnd()*10);
    ok(isFinite(r.x)&&isFinite(r.y)&&r.x>=0&&r.x<=NG.W&&r.y>=0&&r.y<=NG.H,"fuzz in bounds "+i);
  }
  ok(NG.starsFor(2,3)===3&&NG.starsFor(3,3)===2&&NG.starsFor(5,3)===1,"stars");
  ok(NG.scoreName(-1)==="birdie"&&NG.scoreName(0)==="par"&&NG.scoreName(1)==="bogey","score names");
}
console.log(`PASS ${pass} FAIL ${fail} in ${((Date.now()-t0)/1000).toFixed(1)}s`);
fails.slice(0,20).forEach(f=>console.log("FAIL:",f));
process.exit(fail?1:0);
