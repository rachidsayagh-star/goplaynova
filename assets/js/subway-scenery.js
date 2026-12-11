// Opaque static parts use vertex colors and share a draw call for each prop.
const RailScenery = (() => {
  const T = THREE;
  const paint = new T.MeshPhongMaterial({vertexColors:true, shininess:22, specular:0x272e32});
  const glass = new T.MeshPhongMaterial({
    vertexColors:true, shininess:94, specular:0xa2cecf, emissive:0x426071, emissiveIntensity:0.17
  });
  const lamp = new T.MeshBasicMaterial({vertexColors:true});
  const colors = new Map();
  function tint(hex) {
    if (!colors.has(hex)) colors.set(hex,new T.Color(hex).convertSRGBToLinear());
    return colors.get(hex);
  }

  class Batch {
    constructor(){ this.p=[]; this.c=[]; }
    quad(a,b,c,d,color) {
      const rgb=tint(color);
      for(const v of [a,b,c,a,c,d]) {
        this.p.push(...v);
        this.c.push(rgb.r,rgb.g,rgb.b);
      }
    }
    // Matching counterclockwise XY contours, ordered from rear to front.
    shell(sections,color) {
      for(let i=1;i<sections.length;i++) {
        const a=sections[i-1],b=sections[i];
        for(let j=0;j<a.length;j++) {
          const k=(j+1)%a.length;
          this.quad(a[j],a[k],b[k],b[j],color);
        }
      }
      for (const [ring,reverse] of [[sections[0],true],[sections[sections.length-1],false]]) {
        for(let i=1;i<ring.length-1;i++) {
          const points=reverse?[ring[0],ring[i+1],ring[i]]:[ring[0],ring[i],ring[i+1]];
          const rgb=tint(color);
          for(const v of points){this.p.push(...v);this.c.push(rgb.r,rgb.g,rgb.b);}
        }
      }
    }
    box(x,y,z,w,h,d,color,roll=0) {
      const co=Math.cos(roll),si=Math.sin(roll);
      const layers=[z-d/2,z+d/2].map(depth=>[[-w,-h],[w,-h],[w,h],[-w,h]].map(([u,v])=>
        [x+(u*co-v*si)/2,y+(u*si+v*co)/2,depth]));
      this.shell(layers,color);
    }
    wheel(x,y,z,r,length,color) {
      const rings=[x-length/2,x+length/2].map(px=>Array.from({length:12},(_,i)=>{
        const angle=i*Math.PI/6;
        return [px,y+r*Math.cos(angle),z+r*Math.sin(angle)];
      }));
      this.shell(rings,color);
    }
    mesh(material) {
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
      g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
      g.computeVertexNormals(); g.computeBoundingSphere();
      return new T.Mesh(g,material);
    }
  }
  const steel=0x536573,coal=0x202d3b,ivory=0xe7e1cc,orange=0xf08437;
  let metro,lowBarrier,portal,display;
  function routeDisplay() {
    if(display)return display;
    const c=document.createElement('canvas');c.width=256;c.height=48;
    const ctx=c.getContext('2d');ctx.fillStyle='#121d23';ctx.fillRect(0,0,256,48);
    ctx.fillStyle='#ffbb52';ctx.font='bold 32px monospace';ctx.textAlign='center';
    ctx.fillText('04  CENTRAL',128,35);
    const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;
    display=new T.MeshBasicMaterial({map:tex});
    return display;
  }
  function metroBody() {
    const group=new T.Group(), body=new Batch(), glazing=new Batch(),lights=new Batch();
    const section=(z,w,b,t,upper=w-.15)=>[[-w+.16,b,z],[w-.16,b,z],[w,b+.18,z],
      [w,t-.32,z],[upper,t,z],[-upper,t,z],[-w,t-.32,z],[-w,b+.18,z]];
    body.shell([section(-7.88,1.02,.67,3.02),section(-7.51,1.12,.6,3.19),
      section(6.26,1.12,.6,3.19),section(7.25,1.08,.63,2.94),
      section(7.78,.99,.72,2.03),section(7.96,.83,.83,1.44)],ivory);
    body.box(0,.54,-.25,1.87,.26,14.85,coal);
    body.box(0,.63,7.54,1.66,.23,.71,steel);
    body.box(0,.48,7.91,.33,.2,.46,coal);
    for(let s of [-1,1]) {
      const x=s*1.124;
      body.box(x,1.06,-.56,.031,.26,13.85,0x138e9c);
      body.box(x,.87,-.56,.035,.073,13.85,orange);
      body.box(x,2.05,-.58,.047,1.15,13.82,coal);
      for(let z of [-6.98,-5.95,-3.34,-2.28,.37,1.42,3.99,5.08,6.15]) {
        glazing.box(s*1.157,2.1,z,.049,.86,.87,0x436779);
        glazing.box(s*1.186,2.43,z,.011,.075,.81,0x7a97a2);
      }
      for(let z of [-4.65,-.98,2.72]) {
        body.box(s*1.154,1.72,z,.084,2.1,1.40,0xafbab9);
        body.box(s*1.20,1.75,z,.018,2.0,.045,coal);
        for(let k of [-.34,.34])glazing.box(s*1.206,2.13,z+k,.021,.81,.48,0x304c5a);
        body.box(s*1.20,.66,z,.17,.1,1.37,steel);
      }
      for(let z of [-5.4,-4.17,4.02,5.25]) {
        body.wheel(s*.85,.42,z,.36,.30,coal);
        body.wheel(s*1.014,.42,z,.19,.055,steel);
      }
      for(let z of [-4.79,4.63])body.box(s*.94,.46,z,.22,.27,1.22,steel);
      // Bevelled nose corner lamp housing and its recessed light strips.
      body.box(s*.615,1.37,7.972,.44,.25,.11,coal);
      lights.box(s*.615,1.40,8.034,.32,.063,.02,0xffe3a0);
      lights.box(s*.615,1.30,8.034,.18,.036,.02,0xffb662);
    }
    // The windshield follows two sloping planes around the cab centre pillar.
    const outline=[[-.94,2.01,7.817],[.94,2.01,7.817],[.89,2.88,7.315],[-.89,2.88,7.315]];
    body.quad(...outline,coal);
    for(const s of [-1,1]){
      const x1=s<0?-.855:.034, x2=s<0?-.034:.855;
      glazing.quad([x1,2.09,7.79],[x2,2.09,7.79],[x2*.94,2.81,7.378],[x1*.94,2.81,7.378],0x344f64);
      glazing.quad([x1*.94,2.70,7.446],[x2*.94,2.70,7.446],[x2*.94,2.79,7.398],[x1*.94,2.79,7.398],0x6c8992);
    }
    // Forward route box with a legible illuminated destination blind.
    body.box(0,2.995,7.04,1.41,.235,.49,coal);
    const sign=new T.Mesh(new T.PlaneGeometry(1.30,.193),routeDisplay());
    sign.position.set(0,3.00,7.291);group.add(sign);
    body.box(0,1.23,7.99,.53,.27,.055,0x168695);
    for(let z of [-4.1,1.4]) {
      body.box(0,3.32,z,1.43,.27,2.46,0x909da2);
      for(let j=-5;j<=5;j++)body.box(0,3.465,z+j*.174,1.13,.035,.069,steel);
    }
    group.add(body.mesh(paint),glazing.mesh(glass),lights.mesh(lamp));
    return group;
  }
  function train(glowTexture) {
    if(!metro)metro=metroBody();
    const group=metro.clone();
    const warn=new T.Sprite(new T.SpriteMaterial({map:glowTexture,color:0xff743c,
      transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));
    warn.position.set(0,3.05,7.38);warn.scale.set(.80,.80,1);group.add(warn);
    group.userData={sideMat:glass,frontMat:glass,warn};
    return group;
  }
  function barrier() {
    if(lowBarrier)return lowBarrier.clone();
    const b=new Batch(),glints=new Batch(),g=new T.Group();
    for(const x of [-.81,.81]){
      b.box(x,.08,0,.33,.16,.83,coal);
      b.box(x,.54,0,.135,.94,.18,steel);
      b.box(x,.88,0,.18,.15,.25,0x374758);
    }
    b.box(0,.39,0,1.84,.14,.16,steel);
    b.box(0,.845,0,1.96,.39,.195,0xf5af36);
    for(const s of [-1,1]) {
      for(const x of [-.65,-.32,.01,.34,.67]) b.box(x,.845,s*.102,.145,.335,.019,0x302c2c,-.53);
      for(const x of [-.91,.91])glints.box(x,.846,s*.117,.068,.22,.027,0xffeed9);
    }
    g.add(b.mesh(paint),glints.mesh(lamp));lowBarrier=g;
    return g.clone();
  }
  function overhead(){
    if(portal)return portal.clone();
    const b=new Batch(),l=new Batch(),g=new T.Group();
    for(const x of [-1.055,1.055]) {
      b.box(x,.075,0,.25,.15,.51,coal);
      b.box(x,1.31,0,.125,2.51,.22,steel);
      for(let k=0;k<4;k++)b.box(x,.32+.25*k,0,.135,.11,.23,k%2?coal:orange);
    }
    b.box(0,2.40,0,2.19,.25,.40,0x344e5b);
    b.box(0,1.96,0,2.03,.67,.34,coal);
    for(const s of [-1,1]) {
      b.box(0,2.223,s*.184,2.05,.085,.032,orange);
      for(const x of [-.65,.65]) {
        l.box(x,1.955,s*.191,.26,.078,.035,0xffbf48,-.53);
        l.box(x+.205,1.955,s*.191,.26,.078,.035,0xffbf48,.53);
      }
      for(const y of [1.92,2.09]) {
        l.box(-.093,y,s*.19,.23,.070,.036,0x93f7ea,-.57);
        l.box(.093,y,s*.19,.23,.070,.036,0x93f7ea,.57);
      }
    }
    g.add(b.mesh(paint),l.mesh(lamp));portal=g;
    return g.clone();
  }
  function building(w,h,side,index) {
    const b=new Batch(),inner=-side,edge=w/2,base=-h/2,roof=h/2,street=inner*edge;
    const stone=[0xb4a787,0x7f9caa,0xc79778,0x9497ad][index%4];
    const accent=[0x228d88,0xa25441,0x566da2,0xbe874c][index%4];
    b.box(0,roof+.14,0,w+.36,.34,11.36,stone);
    b.box(inner*.42,roof+.64,-1.05,w*.58,1.0,5.3,0x607480);
    for(const z of [-3.1,2.8]) {
      b.box(inner*.73,roof+1.28,z,1.19,.64,1.93,steel);
      for(let k=-2;k<=2;k++)b.box(inner*.73,roof+1.62,z+k*.29,.99,.042,.083,coal);
    }
    b.box(street,base+2.57,0,.47,.21,11.24,stone);
    for(const z of [-4.02,-1.35,1.32,3.99]){
      b.box(street+inner*.053,base+1.22,z,.14,2.37,2.18,0x393e47);
      b.box(street+inner*.15,base+1.39,z,.1,1.87,1.93,0x497078);
      b.box(street+inner*.24,base+1.22,z,.061,2.33,.075,stone);
    }
    b.box(street+inner*.72,base+2.81,0,1.51,.17,9.77,accent);
    b.box(street+inner*1.43,base+2.70,0,.10,.29,9.86,accent);
    for(let level=4.05;level<h-.88;level+=3.35){
      const y=base+level;
      b.box(0,y,5.48,w+.16,.15,.42,stone);
      b.box(street+inner*.09,y,0,.29,.16,10.98,stone);
      if(index%3!==0) {
        for(const z of [-3.32,2.92]) {
          b.box(street+inner*.39,y+.025,z,.79,.18,2.62,stone);
          b.box(street+inner*.76,y+.69,z,.075,.08,2.58,steel);
          for(const dz of [-1.24,-.42,.42,1.24])
            b.box(street+inner*.76,y+.37,z+dz,.054,.62,.054,steel);
        }
      }else{
        for(let x of [-w*.27,w*.27]) {
          b.box(x,y+.03,5.66,1.67,.18,.73,stone);
          b.box(x,y+.49,5.97,1.66,.59,.11,accent);
        }
      }
    }
    for(const z of [-5.36,5.36]) b.box(street,0,z,.29,h,.27,stone);
    if(index%3===1){
      b.box(street+inner*.61,base+4.69,4.06,1.24,.2,.21,steel);
      b.box(street+inner*.99,base+3.96,4.06,.50,1.50,.78,accent);
      for(let k=-1;k<=1;k++)b.box(street+inner*1.007,base+3.96+k*.32,4.47,.30,.071,.042,ivory);
    }
    return b.mesh(paint);
  }
  // Covered pedestrian crossing above the catenary, anchored beyond the outer tracks.
  function footbridge(){
    const frame=new Batch(), panes=new Batch();
    frame.box(0,7.65,0,23,.34,2.3,coal);
    frame.box(0,9.86,0,23.4,.18,2.58,0x65838a);
    for(const z of [-1.04,1.04]){
      frame.box(0,7.99,z,23,.36,.15,0x27858b);
      frame.box(0,9.68,z,23,.16,.16,0x27858b);
      for(let i=0;i<10;i++){
        const x=(i-4.5)*2.25;
        frame.box(x-1.1,8.85,z,.10,1.69,.14,steel);
        frame.box(x,8.85,z,2.71,.092,.15,ivory,i%2?.63:-.63);
        // Open top lights and posts let the sky remain visible through the bridge.
        panes.box(x,8.30,z,2.12,.41,.075,0x557a80);
      }
    }
    for(const x of [-9.3,9.3]){
      for(const z of [-.85,.85])frame.box(x,3.85,z,.38,7.6,.42,steel);
      frame.box(x,7.34,0,1.04,.34,2.52,0x54737c);
    }
    const g=new T.Group();g.add(frame.mesh(paint),panes.mesh(glass));return g;
  }
  // Station furniture and greenery in a single batched mesh per recycled platform group.
  function streetDetail(index){
    const b=new Batch(),g=new T.Group();
    b.box(0,.20,-2,.70,.40,1.15,0x626d72);
    b.box(0,.53,-2,.62,.26,1.02,0x345947);
    for(const z of [-2.30,-1.78]){
      b.box(0,1.18,z,.12,1.3,.12,0x79553a);
      for(let i=0;i<3;i++)b.box(0,1.75+i*.29,z,.58-i*.12,.45,.64-i*.13,[0x365e43,0x547f46,0x7ca151][i]);
    }
    b.box(0,.47,.15,.68,.13,1.38,0x936947);
    b.box(.28,.74,.15,.10,.44,1.38,0x936947);
    for(const z of [-.35,.65])b.box(0,.23,z,.49,.46,.12,steel);
    b.box(0,.65,2.4,.62,1.30,.72,0x314952);
    b.box(-.32,.83,2.4,.055,.68,.50,0x88c8bd);
    b.box(-.36,1.26,2.4,.08,.14,.58,orange);
    g.add(b.mesh(paint));return g;
  }
  function cityCar(index){
    const b=new Batch(),windows=new Batch(),light=new Batch();
    const color=[0xad554a,0x3e7d9a,0xcca85e,0x788e81][index%4];
    b.box(0,.49,0,1.38,.53,3.05,color);
    const cabin=(z,w,top)=>[[-w,.69,z],[w,.69,z],[w,top,z],[-w,top,z]];
    b.shell([cabin(-.94,.59,.76),cabin(-.58,.53,1.07),cabin(.55,.53,1.07),cabin(.91,.59,.76)],color);
    b.box(0,1.07,0,1.05,.10,1.14,color);
    for(const x of [-.58,.58]){
      windows.box(x,.91,0,.035,.31,1.15,0x324d61);
      for(const z of [-.98,.98])b.wheel(x,.25,z,.255,.22,coal);
    }
    windows.box(0,.87,-.69,.97,.30,.045,0x324d61);
    windows.box(0,.87,.69,.97,.30,.045,0x324d61);
    for(const x of [-.45,.45]){
      light.box(x,.52,-1.54,.30,.13,.06,0xffffca);
      light.box(x,.52,1.54,.30,.13,.06,0xff4840);
    }
    const g=new T.Group();g.add(b.mesh(paint),windows.mesh(glass),light.mesh(lamp));return g;
  }
  return {train,barrier,overhead,building,footbridge,streetDetail,cityCar};
})();
