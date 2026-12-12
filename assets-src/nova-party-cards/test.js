const C=require('./core.js');
let pass=0,fail=0; const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m);}};
const deck=C.npcBuildDeck();
ok(deck.length===108,'deck 108 '+deck.length);
ok(new Set(deck.map(c=>c.id)).size===108,'unique ids');
for(const col of C.NPC_COLORS) ok(deck.filter(c=>c.color===col).length===25,col+' 25');
ok(deck.filter(c=>c.type==='wild').length===4&&deck.filter(c=>c.type==='wildstorm').length===4,'wilds');
// playable rules
const top={color:'red',type:'num',value:5};
ok(C.npcPlayable({color:'red',type:'num',value:9},top,'red',0),'color match');
ok(C.npcPlayable({color:'blue',type:'num',value:5},top,'red',0),'number match');
ok(!C.npcPlayable({color:'blue',type:'num',value:9},top,'red',0),'no match');
ok(C.npcPlayable({color:'wild',type:'wild'},top,'red',0),'wild');
ok(!C.npcPlayable({color:'red',type:'num',value:5},top,'red',2),'pending blocks num');
ok(C.npcPlayable({color:'blue',type:'storm'},top,'red',2),'pending stack storm');
ok(C.npcPlayable({color:'wild',type:'wildstorm'},top,'red',2),'pending stack wildstorm');
// determinism
const a=C.npcCreateRound(12345),b=C.npcCreateRound(12345);
ok(JSON.stringify(a.hands)===JSON.stringify(b.hands)&&a.discard[0].id===b.discard[0].id,'seed determinism');
ok(a.hands.every(h=>h.length===7)&&a.discard[0].type==='num','deal');
// daily determinism
ok(C.npcHash('nova-daily-2026-12-12')===C.npcHash('nova-daily-2026-12-12'),'daily hash');
// full bot games all personalities + tables, no soft-lock
let wins=[0,0,0,0],maxTurns=0;
for(let g=0;g<600;g++){
  const table=C.NPC_TABLES[g%12];
  const pers=['owl',...table.roster];
  const st=C.npcCreateRound(1000+g*77);
  const rng=C.npcRng(555+g);
  let guard=0;
  while(!st.finished&&guard++<3000){
    const p=st.turn; const mv=C.npcAiChoose(st,p,pers[p],rng);
    let r;
    if(mv.action==='play')r=C.npcPlay(st,p,mv.cardId,mv.color,rng);
    else if(mv.action==='draw')r=C.npcDraw(st,p,rng);
    else r=C.npcPass(st,p);
    if(!r.ok){ok(false,'illegal move game '+g+' '+JSON.stringify(mv));break;}
    const total=st.hands.reduce((s,h)=>s+h.length,0)+st.deck.length+st.discard.length;
    if(total!==108){ok(false,'card count '+total);break;}
  }
  ok(st.finished,'game finishes '+g);
  wins[st.winner]++; maxTurns=Math.max(maxTurns,st.turns);
  const sc=C.npcRoundScores(st);
  ok(sc[st.winner]>0||st.turns>900,'winner scores');
}
console.log('wins by seat',wins,'maxTurns',maxTurns);
// skill ordering: robot vs panda head-to-head seats
let rw=0,pw=0;
for(let g=0;g<300;g++){
  const pers=['robot','panda','panda','panda'];
  const st=C.npcCreateRound(9000+g*31); const rng=C.npcRng(42+g); let guard=0;
  while(!st.finished&&guard++<3000){const p=st.turn;const mv=C.npcAiChoose(st,p,pers[p],rng);
    if(mv.action==='play')C.npcPlay(st,p,mv.cardId,mv.color,rng);else if(mv.action==='draw')C.npcDraw(st,p,rng);else C.npcPass(st,p);}
  if(st.winner===0)rw++;else pw++;
}
console.log('robot wins',rw,'/300 vs 3 pandas');
ok(rw>75,'robot above chance');
// hint validity
for(let g=0;g<50;g++){const st=C.npcCreateRound(g*13+1);const h=C.npcHint(st,0);
  if(h!==null){const card=st.hands[0].find(c=>c.id===h);ok(C.npcPlayable(card,st.discard[0],st.activeColor,0),'hint playable');}}
console.log(`PASS ${pass} FAIL ${fail}`);
process.exit(fail?1:0);
