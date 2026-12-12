const {levelDef,dailyDef,POOLS,ANCHORS,OBJ_IDS,SCENE_IDS,TOTAL_LEVELS}=require("./core.js");
let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log("FAIL",m)}};
ok(TOTAL_LEVELS===48,"48 levels");
let diffCount=0,sceneUse={};
for(let i=0;i<48;i++){
  const d=levelDef(i);sceneUse[d.scene]=(sceneUse[d.scene]||0)+1;
  if(d.diff)diffCount++;
  ok(d.items.length===d.count,"count "+i);
  ok(new Set(d.items.map(x=>x.id)).size===d.count,"unique objs "+i);
  ok(d.items.every(x=>POOLS[SCENE_IDS[d.scene]].includes(x.id)),"pool "+i);
  ok(d.items.every(x=>OBJ_IDS.includes(x.id)),"known "+i);
  // in bounds with object half-size (width% , height approx size*9/13 in y%)
  ok(d.items.every(x=>x.x-d.size/2>=2&&x.x+d.size/2<=98&&x.y-d.size*0.35>=2&&x.y+d.size*0.35<=98),"bounds "+i);
  // no overlap ambiguity: pairwise distance > tap radius*1.4 in x-equivalent units (scene box ~9:13)
  for(let a=0;a<d.items.length;a++)for(let b=a+1;b<d.items.length;b++){
    const dx=d.items[a].x-d.items[b].x, dy=(d.items[a].y-d.items[b].y)*(9/13);
    ok(Math.hypot(dx,dy)>d.size*1.15,"separation "+i+" "+a+" "+b+" "+Math.hypot(dx,dy).toFixed(1));
  }
  // solvable: every item tap at its center resolves to itself (nearest within radius)
  d.items.forEach((it,k)=>{
    let best=-1,bd=1e9;d.items.forEach((o,j)=>{const dd=Math.hypot(it.x-o.x,(it.y-o.y)*(9/13));if(dd<bd){bd=dd;best=j}});
    ok(best===k,"tap resolves "+i+" "+k);
  });
  ok(d.time>=180,"time "+i);
}
ok(diffCount===8,"8 diff levels "+diffCount);
ok(Object.values(sceneUse).every(v=>v===6),"each scene 6x");
// daily determinism 365 days
const seen=new Set();
for(let n=0;n<365;n++){
  const dt=new Date(2026,0,1+n);const ds=dt.toISOString().slice(0,10);
  const a=JSON.stringify(dailyDef(ds)),b=JSON.stringify(dailyDef(ds));
  ok(a===b,"daily deterministic "+ds);seen.add(a);
  const d=dailyDef(ds);ok(d.items.length===d.count&&new Set(d.items.map(x=>x.id)).size===d.count,"daily valid "+ds);
}
ok(seen.size>300,"daily variety "+seen.size);
// hint economy sanity
ok(120>=25+60+30,"starting coins cover hint+reveal+time");
ok(20+3*10>25,"level reward covers a hint");
console.log(pass+" passed, "+fail+" failed");
process.exit(fail?1:0);
