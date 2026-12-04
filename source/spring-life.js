// The courtyard's visitors, butterflies and koi are animated paper miniatures.
export function buildLife(root, THREE, craft) {
  const { group, add, box, mat, prism } = craft;
  const actors = [];
  const life = group(root);
  const tau = Math.PI * 2;
  const doubleSide = { side: THREE.DoubleSide };
  const movingParts = new Set();
  const moving = part => {
    movingParts.add(part);
    return part;
  };

  function surface(parent, vertices, color, shadow = false) {
    const triangles = vertices.length === 4
      ? [...vertices.slice(0, 3), vertices[0], vertices[2], vertices[3]]
      : vertices;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(triangles.flat(), 3));
    const uv = triangles.flatMap(([x, y, z]) => [x, y + z]);
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.computeVertexNormals();
    return add(parent, geometry, mat(color, doubleSide), 0, 0, 0, shadow);
  }

  function cut(parent, points, color, edge, depth, at = [0, 0, 0], shadow = false) {
    const piece = prism(parent, points, depth, color, edge, shadow);
    piece.position.set(...at);
    return piece;
  }

  const bead = new THREE.SphereGeometry(1, 12, 7);
  function oval(parent, color, at, radii, shadow = false) {
    const piece = add(parent, bead, color, ...at, shadow);
    piece.scale.set(...radii);
    return piece;
  }

  const rodGeo = new THREE.CylinderGeometry(1, 1, 1, 6);
  const up = new THREE.Vector3(0, 1, 0);
  function rod(parent, a, b, radius, color, shadow = false) {
    const start = new THREE.Vector3(...a);
    const end = new THREE.Vector3(...b);
    const middle = start.clone().lerp(end, .5);
    const direction = end.sub(start);
    const piece = add(parent, rodGeo, color, middle.x, middle.y, middle.z, shadow);
    piece.scale.set(radius, direction.length(), radius);
    piece.quaternion.setFromUnitVectors(up, direction.normalize());
    return piece;
  }

  function skirt(parent, color, trim, lining) {
    // Each skirt is a set of alternating pressed facets, with a paler stock hem.
    const facets = [[], []];
    const hems = [];
    const foldLines = [];
    const sectors = 12;
    const point = (i, y, width, depth) => {
      const angle = tau * i / sectors;
      return [Math.cos(angle) * width, y, Math.sin(angle) * depth];
    };
    for (let i = 0; i < sectors; i++) {
      const r = i % 2 ? .95 : 1.04;
      const s = i % 2 ? 1.04 : .95;
      const a = point(i, .069, .194 * r, .135 * r);
      const b = point(i + 1, .069, .194 * s, .135 * s);
      const c = point(i + 1, .498, .117 * s, .083 * s);
      const d = point(i, .498, .117 * r, .083 * r);
      facets[i % 2].push(a, b, c, a, c, d);
      const e = point(i, .075, .196 * r, .137 * r);
      const f = point(i + 1, .075, .196 * s, .137 * s);
      const g = point(i + 1, .111, .189 * s, .132 * s);
      const h = point(i, .111, .189 * r, .132 * r);
      hems.push(e, f, g, e, g, h);
      if (i % 3 === 0) {
        const small = point(i, .114, .189 * r, .132 * r);
        const high = point(i, .49, .119 * r, .085 * r);
        const lip = point(i + .14, .114, .189 * r, .132 * r);
        foldLines.push(small, lip, high);
      }
    }
    surface(parent, facets[0], color, true);
    surface(parent, facets[1], trim);
    surface(parent, hems, lining);
    surface(parent, foldLines, lining);
  }

  const palettes = [
    { jacket: '#ffde89', sleeves: '#ffe9b8', sash: '#bd3a50', skirt: '#24668d', fold: '#367ca2', hem: '#ffd9a3', trim: '#e9ac65', hair: '#402832' },
    { jacket: '#367ca6', sleeves: '#5596b8', sash: '#edab57', skirt: '#e9ac62', fold: '#f8cb83', hem: '#fff0ba', trim: '#124d77', hair: '#362b30' },
    { jacket: '#e86b85', sleeves: '#f6969b', sash: '#a13354', skirt: '#f3c082', fold: '#ffda9c', hem: '#fff1c6', trim: '#be415b', hair: '#452531' },
  ];
  const skin = '#efbb93';
  const cheek = '#eb977f';
  const faceHighlight = '#f6c6a0';

  function visitor(index, x, z, yaw) {
    const colors = palettes[index];
    const figure = group(life, x, .105, z);
    figure.rotation.y = yaw;
    const torso = moving(group(figure));
    skirt(torso, colors.skirt, colors.fold, colors.hem);
    for (const side of [-1, 1]) {
      oval(figure, colors.hair, [side * .082, .037, .04], [.056, .027, .10], true);
    }
    // The jacket and narrow sash sit above the pressed skirt.
    oval(torso, colors.jacket, [0, .591, 0], [.139, .175, .09], true);
    oval(torso, colors.sash, [0, .478, 0], [.132, .035, .094]);
    const collar = cut(torso, [[-.103,.093],[0,.025],[.086,.087],[.100,.064],[.016,-.023],[-.011,-.022],[-.116,.070]],
      colors.hem, colors.trim, .018, [0,.704,.065]);
    collar.rotation.x = .09;
    cut(torso, [[-.056,.026],[.047,.025],[.019,-.079],[-.012,-.056],[-.043,-.087]],
      colors.sash, colors.trim, .028, [.056,.47,-.097]);
    for (const d of [-.058, .062]) {
      cut(torso, [[-.015,.031],[.010,.030],[.002,-.156],[-.018,-.191],[-.026,-.171]],
        colors.sash, colors.trim, .013, [d,.454,-.088]).rotation.z = d * 1.7;
    }

    const head = moving(group(torso, 0, .853, .016));
    oval(torso, skin, [0, .744, .003], [.063,.069,.055]);
    oval(head, faceHighlight, [0, -.001, .019], [.094, .104, .078], true);
    oval(head, colors.hair, [0, .034, -.021], [.104,.116,.084], true);
    if (index === 1) {
      oval(head, '#3d2930', [0,.131,-.027], [.048, .055, .051]);
      oval(head, '#4b3540', [0,.165,-.030], [.042, .035, .041]);
    } else {
      oval(head, colors.hair, [-.052,.117,-.045],[.052,.049,.053]);
      oval(head, colors.hair, [.065,.112,-.050],[.057,.054,.057]);
      for (const side of [-1, 1]) {
        const pin = rod(head,[side*.025,.112,-.064],[side*.115,.128,-.064],.004,'#ecad61');
        pin.receiveShadow = false;
        for (let i = 0; i < 4; i++) {
          const angle = i * tau / 4;
          oval(head, index === 0 ? '#ff7493' : '#fff1c5',
            [side * .104 + Math.cos(angle)*.011, .129 + Math.sin(angle)*.011, -.071],
            [.011,.009,.007]);
        }
        oval(head,'#d99954',[side*.103,.129,-.078],[.005,.005,.004]);
      }
    }
    for (const side of [-1, 1]) {
      oval(head, skin, [side*.090, -.016,.032],[.02,.027,.018]);
      oval(head, cheek, [side*.052, -.018, .081],[.014,.009,.004]);
      oval(head, colors.hair, [side*.031,.014,.090],[.008,.005,.004]);
    }
    oval(head, skin, [0,-.006,.095], [.012,.011,.012]);
    cut(head, [[-.015,0],[.012,0],[.005,-.006],[-.006,-.005]], '#a24d54', '#a24d54', .003,
      [0,-.037,.086]);

    const hands = [];
    for (const side of [-1, 1]) {
      const sleeve = moving(group(torso, side*.115,.672,0));
      const raised = side === 1;
      const end = [side * (raised ? .093 : .060), raised ? -.065 : -.203, raised ? .137 : .015];
      const sleevePart = cut(sleeve, [[-.04,.056],[.035,.049],[.066,-.08],[.060,-.145],[-.066,-.158],[-.074,-.059]],
        colors.sleeves, colors.trim, .085, [.012 * side, -.049, .024], true);
      sleevePart.rotation.set(raised ? -.72 : -.13, 0, side * (raised ? .5 : .26));
      rod(sleeve,[0,0,0], end,.035,colors.sleeves);
      oval(sleeve, skin, end,[.032,.034,.033]);
      const grip = group(sleeve, ...end);
      hands.push(grip);
    }

    const grip = hands[1];
    if (index === 0) {
      // A little wrapped stem, with folded blossoms visible from above and behind.
      for (let i = 0; i < 5; i++) {
        const bloom = [(i - 2) * .036, .110 + (i % 2)*.04, .025];
        rod(grip,[0, -.030,0],bloom,.006,'#5d823d');
        for (let petal = 0; petal < 5; petal++) {
          const a = tau*petal/5;
          oval(grip, ['#ff6599','#eb3d75','#ffd3c2'][i%3],
            [bloom[0] + .015*Math.cos(a),bloom[1]+.015*Math.sin(a),bloom[2]], [.015,.012,.010]);
        }
      }
    } else if (index === 2) {
      const fan = group(grip, .032,.044,.033);
      fan.rotation.y = .32;
      rod(fan, [0,-.096,0], [0,.083,0], .009,'#a97142');
      const fanFaces = [[], []];
      for (let i = 0; i < 10; i++) {
        const a = -.97 + 1.94*i/10;
        const b = -.97 + 1.94*(i+1)/10;
        fanFaces[i%2].push([0,0,0],[.139*Math.sin(a),.139*Math.cos(a),i%2*.014],
          [.139*Math.sin(b),.139*Math.cos(b),(i+1)%2*.014]);
        rod(fan,[0,0,.009],[.133*Math.sin(a),.133*Math.cos(a),i%2*.014+.007],.0026,'#d09a77');
      }
      surface(fan,fanFaces[0],'#ffb1aa');
      surface(fan,fanFaces[1],'#ffd6bb');
      oval(fan,'#db686c',[.030,.091,.015],[.014,.014,.004]);
      oval(fan,'#efa88d',[.065,.076,.014],[.012,.012,.004]);
    } else {
      const pointer = group(grip, .009,.016,.016);
      let finger = rod(pointer, [0,0,0], [.025,.069,.033], .012,skin);
      finger.receiveShadow = false;
      const pouch = cut(torso,[[-.049,.040],[.047,.037],[.063,-.027],[.029,-.064],[-.046,-.055],[-.061,-.023]],
        '#ef9b35', '#a66039', .042, [-.101,.444,-.090]);
      pouch.rotation.z = -.18;
      rod(torso,[-.108,.501,-.11],[.085,.715,-.085],.009,'#eab36e');
    }

    actors.push(time => {
      const t = time * 2.3 + index * 1.9;
      torso.rotation.z = .023 * Math.sin(t);
      head.rotation.y = .10 * Math.sin(t * .76) - index * .04;
      head.rotation.x = .075 * Math.sin(t * .68 + .45);
      grip.parent.rotation.x = .12 * Math.sin(t * .86 + .76);
      grip.parent.rotation.z = .085 * Math.sin(t * .71 + index);
    });
  }

  visitor(0, -.77, 2.46, 2.55);
  visitor(1, .20, 2.60, 2.64);
  visitor(2, 1.11, 2.33, 2.91);

  // Papercut wings: scallops are divided into scored, slightly raised paper panels.
  const leading = [
    [.016,0,.020],[.054,.006,.093],[.117,.012,.145],[.174,.016,.174],[.226,.019,.179],
    [.234,.009,.146],[.216,.004,.106],[.181,.001,.066],[.137,-.003,.030],
    [.161,.002,-.004],[.178,.007,-.055],[.154,.009,-.102],[.113,.007,-.116],
    [.079,.002,-.096],[.044,-.003,-.058],[.014,0,-.024],
  ];
  const wingPalettes = [
    { edge:'#a2512b', body:'#a15432', panel:'#ff9a50', darker:'#ed6639', light:'#ffd18b', detail:'#fff0bf' },
    { edge:'#9d3a5b', body:'#a64e68', panel:'#f66196', darker:'#d9346b', light:'#ffb8c3', detail:'#fff0c7' },
    { edge:'#c18442', body:'#bc783f', panel:'#ffc26a', darker:'#ee9541', light:'#fff1b6', detail:'#fff4cc' },
    { edge:'#a66e47', body:'#b78061', panel:'#fff1da', darker:'#edaf7f', light:'#fff5da', detail:'#f4c09e' },
  ];
  function butterfly(x, y, z, scaling, scheme, phase) {
    const colors = wingPalettes[scheme];
    const butterfly = moving(group(life, x, y, z));
    butterfly.rotation.order = 'YXZ';
    butterfly.scale.setScalar(scaling);
    const wings = [];
    for (const side of [-1, 1]) {
      const pivot = moving(group(butterfly));
      wings.push(pivot);
      const half = group(pivot);
      half.scale.x = side;
      const dark = [];
      const light = [];
      const seam = [];
      const bottom = [];
      const crest = [.069,.028,.014];
      for (let i = 0; i < leading.length - 1; i++) {
        const a = leading[i];
        const b = leading[i+1];
        (i%3 === 1 ? dark : light).push(crest,a,b);
        const inner = [a[0]*.83+.013,a[1]+.003,a[2]*.84];
        const innerB = [b[0]*.83+.013,b[1]+.003,b[2]*.84];
        seam.push(a,b,inner, b,innerB,inner);
        const aBottom = [a[0],a[1]-.006,a[2]];
        const bBottom = [b[0],b[1]-.006,b[2]];
        bottom.push(a,aBottom,b, b,aBottom,bBottom, [.069,.022,.014],bBottom,aBottom);
      }
      surface(half,dark,colors.darker);
      surface(half,light,colors.panel);
      surface(half,seam,colors.light);
      surface(half,bottom,colors.edge);
      for (let i = 2; i < leading.length - 1; i += 2) {
        const p = leading[i];
        rod(half,crest,[p[0]*.82+.014,p[1]+.003,p[2]*.83],.0018,colors.detail);
      }
      for (const [sx,sz,rx,rz] of [[.157,.090,.008,.012],[.180,.114,.006,.014],
        [.202,.139,.006,.012],[.124,-.059,.007,.009],[.143,-.069,.005,.007]]) {
        oval(half, colors.detail, [sx,.019,sz],[rx,.003,rz]);
      }
    }
    oval(butterfly, colors.body, [0,.004,-.001],[.013,.012,.059]);
    oval(butterfly, colors.edge, [0,.005,.059],[.014,.012,.015]);
    for (const side of [-1,1]) {
      rod(butterfly, [side*.006,.012,.064],[side*.022,.025,.094],.0018,colors.body);
      rod(butterfly, [side*.022,.025,.094],[side*.038,.027,.109],.0018,colors.body);
      oval(butterfly,colors.body,[side*.038,.027,.109],[.0035,.0035,.0043]);
    }
    actors.push(time => {
      const id = .87 * time + phase;
      const sideWiggle = .15 * Math.sin(2.1 * id + .22);
      const xOff = .68*Math.sin(id) + sideWiggle;
      const zOff = .46*Math.cos(id*.83) + .17*Math.sin(2.5*id);
      butterfly.position.set(x + xOff,
        y + .25*Math.sin(id*1.67) + .065*Math.cos(time*10 + phase), z + zOff);
      butterfly.rotation.y = Math.atan2(.68*Math.cos(id)+.31*Math.cos(2.1*id+.22),
        -.38 * Math.sin(.83*id) + .425*Math.cos(2.5*id));
      butterfly.rotation.x = .25 + .26*Math.sin(id*1.79);
      butterfly.rotation.z = .29*Math.cos(id*1.6);
      const flap = .32 + .91*Math.sin(time*15.6 + phase*2.7);
      wings[0].rotation.z = -flap;
      wings[1].rotation.z = flap;
      wings[0].rotation.y = -.12 -.05*Math.cos(time*15.6 + phase*2.7);
      wings[1].rotation.y = .12 + .05*Math.cos(time*15.6 + phase*2.7);
    });
  }

  for (const args of [
    [-3.46,1.79,4.38,1.23,2,.9], [2.58,1.85,4.22,1.13,0,2.1], [-1.93,2.72,3.79,1.34,3,.4],
    [-3.53,3.11,2.16,.91,1,1.1], [-1.36,2.86,1.12,1.03,0,3.4], [.44,1.69,2.48,.72,2,3.3],
    [1.24,2.02,-.81,.86,1,5.2], [3.51,1.30,1.09,.69,3,2.8], [3.91,2.49,-1.90,.83,2,4.1],
    [.82,3.78,-2.95,1.04,3,1.8], [-2.61,3.56,-2.49,.91,0,2.7], [4.04,2.88,3.13,1.11,1,4.4],
    [1.9,2.35,.75,1.45,2,1.4], [-.74,2.85,-.52,1.36,0,3.0], [.57,2.28,3.42,1.25,1,5.1],
  ]) butterfly(...args);

  // Flat folded leaves float on matte teal stock, with radial veins and cut edges.
  function pad(x, z, r, turn, seed, baseY) {
    const float = moving(group(life, x, baseY, z));
    const padColors = ['#75aa4e','#a9bd57','#568b40'];
    const leafTints = [padColors[seed%3], ['#87ae57','#c7c96a','#75a44f'][seed%3]];
    const surfaceGroups = [[], []];
    const edge = [];
    const inner = [0,.007,0];
    const shape = 19;
    const start = .41;
    const end = tau - .19;
    const pos = (idx, bottom = false) => {
      const a = start + (end-start)*idx/shape;
      const v = r*(1+.047*Math.sin(idx*1.38));
      return [v*Math.cos(a),bottom ? -.012 : .010*(1+Math.sin(a*1.6)),v*Math.sin(a)*.85];
    };
    for (let i = 0; i < shape; i++) {
      const a = pos(i);
      const b = pos(i+1);
      surfaceGroups[i%2].push(inner,a,b);
      edge.push(a,pos(i,true),b,b,pos(i,true),pos(i+1,true));
      if (i%3 === 0) {
        rod(float,[-.004,.017,-.002],[a[0]*.81,a[1]+.005,a[2]*.81],.0033,'#c9ce77');
      }
    }
    surface(float, surfaceGroups[0], leafTints[0]);
    surface(float, surfaceGroups[1], leafTints[1]);
    surface(float, edge, '#466d3e');
    oval(float,'#bfd37a',[0,.017,0],[.010,.006,.010]);
    actors.push(t => {
      float.rotation.y = turn + .10*Math.sin(t*.95+seed);
      float.position.y = baseY + .004*Math.sin(t*2.4+seed);
    });
    return float;
  }

  for (const [i, data] of [
    [1.03,-.37,.20,.6,1], [1.21,.41,.14,2.7,2], [2.23,-.88,.21,1.7,3],
    [3.12,-1.01,.17,2.1,1], [3.43,-.65,.24,3.7,0], [3.70,-.35,.16,2.3,2],
    [3.97,.22,.22,4.2,0], [3.64,.66,.22,4.5,1], [2.78,1.02,.19,0,2],
    [2.38,.94,.15,2.9,1], [1.71,.62,.22,3.3,2],
  ].entries()) {
    const [x,z,r,turn,seed] = data;
    const float = pad(x,z,r,turn,seed+i,.162+i*.00022);
    if ([1,4,7,9].includes(i)) {
      const lotus = group(float,-.008,.014,.014);
      const palettes = [['#ff91a6','#f3538d','#ffc5be'],['#f96791','#ce376f','#ffb4bd'],['#fff0ce','#ed8f9b','#ffb7ad']];
      const palette = palettes[i%3];
      for (let j=0;j<15;j++) {
        const a = j * tau / 8;
        const length = j < 8 ? .103 : .068;
        const point = [-length * .9,.061,0];
        const shape = group(lotus);
        shape.rotation.y = a;
        const fold = [-length *.58,.043,0];
        surface(shape, [[0,0,0],[-length*.49,.028,.021],point,[0,0,0],point,fold], palette[0]);
        surface(shape, [[0,0,0],fold,point,[0,0,0],point,[-length*.49,.028,-.021]], palette[1]);
        rod(shape,[-length*.17,.013,0],[-length*.79,.052,0],.0022,palette[2]);
      }
      oval(lotus,'#f5bb45',[0,.025,0],[.024,.021,.024]);
    }
  }

  const whiteFish = ['#fff0cd','#fff8dd','#ffdcb0'];
  function koi(index, tint, base, centerX, centerZ, rx, rz, speed, scale, angle) {
    const swimmer = moving(group(life));
    swimmer.scale.setScalar(scale);
    const fish = moving(group(swimmer));
    const port = [
      [0,.015,.292], [.047,.019,.234], [.076,.021,.119], [.079,.015,.018],
      [.063,.010,-.102], [.038,.006,-.191], [.025,.005,-.226],
    ];
    const spine = [
      [0,.015,.292],[0,.047,.234],[0,.059,.119],[0,.055,.018],
      [0,.038,-.102],[0,.024,-.191],[0,.015,-.226],
    ];
    const panels = [[],[],[]];
    for (const side of [-1,1]) {
      for (let i=0;i<port.length-1;i++) {
        const c = (index+i+side+5)%3;
        const a = [side*port[i][0],port[i][1],port[i][2]];
        const b = [side*port[i+1][0],port[i+1][1],port[i+1][2]];
        panels[c].push(a,spine[i],b,b,spine[i],spine[i+1]);
      }
      surface(fish, [[side*.049,.009,.06],[side*.168,.017,-.035],[side*.117,.012,-.071],[side*.033,.011,-.068]],
        tint);
      surface(fish, [[side*.043,.015,-.118],[side*.102,.023,-.184],[side*.035,.013,-.182]], '#ffb66b');
      oval(fish,'#594035',[side*.036,.024,.231],[.008,.008,.008]);
      rod(fish,[side*.013,.013,.276],[side*.024,.017,.311],.0026,'#b96043');
    }
    panels.forEach((verts,i)=>surface(fish,verts,[base,tint,index%2 ? '#e95728' : '#ff9d42'][i]));
    surface(fish, [[0,.065,.116],[0,.087,.011],[0,.050,-.109],[0,.038,-.059]], '#fdae63');
    const tail = moving(group(fish, 0,.010,-.192));
    for (const side of [-1,1]) {
      surface(tail, [[0,.004,.01],[side*.041,.02,-.03],[side*.099,.027,-.148],
        [side*.041,.02,-.03],[side*.096,.009,-.106],[side*.099,.027,-.148],
        [0,.004,.01],[side*.099,.027,-.148],[0,.01,-.103]], side>0 ? '#ffa14c' : tint);
    }
    const wakeMaterial = new THREE.MeshBasicMaterial({color:'#c3e2d2',transparent:true,opacity:.37,
      depthWrite:false,side:THREE.DoubleSide});
    const wake = add(swimmer, new THREE.RingGeometry(.137,.142,28,1,Math.PI*.12,Math.PI*.74),
      wakeMaterial,0,-.004,-.285,false);
    wake.rotation.x = -Math.PI/2;
    wake.scale.y = .64;
    actors.push(t => {
      const p = speed*t+angle;
      const wave = t*8.8+index*2.3;
      const x = centerX+Math.cos(p)*rx;
      const z = centerZ+Math.sin(p)*rz;
      swimmer.position.set(x,.173 + .005*Math.sin(wave*.5),z);
      swimmer.rotation.y = Math.atan2(-rx*Math.sin(p), rz*Math.cos(p)) + .10*Math.sin(wave);
      fish.rotation.z = .11*Math.cos(wave);
      tail.rotation.y = .46*Math.sin(wave-.62);
      wake.scale.x = 1.12+.17*Math.cos(wave);
      wakeMaterial.opacity = .3 + .13*Math.sin(wave);
    });
  }

  koi(0,'#ed5829',whiteFish[0],2.62,-.12,.79,.52,1.14,.73,.45);
  koi(1,'#e74a31',whiteFish[1],2.94,.09,.63,.51,1.03,.57,2.57);
  koi(2,'#fc9240',whiteFish[1],2.24,.14,.54,.32,1.33,.66,4.81);
  koi(3,'#f27539',whiteFish[2],2.45,-.07,1.15,.62,.95,.53,1.51);

  // Combine the tiny cardstock details on each joint while preserving joint motion.
  root.updateMatrixWorld(true);
  const combinedMaterial = mat('#ffffff', { side: THREE.DoubleSide, vertexColors: true });
  const matrix = new THREE.Matrix4();
  const normalMatrix = new THREE.Matrix3();
  const v = new THREE.Vector3();

  function combine(pivot) {
    const inv = pivot.matrixWorld.clone().invert();
    const sections = new Map();
    const originals = [];
    function collect(node) {
      if (node !== pivot && movingParts.has(node)) return;
      if (!node.isMesh) {
        node.children.forEach(collect);
        return;
      }
      const { geometry } = node;
      const p = geometry.getAttribute('position');
      const n = geometry.getAttribute('normal');
      const uv = geometry.getAttribute('uv');
      const index = geometry.getIndex();
      const parts = Array.isArray(node.material)
        ? geometry.groups.map(range => ({ ...range, material: node.material[range.materialIndex] }))
        : [{ start: 0, count: index?.count ?? p.count, material: node.material }];
      if (parts.some(part => part.material.transparent || !part.material.color)) return;
      matrix.multiplyMatrices(inv, node.matrixWorld);
      normalMatrix.getNormalMatrix(matrix);
      const reversed = matrix.determinant() < 0;
      const flags = [node.castShadow, node.receiveShadow].map(Number).join('');
      if (!sections.has(flags)) sections.set(flags, {
        castShadow: node.castShadow, receiveShadow: node.receiveShadow,
        position: [], normal: [], uv: [], color: [],
      });
      const target = sections.get(flags);
      for (const { start, count, material } of parts) {
        for (let i = start; i < start + count; i += 3) {
          for (let j = 0; j < 3; j++) {
            const offset = i + (reversed && j ? 3 - j : j);
            const idx = index ? index.getX(offset) : offset;
            v.fromBufferAttribute(p, idx).applyMatrix4(matrix);
            target.position.push(v.x, v.y, v.z);
            v.fromBufferAttribute(n, idx).applyNormalMatrix(normalMatrix);
            target.normal.push(v.x, v.y, v.z);
            target.uv.push(uv?.getX(idx) ?? 0, uv?.getY(idx) ?? 0);
            target.color.push(material.color.r, material.color.g, material.color.b);
          }
        }
      }
      originals.push(node);
    }
    collect(pivot);
    for (const mesh of originals) mesh.removeFromParent();
    for (const part of sections.values()) {
      const geometry = new THREE.BufferGeometry();
      for (const attribute of ['position','normal','uv','color']) {
        geometry.setAttribute(attribute, new THREE.Float32BufferAttribute(part[attribute], attribute === 'uv' ? 2 : 3));
      }
      const mesh = new THREE.Mesh(geometry, combinedMaterial);
      mesh.castShadow = part.castShadow;
      mesh.receiveShadow = part.receiveShadow;
      pivot.add(mesh);
    }
  }

  combine(life);
  movingParts.forEach(combine);

  function update(time) {
    for (const animate of actors) animate(time);
  }
  update(0);
  return { update };
}
