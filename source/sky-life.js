// Four red-crowned cranes on the northern river. Each shoulder and wrist has
// its own fold so the black flight feathers can trail the white upper wing.
export function buildSkyLife(parent, THREE, craft) {
  const flock = craft.group(parent);
  flock.name = '过塔丹顶鹤';
  const paper = craft.mat('#ffffff', { vertexColors: true, side: THREE.DoubleSide });
  const cream = '#ffefd3', white = '#fdf6de', shade = '#c1cfd1';
  const ink = '#293843', blue = '#455866', beak = '#ca8757';
  const palette = new Map();

  function sheet() {
    const points = [], colors = [], uv = [];
    function face(vertices, color) {
      if (!palette.has(color)) palette.set(color, new THREE.Color(color));
      const tint = palette.get(color);
      for (let i = 1; i < vertices.length - 1; i++) {
        for (const [x, y, z] of [vertices[0], vertices[i], vertices[i + 1]]) {
          points.push(x,y,z);
          colors.push(tint.r,tint.g,tint.b);
          uv.push(x*1.9 + z*.52, z*1.7 + y*1.8);
        }
      }
    }
    function finish() {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
      geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.computeVertexNormals();
      return geo;
    }
    return {face,finish};
  }

  const shell = sheet();
  // A long outstretched neck, small red crown, tapered buff bill, paired legs.
  // Each ring is z, centre height, half-width and half-height.
  const rings = [
    [-.39,.055,.017,.013],[-.26,.048,.076,.051],[-.10,.070,.114,.089],
    [.075,.088,.101,.091],[.186,.090,.059,.056],[.261,.086,.034,.033],
    [.440,.101,.027,.026],[.527,.128,.028,.032],[.574,.144,.043,.043],
    [.631,.142,.037,.030],[.651,.133,.025,.017],[.790,.122,.001,.001]
  ];
  function ringVertex(ring, j) {
    const [z, center, width, height] = ring;
    const angle = j * Math.PI / 4;
    return [width*Math.sin(angle),center+height*Math.cos(angle),z];
  }
  for(let i=0; i<rings.length-1; i++) {
    for(let j=0; j<8; j++) {
      const band = Math.min(j,7-j);
      const color = i>=10 ? [beak,beak,'#98734e','#8b644b'][band]
        : i===8 ? ['#d74739',white,ink,ink][band]
        : i>=5 ? [white,cream,ink,ink][band]
        : [white,cream,'#e3dfc8',shade][band];
      shell.face([ringVertex(rings[i],j),ringVertex(rings[i+1],j),
        ringVertex(rings[i+1],j+1),ringVertex(rings[i],j+1)],color);
    }
  }
  for(const side of [-1,1]) {
    const x = side*.038;
    shell.face([[x-.009,.010,-.146],[x+.010,.010,-.146],
      [x+side*.025+.008,-.021,-.612],[x+side*.025-.008,-.013,-.612]],ink);
    shell.face([[x+side*.025-.008,-.015,-.595],[x+side*.025+.008,-.016,-.595],
      [x+side*.064,-.021,-.740]],blue);
    shell.face([[x,.044,-.170],[x+side*.011,.041,-.441],
      [x+side*.065,.068,-.371],[x+side*.057,.083,-.212]],shade);
  }
  const torso = shell.finish();

  // The wrist keys to the full chord of the shoulder, like a scored sheet.
  const arm = sheet();
  const rootFront=[0,.060,.140], rootBack=[0,.038,-.160];
  const bendFront=[.315,.098,.203], bendBack=[.315,.098,-.150];
  const crease=[.160,.125,.052];
  arm.face([rootFront,bendFront,crease],white);
  arm.face([bendFront,bendBack,crease],cream);
  arm.face([bendBack,rootBack,crease],'#e7e5cf');
  arm.face([rootBack,rootFront,crease],'#f3ecd4');
  const shoulderCard = arm.finish();

  const hand = sheet();
  const seamFront=[0,0,.203], seamBack=[0,0,-.150];
  const joint=[.138,.033,.051], endFront=[.298,.018,.042];
  const notch=[.237,.008,-.110], heel=[.105,.012,-.164];
  hand.face([seamFront,endFront,joint],white);
  hand.face([endFront,notch,joint],cream);
  hand.face([notch,heel,seamBack,joint],'#d9decf');
  hand.face([seamBack,seamFront,joint],white);
  // The stepped ends form separate raked primaries in silhouette.
  hand.face([endFront,[.451,-.038,-.113],[.402,-.039,-.129],notch],ink);
  hand.face([notch,[.402,-.039,-.129],[.352,-.036,-.151]],blue);
  hand.face([notch,[.389,-.041,-.201],[.283,-.029,-.179],heel],ink);
  hand.face([heel,[.333,-.040,-.240],[.205,-.019,-.209],seamBack],blue);
  hand.face([heel,[.205,-.019,-.209],[.120,-.012,-.213],seamBack],ink);
  const wristCard = hand.finish();

  // Offsets follow the two arms of a broken V. The far pair is higher and a
  // little smaller, which separates their silhouettes as the camera turns north.
  const formation = [
    [0,0,0,.86,.4,1.00],
    [1.36,.36,-1.17,.78,2.6,.91],
    [1.52,-.08,1.22,.80,1.5,1.06],
    [3.02,.68,-2.31,.70,4.8,.97],
  ];
  const cranes = formation.map(([back,rise,offset,size,phase,rate]) => {
    const bird = craft.group(flock);
    bird.rotation.order = 'YXZ';
    bird.scale.setScalar(size);
    craft.add(bird,torso,paper);
    const hinges = [];
    for (const side of [-1,1]) {
      const mirror = craft.group(bird,side*.050,0,-.008);
      mirror.scale.x = side;
      const arm = craft.group(mirror);
      const wrist = craft.group(arm,.315,.098,0);
      craft.add(arm,shoulderCard,paper);
      craft.add(wrist,wristCard,paper);
      hinges.push({arm,wrist});
    }
    return {bird,back,rise,offset,phase,rate,hinges};
  });

  return {
    update(seconds, overview = false) {
      // The lead bird enters from beyond the right edge after the courtyard.
      // An absolute time also keeps the flock in formation when scrubbing.
      flock.visible = overview || seconds >= 5;
      if (!flock.visible) return;
      const t = overview ? 10.35 : seconds;
      const dt = t-9.8;
      for (const {bird,back,rise,offset,phase,rate,hinges} of cranes) {
        const beat = t*8.35*rate + phase;
        const pulse = Math.sin(beat);
        const strength = .75 + .23*Math.sin(t*1.10+phase*.48);
        bird.position.set(9.60-2.27*dt+back,
          3.58+.17*dt+rise-.061*Math.cos(beat)*strength+.038*Math.sin(t*.93+phase),
          -7.40+.43*dt+offset+.18*Math.sin(t*.82+phase));
        bird.rotation.set(-.055+.018*pulse,Math.atan2(-2.27,.43+.148*Math.cos(t*.82+phase)),
          .095*Math.sin(t*.93+phase),'YXZ');
        for (const {arm,wrist} of hinges) {
          arm.rotation.z = .19+strength*.68*pulse;
          wrist.rotation.z = -.10+strength*(.38*Math.sin(beat-.86)-.11*Math.max(0,pulse));
        }
      }
    }
  };
}
