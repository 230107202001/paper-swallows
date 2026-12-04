import { polygon, seededRandom } from './craft.js';

const TAU = Math.PI * 2;
const RADIUS = 7.58;
const POND_X = 2.55;
const POND_Z = 0;
const POND_A = 1.91;
const POND_B = 1.40;

export function buildStage(scene, root, THREE, craft) {
  const { add, mat, group, box } = craft;
  const random = seededRandom(71329);
  const range = (a, b) => a + (b - a) * random();
  const pick = values => values[Math.floor(random() * values.length)];
  const scratch = new THREE.Object3D();
  const tint = new THREE.Color();
  const cream = '#f9ead6';
  const rose = '#f9c2b7';

  function stockUV(geometry, units = 1.65) {
    const p = geometry.attributes.position;
    const uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      uv[i * 2] = p.getX(i) / units;
      uv[i * 2 + 1] = p.getY(i) / units;
    }
    geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return geometry;
  }
  function planarOutline(points, holes = []) {
    const outline = polygon(points.map(([x, z]) => [x, -z]));
    for (const opening of holes) {
      const path = new THREE.Path();
      opening.forEach(([x, z], index) => index ? path.lineTo(x, -z) : path.moveTo(x, -z));
      path.closePath();
      outline.holes.push(path);
    }
    return outline;
  }
  function flat(points, y, color, opts = {}) {
    const { depth = 0, edge = color, parent = root, holes = [], cast = false } = opts;
    const outline = planarOutline(points, holes);
    const geo = depth ? new THREE.ExtrudeGeometry(outline, {depth, bevelEnabled:false}) : new THREE.ShapeGeometry(outline);
    if (!depth) stockUV(geo);
    const materials = depth ? [mat(color), mat(edge)] : typeof color === 'string' ? mat(color) : color;
    const card = add(parent, geo, materials, 0, y - depth, 0, cast);
    card.rotation.x = -Math.PI / 2;
    return card;
  }
  function disc(cx, cz, rx, rz, steps = 68, wavy = 0) {
    return Array.from({ length: steps }, (_, i) => {
      const angle = i / steps * TAU;
      const f = 1 + Math.sin(5 * angle + .6) * wavy + Math.sin(3 * angle - 2.2) * wavy * .5;
      return [cx + Math.cos(angle) * rx * f, cz + Math.sin(angle) * rz * f];
    });
  }
  function stageLayer(radius, y, depth, color, edge) {
    return flat(disc(0,0,radius,radius,128), y, color, {depth, edge, cast:true});
  }

  const drop = add(scene, stockUV(new THREE.PlaneGeometry(200, 200), 2.5), mat('#f4e5d7', {
    roughness: .99, normalScale: new THREE.Vector2(.44, .44),
  }), 0, -.82, 0, false);
  drop.rotation.x = -Math.PI / 2;

  // Two pierced paper lace leaves flank the round, laminated cut edge.
  for (const side of [-1, 1]) {
    const holes = [];
    const ox = 7.3 * side;
    const transform = (x,z) => [ox + side * x, z];
    const outline = [[-.64,-4.16],[.55,-4.08],[1.28,-3.74],[1.64,-3.16],[2.26,-2.7],[2.56,-2.04],[2.81,-1.29],
      [2.91,-.6],[3.04,0],[2.9,.6],[2.84,1.29],[2.54,2.07],[2.20,2.79],[1.59,3.14],[1.19,3.79],[.43,4.08],[-.72,4.16]]
      .map(([x,z]) => transform(x,z));
    for (let row = -4; row <= 4; row++) {
      const z = row * .77;
      for (let col = 0; col < 3 - (Math.abs(row) >= 3 ? 1 : 0); col++) {
        const cx = .41 + col * .71 + .15 * Math.cos(row * 1.1);
        const angle = (row * .23 + (col % 2 ? .66 : -.65));
        const rh = .29 + .07 * Math.sin(col * 1.6);
        const bulb = [[0,-rh],[.14,-.12],[.175,0],[.116,.12],[0,rh],[-.116,.12],[-.173,0],[-.128,-.12]];
        holes.push(bulb.map(([x,y]) => transform(cx + x*Math.cos(angle)-y*Math.sin(angle), z + x*Math.sin(angle)+y*Math.cos(angle))));
      }
    }
    flat(outline, -.20, '#fdf0df', {depth:.06, edge:'#ce986c', holes, cast:true});
  }
  stageLayer(7.96,-.04,.54,'#eccca8','#d4a780');
  stageLayer(7.94,-.120,.024,'#f4daba','#f7debf');
  stageLayer(7.98,-.221,.018,'#c99872','#e0b690');
  stageLayer(7.94,.044,.14,'#f5dcc0','#ecd0ac');
  flat(disc(0,0,7.96,7.96,128), .104, '#eed5ba', {depth:.063,edge:'#f5dfc3',cast:true});
  flat(disc(0,0,RADIUS,RADIUS,128), .107, cream);
  flat(disc(0,0,7.985,7.985,128), .188, '#fae8d0', {
    depth:.112, edge:'#e9c8a5', holes:[disc(0,0,7.55,7.55,128)], cast:true,
  });
  flat(disc(0,0,7.872,7.872,128), .199, '#f6debd', {
    depth:.014, edge:'#f5d2aa', holes:[disc(0,0,7.83,7.83,128)],
  });
  // A fine incision on the rim catches a warm side light.
  flat(disc(0,0,7.65,7.65,128), .202, '#b58760', {
    holes:[disc(0,0,7.637,7.637,128)],
  });

  // The back half of the paper frame rises in one sweep behind the roofs.
  function backboard(fromRadius, toRadius, lower, upper, color, cut) {
    const sections = 64;
    const strips = [[], []], uvs = [[], []];
    function point(i, radius, atTop) {
      const angle = -Math.PI + i * Math.PI / sections;
      const lift = Math.pow(Math.sin(i * Math.PI / sections), 1.55);
      return [radius * Math.cos(angle), (atTop ? upper : lower)(lift), radius * Math.sin(angle)];
    }
    function quad(index, a, b, c, d) {
      strips[index].push(...a,...b,...d,...b,...c,...d);
      for (const [x,y,z] of [a,b,d,b,c,d]) uvs[index].push((x+.27*z)/1.7,(y+.08*z)/1.7);
    }
    for(let i=0;i<sections;i++){
      const innerLow=point(i,fromRadius,false), inner=point(i,fromRadius,true);
      const innerLowNext=point(i+1,fromRadius,false), innerNext=point(i+1,fromRadius,true);
      const outerLow=point(i,toRadius,false), outer=point(i,toRadius,true);
      const outerLowNext=point(i+1,toRadius,false), outerNext=point(i+1,toRadius,true);
      quad(0,innerLow,innerLowNext,innerNext,inner);
      quad(0,outerLowNext,outerLow,outer,outerNext);
      quad(1,inner,innerNext,outerNext,outer);
    }
    for (const [index, vertices] of strips.entries()) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
      geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs[index],2));
      geometry.computeVertexNormals();
      add(root,geometry,mat(index===0?color:cut,{side:THREE.DoubleSide}),0,0,0,index===0);
    }
  }
  const arc = height => .193 + height * 2.64;
  backboard(7.71,7.92,()=>.155,arc,'#e5bd9d','#fff1dc');
  backboard(7.66,7.96,h=>arc(h)-.028,h=>arc(h)+.037,'#f2d2ad','#ffefd4');
  backboard(7.7,7.93,h=>.183+h*2.33,h=>.195+h*2.35,'#d9ab8b','#f3d5b3');

  // Pink and peach paper inlays create continuous garden rooms beneath the foreground foliage.
  const beds = [
    [-3.45,1.4,2.52,1.94,rose],[-3.59,3.64,1.24,1.08,'#f5b8af'],
    [3.38,3.46,1.74,1.18,'#ffc0aa'],[4.92,2.17,1.22,.92,'#f6b4ac'],
    [-3.63,-1.77,1.37,1.06,'#f8c5bb'],[1.88,-2.07,1.65,.88,'#fbd0b9'],
    [-4.31,-3.35,1.14,.76,'#ead8a6'],[4.09,-3.30,.96,.69,'#eecea2'],
    [-2.7,6.27,1.09,.58,'#f4bdb3'], [2.81,6.14,1.09,.65,'#ffd1b1'],
  ];
  for (let i = 0; i < beds.length; i++) {
    const [x,z,a,b,color] = beds[i];
    flat(disc(x,z,a,b,42,.09),.111 + i*.0004,color,{depth:.009, edge:'#dc9d8d'});
  }
  const stitch = new THREE.CircleGeometry(.032, 5);
  stitch.rotateX(-Math.PI / 2);
  const marks = new THREE.InstancedMesh(stitch, mat('#ffffff'), 330);
  for (let i = 0; i < marks.count; i++) {
    const [x,z,a,b] = beds[Math.floor(i / 33)];
    const angle = range(0, TAU);
    const radius = Math.sqrt(random()) * .83;
    const sx = random() * .75 + .35;
    scratch.position.set(x + a*radius*Math.cos(angle), .122,z + b*radius*Math.sin(angle));
    scratch.rotation.set(0,angle,0);
    scratch.scale.set(sx,1,sx*.82);
    scratch.updateMatrix();
    marks.setMatrixAt(i,scratch.matrix);
    marks.setColorAt(i,tint.set(pick(['#de797a','#ed9a8e','#f5b784','#f0b69f'])));
  }
  root.add(marks);

  // Slightly imperfect rectangular pavers follow the bend in the promenade.
  const centerX = z => -.21 + .53 * Math.sin((z - .60) * .57);
  const paving = polygon([[-.48,-.24],[-.38,-.29],[.45,-.27],[.50,-.14],[.47,.24],[.31,.28],[-.44,.26],[-.51,.14]]);
  const slab = new THREE.ExtrudeGeometry(paving, {depth:.029, bevelEnabled:true, bevelSize:.024, bevelThickness:.014, bevelSegments:1, steps:1});
  slab.rotateX(-Math.PI / 2);
  const stones = new THREE.InstancedMesh(slab, mat('#ffffff'), 22);
  const stoneTints = ['#d0c9c0','#c5c0b9','#bdbfc1','#e4d9cd','#d8d0c5','#e3d4c7'];
  for (let i = 0; i < stones.count; i++) {
    const z = 7.10 - i * .462;
    scratch.position.set(Math.abs(z - 4.95) < 1.5 ? centerX(z)*.4 : centerX(z) + range(-.025,.025), .125, z);
    scratch.rotation.set(0, range(-.09,.09),0);
    scratch.scale.set(range(1,1.19),1,range(.65,.72));
    scratch.updateMatrix();
    stones.setMatrixAt(i,scratch.matrix);
    stones.setColorAt(i,tint.set(pick(stoneTints)));
  }
  stones.castShadow = true;
  stones.receiveShadow = true;
  root.add(stones);

  // The teal pond is a separate sheet inside a ring of individually cut stone coping.
  flat(disc(POND_X,POND_Z,2.27,1.69,64,.026), .119, '#a8a775', {depth:.017, edge:'#b6ac87'});
  flat(disc(POND_X,POND_Z,2.07,1.53,76), .138, '#5c958a');
  const waterColor = mat('#367a7e', {roughness:.62, metalness:.0});
  const water = flat(disc(POND_X,POND_Z,2.05,1.51,76), .149, waterColor);
  water.receiveShadow = true;
  flat(disc(POND_X+.20,POND_Z-.17,1.58,1.0,65,.035), .150, '#347781');
  flat(disc(POND_X-.32,POND_Z+.32,1.37,.86,52,.08), .151, '#438c8e');
  const revetment = group(root, POND_X, 0, POND_Z);
  for (let i = 0; i < 44; i++) {
    const start = TAU * i / 44 + .009;
    const end = TAU * (i+1) / 44 - .012;
    const y = .257 + range(-.011,.014);
    const inside = a => [POND_A * Math.cos(a), POND_B * Math.sin(a)];
    const outside = a => [(POND_A + .26) * Math.cos(a), (POND_B + .24) * Math.sin(a)];
    flat([inside(start), inside(end),outside(end),outside((start+end)/2),outside(start)], y,
      pick(['#cfcdc2','#bdbdb6','#dad4c7','#d7cfc1','#cfc6b7']),
      {depth:.144,edge:pick(['#a5a69c','#b1aa9b','#9fa49f']),parent:revetment,cast:true});
  }
  // A small square stone juts out over the north bank.
  const plinth = box(root,.46,.173,.395,3.01,.23,-1.48,'#b9b9b0');
  plinth.rotation.y=-.11;
  box(root,.49,.066,.42,3.01,.344,-1.48,'#d6cfc0').rotation.y=-.11;

  // Paper highlights drift on the water like printed strokes.
  const reflections = [];
  for (let i = 0; i < 15; i++) {
    const arc = [];
    const length = range(.085,.31);
    for (let j = 0; j <= 8; j++) {
      const t = j/8;
      arc.push([(t-.5)*length, Math.sin(t * Math.PI)*.014]);
    }
    for (let j = 7; j >= 1; j--) {
      const t = j/8;
      arc.push([(t-.5)*length, Math.sin(t * Math.PI)*.025]);
    }
    const material = new THREE.MeshBasicMaterial({
      color:pick(['#c0dfca','#c5dcca','#8db7ac']), transparent:true, depthWrite:false, opacity:.27,
    });
    const card = flat(arc,.154,material);
    const a = range(0,TAU);
    const r = Math.sqrt(random())*.79;
    reflections.push({
      card, material, x:POND_X+Math.cos(a)*r*POND_A, z:POND_Z+Math.sin(a)*r*POND_B, phase:range(0,TAU),
    });
  }

  function roundStone(x, z, radius, elevation, height) {
    return add(root,new THREE.CylinderGeometry(radius, radius*.955, height,12), '#c9c3b7',x,elevation,z,true);
  }
  const tableX=-2.37, tableZ=2.79;
  roundStone(tableX,tableZ,.185,.309,.39);
  roundStone(tableX,tableZ,.475,.541,.12);
  roundStone(tableX,tableZ,.432,.604,.024);
  for (const a of [0.06,2.1,4.01]) {
    const seat=box(root,.31,.308,.34,tableX+Math.cos(a)*.72,.261,tableZ+Math.sin(a)*.67,'#c3b9ac');
    seat.rotation.y=a;
    const cap=box(root,.35,.043,.36,seat.position.x,.424,seat.position.z,'#d6d0c6');
    cap.rotation.y=a;
  }

  // Heavy cutouts can be dropped into frame without a planar sprite or billboarding.
  const petal = polygon([[-.07,-.10],[-.125,-.017],[-.10,.093],[-.042,.133],[0,.090],
    [.062,.128],[.111,.070],[.099,-.020],[.021,-.112]]);
  const fallGeo = new THREE.ExtrudeGeometry(petal,{depth:.009, bevelEnabled:false});
  const airborne = new THREE.InstancedMesh(fallGeo, mat('#ffffff',{side:THREE.DoubleSide}), 84);
  airborne.frustumCulled=false;
  airborne.receiveShadow=true;
  const flight = [];
  const petalTints=['#ed3c74','#f96285','#f683a0','#ed7690','#fca785','#fcb9ac','#fff0cd','#fdc889','#eb4d71'];
  for (let i=0;i<airborne.count;i++) {
    const sources=[[-2.8,1.05],[-3.6,3.8],[3.6,3.2],[3.76,-2.95],[-3.9,-2.7],[-.4,1.8],[1.2,4.3]];
    const [px,pz]=sources[i%sources.length];
    flight.push({
      x:px+range(-1.3,1.3),z:pz+range(-1.1,1.1),y:range(2.4,4.65),
      phase:range(0,1), speed:range(.135,.32), swag:range(.22,.72), twist:range(.60,1.58), size:range(.37,.83),
    });
    airborne.setColorAt(i,tint.set(pick(petalTints)));
  }
  root.add(airborne);

  const fallen = new THREE.InstancedMesh(fallGeo, mat('#ffffff',{side:THREE.DoubleSide}), 96);
  for(let i=0;i<fallen.count;i++){
    const angle=range(0,TAU), radius=range(.35,5.65);
    let x=Math.cos(angle)*radius-.85,z=Math.sin(angle)*radius+.65;
    if(((x-POND_X)/2.2)**2+(z/1.7)**2<1) x-=2.35;
    scratch.position.set(x,.125,z);
    scratch.rotation.set(-Math.PI/2+range(-.14,.14),0,range(0,TAU));
    scratch.scale.setScalar(range(.28,.77));
    scratch.updateMatrix();
    fallen.setMatrixAt(i,scratch.matrix);
    fallen.setColorAt(i,tint.set(pick(petalTints)));
  }
  root.add(fallen);

  return {
    update(time) {
      for (const {card,material,x,z,phase} of reflections) {
        card.position.x=x+.09*Math.sin(time*1.45+phase);
        card.position.z=z+.06*Math.cos(time*1.2+phase);
        material.opacity=.19+.13*Math.sin(time*2+phase)**2;
      }
      flight.forEach((flake,i)=>{
        const p=(time*flake.speed+flake.phase)%1;
        const wave=time*flake.twist+flake.phase*TAU;
        const s=flake.size*Math.min(1,p*18,(1-p)*21);
        scratch.position.set(flake.x+flake.swag*Math.sin(wave)+p*.84, .17+flake.y*(1-p), flake.z+.34*Math.cos(wave*1.18)+p*.43);
        scratch.rotation.set(wave*1.8, wave*.84, wave*.72);
        scratch.scale.set(s,s,s);
        scratch.updateMatrix();
        airborne.setMatrixAt(i,scratch.matrix);
      });
      airborne.instanceMatrix.needsUpdate=true;
    },
  };
}
