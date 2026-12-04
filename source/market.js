// Canal shops and bridges, constructed from separate scored sheets and thick card stock.
export function buildMarket(root, THREE, craft) {
  const { box, group, add, prism, mat } = craft;
  const palette = {
    cream: '#f4dfc5', wall: '#ead1b4', rose: '#d8877d', vermilion: '#a84545',
    edge: '#895d52', brick: '#a26b62', wood: '#795348', creamEdge: '#baa087',
    charcoal: '#514c59', stone: '#d4bdab', ink: '#5f4f52', honey: '#f8bc5f',
    peach: '#e7a184', celadon: '#78a196', cinnabar: '#b24f4e',
  };
  const honeyLight = mat('#ffcc75', { emissive: '#f6a442', emissiveIntensity: .44 });
  const peachLight = mat('#ffbd73', { emissive: '#ed8644', emissiveIntensity: .37 });
  const windowLight = mat('#ffdd96', { emissive: '#ffc374', emissiveIntensity: .49 });
  const lanternGeo = new THREE.SphereGeometry(1, 10, 7);
  const plankGeometry = new THREE.BoxGeometry(1, 1, 1);
  const columnGeometry = new THREE.CylinderGeometry(.5, .5, 1, 8);
  const pi = Math.PI;
  const sway = [];

  function stroke(parent, a, b, thickness, color, shadow = false) {
    const start = new THREE.Vector3(...a);
    const end = new THREE.Vector3(...b);
    const axis = end.clone().sub(start);
    const piece = add(parent, plankGeometry, color, 0, 0, 0, shadow);
    piece.position.copy(start).lerp(end, .5);
    piece.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), axis.clone().normalize());
    piece.scale.set(thickness, axis.length(), thickness);
    return piece;
  }

  function shape(parent, points, depth, face, edge, at, shadow = true) {
    const piece = prism(parent, points, depth, face, edge, shadow);
    piece.position.set(...at);
    return piece;
  }

  function panel(parent, quads, color, shadow) {
    const vertices = [], uv = [];
    function corner(p) {
      vertices.push(...p);
      uv.push(p[0]*.95 + p[2]*.08, p[2]*.91 + p[1]*.42);
    }
    for (const [a,b,c,d] of quads) {
      corner(a); corner(b); corner(d);
      corner(a); corner(d); corner(c);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices,3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
    geo.computeVertexNormals();
    return add(parent, geo, typeof color === 'string' ? mat(color,{side:THREE.DoubleSide}) : color,0,0,0,shadow);
  }

  // Each half roof is a continuous cut panel. The thin ribs run over its curved paper folds.
  function roof(parent, width, depth, y, rise, colors, curl = .18, tileWidth = .14) {
    const widthHalf = width/2, depthHalf = depth/2;
    function pitch(x, fraction) {
      const tip = Math.pow(Math.min(1, Math.abs(x) / widthHalf), 4.5);
      return y + rise * (1-fraction) ** 1.33 + Math.pow(fraction, 3.2)*.09 + tip * (curl*.51 + curl*fraction**2);
    }
    const divisions = Math.ceil(width / tileWidth);
    for (const side of [-1, 1]) {
      const shell = [[], [], []], ribs = [];
      const strips = [0, .22, .43, .64, .84, 1];
      function point(x,t,up = 0) { return [x,pitch(x,t)+up,side*depthHalf*t]; }
      for (let i = 0; i < divisions; i++) {
        const x0 = -widthHalf + i * width / divisions, x1 = -widthHalf + (i+1) * width / divisions;
        for (let j = 0; j < strips.length - 1; j++) {
          const t0 = strips[j], t1 = strips[j+1];
          const shade = (i + (j % 3 === 2 ? 1 : 0)) % 6 === 0 ? 1 : (i+1)%8 === 0 ? 2 : 0;
          shell[shade].push([point(x0,t0),point(x1,t0),point(x0,t1),point(x1,t1)]);
          const d = .017;
          ribs.push([point(x0-d,t0,.011),point(x0+d,t0,.011),point(x0-d,t1,.011),point(x0+d,t1,.011)]);
        }
        stroke(parent,point(x0,1,.006),point(x1,1,.006),.057,colors[2],false);
      }
      shell.forEach((tiles,i)=>{if(tiles.length) panel(parent,tiles,colors[i],i === 0);});
      panel(parent,ribs,colors[1],false);
      for (const x of [-widthHalf, widthHalf]) {
        for (let i=0;i<strips.length-1;i++) {
          stroke(parent,point(x,strips[i],.019),point(x,strips[i+1],.019),.070,colors[2],false);
        }
        const end = point(x,1,.045);
        stroke(parent,end,[x + .105*Math.sign(x),end[1] + .11,end[2] + side*.025],.055,colors[2],false);
      }
    }
    for (let i=0;i<10;i++) {
      const x0 = -widthHalf + i * width / 10;
      const x1 = -widthHalf + (i+1) * width / 10;
      stroke(parent,[x0,pitch(x0,0)+.031,0],[x1,pitch(x1,0)+.031,0],.083,colors[2]);
    }
    for (const s of [-1,1]) {
      stroke(parent,[s*widthHalf,pitch(widthHalf,0)+.035,0],
        [s*(widthHalf+.14),pitch(widthHalf,0)+.153,0],.062,colors[2]);
    }
  }

  function lattice(parent, x, y, z, width, height, lacquer, luminous = windowLight) {
    box(parent,width+.11,height+.11,.066,x,y,z,lacquer,false);
    box(parent,width,height,.057,x,y,z+.025,luminous,false);
    for (let j = -1; j <= 1; j++) {
      box(parent,.025,height,.018,x+j*width*.28,y,z+.060,palette.edge,false);
    }
    box(parent,width,.028,.021,x,y+.025,z+.062,palette.edge,false);
    const lowerY = y-height/2-.043;
    box(parent,width+.17,.061,.117,x,lowerY,z+.038,palette.creamEdge,false);
  }

  function sidesWindow(parent, x, y, z, yaw, width, height, color) {
    const pane=group(parent,x,y,z);
    pane.rotation.y=yaw;
    lattice(pane,0,0,0,width,height,color,honeyLight);
  }

  function lantern(parent,x,y,z,color,animated = false) {
    const stem=group(parent,x,y,z);
    box(stem,.014,.17,.014,0,-.07,0,palette.wood,false);
    const light=add(stem,lanternGeo,color,0,-.245,0,false);
    light.scale.set(.103,.132,.100);
    box(stem,.123,.035,.123,0,-.128,0,palette.cinnabar,false);
    box(stem,.090,.031,.090,0,-.368,0,palette.cinnabar,false);
    box(stem,.024,.117,.023,0,-.425,0,'#d87e50',false);
    for (let i=0;i<6;i++) {
      const a=i*pi/3;
      const c=Math.cos(a), s=Math.sin(a);
      stroke(stem,[.061*c,-.134,.061*s],[.105*c,-.25,.105*s],.009,palette.rose);
      stroke(stem,[.105*c,-.25,.105*s],[.043*c,-.362,.043*s],.009,palette.rose);
    }
    if (animated) sway.push(stem);
    return stem;
  }

  function crate(parent,x,y,z,w,d,color) {
    box(parent,w,.192,d,x,y+.096,z,color);
    for (const side of [-1,1]) {
      box(parent,w+.036,.037,.026,x,y+.035,z+side*d*.5,palette.wood,false);
      box(parent,w+.036,.037,.026,x,y+.16,z+side*d*.5,palette.wood,false);
    }
  }

  function shop(parent,x,z,w,d,h,wall,tile,lacquer,high=false) {
    const house = group(parent,x,.105,z);
    house.rotation.y = parent === west ? pi/2 : -pi/2;
    const frontage=d*.5;
    const masonry = '#a89482';
    box(house,w+.33,.121,d+.29,0,.06,0,masonry);
    box(house,w+.20,.099,d+.23,0,.148,0,palette.stone,false);
    box(house,w,h,d,0,.17+h/2,0,wall);
    box(house,w+.015,.195,d+.021,0,.29,0,palette.brick,false);
    box(house,w+.04,.068,d+.037,0,h*.91,.001,lacquer,false);
    for (const side of [-1,1]) {
      box(house,.128,h+.02,.125,side*(w/2-.05),h*.5+.18,frontage+.027,lacquer);
      box(house,.128,h+.02,.125,side*(w/2-.05),h*.5+.18,-frontage+.011,lacquer);
      sidesWindow(house,side*(w/2+.017),.17+h*.62,.006,side*pi/2,d*.45,h*.31,lacquer);
    }
    const doorX = w * -.19, windowX=w*.24;
    const openingWidth=w*.324, openingHeight=h*.59;
    box(house,openingWidth+.133,openingHeight+.09,.095,doorX,.20+openingHeight/2,frontage+.052,lacquer,false);
    box(house,openingWidth,openingHeight,.062,doorX,.20+openingHeight/2,frontage+.079,palette.ink,false);
    box(house,openingWidth*.70,openingHeight*.81,.038,doorX+.025,.195+openingHeight*.43,frontage+.117,honeyLight,false);
    box(house,.040,openingHeight,.046,doorX,.20+openingHeight/2,frontage+.14,palette.wood,false);
    lattice(house,windowX,.17+h*.63,frontage+.042,w*.30,h*.30,lacquer,peachLight);
    box(house,w*.49,.11,.283,doorX,.08,frontage+.25,palette.stone);
    box(house,w*.46,.077,.149,doorX,.043,frontage+.43,palette.creamEdge,false);
    box(house,w+.031,.104,d+.075,0,h+.155,0,lacquer);
    roof(house,w+.43,d+.56,h+.21,.34,tile,.14);
    if (high) {
      const upper=group(house,w*.077,h+.31,-.04);
      box(upper,w*.69,.57,d*.63,0,.365,0,palette.cream);
      box(upper,w*.73,.093,d*.70,0,.126,0,lacquer);
      for (const s of [-1,1]) lattice(upper,s*w*.17,.42,d*.332,w*.22,.28,lacquer,honeyLight);
      roof(upper,w*.87,d*.92,.717,.34,tile,.11);
    }
    for (const s of [-1,1]) {
      const beam = frontage+.43;
      stroke(house,[s*w*.36,h+.17,frontage],[s*w*.36,h+.18,beam],.054,palette.wood);
      lantern(house,s*w*.36,h+.20,beam,s===-1?honeyLight:peachLight);
    }
    if (w>1.7) {
      crate(house,w*.51,.005,frontage+.23,.27,.25,'#d0a478');
      crate(house,w*.54,.192,frontage+.22,.19,.20,'#c08c66');
    }
    return house;
  }

  function kiosk(parent, x,z,yaw,width,hue,bolts) {
    const g = group(parent,x,.109,z);
    g.rotation.y = yaw;
    const w=width;
    for (const s of [-1,1]) for(const r of [-1,1])
      box(g,.064,1.12,.063,s*w*.43,.57,r*.30,palette.wood);
    box(g,w,.093,.69,0,.431,0,palette.wood);
    box(g,w*.97,.08,.63,0,.123,-.035,palette.wood,false);
    box(g,w*.99,.32,.049,0,.253,.321,'#b4735b',false);
    for (let i=0;i<7;i++) {
      const left=-w*.56+i*w*1.12/7,right=-w*.56+(i+1)*w*1.12/7;
      const shade=i%2 ? '#eacaa3' : hue;
      panel(g,[[[left,1.24,-.40],[right,1.24,-.40],[left,1.06,.40],[right,1.06,.40]]],shade,true);
      shape(g,[[left,1.062],[right,1.062],[right,1.001],[(left+right)/2,.964],[left,.998]],.018,
        shade,palette.edge,[0,0,.408],false);
    }
    for (let i=0;i<5;i++) {
      const x=(i-2)*w*.165;
      box(g,w*.15,.032,.24,x,.493,.12,'#c79872',false);
      for (let j=0;j<3;j++) {
        const o=add(g,lanternGeo,bolts[(i+j*3)%bolts.length],x+.008,.54+(j===1?.029:0),.06+j*.067,false);
        o.scale.set(.061,.037,.039);
      }
    }
    return g;
  }

  // A stepped plaster party wall rises through the tiles at the end of a Jiangnan shop.
  function gable(house, x, depth, eaves, wall) {
    const end=group(house,x,0,0);
    end.rotation.y=pi/2;
    const outline=[
      [-depth*.55,eaves+.23],[-depth*.32,eaves+.23],[-depth*.32,eaves+.44],
      [-depth*.15,eaves+.44],[-depth*.15,eaves+.67],[depth*.15,eaves+.67],
      [depth*.15,eaves+.44],[depth*.32,eaves+.44],[depth*.32,eaves+.23],[depth*.55,eaves+.23],
    ];
    shape(end,[[-depth*.55,.17],...outline,[depth*.55,.17]],.105,wall,palette.creamEdge,[0,0,0]);
    for (let i=1;i<outline.length;i++) {
      const [left,y0]=outline[i-1], [right,y1]=outline[i];
      if (y0===y1) box(end,right-left+.080,.063,.181,(left+right)/2,y0+.023,0,palette.charcoal);
    }
  }

  function dryingRack(parent,x,z) {
    const rack=group(parent,x,.002,z);
    for (const s of [-1,1]) {
      box(rack,.059,1.16,.059,s*.75,.59,0,palette.wood);
      box(rack,.159,.09,.18,s*.75,.043,0,palette.stone);
    }
    stroke(rack,[-.84,1.14,0],[.84,1.14,0],.057,palette.wood);
    ['#387a80','#f2bb77','#bb584e'].forEach((cloth,i)=>{
      const x=-.64+i*.44, len=[.64,.48,.73][i];
      const hem=1.13-len;
      panel(rack,[[[x,1.17,-.038],[x+.36,1.17,-.038],[x,1.15,.042],[x+.36,1.15,.042]],
        [[x,1.15,.042],[x+.36,1.15,.042],[x,hem+.11,.095],[x+.36,hem+.11,.095]],
        [[x,hem+.11,.095],[x+.36,hem+.11,.095],[x,hem,.142],[x+.36,hem-.031,.142]]],cloth,true);
      for(const y of [hem+.063,hem+.113])
        stroke(rack,[x+.018,y,.146],[x+.341,y-.024,.146],.016,'#f4dfc5');
    });
  }

  function signpost(parent,x,z,yaw,cloth) {
    const g=group(parent,x,.102,z);
    g.rotation.y=yaw;
    box(g,.10,1.46,.10,0,.72,0,palette.wood);
    box(g,.25,.132,.21,0,.06,0,palette.creamEdge);
    box(g,.63,.048,.062,.242,1.31,0,palette.wood,false);
    shape(g,[[0,0],[.438,0],[.402,-.64],[.29,-.58],[.13,-.64],[.05,-.56]],.017,cloth,'#905d50',
      [.12,1.28,0],false);
    box(g,.31,.020,.024,.35,.743,.019,'#f7d392',false);
    const rosette=add(g,new THREE.CircleGeometry(.102,6),'#efc18d',.337,1.028,.017,false);
    rosette.rotation.z=pi/6;
    const eye=add(g,new THREE.CircleGeometry(.051,4),cloth,.337,1.028,.018,false);
    eye.rotation.z=pi/4;
  }

  const west=group(root), east=group(root), crossing=group(root);
  const lead=group(root);
  west.name = 'West-bank paper stalls';
  east.name = 'East-bank tile-roof shops';
  const slate=['#727c85','#9b9ca1','#514955'];
  const roseTile=['#aa7368','#c18776','#745154'];
  const mintTile=['#6b8b88','#92a79b','#506768'];
  shop(west,4.25,10.2,1.77,1.51,1.13,'#e5b896',roseTile,palette.vermilion);
  shop(west,5.3,7.30,1.69,1.43,1.25,'#f4dfc5',slate,palette.cinnabar);
  shop(west,5.31,3.37,2.24,1.89,1.39,'#ebc6a9',mintTile,'#52786d',true);
  shop(west,4.01,.98,1.48,1.16,1.07,'#d99487',roseTile,palette.vermilion);
  shop(east,10.50,10.28,1.84,1.50,1.27,'#edc5a8',mintTile,'#557b76');
  shop(east,11.35,7.90,2.09,1.65,1.42,'#efdbc2',slate,palette.vermilion,true);
  shop(east,11.84,4.60,2.18,1.77,1.37,'#de9e8c',roseTile,palette.vermilion);
  shop(east,11.56,1.63,1.90,1.50,1.24,'#f0ddc7',slate,'#6a696a');
  shop(east,13.54,6.48,2.22,1.65,1.32,'#e8c4a7',mintTile,'#5b8276');
  shop(east,13.58,3.58,1.72,1.54,1.35,'#e9ad9b',roseTile,palette.vermilion);
  shop(east,13.3,9.44,1.61,1.41,1.16,'#ead0b3',slate,palette.vermilion);
  // The lane behind the bridge has distinct trades and turned gables at its junctions.
  const dyeHouse=shop(west,2.65,5.17,1.83,1.24,1.32,palette.cream,slate,palette.wood);
  dyeHouse.rotation.y=.26;
  gable(dyeHouse,-.93,1.24,1.53,palette.cream);
  dryingRack(dyeHouse,-.05,1.12);
  const lanternHouse=shop(west,2.91,7.76,1.69,1.22,1.18,palette.wall,roseTile,palette.vermilion);
  lanternHouse.rotation.y=.61;
  gable(lanternHouse,.86,1.22,1.39,palette.wall);
  const lanternBar=group(lanternHouse,-.21,0,1.02);
  for (const s of [-1,1]) box(lanternBar,.055,1.31,.060,s*.74,.66,0,palette.wood);
  stroke(lanternBar,[-.79,1.31,0],[.79,1.31,0],.048,palette.wood);
  for(let i=0;i<5;i++){
    const lamp=lantern(lanternBar,(i-2)*.30,1.31,0,i%2?honeyLight:mat('#e76e51'));
    lamp.scale.setScalar(i%2?.83:1.04);
  }
  const laneEnd=shop(west,1.87,9.87,1.58,1.18,1.14,palette.cream,mintTile,'#52786d');
  laneEnd.rotation.y=.40;
  const milliner=shop(west,3.24,-.96,1.47,1.12,1.10,'#efccac',roseTile,palette.wood);
  milliner.rotation.y=.17;
  const wharfStreet=group(east);
  const warehouse=shop(wharfStreet,12.20,-.75,1.71,1.23,1.42,palette.cream,slate,palette.wood);
  gable(warehouse,-.87,1.23,1.63,palette.cream);
  const corner=shop(wharfStreet,13.99,.79,1.91,1.27,1.22,palette.wall,roseTile,palette.vermilion);
  corner.rotation.y=-.82;
  const laneHouse=shop(east,16.0,6.00,1.76,1.31,1.53,palette.cream,slate,palette.wood);
  laneHouse.rotation.y=-.47;
  gable(laneHouse,.89,1.31,1.74,palette.cream);
  const rearHouse=shop(east,15.71,8.49,1.60,1.20,1.04,'#e5b89b',mintTile,'#52786d');
  rearHouse.rotation.y=-.80;

  // Planks follow the bend at the foot of the warehouse. The centre is the stevedores' working space.
  const wharf=group(wharfStreet,10.48,0,-1.55);
  wharf.rotation.y=-.49;
  for(let i=0;i<14;i++){
    box(wharf,1.18,.069,.153,0,.3055,-1.04+i*.16,
      ['#c4966f','#d1a27c','#bd8c6b','#d4a981'][i%4],false);
  }
  for(const side of [-1,1]){
    box(wharf,.075,.116,2.25,side*.49,.236,0,palette.wood);
    for(const z of [-.98,0,.98]) box(wharf,.09,.24,.10,side*.48,.174,z,palette.wood);
  }
  for(const z of [-.94,.96]){
    box(wharf,.097,.36,.097,-.54,.43,z,palette.wood);
    box(wharf,.115,.034,.115,-.54,.591,z,palette.creamEdge,false);
  }
  crate(wharf,.34,.341,-.77,.40,.44,'#c79b70');
  crate(wharf,.34,.535,-.77,.30,.35,'#d8b48b');
  for(const z of [-.94,-.60]) box(wharf,.307,.029,.026,.34,.729,z,palette.wood,false);
  kiosk(west,6.06,4.97,pi/2,.93,'#ce715e',['#de9b55','#daa48b','#b98062']);
  kiosk(west,5.75,9.21,pi/2,1.03,'#709b85',['#d79d58','#dc795e','#e6b98a']);
  kiosk(east,10.48,6.47,-pi/2,1.09,'#ce795f',['#df8273','#eeaf6b','#c7a47a']);
  kiosk(east,10.98,3.07,-pi/2,.92,'#89939b',['#b3915b','#c36b60','#f2be75']);
  signpost(west,6.68,7.16,-.81,'#b65d57');
  signpost(west,6.03,2.05,-.53,'#688b82');
  signpost(east,10.11,9.3,.58,'#537a7c');
  signpost(east,10.55,5.86,.47,'#b96866');

  // Folded canal edging leaves an unobstructed pedestrian strip along each bank.
  function canalX(z) {
    const stations=[[0,8.3],[4,8.8],[8,8.3],[13,5.9]];
    for (let i=1;i<stations.length;i++) {
      if(z<=stations[i][0]){
        const [a,x]=stations[i-1], [b,y]=stations[i];
        return THREE.MathUtils.lerp(x,y,(z-a)/(b-a));
      }
    }
    return 5.9;
  }
  const cobbles=['#dfc6ad','#cdb099','#cab49e','#dcc9b1','#d2b6a1'];
  for (const side of [-1,1]) {
    const bank=side>0?east:west;
    for(let i=0;i<49;i++){
      const z=.48+i*.242;
      const edgeX=canalX(z)+side*1.43;
      const brick=box(bank,.187,.064,.228,edgeX,.147,z,cobbles[i%5],false);
      brick.rotation.y=Math.atan2(canalX(z+.11)-canalX(z-.11),.22);
      for (let j=0;j<2;j++) {
        const tile=box(bank,.27,.026,.225,edgeX+side*(.24+.262*j),.123,z+.11*(j%2),cobbles[(i*3+j)%5],false);
        tile.rotation.y=brick.rotation.y+.058*Math.sin(i*2.31+j);
      }
    }
  }

  // Thin laminations trace the load-bearing opening. Small independent tiles cap the arch.
  function bridge(x,z,span,width,trim,face) {
    const g=group(crossing,x,.106,z);
    const h=span/2, w=width/2;
    const yDeck=x=>.13+1.16*(1-(x/h)**2)**1.2;
    const archR=h*.73;
    const yOpening=x=>Math.abs(x)<archR ? .92*Math.sqrt(Math.max(0,1-(x/archR)**2)) : 0;
    const pieces=24;
    const cardOutline=[];
    for(let i=0;i<=pieces;i++){
      const x=-h+span*i/pieces;
      cardOutline.push([x,yDeck(x)-.038]);
    }
    cardOutline.push([h,.025],[archR,.025]);
    for(let i=pieces;i>=0;i--){
      const x=-archR+2*archR*i/pieces;
      cardOutline.push([x,yOpening(x)+.025]);
    }
    cardOutline.push([-h,.025]);
    shape(g,cardOutline,width,face,palette.creamEdge,[0,0,0],true);
    const railSegments=18;
    for(const side of [-1,1]){
      for(let i=0;i<14;i++){
        const a=pi-(i*pi/14), b=pi-((i+1)*pi/14);
        const pts=[];
        for(const angle of [a,b]) pts.push([archR*Math.cos(angle),.92*Math.sin(angle)+.025]);
        for(const angle of [b,a]) pts.push([(archR+.103)*Math.cos(angle),1.014*Math.sin(angle)+.025]);
        shape(g,pts,.042,i%2 ? '#e1c3a7' : '#d0ac94',palette.creamEdge,[0,0,side*(w+.014)],false);
      }
      for(let i=0;i<=7;i++){
        const p=-h+.065+(span-.13)*i/7;
        box(g,.085,.264,.087,p,yDeck(p)+.118,side*(w-.014),trim,false);
        box(g,.113,.048,.109,p,yDeck(p)+.246,side*(w-.014),trim,false);
      }
      for(let i=0;i<railSegments;i++){
        const a=-h+.025+(span-.05)*i/railSegments, b=-h+.025+(span-.05)*(i+1)/railSegments;
        stroke(g,[a,yDeck(a)+.213,side*(w-.012)],[b,yDeck(b)+.213,side*(w-.012)],.063,trim);
        stroke(g,[a,yDeck(a)+.064,side*(w-.012)],[b,yDeck(b)+.064,side*(w-.012)],.047,trim);
      }
    }
    const tileN=19;
    for(let i=0;i<tileN;i++){
      const p=-h+span*(i+.5)/tileN;
      const next=p+.009;
      const tile=box(g,span/tileN-.014,.052,width+.05,p,yDeck(p)-.014,0,
        ['#dcc1a5','#efcfb3','#cda994','#ecd3b9'][i%4],false);
      tile.rotation.z=Math.atan2(yDeck(THREE.MathUtils.clamp(next,-h,h))-yDeck(p),.009);
    }
    for (const side of [-1,1]) {
      box(g,.24,.081,width+.16,side*(h+.097),.047,0,palette.stone,false);
    }
  }
  bridge(8.65,4.8,3.84,1.04,'#a95d54','#c8a991');
  bridge(7.53,9.4,3.67,.82,'#a07161','#dcc2a9');

  function wayLamp(x,z,face,glow) {
    const g=group(lead,x,.122,z);
    box(g,.23,.106,.23,0,.051,0,palette.stone,false);
    box(g,.076,1.28,.078,0,.69,0,palette.wood);
    box(g,.612,.061,.057,face*.215,1.34,0,palette.wood,false);
    lantern(g,face*.455,1.34,0,glow,true);
    stroke(g,[0,1.16,0],[face*.24,1.34,0],.041,palette.wood);
  }
  wayLamp(6.81,4.27,1,honeyLight);
  wayLamp(10.51,4.26,-1,peachLight);
  wayLamp(5.66,9.81,1,peachLight);
  wayLamp(9.41,10.16,-1,honeyLight);
  wayLamp(6.54,2.02,1,honeyLight);

  const boats = [];
  function boat(x,z,kind) {
    const groupBoat=group(root,x,.145,z);
    const hullPoints=[[-.80,.06],[-.66,-.028],[-.33,-.065],[.44,-.065],[.76,.08],[.38,.03],[-.31,.015]];
    const deck=shape(groupBoat,hullPoints,.435,'#b67454','#783f3a',[0,.061,0],true);
    deck.rotation.y=pi*.5;
    box(groupBoat,.412,.041,1.15,0,.142,0,'#e4b484',false);
    for(const side of [-1,1]) box(groupBoat,.044,.062,1.257,side*.23,.138,0,palette.wood,false);
    box(groupBoat,.38,.061,.24,0,.203,.30,palette.wood,false);
    box(groupBoat,.33,.042,.17,0,.205,-.37,'#bd8b67',false);
    if(kind===0){
      const mast=add(groupBoat,columnGeometry,palette.wood,0,.519,-.11,false);
      mast.scale.set(.040,.76,.039);
      const sail=group(groupBoat,0,.188,-.11);
      sail.rotation.y=pi/2.6;
      shape(sail,[[0,.70],[-.30,.35],[-.392,.054],[-.07,.043],[.093,.083],[.072,.395]],.026,
        '#f4d59f','#b38f65',[0,0,0],false);
      for(const y of [.17,.29,.42]){
        stroke(sail,[.060,y,.019],[-(.396-y*.498),y-.022,.019],.016,'#bb8e66');
      }
      shape(sail,[[0,0],[.25,.044],[.11,-.07],[0,-.053]],.013,'#b64e4f','#a35a55',
        [.013,.729,.009],false);
    }else{
      for(const side of [-1,1]) for(const end of [-1,1]){
        box(groupBoat,.034,.36,.038,side*.168,.35,end*.35,palette.wood,false);
      }
      const awning=group(groupBoat,0,.50,0);
      const left=[[-.21,0,-.45],[-.21,0,.45],[-.08,.13,-.45],[-.08,.13,.45]];
      const middle=[[-.08,.13,-.45],[-.08,.13,.45],[.08,.13,-.45],[.08,.13,.45]];
      const right=[[.08,.13,-.45],[.08,.13,.45],[.21,0,-.45],[.21,0,.45]];
      panel(awning,[left,middle,right],'#c08063',true);
      for(const z of [-.39,-.19,.03,.24,.42]){
        stroke(awning,[-.21,0,z],[-.08,.133,z],.028,palette.creamEdge);
        stroke(awning,[-.08,.133,z],[.08,.133,z],.028,palette.creamEdge);
        stroke(awning,[.08,.133,z],[.21,0,z],.028,palette.creamEdge);
      }
    }
    boats.push({root:groupBoat,z,x,phase:kind*2.83,yaw:kind===0?.13:-.34});
    return groupBoat;
  }
  const first=boat(8.50,6.72,0);
  const second=boat(8.31,2.10,1);

  // Bake by stock colour and shadow behavior without baking the moving lamp or boat transforms.
  function bake(node, exclude = new Set()) {
    node.updateWorldMatrix(true,true);
    const inverse=node.matrixWorld.clone().invert();
    const local=new THREE.Matrix4(), normalMatrix=new THREE.Matrix3();
    const p=new THREE.Vector3(), n=new THREE.Vector3();
    const buckets=new Map(), sources=[];
    function visit(obj) {
      if(exclude.has(obj)) return;
      if(obj.isMesh){
        if (!obj.geometry || !obj.material) return;
        sources.push(obj);
        const geo=obj.geometry;
        const pos=geo.getAttribute('position'), nor=geo.getAttribute('normal'), uv=geo.getAttribute('uv');
        const index=geo.getIndex();
        local.multiplyMatrices(inverse,obj.matrixWorld);
        normalMatrix.getNormalMatrix(local);
        const runs=Array.isArray(obj.material)
          ? geo.groups.map(g=>({...g,m:obj.material[g.materialIndex]}))
          : [{start:0,count:index?.count ?? pos.count,m:obj.material}];
        for(const {start,count,m} of runs){
          const key=m.uuid+(obj.castShadow?':caster':':paper');
          if(!buckets.has(key))buckets.set(key,{m,cast:obj.castShadow,p:[],n:[],v:[]});
          const b=buckets.get(key);
          for(let i=start;i<start+count;i++){
            const j=index?index.getX(i):i;
            p.fromBufferAttribute(pos,j).applyMatrix4(local);
            n.fromBufferAttribute(nor,j).applyNormalMatrix(normalMatrix);
            b.p.push(p.x,p.y,p.z);b.n.push(n.x,n.y,n.z);
            b.v.push(uv?.getX(j)??0,uv?.getY(j)??0);
          }
        }
      }
      for(const item of obj.children)visit(item);
    }
    visit(node);
    for(const obj of sources)obj.removeFromParent();
    for(const b of buckets.values()){
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));
      geo.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(b.v,2));
      const merged=new THREE.Mesh(geo,b.m);
      merged.castShadow=b.cast; merged.receiveShadow=true;
      node.add(merged);
    }
  }
  for(const region of [west,wharfStreet,crossing,first,second]) bake(region);
  bake(east,new Set([wharfStreet]));
  bake(lead,new Set(sway));
  sway.forEach(lamp=>bake(lamp));

  return {
    wharfStreet, wharf,
    update(time) {
      sway.forEach((lamp,i)=>{
        lamp.rotation.z=.064*Math.sin(time*1.71+i*.726);
        lamp.rotation.x=.037*Math.cos(time*1.44+i*1.5);
      });
      for(const item of boats){
        const z=item.z+.225*Math.sin(time*.39+item.phase);
        item.root.position.set(canalX(z)+(item.x-canalX(item.z))+.17*Math.sin(time*.44+item.phase),
          .155+.024*Math.sin(time*1.54+item.phase),z);
        item.root.rotation.y=item.yaw+.126*Math.sin(time*.56+item.phase);
        item.root.rotation.x=.023*Math.cos(time*1.64+item.phase);
        item.root.rotation.z=.036*Math.sin(time*1.21+item.phase);
      }
    },
  };
}
