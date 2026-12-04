import * as THREE from 'three';

function opening(time, start, end) {
  const t = THREE.MathUtils.clamp((time - start) / (end - start), 0, 1);
  return t * t * (3 - 2 * t);
}

// Lead-pencil silhouettes are printed on the base card below the solid pieces.
function makePlan(parent, [left, front, right, back], height, draw) {
  const sheet = document.createElement('canvas');
  const w = right - left, d = back - front;
  sheet.width = Math.ceil(w * 100);
  sheet.height = Math.ceil(d * 100);
  const ink = sheet.getContext('2d');
  ink.setTransform(100, 0, 0, 100, -left * 100, -front * 100);
  ink.lineWidth = .023;
  ink.lineJoin = 'round';
  ink.lineCap = 'round';
  ink.strokeStyle = '#785644';
  draw(ink);
  const texture = new THREE.CanvasTexture(sheet);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, map: texture, opacity: .71, toneMapped: false,
  });
  const plan = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material);
  plan.rotation.x = -Math.PI / 2;
  plan.position.set((left + right) / 2, height, (front + back) / 2);
  plan.visible = false;
  parent.add(plan);

  return (time, overview, begin, end) => {
    material.opacity = overview ? 0 : .71 * (1 - opening(time, begin, end));
    plan.visible = material.opacity > .004;
  };
}

function trace(ink, points, loop = false) {
  ink.beginPath();
  ink.moveTo(...points[0]);
  for (const point of points.slice(1)) ink.lineTo(...point);
  if (loop) ink.closePath();
  ink.stroke();
}

function facade(ink, x, z, width, depth, turn = 0) {
  ink.save();
  ink.translate(x, z);
  ink.rotate(turn);
  ink.scale(width / 2, depth / 2);
  trace(ink, [[-.90,.84],[.91,.84],[.89,-.12],[-.89,-.10]], true);
  trace(ink, [[-1.08,-.06],[-.79,-.39],[-.57,-.90],[.60,-.91],[.82,-.41],[1.08,-.07]],true);
  trace(ink, [[-.55,-.87],[-.31,-.99],[.26,-.98],[.60,-.91]]);
  trace(ink, [[-.22,.83],[-.23,.37],[.22,.36],[.25,.82]]);
  for (const side of [-1,1]) {
    ink.strokeRect(side*.60-.15,.22,.30,.24);
    trace(ink, [[side*.60,.23],[side*.60,.46]]);
  }
  ink.strokeStyle = 'rgba(120,86,68,.61)';
  ink.lineWidth = .012;
  for (let i = -5; i <= 5; i++) {
    if (i===0) continue;
    const ridge = i * .097;
    trace(ink, [[ridge,-.88],[ridge*1.20,-.50],[ridge*1.57,-.08]]);
  }
  trace(ink, [[-.42,.90],[.43,.90]]);
  trace(ink, [[-.48,.96],[.49,.96]]);
  ink.restore();
}

export function makeFlightReveal({
  westRoot, springBuildings, springGarden, springLife, marketRoot, wharfStreet, hillsRoot, terrain,
}) {
  const moves = [];
  const paperAxis = new THREE.Vector3(1, 0, 0);
  const tip = new THREE.Quaternion();

  function register(node, start, end, {base = 0, crease = 0, minimum = 0} = {}) {
    if (!node) return;
    const rest = node.scale.clone();
    const direction = node.quaternion.clone();
    const initialY = node.position.y;
    const initialVisibility = node.visible;

    moves.push((time, overview) => {
      const progress = overview ? 1 : opening(time, start, end);
      const unfolded = minimum + (1 - minimum) * progress;
      node.visible = initialVisibility && unfolded > 0;
      if (crease) {
        // Mountain faces use an actual hinge around their lower paper edge.
        // The glued folds stay narrow near the surface so the rear ridge can open separately.
        const folded = 1 - unfolded;
        node.position.y = initialY + .075 * folded;
        node.scale.set(rest.x, rest.y, rest.z * (.17 + .83 * unfolded));
        tip.setFromAxisAngle(paperAxis, crease * folded);
        node.quaternion.copy(direction).multiply(tip);
      } else {
        const height = Math.max(.018, unfolded);
        node.position.y = base + (initialY - base) * height;
        node.scale.y = rest.y * height;
      }
    });
  }

  const [terraces, ...lakeScene] = westRoot.children;
  register(terraces, .05, 1.44, {base:.105, minimum:.53});
  // The workers' feet share the stepped fields' fixed ground point while their arms keep moving.
  for (const actor of lakeScene.filter(node => node.position.z < 0)) {
    register(actor, .05, 1.44, {base:.105, minimum:.53});
  }

  const [architecture] = springBuildings.children;
  const [courtyardWalls, lanterns] = architecture.children;
  register(courtyardWalls, 1.19, 2.29, {base:.095});
  register(lanterns, 1.48, 2.36, {base:.095});
  register(springGarden, 1.39, 2.45, {base:.105});
  register(springLife, 1.77, 2.62, {base:.105});

  // The district meshes retain their material batches. The two banks and the bridge are
  // separate paper layers even when material colors are shared.
  const [nearBank, farBank, bridges, lamps, nearBoat, farBoat] = marketRoot.children;
  register(nearBank, 3.00, 4.08, {base:.105});
  register(bridges, 3.35, 4.43, {base:.113});
  register(farBank, 3.80, 4.91, {base:.105});
  register(wharfStreet, 4.78, 5.50, {base:.105});
  register(lamps, 3.92, 4.88, {base:.105});
  // The water animator owns the boats' directions and positions.
  for (const [boat, time] of [[nearBoat, 3.73], [farBoat, 4.48]]) {
    if (boat) moves.push((elapsed, overview) => {
      const progress = overview ? 1 : opening(elapsed, time, time + .35);
      boat.visible = progress > 0;
      boat.scale.y = Math.max(.025, progress);
    });
  }

  const [highland] = hillsRoot.children;
  const [tulou, pagoda, eastVillage, ridgeVillage] = highland.children;
  register(ridgeVillage, 5.11, 6.02, {base:.106});
  register(pagoda, 5.26, 6.14, {base:.116});
  register(tulou, 5.78, 6.71, {base:.106});
  register(eastVillage, 5.94, 6.84, {base:.106});

  const root = westRoot.parent;
  function sketch(parent, bounds, height, begin, end, draw) {
    const pose = makePlan(parent, bounds, height, draw);
    moves.push((time, overview) => pose(time, overview, begin, end));
  }
  sketch(root, [-22.2,-11.5,-8.3,.15], .162, .20, 1.1, ink => {
    for (let level = 0; level < 6; level++) {
      const x = -15.18-level*.26, z = -4.85-level*.25;
      const w = 6.72-level*.79, d = 4.12-level*.49;
      ink.beginPath();
      ink.ellipse(x,z,w,d,.025*level,.075,Math.PI*2+.075);
      ink.stroke();
    }
    for (const roof of [[-19.54,-9.18,2.2,1.54,.15],[-16.43,-10.25,1.92,1.31,-.21],[-13.86,-10.33,1.77,1.22,-.31],[-10.99,-8.88,1.60,1.25,.22]]) facade(ink,...roof);
  });

  sketch(springBuildings.parent, [-6.12,-6.3,6.12,7.1], .212, 1.36, 2.02, ink => {
    facade(ink,0,-4.69,5.7,2.7);
    facade(ink,0,5.65,2.9,1.15);
    for (const x of [-4.02,4.02]) facade(ink,x,-2.95,2.72,1.24,x*.11);
    trace(ink, [[-4.79,4.41],[-3.31,5.24],[-1.41,5.7]]);
    trace(ink, [[1.41,5.7],[3.37,5.21],[4.86,4.37]]);
  });

  sketch(root, [.78,-2.0,7.12,11.5], .154, 3.12, 3.73, ink => {
    for (const roof of [[4.25,10.2,1.77,1.51],[5.3,7.30,1.69,1.43],[5.31,3.37,2.24,1.89],[4.01,.98,1.48,1.16],
      [2.65,5.17,1.83,1.24,.26],[2.91,7.76,1.69,1.22,.61],[1.87,9.87,1.58,1.18,.4],[3.24,-.96,1.47,1.12,.17]]) facade(ink,...roof);
  });
  sketch(root, [9.4,-.2,17.5,11.7], .154, 3.91, 4.52, ink => {
    for (const roof of [[10.5,10.28,1.84,1.50],[11.35,7.9,2.09,1.65],[11.84,4.6,2.18,1.77],[11.56,1.63,1.90,1.50],[13.54,6.48,2.22,1.65],[13.58,3.58,1.72,1.54],[13.3,9.44,1.61,1.41],
      [16,6,1.76,1.31,-.47],[15.71,8.49,1.60,1.20,-.80]]) facade(ink,...roof);
  });
  sketch(root,[11,-2.05,15.42,2.09],.154,4.82,5.26,ink=>{
    facade(ink,12.20,-.75,1.71,1.23);
    facade(ink,13.99,.79,1.91,1.27,-.82);
  });
  sketch(root, [11.8,-11.1,19.25,-3.4], .147, 5.86, 6.32, ink => {
    const center = [15.50,-7.25];
    for (const radius of [3.23,3.12,2.98,2.28]) {
      ink.beginPath();
      ink.ellipse(...center,radius,radius*.96,0,.60,Math.PI*2+.60);
      ink.stroke();
    }
    for (let i=0; i<31; i++) {
      const t = 2*Math.PI*i/31;
      if (Math.sin(t)>.96) continue;
      trace(ink, [[center[0]+2.29*Math.cos(t),center[1]+2.20*Math.sin(t)],[center[0]+3.21*Math.cos(t),center[1]+3.08*Math.sin(t)]]);
    }
  });

  if (terrain.ridges) {
    for (const mountain of terrain.ridges.children.filter(node => node.position.y < .1)) {
      const x = mountain.position.x;
      const start = x < -8 ? -.65 : x < 3 ? 1.57 : x < 11 ? 4.24 : 5.30;
      register(mountain, start, start + 1.23, {crease:-1.43, minimum:.09});
    }
  }

  return function reveal(time, overview = false) {
    for (const move of moves) move(time, overview);
  };
}
