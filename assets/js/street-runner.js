// The Nova model includes a retargeted running cycle, idle and seated slide.
class StreetRunner {
  constructor(parent, fallback, modelUrl) {
    this.fallback = fallback;
    this.enabled = true;
    this.pivot = new THREE.Group();
    this.pivot.visible = false;
    parent.add(this.pivot);
    new THREE.GLTFLoader().load(modelUrl, gltf => {
      const model = this.model = gltf.scene;
      model.rotation.y = Math.PI;
      model.scale.setScalar(1.29);
      model.position.y = 0.035;
      this.pivot.add(model);
      this.skinMeshes = [];
      model.traverse(part => {
        if (!part.isSkinnedMesh) return;
        part.frustumCulled = false;
        if (part.material) {
          part.material = part.material.clone();
          part.material.roughness = 0.94;
          part.material.metalness = 0;
          part.material.roughnessMap = null;
        }
        this.skinMeshes.push(part);
      });
      this.mixer = new THREE.AnimationMixer(model);
      this.actions = {};
      const bones = {};
      model.traverse(bone => {if(bone.isBone)bones[bone.name]=bone;});
      this.bones=bones;
      for (const name of ['Idle', 'Run', 'Slide']) {
        const clip = THREE.AnimationClip.findByName(gltf.animations, name);
        this.actions[name] = this.mixer.clipAction(clip).play();
        this.actions[name].setEffectiveWeight(name === 'Idle' ? 1 : 0);
      }
      this.feet = ['Left','Right'].map(side=>bones['mixamorig'+side+'Foot']);
      this.weights = {Idle:1,Run:0,Slide:0};
      this.mixer.update(0);
      this.setEnabled(this.enabled);
    }, undefined, error => console.warn('Nova model unavailable', error));
  }
  setEnabled(enabled) {
    this.enabled=enabled;
    this.pivot.visible=Boolean(enabled&&this.mixer);
    if(enabled)this.fallback.group.visible=!this.pivot.visible;
  }
  // Use skinned sample vertices for the floor contact during a short fall.
  lowestPoint() {
    this.pivot.updateWorldMatrix(true,true);
    const parentInverse=new THREE.Matrix4().copy(this.pivot.parent.matrixWorld).invert();
    const v=new THREE.Vector3();
    let min=Infinity;
    for(const mesh of this.skinMeshes){
      const positions=mesh.geometry.attributes.position;
      const stride=Math.max(1,Math.floor(positions.count/420));
      mesh.skeleton.update();
      for(let i=0;i<positions.count;i+=stride){
        mesh.boneTransform(i,v);
        v.applyMatrix4(mesh.matrixWorld).applyMatrix4(parentInverse);
        min=Math.min(min,v.y);
      }
    }
    return min;
  }
  update(dt,state,sneakers){
    if(!this.pivot.visible||!this.mixer||dt===0)return;
    const mode=state.mode;
    if(mode==='crash'){
      if(this.mode!=='crash'){
        this.crashTime=0;
        this.crashWeights={...this.weights};
        this.crashDirection=state.crashDirection||1;
        this.crashPitch=state.crashType==='train'?1.05:-1.23;
        // Freeze the exact current stride instead of resetting to an idle stance.
        this.crashPitchStart=this.pivot.rotation.x;
      }
      this.mode=mode;
      this.crashTime=Math.min(1.15,this.crashTime+dt);
      const t=this.crashTime;
      const smooth=x=>{x=THREE.MathUtils.clamp(x,0,1);return x*x*(3-2*x);};
      const mix=smooth((t-.03)/.42),impact=smooth(t/.16),settle=smooth((t-.12)/.42);
      for(const name of Object.keys(this.weights)){
        this.weights[name]=THREE.MathUtils.lerp(this.crashWeights[name],name==='Slide'?1:0,mix);
        this.actions[name].setEffectiveWeight(this.weights[name]);
      }
      this.actions.Run.setEffectiveTimeScale(0);
      this.mixer.update(dt);
      this.model.position.y=.035-.97;
      this.pivot.position.set(this.crashDirection*.29*settle,.97,-.24*settle);
      this.pivot.rotation.set(
        THREE.MathUtils.lerp(this.crashPitchStart,this.crashPitch,impact)*(1-.37*settle),
        this.crashDirection*.38*settle,
        -this.crashDirection*1.12*settle
      );
      // Bring the body down to the rail bed while retaining the initial stumble.
      const floor=this.lowestPoint();
      if(Number.isFinite(floor))this.pivot.position.y+=Math.max(0,.08-floor)-Math.max(0,floor-.08)*settle;
      return;
    }
    this.model.position.y=.035;
    this.pivot.position.set(0,0,0);
    this.pivot.rotation.z=0;
    this.pivot.rotation.y=0;
    const pose=mode==='roll'?'Slide':mode==='idle'?'Idle':'Run';
    if(mode!==this.mode&&(mode==='jump'||mode==='jetpack'))this.actions.Run.time=this.actions.Run.getClip().duration*.23;
    this.mode=mode;
    const alpha=1-Math.exp(-dt*(pose==='Slide'?34:19));
    for(const name of Object.keys(this.weights)){
      this.weights[name]+=((name===pose?1:0)-this.weights[name])*alpha;
      this.actions[name].setEffectiveWeight(this.weights[name]);
    }
    this.actions.Run.setEffectiveTimeScale(mode==='run'?Math.max(.85,state.speed/6):0);
    this.mixer.update(dt);
    const pitch=mode==='jump'?-.1:mode==='jetpack'?-.22:0;
    this.pivot.rotation.x+=(pitch-this.pivot.rotation.x)*alpha;
    if(this.sneakers!==sneakers){
      for(const foot of this.feet)if(foot)foot.scale.setScalar(sneakers?1.22:1);
      this.sneakers=sneakers;
    }
  }
}
