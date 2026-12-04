import { polygon, seededRandom } from './craft.js';
import { LAKE, canalX, TAU } from './terrain.js';

export function buildGroves(root, THREE, craft) {
  const random=seededRandom(620315);
  const r=(lo,hi)=>lo+(hi-lo)*random();
  const pick=list=>list[Math.floor(random()*list.length)];
  const dummy=new THREE.Object3D();
  const tint=new THREE.Color();

  function foldedPetalShape() {
    const outline=new THREE.Shape();
    outline.moveTo(0,0);
    outline.quadraticCurveTo(-.37,.36,-.45,.66);
    outline.quadraticCurveTo(-.51,.97,-.26,1.04);
    outline.quadraticCurveTo(-.103,1.08,0,.91);
    outline.quadraticCurveTo(.14,1.10,.28,1.04);
    outline.quadraticCurveTo(.51,.95,.43,.66);
    outline.quadraticCurveTo(.33,.30,0,0);
    return outline;
  }
  const petal=new THREE.ExtrudeGeometry(foldedPetalShape(),{depth:.016,bevelEnabled:false,curveSegments:3});
  const stemGeometry=new THREE.CylinderGeometry(.68,1,1,6);
  const leaf=new THREE.BufferGeometry();
  leaf.setAttribute('position',new THREE.Float32BufferAttribute([
    0,0,0, -.18,.26,.16, 0,.31,.242,
    0,0,0, 0,.31,.242, .18,.26,.16,
    -.18,.26,.16, 0,.61,.41, 0,.31,.242,
    0,.31,.242, 0,.61,.41, .18,.26,.16,
  ],3));
  leaf.setAttribute('uv',new THREE.Float32BufferAttribute([.5,0,0,.5,.5,.5,.5,0,.5,.5,1,.5,0,.5,.5,1,.5,.5,.5,.5,.5,1,1,.5],2));
  leaf.computeVertexNormals();
  const stamens=new THREE.CylinderGeometry(.145,.115,.10,8);
  const grass=[];
  const stems=[];
  const bloom=[];
  const centres=[];

  const sectors=[
    [-20.9,10.7,1.8,1.33,31],[-18.65,11.91,1.25,.93,29],[-18.43,8.1,.69,1.45,17],
    [-16.25,10.8,1.0,.85,25],[-14.47,11.25,1.46,.81,24],[-11.05,10.29,.90,.62,17],
    [-8.76,9.03,.55,.87,20],[-7.21,11.6,1.4,.98,23],[-5.74,8.8,.82,.63,20],[-2.1,8.6,.66,.50,17],
    [-.5,11.24,.91,.58,16],[1.12,8.81,1.06,.68,25],[3.66,11.64,.69,.72,18],
    [11.8,12.16,1.47,1.28,26],[15.7,11.46,1.42,.97,24],[20.77,11.73,1.43,.78,25],
    [21.05,8.47,1.72,1.02,26],[20.8,4.65,1.75,.83,22],[18.16,2.65,1.5,.89,18],
    [16.23,2.04,1.08,.54,19],[14.24,-1.42,.72,.45,19],[17.0,-2.72,1.0,.54,21],
    [22.46,-3.94,.95,1.25,20],[20.8,-8.55,1.12,.62,19],[23.0,-7.81,.61,1.1,18],
    [6.31,-5.24,.42,.53,14],[5.06,-6.72,.78,.48,18],[1.68,-7.41,1.28,.71,17],
    [-3.6,-7.97,.92,.68,17],[-8.78,-8.21,.94,.96,19],[-22.6,-6.9,.72,1.29,22],
    [-21.34,.86,.99,.89,18],[-20.2,4.02,.91,.61,19],[-18.89,2.50,.79,.84,18],
  ];
  function plant(x,y,z,s,poppy){
    const a=r(0,TAU);
    const petalOptions=poppy?['#f53f73','#e23668','#db346a','#f06a81','#f67d8b','#fca590']
      :['#fff1d4','#f8a79b','#ffd2af','#fbc084','#ffdc8a','#f68ea0','#fbe0cc'];
    const h=r(.22,.65)*s;
    stems.push({x,y:y+h*.49,z,h,s:s*.028,c:'#789053',a});
    const orientation=new THREE.Euler(-r(.81,1.44),0,a);
    const q=new THREE.Quaternion().setFromEuler(orientation);
    for(let i=0;i<5;i++){
      const ang=i*TAU/5;
      bloom.push({x,y:y+h,z,s:r(.135,.22)*s,a:ang,face:q,c:pick(petalOptions)});
    }
    centres.push({x,y:y+h+.032*s,z,s:s*.34,c:pick(['#ffe276','#ffc265','#fff0a0','#db9952'])});
    if(random()>.14){
      grass.push({x,y,z,s:r(.41,.88)*s,a:a+.7,c:pick(['#879c55','#b2ab65','#a1ac6b','#779765'])});
      grass.push({x,y,z,s:r(.32,.75)*s,a:a+3.5,c:pick(['#9ba65c','#a0a95c','#bac277'])});
    }
  }

  for(const [idx,[x,z,ax,az,n]] of sectors.entries()){
    for(let i=0;i<n;i++){
      const a=r(0,TAU), d=Math.sqrt(random());
      const px=x+ax*d*Math.cos(a), pz=z+az*d*Math.sin(a);
      if(((px-LAKE.x)/5.4)**2+((pz-LAKE.z)/4.06)**2<1 || Math.abs(px-canalX(pz))<1.39) continue;
      plant(px,.116,pz,r(.70,1.39),idx%3===0||random()<.26);
    }
  }

  // Blossoms up close at the first bend mask the lake until the camera clears the bough.
  for(const [tx,tz,ts] of [[-19.8,10.25,1],[-9.31,9.47,.79],[4.18,11.89,.72],[20.4,2.3,.81],[-.4,-6.82,.72]]){
    const pivot=craft.group(root,tx,.119,tz);
    const wood='#925f4e';
    const bark='#6a493f';
    const end=new THREE.Vector3();
    const origin=new THREE.Vector3();
    const up=new THREE.Vector3(0,1,0);
    function branch(x,y,z,dx,dy,dz,rad){
      origin.set(x,y,z);end.set(dx,dy,dz);
      const piece=craft.add(pivot,stemGeometry,rad>.16?bark:wood,(x+dx)/2,(y+dy)/2,(z+dz)/2,true);
      piece.scale.set(rad,origin.distanceTo(end),rad);
      piece.quaternion.setFromUnitVectors(up,end.sub(origin).normalize());
    }
    branch(0,0,0,.07,1.55*ts,-.10,.18*ts);
    branch(.07,1.38*ts,-.10,.22,2.27*ts,.01,.12*ts);
    for(let i=0;i<7;i++){
      const a=i*TAU/7+r(-.18,.21);
      const bodyX=Math.cos(a)*r(.40,.90)*ts;
      const bodyZ=Math.sin(a)*r(.36,.78)*ts;
      const bodyY=r(1.72,2.38)*ts;
      branch(.08,1.20*ts,-.09,bodyX,bodyY,bodyZ,.092*ts);
      const x=bodyX*1.38,z=bodyZ*1.38,y=bodyY+r(.22,.49)*ts;
      branch(bodyX,bodyY,bodyZ,x,y,z,.055*ts);
      for(let j=0;j<7;j++) plant(tx+x+r(-.51,.51)*ts,.09+y+r(-.21,.38)*ts,tz+z+r(-.45,.45)*ts,r(.66,1.05)*ts,true);
    }
  }

  const stock=craft.mat('#ffffff',{side:THREE.DoubleSide});
  const localRotation=new THREE.Quaternion();
  const zAxis=new THREE.Vector3(0,0,1);
  function batch(geometry,items,apply,shadow) {
    const mesh=new THREE.InstancedMesh(geometry,stock,items.length);
    items.forEach((item,i)=>{
      apply(item);
      dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);
      mesh.setColorAt(i,tint.set(item.c));
    });
    mesh.castShadow=shadow;
    mesh.receiveShadow=true;
    root.add(mesh);
    return mesh;
  }
  batch(stemGeometry,stems,({x,y,z,h,s})=>{
    dummy.position.set(x,y,z);dummy.rotation.set(0,0,0);dummy.scale.set(s,h,s);
  },false);
  batch(leaf,grass,({x,y,z,a,s})=>{
    dummy.position.set(x,y,z);dummy.rotation.set(0,a,0);dummy.scale.setScalar(s);
  },false);
  batch(petal,bloom,({x,y,z,a,face,s})=>{
    dummy.position.set(x,y,z);dummy.quaternion.copy(face).multiply(localRotation.setFromAxisAngle(zAxis,a));dummy.scale.setScalar(s);
  },true);
  batch(stamens,centres,({x,y,z,s})=>{
    dummy.position.set(x,y,z);dummy.rotation.set(.07,0,.04);dummy.scale.setScalar(s);
  },false);

  const drifting=new THREE.InstancedMesh(petal,stock,60);
  drifting.frustumCulled=false;
  root.add(drifting);
  const gusts=Array.from({length:drifting.count},(_,i)=>{
    const [x,z]=[[-19.8,10.25],[-9.3,9.4],[-3.0,1.7],[4.18,11.89],[17.1,-4.2]][i%5];
    drifting.setColorAt(i,tint.set(pick(['#ec5581','#f77c8d','#ffa7a0','#ffd8ae','#fff1d8'])));
    return {x:x+r(-.69,.69),z:z+r(-.64,.62),speed:r(.16,.33),height:r(1.8,3.8),shift:r(-.93,.93),seed:random(),scale:r(.07,.18)};
  });
  return {
    update(time) {
      gusts.forEach(({x,z,speed,height,shift,seed,scale},i)=>{
        const p=(seed+time*speed)%1;
        const wind=time*.96+seed*TAU;
        dummy.position.set(x+shift*p+.45*Math.sin(wind),.18+(1-p)*height,z+.78*p+.23*Math.cos(wind*1.7));
        dummy.rotation.set(wind*1.91+seed,wind*1.09,wind*.76+seed);
        dummy.scale.setScalar(Math.min(p*14,(1-p)*19,1)*scale);
        dummy.updateMatrix();drifting.setMatrixAt(i,dummy.matrix);
      });
      drifting.instanceMatrix.needsUpdate=true;
    },
  };
}
