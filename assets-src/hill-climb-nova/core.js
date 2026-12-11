/* Hill Climb Nova — pure physics/terrain core (also bot-tested in Node) */
"use strict";
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const ENVS=[
 {id:"country",grav:22,price:0,rough:1},
 {id:"desert",grav:22,price:4000,rough:1.12},
 {id:"snow",grav:22,price:9000,rough:1.2},
 {id:"moon",grav:9.5,price:18000,rough:1.05}];
const VEHICLES=[
 {id:"jeep",price:0,power:1,top:17,bodyW:2.9,wb:1.57,wr:0.43},
 {id:"buggy",price:3000,power:1.12,top:19,bodyW:3.0,wb:1.62,wr:0.45},
 {id:"truck",price:7000,power:1.22,top:20,bodyW:3.5,wb:1.89,wr:0.53},
 {id:"moto",price:12000,power:1.35,top:23,bodyW:2.4,wb:1.3,wr:0.36},
 {id:"monster",price:22000,power:1.5,top:24,bodyW:3.8,wb:2.05,wr:0.57},
 {id:"van",price:35000,power:1.65,top:26,bodyW:3.7,wb:2.0,wr:0.56}];
function makeTerrain(seed,rough){
 const rnd=mulberry32(seed),ph=[];
 for(let i=0;i<6;i++)ph.push(rnd()*Math.PI*2);
 const A=[7.5,4.2,2.1,1.0,.45,.2],K=[.016,.037,.079,.16,.33,.7];
 return function(x){
  if(x<26)return 0;
  const ramp=Math.min(1,(x-26)/140),grow=1+Math.min(.55,x/2600);
  let h=0;for(let i=0;i<6;i++)h+=A[i]*Math.sin(K[i]*x+ph[i]);
  return h*ramp*grow*(rough||1);
 };
}
function slopeAt(terr,x){return (terr(x+.6)-terr(x-.6))/1.2}
function fuelGapAt(x){return Math.min(330,205+x*.012)} /* metres between cans */
function newVehicleState(){return{x:4,y:1.2,vx:0,vy:0,ang:0,av:0,wheelRot:0,grounded:false,airRot:0,airTime:0}}
/* step(state, input{gas,brake}, dt, cfg{veh,env,terr,up}) mutates state.
   World units = metres, y up. Returns events {flip:bool,headHit:bool} */
function stepVehicle(s,inp,dt,cfg){
 const veh=cfg.veh,env=cfg.env,terr=cfg.terr,up=cfg.up||{};
 const engine=1+(up.engine||0)*.09, grip=1+(up.grip||0)*.07, tires=1+(up.tires||0)*.06;
 const ev={flip:false,headHit:false};
 s.vy-=env.grav*dt;
 const cos=Math.cos(s.ang),sin=Math.sin(s.ang);
 const wheels=[-veh.wb/2,veh.wb/2];let contacts=0;
 for(const off of wheels){
  const wx=s.x+cos*off+sin*veh.wr, wy=s.y+sin*off-cos*veh.wr;
  const gy=terr(wx), pen=(gy+veh.wr)-wy;
  if(pen>0){
   contacts++;
   const sl=slopeAt(terr,wx), inv=1/Math.hypot(1,sl);
   const nx=-sl*inv, ny=inv; /* ground normal */
   const vn=s.vx*nx+s.vy*ny;
   if(vn<0){s.vx-=vn*nx;s.vy-=vn*ny}
   s.x+=nx*pen*.55;s.y+=ny*pen*.55;
   /* drive / brake along tangent */
   const tx=inv, ty=sl*inv;
   const vt=s.vx*tx+s.vy*ty;
   if(inp.gas&&vt<veh.top*engine){
    const f=15.5*veh.power*engine*grip*dt;
    s.vx+=tx*f;s.vy+=ty*f;
   }
   if(inp.brake){
    if(vt>0.6){const f=Math.min(vt,20*dt);s.vx-=tx*f;s.vy-=ty*f}
    else if(vt>-7){const f=9*veh.power*dt;s.vx-=tx*f;s.vy-=ty*f}
   }
   /* rolling resistance + grip keeps car planted on slopes */
   const drag=Math.exp(-dt*(inp.gas?.06:.55)/tires);
   const vt2=s.vx*tx+s.vy*ty, vn2=s.vx*nx+s.vy*ny;
   s.vx=tx*vt2*drag+nx*vn2; s.vy=ty*vt2*drag+ny*vn2;
  }
 }
 const wasGrounded=s.grounded;
 s.grounded=contacts>0;
 if(s.grounded){
  const target=Math.atan(slopeAt(terr,s.x));
  let d=target-s.ang;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;
  s.av+=d*22*dt; s.av*=Math.exp(-9*dt);
  if(!wasGrounded){ /* landing: count flips */
   const flips=Math.abs(s.airRot)>5.2?Math.max(1,Math.round(Math.abs(s.airRot)/(Math.PI*2))):0;
   if(flips>0&&Math.abs(d)<1.15)ev.flip=true;
   s.airRot=0;s.airTime=0;
  }
 }else{
  s.airTime+=dt;
  if(inp.gas)s.av+=7.6*dt;       /* nose up */
  if(inp.brake)s.av-=7.6*dt;     /* nose down */
  s.av*=Math.exp(-.25*dt);
  s.airRot+=s.av*dt;
 }
 s.ang+=s.av*dt;
 s.x+=s.vx*dt; s.y+=s.vy*dt;
 if(s.x<1.5){s.x=1.5;s.vx=Math.max(0,s.vx)}
 s.wheelRot+=(s.vx*cos+s.vy*sin)/veh.wr*dt;
 /* driver head point above body centre */
 const hx=s.x-sin*1.05, hy=s.y+cos*1.05;
 if(hy<terr(hx)+.12)ev.headHit=true;
 return ev;
}
if(typeof module!=="undefined")module.exports={mulberry32,ENVS,VEHICLES,makeTerrain,slopeAt,fuelGapAt,newVehicleState,stepVehicle};
