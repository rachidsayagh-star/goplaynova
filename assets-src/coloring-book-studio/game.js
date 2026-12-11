"use strict";
const $=id=>document.getElementById(id);
const MEDIA="https://pub-4fb020d95d7547a49f4fcc62f6c7b1ce.r2.dev/assets/images/coloring-book-studio/";
const AUDIO="https://pub-4fb020d95d7547a49f4fcc62f6c7b1ce.r2.dev/assets/audio/coloring-book-studio/";
const PAGES=["princess","unicorn","mermaid","kitten","butterfly","mandala","castle","cupcake","dragon","owl","ballerina","rainbow-house"];
const LOCKED={8:200,9:200,10:300,11:300};
const W=720,H=960;
const COLORS=["#ffffff","#ffd1dc","#ff8fab","#ff477e","#e63946","#ff7b00","#ffb703","#ffe45e","#f9f871","#b7e4c7","#52b788","#1b9e57","#06d6a0","#48cae4","#00b4d8","#4361ee","#3a0ca3","#7209b7","#b5179e","#f72585","#ffc8dd","#ffafcc","#cdb4db","#a2d2ff","#8ecae6","#90e0a8","#d4a373","#9c6644","#6f4e37","#495057","#212529","#f1fa8c","#ffdab9","#e0aaff","#80ffdb","#ffd60a"];
const GRADIENTS=[["#ff8fab","#7209b7"],["#48cae4","#4361ee"],["#ffe45e","#ff7b00"],["#b7e4c7","#06d6a0"],["#f72585","#ffb703"],["#a2d2ff","#b5179e"],["#ffd60a","#e63946"],["#80ffdb","#3a0ca3"]];
const GLITTERS=["#f72585","#ffb703","#4361ee","#06d6a0","#b5179e","#ff7b00","#00b4d8","#e63946"];
const ACHV=[["a1",s=>s.totalFills>=1],["a2",s=>s.finished.length>=1],["a3",s=>s.finished.length>=4],["a4",s=>s.finished.length>=8],["a5",s=>s.finished.length>=12],["a6",s=>s.dailyDone>=3],["a7",s=>s.streak>=7],["a8",s=>s.packs.gradient&&s.packs.glitter]];
let save;
try{save=JSON.parse(localStorage.getItem("coloringBookSaveV1"))||null}catch(e){save=null}
if(!save||typeof save!=="object")save={};
save=Object.assign({coins:150,ops:{},finished:[],unlocked:[],packs:{gradient:false,glitter:false},
 totalFills:0,dailyDone:0,lastDaily:"",streak:0,lastGift:"",chests:0,achv:[],sound:true,lastPage:0},save);
function persist(){try{localStorage.setItem("coloringBookSaveV1",JSON.stringify(save))}catch(e){}}
const todayStr=()=>{const d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate()};
function dailyPage(){const d=new Date();const seed=d.getFullYear()*372+(d.getMonth()+1)*31+d.getDate();return seed%PAGES.length}
/* ---------- audio ---------- */
let actx=null,musicEl=null;
function beep(name){if(!save.sound)return;try{const a=new Audio(AUDIO+name+".mp3");a.volume=.8;a.play().catch(()=>{})}catch(e){}}
function startMusic(){if(!save.sound||musicEl)return;try{musicEl=new Audio(AUDIO+"music.mp3");musicEl.loop=true;musicEl.volume=.32;musicEl.play().catch(()=>{musicEl=null})}catch(e){}}
function stopMusic(){if(musicEl){musicEl.pause();musicEl=null}}
/* ---------- state ---------- */
let curPage=save.lastPage||0,tool={type:"color",value:"#ff477e"},ops=[],redoStack=[];
let mask=null,fillable=1,imgReady=false,zoom=1,panX=0,panY=0;
const fillCv=$("fillCv"),lineCv=$("lineCv"),fx=$("fxCv");
fillCv.width=lineCv.width=fx.width=W;fillCv.height=lineCv.height=fx.height=H;
const fctx=fillCv.getContext("2d",{willReadFrequently:true});
const lctx=lineCv.getContext("2d");
function hexRgb(h){return[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]}
function loadPage(idx,keepOps){
 curPage=idx;save.lastPage=idx;persist();imgReady=false;mask=null;
 zoom=1;panX=panY=0;applyZoom();
 $("pageName").textContent=T["p"+idx];
 const img=new Image();img.crossOrigin="anonymous";
 img.onload=()=>{
  lctx.clearRect(0,0,W,H);lctx.drawImage(img,0,0,W,H);
  const d=lctx.getImageData(0,0,W,H).data;
  mask=new Uint8Array(W*H);fillable=0;
  for(let i=0;i<W*H;i++){if(d[i*4+3]>110)mask[i]=1;else fillable++}
  // dilate barrier 1px to seal hairline gaps
  const src=mask.slice();
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(src[i])continue;
   if((x>0&&src[i-1])||(x<W-1&&src[i+1])||(y>0&&src[i-W])||(y<H-1&&src[i+W]))mask[i]=2}
  ops=keepOps?(save.ops[idx]||[]).slice():[];
  redoStack=[];replay();imgReady=true;updateHud();
 };
 img.onerror=()=>{imgReady=false};
 img.src=MEDIA+"page-"+PAGES[idx]+".webp";
}
function replay(){
 fctx.fillStyle="#ffffff";fctx.fillRect(0,0,W,H);
 for(const op of ops)flood(op.x,op.y,op.t,op.v,true);
 updateProgress();
}
function flood(sx,sy,type,value,silent){
 if(!mask)return 0;
 sx=Math.max(0,Math.min(W-1,sx|0));sy=Math.max(0,Math.min(H-1,sy|0));
 if(mask[sy*W+sx]){ // tapped a line: search nearby for open pixel
  let found=false;
  outer:for(let r=1;r<=14;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
   const x=sx+dx,y=sy+dy;if(x<0||y<0||x>=W||y>=H)continue;
   if(!mask[y*W+x]){sx=x;sy=y;found=true;break outer}}
  if(!found)return 0;
 }
 const img=fctx.getImageData(0,0,W,H),data=img.data;
 const seen=new Uint8Array(W*H),stack=[sy*W+sx],region=[];
 let minY=sy,maxY=sy;
 seen[sy*W+sx]=1;
 while(stack.length){
  const i=stack.pop();region.push(i);
  const x=i%W,y=(i/W)|0;if(y<minY)minY=y;if(y>maxY)maxY=y;
  if(x>0&&!seen[i-1]&&!mask[i-1]){seen[i-1]=1;stack.push(i-1)}
  if(x<W-1&&!seen[i+1]&&!mask[i+1]){seen[i+1]=1;stack.push(i+1)}
  if(y>0&&!seen[i-W]&&!mask[i-W]){seen[i-W]=1;stack.push(i-W)}
  if(y<H-1&&!seen[i+W]&&!mask[i+W]){seen[i+W]=1;stack.push(i+W)}
 }
 if(!region.length)return 0;
 const span=Math.max(1,maxY-minY);
 let c1,c2;
 if(type==="gradient"){c1=hexRgb(value[0]);c2=hexRgb(value[1])}
 else{c1=hexRgb(value);c2=c1}
 for(const i of region){
  const y=(i/W)|0,t=(y-minY)/span,o=i*4;
  data[o]=c1[0]+(c2[0]-c1[0])*t;data[o+1]=c1[1]+(c2[1]-c1[1])*t;data[o+2]=c1[2]+(c2[2]-c1[2])*t;data[o+3]=255;
 }
 fctx.putImageData(img,0,0);
 if(type==="glitter"){ // sparkle dots clipped to region
  fctx.save();fctx.fillStyle="rgba(255,255,255,.95)";
  let seed=sx*131+sy*17+region.length;
  const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff};
  const n=Math.min(900,region.length/90);
  for(let k=0;k<n;k++){const i=region[(rnd()*region.length)|0];const x=i%W,y=(i/W)|0;
   const r=1+rnd()*2.6;fctx.beginPath();fctx.arc(x,y,r,0,7);fctx.fill()}
  fctx.restore();
 }
 if(!silent)sparkle(sx,sy);
 return region.length;
}
function sparkle(x,y){
 const c=fx.getContext("2d");let parts=[];
 for(let i=0;i<16;i++)parts.push({x,y,vx:(Math.random()-.5)*7,vy:-Math.random()*6-1,l:1});
 const t0=performance.now();
 (function anim(t){const k=(t-t0)/550;c.clearRect(0,0,W,H);
  if(k>=1)return;
  for(const p of parts){p.x+=p.vx;p.y+=p.vy;p.vy+=.35;
   c.globalAlpha=1-k;c.fillStyle="#ffd94d";c.beginPath();c.arc(p.x,p.y,4*(1-k)+1,0,7);c.fill()}
  c.globalAlpha=1;requestAnimationFrame(anim)})(t0);
}
function progress(){
 if(!mask)return 0;
 const d=fctx.getImageData(0,0,W,H).data;let colored=0,total=0;
 for(let y=0;y<H;y+=4)for(let x=0;x<W;x+=4){const i=y*W+x;if(mask[i])continue;total++;
  const o=i*4;if(d[o]<242||d[o+1]<242||d[o+2]<242)colored++}
 return total?colored/total:0;
}
function updateProgress(){const p=progress();$("progTxt").textContent=Math.round(p*100)+"%";
 $("goalBar").style.width=(p*100)+"%";return p}
function updateHud(){
 $("hudCoins").textContent=save.coins;
 $("hudDone").textContent=save.finished.length+"/"+PAGES.length;
 $("hudStreak").textContent=save.streak;
 const ready=save.chests>0;$("chestBadge").style.display=ready?"flex":"none";
 $("chestBadge").textContent=save.chests;
 $("goalTxt").textContent=T.goal.replace("{n}",save.finished.length);
 updateProgress();
}
function checkAchv(){
 for(const[key,fn]of ACHV)if(!save.achv.includes(key)&&fn(save)){save.achv.push(key);save.coins+=50;banner("🏆 "+T[key]);beep("celebrate")}
 persist();updateHud();
}
let bannerTimer=null;
function banner(txt){const b=$("banner");b.textContent=txt;b.style.opacity=1;
 clearTimeout(bannerTimer);bannerTimer=setTimeout(()=>b.style.opacity=0,1900)}
function confetti(){
 const stage=$("stage"),cols=["#ff477e","#ffb703","#48cae4","#06d6a0","#b5179e","#ffd94d"];
 for(let i=0;i<46;i++){const s=document.createElement("span");s.className="confetti";
  s.style.left=Math.random()*100+"%";s.style.background=cols[i%cols.length];
  s.style.width=s.style.height=(7+Math.random()*8)+"px";
  s.style.borderRadius=Math.random()>.5?"50%":"3px";
  s.style.animationDuration=(1.4+Math.random()*1.4)+"s";stage.appendChild(s);
  setTimeout(()=>s.remove(),3200)}
}
function finishCheck(){
 const p=updateProgress();
 if(p>=0.95&&!save.finished.includes(curPage)){
  save.finished.push(curPage);save.coins+=100;
  if(save.finished.length%3===0)save.chests++;
  let extra="";
  if(curPage===dailyPage()&&save.lastDaily!==todayStr()){
   save.lastDaily=todayStr();save.dailyDone++;save.chests++;extra=" "+T.dailyDone}
  persist();confetti();beep("celebrate");checkAchv();updateHud();
  showResult(T.masterpiece,T.finishedText+extra);
 }else if(p>=0.95){banner("⭐ "+T.alreadyDone)}
 else banner("🎨 "+Math.round(p*100)+"% — "+T.keepColoring);
}
/* ---------- palette ---------- */
function buildPalette(){
 const bar=$("palette");bar.innerHTML="";
 const mk=(cls,bg,on)=>{
  const b=document.createElement("button");b.className="swatch"+(cls?" "+cls:"");
  b.style.background=bg;b.onclick=()=>{on();beep("click");
   bar.querySelectorAll(".swatch").forEach(s=>s.classList.remove("sel"));b.classList.add("sel")};
  bar.appendChild(b);return b};
 for(const c of COLORS)mk("",c,()=>tool={type:"color",value:c});
 const lockBtn=(label,cost,key,items,render)=>{
  if(save.packs[key]){for(const it of items)render(it)}
  else{const b=mk("pack-lock","linear-gradient(135deg,#7209b7,#f72585)",()=>{
    if(save.coins>=cost){save.coins-=cost;save.packs[key]=true;persist();beep("celebrate");
     banner("✨ "+label);buildPalette();checkAchv();updateHud()}
    else banner("🪙 "+T.needCoins.replace("{n}",cost))});
   b.textContent="🔒"+cost;b.title=label}};
 lockBtn(T.gradientPack,300,"gradient",GRADIENTS,g=>
  mk("",`linear-gradient(180deg,${g[0]},${g[1]})`,()=>tool={type:"gradient",value:g}));
 lockBtn(T.glitterPack,500,"glitter",GLITTERS,g=>
  mk("glitter",g,()=>tool={type:"glitter",value:g}));
 const first=bar.children[3];if(first)first.classList.add("sel");
}
/* ---------- overlays / panels ---------- */
function hideOverlays(){document.querySelectorAll(".overlay").forEach(o=>o.classList.add("hidden"))}
function showOv(id){hideOverlays();$(id).classList.remove("hidden")}
function showResult(title,text){
 $("resTitle").textContent=title;$("resText").textContent=text;
 $("resStars").textContent="⭐⭐⭐";showOv("resultOv");
}
function panel(title,build){
 $("panelTitle").textContent=title;const body=$("panelBody");body.innerHTML="";
 build(body);showOv("panelOv");
}
function row(body,img,title,sub,btnTxt,onBtn,disabled){
 const d=document.createElement("div");d.className="row-item";
 d.innerHTML=(img?`<img src="${img}" alt="">`:"")+`<div class="grow"><b></b><small></small></div>`;
 d.querySelector("b").textContent=title;d.querySelector("small").textContent=sub||"";
 if(btnTxt){const b=document.createElement("button");b.className="buy-btn";b.textContent=btnTxt;
  b.disabled=!!disabled;b.onclick=onBtn;d.appendChild(b)}
 body.appendChild(d);return d;
}
const ICON=n=>MEDIA+"icon-"+n+".png";
function pagesPanel(){
 panel("🎨 "+T.pages,body=>{
  const grid=document.createElement("div");grid.className="page-grid";body.appendChild(grid);
  PAGES.forEach((slug,i)=>{
   const locked=LOCKED[i]&&!save.unlocked.includes(i);
   const card=document.createElement("button");card.className="page-card";
   card.innerHTML=`<img src="${MEDIA}page-${slug}.webp" alt="" loading="lazy"><span></span>`+
    (save.finished.includes(i)?'<em class="done-badge">⭐</em>':"")+
    (i===dailyPage()?'<em class="daily-badge">📅</em>':"")+
    (locked?`<em class="lock-badge">🔒 ${LOCKED[i]}</em>`:"");
   card.querySelector("span").textContent=T["p"+i];
   card.onclick=()=>{
    if(locked){
     if(save.coins>=LOCKED[i]){save.coins-=LOCKED[i];save.unlocked.push(i);persist();
      beep("celebrate");banner("🔓 "+T["p"+i]);updateHud();pagesPanel()}
     else banner("🪙 "+T.needCoins.replace("{n}",LOCKED[i]));
     return}
    hideOverlays();loadPage(i,true);beep("pop")};
   grid.appendChild(card);
  });
 });
}
function galleryPanel(){
 panel("🖼️ "+T.gallery,body=>{
  const done=PAGES.map((s,i)=>i).filter(i=>(save.ops[i]||[]).length>0);
  if(!done.length){const p=document.createElement("p");p.textContent=T.galleryEmpty;body.appendChild(p);return}
  const grid=document.createElement("div");grid.className="page-grid";body.appendChild(grid);
  for(const i of done){
   const card=document.createElement("button");card.className="page-card";
   const cv=document.createElement("canvas");cv.width=240;cv.height=320;
   card.appendChild(cv);
   const sp=document.createElement("span");sp.textContent=T["p"+i]+(save.finished.includes(i)?" ⭐":"");
   card.appendChild(sp);grid.appendChild(card);
   renderThumb(i,cv);
   card.onclick=()=>{hideOverlays();loadPage(i,true);beep("pop")};
  }
 });
}
function renderThumb(idx,cv){
 const img=new Image();img.crossOrigin="anonymous";
 img.onload=()=>{
  const tmp=document.createElement("canvas");tmp.width=W;tmp.height=H;
  const tc=tmp.getContext("2d",{willReadFrequently:true});
  tc.drawImage(img,0,0,W,H);
  const d=tc.getImageData(0,0,W,H).data;
  const m=new Uint8Array(W*H);
  for(let i=0;i<W*H;i++)if(d[i*4+3]>110)m[i]=1;
  const src=m.slice();
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(src[i])continue;
   if((x>0&&src[i-1])||(x<W-1&&src[i+1])||(y>0&&src[i-W])||(y<H-1&&src[i+W]))m[i]=2}
  const savedMask=mask,savedCtx=fctx;
  // replay ops on tmp fill
  const fill=document.createElement("canvas");fill.width=W;fill.height=H;
  const fc=fill.getContext("2d",{willReadFrequently:true});
  fc.fillStyle="#fff";fc.fillRect(0,0,W,H);
  mask=m;
  const realFill=fillCv;
  // temporarily swap globals used by flood
  floodOn(fc,save.ops[idx]||[]);
  mask=savedMask;
  const c=cv.getContext("2d");c.drawImage(fill,0,0,cv.width,cv.height);
  c.drawImage(img,0,0,cv.width,cv.height);
 };
 img.src=MEDIA+"page-"+PAGES[idx]+".webp";
}
function floodOn(ctx,opList){
 // minimal flood replay on arbitrary ctx using current global mask
 for(const op of opList){
  let sx=op.x,sy=op.y;if(mask[sy*W+sx])continue;
  const img=ctx.getImageData(0,0,W,H),data=img.data;
  const seen=new Uint8Array(W*H),stack=[sy*W+sx],region=[];seen[sy*W+sx]=1;
  let minY=sy,maxY=sy;
  while(stack.length){const i=stack.pop();region.push(i);
   const x=i%W,y=(i/W)|0;if(y<minY)minY=y;if(y>maxY)maxY=y;
   if(x>0&&!seen[i-1]&&!mask[i-1]){seen[i-1]=1;stack.push(i-1)}
   if(x<W-1&&!seen[i+1]&&!mask[i+1]){seen[i+1]=1;stack.push(i+1)}
   if(y>0&&!seen[i-W]&&!mask[i-W]){seen[i-W]=1;stack.push(i-W)}
   if(y<H-1&&!seen[i+W]&&!mask[i+W]){seen[i+W]=1;stack.push(i+W)}}
  const span=Math.max(1,maxY-minY);
  let c1,c2;if(op.t==="gradient"){c1=hexRgb(op.v[0]);c2=hexRgb(op.v[1])}else{c1=hexRgb(op.v);c2=c1}
  for(const i of region){const y=(i/W)|0,t=(y-minY)/span,o=i*4;
   data[o]=c1[0]+(c2[0]-c1[0])*t;data[o+1]=c1[1]+(c2[1]-c1[1])*t;data[o+2]=c1[2]+(c2[2]-c1[2])*t;data[o+3]=255}
  ctx.putImageData(img,0,0);
 }
}
function giftsPanel(){
 panel("🎁 "+T.gifts,body=>{
  const today=todayStr(),claimed=save.lastGift===today;
  row(body,ICON("chest"),T.dailyGift,T.streakDays.replace("{n}",save.streak),
   claimed?T.comeTomorrow:T.claim,()=>{
    const y=new Date(Date.now()-864e5);
    const yStr=y.getFullYear()+"-"+(y.getMonth()+1)+"-"+y.getDate();
    save.streak=(save.lastGift===yStr)?save.streak+1:1;
    save.lastGift=today;const reward=50+Math.min(6,save.streak-1)*25;
    save.coins+=reward;persist();beep("celebrate");confetti();
    banner("🪙 +"+reward);checkAchv();updateHud();giftsPanel()},claimed);
  const cal=document.createElement("div");cal.className="cal";
  const now=new Date(),dim=new Date(now.getFullYear(),now.getMonth()+1,0).getDate();
  for(let d=1;d<=dim;d++){const c=document.createElement("div");c.textContent=d;
   if(d===now.getDate())c.className="today";cal.appendChild(c)}
  body.appendChild(cal);
  row(body,ICON("star"),T.starChest,
   save.chests?T.chestReady.replace("{n}",save.chests):T.chestHint,
   save.chests?T.claim:T.locked,()=>{
    save.chests--;const reward=120+((Math.random()*80)|0);save.coins+=reward;
    persist();beep("celebrate");confetti();banner("🪙 +"+reward);updateHud();giftsPanel()},
   !save.chests);
 });
}
function achvPanel(){
 panel("🏆 "+T.achv,body=>{
  for(const[key]of ACHV){const got=save.achv.includes(key);
   row(body,ICON("trophy"),T[key],got?T.unlocked:T.lockedAchv,null,null)}
 });
}
function menuPanel(){
 $("menuBest").textContent="⭐ "+save.finished.length+"/"+PAGES.length+" · 🪙 "+save.coins;
 showOv("menuOv");
}
/* ---------- input: tap fill, pinch zoom, pan ---------- */
function applyZoom(){$("zoomWrap").style.transform=`translate(${panX}px,${panY}px) scale(${zoom})`}
const pointers=new Map();let downAt=0,downPos=null,moved=false,lastTap=0,pinchDist=0;
const board=$("boardWrap");
board.addEventListener("pointerdown",e=>{
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 board.setPointerCapture(e.pointerId);
 if(pointers.size===1){downAt=performance.now();downPos={x:e.clientX,y:e.clientY};moved=false}
 if(pointers.size===2){const p=[...pointers.values()];
  pinchDist=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)}
});
board.addEventListener("pointermove",e=>{
 if(!pointers.has(e.pointerId))return;
 const prev=pointers.get(e.pointerId);
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pointers.size===2){
  const p=[...pointers.values()],d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);
  if(pinchDist>0){zoom=Math.max(1,Math.min(4,zoom*d/pinchDist));applyZoom()}
  pinchDist=d;moved=true;return}
 if(downPos&&Math.hypot(e.clientX-downPos.x,e.clientY-downPos.y)>9)moved=true;
 if(moved&&zoom>1){panX+=e.clientX-prev.x;panY+=e.clientY-prev.y;applyZoom()}
});
board.addEventListener("pointerup",e=>{
 pointers.delete(e.pointerId);
 if(moved||!imgReady)return;
 const now=performance.now();
 if(now-lastTap<320){ // double tap zoom toggle
  zoom=zoom>1?1:2.2;if(zoom===1){panX=panY=0}applyZoom();lastTap=0;return}
 lastTap=now;
 const r=board.getBoundingClientRect();
 const cx=(e.clientX-r.left-panX)/zoom,cy=(e.clientY-r.top-panY)/zoom;
 const x=Math.round(cx/r.width*W),y=Math.round(cy/r.height*H);
 if(x<0||y<0||x>=W||y>=H)return;
 const n=flood(x,y,tool.type,tool.value,false);
 if(n>0){
  ops.push({x,y,t:tool.type,v:tool.value});redoStack=[];
  save.ops[curPage]=ops;save.totalFills++;persist();
  beep("pop");if(navigator.vibrate)navigator.vibrate(12);
  updateProgress();checkAchv();
 }
});
board.addEventListener("pointercancel",e=>pointers.delete(e.pointerId));
/* ---------- wiring ---------- */
document.querySelectorAll("[data-t]").forEach(el=>{const k=el.getAttribute("data-t");if(T[k])el.textContent=T[k]});
$("pagesBtn").onclick=()=>{beep("click");pagesPanel()};
$("galleryBtn").onclick=()=>{beep("click");galleryPanel()};
$("giftsBtn").onclick=()=>{beep("click");giftsPanel()};
$("achvBtn").onclick=()=>{beep("click");achvPanel()};
$("menuBtn").onclick=()=>{beep("click");menuPanel()};
$("panelClose").onclick=()=>{beep("click");hideOverlays()};
$("playBtn").onclick=()=>{hideOverlays();beep("pop");startMusic();
 try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}};
$("dailyBtn").onclick=()=>{hideOverlays();loadPage(dailyPage(),true);banner("📅 "+T.dailyPage);beep("pop")};
$("pagesBtn2").onclick=()=>pagesPanel();
$("galleryBtn2").onclick=()=>galleryPanel();
$("resNext").onclick=()=>{hideOverlays();
 const next=PAGES.findIndex((s,i)=>!save.finished.includes(i)&&!(LOCKED[i]&&!save.unlocked.includes(i)));
 loadPage(next>=0?next:(curPage+1)%PAGES.length,true)};
$("resMenu").onclick=()=>menuPanel();
$("undoBtn").onclick=()=>{if(!ops.length)return;redoStack.push(ops.pop());
 save.ops[curPage]=ops;persist();replay();beep("click")};
$("redoBtn").onclick=()=>{if(!redoStack.length)return;ops.push(redoStack.pop());
 save.ops[curPage]=ops;persist();replay();beep("click")};
$("clearBtn").onclick=()=>{ops=[];redoStack=[];save.ops[curPage]=[];
 save.finished=save.finished.filter(i=>i!==curPage);persist();replay();updateHud();beep("click")};
$("zoomBtn").onclick=()=>{zoom=zoom>1?1:2.2;if(zoom===1){panX=panY=0}applyZoom();beep("click")};
$("saveBtn").onclick=()=>{
 const out=document.createElement("canvas");out.width=W;out.height=H;
 const c=out.getContext("2d");c.drawImage(fillCv,0,0);c.drawImage(lineCv,0,0);
 const a=document.createElement("a");a.download="coloring-"+PAGES[curPage]+".png";
 a.href=out.toDataURL("image/png");a.click();beep("celebrate");banner("💾 "+T.savedArt)};
$("finishBtn").onclick=()=>finishCheck();
$("soundBtn").onclick=()=>{save.sound=!save.sound;persist();
 $("soundBtn").textContent=save.sound?"🔊":"🔇";
 if(save.sound)startMusic();else stopMusic()};
$("fsBtn").onclick=()=>{try{
 if(document.fullscreenElement)document.exitFullscreen();
 else document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}};
$("backBtn").addEventListener("click",e=>{if(document.fullscreenElement){e.preventDefault();
 document.exitFullscreen().then(()=>location.href=$("backBtn").href).catch(()=>location.href=$("backBtn").href)}});
$("soundBtn").textContent=save.sound?"🔊":"🔇";
$("dailyBtn").textContent="📅 "+T.dailyPage;
$("playBtn").textContent="▶ "+T.play;
$("pagesBtn2").textContent="🎨 "+T.pages;
$("galleryBtn2").textContent="🖼️ "+T.gallery;
$("resNext").textContent=T.nextPage;
$("resMenu").textContent=T.menu;
$("panelClose").textContent=T.close;
buildPalette();
loadPage(curPage,true);
updateHud();
/* splash */
setTimeout(()=>{const s=$("splash");if(s)s.style.display="none";menuPanel()},1900);
$("splash").onclick=()=>{$("splash").style.display="none";menuPanel();startMusic()};
