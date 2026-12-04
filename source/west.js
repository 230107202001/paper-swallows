const TAU = Math.PI * 2;

export function buildWest(root, THREE, craft) {
  const land = craft.group(root);
  const animation = [];
  let seed = 239631;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
  const range = (low, high) => low + (high - low) * random();
  const pick = list => list[Math.floor(random() * list.length)];
  const { box, mat, add, group, prism } = craft;
  const topColors = ['#aac076', '#c8cd82', '#a9bc64', '#c5bf65', '#a4ae67', '#c7b969'];
  const soil = '#b1845f';
  const edge = '#a36f52';
  const pale = '#f3dcb5';
  const slate = '#525968';
  const timber = '#905044';
  const ink = '#784f42';
  const sun = mat('#ffc662', { emissive:'#ffa328', emissiveIntensity:.54 });
  const round = new THREE.CylinderGeometry(1, 1, 1, 10);
  const thinCylinder = new THREE.CylinderGeometry(1, 1, 1, 6);
  const ball = new THREE.SphereGeometry(1, 8, 5);

  function ringPoint(level, angle, inset = 0) {
    const wobble = 1 + .025 * Math.sin(3 * angle - .3) + .022 * Math.sin(5 * angle + .8);
    const x = level.x + Math.cos(angle) * (level.rx - inset) * wobble;
    const z = level.z + Math.sin(angle) * (level.rz - inset) * wobble;
    return [x,z];
  }

  function sheet(parent, outline, height, thick, color, cut = color, cast = true) {
    const card = prism(parent, outline.map(([x,z])=>[x,-z]), thick, color, cut, cast);
    card.rotation.x = -Math.PI / 2;
    card.position.y = height-thick/2;
    return card;
  }

  function beam(parent, a, b, radius, color, cast = false) {
    const origin = new THREE.Vector3(...a);
    const target = new THREE.Vector3(...b);
    const length = origin.distanceTo(target);
    const center = origin.clone().lerp(target,.5);
    const mesh = add(parent,thinCylinder,color,center.x,center.y,center.z,cast);
    mesh.scale.set(radius,length,radius);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),target.sub(origin).normalize());
    return mesh;
  }

  function cylinder(parent, radius, height, color, x, y, z, cast = false) {
    const mesh=add(parent,round,color,x,y,z,cast);
    mesh.scale.set(radius,height,radius);
    return mesh;
  }

  function ellipse(parent, color, x,y,z,rx,ry,rz, cast=false) {
    const o=add(parent,ball,color,x,y,z,cast);
    o.scale.set(rx,ry,rz);
    return o;
  }

  const levels = Array.from({length:6}, (_, i) => ({
    x:-15.18-i*.26, z:-4.85-i*.25, rx:6.72-i*.79,rz:4.12-i*.49, y:.34+i*.232,
  }));
  for (let i=0;i<levels.length;i++) {
    const level=levels[i];
    const outline=Array.from({length:64},(_, segment)=>ringPoint(level,TAU*segment/64));
    sheet(land,outline,level.y-.042,i? .22:.218, i%2?'#cba474':soil,edge);
    sheet(land,outline,level.y,.052,topColors[i],'#e6c18b');
  }

  const seedlingGeometry=new THREE.BufferGeometry();
  seedlingGeometry.setAttribute('position',new THREE.Float32BufferAttribute([
    0,0,0,-.10,.22,-.035,-.009,.12,.019, 0,0,0,-.009,.12,.019,.006,.12,.023,
    0,0,0,.09,.20,.036,.016,.125,.014, 0,0,0,.016,.125,.014,-.011,.097,-.022,
    0,0,0,.025,.28,-.026,.046,.16,.015, 0,0,0,.046,.16,.015,-.009,.14,.012,
  ],3));
  seedlingGeometry.setAttribute('uv',new THREE.Float32BufferAttribute([
    .5,0,0,.9,.46,.5,.5,0,.46,.5,.55,.6,.5,0,1,.85,.56,.5,.5,0,.56,.5,.42,.37,.5,0,.58,1,.7,.65,.5,0,.7,.65,.4,.57,
  ],2));
  seedlingGeometry.computeVertexNormals();

  const plantData=[];
  for(const [index,level] of levels.entries()){
    const rowTints = index%2 ? ['#b99930','#b18d3b','#9ca050','#d9bb59'] : ['#618e51','#82a650','#929b43','#a2ad46'];
    for (const inset of [.19,.40]){
      for(let i=0;i<102;i++){
        const a=TAU*(i+.10*(index%2))/102;
        if (Math.sin(a) < -.21 && index < 4 && i%2===0) continue;
        const [x,z]=ringPoint(level,a,inset+range(-.029,.029));
        if (x > -13.56 && x < -13.0 && z > level.z) continue;
        plantData.push([x,level.y+.014,z,range(0,TAU),range(.43,.79),pick(rowTints)]);
      }
    }
    const curve=[];
    const arc=[...Array(43)].map((_,i)=> .07+(Math.PI-.14)*i/42);
    for (const a of arc) curve.push(ringPoint(level,a,.42));
    for (const a of arc.slice().reverse()) curve.push(ringPoint(level,a,.49));
    sheet(land,curve,level.y+.005,.007,index%2?'#b9a351':'#829453','#988052',false);
    if(index===levels.length-1){
      for(let z=level.z-1.19;z<level.z+1.12;z+=.34){
        const dx=1.74*Math.sqrt(Math.max(.15,1-((z-level.z)/1.45)**2));
        for(let x=level.x-dx;x<level.x+dx;x+=.26){
          plantData.push([x+range(-.025,.025),level.y+.012,z,range(0,TAU),range(.43,.8),pick(rowTints)]);
        }
      }
    }
  }
  const crops=new THREE.InstancedMesh(seedlingGeometry,mat('#ffffff',{side:THREE.DoubleSide}),plantData.length);
  const helper=new THREE.Object3D();
  const color=new THREE.Color();
  for(const [i,[x,y,z,rotation,s,tint]] of plantData.entries()){
    helper.position.set(x,y,z);
    helper.rotation.set(0,rotation,0);
    helper.scale.setScalar(s);
    helper.updateMatrix();
    crops.setMatrixAt(i,helper.matrix);
    crops.setColorAt(i,color.set(tint));
  }
  crops.receiveShadow=true;
  land.add(crops);

  // Flat-chipped stone steps climb through the planted rings.
  for(const [index,level] of levels.entries()) {
    const stairX=-13.29-index*.235;
    const dx=(stairX-level.x)/level.rx;
    const front=level.z + level.rz*Math.sqrt(1-dx*dx);
    for(let k=0;k<2;k++){
      const h=level.y-.04-k*.09;
      box(land,.50,.12,.26,stairX,h,front+k*.19,pick(['#d9bb8c','#c4a685','#d9c3a1']),true).rotation.y=.03*(index%2);
    }
  }

  function farmer(x,y,z,coat,phase) {
    const p=group(root,x,y,z);
    p.rotation.y=-.36+phase*.53;
    const torso=group(p,0,.26,0);
    const body=prism(torso,[[-.092,-.09],[-.04,.12],[.049,.13],[.089,-.11]],.090,coat,'#866048',true);
    body.rotation.x=-.2;
    box(p,.054,.26,.059,-.054,.134,0,'#5c5750',true).rotation.z=-.11;
    box(p,.054,.24,.059,.061,.127,-.025,'#77654d',true).rotation.z=.14;
    ellipse(torso,'#d79168',0,.156,.035,.052,.066,.048);
    const hat=add(torso,new THREE.ConeGeometry(.131,.098,12),'#dbb469',0,.226,.024,true);
    hat.rotation.x=-.15;
    cylinder(torso,.133,.014,'#b7864c',0,.181,.026);
    const arm=group(torso,.081,.037,.019);
    beam(torso,[-.082,.039,0],[-.113,-.079,.078],.022,'#d49570');
    beam(arm,[0,0,0],[.062,-.069,.055],.028,coat);
    beam(arm,[.062,-.069,.055],[.087,-.108,.076],.018,'#d69a65');
    beam(arm,[.087,-.188,.15],[.073,.149,-.078],.009,'#967050');
    box(arm,.084,.024,.051,.087,-.186,.15,'#68645d').rotation.x=.21;
    animation.push(t=>{
      arm.rotation.x=.26*Math.sin(t*1.9+phase);
      torso.rotation.x=.15+.08*Math.cos(t*1.9+phase);
    });
  }
  function groundAt(x,z) {
    return levels.reduce((height,level)=>{
      const dx=(x-level.x)/level.rx,dz=(z-level.z)/level.rz;
      const a=Math.atan2(dz,dx);
      const [rimX,rimZ]=ringPoint(level,a);
      const reach=Math.hypot((rimX-level.x)/level.rx,(rimZ-level.z)/level.rz);
      return Math.hypot(dx,dz)<reach ? level.y : height;
    },.10);
  }
  for(const [x,z,coat,phase] of [[-13.8,-2.97,'#c46c55',1.4],[-17.9,-1.7,'#d0a151',.5],
  [-16.38,-3.74,'#8b9770',2.9],[-15.14,-4.93,'#da8f65',2.4],
  [-19.07,-2.87,'#c27568',1.8],[-10.55,-2.41,'#d1a052',.8]]) farmer(x,groundAt(x,z)+.006,z,coat,phase);

  const roofTints=['#505b69','#77767c','#6d5966','#855d50'];
  function roof(parent,w,d,y,h,colorRoof,upturn=.12) {
    const segments=21;
    const strips=[[],[]];
    const px = (i,j,s)=> {
      const u=i/segments;
      const x=(u-.5)*w;
      const z=j/5*d/2*s;
      const rise=h*(1-(j/5)**.83) + upturn*Math.abs(u*2-1)**5;
      return [x,y+rise,z];
    };
    for(const s of [-1,1]){
      for(let i=0;i<segments;i++){
        for(let j=0;j<5;j++){
          const a=px(i,j,s),b=px(i+1,j,s),c=px(i+1,j+1,s),d=px(i,j+1,s);
          strips[i%2].push(...a,...b,...c,...a,...c,...d);
        }
      }
      for(let i=0;i<=segments;i++){
        const start=px(i,4,s), end=px(i,5,s);
        beam(parent,start,end,.032,i%3?'#69717a':'#8a8991',true);
      }
      for(let i=0;i<segments;i++) beam(parent,px(i,5,s),px(i+1,5,s),.043,'#60636b',true);
    }
    for(let k=0;k<strips.length;k++){
      const points=strips[k];
      const uv=[];
      for(let p=0;p<points.length;p+=3) uv.push(points[p]/w+.5,points[p+2]/d+.5);
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.computeVertexNormals();
      const tone=new THREE.Color(colorRoof).multiplyScalar(k?.88:1.1);
      add(parent,geo,mat(tone.getStyle(),{side:THREE.DoubleSide}),0,0,0,true);
    }
    for(let i=0;i<segments;i++) beam(parent,px(i,0,1),px(i+1,0,1),.055,'#565263',true);
    for(const sx of [-1,1]){
      const i=sx>0?segments:0;
      const board=prism(parent,[[-d*.53,0],[-d*.36,h*.24],[-d*.19,h*.63],[0,h],[d*.19,h*.63],[d*.36,h*.24],[d*.53,0]],.099,colorRoof,'#54454a');
      board.position.set(sx*w*.5,y+upturn,0);
      board.rotation.y=TAU/4;
      for(const s of [-1,1]){
        beam(parent,px(i,4,s),[sx*(w*.52),y+upturn+.065,s*d*.535],.046,'#5d5050',true);
      }
    }
  }

  function lattice(parent,x,y,z,w,h, facing=0) {
    const win=group(parent,x,y,z);
    win.rotation.y=facing;
    box(win,w+.087,h+.075,.047,0,0,.005,'#764c42',false);
    box(win,w-.029,h-.025,.029,0,0,.031,sun,false);
    for(const x of [-w*.33,0,w*.33]) box(win,.028,h,.027,x,0,.049,'#9c5942',false);
    for(const y of [-h*.30,h*.27]) box(win,w,.027,.029,0,y,.048,'#9c5942',false);
    box(win,w+.116,.06,.087,0,-h*.51,.043,'#bf9471',false);
  }

  function house(x,z,w,d,yaw,wall,tiled) {
    const p=group(land,x,.103,z);
    p.rotation.y=yaw;
    const h=1.18;
    box(p,w+.17,.18,d+.14,0,.09,0,'#bba387',true);
    box(p,w,h,d,0,h/2+.15,0,wall,true);
    box(p,w+.06,.105,d+.06,0,h-.095,0,'#dd986f',false);
    const pillars=w*.43;
    for(const x of [-pillars,pillars]) box(p,.074,1.12,.060,x,.761,d*.507,timber);
    box(p,.36,.665,.036,0,.50,d*.507,'#79434b',false);
    box(p,.33,.60,.027,0,.529,d*.522,'#aa6453',false);
    box(p,.033,.032,.020,.09,.515,d*.54,'#e4b17a',false);
    for(const side of [-1,1]){
      lattice(p,side*w*.303,.846,d*.5+.021,w*.218,.43);
      lattice(p,side*w*.502,.804,0,d*.36,.38,side*TAU/4);
    }
    box(p,.68,.10,.37,0,.15,d/2+.13,'#bba786',true);
    box(p,.57,.11,.29,0,.231,d/2+.099,'#ded1b4',true);
    roof(p,w+.39,d+.41,h+.164,.41,tiled,.08);
    return p;
  }
  house(-19.54,-9.18,2.20,1.54,.15,'#eebf9c',roofTints[0]);
  house(-16.43,-10.25,1.92,1.31,-.21,'#efcdac',roofTints[1]);
  house(-13.86,-10.33,1.77,1.22,-.31,'#dcaa9c',roofTints[2]);
  house(-10.99,-8.88,1.60,1.25,.22,'#e9cca8',roofTints[3]);
  house(-10.74,-.92,1.48,1.23,-.44,'#f4c8a5',roofTints[0]);
  const mill=house(-14.56,.53,1.48,1.04,-.11,'#dfb38f',roofTints[1]);
  box(mill,.95,.087,.27,.45,.65,.697,'#c79674',true);
  const axleMount=group(land,-13.64,.724,1.76);
  beam(axleMount,[0,0,-.39],[0,0,.28],.095,ink,true);
  const blade=group(root,-13.64,.724,1.87);
  const radius=.64;
  for(const z of [-.107,.10]){
    for(let i=0;i<16;i++){
      const a=i*TAU/16, b=(i+1)*TAU/16;
      beam(blade,[radius*Math.cos(a),radius*Math.sin(a),z],[radius*Math.cos(b),radius*Math.sin(b),z],.041,'#b46b47');
    }
  }
  cylinder(blade,.105,.28,'#93553e',0,0,0).rotation.x=TAU/4;
  for(let i=0;i<10;i++){
    const spoke=group(blade);
    spoke.rotation.z=i*TAU/10;
    box(spoke,.050,.61,.058,0,.297,0,pick(['#ac6145','#cc8051','#b96f42']),false);
    box(spoke,.23,.078,.28,0,.58,0,'#c78353',false);
  }
  animation.push(t => { blade.rotation.z=-t*.86; });
  box(land,1.40,.17,.67,-13.94,.155,1.57,'#a7785a',true);

  function pendant(parent,x,y,z) {
    beam(parent,[x,y+.21,z],[x,y+.088,z],.008,'#714f44');
    ellipse(parent,sun,x,y,z,.073,.093,.073,false);
    cylinder(parent,.051,.025,'#984b37',x,y+.083,z);
    cylinder(parent,.045,.018,'#984b37',x,y-.084,z);
    beam(parent,[x,y-.076,z],[x,y-.174,z],.01,'#c24a49');
  }

  function gazebo(x,z,scale,yaw) {
    const p=group(land,x,.10,z);
    p.rotation.y=yaw;
    p.scale.setScalar(scale);
    box(p,1.95,.19,1.68,0,.10,0,'#b7a487',true);
    box(p,1.99,.083,1.69,0,.227,0,'#d3bf98',true);
    box(p,1.15,.12,.29,0,.13,.98,'#beaf93',true);
    box(p,.93,.09,.24,0,.20,.901,'#d8cbad',true);
    for(const a of [-1,1]) for(const b of [-1,1]){
      box(p,.097,1.23,.098,.77*a,.86,.64*b,'#994b40',true);
      box(p,.159,.14,.159,.77*a,.298,.64*b,pale,true);
    }
    box(p,1.68,.11,1.49,0,1.454,0,'#9c5e4b',true);
    box(p,1.77,.081,1.53,0,1.53,0,'#d49f70',true);
    for(const side of [-1,1]){
      box(p,.045,.073,1.19,side*.768,.57,0,'#aa6555',false);
      for(let i=0;i<6;i++) box(p,.039,.243,.036,side*.768,.433,-.52+i*.207,'#b47859',false);
      pendant(p,side*.54,1.24,.55);
    }
    box(p,1.54,.088,.061,0,.574,-.64,'#aa6555',false);
    roof(p,2.23,1.90,1.58,.48,'#527781',.13);
  }
  gazebo(-17.83,3.31,.99,.37);
  gazebo(-19.33,-.83,.65,-.19);

  function overlook(x,z,yaw){
    const p=group(land,x,.10,z);
    p.rotation.y=yaw;
    for(let j=0;j<13;j++){
      box(p,1.0,.057,.104,0,.22,-.783+j*.12,pick(['#cda685','#e2b98d','#b89069']),true);
    }
    for(const side of [-1,1]){
      for(const z of [-.72,-.27,.32,.62]) box(p,.066,.48,.070,side*.46,.249,z,'#88634d',true);
      box(p,.049,.056,1.43,side*.46,.454,-.046,'#ad7453',true);
    }
    for(const x of [-.38,.38]) box(p,.10,.27,.11,x,.017,-.72,'#855c47');
  }
  overlook(-9.99,9.28,-.37);

  // Laminated shrub silhouettes frame the lake and break up the skyline by the farmhouses.
  const grove=[
    [-20.0,-8.0,1.39],[-17.85,-10.65,1.58],[-14.71,-11.21,1.42],[-11.94,-10.58,1.12],[-8.99,-9.44,1.07],
    [-21.93,-5.47,1.48],[-21.37,-1.32,1.3],[-19.24,-.38,1.26],[-18.79,1.99,1.15],[-17.06,.93,1.19],
    [-17.05,8.82,1.34],[-14.37,10.03,1.52],[-11.65,10.42,1.13],[-9.06,9.95,.99],[-8.06,6.91,1.19],
    [-10.59,.40,1.27],[-9.03,.08,1.16],[-9.27,-.55,.62],
  ];
  const treeColors=['#8b9d67','#70877d','#a0a376','#8caa65','#bbb378','#da8f84'];
  for(const [index,[x,z,s]] of grove.entries()){
    const p=group(land,x,.102,z);
    p.rotation.y=range(-.66,.65);
    p.scale.setScalar(s);
    const outline=[[-.50,.63],[-.56,.83],[-.44,1.04],[-.31,1.10],[-.27,1.29],[-.12,1.40],[.02,1.44],
      [.185,1.34],[.268,1.38],[.40,1.22],[.49,1.17],[.57,.97],[.60,.79],[.45,.65],[.19,.58],[-.06,.6],[-.29,.58]];
    const treeColor=treeColors[index%treeColors.length];
    const leaf=prism(p,outline,.061,treeColor,'#72634e');
    leaf.rotation.y=.06;
    const another=prism(p,outline.map(([a,b])=>[a*.93,b*.96]),.067,treeColor,'#74664e');
    another.rotation.y=TAU/4;
    const line=prism(p,[[-.055,0],[-.067,.674],[-.232,.917],[-.21,.94],[-.01,.752],[.043,1.14],[.085,1.112],
      [.070,.563],[.273,.830],[.296,.82],[.108,.474],[.103,0]],.036,'#8c7555','#70533e',false);
    line.position.z=.043;
  }

  // Notched leaf cards, lotus petals and two small folded paper boats sit above the lake.
  const lake=group(root,-12.70,.146,5.90);
  const leafPalette=['#78a576','#9fbe81','#7fa457','#a8b96a'];
  for(let i=0;i<20;i++){
    const a=range(0,TAU), r=range(.66,.96);
    const x=Math.cos(a)*4.95*r,z=Math.sin(a)*3.56*r;
    const d=range(.145,.285);
    const leaf=[]; 
    leaf.push([0,0]);
    for(let j=0;j<15;j++){
      const angle=.25+(TAU-.51)*j/14;
      leaf.push([Math.cos(angle)*d,Math.sin(angle)*d]);
    }
    const plate=sheet(lake,leaf,.025,.016,pick(leafPalette),'#637f56',false);
    plate.position.x=x;
    plate.position.z=z;
    plate.rotation.z=range(-TAU,TAU);
    if(i%4===1){
      const flower=group(lake,x,.032,z);
      for(let k=0;k<8;k++){
        const q=k*TAU/8;
        const tip=prism(flower,[[0,0],[-.059,.076],[-.041,.124],[0,.153],[.043,.11],[.049,.071]],.017,
          k%3?'#e09597':'#f3b9a7','#bf6d7b',false);
        tip.rotation.set(-.81,0,0);
        const spin=group(flower);
        spin.rotation.y=q;
        spin.add(tip);
      }
      cylinder(flower,.031,.019,'#d5a64e',0,.048,0);
    }
  }

  function boatCard(parent, vertices, color, cast=false) {
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices.flat(),3));
    const uv=[];
    for(const [x,y,z] of vertices) uv.push(x+.5,z+.68+y*.17);
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geometry.computeVertexNormals();
    return add(parent,geometry,mat(color,{side:THREE.DoubleSide}),0,0,0,cast);
  }
  function paperBoat(x,z,phase,color,scale){
    const boat=group(lake,x,0,z);
    boat.scale.setScalar(scale);
    for(const side of [-1,1]) {
      const r=side*.29;
      boatCard(boat,[[0,.27,-.75],[r,.08,-.32],[r,.08,.37],[0,.27,-.75],[r,.08,.37],[0,.28,.75],
        [r,.08,.37],[0,-.038,.43],[0,.28,.75],[r,.08,.37],[r,.08,-.32],[0,-.038,-.42],
        [r,.08,.37],[0,-.038,-.42],[0,-.038,.43]],color,true);
      boatCard(boat,[[0,.27,-.75],[r,.08,-.32],[0,.19,-.16],[0,.28,.75],[0,.19,.25],[r,.08,.37]],'#f4d194');
      beam(boat,[0,.27,-.75],[r,.08,-.32],.014,'#e3a166');
      beam(boat,[r,.08,.37],[0,.28,.75],.014,'#e3a166');
    }
    boatCard(boat,[[0,.06,-.22],[0,.55,-.09],[.14,.15,.43],[0,.06,-.22],[.14,.15,.43],[0,.065,.28]],'#edac81',true);
    animation.push(t=>{
      boat.position.x=x+.41*Math.sin(t*.34+phase);
      boat.position.z=z+.28*Math.cos(t*.31+phase);
      boat.position.y=.052+.034*Math.sin(t*.87+phase);
      boat.rotation.set(.023*Math.cos(t*1.5+phase),phase+.22*Math.sin(t*.55+phase),.036*Math.sin(t*1.2+phase));
    });
  }
  paperBoat(-1.76,1.34,.96,'#d98c61',.76);
  paperBoat(1.72,-.89,-.69,'#edcca6',.94);

  // Bake stationary props by finish. The wheel, row of farmers and boats keep their pivots.
  land.updateMatrixWorld(true);
  const batches=new Map();
  const removals=[];
  const base=new THREE.Matrix4().copy(land.matrixWorld).invert();
  const matrix=new THREE.Matrix4();
  const normalMatrix=new THREE.Matrix3();
  const position=new THREE.Vector3();
  const normal=new THREE.Vector3();
  land.traverse(object=>{
    if(!object.isMesh||object.isInstancedMesh) return;
    const geometry=object.geometry;
    const p=geometry.getAttribute('position');
    const n=geometry.getAttribute('normal');
    const uv=geometry.getAttribute('uv');
    const index=geometry.getIndex();
    const sections=Array.isArray(object.material)
      ? geometry.groups.map(part=>[part.start,part.count,object.material[part.materialIndex]])
      : [[0,index?.count ?? p.count,object.material]];
    matrix.multiplyMatrices(base,object.matrixWorld);
    normalMatrix.getNormalMatrix(matrix);
    for(const [start,count,finish] of sections){
      const key=finish.uuid+(object.castShadow?'/shadow':'');
      if(!batches.has(key)) batches.set(key,{finish,shadow:object.castShadow,p:[],n:[],uv:[]});
      const batch=batches.get(key);
      for(let i=start;i<start+count;i++){
        const j=index?index.getX(i):i;
        position.fromBufferAttribute(p,j).applyMatrix4(matrix);
        normal.fromBufferAttribute(n,j).applyNormalMatrix(normalMatrix);
        batch.p.push(position.x,position.y,position.z);
        batch.n.push(normal.x,normal.y,normal.z);
        batch.uv.push(uv?uv.getX(j):0,uv?uv.getY(j):0);
      }
    }
    removals.push(object);
  });
  for(const object of removals) object.removeFromParent();
  for(const {finish,shadow,p,n,uv} of batches.values()){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    geo.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    add(land,geo,finish,0,0,0,shadow);
  }
  // The wheel turns about its own axle while its mill rises with the bank.
  land.add(blade);
  function update(time){
    for(const run of animation) run(time);
  }
  update(0);
  return {update};
}
