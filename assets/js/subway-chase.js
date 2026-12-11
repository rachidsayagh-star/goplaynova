// Pursuers are separate animated models; no collision geometry is added to the track.
class SubwayChase{
  constructor(scene,models){
    this.root=new THREE.Group();scene.add(this.root);this.root.visible=false;
    this.officer=new THREE.Group();this.dog=new THREE.Group();this.root.add(this.officer,this.dog);
    this.phase=0;this.distance=1.6;this.caught=false;
    const loader=new THREE.GLTFLoader();
    loader.load(models+'police.glb',gltf=>{
      const model=gltf.scene;model.rotation.y=0;model.scale.setScalar(1.02);
      model.traverse(o=>{if(o.isSkinnedMesh)o.frustumCulled=false;});
      this.officer.add(model);this.mixer=new THREE.AnimationMixer(model);
      this.run=this.mixer.clipAction(THREE.AnimationClip.findByName(gltf.animations,'Run')).play();
      this.idle=this.mixer.clipAction(THREE.AnimationClip.findByName(gltf.animations,'Idle')).play();
      this.idle.setEffectiveWeight(0);this.run.timeScale=1.16;
      const canvas=document.createElement('canvas');canvas.width=160;canvas.height=48;
      const ctx=canvas.getContext('2d');ctx.fillStyle='#142d4a';ctx.fillRect(0,0,160,48);ctx.fillStyle='#fff';ctx.font='bold 27px sans-serif';ctx.textAlign='center';ctx.fillText('POLICE',80,31);
      const tex=new THREE.CanvasTexture(canvas);tex.encoding=THREE.sRGBEncoding;
      const badge=new THREE.Mesh(new THREE.PlaneGeometry(.43,.13),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));
      badge.position.set(0,1.38,.30);this.officer.add(badge);
    },undefined,e=>console.warn('Officer model unavailable',e));
    loader.load(models+'police-dog.glb',gltf=>{
      const model=gltf.scene;
      model.rotation.y=Math.PI;
      model.scale.setScalar(.51);model.position.y=.84217*.51;
      this.dog.add(model);
      this.dogBones={};model.traverse(o=>{if(o.isBone)this.dogBones[o.name]=o;if(o.isSkinnedMesh)o.frustumCulled=false;});
    },undefined,e=>console.warn('Dog model unavailable',e));
  }
  update(dt,active,remaining,playerX,speed,state){
    if(!this.mixer||!this.dogBones){this.root.visible=false;return;}
    this.root.visible=active||state==='over'&&remaining>0;
    if(!this.root.visible){this.distance=1.6;this.caught=false;return;}
    if(state==='paused')return;
    const age=1-THREE.MathUtils.clamp(remaining/12,0,1);
    const target=state==='over'?1.1:1.6+age*2.7;
    this.distance+=(target-this.distance)*Math.min(1,dt*5);
    const distance=this.distance;
    const approach=Math.min(1,dt*8);
    this.root.position.x+=(playerX-this.root.position.x)*approach;
    this.officer.position.set(-.64,0,distance);
    this.dog.position.set(.61,0,distance-.28);
    const caught=state==='over';if(caught!==this.caught){this.caught=caught;if(caught)this.run.crossFadeTo(this.idle,.24,false);else this.idle.crossFadeTo(this.run,.18,false);}
    this.mixer.update(dt*Math.max(.7,speed/18));
    this.phase+=dt*Math.max(10,speed*.86);
    const t=this.phase;
    for(const [name,offset] of [['FrontL',0],['FrontR',1.7],['RearL',3.0],['RearR',4.6]]){
      const bone=this.dogBones[name],lower=this.dogBones[name+'Lower'];if(!bone||!lower)continue;
      const wave=Math.sin(t+offset);
      bone.rotation.x=.46*wave;
      lower.rotation.x=.28*Math.max(0,-wave);
    }
    if(this.dogBones.Tail)this.dogBones.Tail.rotation.y=.18*Math.sin(t*.6);
    if(this.dogBones.Head)this.dogBones.Head.rotation.x=.045*Math.sin(t);
    this.dog.position.y=.035+.045*Math.max(0,Math.sin(2*t));
  }
}
