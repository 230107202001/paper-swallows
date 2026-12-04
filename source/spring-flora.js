// Hand-cut blossoms, leaves and branching trees for the circular courtyard.
const TAU = Math.PI * 2;

function seeded(seed) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function surface(THREE) {
  const positions = [];
  const colors = [];
  const uvs = [];
  function triangle(a, b, c, shades) {
    const values = typeof shades === 'number' ? [shades, shades, shades] : shades;
    [a, b, c].forEach(([x, y, z], i) => {
      positions.push(x, y, z);
      const tint = values[i];
      colors.push(tint, tint, tint);
      uvs.push((x + 1) * .55, (y + 1) * .55);
    });
  }
  return {
    triangle,
    geometry() {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geometry.computeVertexNormals();
      return geometry;
    },
  };
}

function petal(builder, angle, stretch, spread, rise, center, broad = false) {
  // The central score is low at the fold and rises into the curled tip.
  // Two sides of the fold have separate shades and a thin cream paper edge.
  const rows = [
    [.077, .04, .022, .028],
    [.27, .197, .094, .044],
    [.51, broad ? .264 : .230, .145, .088],
    [.69, broad ? .282 : .248, .223, .109],
    [.82, broad ? .240 : .206, .317, .138],
    [.923, .124, .392, .077],
    [.958, 0.001, .445, .000],
  ];
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  function point(x, radius, depth) {
    const r = (radius * stretch + center);
    const w = x * spread;
    return [cos * w - sin * r, sin * w + cos * r, depth * rise];
  }
  const make = ([r, w, z, height]) => [
    point(-w, r, z - height * .14),
    point(-w * .91, r, z + height * .055),
    point(0, r - .028 * Math.sin(Math.PI * r), z + height),
    point(w * .91, r, z - height * .15),
    point(w, r, z - height * .37),
  ];
  for (let i = 0; i < rows.length - 1; i++) {
    const a = make(rows[i]);
    const b = make(rows[i + 1]);
    for (let j = 0; j < 4; j++) {
      const tint = [.97, .85, .73, .96][j] + i * .015;
      builder.triangle(a[j], b[j + 1], b[j], [tint - .04, tint + .02, tint]);
      builder.triangle(a[j], a[j + 1], b[j + 1], [tint, tint + .04, tint + .01]);
    }
    for (const side of [0, 4]) {
      const e0 = a[side];
      const e1 = b[side];
      const under = p => [p[0], p[1], p[2] - .030];
      builder.triangle(e0, e1, under(e1), 1);
      builder.triangle(e0, under(e1), under(e0), .90);
    }
  }
}

function makeBlossom(THREE, peony = false) {
  const card = surface(THREE);
  for (let i = 0; i < 5; i++) {
    const angle = i * TAU / 5;
    petal(card, angle, 1 + Math.sin(i * 3.4) * .042, .98, peony ? .91 : 1, 0, peony);
    if (peony) petal(card, angle + TAU / 10, .70, .71, 1.08, 0, true);
  }
  return card.geometry();
}

function makeStamens(THREE, count) {
  const card = surface(THREE);
  const baseRing = [];
  for (let i = 0; i < count; i++) {
    const angle = i * TAU / count;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const reach = .25 + .045 * Math.cos(i * 2.35);
    const raise = .28 + .02 * Math.sin(i * 2.5);
    const root = [dx * .061, dy * .061, .13];
    const mid = [dx * reach * .55, dy * reach * .55, raise * .82];
    const tip = [dx * reach, dy * reach, raise];
    baseRing.push(root);
    const w = .015;
    const flank = (p, sign) => [p[0] - dy * w * sign, p[1] + dx * w * sign, p[2]];
    card.triangle(flank(root, -1), flank(root, 1), mid, .80);
    card.triangle(mid, flank(mid, 1), tip, .95);
    card.triangle(flank(mid, -1), mid, tip, 1);
    const end = [tip[0] + dx * .065, tip[1] + dy * .065, tip[2] - .01];
    const peak = [tip[0] + dx * .029, tip[1] + dy * .029, tip[2] + .027];
    const near = flank([tip[0] + dx * .022, tip[1] + dy * .022, tip[2]], -1);
    const far = flank([tip[0] + dx * .022, tip[1] + dy * .022, tip[2]], 1);
    card.triangle(tip, near, peak, .88);
    card.triangle(near, end, peak, 1);
    card.triangle(end, far, peak, 1);
    card.triangle(far, tip, peak, .82);
  }
  for (let i = 0; i < count; i++) {
    card.triangle(baseRing[i], baseRing[(i + 1) % count], [0, 0, .174], .74 + .14 * (i % 3) / 3);
  }
  return card.geometry();
}

function makeLeaf(THREE) {
  const card = surface(THREE);
  const tip = [0, 1, -.14];
  const foot = [0, 0, 0];
  const creaseA = [0, .33, .12];
  const creaseB = [0, .63, .14];
  for (const sign of [-1, 1]) {
    const a = [sign * .172, .24, -.035];
    const b = [sign * .222, .44, -.052];
    const c = [sign * .139, .68, -.082];
    const tint = sign > 0 ? .82 : 1;
    card.triangle(foot, a, creaseA, tint);
    card.triangle(a, b, creaseA, tint * .95);
    card.triangle(b, c, creaseB, tint * .91);
    card.triangle(b, creaseB, creaseA, tint);
    card.triangle(c, tip, creaseB, tint * .96);
  }
  return card.geometry();
}

export function buildFlora(root, THREE, craft) {
  const flora = craft.group(root);
  const rng = seeded(137698);
  const between = (lo, hi) => lo + (hi - lo) * rng();
  const pick = palette => palette[Math.floor(rng() * palette.length)];
  const byPosition = (x, y, z) => new THREE.Vector3(x, y, z);

  const warm = ['#F8668B', '#FF8FA4', '#FFBAAA', '#FFCEB7', '#FFDBC3', '#FFF0D5'];
  const vivid = ['#B9184D', '#D92461', '#F43670', '#FF5886', '#FF759A', '#FFACA8', '#FFE7CE'];
  const back = ['#C83762', '#E55377', '#FF8FA5', '#FFB4B8', '#FBD2C8', '#FFE7D8'];
  const lemon = ['#FFC15F', '#FFCA6D', '#FFDC95', '#FFE7AC', '#FFF5CF', '#FFAE72'];
  const leaves = ['#567045', '#758347', '#849654', '#A7A266', '#B2AA73', '#A2965C', '#53754B'];
  const bark = ['#704133', '#885245', '#9F6350', '#713F35', '#B2775D', '#663C32'];

  const singles = [];
  const doubles = [];
  const stamens = [];
  const leaflets = [];
  const zAxis = new THREE.Vector3(0, 0, 1);
  const yAxis = new THREE.Vector3(0, 1, 0);
  const alignment = new THREE.Quaternion();
  const twist = new THREE.Quaternion();
  const centerFlowerGeo = makeStamens(THREE, 11);
  const stock = craft.mat('#ffffff', { vertexColors: true, side: THREE.DoubleSide });
  const nectar = craft.mat('#ffffff', { vertexColors: true, side: THREE.DoubleSide, roughness: .91 });

  function pose(position, direction, angle, scale, color) {
    alignment.setFromUnitVectors(zAxis, direction.normalize());
    twist.setFromAxisAngle(zAxis, angle);
    alignment.multiply(twist);
    return {
      position, rotation: alignment.clone(),
      scale: new THREE.Vector3(scale, scale, scale),
      color,
    };
  }

  function blossom(x, y, z, size, color, direction, double) {
    const form = pose(byPosition(x, y, z), direction, between(0, TAU), size, color);
    (double ? doubles : singles).push(form);
    const gold = rng() < .72 ? '#F9BA52' : '#FDD689';
    stamens.push({ ...form, color: gold });
  }

  function leaf(x, y, z, size, direction, color, length = 1) {
    const form = pose(byPosition(x, y, z), direction, between(-.92, .92), size, color);
    form.scale.y *= length;
    leaflets.push(form);
  }

  const branchMeshes = [];
  const smallBranchGeo = new THREE.CylinderGeometry(.40, 1, 1, 6, 1);
  const tinyBranchGeo = new THREE.CylinderGeometry(.48, 1, 1, 5, 1);
  function branch(start, end, baseWidth, hue, thin = false) {
    const delta = end.clone().sub(start);
    const position = start.clone().lerp(end, .5);
    const rotation = new THREE.Quaternion().setFromUnitVectors(yAxis, delta.clone().normalize());
    const scale = new THREE.Vector3(baseWidth, delta.length(), baseWidth * .74);
    branchMeshes.push({ position, rotation, scale, color: hue, thin });
  }

  const spreadStations = [
    [-1.25, 2.28, .00, .42, 10], [-.87, 2.60,.47,.49,15],[-.41, 2.82,.89,.42,16],
    [.11, 3.05,.47,.47,16],[.63, 2.76,.59,.45,14],[.91, 2.52,.10,.43,13],
    [1.27,2.34,.30,.37,10],[-.93,3.09,-.46,.43,12],[-.32,3.26,-.29,.47,17],
    [.35,3.36,-.29,.46,13],[.72,3.17,-.59,.45,13],[1.03,2.72,-.48,.42,11],
    [-1.42,2.71,-.50,.38,10],[-.31,2.61,-.85,.43,11],[.48,2.72,-.99,.38,10],
    [-.85,3.34,.18,.36,9],[.31,3.49,.06,.45,9],[-.73,2.32,1.12,.35,10],
  ];
  const smallStations = [
    [-.93,2.19,-.05,.36,12],[-.62,2.70,.38,.41,14],[.04,2.64,.62,.36,14],
    [.65,2.60,.37,.37,14],[.96,2.27,.06,.35,11],[-.43,2.78,-.47,.37,12],
    [.49,2.80,-.47,.38,13],[.08,3.02,-.02,.34,14],
  ];
  const rootY = .10;
  const violetTones = ['#7D4840', '#633E35', '#9A5F4D'];

  // Each tree is assembled from tapered folded cardstock branches. The small
  // outer twigs actually reach their blossom clusters rather than floating.
  function floweringTree(x, z, scale, colorPicker, centerpiece = false, potted = false) {
    const y = rootY + (potted ? .31 : 0);
    const point = (a, b, c) => byPosition(x + a * scale, y + b * scale, z + c * scale);
    const t0 = point(.02, .02, .07);
    const t1 = point(-.17, .75, .01);
    const t2 = point(-.08, 1.39, -.16);
    const t3 = point(-.37, 1.91, -.15);
    const t4 = point(-.23, 2.41, -.36);
    const t5 = point(.36, 1.94, .10);
    const t6 = point(.72, 2.34, .09);
    const trunk = [t0, t1, t2, t3, t4];
    for (let i = 0; i < trunk.length - 1; i++) {
      branch(trunk[i], trunk[i + 1], scale * (.29 - i * .048), bark[i]);
    }
    branch(t1, t5, .19 * scale, bark[3]);
    branch(t5, t6, .104 * scale, bark[1]);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU;
      branch(point(Math.cos(a) * .40, .01, Math.sin(a) * .36), t1, scale * between(.071, .10), pick(violetTones));
    }
    const stations = centerpiece ? spreadStations : smallStations;
    for (let station = 0; station < stations.length; station++) {
      const [sx, sy, sz, fuzz, count] = stations[station];
      const from = sx > .45 ? t6 : sx > -.12 ? t5 : t3;
      const join = point(sx * .77, sy - .29, sz * .76);
      const tip = point(sx, sy, sz);
      branch(from, join, scale * between(.059, .077), pick(bark));
      branch(join, tip, scale * between(.037, .054), pick(violetTones), true);
      for (let k = 0; k < 3; k++) {
        const end = point(sx + between(-fuzz, fuzz) * .96, sy + between(.1, .48), sz + between(-fuzz, fuzz));
        branch(tip, end, scale * .024, pick(bark), true);
      }
      // Petals are both forward and above branches, preserving the bouquet
      // when the visitor sees it from the high front camera or the side.
      for (let j = 0; j < count; j++) {
        const az = between(0, TAU);
        const projection = Math.sqrt(rng()) * fuzz;
        const px = sx + Math.cos(az) * projection;
        const pz = sz + Math.sin(az) * projection;
        const pj = between(-.30, .31) + (1 - projection / fuzz) * .15;
        const t = point(px, sy + pj, pz);
        const direction = byPosition(
          .30 * sx + .40 * Math.cos(az) + between(-.52,.52),
          between(.22, 1.09) + pj * .40,
          .54 + .49 * sz + .33 * Math.sin(az) + between(-.48,.45),
        );
        const magnitude = scale * between(centerpiece ? .18 : .172, centerpiece ? .36 : .30);
        blossom(t.x, t.y, t.z, magnitude, pick(colorPicker), direction, rng() < .15);
      }
      for (let i = 0; i < (centerpiece ? 6 : 3); i++) {
        const t = point(sx + between(-fuzz,fuzz), sy + between(-.24, .27), sz + between(-fuzz, fuzz));
        leaf(t.x, t.y, t.z, scale * between(.23,.43), byPosition(between(-1,1), between(.22,1), between(.13,1)), pick(leaves));
      }
    }
    if (potted) {
      const pot = new THREE.CylinderGeometry(.63 * scale, .53 * scale, .35, 9);
      craft.add(flora, pot, '#B75A46', x, rootY + .175, z);
      craft.add(flora, new THREE.CylinderGeometry(.65 * scale,.65 * scale,.052,9), '#DB7D62', x, rootY + .338, z);
      craft.add(flora, new THREE.CylinderGeometry(.565 * scale,.565 * scale,.027,9), '#5F4637', x, rootY + .369, z, false);
    }
  }

  floweringTree(-2.98, 1.48, 1.09, vivid.concat(warm), true);
  floweringTree(-4.35, -3.22, .74, back.concat(warm), false, true);
  floweringTree(3.86, -3.64, .72, back.concat(warm), false, true);
  floweringTree(4.75, 2.90, .57, back.concat(warm), false);

  function flowerBed(x, z, radius, count, palette, base, size, lush) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996 + between(-.27, .27);
      const d = Math.sqrt((i + .35) / count) * radius;
      const px = x + d * Math.cos(a);
      const pz = z + d * Math.sin(a) * .70;
      const tall = between(.18, .65) * size + (1 - d / radius) * .25 * (lush ? 1.40 : .63);
      const reach = base + tall + .11;
      const top = byPosition(px + between(-.22,.22) * size, reach, pz + between(-.12,.13));
      const middle = byPosition(px, base + tall * .52, pz);
      const ground = byPosition(px - Math.cos(a) * .14, base, pz - Math.sin(a) * .16);
      const stem = lush ? .034 : .024;
      branch(ground, middle, stem * size, pick(leaves), true);
      branch(middle, top, stem * .72 * size, pick(leaves), true);
      blossom(top.x, top.y, top.z, size * between(lush ? .23 : .12,lush ? .59 : .29), pick(palette),
        byPosition(between(-.81,.81), between(.37,1.19), between(.28,1.01)), lush && rng() < .73);
      for (let k = 0; k < (lush ? 3 : 2); k++) {
        const leafY = base + (reach - base) * (k + 1) * .17;
        const face = byPosition(between(-.90, .90), between(.24,.84), between(.19,1));
        leaf(px + between(-.13,.13), leafY, pz + between(-.15,.15), size * between(.31,.65), face,
          pick(leaves), between(.88,1.28));
      }
    }
  }

  // Foreground bookends, with peach and crimson as strong image accents.
  const groundBeds = [
    [-3.15,4.63,1.32,24,vivid,1.16,true], [3.58,4.66,1.16,22,vivid.concat(warm),1.09,true],
    [-3.31,6.20,.73,13,warm.concat(vivid),.95,true], [3.04,6.38,.70,14,warm.concat(vivid),1.05,true],
    [-4.61,5.00,.69,10,warm.concat(lemon),.82,true], [4.73,4.73,.60,10,lemon.concat(warm),.84,true],
    [-1.95,5.85,.44,7,vivid,.71,true], [1.92,6.03,.46,8,vivid,.73,true],
    [-4.52,2.76,.67,10,back.concat(lemon),.84,true], [-4.80,.53,.62,10,warm,.74,false],
    [-2.03,2.64,.50,9,vivid.concat(warm),.70,false], [-2.88,2.66,.51,10,warm,.66,false],
    [-3.89,-.98,.57,11,warm.concat(lemon),.77,false], [3.88,-2.76,.68,9,vivid.concat(warm),.76,false],
    [-2.63,-2.96,.60,9,vivid.concat(warm),.81,false], [-1.80,-3.51,.46,8,lemon.concat(warm),.71,false],
    [1.92,-3.44,.43,8,back,.66,false], [4.85,-1.22,.39,6,vivid,.70,false],
    [4.24,1.76,.52,8,vivid.concat(warm),.67,false], [.91,1.24,.49,10,vivid.concat(warm),.73,false],
    [1.38,-1.34,.51,10,vivid.concat(warm),.75,false], [2.16,-1.67,.53,10,vivid,.85,false],
    [3.06,-1.68,.50,8,warm.concat(lemon),.78,false], [3.78,-1.39,.52,9,vivid,.80,false],
    [1.96,1.50,.41,7,vivid.concat(warm),.71,false], [2.73,1.61,.42,7,vivid,.66,false],
  ];
  for (const [x,z,r,c,p,s,lush] of groundBeds) flowerBed(x,z,r,c,p,rootY,s,lush);

  // Thin flowering vines hang over the ivory front wall, beside the red gate.
  for (const side of [-1,1]) {
    const x = side * 1.76;
    const z = 5.63;
    const a = byPosition(x + side * .30, 1.04, z);
    const b = byPosition(x, 1.62, z + .18);
    branch(a, b, .053, '#826346', true);
    for (let i = 0; i < 25; i++) {
      const amount = i / 25;
      const level = 1.48 - amount * .86 + between(-.14, .15);
      const px = x + side * (.05 + .47 * amount) + between(-.24,.24);
      const pz = z + .21 + between(-.13,.20);
      const direction = byPosition(between(-.5,.5), between(.10,.80), between(.58,1));
      blossom(px, level, pz, between(.11,.22), pick(vivid), direction, false);
      if (i % 2 === 0) leaf(px, level - .11, pz - .05, between(.20,.36), byPosition(between(-.39,.39), .43, .89), pick(leaves));
    }
  }

  function batch(geometry, material, forms, name, cast = true) {
    const mesh = new THREE.InstancedMesh(geometry, material, forms.length);
    mesh.name = name;
    const transform = new THREE.Matrix4();
    const tint = new THREE.Color();
    forms.forEach(({ position, rotation, scale, color }, i) => {
      transform.compose(position, rotation, scale);
      mesh.setMatrixAt(i, transform);
      mesh.setColorAt(i, tint.set(color));
    });
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    flora.add(mesh);
    return mesh;
  }

  const twigStock = craft.mat('#ffffff');
  batch(smallBranchGeo, twigStock, branchMeshes.filter(branch => !branch.thin), 'Thick folded branches');
  batch(tinyBranchGeo, twigStock, branchMeshes.filter(branch => branch.thin), 'Flowers stems and cutout twigs', false);
  batch(makeBlossom(THREE), stock, singles, 'Five-petal folded paper flowers');
  batch(makeBlossom(THREE, true), stock, doubles, 'Layered pink peony blossoms');
  batch(centerFlowerGeo, nectar, stamens, 'Gold cut paper stamens', false);
  batch(makeLeaf(THREE), stock, leaflets, 'Creased garden leaves');
  return { update() {} };
}
