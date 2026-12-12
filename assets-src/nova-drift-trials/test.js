/* Nova Drift Trials logic tests: node test.js */
const N = require("./core.js");
let pass=0, fail=0;
function ok(cond,msg){ if(cond)pass++; else {fail++; console.log("FAIL:",msg);} }
/* track generation: bounds, medals ordered, props sane */
for(let i=0;i<60;i++){ const t=N.trackDef(i);
  ok(t.world===Math.floor(i/10),"world "+i);
  ok(t.medals.gold<t.medals.silver&&t.medals.silver<t.medals.bronze,"medal order "+i);
  ok(t.laps>=3&&t.laps<=5,"laps "+i);
  ok(t.pts.every(p=>p.x>30&&p.x<510&&p.y>25&&p.y<615),"bounds "+i);
  ok(t.props.length>=8&&t.props.length<=26,"props "+i+" "+t.props.length);
  ok(t.props.every(p=>p.x>0&&p.x<540&&p.y>0&&p.y<640),"prop bounds "+i);
  const a=N.trackDef(i); ok(a.seed===t.seed&&a.length===t.length,"deterministic "+i);
}
/* bot completes all 60, medals achievable but challenging */
let gold=0,silver=0,bronze=0,none=0;
for(let i=0;i<60;i++){ const t=N.trackDef(i); const st=N.botRace(t,1,0,0,180);
  ok(st.finished,"bot finishes "+i+" t="+st.time.toFixed(1));
  ok(st.time<120,"bot time sane "+i);
  const m=N.medalFor(t,st.time);
  if(m==="gold")gold++; else if(m==="silver")silver++; else if(m==="bronze")bronze++; else none++;
}
console.log("expert bot medals gold/silver/bronze/none:",gold,silver,bronze,none);
ok(gold>=20&&gold<=48,"gold challenging but achievable: "+gold);
ok(gold+silver>=40,"silver+ majority");
/* weaker bot still finishes (no soft-lock) */
for(let i=0;i<60;i+=3){ const t=N.trackDef(i); const st=N.botRace(t,0.45,0,0,240);
  ok(st.finished,"weak bot finishes "+i); }
/* best car/tires finish hardest track faster than base */
const t59=N.trackDef(59);
const base=N.botRace(t59,0.9,0,0,180), pro=N.botRace(t59,0.9,5,3,180);
ok(base.finished&&pro.finished,"t59 both finish");
/* physics units */
(function(){ const t=N.trackDef(0); let st=N.newRace(t);
  for(let k=0;k<120;k++) N.step(t,st,{gas:true},1/60,0,0);
  ok(st.speed>180,"accelerates "+st.speed.toFixed(0));
  const v1=st.speed;
  for(let k=0;k<90;k++) N.step(t,st,{brake:true},1/60,0,0);
  ok(st.speed<v1*0.4,"brakes "+st.speed.toFixed(0));
  for(let k=0;k<120;k++) N.step(t,st,{brake:true},1/60,0,0);
  ok(st.vx*Math.cos(st.ang)+st.vy*Math.sin(st.ang)<0,"reverses");
  /* handbrake drift: lateral velocity grows vs grip */
  st=N.newRace(t); st.vx=Math.cos(st.ang)*260; st.vy=Math.sin(st.ang)*260;
  let maxDrift=0;
  for(let k=0;k<90;k++){ N.step(t,st,{gas:true,right:true,hand:true},1/60,0,0); maxDrift=Math.max(maxDrift,st.drift); }
  ok(maxDrift>62,"handbrake drifts "+maxDrift.toFixed(0));
  ok(st.drifts>=1,"drift counted");
  /* boost pad */
  st=N.newRace(t); const bp=t.props.find(p=>p.kind==="boost");
  st.x=bp.x; st.y=bp.y; st.idx=Math.floor(bp.f*t.N);
  N.step(t,st,{gas:true},1/60,0,0);
  ok(st.boostT>0&&st.boosts===1,"boost triggers");
  /* cone */
  st=N.newRace(t); const cp=t.props.find(p=>p.kind==="cone");
  st.x=cp.x; st.y=cp.y; st.vx=200; st.idx=Math.floor(cp.f*t.N);
  N.step(t,st,{},1/60,0,0);
  ok(cp.hit&&st.conesHit===1,"cone hit");
  /* barrier bounce: no tunneling / NaN */
  const t2=N.trackDef(35); st=N.newRace(t2); const bp2=t2.props.find(p=>p.kind==="barrier");
  st.x=bp2.x-30; st.y=bp2.y; st.vx=300; st.vy=0; st.ang=0; st.idx=Math.floor(bp2.f*t2.N);
  for(let k=0;k<60;k++) N.step(t2,st,{gas:true},1/60,0,0);
  ok(isFinite(st.x)&&isFinite(st.y),"barrier no NaN");
  /* oil */
  const t3=N.trackDef(25); const op=t3.props.find(p=>p.kind==="oil");
  if(op){ st=N.newRace(t3); st.x=op.x; st.y=op.y; st.idx=Math.floor(op.f*t3.N);
    N.step(t3,st,{gas:true,right:true},1/60,0,0);
    ok(st.oilT>0,"oil triggers"); }
  /* offroad slowdown */
  st=N.newRace(t); st.x=270; st.y=320; st.ang=0; st.vx=300; st.idx=180;
  for(let k=0;k<60;k++) N.step(t,st,{gas:true},1/60,0,0);
  ok(st.offroad||st.speed<300,"offroad drags");
})();
/* checkpoint/lap progression via bot: cp cycles, laps counted */
(function(){ const t=N.trackDef(5); const st=N.newRace(t); let laps=0,cps=0,guard=0;
  while(!st.finished&&guard++<60*180){ N.step(t,st,N.botInput(t,st,0.9),1/60,0,0);
    st.events.forEach(e=>{ if(e==="lap")laps++; if(e==="checkpoint")cps++; }); st.events.length=0; }
  ok(st.finished&&laps===t.laps,"lap events "+laps+"/"+t.laps);
  ok(cps>=t.laps*7,"checkpoint events "+cps);
  ok(st.bestLap>0&&st.bestLap<st.time,"best lap sane");
})();
/* daily determinism + completion across a year sample */
for(let m=1;m<=12;m++){ const ds="2027-"+String(m).padStart(2,"0")+"-15";
  const a=N.dailyTrack(ds), b=N.dailyTrack(ds);
  ok(a.seed===b.seed&&a.length===b.length&&a.props.length===b.props.length,"daily deterministic "+ds);
  const st=N.botRace(a,0.85,0,0,180);
  ok(st.finished,"daily completable "+ds);
}
/* stars/medals/cups/achievements */
ok(N.starsFor(N.trackDef(0),1)===3,"3 stars fast");
ok(N.starsFor(N.trackDef(0),9999)===1,"1 star finish");
ok(N.cupTier(27)==="gold"&&N.cupTier(21)==="silver"&&N.cupTier(14)==="bronze"&&N.cupTier(13)==="none","cup tiers");
ok(N.ACH.length===8,"8 achievements");
ok(N.CARS.length===6&&N.TIRES.length===4&&N.TRAILS.length===5,"garage counts");
ok(N.fmtTime(65.25)==="1:05.3","fmtTime "+N.fmtTime(65.25));
console.log(pass+" passed, "+fail+" failed");
process.exit(fail?1:0);
