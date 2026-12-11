/* Three.js r128, classic script. Requires the global THREE and browser canvas.
 *
 * const runner = createRunnerCharacter({ hoodieColor: "#e56a38" });
 * scene.add(runner.group);
 * runner.group.rotation.y = Math.PI;   // for a game travelling toward -Z
 * runner.update(deltaSeconds, playerState);
 *
 * dt is in seconds. speed is in world units/second (default run speed 6).
 * laneLean is -1..1 in character-local X. verticalVelocity is positive going up.
 * options.rollDuration is the duration of one complete flip, in seconds.
 * Use a HemisphereLight and a directional key light for the painted materials.
 */
function createRunnerCharacter(options) {
  "use strict";
  options = options || {};
  const T = THREE, PI = Math.PI, TAU = PI * 2;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const group = new T.Group();
  group.name = "Runner";

  const outfit = Object.assign({
    skin: "#b97952", hair: "#332322", capColor: "#217f85",
    hoodieColor: "#df6339", pantsColor: "#365678", shoeColor: "#277e87",
    accessory: "cap"
  }, options.outfit || {});
  Object.keys(outfit).forEach(k => {
    if (options[k] !== undefined) outfit[k] = options[k];
  });

  // Lambert keeps lighting inexpensive on mobile. Canvas paint supplies the
  // stitch, weave, panel and highlight detail without normal or roughness maps.
  function material(color, map) {
    return new T.MeshLambertMaterial({ color: color, map: map || null });
  }
  function painted(name) {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const texture = new T.CanvasTexture(c);
    texture.encoding = T.sRGBEncoding;
    texture.name = "Runner " + name;
    return { ctx: c.getContext("2d"), tex: texture, mat: material(0xffffff, texture) };
  }
  const face = painted("face"), fabric = painted("hoodie");
  const denim = painted("denim"), shoes = painted("sneakers"), bag = painted("pack");
  const skin = material(outfit.skin), hair = material(outfit.hair);
  const cap = material(outfit.capColor), cloth = material(outfit.hoodieColor);
  const ink = material("#29303d"), cream = material("#f5e5be");
  const rubber = material("#403c42"), packTrim = material("#924c33");
  const metal = material("#778a97"), visor = material("#23394b");
  const mint = material("#80e1ce");

  // Canvas coordinates are in a 512-square UV atlas. The lathed garments
  // face forward at u=.5; SphereGeometry faces forward at u=.25.
  function line(c, color, width, points) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = c.lineJoin = "round";
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.stroke();
  }
  function oval(c, x, y, rx, ry, color) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, TAU);
    c.fill();
  }
  function quad(c, color, width, x, y, cx, cy, ex, ey) {
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(cx, cy, ex, ey);
    c.strokeStyle = color; c.lineWidth = width; c.lineCap = "round"; c.stroke();
  }
  function base(p, color, grain) {
    const c = p.ctx;
    c.fillStyle = color; c.fillRect(0, 0, 512, 512);
    const shade = c.createLinearGradient(0, 0, 0, 512);
    shade.addColorStop(0, "rgba(255,245,211,.16)");
    shade.addColorStop(.48, "rgba(255,255,255,0)");
    shade.addColorStop(1, "rgba(23,17,38,.23)");
    c.fillStyle = shade; c.fillRect(0, 0, 512, 512);
    // Repeatable grain, including after changing away from and back to a color.
    let seed = 97;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    c.fillStyle = "rgba(255,249,221,.11)";
    for (let i = 0; i < grain; i++) c.fillRect(random()*512, random()*512, 2, 1);
    p.tex.needsUpdate = true;
    return c;
  }
  function paintFace() {
    const c = base(face, outfit.skin, 500);
    for (const s of [-1, 1]) {
      const x = 128 + s * 32;
      oval(c, x + s*7, 289, 14, 8, "rgba(193,76,65,.35)");
      oval(c, x, 254, 15, 13, "#483139");
      oval(c, x, 257, 14, 11, "#ffedd9");
      oval(c, x, 256, 7, 10, "#513a32");
      oval(c, x, 256, 4, 7, "#282631");
      oval(c, x-2, 252, 2.7, 3, "#fff9ec");
      quad(c, outfit.hair, 6, x-13, 233+s*2, x, 222, x+13, 232-s*2);
    }
    quad(c, "#814539", 4, 112, 311, 128, 325, 144, 308);
    quad(c, "rgba(255,217,185,.7)", 2, 121, 323, 129, 326, 136, 321);
  }
  function paintHoodie() {
    const c = base(fabric, outfit.hoodieColor, 10500);
    line(c, "rgba(57,36,49,.52)", 7, [256,38,256,482]);
    line(c, "#dbc6a5", 2, [257,40,257,477]);
    for (let y=53; y<475; y+=7) c.fillRect(253,y,5,2);
    line(c, "rgba(78,45,48,.6)", 4, [194,380,209,326,248,326]);
    line(c, "rgba(78,45,48,.6)", 4, [264,326,303,326,318,380]);
    line(c, "#ffdc9f", 5, [278,193,287,176,296,193,287,188,278,193]);
    for (let x=0; x<512; x+=6)
      line(c,"rgba(52,38,52,.24)",2,[x,449,x,488]);
  }
  function paintDenim() {
    const c = base(denim, outfit.pantsColor, 22000);
    for (let x=-512; x<512; x+=6)
      line(c,"rgba(255,255,255,.045)",1,[x,512,x+512,0]);
    for (const x of [127,385]) {
      line(c,"rgba(19,26,44,.55)",6,[x,0,x+3,280,x,512]);
      c.setLineDash([5,5]);
      line(c,"#c69b66",1.8,[x+4,0,x+7,280,x+4,512]);
      c.setLineDash([]);
    }
    for (const y of [180,208,346])
      quad(c,"rgba(224,226,219,.13)",5,195,y,229,y+13,254,y+8);
    c.fillStyle="rgba(23,32,54,.28)"; c.fillRect(0,467,512,45);
    line(c,"#aa896a",2,[0,473,512,473]);
  }
  function paintShoes() {
    const c = base(shoes, outfit.shoeColor, 4000);
    for (const s of [-1,1]) {
      line(c,"#293c4c",17,[256+s*32,75,256+s*57,211,256+s*104,342]);
      line(c,"#f5deae",7,[256+s*62,218,256+s*87,248,256+s*119,201]);
    }
    for (let y=104; y<=221; y+=35) {
      line(c,"#493b40",9,[232,y+4,281,y+9]);
      line(c,"#fff0d1",6,[232,y,281,y+5]);
    }
    // Heel tab crosses the UV seam and reads from the chase camera.
    c.fillStyle="#f1c475";
    c.fillRect(0,92,16,207); c.fillRect(496,92,16,207);
  }
  function paintPack() {
    const c=base(bag,"#294860",11500);
    line(c,"#db9254",19,[145,360,215,298,270,302,368,217]);
    for (const x of [168,344]) {
      quad(c,"#19595e",10,x,83,x+(x<256?-22:22),265,x,435);
      quad(c,"#79b2a2",2,x+3,83,x+(x<256?-19:25),265,x+3,435);
    }
    quad(c,"#173e49",12,181,218,256,192,331,218);
    quad(c,"#e8b779",3,181,215,256,189,331,215);
    line(c,"#e1ad66",6,[310,208,307,239]);
    oval(c,256,312,28,30,"#e3b271");
    line(c,"#23535b",5,[236,323,249,302,257,314,265,299,277,322]);
  }
  paintFace(); paintHoodie(); paintDenim(); paintShoes(); paintPack();

  function pivot(parent,x,y,z,name) {
    const p=new T.Bone(); p.position.set(x,y,z); parent.add(p);
    if(name) p.name=name;
    return p;
  }
  function mesh(parent,g,m,x,y,z,sx,sy,sz) {
    const o=new T.Mesh(g,m);
    o.position.set(x,y,z); o.scale.set(sx,sy,sz);
    o.castShadow=!!options.castShadow;
    parent.add(o); return o;
  }
  const sphere=new T.SphereGeometry(1,10,7);
  const bead=new T.SphereGeometry(1,8,5);
  function egg(p,m,x,y,z,rx,ry,rz,g) {
    return mesh(p,g||sphere,m,x,y,z,rx,ry,rz);
  }
  // Each [height,radius] profile is listed bottom to top. Explicit profile
  // spacing also gives the illustrator control over how the paint wraps.
  function lathe(rows,n) {
    const g=new T.LatheGeometry(rows.map(r=>new T.Vector2(r[1],r[0])),n);
    g.rotateY(PI);
    return g;
  }
  const hoodieG=lathe([[-.06,.04],[-.04,.255],[.015,.293],[.10,.30],
    [.27,.285],[.43,.315],[.49,.26],[.53,.14],[.535,.035]],16);
  const limbG=lathe([[-1,.025],[-.94,.80],[-.75,.93],[-.35,1],
    [-.12,.98],[-.025,.78],[0,.025]],10);
  const shinG=lathe([[-1,.06],[-.97,.85],[-.85,.87],[-.81,.78],
    [-.42,1],[-.15,.93],[-.035,.79],[0,.06]],10);
  const bootG=lathe([[0,.04],[.01,.84],[.04,.98],[.085,1],
    [.14,.85],[.185,.55],[.195,.06]],12);
  const packG=lathe([[-1,.08],[-.96,.76],[-.72,.96],[-.15,1],
    [.55,.97],[.84,.83],[.98,.53],[1,.08]],14);
  const bandG=lathe([[-.5,.96],[-.4,1],[.4,1],[.5,.96]],10);
  const rodG=new T.CylinderGeometry(1,1,1,6);
  const up=new T.Vector3(0,1,0);
  function cord(p,m,r,x1,y1,z1,x2,y2,z2) {
    const d=new T.Vector3(x2-x1,y2-y1,z2-z1);
    const o=mesh(p,rodG,m,(x1+x2)/2,(y1+y2)/2,(z1+z2)/2,r,d.length(),r);
    o.quaternion.setFromUnitVectors(up,d.normalize());
    return o;
  }

  const motion=pivot(group,0,0,0,"Landing scale");
  const spin=pivot(motion,0,.98,0,"Tumble pivot");
  const hips=pivot(spin,0,-.16,0,"Hips");
  const chest=pivot(hips,0,.08,0,"Chest");
  mesh(chest,hoodieG,fabric.mat,0,.015,0,1,1,.78);
  egg(hips,denim.mat,0,.015,0,.265,.142,.189);
  egg(chest,cloth,0,.121,.185,.198,.103,.064);
  for(const s of [-1,1]) {
    cord(chest,cream,.006,s*.175,.13,.225,s*.127,.178,.224);
    cord(chest,cream,.009,s*.075,.493,.128,s*.097,.345,.213);
  }
  cord(chest,ink,.005,0,.063,.241,0,.191,.248);
  egg(chest,skin,0,.526,0,.105,.134,.10);
  const hood=egg(chest,cloth,0,.49,-.112,.267,.149,.19);
  hood.rotation.x=.25;
  const collarG=new T.TorusGeometry(.137,.031,5,16);
  const collar=mesh(chest,collarG,cloth,0,.521,-.008,1,1,1);
  collar.rotation.x=PI/2;

  const head=pivot(chest,0,.553,.012,"Head");
  const human=pivot(head,0,0,0);
  egg(human,face.mat,0,.182,.012,.214,.252,.199,new T.SphereGeometry(1,20,14));
  egg(human,skin,0,.157,.202,.046,.044,.049,bead);
  for(const s of [-1,1]) {
    egg(human,skin,s*.207,.178,.006,.048,.064,.038,bead);
    egg(human,hair,s*.182,.231,.037,.029,.074,.053,bead);
  }
  egg(human,hair,0,.258,-.082,.212,.157,.152);
  for(let i=-2;i<=2;i++) {
    const lock=egg(human,hair,i*.067,.324-Math.abs(i)*.014,.113,
      .065,.061,.064,bead);
    lock.rotation.z=-.29;
  }
  // Tapered locks break up the hairline below the cap in the chase view.
  for(let i=-3;i<=3;i++){
    const x=i*.047, z=-.206+.062*(i/3)**2;
    const lock=egg(human,hair,x,.220+.017*Math.abs(i),z,.051,.072,.042,bead);
    lock.rotation.z=.43+i*.09;
  }
  const hat=pivot(human,0,.293,-.006);
  const crownG=lathe([[0,.94],[.09,1],[.38,.98],[.69,.82],[.91,.52],[1,.045]],16);
  mesh(hat,crownG,cap,0,0,0,.232,.173,.221);
  mesh(hat,bandG,cap,0,.01,0,.232,.028,.22);
  egg(hat,cap,0,.174,0,.023,.014,.023,bead);
  // Curved bill with a contrasting underside, shaped as a shallow crescent.
  function billGeometry() {
    const pos=[], idx=[];
    for(let i=0;i<=12;i++) {
      const a=mix(-1.19,1.19,i/12), t=Math.cos(a);
      for(let k=0;k<2;k++)
        pos.push(Math.sin(a)*(.219+k*.026),.012+.027*t-k*.023*t,
          .185*t+k*.159*t);
      if(i<12) { const j=i*2; idx.push(j,j+1,j+2,j+1,j+3,j+2); }
    }
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const billG=billGeometry();
  mesh(hat,billG,cap,0,0,0,1,1,1);
  const under=material("#344850"); under.side=T.BackSide;
  mesh(hat,billG,under,0,-.003,0,1,1,1);
  egg(hat,ink,0,.025,-.212,.078,.026,.011,bead);
  cord(hat,cream,.009,-.055,.017,-.221,.055,.017,-.221);
  const bun=pivot(human,0,.359,-.114);
  egg(bun,cap,0,.008,0,.093,.072,.084);
  egg(bun,hair,0,.071,-.018,.116,.107,.11);
  const cats=pivot(human,0,.332,0);
  const earG=new T.ConeGeometry(1,1,5);
  for(const s of [-1,1]) {
    const e=mesh(cats,earG,hair,s*.134,.068,-.012,.083,.17,.069);
    e.rotation.z=-s*.19;
    const inner=mesh(cats,earG,cap,s*.135,.068,.03,.046,.102,.027);
    inner.rotation.z=e.rotation.z;
  }
  const robot=pivot(head,0,.182,0);
  egg(robot,metal,0,0,0,.235,.224,.211);
  egg(robot,visor,0,.015,.14,.198,.117,.094);
  for(const s of [-1,1]) {
    egg(robot,mint,s*.079,.022,.223,.034,.019,.011,bead);
    egg(robot,ink,s*.214,0,0,.042,.074,.069,bead);
    egg(robot,mint,s*.087,.045,-.195,.028,.012,.013,bead);
  }

  // Backpack front panel faces the player looking at the runner's back.
  const pack=pivot(chest,0,.255,-.191,"Backpack");
  const shell=mesh(pack,packG,bag.mat,0,0,-.055,.188,.211,.120);
  shell.rotation.y=PI;
  pack.rotation.z=-.065;
  const pocket=mesh(pack,packG,bag.mat,0,-.060,-.144,.151,.103,.055);
  pocket.rotation.y=PI;
  for(const s of [-1,1]) {
    cord(chest,packTrim,.027,s*.151,.41,-.214,s*.188,.504,-.05);
    cord(chest,packTrim,.027,s*.188,.504,-.05,s*.203,.454,.134);
    cord(chest,packTrim,.024,s*.203,.454,.134,s*.211,.154,.157);
    cord(chest,packTrim,.022,s*.211,.154,.157,s*.205,.087,-.121);
  }

  // Tailored rings share vertices across each bending joint. Ring positions are
  // in the garment parent's bind space; weights blend adjacent animated bones.
  function garment(parent, bones, rings, mat, side, isSleeve) {
    const positions=[], uv=[], indices=[], weights=[], boneIds=[], colors=[];
    const sides=12;
    for (let r=0; r<rings.length; r++) {
      const [cx,y,cz,rx,rz,j,w]=rings[r];
      for(let k=0;k<=sides;k++) {
        const u=k/sides, a=2*Math.PI*u;
        positions.push(side*cx+rx*Math.sin(a),y,cz-rz*Math.cos(a));
        uv.push(u,1-r/(rings.length-1));
        boneIds.push(j,j+1,0,0); weights.push(1-w,w,0,0);
        const stripe=isSleeve && (r===4 || r===5);
        const tone=r===rings.length-2?.70:(.93+.07*Math.cos(a-.8));
        colors.push(stripe?1:tone,stripe?.86:tone,stripe?.65:tone);
        if(k<sides && r+1<rings.length){
          const i=r*(sides+1)+k, b=i+sides+1;
          indices.push(i,i+1,b,i+1,b+1,b);
        }
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    g.setAttribute("skinIndex",new T.Uint16BufferAttribute(boneIds,4));
    g.setAttribute("skinWeight",new T.Float32BufferAttribute(weights,4));
    g.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    g.setIndex(indices); g.computeVertexNormals();
    const normals=g.attributes.normal;
    for(let r=0;r<rings.length;r++){
      const a=r*(sides+1),b=a+sides;
      const n=new T.Vector3(normals.getX(a)+normals.getX(b),
        normals.getY(a)+normals.getY(b),normals.getZ(a)+normals.getZ(b)).normalize();
      normals.setXYZ(a,n.x,n.y,n.z); normals.setXYZ(b,n.x,n.y,n.z);
    }
    const m=new T.SkinnedMesh(g,mat);
    parent.add(m); group.updateMatrixWorld(true);
    m.bind(new T.Skeleton(bones)); m.frustumCulled=false;
    m.castShadow=!!options.castShadow;
  }
  const sleeveMat=cloth.clone(), trousersMat=denim.mat.clone();
  for(const m of [sleeveMat,trousersMat]) { m.skinning=true; m.vertexColors=true; }
  const arms=[], legs=[];
  const thighLength=.365, shinLength=.36, ankleHeight=.119;
  for(let i=0;i<2;i++) {
    const s=i===0?-1:1;
    const shoulder=pivot(chest,s*.267,.423,0,"Shoulder "+s);



    const elbow=pivot(shoulder,0,-.234,0,"Elbow "+s);


    egg(elbow,skin,0,-.251,.012,.067,.081,.064,bead);
    egg(elbow,skin,-s*.050,-.23,.048,.028,.048,.028,bead);
    garment(chest,[chest,shoulder,elbow],[
      [.185,.492,-.004,.048,.070,0,.12],[.241,.480,-.006,.080,.100,0,.48],
      [.282,.445,0,.093,.107,0,.86],[.293,.375,.003,.095,.102,0,1],
      [.296,.327,.002,.090,.096,0,1],[.295,.316,.002,.089,.095,0,1],
      [.293,.247,0,.077,.081,1,.16],[.291,.193,-.004,.074,.075,1,.50],
      [.290,.155,.004,.083,.083,1,.83],[.285,.104,.011,.079,.081,1,1],
      [.277,.029,.013,.065,.068,1,1],[.273,.008,.012,.059,.064,1,1],
      [.271,-.014,.011,.059,.064,1,1]],sleeveMat,s,true);
    arms.push({ shoulder, elbow });

    const hip=pivot(hips,s*.134,0,0,"Hip "+s);

    const knee=pivot(hip,0,-thighLength,0,"Knee "+s);

    const ankle=pivot(knee,0,-shinLength,0,"Ankle "+s);
    mesh(ankle,bootG,shoes.mat,0,-.103,.045,.106,1,.185);
    egg(ankle,cream,0,-.074,.163,.091,.042,.088,bead);
    egg(ankle,cream,0,-.089,.051,.114,.030,.203);
    egg(ankle,rubber,0,-.105,.051,.109,.014,.198);
    for(let j=0;j<4;j++)
      egg(ankle,packTrim,0,-.116,-.057+j*.067,
        j===0?.066:.079,.004,.013,bead);
    garment(hips,[hips,hip,knee],[
      [.118,.062,0,.126,.153,0,.28],[.133,.002,.003,.131,.148,0,.78],
      [.141,-.102,.005,.127,.140,0,1],[.145,-.204,.006,.109,.119,0,1],
      [.144,-.293,.010,.093,.103,1,.15],[.142,-.359,.012,.089,.101,1,.49],
      [.141,-.409,.002,.092,.089,1,.82],[.140,-.474,-.012,.095,.096,1,1],
      [.137,-.568,-.016,.084,.086,1,1],[.136,-.651,-.007,.072,.072,1,1],
      [.135,-.675,0,.075,.076,1,1],[.134,-.696,0,.069,.071,1,1]],
      trousersMat,s,false);
    legs.push({hip,knee,ankle});
  }

  function accessory() {
    const a=outfit.accessory;
    human.visible=a!=="robotHead";
    robot.visible=!human.visible;
    hat.visible=a==="cap"; bun.visible=a==="bun"; cats.visible=a==="catEars";
  }
  accessory();
  function setOutfit(config) {
    if(!config) return;
    function changed(key) {
      if(config[key]===undefined || config[key]===outfit[key]) return false;
      outfit[key]=config[key]; return true;
    }
    const skinChanged=changed("skin"), hairChanged=changed("hair");
    if(skinChanged) skin.color.set(outfit.skin);
    if(hairChanged) hair.color.set(outfit.hair);
    if(skinChanged || hairChanged) paintFace();
    if(changed("capColor")) cap.color.set(outfit.capColor);
    if(changed("hoodieColor")) { cloth.color.set(outfit.hoodieColor); sleeveMat.color.copy(cloth.color); paintHoodie(); }
    if(changed("pantsColor")) paintDenim();
    if(changed("shoeColor")) paintShoes();
    if(changed("accessory")) accessory();
  }

  let phase=0, time=0, lastMode="", lastGround=true, fallSpeed=0, squash=0;
  let flipTime=0, flipLength=1, flipTurns=0, flipKind="", restAngle=0;
  const rollDuration=Math.max(.18,Number(options.rollDuration)||.68);
  const empty={};
  function smooth(t) { t=clamp(t,0,1); return t*t*(3-2*t); }

  function update(dt,state) {
    state=state||empty;
    if(!(dt>0) || !Number.isFinite(dt)) return;
    // Substeps preserve contact timing and damping on slower phones.
    let remaining=Math.min(dt,.25);
    while(remaining>1e-7) {
      const h=Math.min(remaining,1/60);
      remaining-=h;
      const mode=state.mode||"run", run=mode==="run";
      const jump=mode==="jump", jet=mode==="jetpack", crash=mode==="crash";
      const speed=Number.isFinite(state.speed)?Math.abs(state.speed):6;
      const lean=clamp(state.laneLean||0,-1,1), vy=state.verticalVelocity||0;
      const grounded=state.grounded===undefined?!(jump||jet):!!state.grounded;
      const a=1-Math.exp(-15*h), fast=1-Math.exp(-27*h);
      time+=h;
      if(!grounded) fallSpeed=Math.max(fallSpeed,-vy);
      if(grounded && !lastGround) {
        squash=clamp(.035+fallSpeed*.009,.035,.145); fallSpeed=0;
      }
      lastGround=grounded;
      squash*=Math.exp(-9*h);
      motion.scale.set(1+squash*.48,1-squash,1+squash*.48);

      if(crash && mode!==lastMode) {
        // Offset from the current orientation even if a crash interrupts a roll.
        restAngle=spin.rotation.x;
        flipTime=0; flipLength=crash?rollDuration*1.28:rollDuration;
        flipTurns=crash?.82:1; flipKind=mode;
      }
      lastMode=mode;
      let tuck=0, bank=0;
      if(flipKind) {
        flipTime=Math.min(flipTime+h,flipLength);
        const t=flipTime/flipLength;
        spin.rotation.x=restAngle+TAU*flipTurns*smooth(t);
        tuck=smooth(t/.19)*(1-smooth((t-.78)/.22));
        if(flipKind==="crash") bank=.83*Math.sin(t*PI*.82);
        if(t>=1) {
          spin.rotation.x=Math.atan2(Math.sin(spin.rotation.x),Math.cos(spin.rotation.x));
          flipKind=""; restAngle=0;
        }
      } else {
        spin.rotation.x=mix(spin.rotation.x,crash?-1.13:0,a);
        if(crash) bank=.47;
        if(mode==="roll") bank=-.45;
      }
      spin.rotation.z=mix(spin.rotation.z,bank,a);
      const stride=run?clamp(speed/6,0,1.28):0;
      const cycles=clamp(1.22+speed*.085,1.22,2.45);
      if(run) phase=(phase+h*cycles*Math.min(1,speed*2))%1;
      const swing=Math.cos(TAU*phase), bounce=Math.sin(TAU*phase)**2;
      const breath=Math.sin(time*2.6);
      const lift=clamp(vy/7,-1,1);
      const idleY=.005*breath;
      const hipY=.82+(run?stride*(.038*bounce-.021):idleY);
      spin.position.y=mix(spin.position.y,(mode==="roll"?.45:.98)-.24*tuck-(crash?.13:0),a);
      hips.position.y=mix(hips.position.y,hipY-.98,a);
      hips.rotation.y=mix(hips.rotation.y,-swing*.105*stride,a);
      chest.rotation.y=mix(chest.rotation.y,swing*.21*stride,a);
      chest.rotation.x=mix(chest.rotation.x,.045+.105*stride+
        .54*tuck+(mode==="roll"?-.84:0)+(jet?.19:0)+(jump?.09:0),a);
      chest.rotation.z=mix(chest.rotation.z,-lean*.23+.027*swing*stride,a);
      head.rotation.y=mix(head.rotation.y,-chest.rotation.y*.53,a);
      head.rotation.z=mix(head.rotation.z,-chest.rotation.z*.45,a);
      head.rotation.x=mix(head.rotation.x,-.055-.058*stride+
        .025*bounce*stride+.29*tuck+(jump?-.09*lift:0),a);
      pack.rotation.x=mix(pack.rotation.x,-.036*bounce*stride-.035*tuck,a);

      for(let i=0;i<2;i++) {
        const s=i===0?-1:1, p=(phase+i*.5)%1;
        const wave=Math.cos(TAU*p);
        let hx=0,kx=.12,footPitch=0;
        let ax=.045,ex=-.27,spread=.10;
        if(run) {
          // Stance foot travels backward at constant local speed. The swing
          // foot clears the floor, passes the planted foot and reaches ahead.
          const stance=.44;
          const reach=Math.min(.253,speed*stance/(cycles*2));
          let z,clearance;
          if(p<stance) {
            const t=p/stance;
            z=reach*(1-2*t);
            footPitch=stride*(-.13*(1-smooth(t/.23))+.53*smooth((t-.62)/.38));
            // Raise ankle as the shoe pivots around its toe at push-off.
            clearance=.21*Math.max(0,Math.sin(footPitch));
          } else {
            const t=(p-stance)/(1-stance);
            z=reach*(2*smooth(t)-1);
            footPitch=stride*mix(.53,-.13,smooth(t));
            clearance=stride*.224*Math.sin(PI*t)**1.45+
              .21*Math.max(0,Math.sin(footPitch))*(1-t);
          }
          const down=hipY-ankleHeight-clearance;
          const d2=down*down+z*z;
          kx=Math.acos(clamp((d2-thighLength**2-shinLength**2)/
            (2*thighLength*shinLength),-1,1));
          hx=-Math.atan2(z,down)-Math.atan2(shinLength*Math.sin(kx),
            thighLength+shinLength*Math.cos(kx));
          ax=.08+.77*wave*stride;
          ex=-.53-.31*(1-wave)*stride;
        } else if(mode==="roll") {
          hx=i===0?-1.34:-1.91;kx=i===0?.15:2.04;
          footPitch=i===0?.23:.70;ax=i===0?.65:-.48;ex=-.53;spread=.45;
        } else if(jump) {
          hx=i===0?-.86-.28*lift:-.29+.12*lift;
          kx=i===0?1.17:.88;
          ax=-.40-.56*lift+s*.20; ex=-.86; spread=.29;
          footPitch=.18;
        } else if(jet) {
          hx=.24+s*.13+.055*Math.sin(time*4+i);
          kx=.55-s*.12; footPitch=.44; ax=-.42; ex=-1.09; spread=.22;
        } else if(crash) {
          hx=-.32+s*.25; kx=.94; ax=-.74+s*.42; ex=-.73; spread=.55;
        } else {
          hx=-.07; ax+=.025*breath*s;
        }
        hx=mix(hx,-1.64,tuck); kx=mix(kx,2.38,tuck);
        ax=mix(ax,-.98,tuck); ex=mix(ex,-1.67,tuck);
        const L=legs[i], A=arms[i];
        L.hip.rotation.x=mix(L.hip.rotation.x,hx,fast);
        L.knee.rotation.x=mix(L.knee.rotation.x,kx,fast);
        // Compensate the actual smoothed joints, keeping the sole level in stance.
        L.ankle.rotation.x=mix(L.ankle.rotation.x,
          footPitch-L.hip.rotation.x-L.knee.rotation.x,fast);
        A.shoulder.rotation.x=mix(A.shoulder.rotation.x,ax,a);
        A.shoulder.rotation.z=mix(A.shoulder.rotation.z,s*spread,a);
        A.elbow.rotation.x=mix(A.elbow.rotation.x,ex,a);
      }
    }
  }
  return { group, joints:{hips,chest,head,arms,legs,pack,spin}, setOutfit, update };
}
