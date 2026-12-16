(()=>{
'use strict';
const T=THREE,$=id=>document.getElementById(id),stage=$('stage'),cv=$('petal'),ui=$('petalUI'),txt=JSON.parse(stage.dataset.words);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(55,1,.1,185),gl=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:true});
gl.setPixelRatio(Math.min(devicePixelRatio,1.6));gl.outputEncoding=T.sRGBEncoding;
new ResizeObserver(()=>{cam.aspect=stage.clientWidth/stage.clientHeight;cam.updateProjectionMatrix();gl.setSize(stage.clientWidth,stage.clientHeight,false)}).observe(stage);
scene.add(new T.HemisphereLight(0xfff5ef,0x8584bb,.76));
const sun=new T.DirectionalLight(0xffefcd,.73);sun.position.set(6,10,4);scene.add(sun);
const themes=[
['#61c6ef','#ffe4bd',0xfd87a4,0x146675,0x224462,0xfffaf0],
['#feb186','#fff3bd',0xff8541,0x42755b,0x703f58,0xffdea1],
['#7171ca','#ffc8cc',0xba9fff,0x265985,0x353969,0xd8e6ff],
['#205481','#81ece0',0x54edcd,0x134969,0x202d59,0xbaf4ef],
['#231650','#df6598',0xff569a,0x514584,0x231840,0xffdbed],
['#0b3d5c','#a8e6ff',0x7fe7dc,0x1d6f77,0x123a5c,0xeafcff]];
const skies=document.createElement('canvas');skies.width=4;skies.height=256;const skyTexture=new T.CanvasTexture(skies);skyTexture.encoding=T.sRGBEncoding;scene.background=skyTexture;
const flat=c=>new T.MeshBasicMaterial({color:c}),lit=c=>new T.MeshStandardMaterial({color:new T.Color(c).convertSRGBToLinear(),roughness:.73});
function mesh(g,m,parent=scene){let o=new T.Mesh(g,m);parent.add(o);return o}
const ball=mesh(new T.SphereGeometry(.67,48,32),new T.MeshStandardMaterial({color:0x02488a,metalness:.28,roughness:.26}));
for(let i of [-1,0,1]){let ring=mesh(new T.TorusGeometry(Math.sqrt(.67**2-(i*.21)**2),i?.021:.067,10,64),lit(i?0xffc349:0xfff8df),ball);ring.position.x=i*.21;ring.rotation.y=Math.PI/2}
for(let i of [-1,1]){let cap=mesh(new T.SphereGeometry(.15,16,10),lit(0xffb21a),ball);cap.position.x=i*.55}
const shadow=mesh(new T.CircleGeometry(.62,32),new T.MeshBasicMaterial({color:0x19162d,transparent:true,opacity:.36}));shadow.rotation.x=-Math.PI/2;
let level=0,open=0,bests={},sound=true,world,mode='ready',s,x,v,y,vy,speed,t,len,width,objects,stars,checkpoint,falls,delay,pointer,drag,ctx,seed,previous,combo;
try{({open=0,bests={},sound=true}=JSON.parse(localStorage.petal3||'{}'))}catch{}
function save(){try{localStorage.petal3=JSON.stringify({open,bests,sound})}catch{}}
let musicTimer=null,noteI=0;const NOTES=[523.25,587.33,659.25,783.99,880,783.99,659.25,587.33];
function startMusic(){if(musicTimer||!ctx)return;musicTimer=setInterval(()=>{if(!sound||mode!=='run')return;let a=ctx.createOscillator(),g=ctx.createGain(),now=ctx.currentTime;a.type='sine';a.frequency.value=NOTES[noteI++%NOTES.length]/2;g.gain.value=.05;g.gain.exponentialRampToValueAtTime(.001,now+.9);a.connect(g);g.connect(ctx.destination);a.start();a.stop(now+.95)},480)}
function tone(hz,d=.16,end=hz){if(!sound||!ctx)return;let a=ctx.createOscillator(),g=ctx.createGain(),now=ctx.currentTime;a.type='triangle';a.frequency.value=hz;a.frequency.exponentialRampToValueAtTime(end,now+d);g.gain.value=.16;g.gain.exponentialRampToValueAtTime(.001,now+d);a.connect(g);g.connect(ctx.destination);a.start();a.stop(now+d)}
const rnd=()=> (seed=seed*16807%2147483647)/2147483647;
function path(z){let d=Math.min(level,60);return (2+d*.055)*Math.sin(z/(18-d*.09))+(level%6)*.36*Math.sin(z/8+level)}
function height(z){return 1.2*Math.sin(z/19)+.45*Math.sin(z/9)}
const clamp=(a,b,c)=>Math.min(c,Math.max(b,a));
function build(n){
level=n;seed=313+n*51;
if(world){scene.remove(world);world.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}
world=new T.Group();scene.add(world);
let [sky,haze,flowers,grass,rock,track]=themes[Math.min(5,Math.floor(n/30))];
let bg=skies.getContext('2d'),gradient=bg.createLinearGradient(0,0,0,256);gradient.addColorStop(0,sky);gradient.addColorStop(.58,haze);gradient.addColorStop(1,sky);bg.fillStyle=gradient;bg.fillRect(0,0,4,256);skyTexture.needsUpdate=true;
stage.style.background='linear-gradient('+sky+','+haze+' 55%,'+sky+')';scene.fog=new T.Fog(haze,30,110);
len=160+Math.min(n,90)*4+Math.max(0,n-90)*2;width=Math.max(2.35,4.3-.011*n);speed=Math.min(19,10+n*.05);
let batches={},cube=new T.BoxGeometry(),stone=new T.DodecahedronGeometry(1,0),post=new T.CylinderGeometry(.76,1,1,8),dummy=new T.Object3D();
function add(g,c,a,b,d,w,h,l,rz=0,ry=0){
dummy.position.set(a,b,-d);dummy.scale.set(w,h,l);dummy.rotation.set(0,ry,rz);dummy.updateMatrix();
(batches[g.id+'-'+c]??={g,c,m:[]}).m.push(dummy.matrix.clone())}
function gate(z){
let a=path(z),b=height(z);
for(let sign of [-1,1]){
add(post,0xcb3133,a+sign*(width+.4),b+2.8,z,.23,6,.23);
add(cube,0xffbb35,a+sign*(width+.4),b+4.7,z,.55,.25,.58);
add(cube,rock,a+sign*(width+1.25),b+6.13,z,2.9,.38,.86,.15*sign)}
add(cube,0xd63132,a,b+4.8,z,2*width+2.4,.28,.4);
add(cube,0xe74930,a,b+5.62,z,2*width+3.6,.5,.69);
add(cube,rock,a,b+5.99,z,2*width+2.6,.42,.92);
add(cube,0xffb62e,a,b+5.2,z,.88,1,.71)}
for(let z=14;z<len;z+=60)gate(z);gate(len);
for(let z=-12;z<len+110;z+=6)for(let side of [-1,1]){
let a=side*(13+rnd()*27),b=-8+rnd()*13,h=2+rnd()*4;
add(stone,rock,a,b-h,z,h,h*1.5,h);add(stone,grass,a,b+.02,z,h*1.04,h*.51,h*1.04);
add(post,0x64344b,a,b+h*.66,z,.38,h*1.36,.38,.15*side);
for(let j=0;j<9;j++)add(stone,j%3?flowers:0xffd4ca,a+rnd()*4-2,b+h*1.34+rnd()*2,z+rnd()*3-1.5,1.9,1.3,1.8,0,rnd()*3);
for(let j=0;j<4;j++)add(stone,0xfff8f3,a+rnd()*20-10,-13-rnd()*5,z,9,4,7)}
objects=[];
const jewel=new T.OctahedronGeometry(.47),hoop=new T.TorusGeometry(1.43,.12,8,40),bar=new T.BoxGeometry(1,1,1);
function item(k,z,l){let o=mesh(k==='gem'?jewel:k==='ring'?hoop:bar,k==='ring'?flat(0xffbd25):lit(k==='gem'?0xff8c00:0xc42148),world);
if(k==='wall'){o.scale.set(2.65,1.12,.86);let band=mesh(bar,flat(0xffdf97),o);band.scale.set(1.01,.18,1.02)}
o.position.set(path(z)+l,height(z)+(k==='ring'?2.68:k==='gem'?1:.56),-z);objects.push({o,k,z,l})}
for(let z=8,j=0;z<len-4;z+=20,j++){let l=(j===0?0:Math.round(rnd()*2-1)*2);for(let i=0;i<3&&z+i*3<len-2;i++)item('gem',z+i*3,l);
if(z+12<len-4){item('ring',z+12,l);if(j||n>0)item('wall',z+12,l);if(n>=12&&j%2)item('wall',z+12,l<=0?2:-2);if(n>=90&&j%3===1)item('wall',z+12,0)}}
for(let {g,c,m} of Object.values(batches)){let inst=new T.InstancedMesh(g,lit(c),m.length);m.forEach((v,i)=>inst.setMatrixAt(i,v));world.add(inst)}
function ribbon(left,right,dy,col,drop=0){
let a=[],idx=[],colors=[],c=new T.Color(col).convertSRGBToLinear().multiplyScalar(.67);
for(let z=-16;z<=len+18;z++){let i=a.length/3,u=height(z)+dy;
a.push(path(z)+left,u,-z,path(z)+right,u-drop,-z);
let k=z%4===0?.68:1;for(let j=0;j<2;j++)colors.push(c.r*k,c.g*k,c.b*k);
if(i)idx.push(i-2,i-1,i,i-1,i+1,i)}
let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}),world)}
ribbon(-width,width,0,track);for(let sign of [-1,1]){let edge=sign*width;ribbon(edge-sign*.29,edge,.015,0xdd402c);ribbon(edge-sign*.43,edge-sign*.33,.02,0xffaa18);ribbon(edge,edge,0,rock,.87)}
s=t=y=vy=v=stars=checkpoint=falls=combo=0;x=path(0);mode='ready';pointer=null;paint();panel('ready')}

function panel(state){
ui.hidden=false;
ui.innerHTML='<strong>'+(state==='ready'?'Sky Petal Roll':txt[4])+'</strong><p>'+(state==='ready'?txt[1]:'◆ '+stars+' · '+t.toFixed(1)+' s')+'</p><div><button id="petalPrev" aria-label="−" '+(!level?'disabled':'')+'>−</button> '+txt[0]+' '+(level+1)+' / 180 '+(bests[level]?' · ★ '+bests[level]:'')+' <button id="petalNext" aria-label="+" '+(level>=open?'disabled':'')+'>+</button></div><button id="petalGo">'+txt[state==='ready'?2:level===179?6:5]+'</button>';
$('petalPrev').onclick=()=>build(level-1);$('petalNext').onclick=()=>build(level+1);
$('petalGo').onclick=()=>{try{ctx??=new AudioContext();ctx.resume()}catch{}
if(state==='won')build((level+1)%180);mode='run';ui.hidden=true;previous=performance.now();startMusic();tone(360,.22,790)}}
function jump(){if(mode==='run'&&y===0){vy=9.7;tone(300,.19,650)}}
let key=0;
cv.onpointerdown=e=>{if(mode!=='run'||pointer!==null)return;pointer=e.pointerId;cv.setPointerCapture(pointer);drag={x:e.clientX,y:e.clientY,start:x-path(s),tap:true}};
cv.onpointermove=e=>{if(pointer!==e.pointerId)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>12)drag.tap=false;if(dy< -24&&!drag.jumped){drag.jumped=true;jump()}drag.goal=drag.start+(Math.abs(dx)<12?0:dx-Math.sign(dx)*12)*12/Math.min(stage.clientWidth,580)};
cv.onpointerup=e=>{if(pointer===e.pointerId){if(drag.tap)jump();pointer=null}};
cv.onlostpointercapture=()=>pointer=null;
addEventListener('keydown',e=>{if(mode!=='run'||!['ArrowLeft','ArrowRight','ArrowUp',' '].includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft')key=-1;else if(e.key==='ArrowRight')key=1;else if(!e.repeat)jump()});
addEventListener('keyup',()=>key=0);addEventListener('blur',()=>{pointer=null;key=0});
$('petalAudio').onclick=()=>{sound=!sound;save();icon();tone(520)};function icon(){$('petalAudio').textContent=sound?'♫':'×♫'}icon();
$('petalFull').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await stage.requestFullscreen()}catch{stage.classList.toggle('expanded');$('petalFull').textContent=stage.classList.contains('expanded')?'✕':'⛶'}};
document.addEventListener('fullscreenchange',()=>$('petalFull').textContent=document.fullscreenElement?'✕':'⛶');
function tick(dt){
if(mode==='fall'){delay-=dt;y-=dt*11;if(delay<=0){s=checkpoint;x=path(s);v=y=vy=0;mode='run';pointer=null}return}
if(mode!=='run')return;
t+=dt;let before=s;s+=speed*dt;
let aim=pointer===null?key*10:clamp(((drag.goal??drag.start)-(x-path(before)))*13,-15,15);
v+=(aim-v)*(1-Math.exp(-dt*16));let dx=v*dt+(path(s)-path(before))*Math.max(.55,.94-level*.002);x+=dx;
ball.rotateOnWorldAxis(new T.Vector3(-speed*dt,0,-dx).normalize(),Math.hypot(speed*dt,dx)/.67);
vy-=22*dt;y=Math.max(0,y+vy*dt);if(!y)vy=0;
let crash=Math.abs(x-path(s))>width+.06&&!y;
for(let a of objects){if(!a.o.visible||Math.abs(s-a.z)>.84)continue;let d=Math.abs(x-path(a.z)-a.l);
if(a.k==='wall'&&d<1.79&&y<1.06)crash=true;
if((a.k==='gem'&&d<1&&y<1.27)||(a.k==='ring'&&Math.hypot(d,y-2)<1.05)){
a.o.visible=false;stars+=a.k==='ring'?5:1;tone(520+80*(combo++%6));$('petalPoints').animate([{transform:'scale(1.32)',color:'#ffcd52'},{}],230)}}
if(crash){mode='fall';falls++;combo=0;delay=.53;tone(170,.4,42);return}
if(s>=(checkpoint?checkpoint+60:66)&&s<len-10)checkpoint=checkpoint?checkpoint+60:66;
if(s>=len){mode='won';open=Math.max(open,Math.min(level+1,179));stars+=Math.max(0,10-falls*2);bests[level]=Math.max(bests[level]||0,stars);save();tone(540,.47,1080);panel('won')}}
function paint(){
let h=height(s);ball.position.set(x,h+.68+y,-s);shadow.position.set(x,h+.035,-s);shadow.visible=mode!=='fall';shadow.scale.setScalar(1-y*.14);
cam.position.set(path(s)*.64+x*.36,h+4.25+Math.max(y,0)*.25,6.7-s);cam.lookAt(path(s+6)*.73+x*.27,h+.68,-s-6);
for(let a of objects)if(a.k==='gem')a.o.rotation.y=performance.now()*.003+a.z;
$('petalPoints').textContent='◆ '+stars;$('petalBar').value=s/len;$('petalLv').textContent=level+1+'/180';gl.render(scene,cam)}
function frame(now){let d=Math.min(.06,(now-(previous||now))/1000);previous=now;
while(d>0){let h=Math.min(d,1/120);tick(h);d-=h}paint();requestAnimationFrame(frame)}
$('petalReset').onclick=()=>build(level);build(open);requestAnimationFrame(frame);
})();
