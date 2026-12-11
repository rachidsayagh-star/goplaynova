// Civilian police character uses the reliable runner skeleton with its own silhouette
// and a textile uniform: the POLICE lettering is printed in the skin's UV atlas.
class SubwayChase{
  constructor(scene,models){
    this.root=new THREE.Group();scene.add(this.root);this.root.visible=false;
    this.officer=new THREE.Group();this.dog=new THREE.Group();this.root.add(this.officer,this.dog);
    this.phase=0;this.distance=1.6;this.wasActive=false;this.catchBlend=0;
    const loader=new THREE.GLTFLoader();
    loader.load(models+'police-officer.glb',gltf=>{
      // Independent, full-bodied police character with its own face, uniform and
      // two smooth stride shapes. Nova's geometry and texture are never loaded here.
      const model=gltf.scene;
      model.rotation.y=Math.PI;
      model.scale.setScalar(1.12);
      model.position.y=1.07;
      this.officerMorphs=[];
      model.traverse(part=>{
        if(!part.isMesh)return;
        part.frustumCulled=false;
        if(part.morphTargetDictionary&&part.morphTargetInfluences){
          const a=part.morphTargetDictionary.StrideA,b=part.morphTargetDictionary.StrideB;
          if(a!==undefined&&b!==undefined)this.officerMorphs.push({mesh:part,a,b});
        }
      });
      this.officer.add(model);
      this.officerReady=this.officerMorphs.length>0;
    },undefined,e=>console.warn('Independent officer model unavailable',e));
    loader.load(models+'police-dog.glb',gltf=>{
      const model=gltf.scene;model.rotation.y=Math.PI;model.scale.setScalar(.51);model.position.y=.84217*.51;
      this.dog.add(model);this.dogBones={};this.dogRest={};
      model.traverse(o=>{if(o.isBone){this.dogBones[o.name]=o;this.dogRest[o.name]=o.rotation.x;}if(o.isSkinnedMesh)o.frustumCulled=false;});
    },undefined,e=>console.warn('Dog model unavailable',e));
  }
  update(dt,active,remaining,playerX,speed,state){
    if(!this.officerReady||!this.dogBones){this.root.visible=false;return;}
    const visible=active||state==='over'&&remaining>0;
    if(!visible){this.root.visible=false;this.wasActive=false;this.distance=1.6;return;}
    this.root.visible=true;
    if(!this.wasActive){
      this.wasActive=true;this.catchBlend=0;this.phase=0;
      for(const {mesh,a,b} of this.officerMorphs){mesh.morphTargetInfluences[a]=0;mesh.morphTargetInfluences[b]=0;}
    }
    if(state==='paused')return;
    const age=1-THREE.MathUtils.clamp(remaining/12,0,1);
    const target=state==='over'?1.1:1.6+age*2.7;
    this.distance+=(target-this.distance)*Math.min(1,dt*5);
    this.root.position.x+=(playerX-this.root.position.x)*Math.min(1,dt*8);
    this.officer.position.set(-.64,0,this.distance);
    this.dog.position.set(.61,0,this.distance-.28);
    this.catchBlend+=(+(state==='over')-this.catchBlend)*Math.min(1,dt*8);
    this.phase+=dt*Math.max(12,speed*.95);
    const t=this.phase,stride=1-this.catchBlend*.86;
    for(const {mesh,a,b} of this.officerMorphs){
      mesh.morphTargetInfluences[a]=Math.max(0,Math.sin(t))*stride;
      mesh.morphTargetInfluences[b]=Math.max(0,-Math.sin(t))*stride;
    }
    this.officer.position.y=.018+.025*Math.max(0,Math.sin(t*2))*stride;
    this.officer.rotation.x=-.055*stride;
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
