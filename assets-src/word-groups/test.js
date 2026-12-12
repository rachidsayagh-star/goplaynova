// Logic tests: node test.js  (banks dumped from data.py)
const fs=require("fs"),path=require("path"),{execSync}=require("child_process");
const dir=__dirname;
const banks=execSync(`python3 -c "import sys,json;sys.path.insert(0,'${dir}');from data import banks;print(json.dumps(banks(),ensure_ascii=False))"`,{encoding:"utf8"});
let core=fs.readFileSync(path.join(dir,"core.js"),"utf8").replace("%%BANKS%%",banks);
fs.writeFileSync("/tmp/wg-core-test.js",core);
const C=require("/tmp/wg-core-test.js");
let pass=0,fail=0;
function ok(cond,name){if(cond)pass++;else{fail++;console.log("FAIL",name);}}
const LANGS=["en","ar","fr","es","pt"];
for(const lang of LANGS){
  const bank=C.WG_BANKS[lang];
  ok(bank.length>=90,lang+" bank >=90 groups: "+bank.length);
  ok(bank.every(g=>g.w.length===4&&new Set(g.w.map(w=>w.toLowerCase())).size===4),lang+" every group 4 unique words");
  // all 120 levels solvable, disjoint, distinct families, unique solution partition
  const seenLevels=new Set();
  for(let n=1;n<=120;n++){
    const p=C.wgLevel(lang,n);
    ok(p.groups.length===4&&p.tiles.length===16,lang+" L"+n+" shape");
    const words=p.tiles.map(t=>t.w.toLowerCase());
    ok(new Set(words).size===16,lang+" L"+n+" 16 unique words");
    ok(new Set(p.groups.map(g=>g.f)).size===4,lang+" L"+n+" distinct families");
    // solver: partition by group id is a valid unique solution; no other 4-subset from
    // a different bank group is fully contained (ambiguity check vs whole bank)
    const wordSet=new Set(words);
    let contained=0;
    for(const g of bank){if(g.w.every(w=>wordSet.has(w.toLowerCase())))contained++;}
    ok(contained===4,lang+" L"+n+" exactly 4 bank groups contained (got "+contained+")");
    seenLevels.add(p.groups.map(g=>g.c).sort().join("|"));
    // determinism
    const p2=C.wgLevel(lang,n);
    ok(JSON.stringify(p.tiles)===JSON.stringify(p2.tiles),lang+" L"+n+" deterministic");
  }
  ok(seenLevels.size>=110,lang+" level variety "+seenLevels.size+"/120 unique mixes");
  // daily determinism + 365 days solvable
  for(let d=0;d<365;d++){
    const date=new Date(2027,0,1+d).toISOString().slice(0,10);
    const p=C.wgDaily(lang,date),p2=C.wgDaily(lang,date);
    ok(JSON.stringify(p.tiles)===JSON.stringify(p2.tiles),lang+" daily deterministic "+date);
    ok(new Set(p.tiles.map(t=>t.w.toLowerCase())).size===16,lang+" daily unique "+date);
  }
  // practice seeds
  for(let s=1;s<=200;s++){
    const p=C.wgPractice(lang,s*12345);
    ok(p.tiles.length===16&&new Set(p.groups.map(g=>g.f)).size===4,lang+" practice "+s);
  }
}
// judge flows
ok(C.wgJudge([0,0,0,0]).win===true,"judge win");
ok(C.wgJudge([0,0,0,1]).oneAway===true,"judge one away");
ok(C.wgJudge([0,0,1,1]).oneAway===false&&!C.wgJudge([0,0,1,1]).win,"judge wrong");
ok(C.wgJudge([0,1,2,3]).win===false,"judge all different");
ok(C.wgStars(0)===3&&C.wgStars(1)===2&&C.wgStars(2)===2&&C.wgStars(3)===1&&C.wgStars(4)===1,"stars");
// simulated player: perfect play wins, 4 wrong guesses lose, one-away feedback path
function simulate(lang,level,strategy){
  const p=C.wgLevel(lang,level);let mistakes=0,solved=new Set(),oneAways=0;
  const byGroup=[0,1,2,3].map(g=>p.tiles.filter(t=>t.g===g).map(t=>t.g));
  if(strategy==="perfect"){for(const sel of byGroup){const r=C.wgJudge(sel);if(r.win)solved.add(r.group);}return{solved:solved.size,mistakes};}
  if(strategy==="lose"){for(let i=0;i<4;i++){const r=C.wgJudge([0,0,1,2]);if(!r.win)mistakes++;}return{solved:0,mistakes};}
  // one-away then correct
  const r=C.wgJudge([0,0,0,1]);if(r.oneAway)oneAways++;mistakes++;
  for(const sel of byGroup){const rr=C.wgJudge(sel);if(rr.win)solved.add(rr.group);}
  return{solved:solved.size,mistakes,oneAways};
}
for(const lang of LANGS)for(const n of [1,30,60,90,120]){
  const a=simulate(lang,n,"perfect");ok(a.solved===4&&a.mistakes===0,lang+" sim perfect L"+n);
  const b=simulate(lang,n,"lose");ok(b.mistakes===4,lang+" sim lose L"+n);
  const c=simulate(lang,n,"oneaway");ok(c.solved===4&&c.oneAways===1,lang+" sim one-away L"+n);
}
console.log(`PASS ${pass} FAIL ${fail}`);
process.exit(fail?1:0);
