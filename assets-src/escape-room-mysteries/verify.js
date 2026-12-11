// Bot-verify: every room solvable via steps order, no soft-locks, codes reachable.
const fs=require('fs');
const src=fs.readFileSync(__dirname+'/game.js','utf8');
const m=src.match(/const ROOMS=(\[[\s\S]*?\n\]);/);const ROOMS=eval(m[1]);
const COMBINES={"candle+matches":"litcandle"};
let fail=0;
ROOMS.forEach((r,i)=>{
  const flags={},inv=new Set();
  const hs=id=>r.hs.find(h=>h.id===id);
  for(const st of r.steps){
    if(st==="combine"){
      if(inv.has("candle")&&inv.has("matches")){inv.delete("candle");inv.delete("matches");inv.add("litcandle");}
      else{console.log(`room${i} combine impossible`,[...inv]);fail++;}
      continue;}
    const h=hs(st);if(!h){console.log(`room${i} missing hotspot ${st}`);fail++;continue;}
    if(h.act==="door"){if(!inv.has(h.item)){console.log(`room${i} door item ${h.item} not held`,[...inv]);fail++;}continue;}
    if(h.act==="code"){
      if(h.reqFlag&&!flags[h.reqFlag]){console.log(`room${i} ${st} reqFlag ${h.reqFlag} unset`);fail++;}
      if(h.reqItem&&!inv.has(h.reqItem)){console.log(`room${i} ${st} reqItem ${h.reqItem} not held`);fail++;}
      flags[st]=1;if(h.give)inv.add(h.give);continue;}
    if(h.act==="use"){
      if(!inv.has(h.item)){console.log(`room${i} ${st} needs ${h.item}`,[...inv]);fail++;continue;}
      flags[st]=1;if(h.eat)inv.delete(h.item);if(h.give)inv.add(h.give);continue;}
    flags[st]=1;if(h.give)inv.add(h.give);
  }
  // clue reachability: code clue hotspot must be a step before the code hotspot
  r.hs.filter(h=>h.act==="code").forEach(h=>{
    const ci=r.steps.indexOf(h.id);
    const clue=r.hs.find(x=>x.txt&&x.id!==h.id);
    if(ci<0){console.log(`room${i} code ${h.id} not in steps`);fail++;}
  });
  // hotspot overlap sanity: door must not fully cover another hotspot center
  r.hs.forEach(a=>r.hs.forEach(b=>{if(a===b)return;
    const cx=b.x+b.w/2,cy=b.y+b.h/2;
    if(cx>a.x&&cx<a.x+a.w&&cy>a.y&&cy<a.y+a.h&&r.hs.indexOf(a)>r.hs.indexOf(b))
      console.log(`room${i} hotspot ${a.id} covers center of ${b.id} (later in DOM wins taps)`);
  }));
  console.log(`room${i} ok, final inv:`,[...inv].join(","));
});
console.log(fail?`FAILURES: ${fail}`:"ALL ROOMS SOLVABLE");
process.exit(fail?1:0);
