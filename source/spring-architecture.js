// Folded roofs, amber windows and painted walls for the enclosed spring courtyard.
export function buildArchitecture(root, THREE, craft) {
  const buildings = craft.group(root);
  const fixed = craft.group(buildings);
  const moving = craft.group(buildings);
  const { PI, sin, cos } = Math;
  const colors = {
    ivory: '#f6e3cd', white: '#fff1d9', edge: '#d6b6a1', palePink: '#f3b4ad',
    pink: '#e2878d', accentPink: '#d67b7e', dado: '#a29ca3', stone: '#bdaca8',
    stoneDark: '#8b8084', lacquer: '#a8312e', vermilion: '#c84c3f', cinnabar: '#dd604b',
    wood: '#713b33', roofEdge: '#514848', roofBase: '#625b5f', roofTurn: '#928186',
    brass: '#bc7e43', dark: '#764845',
  };
  const amber = craft.mat('#ffc364', { emissive: '#ff9b3c', emissiveIntensity: 1.22 });
  const honey = craft.mat('#ff9c4a', { emissive: '#ff6d24', emissiveIntensity: .38 });
  const pearl = craft.mat('#ffdb92', { emissive: '#ffb849', emissiveIntensity: 1.45 });
  const baseBox = (parent, w, h, d, x, y, z, material, cast = true) =>
    craft.box(parent, w, h, d, x, y, z, material, cast);
  const group = (parent, x, y, z, yaw = 0) => {
    const node = craft.group(parent, x, y, z);
    node.rotation.y = yaw;
    return node;
  };
  function profile(parent, points, depth, color, edge, x, y, z, cast = true) {
    const mesh = craft.prism(parent, points, depth, color, edge, cast);
    mesh.position.set(x, y, z);
    return mesh;
  }

  // Surface rows are meshed by color. Every roll is a raised paper strip with its
  // own flat fold, stepped seam and visible cut end along the fascia.
  function foldedRoof(parent, width, depth, y, ridge, lift, {
    body = colors.roofBase, light = '#827780', tile = .135,
  } = {}) {
    const cap = group(parent, 0, y, 0);
    const half = width / 2;
    const length = depth / 2;
    const center = (x, t) => ridge * (1 - t) ** 1.65
      + (Math.abs(x) / half) ** 5.8 * lift * (.27 + .73 * t ** 2);
    const shades = [body, light, '#776f74', '#90868c', '#665f68'];
    const strips = shades.map(() => ({ positions: [], uv: [] }));
    const stripCount = Math.max(9, Math.round(width / tile));
    const stripWidth = width / stripCount;
    const folds = [0, .15, .3, .7, .85, 1];
    const zCuts = [0, .19, .37, .57, .76, .92, 1];
    function vertex(target, a) {
      target.positions.push(...a);
      target.uv.push(a[0] * .39, a[2] * .39);
    }
    function triangle(target, a, b, c) {
      vertex(target, a);
      vertex(target, b);
      vertex(target, c);
    }
    function panel(target, a, b, c, d) {
      triangle(target, a, b, c);
      triangle(target, a, c, d);
    }

    for (const slope of [-1, 1]) {
      for (let col = 0; col < stripCount; col++) {
        const x = -half + (col + .5) * stripWidth;
        const sideLift = Math.abs(x) / half;
        const pitch = width < 2.5 ? .048 : .064;
        const at = (lane, t, seam) => {
          const u = x + (lane - .5) * stripWidth;
          const arc = sin(lane * PI) ** .72;
          return [u, center(u, t) + arc * pitch + seam, slope * t * length];
        };
        for (let row = 0; row < zCuts.length - 1; row++) {
          const t0 = zCuts[row];
          const t1 = zCuts[row + 1];
          const tone = (col * 13 + row * 7 + (col % 4) * row) % 14;
          const shade = tone === 0 ? 0 : tone === 1 ? 3 : tone < 5 ? 1 : tone < 10 ? 2 : 4;
          for (let f = 0; f < folds.length - 1; f++) {
            const a = at(folds[f], t0, .014);
            const b = at(folds[f + 1], t0, .014);
            const c = at(folds[f + 1], t1, 0);
            const d = at(folds[f], t1, 0);
            const material = strips[(f === 0 || f === 4) && col % 5 !== 2 ? 0 : shade];
            if (slope > 0) panel(material, a, d, c, b);
            else panel(material, a, b, c, d);
          }
        }
        const eaveWidth = stripWidth * .76;
        const eaves = at(.5, 1, 0);
        const trim = craft.add(cap, new THREE.CylinderGeometry(pitch * .77, pitch * .77, .033, 7), shades[col % 2 ? 2 : 4],
          eaves[0], eaves[1] - pitch * .38, eaves[2] + slope * .016, false);
        trim.rotation.x = PI / 2;
        trim.scale.set(Math.max(1, eaveWidth / pitch * .58), 1, 1);
        if (sideLift > .90) trim.rotation.z = slope * .09;
      }
    }
    for (let i = 0; i < strips.length; i++) {
      const part = strips[i];
      if (!part.positions.length) continue;
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(part.positions, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(part.uv, 2));
      geometry.computeVertexNormals();
      craft.add(cap, geometry, craft.mat(shades[i], { side: THREE.DoubleSide }), 0, 0, 0, false);
    }

    function rimLine(points, radius, color, sides = 5) {
      const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
      craft.add(cap, new THREE.TubeGeometry(curve, points.length * 3, radius, sides, false),
        color, 0, 0, 0, true);
    }
    const baseAt = (x, t, slope) => [x, center(x,t) - .028, slope * t * length];
    for (const slope of [-1, 1]) {
      const eave = Array.from({ length: 9 }, (_, i) => baseAt((i / 8 - .5) * width, 1, slope));
      rimLine(eave, .054, colors.roofEdge);
      const lip = eave.map(([x, h, z]) => [x, h - .048, z - slope * .02]);
      rimLine(lip, .030, '#9c807c');
    }
    const ridgeLine = Array.from({ length: 9 }, (_, i) => {
      const x = (i / 8 - .5) * width;
      return [x, center(x,0) + .035 + .11 * (Math.abs(x) / half) ** 8, 0];
    });
    rimLine(ridgeLine, .068, colors.roofEdge, 7);
    rimLine(ridgeLine.map(([x,h,z]) => [x,h+.028,z+.017]), .027, '#9e8780');
    for (const sign of [-1, 1]) {
      const corner = [[sign * (half - .24), center(half - .24,0) + .05,0],
        [sign * half, center(half,0) + .16,0],
        [sign * (half + .15), center(half,0) + .29,0]];
      rimLine(corner, .053, colors.roofEdge, 6);
      for (const slope of [-1, 1]) {
        const end = Array.from({ length: 7 }, (_, i) => {
          const t = i / 6;
          return [sign * half, center(half,t) + .025, slope * t * length];
        });
        end.push([sign * (half + .15), center(half,1) + .19, slope * (length + .09)]);
        rimLine(end, .050, colors.roofEdge, 6);
        rimLine(end.map(([x,h,z]) => [x,h + .036,z]), .018, '#a99288', 5);
      }
      const filler = [[-.03,-.06],[length,-.045],[0,ridge+.046],[-length,-.045]];
      const endWall = profile(cap, filler, .066, colors.wood, colors.dark, sign * (half - .14), -.018, 0);
      endWall.rotation.y = PI / 2;
    }
    return cap;
  }

  function window(parent, x, y, z, w, h, { mode = 'square', pill = false } = {}) {
    const frame = group(parent, x, y, z);
    const enamel = mode === 'peach' ? colors.vermilion : colors.lacquer;
    baseBox(frame, w + .16, h + .16, .048, 0, 0, -.008, '#deb29d', false);
    baseBox(frame, w + .082, h + .081, .063, 0, 0, .013, colors.wood, false);
    baseBox(frame, w - .05, h - .05, .036, 0, 0, .053, amber, false);
    baseBox(frame, w * .34, h - .13, .040, -w * .07, 0, .061, pearl, false);
    for (const s of [-1, 1]) {
      baseBox(frame, .058, h + .078, .034, s * (w / 2), 0, .093, enamel, false);
      baseBox(frame, w + .053, .061, .034, 0, s * (h / 2), .092, enamel, false);
      baseBox(frame, w * .91, .022, .034, 0, s * h * .30, .091, colors.lacquer, false);
      baseBox(frame, .025, h * .88, .033, s * w * .32, 0, .091, colors.lacquer, false);
      baseBox(frame, .025, h * .88, .031, s * w * .16, 0, .095, enamel, false);
    }
    baseBox(frame, .041, h * .93, .043, 0, 0, .096, enamel, false);
    baseBox(frame, w * .94, .029, .033, 0, 0, .092, enamel, false);
    const r = Math.min(w,h) * .127;
    const diamond = [[0,r],[r,0],[0,-r],[-r,0]];
    const lattice = profile(frame, diamond, .023, enamel, colors.wood, 0, 0, .109, false);
    lattice.rotation.z = pill ? PI / 6 : 0;
    profile(frame, diamond.map(([u,v]) => [u * .64, v * .64]), .012, '#ffc97a', colors.brass, 0, 0, .126, false);
    baseBox(frame, w + .18, .069, .16, 0, -h * .54 - .027, .085, colors.white);
  }

  function stair(parent, w, z, y0, raise, depth, count) {
    const tread = depth / count;
    for (let i = 0; i < count; i++) {
      const step = raise * (i + 1) / count;
      const zPos = z - (i + .5) * tread;
      baseBox(parent, w - i * .035, step, tread + .017, 0, y0 + step / 2, zPos, i % 2 ? colors.stone : '#cfbcb1');
      baseBox(parent, w + .015 - i * .035, .033, tread + .043, 0, y0 + step + .011, zPos + .008, colors.white, false);
      for (const side of [-1, 1]) {
        const x = side * (w / 2 - .124 - i * .012);
        baseBox(parent, .124, step + .05, tread + .010, x, y0 + (step + .05) / 2, zPos, colors.edge, false);
      }
    }
  }

  function lowerMasonry(parent, w, height, z) {
    const count = Math.max(3, Math.round(w / .43));
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < count; i++) {
        const segment = w / count;
        const stone = (i + row * 3) % 6;
        const x = (i + .5) * segment - w / 2;
        baseBox(parent, segment - .019, height / 2 - .014, .061, x,
          (row + .5) * height / 2 + .004, z, stone === 0 ? '#b7aeb3' : stone <= 2 ? '#a6a0a7' : '#c4b9bc', false);
      }
    }
  }

  function veranda(parent, width, x, y, z, n, trim = colors.ivory) {
    const rail = group(parent, x, y, z);
    baseBox(rail, width + .12, .057, .113, 0, .006, 0, colors.edge, false);
    baseBox(rail, width + .12, .075, .129, 0, .508, 0, colors.white, false);
    baseBox(rail, width + .09, .042, .070, 0, .376, .008, trim, false);
    baseBox(rail, width + .08, .048, .086, 0, .112, .005, trim, false);
    for (let i = 0; i <= n; i++) {
      const p = (i / n - .5) * width;
      const tall = i === 0 || i === n || i % 3 === 0;
      baseBox(rail, tall ? .102 : .047, tall ? .591 : .458, tall ? .154 : .073, p,
        tall ? .277 : .262, 0, tall ? colors.white : trim, false);
      if (tall) baseBox(rail, .132, .052, .181, p, .563, 0, colors.white, false);
      if (i === n) continue;
      const dx = width / n;
      baseBox(rail, .032, .232, .047, p + dx * .34, .246, .005, trim, false);
      baseBox(rail, .032, .232, .047, p + dx * .66, .246, .005, trim, false);
      baseBox(rail, dx * .33, .031, .050, p + dx * .5, .243, .013, colors.white, false);
    }
    return rail;
  }

  function fittedDoor(parent, x, y, z, w, h, swing) {
    const hinge = group(parent, x, y, z, swing);
    const sign = x < 0 ? 1 : -1;
    const offset = sign * w / 2;
    baseBox(hinge, w, h, .064, offset, h / 2, 0, colors.lacquer);
    baseBox(hinge, w - .125, h - .18, .073, offset, h / 2, .006, colors.vermilion, false);
    baseBox(hinge, w - .182, h - .26, .072, offset, h / 2, .026, colors.cinnabar, false);
    baseBox(hinge, w - .11, .048, .092, offset, h * .68, .002, colors.lacquer, false);
    baseBox(hinge, w - .11, .048, .092, offset, h * .36, .002, colors.lacquer, false);
    for (let row = 0; row < 3; row++) {
      for (let k = 0; k < 3; k++) {
        craft.add(hinge, new THREE.SphereGeometry(.022, 7, 5), colors.brass,
          sign * (.114 + k * .11), h * .76 - row * .103, .060, false);
      }
    }
    const pull = craft.add(hinge, new THREE.TorusGeometry(.043,.009,5,11), '#d99a53',
      sign * (w - .108), h * .48, .052, false);
    pull.rotation.y = swing * .15;
  }

  function gate(parent) {
    const main = group(parent, 0, .1, 5.65);
    baseBox(main, 2.89, .18, 1.14, 0, .084, -.064, colors.stone);
    baseBox(main, 2.77, .071, 1.09, 0, .187, -.064, colors.ivory);
    stair(main, 2.25, 1.39, 0, .224, .91, 4);
    baseBox(main, 2.11, .073, .55, 0,.214,.04, colors.white, false);
    for (const side of [-1, 1]) {
      baseBox(main,.48,.21,.58,side * 1.269,.256,.068,colors.stone);
      baseBox(main,.409,.073,.53,side * 1.269,.391,.068,colors.ivory);
      baseBox(main,.33,1.67,.51,side * 1.269,1.245,.063,colors.ivory);
      baseBox(main,.17,1.68,.36,side * .998,1.246,.112,colors.lacquer);
      baseBox(main,.44,.121,.62,side * 1.219,2.079,.055,colors.edge);
      baseBox(main,.435,.092,.56,side * 1.219,2.174,.058,colors.white,false);
      for (let n = 0; n < 2; n++) {
        const x = side * (1.03 + n * .122);
        baseBox(main,.105,.201,.177,x,2.143,.414,n ? colors.lacquer : colors.vermilion,false);
      }
    }
    baseBox(main,2.75,.252,.52,0,2.096,.085,colors.lacquer);
    baseBox(main,2.94,.097,.58,0,2.234,.08,colors.edge);
    baseBox(main,2.33,.107,.46,0,1.922,.078,colors.vermilion,false);
    for (const side of [-1, 1]) {
      baseBox(main,.431,.117,.029,side * .762,2.019,.368,'#556165',false);
      baseBox(main,.222,.072,.047,side * .876,2.021,.382,'#838482',false);
    }
    baseBox(main,.734,.241,.079,0,2.039,.378,'#b57946',false);
    baseBox(main,.667,.189,.090,0,2.04,.389,'#54777c',false);
    // A paper-plum emblem fills the plaque without printed branding.
    for (let i = 0; i < 5; i++) {
      const a = i * PI * .4;
      craft.add(main,new THREE.CircleGeometry(.034,7), '#f5cb72', cos(a)*.043,2.04+sin(a)*.043,.437,false);
    }
    fittedDoor(main,-.91,.223,.159,.854,1.667,1.12);
    fittedDoor(main,.91,.223,.159,.854,1.667,-1.07);
    foldedRoof(main, 3.42, 1.57, 2.321, .529, .30, { tile: .119 });
  }

  function boundarySegment(parent, points) {
    for (let i = 0; i < points.length - 1; i++) {
      const p = points[i];
      const q = points[i + 1];
      const len = Math.hypot(q[0]-p[0],q[1]-p[1]);
      const yaw = Math.atan2(p[1]-q[1],q[0]-p[0]);
      const part = group(parent,(p[0]+q[0])/2,.103,(p[1]+q[1])/2,yaw);
      baseBox(part,len+.061,.95,.30,0,.475,0,colors.ivory);
      lowerMasonry(part,len+.056,.28,.173);
      baseBox(part,len+.081,.064,.337,0,.951,0,colors.white,false);
      foldedRoof(part,len+.165,.52,1.001,.126,.045,{ tile: .137, body: '#6a6068', light: '#8f8189' });
    }
  }
  
  gate(fixed);
  boundarySegment(fixed, [[-4.79,4.41],[-3.31,5.24],[-1.26,5.70]]);
  boundarySegment(fixed, [[1.26,5.70],[3.37,5.21],[4.86,4.37]]);

  // A true cut-out arch in a blush card, with a second cut layer for the keystone.
  function archOutline(width, y, holeHalf, shoulder, height) {
    const pts = [[-width/2,0],[-holeHalf,0],[-holeHalf,shoulder]];
    for (let i = 1; i <= 18; i++) {
      const a = PI - i / 18 * PI;
      pts.push([cos(a)*holeHalf,shoulder+sin(a)*height]);
    }
    pts.push([holeHalf,0],[width/2,0],[width/2,y],[-width/2,y]);
    return pts;
  }
  function archWall(parent, x, z, width, yaw, pink = colors.palePink) {
    const arch = group(parent,x,.102,z,yaw);
    const halfHole = .606;
    const shoulder = .69;
    const crown = .69;
    const wallHeight = 2.19;
    profile(arch,archOutline(width,wallHeight,halfHole,shoulder,crown),.23,pink,'#bd8980',0,0,0);
    const fullRing = [];
    for (let i = 0; i <= 18; i++) {
      const a = i / 18 * PI;
      fullRing.push([cos(a) * (halfHole+.12),shoulder+sin(a)*(crown+.114)]);
    }
    for (let i = 18; i >= 0; i--) {
      const a = i / 18 * PI;
      fullRing.push([cos(a) * halfHole,shoulder+sin(a)*crown]);
    }
    profile(arch,fullRing,.062,colors.ivory,colors.edge,0,0,.142,false);
    for (const side of [-1,1]) {
      baseBox(arch,.128,shoulder + .015,.061,side*(halfHole+.060),shoulder*.497,.143,colors.ivory,false);
      const run = (width/2-halfHole-.11);
      const plinth = group(arch,side*(width/2+halfHole+.11)/2,0,0);
      baseBox(arch,run,.308,.279,plinth.position.x,.154,0,colors.dado,false);
      lowerMasonry(plinth,run,.269,.15);
      baseBox(arch,run,.052,.296,plinth.position.x,.312,0,colors.white,false);
    }
    foldedRoof(arch,width+.208,.63,2.204,.173,.088,{ tile: .133 });
  }

  // The raised main room sits above an open ground-level porch and a fretted balcony.
  const palace = group(fixed,0,.1,-4.69);
  const deckY = 2.12;
  baseBox(palace,4.76,.20,2.175,0,.10,-.09,colors.stone);
  baseBox(palace,4.67,.072,2.13,0,.231,-.09,colors.ivory);
  baseBox(palace,4.18,1.846,.23,0,1.21,-.865,colors.accentPink,true);
  baseBox(palace,1.43,1.56,.068,0,1.04,.19,colors.wood,true);
  baseBox(palace,1.18,1.382,.069,0,1.012,.234,'#995b51',false);
  baseBox(palace,1.04,1.285,.080,0,1.010,.268,'#7d5244',false);
  baseBox(palace,.833,1.107,.039,0,.994,.316,'#a26851',false);
  baseBox(palace,.39,.92,.026,.134,.889,.346,honey,false);
  baseBox(palace,1.44,.109,.157,0,1.842,.389,colors.white,false);
  baseBox(palace,4.55,.108,.10,0,1.933,.56,colors.edge,false);
  for (const side of [-1,1]) {
    baseBox(palace,.25,1.90,1.67,side * 2.102,1.18,-.11,colors.palePink);
    baseBox(palace,1.43,1.72,.166,side * 1.383,1.165,.38,colors.palePink);
    baseBox(palace,1.42,.249,.193,side * 1.38,.333,.388,colors.accentPink,false);
    window(palace,side * 1.49,1.265,.474,.665,.628,{mode:'peach',pill:true});
    baseBox(palace,.165,1.79,.172,side * .781,1.193,.674,colors.vermilion);
    baseBox(palace,.166,1.79,.123,side * 2.029,1.19,.579,colors.ivory);
  }
  stair(palace,1.51,2.27,.015,.43,1.49,6);
  baseBox(palace,4.95,.184,2.37,0,deckY,-.064,colors.ivory);
  baseBox(palace,5.04,.078,2.43,0,deckY+.115,-.058,colors.white);
  baseBox(palace,5.03,.045,2.43,0,deckY+.16,-.05,'#e9c8a8',false);
  veranda(palace,4.91,0,deckY+.174,1.166,12);
  for (const side of [-1,1]) veranda(palace,1.77,side * 1.834,deckY+.174,.94,5);
  const upper = group(palace,0,deckY+.17,-.42);
  baseBox(upper,3.60,.129,1.68,0,.06,0,colors.ivory);
  baseBox(upper,3.30,1.29,1.33,0,.762,-.11,colors.white);
  baseBox(upper,3.27,.366,1.37,0,.264,-.102,colors.palePink,false);
  for (const side of [-1,1]) {
    baseBox(upper,.156,1.32,.172,side*1.62,.895,.633,colors.ivory);
    baseBox(upper,.085,1.24,.082,side*1.36,.869,.665,colors.lacquer,false);
    baseBox(upper,.145,.092,.158,side*1.57,1.460,.653,colors.lacquer,false);
    baseBox(upper,.289,.254,.314,side*1.461,.321,.787,colors.lacquer,true);
  }
  window(upper,0,.900,.577,1.948,.941);
  baseBox(upper,3.51,.18,1.53,0,1.501,-.071,colors.lacquer);
  baseBox(upper,3.61,.074,1.60,0,1.614,-.071,colors.edge);
  foldedRoof(upper,4.015,1.96,1.703,.472,.32,{tile:.142});

  archWall(fixed,-3.78,-3.55,3.46,.11,'#f2b6aa');
  archWall(fixed,3.80,-3.53,3.40,-.14,'#ed9f9d');
  boundarySegment(fixed,[[-5.57,-3.66],[-6.16,-1.89]]);
  boundarySegment(fixed,[[5.55,-3.57],[6.15,-1.89]]);

  function sideHall(x,z,yaw,width,pink) {
    const hall = group(fixed,x,.103,z,yaw);
    baseBox(hall,width+.18,.173,1.61,0,.086,0,colors.stone);
    baseBox(hall,width+.28,.069,1.71,0,.192,0,colors.ivory);
    baseBox(hall,width,1.43,1.27,0,.944,-.039,colors.ivory);
    baseBox(hall,width+.034,.43,1.31,0,.445,-.040,pink,false);
    lowerMasonry(hall,width,.219,.675);
    for (const side of [-1,1]) {
      baseBox(hall,.15,1.524,.13,side*(width/2-.10),.968,.67,colors.vermilion);
      baseBox(hall,.26,.152,.23,side*(width/2-.10),.308,.657,colors.ivory);
      baseBox(hall,.269,.128,.24,side*(width/2-.10),1.644,.657,colors.lacquer);
      window(hall,side*width*.258,1.063,.608,width*.31,.776,{mode:'peach'});
    }
    baseBox(hall,.164,1.477,.14,0,.962,.695,colors.ivory,false);
    baseBox(hall,width+.09,.139,1.42,0,1.713,-.034,colors.lacquer);
    baseBox(hall,width+.13,.084,1.49,0,1.827,-.033,colors.edge);
    foldedRoof(hall,width+.56,1.91,1.902,.431,.33,{ tile:.134 });
    for (const side of [-1,1]) {
      baseBox(hall,.38,.104,1.55,side*(width*.482),.105,.001,colors.edge,false);
    }
  }
  sideHall(-5.44,-.950,PI/2.11,3.28,colors.palePink);
  sideHall(5.47,-.831,-PI/2.09,3.49,colors.pink);

  const lanterns = [];
  function lantern(x,y,z,phase,scale = 1) {
    const pivot = group(moving,x,y,z);
    pivot.scale.setScalar(scale);
    const silk = [honey, pearl, amber, pearl];
    const rib = ['#e47d47','#ee9054','#e67948','#ec8541'];
    const cord = craft.add(pivot,new THREE.CylinderGeometry(.014,.014,.27,6),colors.wood,
      0,-.125,0,false);
    cord.rotation.z = .02;
    const body = group(pivot,0,-.522,0);
    const radius = [.148,.227,.274,.275,.240,.154];
    const level = [-.302,-.233,-.102,.069,.214,.294];
    for (let facet = 0; facet < 12; facet++) {
      const a0 = facet * PI / 6;
      const a1 = (facet + 1) * PI / 6;
      const pts = [], uv = [];
      function v(a,i,u) {
        pts.push(cos(a) * radius[i],level[i],sin(a) * radius[i]);
        uv.push(u, i / 5);
      }
      for (let i = 0; i < radius.length - 1; i++) {
        v(a0,i,0);v(a0,i+1,0);v(a1,i+1,1);
        v(a0,i,0);v(a1,i+1,1);v(a1,i,1);
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
      geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geometry.computeVertexNormals();
      craft.add(body,geometry,silk[facet%4],0,0,0,false);
      const trace = new THREE.CatmullRomCurve3(radius.map((r,i) =>
        new THREE.Vector3(cos(a0)*(r+.006),level[i],sin(a0)*(r+.006))
      ));
      craft.add(body,new THREE.TubeGeometry(trace,9,.012,4,false),rib[facet%4],0,0,0,false);
    }
    for (const y of [-.31,.30]) {
      craft.add(body,new THREE.CylinderGeometry(.168,.169,.056,12),colors.lacquer,0,y,0,false);
      craft.add(body,new THREE.CylinderGeometry(.157,.157,.037,12),colors.brass,0,y-.028,0,false);
    }
    craft.add(body,new THREE.CylinderGeometry(.025,.025,.169,6),colors.vermilion,0,-.41,0,false);
    craft.add(body,new THREE.CylinderGeometry(.033,.011,.103,6),'#ba4b32',0,-.48,0,false);
    lanterns.push({ pivot, phase });
  }
  lantern(-2.98,2.495,-3.42,.1,.84);
  lantern(-1.06,2.275,-3.37,1.35,.81);
  lantern(1.09,2.275,-3.38,2.45,.81);
  lantern(2.88,2.496,-3.43,.94,.84);
  lantern(-4.533,1.935,-.858,.28,.69);
  lantern(4.539,1.956,-.871,3.33,.72);

  // Collapse each color and shadow category into one buffer for the static set.
  // Lanterns keep their hinges and share the same small set of glow materials.
  function bake(group) {
    group.updateWorldMatrix(true,true);
    const inverse = group.matrixWorld.clone().invert();
    const batches = new Map();
    const matrix = new THREE.Matrix4();
    const normalMatrix = new THREE.Matrix3();
    const vector = new THREE.Vector3();
    const members = [];
    group.traverse(mesh => {
      if (!mesh.isMesh || mesh.isInstancedMesh) return;
      const { geometry } = mesh;
      const p = geometry.getAttribute('position');
      const n = geometry.getAttribute('normal');
      const u = geometry.getAttribute('uv');
      const index = geometry.getIndex();
      if (!n || !p) return;
      matrix.multiplyMatrices(inverse,mesh.matrixWorld);
      normalMatrix.getNormalMatrix(matrix);
      const ranges = Array.isArray(mesh.material)
        ? geometry.groups.map(section => ({...section, material:mesh.material[section.materialIndex]}))
        : [{start:0,count:index?.count ?? p.count, material:mesh.material}];
      const inverted = matrix.determinant() < 0;
      for (const range of ranges) {
        if (!range.material) continue;
        const key = range.material.uuid + ':' + mesh.castShadow + ':' + mesh.receiveShadow;
        if (!batches.has(key)) batches.set(key,{
          material:range.material,cast:mesh.castShadow,receive:mesh.receiveShadow,p:[],n:[],u:[],
        });
        const batch = batches.get(key);
        for (let i = range.start; i < range.start + range.count; i += 3) {
          for (let vertex = 0; vertex < 3; vertex++) {
            const shifted = i + (inverted && vertex ? 3 - vertex : vertex);
            const j = index ? index.getX(shifted) : shifted;
            vector.fromBufferAttribute(p,j).applyMatrix4(matrix);
            batch.p.push(vector.x,vector.y,vector.z);
            vector.fromBufferAttribute(n,j).applyNormalMatrix(normalMatrix);
            batch.n.push(vector.x,vector.y,vector.z);
            batch.u.push(u?.getX(j) ?? 0,u?.getY(j) ?? 0);
          }
        }
      }
      members.push(mesh);
    });
    members.forEach(member => member.removeFromParent());
    for (const batch of batches.values()) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(batch.p,3));
      geometry.setAttribute('normal',new THREE.Float32BufferAttribute(batch.n,3));
      geometry.setAttribute('uv',new THREE.Float32BufferAttribute(batch.u,2));
      const mesh = new THREE.Mesh(geometry,batch.material);
      mesh.castShadow = batch.cast;
      mesh.receiveShadow = batch.receive;
      group.add(mesh);
    }
  }
  bake(fixed);
  for (const { pivot } of lanterns) bake(pivot);

  return {
    update(time) {
      for (const { pivot,phase } of lanterns) {
        pivot.rotation.z = .043 * sin(time * 2.06 + phase);
        pivot.rotation.x = .025 * cos(time * 1.59 + phase * 1.8);
      }
    },
  };
}
