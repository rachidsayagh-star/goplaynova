/* Nova Drift Trials core: pure logic, shared by browser game and node tests. */
var NDT = (function(){
"use strict";
var W=540,H=640,CX=270,CY=320;
function hashStr(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function rng(seed){var a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
var WORLDS=[
 {grip:1.00,off:0.55,road:36},
 {grip:0.92,off:0.62,road:35},
 {grip:0.78,off:0.70,road:34},
 {grip:0.97,off:0.58,road:33},
 {grip:0.95,off:0.50,road:32},
 {grip:0.90,off:0.52,road:31}
];
var CARS=[
 {sp:1.00,ac:1.00,gr:1.00,ha:1.00,stars:0},
 {sp:1.03,ac:1.06,gr:1.02,ha:1.05,stars:12},
 {sp:1.05,ac:1.10,gr:1.10,ha:1.02,stars:30},
 {sp:1.10,ac:1.04,gr:0.96,ha:1.00,stars:55},
 {sp:1.14,ac:1.12,gr:1.04,ha:1.10,stars:90},
 {sp:1.18,ac:1.16,gr:1.10,ha:1.14,stars:130}
];
var TIRES=[
 {gr:1.00,dr:1.00,sp:1.00,coins:0},
 {gr:1.14,dr:0.94,sp:0.99,coins:300},
 {gr:0.88,dr:1.22,sp:1.01,coins:500},
 {gr:1.05,dr:1.08,sp:1.04,coins:900}
];
var TRAILS=[{stars:0},{stars:20},{stars:45},{stars:75},{stars:110}];
function makeTrack(seed,world,diff){
  var r=rng(seed), wd=WORLDS[world];
  var a1=0.05+0.10*diff*r(), a2=0.04+0.09*diff*r(), a3=0.02+0.06*diff*r();
  var p1=r()*6.283,p2=r()*6.283,p3=r()*6.283;
  var rx=163+18*r(), ry=212+20*r();
  var N=720, pts=[], i, th, rad;
  for(i=0;i<N;i++){ th=i/N*6.2831853;
    rad=Math.max(0.80,Math.min(1.10,1+a1*Math.sin(2*th+p1)+a2*Math.sin(3*th+p2)+a3*Math.sin(5*th+p3)));
    pts.push({x:CX+Math.cos(th)*rx*rad, y:CY+Math.sin(th)*ry*rad});
  }
  var cum=[0],len=0;
  for(i=0;i<N;i++){var q=pts[(i+1)%N];len+=Math.hypot(q.x-pts[i].x,q.y-pts[i].y);cum.push(len);}
  for(i=0;i<N;i++){var a=pts[(i-4+N)%N],b=pts[(i+4)%N];
    pts[i].ang=Math.atan2(b.y-a.y,b.x-a.x);
    var a2p=pts[(i-10+N)%N],b2=pts[(i+10)%N];
    var dAng=Math.atan2(Math.sin(Math.atan2(b2.y-pts[i].y,b2.x-pts[i].x)-Math.atan2(pts[i].y-a2p.y,pts[i].x-a2p.x)),
                        Math.cos(Math.atan2(b2.y-pts[i].y,b2.x-pts[i].x)-Math.atan2(pts[i].y-a2p.y,pts[i].x-a2p.x)));
    pts[i].curv=Math.abs(dAng)/Math.max(20,len/N*20);
  }
  var road=wd.road-Math.round(diff*3);
  var ref=0, vmax=318;
  for(i=0;i<N;i++){var ds=cum[i+1]-cum[i];
    var v=Math.min(vmax,Math.sqrt(1250/Math.max(0.0004,pts[i].curv)));
    ref+=ds/Math.max(95,v);}
  var props=[], used=[];
  function place(kind,count,offMin,offMax,rad2){
    for(var k=0;k<count;k++){
      for(var tries=0;tries<40;tries++){
        var f=0.06+0.92*r(), idx=Math.floor(f*N)%N;
        if(used.some(function(u){return Math.abs(u-f)<0.035;})) continue;
        used.push(f);
        var side=r()<0.5?-1:1, off=side*(offMin+r()*(offMax-offMin));
        var p=pts[idx], nx=-Math.sin(p.ang), ny=Math.cos(p.ang);
        props.push({kind:kind,x:p.x+nx*off,y:p.y+ny*off,ang:p.ang,r:rad2,f:f,hit:false});
        break;
      }
    }
  }
  place("boost",3+Math.floor(r()*3),0,10,24);
  place("cone",5+Math.round(diff*7),road*0.35,road*0.8,13);
  place("barrier",1+Math.round(diff*4),road*0.78,road*1.02,13);
  if(world>=1) place("oil",1+Math.round(diff*4),0,road*0.55,20);
  place("crate",Math.round(diff*3),road*0.8,road*1.05,12);
  var laps=3+(diff>0.6?1:0)+(diff>0.88?1:0);
  return {seed:seed,world:world,diff:diff,pts:pts,N:N,length:len,road:road,laps:laps,
    refLap:ref,props:props,
    medals:{gold:ref*laps*(1.10+0.45*diff),silver:ref*laps*(1.30+0.65*diff),bronze:ref*laps*(1.58+0.95*diff)}};
}
function trackDef(i){
  var world=Math.floor(i/10), idx=i%10;
  var diff=Math.min(1,world*0.14+idx*0.085);
  var t=makeTrack(hashStr("ndt-track-"+i),world,diff);
  t.index=i; t.idx=idx; return t;
}
function dailyTrack(dateStr){
  var h=hashStr("ndt-daily-"+dateStr);
  var world=h%6, diff=0.35+((h>>4)%50)/100;
  var t=makeTrack(h,world,diff); t.index=-1; t.date=dateStr; return t;
}
function nearestIdx(track,x,y,around){
  var N=track.N,best=around,bd=1e18;
  for(var d=-90;d<=90;d++){var i=((around+d)%N+N)%N,p=track.pts[i];
    var dd=(p.x-x)*(p.x-x)+(p.y-y)*(p.y-y); if(dd<bd){bd=dd;best=i;}}
  return {idx:best,dist:Math.sqrt(bd)};
}
function newRace(track){
  var p=track.pts[0];
  return {x:p.x,y:p.y,vx:0,vy:0,ang:p.ang,idx:0,dist:0,lap:1,cp:0,prog:0,time:0,lapTime:0,
    bestLap:0,finished:false,boostT:0,oilT:0,spin:0,drift:0,offroad:false,speed:0,
    conesHit:0,boosts:0,drifts:0,wasDrifting:false,events:[]};
}
var CHECKPOINTS=8;
function step(track,st,inp,dt,carIdx,tireIdx){
  if(st.finished) return st;
  var car=CARS[carIdx||0], tire=TIRES[tireIdx||0], wd=WORLDS[track.world];
  var fx=Math.cos(st.ang), fy=Math.sin(st.ang);
  var fwd=st.vx*fx+st.vy*fy;
  var vmax=318*car.sp*tire.sp*(st.boostT>0?1.32:1);
  var steer=(inp.right?1:0)-(inp.left?1:0);
  var authority=Math.max(0.28,Math.min(1,Math.abs(fwd)/120))*(fwd<0?-1:1);
  var turn=2.55*car.ha*tire.dr*(inp.hand?1.45:1);
  st.ang+=steer*turn*authority*dt + st.spin*dt;
  st.spin*=Math.exp(-3.2*dt);
  fx=Math.cos(st.ang); fy=Math.sin(st.ang);
  fwd=st.vx*fx+st.vy*fy; var lat=-st.vx*fy+st.vy*fx;
  if(inp.gas) fwd+=265*car.ac*dt*(fwd<vmax?1:0.15);
  if(st.boostT>0){fwd+=330*dt; st.boostT-=dt;}
  if(inp.brake){ if(fwd>8) fwd-=430*dt; else fwd=Math.max(-95,fwd-150*dt); }
  if(inp.hand) fwd-=fwd*0.55*dt;
  fwd-=fwd*(st.offroad?0.85:0.16)*dt + Math.sign(fwd)*Math.min(Math.abs(fwd),14*dt);
  if(st.offroad && fwd>150*wd.off+40) fwd-=(fwd-(150*wd.off+40))*2.2*dt;
  if(fwd>vmax) fwd-=(fwd-vmax)*1.8*dt;
  var grip=7.2*car.gr*tire.gr*wd.grip;
  if(inp.hand) grip*=0.24;
  if(st.oilT>0){grip*=0.16; st.oilT-=dt;}
  lat*=Math.exp(-grip*dt);
  st.vx=fx*fwd-fy*lat; st.vy=fy*fwd+fx*lat;
  st.x+=st.vx*dt; st.y+=st.vy*dt;
  st.x=Math.max(14,Math.min(W-14,st.x)); st.y=Math.max(14,Math.min(H-14,st.y));
  st.speed=Math.hypot(st.vx,st.vy);
  st.drift=Math.abs(lat);
  var drifting=st.drift>62&&st.speed>120;
  if(drifting&&!st.wasDrifting){st.drifts++; st.events.push("drift");}
  st.wasDrifting=drifting;
  var near=nearestIdx(track,st.x,st.y,st.idx);
  var dIdx=near.idx-st.idx;
  if(dIdx>track.N/2)dIdx-=track.N; if(dIdx<-track.N/2)dIdx+=track.N;
  dIdx=Math.max(-8,Math.min(8,dIdx));
  st.prog+=dIdx;
  st.idx=near.idx; st.dist=near.dist; st.offroad=near.dist>track.road;
  var lapBase=(st.lap-1)*track.N;
  while(st.cp<CHECKPOINTS-1 && st.prog>=lapBase+(st.cp+1)*track.N/CHECKPOINTS){
    st.cp++; st.events.push("checkpoint");}
  if(st.prog>=lapBase+track.N){
    st.cp=0;
    if(!st.bestLap||st.lapTime<st.bestLap) st.bestLap=st.lapTime;
    st.events.push("lap"); st.lapTime=0;
    if(st.lap>=track.laps){st.finished=true; st.events.push("finish");}
    else st.lap++;
  }
  for(var i=0;i<track.props.length;i++){var pr=track.props[i];
    var dx=st.x-pr.x, dy=st.y-pr.y, d2=dx*dx+dy*dy, rr=pr.r+12;
    if(d2>rr*rr) continue;
    if(pr.kind==="boost"&&st.boostT<=0){st.boostT=1.15; st.boosts++; st.events.push("boost");}
    else if(pr.kind==="cone"&&!pr.hit){pr.hit=true; st.conesHit++; st.vx*=0.86; st.vy*=0.86; st.events.push("cone");}
    else if(pr.kind==="oil"&&st.oilT<=0){st.oilT=0.7; st.spin=(steer!==0?steer:(st.vx>0?1:-1))*0.9; st.events.push("oil");}
    else if(pr.kind==="barrier"||pr.kind==="crate"){
      var d=Math.sqrt(d2)||1, nx=dx/d, ny=dy/d;
      st.x=pr.x+nx*rr; st.y=pr.y+ny*rr;
      var vn=st.vx*nx+st.vy*ny;
      if(vn<0){st.vx-=1.55*vn*nx; st.vy-=1.55*vn*ny; st.vx*=0.62; st.vy*=0.62; if(vn<-45)st.events.push("crash");}
    }
  }
  st.time+=dt; st.lapTime+=dt;
  return st;
}
function starsFor(track,time){
  if(time<=track.medals.gold) return 3;
  if(time<=track.medals.silver) return 2;
  return 1;
}
function medalFor(track,time){
  if(time<=track.medals.gold) return "gold";
  if(time<=track.medals.silver) return "silver";
  if(time<=track.medals.bronze) return "bronze";
  return "none";
}
function cupTier(worldStars){ return worldStars>=27?"gold":worldStars>=21?"silver":worldStars>=14?"bronze":"none"; }
function fmtTime(s){ if(s===null||s===undefined||!isFinite(s)) return "—"; var m=Math.floor(s/60), sec=s-m*60;
  return m+":"+(sec<10?"0":"")+sec.toFixed(1); }
function botInput(track,st,skill){
  var look=Math.floor(14+st.speed*0.11*(0.7+skill*0.6));
  var tp=track.pts[(st.idx+look)%track.N];
  var desired=Math.atan2(tp.y-st.y,tp.x-st.x);
  var dA=Math.atan2(Math.sin(desired-st.ang),Math.cos(desired-st.ang));
  var vT=318;
  for(var k=10;k<130;k+=12){var c=track.pts[(st.idx+k)%track.N].curv;
    vT=Math.min(vT,Math.sqrt((820+520*skill)/Math.max(0.0004,c))+24);}
  // avoid barriers/crates just ahead
  for(var j=0;j<track.props.length;j++){var pr=track.props[j];
    if(pr.kind!=="barrier"&&pr.kind!=="crate")continue;
    var dx=pr.x-st.x, dy=pr.y-st.y, dd=Math.hypot(dx,dy);
    if(dd<78){var pa=Math.atan2(Math.sin(Math.atan2(dy,dx)-st.ang),Math.cos(Math.atan2(dy,dx)-st.ang));
      if(Math.abs(pa)<0.5) dA+=(pa>0?-1:1)*(0.5-Math.abs(pa))*(1.1-skill*0.4);}}
  var inp={left:dA<-0.045,right:dA>0.045,gas:true,brake:false,hand:false};
  if(st.speed>vT+8){inp.gas=false; inp.brake=st.speed>vT+55;}
  if(Math.abs(dA)>0.85&&st.speed>170) inp.hand=true;
  return inp;
}
function botRace(track,skill,carIdx,tireIdx,maxT){
  var st=newRace(track), dt=1/60, t=0, stuck=0, recover=0;
  track.props.forEach(function(p){p.hit=false;});
  while(!st.finished&&t<(maxT||240)){
    var inp=botInput(track,st,skill);
    if(recover>0){recover-=dt; inp={left:!inp.left,right:!inp.right,gas:false,brake:true,hand:false};}
    else if(st.speed<28&&t>1.5){stuck+=dt; if(stuck>0.7){recover=0.65; stuck=0;}}
    else stuck=0;
    step(track,st,inp,dt,carIdx,tireIdx); t+=dt; st.events.length=0; }
  return st;
}
var ACH=[
 function(s){return s.finishes>=1;},
 function(s){return s.golds>=5;},
 function(s){return s.worldsUnlocked>=2;},
 function(s){return s.cups>=1;},
 function(s){return s.dailyDone>=5;},
 function(s){return s.stars>=60;},
 function(s){return s.drifts>=100;},
 function(s){return s.finishes>=60;}
];
return {W:W,H:H,WORLDS:WORLDS,CARS:CARS,TIRES:TIRES,TRAILS:TRAILS,CHECKPOINTS:CHECKPOINTS,
 hashStr:hashStr,rng:rng,trackDef:trackDef,dailyTrack:dailyTrack,makeTrack:makeTrack,
 newRace:newRace,step:step,starsFor:starsFor,medalFor:medalFor,cupTier:cupTier,
 fmtTime:fmtTime,botInput:botInput,botRace:botRace,ACH:ACH,nearestIdx:nearestIdx};
})();
if(typeof module!=="undefined"&&module.exports) module.exports=NDT;
