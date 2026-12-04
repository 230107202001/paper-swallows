import { polygon, seededRandom } from './craft.js';

export const TAU = 2 * Math.PI;
export const LAKE = { x: -12.7, z: 5.9, a: 5.25, b: 3.95 };
const tributary = [[16,4.85],[13,5.9],[8,8.3],[4,8.8],[0,8.3],[-4,10.4],[-8,11.6],[-11,9.4],[-14,7.5]];
const westStream = [[13,-11.0],[9.2,-11.4],[7,-12.6],[3,-13.9],[1,-13.55],[-2,-12],[-5,-9.45],[-8,-7.65],[-11,-7.1],[-14,-9.4]];
const backStream = [[-3,10.08],[-4.4,9.65],[-6.4,7.1],[-7.7,4.8],[-7.0,1],[-6.05,-1.5],[-5.6,-3.5],[-6.25,-6],[-8,-7.65]];
const boardOutline = [[-22.9,14.6],[-19,16.1],[-8,16.9],[4,16.4],[14,16.1],[22.8,14.35],
  [24.0,9.4],[24.65,1.24],[24,-8.1],[21.9,-13.6],[16.36,-15.65],[7.8,-16.1],[-2.5,-15.7],
  [-13,-16.04],[-20.4,-14.1],[-24,-10.5],[-24.64,-2.1],[-24.3,7.8]];

function smoothProfile(points, z) {
  const end = points.findIndex(([pz], i) => i > 0 && (z >= pz && z <= points[i-1][0] || z <= pz && z >= points[i-1][0]));
  if (end < 0) return Math.abs(z-points[0][0]) < Math.abs(z-points.at(-1)[0]) ? points[0][1] : points.at(-1)[1];
  const [z0,x0]=points[end-1], [z1,x1]=points[end];
  const before=points[Math.max(0,end-2)], after=points[Math.min(points.length-1,end+1)];
  const t=(z-z0)/(z1-z0), t2=t*t, t3=t2*t;
  const inSlope=(x1-before[1])/(z1-before[0])*(z1-z0);
  const outSlope=(after[1]-x0)/(after[0]-z0)*(z1-z0);
  return (2*t3-3*t2+1)*x0+(t3-2*t2+t)*inSlope+(-2*t3+3*t2)*x1+(t3-t2)*outSlope;
}
export const canalX = z => smoothProfile(tributary,z);

export function buildTerrain(scene, root, THREE, craft) {
  const { mat, add, group }=craft;
  const random=seededRandom(935204);
  const between=(a,b)=>a+(b-a)*random();
  const pick=items=>items[Math.floor(random()*items.length)];
  const outlineMat='#e7c79f';
  const pathColor='#e8d5ba';
  const sheetColor='#f2dfbc';
  const water='#4dafa8';
  const brightWater='#67b9ad';
  const bank='#a7b998';
  const dummy=new THREE.Object3D();
  const color=new THREE.Color();

  function flat(points,y,fill,opts={}) {
    const {depth=0,edge=outlineMat, parent=root,cast=false,holes=[]}=opts;
    const shape=polygon(points.map(([x,z])=>[x,-z]));
    holes.forEach(ring=>{
      const cut=new THREE.Path();
      ring.forEach(([x,z],i)=>i?cut.lineTo(x,-z):cut.moveTo(x,-z));
      cut.closePath();
      shape.holes.push(cut);
    });
    const geo=depth?new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false}):new THREE.ShapeGeometry(shape);
    const position=geo.attributes.position;
    const uv=geo.attributes.uv;
    if (!depth) for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/1.8,position.getY(i)/1.8);
    const card=add(parent,geo,depth?[mat(fill),mat(edge)]:fill,0,y-depth,0,cast);
    card.rotation.x=-Math.PI/2;
    return card;
  }
  function disk(cx,cz,rx,rz,n=56,rough=0,phase=.6) {
    return Array.from({length:n},(_,i)=>{
      const a=i/n*TAU;
      const r=1+rough*Math.sin(a*5+phase)+rough*.61*Math.cos(a*3-phase);
      return [cx+Math.cos(a)*rx*r,cz+Math.sin(a)*rz*r];
    });
  }
  function ribbon(points,width,top,fill,opts={}) {
    const a=[],b=[];
    const rows=Math.ceil(Math.abs(points.at(-1)[0]-points[0][0])/.28);
    for(let i=0;i<=rows;i++){
      const z=THREE.MathUtils.lerp(points[0][0],points.at(-1)[0],i/rows);
      const x=smoothProfile(points,z);
      const w=(typeof width==='number'?width:width(z))*.5 + .035*Math.sin(1.41*i);
      a.push([x-w,z]); b.push([x+w,z]);
    }
    return flat(a.concat(b.reverse()),top,fill,opts);
  }
  function expand(points,factor){ return points.map(([x,z])=>[x*factor,z*factor]); }

  const ground=new THREE.PlaneGeometry(280,280);
  for(let j=0;j<ground.attributes.uv.count;j++)ground.attributes.uv.setXY(j,ground.attributes.uv.getX(j)*72,ground.attributes.uv.getY(j)*72);
  add(scene,ground,mat('#eedcc8',{roughness:1,normalScale:new THREE.Vector2(.43,.43)}),0,-.71,0,false).rotation.x=-Math.PI/2;

  flat(expand(boardOutline,1.006),-.025,'#e6be9c',{depth:.51,edge:'#c79772',cast:true});
  flat(expand(boardOutline,1.008),-.34,'#f0ceb0',{depth:.035,edge:'#f3d1b0'});
  flat(expand(boardOutline,1.010),-.20,'#d9ae85',{depth:.026,edge:'#ddab83'});
  flat(boardOutline,.078,'#eecda5',{depth:.105,edge:'#f4d9b4',cast:true});
  flat(expand(boardOutline,.994),.10,sheetColor);
  flat(expand(boardOutline,.996),.102,'#d9b78d',{holes:[expand(boardOutline,.987)]});

  const meadows=[
    [-19.2,7.95,4.35,5.18,'#ebc2ac'],[-6.6,10.8,4.44,3.4,'#f4cbbb'],[1.5,10.85,5.22,3.97,'#efd3a9'],
    [13.56,8.71,4.35,5.29,'#efc0a5'],[18.96,5.9,4.35,5.75,'#edc2a9'],[19.8,-3.7,3.7,4.45,'#e5bf9b'],
    [15.7,-7.26,5.2,4.45,'#edc9a4'],[2.33,-7.8,5.5,4.15,'#e4c2a2'],[-7.57,-6.38,4.72,3.8,'#dfbf9c'],
    [-15.7,-5.2,6.7,4.86,'#decc9a'],[-4.4,1.7,6.4,6.02,'#f5c2ab'],[-19.3,-.64,3.7,3.3,'#e3ca96'],
    [4.4,-2.23,3.2,3.4,'#e9c49c'],[13.07,1.6,3.7,3.9,'#efd2a7'],[20.2,9.9,3.4,3.1,'#e8c39e'],
  ];
  meadows.forEach(([x,z,w,d,c],i)=>flat(disk(x,z,w,d,40,.058,i),.103+i*.00038,c,{depth:.009,edge:'#d1af81'}));
  const lake=disk(LAKE.x,LAKE.z,LAKE.a,LAKE.b,80,.063,.8);
  const shore=disk(LAKE.x,LAKE.z,LAKE.a+.39,LAKE.b+.35,80,.061,.8);
  const undermat=disk(LAKE.x,LAKE.z,LAKE.a+.70,LAKE.b+.57,80,.06,.8);
  ribbon(westStream,1.75,.110,'#bbba94');
  ribbon(westStream,1.43,.120,bank);
  ribbon(westStream,1.17,.129,water);
  ribbon(tributary,3.04,.118,'#cbbb92');
  ribbon(tributary,2.72,.126,bank);
  ribbon(tributary,2.38,.138,water);
  ribbon(tributary,1.35,.141,'#49a6a0');
  ribbon(backStream,1.53,.118,bank);
  ribbon(backStream,1.22,.134,brightWater);
  flat(undermat,.126,'#cbc198',{depth:.012,edge:'#bea37e'});
  flat(shore,.135,bank);
  flat(lake,.145,brightWater);
  flat(disk(LAKE.x+.15,LAKE.z+.25,LAKE.a*.81,LAKE.b*.75,61,.080,1),.147,'#54aca6');
  flat(disk(LAKE.x-.69,LAKE.z+.54,LAKE.a*.49,LAKE.b*.43,51,.073,2),.149,'#51a5a1');

  // Dry walkways connect every district even when its folding pieces are still in the page.
  const roads=[
    {course:[[14.8,-18.5],[12.0,-16.8],[10,-14.3],[10.5,-12],[11,-8],[9,-5],[6.0,-3.4]],w:1.42},
    {course:[[13.3,2.45],[10.8,3.4],[8.85,5.08],[6.2,6.22],[3.1,6.4],[.04,6.65],[-3.1,7.62],[-7.1,7.24]],w:1.17},
    {course:[[13.5,9.45],[11.2,10.05],[8.3,10.49],[5.2,11.22],[2.2,11.65],[-.8,11.82],[-3.5,13.35],[-6,14.0],[-9.7,16.5]],w:1.23},
    {course:[[-4.9,-3.4],[-7,-3.52],[-9.2,-4.118],[-12.7,-5.13],[-14.5,-4.3]],w:1.25},
    {course:[[-8.0,12.36],[-10.6,13.38],[-11.75,14.15],[-14.73,13.45]],w:1.15},
    {course:[[11.8,-18.28],[8.2,-19.4],[4.5,-19.28],[.6,-17.65],[-3.9,-16.2]],w:1.04},
  ];
  // A flat card follows the true 2D path, so U-shaped shores can turn without doubling back in Z.
  for(const {course,w} of roads){
    const points=course.map(([z,x])=>new THREE.Vector3(x,0,z));
    const curve=new THREE.CatmullRomCurve3(points);
    const left=[],right=[];
    const steps=Math.ceil(curve.getLength()*3.2);
    for(let i=0;i<=steps;i++){
      const s=i/steps;
      const p=curve.getPointAt(s), v=curve.getTangentAt(s);
      const width=w*.5+.05*Math.sin(i*1.16);
      left.push([p.x-v.z*width,p.z+v.x*width]);
      right.push([p.x+v.z*width,p.z-v.x*width]);
    }
    flat(left.concat(right.reverse()),.116,pathColor,{depth:.012,edge:'#c7ab8e'});
  }

  const paver=new THREE.ExtrudeGeometry(polygon([[-.34,-.20],[-.20,-.26],[.23,-.23],[.34,-.13],[.32,.15],[.22,.22],[-.25,.22],[-.36,.10]]),{depth:.045,bevelEnabled:false});
  paver.rotateX(-Math.PI/2);
  const slabs=[];
  for(const {course,w} of roads){
    const curve = new THREE.CatmullRomCurve3(course.map(([z,x])=>new THREE.Vector3(x,0,z)));
    const length=curve.getLength();
    for(let distance=.38;distance<length;distance+=between(.42,.66)){
      const p=curve.getPointAt(distance/length), v=curve.getTangentAt(distance/length);
      for(const side of [-1,1]){
        slabs.push({x:p.x-v.z*side*w*.214,z:p.z+v.x*side*w*.214,dy:between(.0,.009),
          angle:Math.atan2(v.x,v.z)+between(-.16,.16),gain:between(.69,.91)});
      }
    }
  }
  const stones=new THREE.InstancedMesh(paver,mat('#ffffff'),slabs.length);
  slabs.forEach(({x,z,dy,angle,gain},i)=>{
    dummy.position.set(x,.115+dy,z);
    dummy.rotation.set(0,angle,0);
    dummy.scale.set(gain,between(.55,.71),gain);
    dummy.updateMatrix();
    stones.setMatrixAt(i,dummy.matrix);
    stones.setColorAt(i,color.set(pick(['#c4b8aa','#d8c9b7','#b9b3a9','#ddc5ac','#dbd0bf','#cfc1b0'])));
  });
  stones.castShadow=true;
  stones.receiveShadow=true;
  root.add(stones);

  const curvedLine = new THREE.Shape();
  curvedLine.moveTo(-.5,0);
  curvedLine.quadraticCurveTo(0,.105,.5,0);
  curvedLine.quadraticCurveTo(0,.063,-.5,0);
  const ripGeo=new THREE.ShapeGeometry(curvedLine, 12);
  ripGeo.rotateX(-Math.PI/2);
  const ripples=[];
  for(let i=0;i<108;i++){
    const z=between(-13.7,15.15), x=canalX(z)+between(-.88,.88);
    ripples.push([x,z,.1435,between(.27,.88),between(-.45,.55)]);
  }
  for(let i=0;i<90;i++){
    const a=between(0,TAU), r=Math.sqrt(random())*.86;
    ripples.push([LAKE.x+Math.cos(a)*LAKE.a*r,LAKE.z+Math.sin(a)*LAKE.b*r,.151,between(.25,1.03),between(-.36,.27)]);
  }
  const marks=new THREE.InstancedMesh(ripGeo,new THREE.MeshLambertMaterial({side:THREE.DoubleSide}),ripples.length);
  ripples.forEach(([x,z,y,s,turn],i)=>{
    dummy.position.set(x,y,z); dummy.rotation.set(0,turn,0);dummy.scale.setScalar(s);dummy.updateMatrix();
    marks.setMatrixAt(i,dummy.matrix);
    marks.setColorAt(i,color.set(pick(['#c0ddd0','#9bcbb7','#8bc9bd','#acd8ca'])));
  });
  root.add(marks);

  for(const [cx,cz,rx,rz,num] of [[LAKE.x,LAKE.z,LAKE.a,LAKE.b,76]]){
    const coping=new THREE.InstancedMesh(paver,mat('#ffffff'),num);
    for(let i=0;i<num;i++){
      const a=TAU*(i+between(-.17,.17))/num;
      const j=1+.063*Math.sin(a*5+.8)+.0384*Math.cos(a*3-.8);
      dummy.position.set(cx+Math.cos(a)*(rx+.07)*j,.118,cz+Math.sin(a)*(rz+.05)*j);
      dummy.rotation.set(0,-a+Math.PI/2,0);
      dummy.scale.set(between(.46,.71),between(.43,1.3),between(.52,.88));
      dummy.updateMatrix();
      coping.setMatrixAt(i,dummy.matrix);
      coping.setColorAt(i,color.set(pick(['#d2c8b5','#bcbbae','#d9cbb8','#b5b4a5'])));
    }
    coping.castShadow=true;
    coping.receiveShadow=true;
    root.add(coping);
  }

  // Mountains are standing folded cardstock with differently shaded faces and an exposed cut edge.
  const ridges=group(root,0,.10,0);
  const mountainColors=[
    ['#afada6','#c3b5a6','#9d9991','#dfcab0'],
    ['#b49c8f','#dbc2a9','#a78476','#ead5bc'],
    ['#b7a58c','#d6c1a0','#a08f7d','#e7d5b6'],
    ['#a7a69b','#bfbfb0','#8d9790','#d8cdb7'],
    ['#ca9c8b','#dfb79c','#ba8b82','#f0cfb5'],
  ];
  function mountain(x,z,h,w,d,p){
    const [cold,lit,deep,cut]=mountainColors[p%mountainColors.length];
    const fold=group(ridges,x,0,z);
    const lip=[[-w*.59,0],[-w*.38,h*.28],[-w*.21,h*.64],[-w*.10,h*.72],
      [w*.045,h],[w*.195,h*.71],[w*.32,h*.54],[w*.43,h*.27],[w*.63,0]];
    const outline=craft.prism(fold,lip,.13,cold,cut,false);
    outline.position.z=-.06;
    const front = new THREE.BufferGeometry();
    const peak=[w*.045,h,.055];
    const bottom=[w*.018,0,d];
    const coords=[];
    const faceCols=[];
    for(let i=0;i<lip.length-1;i++){
      const at=[lip[i][0],lip[i][1],.07], next=[lip[i+1][0],lip[i+1][1],.071];
      if(lip[i][1]===h)at[2]=peak[2];
      coords.push(...at,...next,...bottom);
      const tint=new THREE.Color(i<3?lit:i<5?cut:i<6?cold:deep);
      for(let k=0;k<3;k++)faceCols.push(tint.r,tint.g,tint.b);
    }
    front.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
    front.setAttribute('color',new THREE.Float32BufferAttribute(faceCols,3));
    const uvs=[];
    for(let i=0;i<coords.length;i+=3)uvs.push((coords[i]+coords[i+2]*.19)/2.2,coords[i+1]/2.2);
    front.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
    front.computeVertexNormals();
    add(fold,front,mat('#ffffff',{vertexColors:true,side:THREE.DoubleSide}),0,0,0,true);
    const rise = [ [lip[2][0],lip[2][1]], [lip[4][0],lip[4][1]], [lip[5][0],lip[5][1]], [lip[5][0]*.75,lip[5][1]+h*.03],
      [lip[4][0],lip[4][1]-h*.073], [lip[2][0]+w*.032,lip[2][1]-h*.029]];
    const ridgeInk=craft.prism(fold,rise,.024,'#dcc8aa',cut,false);
    ridgeInk.position.z=.085;
  }
  for(const [x,z,h,w,d,p] of [
    [-21.8,-13.0,5.6,7.8,2.4,0],[-16.6,-14.6,6.5,8.6,2.2,2],[-10.4,-14.9,6.1,7.2,2.1,1],
    [-4.5,-15.46,6.3,8.1,2.25,3],[1.9,-15.17,6.6,7.45,2.1,2],[7.7,-14.83,5.4,7.4,2.0,1],
    [13.71,-14.9,7.15,7.5,2.3,0],[19.85,-14.46,6.1,7.4,2.65,3],
    [-21.54,-10.9,3.55,5.1,1.55,1],[-11.95,-12.3,3.9,6.4,1.53,4],[-6.4,-12.7,3.5,5.6,1.75,2],
    [5.4,-11.9,3.9,5.0,1.55,4],[10.0,-11.9,3.0,4.1,1.35,2],[21.1,-11.3,4.6,5.3,1.55,1],
  ]) mountain(x,z,h,w,d,p);

  const clouds=[];
  const cloudOutline=[[-2.6,.0],[-2.4,.24],[-1.94,.32],[-1.61,.52],[-1.10,.46],[-.80,.84],[-.40,.90],
    [-.08,.65],[.35,.75],[.63,.45],[1.15,.43],[1.44,.25],[2.11,.23],[2.59,.04],[2.47,-.085],[-2.52,-.081]];
  for(const [x,y,z,s] of [[-16.8,5.9,-12.2,.92],[-8.4,6.5,-14.8,.84],[.8,7.8,-14.0,1], [9.8,5.87,-14.0,1],[18.8,6.95,-12.4,.73]]){
    const cl=group(ridges,x,y,z);
    craft.prism(cl,cloudOutline,.041,'#fff3dc','#e1c8a4',false);
    const plate=craft.prism(cl,cloudOutline.map(([a,b])=>[a*.97,b*.82-.028]),.025,'#f9e9d0','#e4c9a7',false);
    plate.position.set(-.07,-.06,.036);
    cl.scale.setScalar(s);
    clouds.push([cl,x,y]);
  }

  return {
    flat, disk, ridges,
    update(time) {
      for(const [i,[cloud,x,y]] of clouds.entries()){
        cloud.position.x=x+.55*Math.sin(time*.15+i*1.7);
        cloud.position.y=y+.07*Math.cos(time*.41+i);
      }
    },
  };
}
