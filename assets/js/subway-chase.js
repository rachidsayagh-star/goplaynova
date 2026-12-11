// Civilian police character uses the reliable runner skeleton with its own silhouette
// and a textile uniform: the POLICE lettering is printed in the skin's UV atlas.
class SubwayChase{
  constructor(scene,models){
    this.root=new THREE.Group();scene.add(this.root);this.root.visible=false;
    this.officer=new THREE.Group();this.dog=new THREE.Group();this.root.add(this.officer,this.dog);
    this.phase=0;this.distance=1.6;this.wasActive=false;this.catchBlend=0;
    const loader=new THREE.GLTFLoader();
    loader.load(models+'nova.glb',gltf=>{
      const model=gltf.scene;model.rotation.y=Math.PI;model.scale.setScalar(1.32);
      const uniform=new THREE.TextureLoader().load(models+'officer-uniform-v2.jpg');
      uniform.flipY=false;uniform.encoding=THREE.sRGBEncoding;
      model.traverse(o=>{
        if(!o.isSkinnedMesh)return;
        o.frustumCulled=false;o.material=o.material.clone();o.material.roughness=.96;
        o.material.metalness=0;o.material.map=uniform;o.material.needsUpdate=true;
        // Short hair, broader jacket and straighter trousers make a distinct officer.
        o.geometry=o.geometry.clone();
        const pos=o.geometry.attributes.position;
        for(let i=0;i<pos.count;i++){
          let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
          if(y>1.39&&Math.abs(x)>.11){
            const fade=THREE.MathUtils.clamp((y-1.39)/.075,0,1);
            x=Math.sign(x)*(.11+(Math.abs(x)-.11)*(1-.78*fade));
            y=1.39+(y-1.39)*(1-.42*fade);
          }else if(y>1.02&&y<1.42&&Math.abs(x)>.14&&Math.abs(x)<.41){
            x*=1.08;
          }else if(y>.65&&y<.99){x*=.96;}
          pos.setXYZ(i,x,y,z);
        }
        pos.needsUpdate=true;o.geometry.computeVertexNormals();o.geometry.computeBoundingSphere();
      });
      this.officer.add(model);this.mixer=new THREE.AnimationMixer(model);
      this.run=this.mixer.clipAction(THREE.AnimationClip.findByName(gltf.animations,'Run'));
      this.idle=this.mixer.clipAction(THREE.AnimationClip.findByName(gltf.animations,'Idle'));
      this.run.play();this.idle.play();this.run.setEffectiveWeight(1);this.idle.setEffectiveWeight(0);
      const cap=new THREE.Group(),fabric=new THREE.MeshStandardMaterial({color:0x153759,roughness:.96});
      const crown=new THREE.Mesh(new THREE.SphereGeometry(.16,16,10,0,Math.PI*2,0,Math.PI*.58),fabric);
      crown.scale.set(1.12,.8,1.08);cap.add(crown);
      const brim=new THREE.Mesh(new THREE.CylinderGeometry(.17,.20,.024,20,1,false,0,Math.PI),fabric);
      brim.position.set(0,-.015,.105);cap.add(brim);
      const band=new THREE.Mesh(new THREE.CylinderGeometry(.177,.182,.036,20,1,false,0,Math.PI*2),
        new THREE.MeshStandardMaterial({color:0x264e77,roughness:.93}));
      band.position.y=-.025;cap.add(band);
      const crest=new THREE.Mesh(new THREE.CircleGeometry(.035,12),
        new THREE.MeshStandardMaterial({color:0xe0b957,metalness:.45,roughness:.45,side:THREE.DoubleSide}));
      crest.position.set(0,.035,.162);cap.add(crest);
      // Bone attachment makes the cap follow each step, turn and catch animation.
      const head=model.getObjectByName('mixamorigHead');
      if(head){cap.position.set(0,15,-1);cap.scale.setScalar(100);head.add(cap);}
      else{cap.position.set(0,2.11,-.02);this.officer.add(cap);}
    },undefined,e=>console.warn('Officer model unavailable',e));
    loader.load(models+'police-dog.glb',gltf=>{
      const model=gltf.scene;model.rotation.y=Math.PI;model.scale.setScalar(.51);model.position.y=.84217*.51;
      this.dog.add(model);this.dogBones={};this.dogRest={};
      model.traverse(o=>{if(o.isBone){this.dogBones[o.name]=o;this.dogRest[o.name]=o.rotation.x;}if(o.isSkinnedMesh)o.frustumCulled=false;});
    },undefined,e=>console.warn('Dog model unavailable',e));
  }
  update(dt,active,remaining,playerX,speed,state){
    if(!this.mixer||!this.dogBones){this.root.visible=false;return;}
    const visible=active||state==='over'&&remaining>0;
    if(!visible){this.root.visible=false;this.wasActive=false;this.distance=1.6;return;}
    this.root.visible=true;
    if(!this.wasActive){
      this.wasActive=true;this.catchBlend=0;this.phase=0;
      this.run.reset().play();this.idle.reset().play();
      this.run.enabled=true;this.idle.enabled=true;
      this.run.setEffectiveWeight(1);this.idle.setEffectiveWeight(0);
    }
    if(state==='paused')return;
    const age=1-THREE.MathUtils.clamp(remaining/12,0,1);
    const target=state==='over'?1.1:1.6+age*2.7;
    this.distance+=(target-this.distance)*Math.min(1,dt*5);
    this.root.position.x+=(playerX-this.root.position.x)*Math.min(1,dt*8);
    this.officer.position.set(-.64,0,this.distance);
    this.dog.position.set(.61,0,this.distance-.28);
    this.catchBlend+=(+(state==='over')-this.catchBlend)*Math.min(1,dt*8);
    this.run.enabled=true;this.idle.enabled=true;
    this.run.setEffectiveWeight(1-this.catchBlend);this.idle.setEffectiveWeight(this.catchBlend);
    this.run.setEffectiveTimeScale(Math.max(1,Math.min(2.3,speed/12)));
    this.mixer.update(dt);
    this.phase+=dt*Math.max(12,speed*.95);
    const t=this.phase,stride=1-this.catchBlend*.86;
    for(const [name,offset] of [['FrontL',0],['FrontR',Math.PI],['RearL',Math.PI],['RearR',0]]){
      const bone=this.dogBones[name],lower=this.dogBones[name+'Lower'];if(!bone||!lower)continue;
      const wave=Math.sin(t+offset);
      bone.rotation.x=this.dogRest[name]+.75*wave*stride;
      lower.rotation.x=this.dogRest[name+'Lower']+.48*Math.max(0,-wave)*stride;
    }
    if(this.dogBones.Tail)this.dogBones.Tail.rotation.y=.25*Math.sin(t*.6);
    if(this.dogBones.Head)this.dogBones.Head.rotation.x=this.dogRest.Head+.07*Math.sin(t);
    this.dog.position.y=.035+.065*Math.max(0,Math.sin(2*t))*stride;
  }
}
