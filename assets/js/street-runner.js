// Nova and the other five runners share the same detailed, animated character rig.
class StreetRunner {
  constructor(parent,modelUrl){
    this.modelUrl=modelUrl;
    this.pivot=new THREE.Group();
    this.pivot.visible=false;
    parent.add(this.pivot);
    this.outfit=0;
    this.textures={};
    this.load();
  }
  load(){
    if(this.loading||this.mixer)return;
    this.loading=true;
    this.loadError=false;
    new THREE.GLTFLoader().load(this.modelUrl,gltf=>{
      const model=this.model=gltf.scene;
      model.rotation.y=Math.PI;
      model.position.y=.035;
      this.pivot.add(model);
      this.skinMeshes=[];
      model.traverse(part=>{
        if(!part.isSkinnedMesh)return;
        part.frustumCulled=false;
        part.material=part.material.clone();
        part.material.roughness=.94;
        part.material.metalness=0;
        part.material.roughnessMap=null;
        this.baseTexture=part.material.map;
        part.geometry=part.geometry.clone();
        part.userData.basePositions=part.geometry.attributes.position.array.slice();
        part.userData.baseNormals=part.geometry.attributes.normal.array.slice();
        this.skinMeshes.push(part);
      });
      this.mixer=new THREE.AnimationMixer(model);
      this.actions={};
      this.bones={};model.traverse(b=>{if(b.isBone)this.bones[b.name]=b;});
      for(const name of ['Idle','Run','Slide']){
        this.actions[name]=this.mixer.clipAction(THREE.AnimationClip.findByName(gltf.animations,name)).play();
        this.actions[name].setEffectiveWeight(name==='Idle'?1:0);
      }
      this.feet=['Left','Right'].map(side=>this.bones['mixamorig'+side+'Foot']);
      this.weights={Idle:1,Run:0,Slide:0};
      this.mixer.update(0);
      this.loading=false;
      this.pivot.visible=true;
      this.setOutfit(this.outfit);
    },undefined,error=>{
      this.loading=false;this.loadError=true;console.warn('Runner model unavailable',error);
    });
  }
  setOutfit(index){
    this.outfit=index;
    if(!this.model)return;
    // Slightly different proportions and fabric palettes; one mesh download for all outfits.
    const proportions=[[1,1,1],[.96,.97,.98],[1.04,1.045,1.04],[.93,1.02,.95],[1.09,1.075,1.08],[1.01,.94,1.03]][index]||[1,1,1];
    this.model.scale.set(...proportions.map(x=>x*1.29));
    const hairstyles=[[1,1,1],[.74,.74,.86],[1.08,.62,1.08],[.52,.52,.72],[.84,1.23,1.12],[.59,.81,.80]];
    const hair=hairstyles[index]||hairstyles[0];
    for(const mesh of this.skinMeshes){
      const pos=mesh.geometry.attributes.position,base=mesh.userData.basePositions;
      pos.array.set(base);
      for(let i=0;i<pos.count;i++){
        const x=base[i*3],y=base[i*3+1],z=base[i*3+2];
        if(y<1.39||Math.abs(x)<.10)continue;
        const a=THREE.MathUtils.clamp((Math.abs(x)-.10)/.08,0,1)*THREE.MathUtils.clamp((y-1.39)/.07,0,1);
        pos.setXYZ(i,x*(1+a*((x<0?hair[0]:hair[1])-1)),1.39+(y-1.39)*(1+a*(hair[2]-1)),z);
      }
      pos.needsUpdate=true;
      mesh.geometry.attributes.normal.array.set(mesh.userData.baseNormals);
      mesh.geometry.attributes.normal.needsUpdate=true;
      mesh.geometry.computeBoundingSphere();
    }
    const apply=texture=>{if(this.outfit!==index)return;for(const mesh of this.skinMeshes){mesh.material.map=texture;mesh.material.needsUpdate=true;}};
    if(index===0){apply(this.baseTexture);return;}
    if(this.textures[index]){apply(this.textures[index]);return;}
    new THREE.TextureLoader().load(this.modelUrl.replace(/nova\.glb(?:\?.*)?$/,'outfit-'+(index+1)+'.jpg'),texture=>{
      texture.flipY=false;texture.encoding=THREE.sRGBEncoding;
      this.textures[index]=texture;apply(texture);
    });
  }
  // Update the actual skin bind matrices before measuring the posed surface.
  surfaceBounds(){
    this.pivot.parent.updateMatrixWorld(true);
    const inverse=new THREE.Matrix4().copy(this.pivot.parent.matrixWorld).invert(),p=new THREE.Vector3();
    const bounds=new THREE.Box3();
    for(const mesh of this.skinMeshes){
      mesh.skeleton.update();
      const pos=mesh.geometry.attributes.position;
      const stride=Math.max(1,Math.floor(pos.count/650));
      for(let i=0;i<pos.count;i+=stride){
        p.fromBufferAttribute(pos,i);
        mesh.boneTransform(i,p);
        p.applyMatrix4(mesh.matrixWorld).applyMatrix4(inverse);
        bounds.expandByPoint(p);
      }
    }
    return bounds;
  }
  lowestPoint(){return this.surfaceBounds().min.y;}
  update(dt,state,sneakers){
    if(!this.mixer||dt===0)return;
    const mode=state.mode,smooth=x=>{x=THREE.MathUtils.clamp(x,0,1);return x*x*(3-2*x);};
    if(mode==='crash'){
      if(this.mode!=='crash'){
        this.crashTime=0;this.crashDirection=state.crashDirection||1;
        this.crashStart=this.pivot.rotation.clone();
        this.fallKind=state.fallKind||'trip';
        this.fallDuration=THREE.MathUtils.clamp(1.05-(state.impactSpeed-13.5)*.005,.92,1.05);
        // Hold exactly the running pose at impact; don't cut to the slide clip.
        this.crashPose={};
        for(const [name,bone] of Object.entries(this.bones))this.crashPose[name]=bone.quaternion.clone();
        for(const name of Object.keys(this.actions))this.actions[name].setEffectiveWeight(0);
        this.fallLift=0;
      }
      this.mode=mode;
      this.crashTime=Math.min(1.5,this.crashTime+dt);
      const t=this.crashTime/this.fallDuration;
      const recoil=smooth(t/.19),collapse=smooth((t-.14)/.58),settle=smooth((t-.66)/.34);
      const d=this.crashDirection;
      for(const [name,q] of Object.entries(this.crashPose))this.bones[name].quaternion.copy(q);
      const bend=(name,x,y,z,amount)=>{
        const bone=this.bones['mixamorig'+name];if(!bone)return;
        bone.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x*amount,y*amount,z*amount)));
      };
      const side=this.fallKind==='side',head=this.fallKind==='head',direct=this.fallKind==='direct';
      // Arms brace toward the track before the shoulder or torso reaches it.
      bend('LeftArm',-.20-(head?.70:.40),0,-.25,collapse);
      bend('RightArm',-.20-(head?.70:.40),0,.25,collapse);
      bend('LeftForeArm',.65,0,-.10,collapse);
      bend('RightForeArm',.65,0,.10,collapse);
      bend('LeftUpLeg',direct?-.48:.47,0,-.08,collapse);
      bend('RightUpLeg',direct?.38:-.37,0,.08,collapse);
      bend('LeftLeg',-.64,0,0,collapse);
      bend('RightLeg',-.56,0,0,collapse);
      bend('Head',head?-.32:.14,0,side?d*.25:0,collapse);
      // Rotate about the hips; keep the fall close to the rails instead of launching upward.
      this.model.position.y=.035-.94;
      const pitch=direct?-.92:head?1.18:side?.32:1.02;
      const roll=side?-d*1.06:direct?-d*.33:-d*.22;
      this.pivot.rotation.set(
        THREE.MathUtils.lerp(this.crashStart.x,pitch,collapse),
        d*(side?.16:.07)*collapse,
        THREE.MathUtils.lerp(this.crashStart.z,roll,collapse));
      this.pivot.position.set(d*(side?.21:.07)*collapse,.94+this.fallLift,
        (direct?.13:-.38)*collapse);
      // Floor constraint is one-sided and eased: no upward teleport at the instant of impact.
      if(t>.16){
        const floor=this.lowestPoint();
        if(Number.isFinite(floor)){
          const correction=THREE.MathUtils.clamp(.045-floor,-dt*1.5,dt*2.5);
          this.fallLift+=correction;
          this.pivot.position.y+=correction;
        }
      }
      this.pivot.position.z-=.12*settle;
      this.pivot.parent.updateMatrixWorld(true);
      return;
    }
    this.model.position.y=.035;this.pivot.position.set(0,0,0);this.pivot.rotation.z=0;this.pivot.rotation.y=0;
    const pose=mode==='roll'?'Slide':mode==='idle'?'Idle':'Run';
    if(mode!==this.mode&&(mode==='jump'||mode==='jetpack'))this.actions.Run.time=this.actions.Run.getClip().duration*.23;
    this.mode=mode;
    const alpha=1-Math.exp(-dt*(pose==='Slide'?34:19));
    for(const name of Object.keys(this.weights)){
      this.weights[name]+=((name===pose?1:0)-this.weights[name])*alpha;
      this.actions[name].setEffectiveWeight(this.weights[name]);
    }
    this.actions.Run.setEffectiveTimeScale(mode==='run'||mode==='stumble'?Math.max(.85,state.speed/6):0);
    this.mixer.update(dt);
    const stumble=mode==='stumble'?Math.sin(Math.PI*THREE.MathUtils.clamp(state.stumbleT/.42,0,1)):0;
    const pitch=mode==='jump'?-.1:mode==='jetpack'?-.22:-.30*stumble;
    this.pivot.rotation.x+=(pitch-this.pivot.rotation.x)*alpha;
    this.pivot.rotation.z=stumble*.24*(state.crashDirection||1);
    if(this.sneakers!==sneakers){for(const foot of this.feet)if(foot)foot.scale.setScalar(sneakers?1.22:1);this.sneakers=sneakers;}
  }
}
