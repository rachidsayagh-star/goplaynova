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
        this.crashTime=0;
        this.crashWeights={...this.weights};
        this.crashDirection=state.crashDirection||1;
        this.crashStart=this.pivot.rotation.clone();
        const styles={
          side:{pitch:-.12,roll:1.48,yaw:.44,z:.08},
          direct:{pitch:.64,roll:1.12,yaw:.20,z:.39},
          trip:{pitch:-.76,roll:1.33,yaw:.22,z:-.48},
          head:{pitch:.54,roll:1.44,yaw:.25,z:.29},
          air:{pitch:-.40,roll:1.55,yaw:.34,z:-.18}
        };
        this.fallStyle=styles[state.fallKind]||styles.trip;
        this.fallKind=state.fallKind||'trip';
        this.fallDuration=THREE.MathUtils.clamp(1.08-(state.impactSpeed-13.5)*.007,.89,1.08);
      }
      this.mode=mode;
      this.crashTime=Math.min(1.4,this.crashTime+dt);
      const t=this.crashTime/this.fallDuration,impact=smooth(t/.23),settle=smooth((t-.13)/.69);
      const blend=smooth((t-.025)/.5);
      for(const name of Object.keys(this.weights)){
        this.weights[name]=THREE.MathUtils.lerp(this.crashWeights[name],name==='Slide'?1:0,blend);
        this.actions[name].setEffectiveWeight(this.weights[name]);
      }
      this.actions.Run.setEffectiveTimeScale(0);this.mixer.update(dt);
      const d=this.crashDirection,pose=smooth(t/.32)*(1-.30*settle);
      const armNear=d>0?'Right':'Left',armFar=d>0?'Left':'Right';
      const limb=(name,x,z)=>{
        const bone=this.bones['mixamorig'+name];if(!bone)return;
        bone.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x*pose,0,z*pose)));
      };
      // Different protective reactions before settling: brace, tuck or protect the head.
      if(this.fallKind==='head'){
        limb(armNear+'Arm',-.36,.50*d);limb(armNear+'ForeArm',.65,0);limb(armFar+'Arm',-.17,-.24*d);
      }else if(this.fallKind==='side'){
        limb(armNear+'Arm',-.24,.37*d);limb(armFar+'Arm',.25,-.22*d);
      }else if(this.fallKind==='direct'){
        limb('LeftArm',-.24,-.28);limb('RightArm',-.24,.28);limb('RightUpLeg',.18,0);
      }else if(this.fallKind==='air'){
        limb('LeftUpLeg',-.25,0);limb('RightUpLeg',-.19,0);limb('LeftForeArm',.35,0);
      }else{
        limb('LeftArm',-.25,-.25);limb('RightArm',-.28,.25);limb('LeftUpLeg',.22,0);
      }
      const style=this.fallStyle;
      this.model.position.y=.035-.94;
      this.pivot.position.set(d*.29*settle,.94,style.z*settle);
      this.pivot.rotation.set(
        THREE.MathUtils.lerp(THREE.MathUtils.lerp(this.crashStart.x,style.pitch,impact),d>0?-.20:.40,settle),
        style.yaw*d*settle, -d*style.roll*settle);
      const min=this.lowestPoint();
      if(Number.isFinite(min))this.pivot.position.y+=.06-min;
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
