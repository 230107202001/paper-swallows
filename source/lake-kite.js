// A goldfish kite cut from one painted sheet. Its bamboo bow gives the print a shallow camber.
function makeFish(THREE, craft, parent) {
  const fish = craft.group(parent);
  const shape = new THREE.Shape();
  shape.moveTo(.61,.05);
  shape.bezierCurveTo(.59,.17,.47,.27,.30,.30);
  shape.quadraticCurveTo(.18,.53,-.07,.48);
  shape.quadraticCurveTo(.035,.40,-.08,.33);
  shape.quadraticCurveTo(-.22,.31,-.37,.15);
  shape.quadraticCurveTo(-.52,.32,-.78,.36);
  shape.quadraticCurveTo(-.74,.15,-.60,.065);
  shape.quadraticCurveTo(-.76,.075,-.88,-.025);
  shape.quadraticCurveTo(-.80,-.116,-.60,-.113);
  shape.quadraticCurveTo(-.76,-.23,-.77,-.38);
  shape.quadraticCurveTo(-.49,-.334,-.32,-.136);
  shape.quadraticCurveTo(-.20,-.22,-.031,-.221);
  shape.quadraticCurveTo(-.02,-.34,-.15,-.40);
  shape.quadraticCurveTo(.08,-.416,.19,-.212);
  shape.quadraticCurveTo(.42,-.216,.57,-.06);
  shape.quadraticCurveTo(.70,-.017,.61,.05);
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 512;
  const ink=canvas.getContext('2d');
  ink.setTransform(canvas.width/1.70,0,0,-canvas.height/1.04,.95*canvas.width/1.70,.53*canvas.height/1.04);
  const wash=ink.createLinearGradient(0,-.25,.08,.40);
  wash.addColorStop(0,'#ffcf78'); wash.addColorStop(.53,'#ed6742'); wash.addColorStop(1,'#bd3439');
  ink.fillStyle=wash; ink.fillRect(-1,-.6,2,1.2);
  function paint(path,color) {ink.fillStyle=color;ink.fill(new Path2D(path));}
  function line(path,color,width) {
    ink.strokeStyle=color;ink.lineWidth=width;ink.lineCap='round';ink.stroke(new Path2D(path));
  }
  function dot(x,y,a,b,color) {
    ink.fillStyle=color;ink.beginPath();ink.ellipse(x,y,a,b,0,0,Math.PI*2);ink.fill();
  }
  paint('M-.32 -.14 Q-.42 0 -.36 .15 Q-.55 .34 -.88 .41 L-.97 -.45 Q-.50 -.36 -.32 -.14','#c54441');
  for(const tip of [[-.79,.36],[-.78,.21],[-.88,-.025],[-.77,-.20],[-.79,-.38]]) {
    line('M-.345 .016 Q-.50 '+(tip[1]*.55)+' '+tip[0]+' '+tip[1],'#ffe6a4',.023);
  }
  line('M-.12 .30 Q.03 .36 .19 .32 M-.055 .43 Q.09 .43 .21 .32 M-.095 -.37 Q.06 -.32 .13 -.20','#ffe5a4',.021);
  for(let row=0;row<3;row++){
    const y=-.071+row*.109;
    for(let j=0;j<3;j++){
      const x=-.31+j*.132+(row%2)*.050;
      line('M'+x+' '+y+' q.079 .041 .107 -.044','#a3413c',.022);
      line('M'+x+' '+(y+.018)+' q.079 .041 .107 -.044','#ffde88',.017);
    }
  }
  line('M.20 .257 Q.32 .055 .142 -.145','#94383b',.026);
  line('M.17 .245 Q.262 .064 .115 -.115','#ffe2a3',.022);
  dot(.433,.119,.106,.103,'#b94735'); dot(.43,.121,.084,.084,'#ffe8a6');
  dot(.451,.13,.052,.052,'#263d46'); dot(.473,.154,.016,.017,'#fff6d5');
  line('M.50 -.04 Q.56 -.065 .62 -.017','#a03b35',.018);
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  const face=craft.mat('#fff9e7',{side:THREE.DoubleSide}).clone();
  face.map=texture;
  const points=shape.getPoints(12);
  const tris=THREE.ShapeUtils.triangulateShape(points,[]);
  const pos=[],uv=[];
  const emboss=(x,y)=>.093*Math.exp(-3*(x+.05)**2)*Math.max(0,1-2.1*Math.abs(y-.035));
  function vertex(a,b,c,level) {
    if(level>0){
      const ab=a.clone().lerp(b,.5),bc=b.clone().lerp(c,.5),ca=c.clone().lerp(a,.5);
      vertex(a,ab,ca,level-1); vertex(ab,b,bc,level-1);
      vertex(ca,bc,c,level-1); vertex(ab,bc,ca,level-1);
      return;
    }
    for(const {x,y} of [a,b,c]){
      pos.push(x,y,emboss(x,y));uv.push((x+.95)/1.70,(y+.51)/1.04);
    }
  }
  for(const [a,b,c] of tris)vertex(points[a],points[b],points[c],2);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.computeVertexNormals();
  craft.add(fish,geometry,face);
  const rim = new THREE.ExtrudeGeometry(shape,{depth:.015,bevelEnabled:false,curveSegments:12});
  // The ochre sheet beneath the print is visible along the outer cut.
  craft.add(fish,rim,'#bd673b',0,0,-.018);
  return fish;
}

export function buildLakeKite(root, THREE, craft) {
  const {group,add,prism}=craft;
  const stock='#efae74', hair='#473c40', jacket='#307b7c', cuffs='#a3ceab', shoe='#523f3d';
  const ball=new THREE.SphereGeometry(1,12,8);
  const rod=new THREE.CylinderGeometry(1,1,1,7);
  const up=new THREE.Vector3(0,1,0);
  function oval(parent,color,x,y,z,rx,ry,rz) {
    const m=add(parent,ball,color,x,y,z);m.scale.set(rx,ry,rz);return m;
  }
  const delta=new THREE.Vector3();
  function fit(m,a,b,r) {
    delta.subVectors(b,a);m.position.copy(a).addScaledVector(delta,.5);
    m.scale.set(r,delta.length(),r);m.quaternion.setFromUnitVectors(up,delta.normalize());
  }
  function stick(parent,start,end,width,color) {
    const m=add(parent,rod,color);fit(m,new THREE.Vector3(...start),new THREE.Vector3(...end),width);
    return m;
  }
  const child=group(root,-12.14,.113,1.39);
  child.rotation.y=1.97;
  for(const side of [-1,1]){
    const z=side*.104;
    stick(child,[side*.082,.287,-.028],[side*.091,.139,z*.40],.052,'#424f60');
    stick(child,[side*.091,.139,z*.40],[side*.107,.042,z],.044,'#47546a');
    oval(child,shoe,side*.106,.036,z+.026,.057,.036,.098);
    oval(child,'#d7b187',side*.106,.013,z+.026,.055,.014,.093);
  }
  const torso=group(child,0,.246,-.018);
  torso.rotation.x=-.17;
  prism(torso,[[-.14,0],[-.107,.205],[-.12,.266],[-.067,.314],[.072,.314],[.123,.257],[.109,.154],[.146,0]],.135,jacket,'#2c6367');
  const placket=prism(torso,[[-.024,.28],[.021,.291],[.103,.188],[.089,.173]],.008,cuffs,cuffs,false);
  placket.position.z=.076;
  for(const y of [.063,.119,.176])oval(torso,'#f3c589',.083,y,.074,.016,.008,.007);
  const head=group(torso,.008,.394,.017);
  head.rotation.x=-.35;head.rotation.y=-.35;
  oval(head,stock,0,0,0,.107,.12,.098);
  oval(head,hair,0,.049,-.012,.111,.10,.097);
  oval(head,stock,0,-.007,.044,.097,.092,.073);
  for(const side of [-1,1]){
    oval(head,'#473238',side*.048,.013,.106,.012,.015,.008);
    oval(head,'#d67457',side*.065,-.016,.092,.023,.011,.008);
    oval(head,'#d85648',side*.094,.11,-.023,.047,.044,.043);
    oval(head,hair,side*.103,.137,-.035,.046,.043,.045);
  }
  oval(head,stock,0,-.003,.118,.021,.019,.017);
  const shoulder=group(torso,-.103,.238,.014);
  stick(shoulder,[0,0,0],[-.059,-.027,.085],.047,jacket);
  stick(shoulder,[-.059,-.027,.085],[-.083,.027,.143],.044,cuffs);
  oval(shoulder,stock,-.083,.045,.15,.033,.037,.032);
  stick(torso,[.111,.23,0],[.16,.139,.086],.048,jacket);
  stick(torso,[.16,.139,.086],[.097,.155,.19],.043,cuffs);
  oval(torso,stock,.078,.156,.188,.032,.033,.036);
  stick(torso,[.02,.126,.191],[.12,.225,.188],.042,'#b66a42');
  for(const s of [0,1])oval(torso,'#f4bc70',.021+s*.097,.127+s*.097,.189,.053,.020,.058).rotation.z=-.65;
  const pinch=group(shoulder,-.083,.068,.148);

  const fish=makeFish(THREE,craft,root);
  const tow=group(fish,-.035,.025,.135);
  for (const [x,y] of [[-.23,.06],[.22,.04],[-.035,-.148]]) {
    stick(fish,[x,y,.071],[-.035,.025,.135],.0036,'#c59464');
  }

  function streamer(x,y,length,width,color,phase) {
    const count=14;
    const positions=new Float32Array((count+1)*2*3), index=[],uv=[];
    for(let i=0;i<=count;i++){
      uv.push(i/count,0,i/count,1);
      if(i<count)index.push(i*2,i*2+1,i*2+2,i*2+2,i*2+1,i*2+3);
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geometry.setIndex(index);
    const ribbon=add(fish,geometry,craft.mat(color,{side:THREE.DoubleSide}),x,y,.005,false);
    ribbon.frustumCulled=false;
    return seconds=>{
      for(let i=0;i<=count;i++){
        const u=i/count, wave=seconds*4.75-u*4.8+phase;
        const px=-length*u*(.78+.035*Math.sin(wave));
        const py=-u*length*.43+.120*u*Math.sin(wave);
        const pz=.105*u*Math.sin(wave*.83+seconds*.79);
        const half=width*(1-.52*u)*(.74+.26*Math.cos(wave));
        geometry.attributes.position.setXYZ(2*i,px,py+half,pz);
        geometry.attributes.position.setXYZ(2*i+1,px,py-half,pz+half*.34*Math.sin(wave));
      }
      geometry.attributes.position.needsUpdate=true;geometry.computeVertexNormals();
    };
  }
  const ribbons=[streamer(-.70,-.28,.59,.037,'#d74d40',.4),streamer(-.73,-.04,.71,.029,'#f3b943',1.4)];
  const lineGroup=group(root);
  const segments=Array.from({length:8},()=>add(lineGroup,rod,'#986d4f',0,0,0,false));
  const a=new THREE.Vector3(), b=new THREE.Vector3(), cur=new THREE.Vector3(), prev=new THREE.Vector3();
  return {
    update(t) {
      const gust=Math.sin(1.83*t+.38), wave=Math.sin(2.85*t);
      fish.position.set(-11.02+.22*gust,2.99+.146*Math.sin(2.11*t+.8),-.25+.17*Math.sin(1.52*t));
      fish.rotation.set(.13+.085*wave,-.54+.13*gust,.24+.13*Math.sin(2.11*t),'YXZ');
      shoulder.rotation.x=-.18-.19*gust;
      head.rotation.z=-.075+.041*wave;
      for(const move of ribbons)move(t);
      pinch.getWorldPosition(a);tow.getWorldPosition(b);
      lineGroup.worldToLocal(a);lineGroup.worldToLocal(b);
      prev.copy(a);
      for(const [i,m] of segments.entries()){
        const u=(i+1)/segments.length;
        cur.lerpVectors(a,b,u);
        const sag=4*u*(1-u);
        cur.y-=sag*(.112+.021*gust);
        cur.x+=sag*.018*wave;
        fit(m,prev,cur,.005);
        prev.copy(cur);
      }
    },
  };
}
