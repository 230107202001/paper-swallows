/** The foothill settlements. The tulou is a C-shaped cutaway rather than a sealed cylinder. */
export function buildHighlands(root, THREE, craft) {
  const {group, add, box, prism, mat} = craft;
  const TAU = Math.PI * 2;
  const fixed = group(root);
  const kiln = {
    chalk:'#fae8ce', ivory:'#f5dfbb', ochre:'#d8aa78', terra:'#ae654f',
    ink:'#603e42', rose:'#bb665c', coral:'#d87764', bamboo:'#84965d',
    plank:'#865943', stone:'#b9aea2', slate:'#656378', stained:'#755657',
  };
  const roofPaper = ['#696378','#817488','#6a657c','#8d8091','#71657d'].map(color => mat(color,{side:THREE.DoubleSide}));
  const amber = mat('#f9b551',{emissive:'#f8a137',emissiveIntensity:.42});
  const apricot = mat('#ffd890',{emissive:'#ffb958',emissiveIntensity:.43});
  const paleGlow = mat('#ffe7ac',{emissive:'#ffb561',emissiveIntensity:.61});

  function cylinder(parent, top, bottom, h, color, x=0, y=0, z=0, sides=32, casts=true) {
    return add(parent,new THREE.CylinderGeometry(top,bottom,h,sides,1),color,x,y,z,casts);
  }
  function atAngle(a,radius) {return [radius*Math.sin(a),radius*Math.cos(a)];}
  function tangent(parent,angle,radius,y,facing=1) {
    const [x,z]=atAngle(angle,radius);
    const node=group(parent,x,y,z);
    node.rotation.y=angle+(facing<0?Math.PI:0);
    return node;
  }
  function bar(parent,x1,y1,z1,x2,y2,z2,width,color,casts=false) {
    const o=box(parent,width,Math.hypot(x2-x1,y2-y1,z2-z1),width,
      (x1+x2)/2,(y1+y2)/2,(z1+z2)/2,color,casts);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(x2-x1,y2-y1,z2-z1).normalize());
    return o;
  }
  function segment(points, material, parent, cast=true) {
    const geo=new THREE.BufferGeometry();
    const vertices=[]; const tex=[];
    for (const [a,b,c,d,u0,v0,u1,v1] of points) {
      vertices.push(...a,...b,...c,...a,...c,...d);
      tex.push(u0,v0,u1,v0,u1,v1,u0,v0,u1,v1,u0,v1);
    }
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(tex,2));
    geo.computeVertexNormals();
    return add(parent,geo,material,0,0,0,cast);
  }
  function ringBand(parent,lowR,highR,bottom,top,start,end,color,edge=color,sections=64) {
    const mesh = (radius,y,angle) => {
      const [x,z]=atAngle(angle,radius);
      return [x,y,z];
    };
    const stock = typeof color === 'string' ? mat(color,{side:THREE.DoubleSide}) : color;
    const cut = typeof edge === 'string' ? mat(edge,{side:THREE.DoubleSide}) : edge;
    const faces=[]; const edges=[];
    for (let i=0;i<sections;i++) {
      const l=start+(end-start)*i/sections, r=start+(end-start)*(i+1)/sections;
      faces.push([mesh(highR,bottom,l),mesh(highR,bottom,r),mesh(highR,top,r),mesh(highR,top,l),l,bottom,r,top]);
      faces.push([mesh(lowR,bottom,r),mesh(lowR,bottom,l),mesh(lowR,top,l),mesh(lowR,top,r),l,bottom,r,top]);
      edges.push([mesh(lowR,top,l),mesh(highR,top,l),mesh(highR,top,r),mesh(lowR,top,r),l,0,r,.5]);
    }
    for (const a of [start,end]) {
      edges.push([mesh(lowR,bottom,a),mesh(highR,bottom,a),mesh(highR,top,a),mesh(lowR,top,a),0,bottom,1,top]);
    }
    segment(faces,stock,parent);
    segment(edges,cut,parent,false);
  }
  function roundRoof(parent, a0, a1) {
    const radial=[
      [1.72,2.64],[1.82,2.58],[2.00,2.64],[2.23,2.78],[2.52,3.01],
      [2.62,3.05],[2.73,3.01],[2.96,2.80],[3.20,2.65],[3.43,2.61],[3.55,2.68],
    ];
    const panels=Array.from({length:5},()=>[]);
    const panelsCount=110;
    const tiles=(a,r,y)=>{const [x,z]=atAngle(a,r);return [x,y,z];};
    for (let i=0;i<panelsCount;i++) {
      const c=a0+(a1-a0)*(i+.5)/panelsCount;
      const d=(a1-a0)/panelsCount;
      const horn=(Math.max(0,1-(i+.5)/8)**2+Math.max(0,1-(panelsCount-i-.5)/8)**2)*.27;
      for (let j=0;j<radial.length-1;j++) {
        const [ra,ya]=radial[j];
        const [rb,yb]=radial[j+1];
        for (let k=0;k<3;k++) {
          const u0=k/3,u1=(k+1)/3;
          const f=(u)=>.044*Math.sin(Math.PI*u);
          const l=c+(u0-.52)*d,r=c+(u1-.48)*d;
          const h0=f(u0)+horn,h1=f(u1)+horn;
          const idx=(i%11===0?2:i%7===0?4:k===1?1:0)+(j===0||j===radial.length-2?1:0);
          panels[idx%5].push([tiles(l,ra,ya+h0),tiles(r,ra,ya+h1),tiles(r,rb,yb+h1),tiles(l,rb,yb+h0),l,ra,r,rb]);
        }
      }
    }
    for (const [i,cards] of panels.entries()) segment(cards,roofPaper[i],parent);
    ringBand(parent,2.56,2.65,3.025,3.10,a0,a1,'#675261','#c69d95',62);
    for (const a of [a0,a1]) {
      for (let i=1;i<radial.length;i++) {
        const [r0,y0]=radial[i-1],[r1,y1]=radial[i];
        const [x0,z0]=atAngle(a,r0),[x1,z1]=atAngle(a,r1);
        bar(parent,x0,y0+.28,z0,x1,y1+.28,z1,.072,kiln.ink);
      }
    }
  }

  function lattice(parent,x,y,z,w,h,lit=amber,trim=kiln.ink,pattern=0) {
    box(parent,w+.10,h+.073,.065,x,y,z,trim,false);
    box(parent,w,h,.024,x,y,z+.041,lit,false);
    box(parent,w+.16,.04,.125,x,y-h/2-.045,z+.003,kiln.ochre,false);
    for (const c of [-.255,0,.255]) box(parent,.022,h,.018,x+w*c,y,z+.057,trim,false);
    for (const s of [-1,1]) box(parent,w,.022,.018,x,y+h*.236*s,z+.057,trim,false);
    if (pattern) {
      for (const s of [-1,1]) {
        const v=box(parent,w*.27,.021,.02,x,y,z+.070,trim,false);
        v.rotation.z=s*Math.PI/4;
      }
    }
  }
  function doorway(parent,x,y,z,w,h) {
    box(parent,w+.12,h+.08,.075,x,y,z,kiln.ink,false);
    box(parent,w-.035,h-.063,.036,x,y,z+.051,kiln.plank,false);
    for (let i=-1;i<=1;i++)box(parent,.013,h-.065,.025,x+i*w*.25,y,z+.075,kiln.ochre,false);
    for(const a of [-1,1])box(parent,.029,.028,.034,x+a*.059,y-.02,z+.096,'#d59b59',false);
  }
  function veil(parent,r,y,angle,w,h) {
    const part=tangent(parent,angle,r,y,-1);
    cylinder(part,w*.38,w*.39,h,'#e18c53',0,0,0,9,false);
    cylinder(part,w*.37,w*.41,h*.74,apricot,0,0,.012,9,false);
    cylinder(part,w*.49,w*.39,.041,kiln.terra,0,h*.5,0,9,false);
    cylinder(part,w*.37,w*.46,.031,kiln.terra,0,-h*.5,0,9,false);
    bar(part,0,.11,0,0,.27,0,.015,kiln.ink);
    bar(part,0,-.11,0,0,-.21,0,.016,'#bd5547');
  }

  const tulou=group(fixed,15.5,.106,-7.25);
  const arcStart=.57,arcEnd=TAU-.57;
  cylinder(tulou,3.44,3.47,.078,kiln.ochre,0,.026,0,84,true);
  cylinder(tulou,3.36,3.43,.040,kiln.ivory,0,.072,0,84,true);
  cylinder(tulou,2.0,2.07,.04,'#dfc398',0,.098,0,72,false);
  cylinder(tulou,1.48,1.47,.039,'#e9c9a0',0,.122,0,64,false);
  ringBand(tulou,1.98,3.25,.083,.245,arcStart,arcEnd,kiln.stone,'#a59896');
  ringBand(tulou,3.03,3.20,.243,.342,arcStart,arcEnd,kiln.ochre,'#be856a');
  ringBand(tulou,3.04,3.18,.343,2.52,arcStart,arcEnd,kiln.chalk,kiln.ochre);
  ringBand(tulou,2.09,2.23,.232,2.45,arcStart,arcEnd,'#edd0af','#cb9c78');
  ringBand(tulou,1.91,2.25,1.352,1.444,arcStart,arcEnd,kiln.plank,'#e5c499');
  ringBand(tulou,1.87,1.94,1.577,1.619,arcStart,arcEnd,kiln.ink,'#d79e78');
  ringBand(tulou,2.035,2.23,2.415,2.492,arcStart,arcEnd,kiln.coral,'#c48972');
  ringBand(tulou,3.14,3.24,1.392,1.505,arcStart,arcEnd,kiln.rose,kiln.ochre);
  ringBand(tulou,3.12,3.25,2.488,2.603,arcStart,arcEnd,kiln.terra,kiln.ochre);
  for (let i=0;i<48;i++) {
    const a=arcStart+(arcEnd-arcStart)*(i+.5)/48;
    const foot=tangent(tulou,a,3.204,.208);
    box(foot,.285,.088,.024,0,0,0,i%3===0?'#b3a09a':'#bcada1',false);
    if(i%2===0){
      const rail=tangent(tulou,a,1.901,1.52,-1);
      box(rail,.044,.19,.051,0,0,0,kiln.terra,false);
      box(rail,.10,.029,.067,0,.09,.001,kiln.ochre,false);
    }
  }
  for(let i=0;i<17;i++){
    const a=arcStart+(arcEnd-arcStart)*(i+.5)/17;
    const lit=i%5===0?paleGlow:i%3===0?apricot:amber;
    const outer=tangent(tulou,a,3.177,0);
    lattice(outer,0,1.913,.026,.30,.39,lit,kiln.terra,i%4===1);
    lattice(outer,0,.861,.026,.24,.31,lit,kiln.ink);
    const inner=tangent(tulou,a,2.079,0,-1);
    if(i%3===0) doorway(inner,0,.774,.024,.32,.67);
    else lattice(inner,0,.833,.019,.36,.45,lit,kiln.ink,i%2);
    lattice(inner,0,1.928,.019,.36,.46,lit,kiln.terra,i%3===0);
    const pillar=tangent(tulou,a-.120,2.030,0,-1);
    box(pillar,.076,1.14,.081,0,.759,0,kiln.terra,false);
    box(pillar,.072,.94,.079,0,1.93,0,kiln.terra,false);
    box(pillar,.17,.069,.10,0,1.203,0,kiln.ochre,false);
    if(i%3===1)veil(tulou,1.913,1.19,a,.20,.22);
  }
  for (const a of [arcStart,arcEnd]) {
    const seam=tangent(tulou,a,2.58,.02);
    seam.rotation.y+=Math.PI/2;
    box(seam,1.08,2.10,.084,0,1.364,0,kiln.chalk);
    box(seam,1.12,.098,.14,0,1.409,.007,kiln.terra);
    for(const off of [-.44,.44])box(seam,.086,2.16,.11,off,1.358,.015,kiln.terra);
    lattice(seam,.027,1.94,.046,.32,.36,apricot,kiln.terra,true);
    lattice(seam,.027,.89,.046,.26,.33,amber,kiln.ink);
  }
  roundRoof(tulou,arcStart,arcEnd);

  // Walkable cut edge from the entrance toward the little central path.
  const paving=['#dbba95','#e3c49d','#f0d4b3','#cfac8f'];
  for(let i=0;i<11;i++){
    const z=3.49-i*.34;
    const line=box(tulou,.65+(i%2)*.033,.044,.285,-.48+.085*Math.sin(i*.6),.134,z,paving[i%4],false);
    line.rotation.y=.08*Math.sin(i*.8);
  }
  for(let i=0;i<13;i++){
    const a=i/13*TAU;
    const [x,z]=atAngle(a,1.60);
    const tile=box(tulou,.32,.035,.19,x,.133,z,paving[i%4],false);
    tile.rotation.y=a;
  }
  // The roof for smaller pavilions has thin individual folded strips.
  function hipRoof(parent,w,d,base,peak,style=0) {
    const halfW=w/2, halfD=d/2;
    const material=roofPaper[style%4];
    const ridgeW=w*.292;
    const slots=Math.max(8,Math.ceil(w/.122));
    const sideSlots=Math.max(5,Math.ceil(d/.127));
    const faces=Array.from({length:5},()=>[]);
    const yAt=(a)=>base+peak*(a*a*.43+a*.57);
    function roofNodes(side,turn,t,step) {
      const x=turn*(halfW*(1-t)+ridgeW*t);
      const y=yAt(t)+step+(Math.abs(turn)**7)*.15*(1-t)**2;
      return [x,y,side*halfD*(1-t)];
    }
    for(const side of [-1,1]) {
      for(let i=0;i<slots;i++){
        const u=-1+2*i/slots,v=-1+2*(i+1)/slots;
        const m=(u+v)/2;
        for(let j=0;j<5;j++){
          const p=j/5,q=(j+1)/5;
          faces[(style+(i%6===0?3:0))%5].push([roofNodes(side,u,p,0),roofNodes(side,m,p,.037),
            roofNodes(side,m,q,.035),roofNodes(side,u,q,0),u,p,m,q]);
          faces[(style+1+(i%9===0?2:0))%5].push([roofNodes(side,m,p,.037),roofNodes(side,v,p,0),
            roofNodes(side,v,q,0),roofNodes(side,m,q,.035),m,p,v,q]);
        }
      }
      for(let i=0;i<sideSlots;i++){
        const m=-1+2*i/sideSlots,n=-1+2*(i+1)/sideSlots,p=(m+n)/2;
        const pt=(u,t,step)=>[side*(halfW+(ridgeW-halfW)*t),yAt(t)+step+Math.abs(u)**7*.15*(1-t)**2,halfD*u*(1-t)];
        for(let k=0;k<4;k++){
          const a=k/4,b=(k+1)/4;
          faces[(style+2+i%2)%5].push([pt(m,a,0),pt(p,a,.031),pt(p,b,.031),pt(m,b,0),m,a,p,b]);
          faces[(style+1+i%2)%5].push([pt(p,a,.031),pt(n,a,0),pt(n,b,0),pt(p,b,.031),p,a,n,b]);
        }
      }
    }
    faces.forEach((cards,i)=>segment(cards,roofPaper[i],parent,true));
    box(parent,w*.545,.068,.080,0,base+peak+.031,0,kiln.ink,true);
    for (const s of [-1,1]) {
      bar(parent,s*w*.255,base+peak+.025,0,s*w*.302,base+peak+.116,0,.059,kiln.terra,true);
      bar(parent,-halfW,base+.15,s*halfD,-halfW*.84,base+.069,s*halfD,.05,kiln.ink);
      bar(parent,halfW,base+.15,s*halfD,halfW*.84,base+.069,s*halfD,.05,kiln.ink);
      bar(parent,-halfW*.85,base+.071,s*halfD,halfW*.85,base+.071,s*halfD,.050,kiln.ink);
    }
    const neck=box(parent,w*.73,.14,d*.71,0,base-.041,0,material,true);
    neck.scale.y=.14;
  }

  function shrine(parent,w,d,h,palette=0) {
    const ink=palette===2?'#855249':kiln.terra;
    const wall=['#f2dbb9','#eacaa8','#f3d2b4','#eadbc8'][palette%4];
    box(parent,w+.12,.17,d+.13,0,.085,0,'#bca795');
    box(parent,w,.099,d,0,.202,0,kiln.chalk);
    box(parent,w*.95,h,d*.92,0,h/2+.24,0,wall,true);
    for(const s of [-1,1]){
      for(const t of [-1,1]){
        box(parent,.098,h+.056,.103,s*w*.45,h/2+.25,t*d*.46,ink);
        box(parent,.145,.085,.148,s*w*.45,.265,t*d*.46,kiln.ochre,false);
      }
      lattice(parent,s*w*.265,h*.66+.25,d*.472,w*.20,h*.27,s>0?amber:apricot,ink,palette%2);
      const side=group(parent,s*w*.477,h*.58+.26,0);
      side.rotation.y=s*Math.PI/2;
      lattice(side,0,0,.006,d*.37,h*.29,apricot,ink);
    }
    doorway(parent,0,h*.32+.23,d*.466,w*.236,h*.62);
    box(parent,w*.99,.105,d*.94,0,h+.231,0,ink);
    hipRoof(parent,w*1.24,d*1.28,h+.32,.37+w*.045,palette);
    for(let j=0;j<3;j++){
      box(parent,w*.57+j*.051,.053,d*.093,0,.165-j*.056,d*.52+j*.093,kiln.ivory,false);
    }
  }

  const gate=group(tulou,-.24,.115,3.17);
  for(const side of [-1,1]){
    const x=side*.478;
    box(gate,.215,.105,.238,x,.085,.006,kiln.stone);
    box(gate,.122,.94,.139,x,.58,0,kiln.terra);
    box(gate,.227,.106,.23,x,1.049,0,kiln.ink);
  }
  box(gate,1.28,.12,.33,0,1.12,0,kiln.terra);
  hipRoof(gate,1.62,.75,1.206,.30,0);

  // Crisp-folded leaves built from layered cut paper, with an apricot inner glow to the foliage.
  const leafPaint=['#c5b96b','#a8a652','#879652','#9e9d57','#e7b473','#bd8863'];
  function gardenTree(parent,x,y,z,scale=1,warm=true) {
    const tree=group(parent,x,y,z);
    tree.scale.setScalar(scale);
    const bark='#866246',light='#a27a53';
    for(const a of [-.75,0,.82]) {
      const surface=prism(tree,[[-.16,0],[-.10,.7],[-.38,1.07],[-.50,1.48],[-.39,1.55],
        [-.29,1.11],[-.06,.84],[.03,1.59],[.18,1.68],[.14,1.18],[.36,1.31],[.57,1.64],
        [.66,1.58],[.50,1.19],[.25,.91],[.17,0]],.056,light,bark);
      surface.rotation.y=a;
    }
    for(let i=0;i<14;i++){
      const angle=i*2.39996;
      const dist=.31+ .42* Math.sqrt((i+.5)/14);
      const leaf=prism(tree,[[-.49,0],[-.48,.24],[-.31,.38],[-.20,.34],[-.09,.49],[.21,.43],[.26,.27],
        [.44,.23],[.47,.04],[.30,-.15],[.17,-.13],[.05,-.30],[-.22,-.29],[-.28,-.14],[-.41,-.18]],
      .041,leafPaint[(i+(warm?0:2))%leafPaint.length],'#827448');
      leaf.position.set(Math.cos(angle)*dist,1.37+.41*Math.sin(i*.93),Math.sin(angle)*dist);
      leaf.rotation.set(.26*Math.sin(angle),angle,.27*Math.cos(i));
    }
    const petal = ['#f08f77','#e47d72','#ffbb97','#f2bf80','#ffdab1'];
    for(let i=0;i<55;i++){
      const angle=i*2.39996;
      const dist=.27+.57*Math.sqrt((i+.5)/55);
      const y=1.51+.42*Math.sin(i*1.87)+.078*Math.cos(angle);
      const flower=prism(tree,[[0,-.085],[-.058,-.034],[-.093,.031],[-.046,.054],[-.03,.092],
        [.015,.072],[.057,.090],[.073,.048],[.091,.010],[.047,-.025],[.053,-.068]],
        .017,petal[i%5],'#c47d6d',false);
      flower.position.set(Math.cos(angle)*dist,y,Math.sin(angle)*dist);
      flower.rotation.set(-.5*Math.sin(i),angle,.2*Math.cos(i));
    }
    return tree;
  }
  gardenTree(tulou,.12,.15,-.06,1.13);
  cylinder(tulou,.53,.57,.18,'#c49d70',.12,.153,-.06,15,true);
  cylinder(tulou,.41,.43,.046,'#838b55',.12,.263,-.06,15,false);
  for (const [x,z] of [[1.17,.63],[-1.19,.48],[.82,-1.13]]){
    box(tulou,.40,.095,.25,x,.232,z,'#bf8a5e',false);
    box(tulou,.09,.109,.217,x-.127,.148,z,'#ac7b53',false);
    box(tulou,.09,.109,.217,x+.127,.148,z,'#ac7b53',false);
  }

  const pagoda=group(fixed,4.20,.116,-10);
  for(let i=0;i<3;i++)box(pagoda,2.05-i*.20,.073,1.93-i*.20,0,.051+i*.07,0,paving[i]);
  let top=.206;
  const floors=[[1.55,1.35,.68],[1.29,1.18,.57],[1.06,.99,.48],[.87,.83,.41],[.69,.69,.34]];
  for (const [i,[w,d,h]] of floors.entries()){
    const pavilion=group(pagoda,0,top,0);
    box(pavilion,w,h,d,0,h/2,0,i%2===0?'#f1d8b1':'#e7c095');
    box(pavilion,w*1.10,.067,d*1.08,0,.046,0,kiln.coral);
    box(pavilion,w*1.09,.051,d*1.06,0,h-.025,0,kiln.terra);
    for(const s of [-1,1]){
      box(pavilion,.067,h,.079,s*w*.443,h/2,d/2,kiln.terra);
      box(pavilion,.067,h,.079,s*w*.443,h/2,-d/2,kiln.terra);
      const side=group(pavilion,w*s/2,h*.55,0);
      side.rotation.y=s*Math.PI/2;
      lattice(side,0,0,.016,d*.40,h*.42,apricot,kiln.ink,i%2);
    }
    if (i===0) doorway(pavilion,0,h*.41,d*.506,w*.31,h*.72);
    else lattice(pavilion,0,h*.56,d*.509,w*.41,h*.48,apricot,kiln.terra,true);
    hipRoof(pavilion,w*1.46,d*1.45,h+.04,.24+i*.007,i%3);
    top+=h+.163;
  }
  cylinder(pagoda,.065,.127,.16,'#8e5f54',0,top+.125,0,9);
  cylinder(pagoda,.037,.088,.13,'#bb8259',0,top+.253,0,9);
  cylinder(pagoda,.017,.061,.125,'#d6a46f',0,top+.368,0,9);

  const villages=[
    [14.05,-11.36,1.52,1.14,1.01,.21,2],
    [17.57,-11.15,1.92,1.37,1.17,-.16,1],
    [19.69,-9.90,1.51,1.27,1.00,.23,0],
    [20.11,-6.97,1.37,1.14,1.05,-.23,2],
    [18.96,-3.95,1.84,1.34,1.13,-.37,3],
    [-2.84,-11.86,2.55,1.75,1.46,.15,1],
    [.24,-11.83,1.94,1.39,1.06,-.23,3],
    [6.79,-11.62,1.84,1.31,1.13,.19,2],
    [1.85,-9.66,1.48,1.08,.94,-.23,0],
    [6.64,-9.17,1.41,1.03,.87,.36,3],
    [8.75,-9.74,1.42,1.05,.96,-.24,1],
    [2.76,-3.77,1.77,1.23,.98,.36,2],
    [4.80,-4.89,1.69,1.13,.91,.12,0],
    [13.17,-3.12,1.64,1.09,.96,-.46,3],
    [17.58,-.44,1.78,1.26,.99,.23,1],
  ];
  const eastVillage=group(fixed);
  const ridgeVillage=group(fixed);
  for(const [x,z,w,d,h,a,look] of villages){
    const plot=group(x>12 ? eastVillage : ridgeVillage,x,.110,z);
    plot.rotation.y=a;
    shrine(plot,w,d,h,look);
  }
  gardenTree(eastVillage,19.16,.113,-8.14,.56,true);
  gardenTree(ridgeVillage,-4.26,.110,-11.06,.78,false);
  gardenTree(ridgeVillage,5.98,.115,-10.54,.53,true);

  // The open tea veranda is the last shop on the bend before the pagoda comes into view.
  const teaHouse=group(ridgeVillage,5.26,.109,-2.25);
  teaHouse.rotation.y=.58;
  const timber=kiln.plank;
  box(teaHouse,2.38,.17,1.73,0,.09,0,kiln.stone);
  box(teaHouse,2.36,.057,1.70,0,.20,0,kiln.ochre);
  box(teaHouse,2.14,1.16,.64,0,.81,-.45,kiln.chalk);
  box(teaHouse,2.19,.105,.70,0,.32,-.45,kiln.terra);
  doorway(teaHouse,-.17,.69,-.114,.40,.90);
  for(const x of [-.73,.60]) lattice(teaHouse,x,.93,-.107,.40,.35,apricot,timber,true);
  for(const x of [-1.04,0,1.04]){
    box(teaHouse,.16,.11,.16,x,.263,.66,kiln.stone);
    box(teaHouse,.085,1.23,.085,x,.923,.66,kiln.terra);
    for(const s of [-1,1]) bar(teaHouse,x,1.29,.66,x+s*.18,1.49,.66,.053,kiln.terra);
  }
  box(teaHouse,2.28,.116,.095,0,1.49,.66,kiln.terra);
  hipRoof(teaHouse,2.72,1.97,1.55,.43,1);
  for(const x of [-.65,.46]){
    cylinder(teaHouse,.25,.25,.047,timber,x,.585,.32,12);
    cylinder(teaHouse,.053,.089,.35,kiln.terra,x,.391,.32,8,false);
    for(const side of [-1,1]) {
      cylinder(teaHouse,.042,.028,.059,kiln.ivory,x+side*.103,.637,.32,8,false);
      cylinder(teaHouse,.034,.034,.004,kiln.stained,x+side*.103,.667,.32,8,false);
    }
    box(teaHouse,.44,.057,.14,x,.378,.69,timber,false);
    for(const leg of [-.15,.15]) box(teaHouse,.048,.14,.08,x+leg,.294,.69,timber,false);
  }
  for(const side of [-1,1]) {
    const x=side*1.03;
    box(teaHouse,.060,.052,.74,x,.633,.26,kiln.terra,false);
    for (const z of [-.02,.15,.32,.49]) box(teaHouse,.045,.37,.046,x,.43,z,kiln.terra,false);
  }
  // The painted teapot on the hanging board is visible from both the quay and the ridge path.
  const board=group(teaHouse,.81,1.38,.85);
  bar(teaHouse,.44,1.43,.65,1.12,1.43,.97,.046,timber);
  board.rotation.y=.38;
  for(const x of [-.17,.17]) box(board,.018,.10,.018,x,-.02,0,timber,false);
  box(board,.49,.35,.065,0,-.238,0,'#477970');
  const teapot=prism(board,[[-.12,.022],[-.19,.066],[-.175,.018],[-.112,-.040],[-.084,-.073],
    [.072,-.073],[.118,-.037],[.157,.018],[.147,.056],[.101,.057],[.092,.035],
    [.058,.060],[.067,.080],[.017,.087],[.012,.097],[-.014,.097],[-.022,.081],[-.069,.070],[-.069,.052]],.012,kiln.ivory,kiln.ivory,false);
  teapot.position.set(0,-.24,.041);
  box(teaHouse,1.15,.085,.16,-.12,.15,.92,kiln.ivory);
  box(teaHouse,1.24,.077,.20,-.12,.065,1.08,kiln.stone);

  const quayLane=[[6.70,-1.96],[6.54,-2.58],[6.27,-3.13],[5.87,-3.65],[5.25,-3.81],[4.60,-3.73],[4.00,-3.40]];
  for(let i=0;i<quayLane.length;i++){
    const [x,z]=quayLane[i];
    const slab=box(ridgeVillage,.45,.039,.30,x,.133,z,paving[i%4],false);
    slab.rotation.y=.27*Math.sin(i*1.3);
  }

  // Keep the mountain district compact in the renderer. Materials and shadow flags stay intact.
  function bake(parent) {
    const parcels = new Map();
    const relative = new THREE.Matrix4(), normalMatrix = new THREE.Matrix3();
    const point = new THREE.Vector3(), n = new THREE.Vector3();
    const inv = new THREE.Matrix4().copy(parent.matrixWorld).invert();
    parent.traverse(mesh=>{
      if (!mesh.isMesh) return;
      const g=mesh.geometry;
      const position=g.getAttribute('position'), normal=g.getAttribute('normal'), uv=g.getAttribute('uv');
      const index=g.index;
      relative.multiplyMatrices(inv,mesh.matrixWorld);
      normalMatrix.getNormalMatrix(relative);
      const materialGroups=Array.isArray(mesh.material)?g.groups:[{start:0,count:index?index.count:position.count,materialIndex:0}];
      for(const {start,count,materialIndex} of materialGroups){
        const material=Array.isArray(mesh.material)?mesh.material[materialIndex]:mesh.material;
        const key=material.uuid+'/'+Number(mesh.castShadow);
        if(!parcels.has(key))parcels.set(key,{material,casts:mesh.castShadow,positions:[],normals:[],uvs:[]});
        const parcel=parcels.get(key);
        for(let i=start;i<start+count;i++){
          const j=index?index.getX(i):i;
          point.fromBufferAttribute(position,j).applyMatrix4(relative);
          n.fromBufferAttribute(normal,j).applyNormalMatrix(normalMatrix);
          parcel.positions.push(point.x,point.y,point.z);
          parcel.normals.push(n.x,n.y,n.z);
          parcel.uvs.push(uv?uv.getX(j):0,uv?uv.getY(j):0);
        }
      }
    });
    parent.clear();
    for(const {material,casts,positions,normals,uvs} of parcels.values()){
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
      add(parent,g,material,0,0,0,casts);
    }
  }
  fixed.updateWorldMatrix(true,true);
  // Separate districts remain available to the main timeline as one animated paper panel.
  for(const parent of [...fixed.children]){
    if(parent.isGroup) bake(parent);
  }
  return {};
}
