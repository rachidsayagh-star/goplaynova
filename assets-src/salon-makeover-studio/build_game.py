#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import json, os, html
from i18n import LANGS, DIR, PATH, UI, NAMES
from seo import SEO

ROOT = os.path.expanduser('~/workspace/salon-makeover-build')
IMG = 'https://pub-4fb020d95d7547a49f4fcc62f6c7b1ce.r2.dev/assets/images/salon-makeover-studio/'
AUD = 'https://pub-4fb020d95d7547a49f4fcc62f6c7b1ce.r2.dev/assets/audio/salon-makeover-studio/'
SITE = 'https://goplaynova.com/'
GA = 'G-JJ5V0YMNY5'

CSS = r'''
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
body{margin:0;font-family:'Segoe UI',system-ui,-apple-system,Roboto,'Noto Sans Arabic',sans-serif;background:linear-gradient(160deg,#3b1145,#7b1e5e 55%,#c2185b);color:#fff}
#wrap{display:flex;flex-direction:column;align-items:center}
#frame{position:relative;width:min(100vw,calc(100dvh*9/16));height:min(100dvh,calc(100vw*16/9));overflow:hidden;background:#f8bbd0;box-shadow:0 0 40px rgba(0,0,0,.5)}
.screen{position:absolute;inset:0;display:none;flex-direction:column}
.screen.on{display:flex}
.bgimg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.hud{position:relative;z-index:30;display:flex;align-items:center;gap:6px;padding:8px 8px 0}
.capsule{display:flex;align-items:center;gap:4px;background:rgba(59,17,69,.72);border:2px solid rgba(255,255,255,.65);border-radius:999px;padding:3px 10px 3px 4px;font-weight:800;font-size:14px;min-height:32px}
[dir=rtl] .capsule{padding:3px 4px 3px 10px}
.capsule img{width:24px;height:24px;object-fit:contain}
.iconbtn{width:38px;height:38px;border-radius:50%;border:2px solid rgba(255,255,255,.8);background:rgba(59,17,69,.72);color:#fff;font-size:18px;font-weight:900;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;flex:none}
.spacer{flex:1}
#splash{align-items:center;justify-content:center;background:linear-gradient(170deg,#f8bbd0,#f48fb1 60%,#ba68c8);z-index:60}
#splash img.logo{width:46%;max-width:230px;filter:drop-shadow(0 8px 16px rgba(0,0,0,.3));animation:bob 1.2s ease-in-out infinite alternate}
@keyframes bob{from{transform:translateY(0) rotate(-2deg)}to{transform:translateY(-12px) rotate(2deg)}}
#splash h1{font-size:34px;margin:10px 16px 4px;text-align:center;color:#fff;text-shadow:0 3px 0 #ad1457,0 6px 14px rgba(0,0,0,.35);line-height:1.15}
#splash .bar{width:62%;height:12px;border-radius:99px;background:rgba(255,255,255,.55);overflow:hidden;margin-top:16px}
#splash .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffd740,#ff4081);border-radius:99px;animation:load 1.5s ease forwards}
@keyframes load{to{width:100%}}
.menuTitle{position:relative;z-index:5;text-align:center;margin:6px 12px 0;font-size:clamp(30px,9vw,44px);line-height:1.08;color:#fff;text-shadow:0 3px 0 #ad1457,0 7px 16px rgba(0,0,0,.45)}
.menuTitle span{color:#ffd740}
.modelBox.menuModel{height:auto;position:absolute;z-index:2;bottom:34%;inset-inline-end:-4%;width:58%;height:auto;pointer-events:none;filter:drop-shadow(0 6px 18px rgba(0,0,0,.35))}
.menuBtns{position:relative;z-index:6;margin-top:auto;padding:10px 12px calc(12px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:8px;width:100%}
.menuGrid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.menuGrid .bigbtn{font-size:15.5px;padding:8px 10px;border-radius:15px}
.menuGrid .bigbtn img{width:27px;height:27px}
.bigbtn{display:flex;align-items:center;gap:10px;border:3px solid #fff;border-radius:18px;padding:10px 14px;font-size:18px;font-weight:900;color:#fff;cursor:pointer;background:linear-gradient(180deg,#ff5c9e,#d81b60);box-shadow:0 5px 0 #880e4f,0 10px 18px rgba(0,0,0,.35);text-align:start;font-family:inherit}
.bigbtn:active{transform:translateY(3px);box-shadow:0 2px 0 #880e4f}
.bigbtn img{width:34px;height:34px;object-fit:contain;flex:none}
.bigbtn.alt{background:linear-gradient(180deg,#ab47bc,#6a1b9a);box-shadow:0 5px 0 #4a148c,0 10px 18px rgba(0,0,0,.35)}
.bigbtn small{display:block;font-size:12px;font-weight:700;opacity:.92}
.chestBanner{position:relative;z-index:6;margin:8px 12px 0;width:calc(100% - 24px);display:none;align-items:center;gap:8px;background:linear-gradient(180deg,#ffd740,#fb8c00);color:#4e2600;border:3px solid #fff;border-radius:16px;padding:7px 12px;font-weight:900;cursor:pointer;font-family:inherit;font-size:15px}
.chestBanner img{width:36px;height:36px;object-fit:contain}
.reqCard{position:relative;z-index:20;margin:8px 10px 0;background:rgba(255,255,255,.94);color:#4a1140;border-radius:18px;padding:8px 12px;box-shadow:0 6px 16px rgba(0,0,0,.28);border:3px solid #f48fb1}
.reqCard b{font-size:17px}
.reqCard .sub{font-size:13px;font-weight:700;color:#8e2a63}
.hints{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.hint{display:flex;align-items:center;gap:5px;background:#fce4ec;border:2px solid #f8bbd0;border-radius:999px;padding:2px 9px 2px 3px;font-size:12px;font-weight:800}
[dir=rtl] .hint{padding:2px 3px 2px 9px}
.hint img{width:22px;height:22px;object-fit:contain}
.stage{position:relative;z-index:10;flex:1;display:flex;align-items:flex-end;justify-content:center;min-height:0}
.modelBox{position:relative;height:100%;aspect-ratio:1;max-width:96%}
.modelBox>img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none}
.modelBox img.accBow{inset:auto;left:39%;top:75%;width:22%;height:auto}
.modelBox img.accStar{inset:auto;left:60%;top:13%;width:15%;height:auto;transform:rotate(14deg)}
.nailBadge{position:absolute;z-index:15;bottom:6px;inset-inline-start:8px;background:rgba(255,255,255,.92);border:2px solid #f48fb1;border-radius:14px;padding:3px 8px;display:flex;align-items:center;gap:5px;color:#4a1140;font-size:12px;font-weight:900}
.nailBadge img{width:26px;height:26px;object-fit:contain}
.doneBtn{position:absolute;z-index:25;bottom:8px;inset-inline-end:10px;border:3px solid #fff;border-radius:999px;padding:12px 20px;font-size:17px;font-weight:900;color:#fff;background:linear-gradient(180deg,#66bb6a,#2e7d32);box-shadow:0 5px 0 #1b5e20,0 10px 18px rgba(0,0,0,.35);cursor:pointer;font-family:inherit}
.doneBtn:active{transform:translateY(3px)}
.panel{position:relative;z-index:20;background:rgba(59,17,69,.88);border-top:3px solid rgba(255,255,255,.55);padding:7px 8px 5px}
.panelLabel{font-size:13px;font-weight:900;letter-spacing:.4px;margin:0 2px 5px;color:#ffd1e8}
.optRow{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 7px;scrollbar-width:none}
.optRow::-webkit-scrollbar{display:none}
.opt{flex:none;width:76px;border:3px solid rgba(255,255,255,.35);border-radius:16px;background:rgba(255,255,255,.14);color:#fff;cursor:pointer;padding:4px 3px 5px;font-family:inherit;position:relative}
.opt.sel{border-color:#ffd740;background:rgba(255,215,64,.28);box-shadow:0 0 0 2px #ff8f00}
.opt .thumb{position:relative;height:50px;border-radius:11px;overflow:hidden;background:linear-gradient(180deg,#fde7f1,#f8bbd0)}
.opt .thumb img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:top}
.opt .thumb img.contain{object-fit:contain;padding:5px}
.opt .nm{display:block;font-size:10.5px;font-weight:800;line-height:1.15;margin-top:4px;min-height:24px}
.opt .price{position:absolute;top:3px;inset-inline-end:3px;background:rgba(59,17,69,.88);border:2px solid #ffd740;color:#ffd740;border-radius:999px;font-size:11px;font-weight:900;padding:1px 7px;display:flex;gap:2px;align-items:center}
.opt .price img{width:14px;height:14px}
.opt.locked .thumb{filter:saturate(.55) brightness(.82)}
.panelMsg{min-height:17px;font-size:12.5px;font-weight:800;color:#ffd740;text-align:center}
.toolBar{position:relative;z-index:21;display:flex;background:rgba(42,8,52,.96);border-top:3px solid rgba(255,255,255,.55);padding:6px 4px calc(6px + env(safe-area-inset-bottom))}
.tool{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;background:none;border:none;color:#e1bee7;font-family:inherit;font-size:12.5px;font-weight:900;cursor:pointer;padding:5px 2px;border-radius:14px;min-width:0}
.tool img{width:36px;height:36px;object-fit:contain}
.tool.on{background:linear-gradient(180deg,#ff5c9e,#c2185b);color:#fff;box-shadow:inset 0 0 0 2px rgba(255,255,255,.7)}
.scroll{position:relative;z-index:5;overflow-y:auto;padding:10px 12px 22px;flex:1}
.sheetTitle{position:relative;z-index:5;text-align:center;font-size:27px;margin:8px 12px 2px;text-shadow:0 3px 0 #ad1457,0 6px 14px rgba(0,0,0,.4)}
.chapHead{display:flex;align-items:center;gap:9px;margin:16px 2px 8px;font-size:17px;font-weight:900;text-shadow:0 2px 6px rgba(0,0,0,.5)}
.chapHead img{width:44px;height:44px;border-radius:12px;object-fit:cover;border:2px solid #fff}
.grid8{display:grid;grid-template-columns:repeat(4,1fr);gap:9px}
.lvl{border:3px solid #fff;border-radius:16px;background:linear-gradient(180deg,rgba(255,255,255,.95),#fce4ec);color:#4a1140;font-family:inherit;font-weight:900;cursor:pointer;padding:8px 2px 6px;box-shadow:0 4px 0 rgba(136,14,79,.75)}
.lvl .num{font-size:19px}
.lvl .who{font-size:11px;color:#8e2a63;display:block}
.lvl .st{font-size:13px;color:#fb8c00;letter-spacing:1px;min-height:17px;display:block}
.lvl.locked{filter:grayscale(.75) brightness(.8)}
.modal{position:absolute;inset:0;z-index:50;display:none;align-items:center;justify-content:center;background:rgba(42,8,52,.62);padding:16px}
.modal.on{display:flex}
.card{background:linear-gradient(180deg,#fff,#fce4ec);color:#4a1140;border-radius:24px;border:4px solid #f48fb1;max-width:100%;width:100%;max-height:96%;overflow-y:auto;padding:13px 15px;text-align:center;box-shadow:0 18px 40px rgba(0,0,0,.45)}
.card h2{margin:2px 0 5px;font-size:23px}
.card p{font-weight:700;line-height:1.5}
.card img.hero{width:150px;height:150px;object-fit:contain}
.starsRow{display:flex;justify-content:center;gap:8px;margin:6px 0}
.starsRow img{width:40px;height:40px;object-fit:contain;filter:grayscale(1) opacity(.35);transform:scale(.8)}
.starsRow img.lit{filter:none;animation:pop .5s ease both}
.starsRow img.lit:nth-child(2){animation-delay:.25s}.starsRow img.lit:nth-child(3){animation-delay:.5s}
@keyframes pop{0%{transform:scale(.3) rotate(-25deg)}70%{transform:scale(1.25) rotate(8deg)}100%{transform:scale(1)}}
.scoreBig{font-size:30px;font-weight:900;color:#c2185b;line-height:1}
.barRow{display:flex;align-items:center;gap:8px;margin:4px 4px;font-size:13px;font-weight:900;text-align:start}
.barRow img{width:26px;height:26px;object-fit:contain;flex:none}
.barRow .lab{width:74px;flex:none}
.barRow .track{flex:1;height:13px;background:#f3c6da;border-radius:99px;overflow:hidden}
.barRow .fill{height:100%;background:linear-gradient(90deg,#ff5c9e,#ffd740);border-radius:99px;transition:width .8s ease}
.cardBtns{display:flex;flex-direction:column;gap:8px;margin-top:12px}
.cardBtns .bigbtn{padding:7px 12px;font-size:15.5px}
.cardBtns .bigbtn{justify-content:center}
.calGrid{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin:10px 0}
.calDay{aspect-ratio:1;border-radius:11px;background:#f8e1ee;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:900;font-size:13px;color:#8e2a63;border:2px solid transparent}
.calDay.done{background:linear-gradient(180deg,#ffd740,#fb8c00);color:#4e2600}
.calDay.today{border-color:#c2185b}
.calDay img{width:18px;height:18px}
.galGrid{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;margin:10px 0}
.galItem{position:relative}
.galItem img{width:100%;border-radius:14px;border:3px solid #f48fb1;display:block}
.galItem button{position:absolute;top:4px;inset-inline-end:4px;width:28px;height:28px;border-radius:50%;border:2px solid #fff;background:#c2185b;color:#fff;font-weight:900;cursor:pointer}
.achRow{display:flex;align-items:center;gap:11px;text-align:start;background:#fff;border:2px solid #f8bbd0;border-radius:16px;padding:9px 11px;margin:8px 0}
.achRow img{width:44px;height:44px;object-fit:contain;flex:none}
.achRow.locked{opacity:.55;filter:grayscale(.7)}
.achRow b{display:block}
.achRow span{font-size:13px;font-weight:700;color:#8e2a63}
.confetti{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:55}
.confetti img{position:absolute;top:-50px;width:30px;height:30px;animation:fall linear forwards}
@keyframes fall{to{transform:translateY(115dvh) rotate(340deg)}}
.dots{display:flex;gap:7px;justify-content:center;margin:10px 0}
.dots i{width:11px;height:11px;border-radius:50%;background:#f3c6da}
.dots i.on{background:#c2185b}
article.seo{max-width:820px;margin:0 auto;padding:34px 20px 46px;color:#fff;line-height:1.75;font-size:17px}
article.seo h1{font-size:31px;line-height:1.3}
article.seo h2{font-size:23px;margin-top:30px;color:#ffd1e8}
article.seo a{color:#ffd740;font-weight:800}
article.seo details{background:rgba(255,255,255,.1);border:2px solid rgba(255,255,255,.3);border-radius:14px;padding:12px 16px;margin:10px 0}
article.seo summary{font-weight:900;cursor:pointer}
.relRow{display:flex;gap:12px;flex-wrap:wrap;margin-top:12px}
.relRow a{background:rgba(255,255,255,.12);border:2px solid rgba(255,255,255,.4);border-radius:14px;padding:10px 16px;text-decoration:none}
@media (max-height:640px){.menuBtns{width:86%}.bigbtn{padding:7px 12px;font-size:16px}.menuTitle{font-size:30px}}
'''

JS_UI = r'''
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const IMG=window.__IMG, AUD=window.__AUD, T=window.__T, NAMES=window.__NAMES, C=SALON_CORE;
const CAT_ICON={hair:'icon-dryer',makeup:'icon-lipstick',nails:'icon-polish',style:'icon-bow',salon:'icon-mirror',acc:'icon-tiara',outfit:'icon-palette'};
let S;
try{S=JSON.parse(localStorage.getItem('salonMakeoverV1'))||null}catch(e){S=null}
if(!S)S={coins:60,stars:{},unlocked:[],daily:{},streak:0,lastDaily:'',chests:[],gallery:[],sound:true,seenHelp:false,free:null,ach:[]};
const save=()=>{try{localStorage.setItem('salonMakeoverV1',JSON.stringify(S))}catch(e){}};
const totalStars=()=>Object.values(S.stars).reduce((a,b)=>a+b,0);
const isUnlocked=(cat,id)=>{const o=C.byId(C[cat],id);return o.cost===0||S.unlocked.includes(cat+':'+id)};
const DEFAULT_LOOK={hair:'blonde-waves',makeup:'pink-glow',nails:'pink',acc:'none',outfit:'rose',salon:'paris'};
let mode='menu', curChallenge=null, look={...DEFAULT_LOOK}, tool='hair', dailyDate='', onboardStep=0;
// audio
const sounds={}; let musicStarted=false;
function snd(name){if(!S.sound)return;try{if(!sounds[name]){sounds[name]=new Audio(AUD+name+'.mp3');if(name==='music'){sounds[name].loop=true;sounds[name].volume=.45}}sounds[name].currentTime=0;sounds[name].play().catch(()=>{})}catch(e){}}
function startMusic(){if(!musicStarted){musicStarted=true;snd('music')}}
document.addEventListener('pointerdown',startMusic,{once:false});
function show(id){$$('.screen').forEach(e=>e.classList.toggle('on',e.id===id));}
function hud(){$$('.coinsVal').forEach(e=>e.textContent=S.coins);$$('.starsVal').forEach(e=>e.textContent=totalStars());$$('.streakVal').forEach(e=>e.textContent=S.streak);
  const ready=[12,36,72,108,144].find(t=>totalStars()>=t&&!S.chests.includes(t));
  const b=$('#chestBanner'); if(b){b.style.display=ready?'flex':'none';b.dataset.tier=ready||'';}
  $('#soundBtn').textContent=S.sound?'♪':'✕';}
function layerHTML(l){
  let h='<img src="'+IMG+'model.webp" alt="">';
  h+='<img src="'+IMG+'outfit-'+l.outfit+'.webp" alt="">';
  if(l.makeup!=='natural')h+='<img src="'+IMG+'makeup-'+l.makeup+'.webp" alt="">';
  if(l.hair!=='slick')h+='<img src="'+IMG+'hair-'+l.hair+'.webp" alt="">';
  if(l.acc==='gold-hoops'||l.acc==='tiara-pearl')h+='<img src="'+IMG+'acc-'+l.acc+'.webp" alt="">';
  if(l.acc==='bow')h+='<img class="accBow" src="'+IMG+'icon-bow.webp" alt="">';
  if(l.acc==='star-pin')h+='<img class="accStar" src="'+IMG+'icon-star.webp" alt="">';
  return h;
}
function renderModel(){
  $('#salonBg').src=IMG+'bg-'+look.salon+'.webp';
  $('#modelBox').innerHTML=layerHTML(look);
  const nail=C.byId(C.NAILS,look.nails);
  $('#nailBadgeImg').style.filter='hue-rotate('+nail.hue+'deg)';
  $('#nailBadgeName').textContent=NAMES.nails[C.NAILS.indexOf(nail)];
}
function thumbHTML(cat,id){
  if(cat==='HAIR')return '<img src="'+IMG+'model.webp" alt="">'+(id!=='slick'?'<img src="'+IMG+'hair-'+id+'.webp" alt="">':'');
  if(cat==='MAKEUP')return '<img src="'+IMG+'model.webp" alt="">'+(id!=='natural'?'<img src="'+IMG+'makeup-'+id+'.webp" alt="">':'');
  if(cat==='OUTFIT')return '<img src="'+IMG+'model.webp" alt=""><img src="'+IMG+'outfit-'+id+'.webp" alt="">';
  if(cat==='SALON')return '<img src="'+IMG+'bg-'+id+'.webp" alt="">';
  if(cat==='NAILS'){const n=C.byId(C.NAILS,id);return '<img class="contain" style="filter:hue-rotate('+n.hue+'deg)" src="'+IMG+'icon-polish.webp" alt="">';}
  if(cat==='ACC'){
    if(id==='none')return '<img class="contain" src="'+IMG+'icon-mirror.webp" alt="">';
    if(id==='bow')return '<img class="contain" src="'+IMG+'icon-bow.webp" alt="">';
    if(id==='star-pin')return '<img class="contain" src="'+IMG+'icon-star.webp" alt="">';
    if(id==='tiara-pearl')return '<img class="contain" src="'+IMG+'icon-tiara.webp" alt="">';
    return '<img src="'+IMG+'model.webp" alt=""><img src="'+IMG+'acc-'+id+'.webp" alt="">';
  }
  return '';
}
const TOOL_CATS={hair:['HAIR'],makeup:['MAKEUP'],nails:['NAILS'],style:['ACC','OUTFIT'],salon:['SALON']};
const LOOK_KEY={HAIR:'hair',MAKEUP:'makeup',NAILS:'nails',ACC:'acc',OUTFIT:'outfit',SALON:'salon'};
function renderPanel(){
  const wrap=$('#panelRows');wrap.innerHTML='';
  for(const cat of TOOL_CATS[tool]){
    if(TOOL_CATS[tool].length>1){const lab=document.createElement('div');lab.className='panelLabel';lab.textContent=cat==='ACC'?T.accessories:T.outfit;wrap.appendChild(lab);}
    const row=document.createElement('div');row.className='optRow';
    C[cat].forEach((o,i)=>{
      const key=LOOK_KEY[cat], unlocked=isUnlocked(cat,o.id);
      const b=document.createElement('button');b.className='opt'+(look[key]===o.id?' sel':'')+(unlocked?'':' locked');
      b.innerHTML='<div class="thumb">'+thumbHTML(cat,o.id)+'</div><span class="nm">'+NAMES[key][i]+'</span>'+
        (unlocked?'':'<span class="price"><img src="'+IMG+'icon-coin.webp" alt="">'+o.cost+'</span>');
      b.onclick=()=>choose(cat,o);
      row.appendChild(b);
    });
    wrap.appendChild(row);
  }
  $$('.tool').forEach(t=>t.classList.toggle('on',t.dataset.tool===tool));
}
function panelMsg(m){$('#panelMsg').textContent=m||'';}
function choose(cat,o){
  const key=LOOK_KEY[cat];
  if(!isUnlocked(cat,o.id)){
    if(S.coins>=o.cost){S.coins-=o.cost;S.unlocked.push(cat+':'+o.id);save();snd('unlock');panelMsg(T.unlocked);checkAch();}
    else{snd('click');panelMsg(T.buy+' '+o.cost+' '+T.coins+' — '+T.notEnough);return;}
  }else snd('pop');
  look[key]=o.id;renderModel();renderPanel();hud();
  if(mode==='free'){S.free={...look};save();}
}
function hintChips(target,count){
  const cats=['hair','makeup','nails','acc','outfit','salon'];
  const rot=curChallenge?curChallenge.n%cats.length:0;
  const chosen=[];for(let i=0;i<count;i++)chosen.push(cats[(rot+i*2)%cats.length]);
  return chosen.map(cat=>{
    const arr={hair:C.HAIR,makeup:C.MAKEUP,nails:C.NAILS,acc:C.ACC,outfit:C.OUTFIT,salon:C.SALON}[cat];
    const idx=arr.findIndex(o=>o.id===target[cat]);
    return '<span class="hint"><img src="'+IMG+CAT_ICON[cat]+'.webp" alt="">'+T[cat==='acc'?'accessories':cat]+': '+NAMES[cat][idx]+'</span>';
  }).join('');
}
function openSalon(m,ch){
  mode=m;curChallenge=ch||null;tool='hair';panelMsg('');
  if(m==='free'){look=S.free?{...S.free}:{...DEFAULT_LOOK};
    $('#reqTitle').textContent=T.freeTitle;$('#reqSub').textContent=T.freeSub;$('#hints').innerHTML='';
    $('#doneBtn').textContent=T.photo;
  }else{
    const target=m==='daily'?dailyTargetObj:ch.target;
    const client=m==='daily'?dailyTargetObj.client:ch.client;
    look={...DEFAULT_LOOK,salon:target.salon};
    if(!isUnlocked('SALON',look.salon))look.salon='paris';
    $('#reqTitle').textContent=(m==='daily'?T.dailyTitle+' · ':T.level+' '+(ch.n+1)+' · ')+client;
    $('#reqSub').textContent=client+' '+T.request+(m==='challenge'?' · '+T.chaptersNames[ch.chapter]:'');
    $('#hints').innerHTML=hintChips(target,m==='daily'?2:ch.hints);
    $('#doneBtn').textContent=T.done;
  }
  renderModel();renderPanel();hud();show('salonScreen');
}
let dailyTargetObj=null;
function todayStr(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function confetti(){
  const box=$('#confetti');box.innerHTML='';
  for(let i=0;i<26;i++){const im=document.createElement('img');im.src=IMG+(i%3?'icon-star.webp':'icon-bow.webp');
    im.style.left=Math.random()*96+'%';im.style.animationDuration=(1.6+Math.random()*1.6)+'s';im.style.animationDelay=(Math.random()*.7)+'s';
    im.style.width=(20+Math.random()*22)+'px';box.appendChild(im);}
  setTimeout(()=>box.innerHTML='',4200);
}
function reveal(){
  if(mode==='free'){savePhoto();return;}
  const target=mode==='daily'?dailyTargetObj:curChallenge.target;
  const res=C.scoreLook(look,target);
  let coins=10+res.stars*15+(res.total===100?25:0), gift=0;
  if(mode==='challenge'){
    const prev=S.stars[curChallenge.n]||0;
    if(res.stars>prev)S.stars[curChallenge.n]=res.stars;
    if(prev>0&&res.stars<=prev)coins=Math.min(coins,15);
  }else if(mode==='daily'){
    if(!S.daily[dailyDate]){
      S.daily[dailyDate]=res.stars;
      const y=new Date(Date.now()-864e5);const yStr=y.getFullYear()+'-'+String(y.getMonth()+1).padStart(2,'0')+'-'+String(y.getDate()).padStart(2,'0');
      S.streak=(S.lastDaily===yStr)?S.streak+1:1;S.lastDaily=dailyDate;
      gift=Math.min(30+S.streak*10,100);coins+=gift;
    }else coins=10;
  }
  S.coins+=coins;if(res.total===100&&!S.ach.includes('perfect'))S.ach.push('perfect');save();checkAch();hud();
  snd(res.stars>=2?'win':'sparkle');if(res.stars>=2)confetti();
  $('#resTitle').textContent=res.total===100?T.perfect:(res.stars===3?T.great:res.stars===2?T.good:T.ok);
  $('#resScore').textContent=res.total;
  $$('#resStars img').forEach((im,i)=>{im.classList.remove('lit');void im.offsetWidth;if(i<res.stars)im.classList.add('lit');});
  const rows=[['hair',res.parts.hair],['makeup',res.parts.makeup],['nails',res.parts.nails],['style',res.parts.style],['salon',res.parts.salon]];
  $('#resBars').innerHTML=rows.map(([k,v])=>'<div class="barRow"><img src="'+IMG+CAT_ICON[k]+'.webp" alt=""><span class="lab">'+T[k]+'</span><div class="track"><div class="fill" style="width:'+(v/20*100)+'%"></div></div><span>'+Math.round(v)+'/20</span></div>').join('');
  $('#resCoins').innerHTML=T.earned+' <b>'+coins+'</b> '+T.coins+(gift?' · '+T.gift+' +'+gift:'');
  $('#nextBtn').style.display=(mode==='challenge'&&curChallenge.n<47)?'':'none';
  openModal('resultModal');
}
function loadImg(src){return new Promise((res,rej)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>res(i);i.onerror=rej;i.src=src;});}
async function composePhoto(){
  const cv=document.createElement('canvas');cv.width=720;cv.height=960;const x=cv.getContext('2d');
  const bg=await loadImg(IMG+'bg-'+look.salon+'.webp');
  x.drawImage(bg,0,0,720,720);x.fillStyle='#fce4ec';x.fillRect(0,720,720,240);
  const layers=['model','outfit-'+look.outfit];
  if(look.makeup!=='natural')layers.push('makeup-'+look.makeup);
  if(look.hair!=='slick')layers.push('hair-'+look.hair);
  if(look.acc==='gold-hoops'||look.acc==='tiara-pearl')layers.push('acc-'+look.acc);
  for(const l of layers){const im=await loadImg(IMG+l+'.webp');x.drawImage(im,60,40,600,600);}
  if(look.acc==='bow'){const im=await loadImg(IMG+'icon-bow.webp');x.drawImage(im,294,490,132,132);}
  if(look.acc==='star-pin'){const im=await loadImg(IMG+'icon-star.webp');x.drawImage(im,420,118,90,90);}
  const nail=C.byId(C.NAILS,look.nails);const pol=await loadImg(IMG+'icon-polish.webp');
  try{x.filter='hue-rotate('+nail.hue+'deg)';}catch(e){}
  x.drawImage(pol,36,600,96,96);try{x.filter='none';}catch(e){}
  x.strokeStyle='#f48fb1';x.lineWidth=18;x.strokeRect(9,9,702,942);
  x.fillStyle='#ad1457';x.font='900 44px sans-serif';x.textAlign='center';
  x.fillText('Salon Makeover Studio',360,800);
  x.font='700 30px sans-serif';x.fillStyle='#8e2a63';x.fillText('goplaynova.com',360,852);
  return cv;
}
async function savePhoto(){
  try{const cv=await composePhoto();const a=document.createElement('a');
    a.download='salon-makeover-look.png';a.href=cv.toDataURL('image/png');a.click();snd('sparkle');
    const th=document.createElement('canvas');th.width=240;th.height=320;th.getContext('2d').drawImage(cv,0,0,240,320);
    S.gallery.unshift(th.toDataURL('image/jpeg',.72));S.gallery=S.gallery.slice(0,12);save();checkAch();
  }catch(e){panelMsg('Photo: '+e.message);}
}
function openModal(id){$('#'+id).classList.add('on');}
function closeModal(id){$('#'+id).classList.remove('on');}
function renderChapters(){
  const wrap=$('#chapterList');wrap.innerHTML='';
  for(let c=0;c<6;c++){
    const prevDone=c===0||[0,1,2,3,4,5,6,7].every(i=>(S.stars[(c-1)*8+i]||0)>0);
    const head=document.createElement('div');head.className='chapHead';
    head.innerHTML='<img src="'+IMG+'bg-'+C.CHAPTER_SALON[c]+'.webp" alt="">'+T.chapter+' '+(c+1)+' · '+T.chaptersNames[c];
    wrap.appendChild(head);
    const grid=document.createElement('div');grid.className='grid8';
    for(let i=0;i<8;i++){const ch=C.CHALLENGES[c*8+i];const st=S.stars[ch.n]||0;
      const b=document.createElement('button');b.className='lvl'+(prevDone?'':' locked');
      b.innerHTML='<span class="num">'+(prevDone?(ch.n+1):'🔒')+'</span><span class="who">'+ch.client+'</span><span class="st">'+'★'.repeat(st)+'☆'.repeat(3-st)+'</span>';
      b.onclick=()=>{if(!prevDone){snd('click');alert(T.lockedChapter);return;}snd('pop');openSalon('challenge',ch);};
      grid.appendChild(b);}
    wrap.appendChild(grid);
  }
}
function nextChallenge(){
  for(let c=0;c<6;c++){const prevDone=c===0||[0,1,2,3,4,5,6,7].every(i=>(S.stars[(c-1)*8+i]||0)>0);
    if(!prevDone)break;
    for(let i=0;i<8;i++){const ch=C.CHALLENGES[c*8+i];if(!(S.stars[ch.n]>0))return ch;}}
  return C.CHALLENGES[47];
}
function renderCalendar(){
  const now=new Date(),y=now.getFullYear(),m=now.getMonth();
  const days=new Date(y,m+1,0).getDate(),first=(new Date(y,m,1).getDay()+6)%7;
  let h='';for(let i=0;i<first;i++)h+='<div></div>';
  for(let d=1;d<=days;d++){const ds=y+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0');
    h+='<div class="calDay'+(S.daily[ds]?' done':'')+(ds===todayStr()?' today':'')+'">'+d+(S.daily[ds]?'<img src="'+IMG+'icon-star.webp" alt="">':'')+'</div>';}
  $('#calGrid').innerHTML=h;
  $('#dailyState').textContent=S.daily[todayStr()]?T.dailyDone:'';
}
const ACH_ICONS=['icon-mirror','icon-star','icon-star','icon-tiara','icon-perfume','icon-calendar','icon-gift','icon-palette','icon-camera','icon-chest'];
function achDone(i){
  const done=Object.keys(S.stars).length;
  return [done>=1,totalStars()>=12,totalStars()>=48,totalStars()>=120,S.ach.includes('perfect'),
    S.streak>=3,S.streak>=7,S.unlocked.length>=10,S.gallery.length>=5,done>=48][i];
}
function checkAch(){const before=S.ach.length;
  T.ach.forEach((a,i)=>{if(achDone(i)&&!S.ach.includes('a'+i))S.ach.push('a'+i);});
  if(S.ach.length>before){save();}}
function renderAch(){
  $('#achList').innerHTML=T.ach.map((a,i)=>'<div class="achRow'+(achDone(i)?'':' locked')+'"><img src="'+IMG+ACH_ICONS[i]+'.webp" alt=""><div><b>'+a[0]+'</b><span>'+a[1]+'</span></div></div>').join('');
}
function renderGallery(){
  $('#galGrid').innerHTML=S.gallery.length?S.gallery.map((g,i)=>'<div class="galItem"><img src="'+g+'" alt=""><button data-i="'+i+'">✕</button></div>').join(''):'<p>'+T.galleryEmpty+'</p>';
  $$('#galGrid button').forEach(b=>b.onclick=()=>{S.gallery.splice(+b.dataset.i,1);save();renderGallery();});
}
function showOnboard(step){
  onboardStep=step;const [title,text]=T.onboarding[step];
  $('#obTitle').textContent=title;$('#obText').textContent=text;
  $('#obImg').src=IMG+['icon-dryer','icon-mirror','icon-chest'][step]+'.webp';
  $('#obDots').innerHTML=T.onboarding.map((_,i)=>'<i class="'+(i===step?'on':'')+'"></i>').join('');
  $('#obNext').textContent=step===2?T.start:T.next;
  openModal('onboardModal');
}
// wire up
window.addEventListener('DOMContentLoaded',()=>{
  hud();show('splash');
  $('#menuModel').innerHTML=layerHTML({hair:'blonde-waves',makeup:'glam-red',acc:'tiara-pearl',outfit:'rose',nails:'pink',salon:'paris'});
  setTimeout(()=>{show('menuScreen');if(!S.seenHelp)showOnboard(0);},1650);
  $('#playBtn').onclick=()=>{snd('pop');openSalon('challenge',nextChallenge());};
  $('#chaptersBtn').onclick=()=>{snd('click');renderChapters();show('chaptersScreen');};
  $('#dailyBtn').onclick=()=>{snd('click');dailyDate=todayStr();dailyTargetObj=C.dailyTarget(dailyDate);renderCalendar();openModal('dailyModal');};
  $('#dailyStart').onclick=()=>{closeModal('dailyModal');openSalon('daily');};
  $('#freeBtn').onclick=()=>{snd('pop');openSalon('free');};
  $('#galleryBtn').onclick=()=>{snd('click');renderGallery();openModal('galleryModal');};
  $('#achBtn').onclick=()=>{snd('click');renderAch();openModal('achModal');};
  $('#helpBtn').onclick=()=>{snd('click');showOnboard(0);};
  $('#chestBanner').onclick=e=>{const tier=+e.currentTarget.dataset.tier;if(!tier)return;
    S.chests.push(tier);S.coins+=tier*4;save();snd('unlock');confetti();hud();};
  $$('.tool').forEach(t=>t.onclick=()=>{tool=t.dataset.tool;snd('click');panelMsg('');renderPanel();});
  $('#doneBtn').onclick=reveal;
  $('#salonBack').onclick=()=>{snd('click');show('menuScreen');hud();};
  $('#chaptersBack').onclick=()=>{snd('click');show('menuScreen');hud();};
  $('#nextBtn').onclick=()=>{closeModal('resultModal');const n=curChallenge.n+1;
    const ch=C.CHALLENGES[n];const prevDone=ch.chapter===0||[0,1,2,3,4,5,6,7].every(i=>(S.stars[(ch.chapter-1)*8+i]||0)>0);
    if(prevDone)openSalon('challenge',ch);else{renderChapters();show('chaptersScreen');}};
  $('#replayBtn').onclick=()=>{closeModal('resultModal');openSalon(mode,curChallenge);};
  $('#resMenuBtn').onclick=()=>{closeModal('resultModal');show('menuScreen');hud();};
  $('#resPhotoBtn').onclick=savePhoto;
  $('#obNext').onclick=()=>{snd('pop');if(onboardStep<2)showOnboard(onboardStep+1);
    else{closeModal('onboardModal');S.seenHelp=true;save();}};
  $('#obSkip').onclick=()=>{closeModal('onboardModal');S.seenHelp=true;save();};
  $$('[data-close]').forEach(b=>b.onclick=()=>closeModal(b.dataset.close));
  $('#soundBtn').onclick=()=>{S.sound=!S.sound;save();hud();
    if(!S.sound&&sounds.music)sounds.music.pause();else if(S.sound){musicStarted=false;startMusic();}};
  $('#fsBtn').onclick=()=>{const f=$('#frame');
    if(document.fullscreenElement)document.exitFullscreen();
    else if(f.requestFullscreen)f.requestFullscreen().catch(()=>{});};
});
'''

def hud_html(lang, back_href, with_back=True):
    t = UI[lang]
    back = f'<a class="iconbtn" href="{back_href}" aria-label="{t["back"]}" style="text-decoration:none">‹</a>' if with_back else ''
    return f'''<div class="hud">{back}
      <span class="capsule"><img src="{IMG}icon-coin.webp" alt=""><span class="coinsVal">0</span></span>
      <span class="capsule"><img src="{IMG}icon-star.webp" alt=""><span class="starsVal">0</span></span>
      <span class="capsule"><img src="{IMG}icon-calendar.webp" alt=""><span class="streakVal">0</span></span>
      <span class="spacer"></span>
      <button class="iconbtn" id="soundBtn" aria-label="{t['sound']}">♪</button>
      <button class="iconbtn" id="fsBtn" aria-label="Fullscreen">⛶</button></div>'''

def page(lang):
    t, s = UI[lang], SEO[lang]
    canon = SITE + PATH[lang]
    hreflang = '\n'.join(f'<link rel="alternate" hreflang="{l}" href="{SITE}{PATH[l]}">' for l in LANGS)
    hreflang += f'\n<link rel="alternate" hreflang="x-default" href="{SITE}{PATH["en"]}">'
    back_href = '../../' 
    related = [('fashion-studio', 'Fashion Studio'), ('coloring-book-studio', 'Coloring Book Studio'), ('jewel-quest', 'Jewel Quest')]
    ld = {
        "@context": "https://schema.org", "@type": "VideoGame", "name": "Salon Makeover Studio",
        "url": canon, "image": IMG + 'thumbnail.webp', "description": s['desc'],
        "genre": ["Girls", "Makeover", "Simulation"], "gamePlatform": ["Web Browser", "Mobile"],
        "applicationCategory": "Game", "operatingSystem": "Any", "inLanguage": lang,
        "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
        "publisher": {"@type": "Organization", "name": "GoPlayNova", "url": SITE}}
    faq_ld = {"@context": "https://schema.org", "@type": "FAQPage",
              "mainEntity": [{"@type": "Question", "name": q,
                              "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in s['faq']]}
    core_js = open(os.path.join(ROOT, 'core.js')).read()
    tools = ''.join(
        f'<button class="tool" data-tool="{k}"><img src="{IMG}icon-{ic}.webp" alt="">{t[k]}</button>'
        for k, ic in [('hair', 'dryer'), ('makeup', 'lipstick'), ('nails', 'polish'), ('style', 'bow'), ('salon', 'mirror')])
    intro = '\n'.join(f'<p>{html.escape(p)}</p>' for p in s['intro'])
    how = '\n'.join(f'<li>{html.escape(p)}</li>' for p in s['how'])
    faq = '\n'.join(f'<details><summary>{html.escape(q)}</summary><p>{html.escape(a)}</p></details>' for q, a in s['faq'])
    rel = ''.join(f'<a href="../{slug}/">{name}</a>' for slug, name in related)
    return f'''<!DOCTYPE html>
<html lang="{lang}" dir="{DIR[lang]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{html.escape(s['title'])}</title>
<meta name="description" content="{html.escape(s['desc'])}">
<meta name="keywords" content="{html.escape(s['keywords'])}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="{canon}">
{hreflang}
<link rel="icon" href="/favicon.ico">
<meta property="og:type" content="website">
<meta property="og:site_name" content="GoPlayNova">
<meta property="og:title" content="{html.escape(s['title'])}">
<meta property="og:description" content="{html.escape(s['desc'])}">
<meta property="og:url" content="{canon}">
<meta property="og:image" content="{IMG}thumbnail.webp">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{html.escape(s['title'])}">
<meta name="twitter:description" content="{html.escape(s['desc'])}">
<meta name="twitter:image" content="{IMG}thumbnail.webp">
<script async src="https://www.googletagmanager.com/gtag/js?id={GA}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){{dataLayer.push(arguments)}}gtag('js',new Date());gtag('config','{GA}');</script>
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<script type="application/ld+json">{json.dumps(faq_ld, ensure_ascii=False)}</script>
<style>{CSS}</style>
</head>
<body>
<div id="wrap">
<div id="frame">
  <section class="screen" id="splash">
    <img class="logo" src="{IMG}icon-dryer.webp" alt="">
    <h1>Salon Makeover<br>Studio</h1>
    <div class="bar"><i></i></div>
  </section>
  <section class="screen" id="menuScreen">
    <img class="bgimg" src="{IMG}bg-paris.webp" alt="">
    {hud_html(lang, back_href)}
    <h1 class="menuTitle">Salon <span>Makeover</span><br>Studio</h1>
    <div class="modelBox menuModel" id="menuModel"></div>
    <button class="chestBanner" id="chestBanner"><img src="{IMG}icon-chest.webp" alt="">{t['chestReady']} {t['claim']}!</button>
    <nav class="menuBtns">
      <button class="bigbtn" id="playBtn"><img src="{IMG}icon-brush.webp" alt=""><span>{t['continue_']}<small>48 · ★ 144</small></span></button>
      <div class="menuGrid">
      <button class="bigbtn alt" id="chaptersBtn"><img src="{IMG}icon-mirror.webp" alt="">{t['chapters']}</button>
      <button class="bigbtn alt" id="dailyBtn"><img src="{IMG}icon-calendar.webp" alt="">{t['daily']}</button>
      <button class="bigbtn alt" id="freeBtn"><img src="{IMG}icon-palette.webp" alt="">{t['freestyle']}</button>
      <button class="bigbtn alt" id="galleryBtn"><img src="{IMG}icon-camera.webp" alt="">{t['gallery']}</button>
      <button class="bigbtn alt" id="achBtn"><img src="{IMG}icon-tiara.webp" alt="">{t['awards']}</button>
      <button class="bigbtn alt" id="helpBtn"><img src="{IMG}icon-gift.webp" alt="">{t['how']}</button>
      </div>
    </nav>
  </section>
  <section class="screen" id="chaptersScreen">
    <img class="bgimg" src="{IMG}bg-royal.webp" alt="">
    <div class="hud"><button class="iconbtn" id="chaptersBack" aria-label="{t['back']}">‹</button>
      <span class="capsule"><img src="{IMG}icon-coin.webp" alt=""><span class="coinsVal">0</span></span>
      <span class="capsule"><img src="{IMG}icon-star.webp" alt=""><span class="starsVal">0</span></span></div>
    <h2 class="sheetTitle">{t['chapters']}</h2>
    <div class="scroll" id="chapterList"></div>
  </section>
  <section class="screen" id="salonScreen">
    <img class="bgimg" id="salonBg" src="{IMG}bg-paris.webp" alt="">
    <div class="hud"><button class="iconbtn" id="salonBack" aria-label="{t['back']}">‹</button>
      <span class="capsule"><img src="{IMG}icon-coin.webp" alt=""><span class="coinsVal">0</span></span>
      <span class="capsule"><img src="{IMG}icon-star.webp" alt=""><span class="starsVal">0</span></span>
      <span class="spacer"></span></div>
    <div class="reqCard"><b id="reqTitle"></b><div class="sub" id="reqSub"></div><div class="hints" id="hints"></div></div>
    <div class="stage">
      <div class="modelBox" id="modelBox"></div>
      <div class="nailBadge"><img id="nailBadgeImg" src="{IMG}icon-polish.webp" alt=""><span id="nailBadgeName"></span></div>
      <button class="doneBtn" id="doneBtn">{t['done']}</button>
    </div>
    <div class="panel"><div id="panelRows"></div><div class="panelMsg" id="panelMsg"></div></div>
    <div class="toolBar">{tools}</div>
  </section>
  <div class="modal" id="resultModal"><div class="card">
    <h2 id="resTitle"></h2>
    <div class="starsRow" id="resStars"><img src="{IMG}icon-star.webp" alt=""><img src="{IMG}icon-star.webp" alt=""><img src="{IMG}icon-star.webp" alt=""></div>
    <div class="scoreBig" id="resScore">0</div><p>{t['score']}</p>
    <div id="resBars"></div><p id="resCoins"></p>
    <div class="cardBtns">
      <button class="bigbtn" id="nextBtn">{t['next']}</button>
      <button class="bigbtn alt" id="replayBtn">{t['replay']}</button>
      <button class="bigbtn alt" id="resPhotoBtn"><img src="{IMG}icon-camera.webp" alt="">{t['photo']}</button>
      <button class="bigbtn alt" id="resMenuBtn">{t['menu']}</button>
    </div></div></div>
  <div class="modal" id="dailyModal"><div class="card">
    <img class="hero" src="{IMG}icon-calendar.webp" alt=""><h2>{t['dailyTitle']}</h2>
    <p id="dailyState"></p><p><b>{t['calendar']}</b> · {t['streak']}: <span class="streakVal">0</span></p>
    <div class="calGrid" id="calGrid"></div>
    <div class="cardBtns"><button class="bigbtn" id="dailyStart">{t['play']}</button>
    <button class="bigbtn alt" data-close="dailyModal">{t['close']}</button></div></div></div>
  <div class="modal" id="galleryModal"><div class="card">
    <h2>{t['gallery']}</h2><div class="galGrid" id="galGrid"></div>
    <div class="cardBtns"><button class="bigbtn alt" data-close="galleryModal">{t['close']}</button></div></div></div>
  <div class="modal" id="achModal"><div class="card">
    <h2>{t['awards']}</h2><div id="achList"></div>
    <div class="cardBtns"><button class="bigbtn alt" data-close="achModal">{t['close']}</button></div></div></div>
  <div class="modal" id="onboardModal"><div class="card">
    <img class="hero" id="obImg" src="{IMG}icon-dryer.webp" alt=""><h2 id="obTitle"></h2><p id="obText"></p>
    <div class="dots" id="obDots"></div>
    <div class="cardBtns"><button class="bigbtn" id="obNext">{t['next']}</button>
    <button class="bigbtn alt" id="obSkip">{t['skip']}</button></div></div></div>
  <div class="confetti" id="confetti"></div>
</div>
<article class="seo">
  <h1>{html.escape(s['h1'])}</h1>
  {intro}
  <h2>{html.escape(s['how_title'])}</h2>
  <ol>{how}</ol>
  <h2>{html.escape(s['faq_title'])}</h2>
  {faq}
  <h2>{html.escape(s['related'])}</h2>
  <div class="relRow">{rel}</div>
</article>
</div>
<script>window.__IMG={json.dumps(IMG)};window.__AUD={json.dumps(AUD)};
window.__T={json.dumps(t, ensure_ascii=False)};window.__NAMES={json.dumps(NAMES[lang], ensure_ascii=False)};</script>
<script>{core_js}</script>
<script>{JS_UI}</script>
</body>
</html>'''

if __name__ == '__main__':
    out = os.path.join(ROOT, 'game')
    for lang in LANGS:
        d = os.path.join(out, PATH[lang])
        os.makedirs(d, exist_ok=True)
        p = os.path.join(d, 'index.html')
        open(p, 'w', encoding='utf-8').write(page(lang))
        print(lang, p, os.path.getsize(p)//1024, 'KB')
