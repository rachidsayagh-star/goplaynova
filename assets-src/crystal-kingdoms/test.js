const C=require("./core.js");let pass=0,fail=0;function ok(c,m){if(c)pass++;else{fail++;console.log("FAIL",m);}}
function sim(seed,params,playerSkill){const s=C.newGame(seed,params);let guard=0;
 while(s.winner<0&&guard++<200){C.aiTurn(s,0,playerSkill,C.rng(seed+guard*31));
  if(s.winner>=0)break;C.endTurn(s);if(s.winner>=0)break;
  C.aiTurn(s,1,params.aiSkill,C.rng(seed+guard*57));C.endTurn(s);
  ok(s.res[0].gold>=0&&s.res[1].gold>=0&&s.res[0].crys>=0&&s.res[1].crys>=0,"negative res");}
 return s;}
let wins=0,total=0,turns=0;
for(let m=1;m<=40;m++){let w=0;for(let k=0;k<6;k++){const s=sim(1000*m+k*17,C.missionParams(m),0.85);
  ok(s.winner>=0,"mission "+m+" resolves");if(s.winner===0)w++;turns+=s.turn;total++;}
 wins+=w;console.log("mission",m,"bot wins",w+"/6","aiSkill",C.missionParams(m).aiSkill.toFixed(2));}
console.log("campaign bot winrate",(wins/total*100).toFixed(1)+"% avgTurns",(turns/total).toFixed(1));
ok(wins/total>0.45,"campaign winnable by strong bot");
for(let t=0;t<4;t++){let w=0;for(let k=0;k<10;k++){const s=sim(5000+t*100+k,C.skirmishParams(t,k),0.85);if(s.winner===0)w++;}
 console.log("skirmish tier",t,"bot wins",w+"/10");}
for(let d=0;d<365;d++){const ds="2027-"+String(1+d%12).padStart(2,"0")+"-"+String(1+d%28).padStart(2,"0")+"-"+d;
 const a=C.newGame(C.dailySeed(ds),C.missionParams(12)),b=C.newGame(C.dailySeed(ds),C.missionParams(12));
 ok(JSON.stringify(a.tiles)===JSON.stringify(b.tiles)&&JSON.stringify(a.mines)===JSON.stringify(b.mines),"daily deterministic "+ds);}
// rules unit checks
const s=C.newGame(42,C.missionParams(1));
ok(C.reachable(s,s.units[0]).length>3,"reachable");
ok(!C.recruit(s,0,"siege",s.keeps[1]),"cannot recruit at enemy keep");
s.res[0]={gold:0,crys:0};ok(!C.recruit(s,0,"knight",s.keeps[0]),"cannot recruit broke");
ok(!C.usePower(s,0,"meteor",3,4),"cannot power broke");
ok(C.missionParams(40).realm===3&&C.missionParams(1).realm===0,"realms");
console.log(pass+" passed, "+fail+" failed");process.exit(fail?1:0);
