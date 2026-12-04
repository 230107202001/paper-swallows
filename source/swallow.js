// A folded barn swallow. The bill points along +Z, and a single printed sheet
// spans the wing crease so the plum branch stays continuous during a wingbeat.
export function buildSwallowFlock(parent, THREE, craft, count) {
  const root = craft.group(parent);
  root.name = '春燕群';
  const ink = '#19354c';
  const blue = '#204d6c';
  const teal = '#377f86';
  const cream = '#ffe7b1';
  const dyedStock = craft.mat('#ffffff', {vertexColors:true, side:THREE.DoubleSide});

  // A rigid piece is a single mesh, including its inlaid colour and cut edges.
  function cutSheet() {
    const positions=[], tints=[], uv=[];
    const tint=new THREE.Color();
    function panel(vertices, faces, palette, colors) {
      faces.forEach((indices,i)=>{
        tint.set(palette[colors[i]]);
        for(let j=1;j<indices.length-1;j++) {
          for(const k of [indices[0],indices[j],indices[j+1]]) {
            const [x,y,z]=vertices[k];
            positions.push(x,y,z);
            tints.push(tint.r,tint.g,tint.b);
            uv.push((x+z*.38)*1.4,(z+y*.72)*1.4);
          }
        }
      });
    }
    function geometry() {
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      geo.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.computeVertexNormals();
      return geo;
    }
    return {panel,geometry};
  }

  const torso=cutSheet();
  const plumes = [ink,blue,'#315876',teal,'#f0ca85',cream,'#e65339','#a33031','#f8ead0'];
  // Each station is a transverse score: z, center height, half-width, half-height.
  const sections = [
    [-.386,.012,.025,.031],[-.268,.035,.073,.068],[-.125,.046,.112,.093],
    [.015,.063,.142,.126],[.105,.088,.139,.127],[.185,.124,.123,.119],
    [.257,.153,.115,.110],[.327,.157,.105,.099],[.391,.139,.074,.063],[.422,.131,.030,.040]
  ];
  const shell = [], facets = [], facetColors = [], sides = 12;
  for (const [z,cy,width,height] of sections) {
    for(let j=0;j<sides;j++) {
      const angle=j*Math.PI*2/sides;
      shell.push([Math.sin(angle)*width,cy+height*Math.cos(angle),z]);
    }
  }
  for(let i=0;i<sections.length-1;i++) {
    for(let j=0;j<sides;j++) {
      const a=i*sides+j,b=i*sides+(j+1)%sides;
      facets.push([a,a+sides,b+sides,b]);
      const band=Math.min(j,sides-1-j);
      let palette;
      if(i<2) palette = i===0 ? [1,2,3,1,5,5] : [2,3,0,4,5,5];
      else if(i<4) palette=[1,2,0,4,5,8];
      else if(i===4) palette=[3,0,0,7,6,6];
      else if(i===5) palette=[1,2,0,6,6,6];
      else if(i===6) palette=[1,1,0,5,6,6];
      else palette=[0,2,0,5,6,6];
      facetColors.push(palette[band]);
    }
  }
  torso.panel(shell,facets,plumes,facetColors);

  const bill = [[0,.171,.374],[-.061,.135,.376],[.061,.135,.376],
    [0,.135,.522],[0,.099,.378],[0,.134,.399]];
  torso.panel(bill,[[0,1,3],[0,3,2],[1,4,3],[4,2,3],[1,0,2],[1,2,4]],
    ['#f8bd50','#e9993d','#b85c38'],[0,1,2,1,0,2]);

  // The two eyes sit on opposite cheek cards. A thin cream ring separates the
  // ink eye from the darker cap, even when the head is seen in silhouette.
  for(const side of [-1,1]) {
    const angle=side*1.18;
    function disc(cx,cy,z,rx,ry,color) {
      const ring=[];
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8;
        const x=cx+rx*Math.cos(a);
        ring.push([side*.100+x*Math.cos(angle)+z*Math.sin(angle),
          .166+cy+ry*Math.sin(a), .329+z*Math.cos(angle)-x*Math.sin(angle)]);
      }
      torso.panel(ring,[ring.map((_,i)=>i)],[color],[0]);
    }
    disc(0,0,0,.043,.040,cream);
    disc(0,.001,.0015,.031,.030,'#122735');
    disc(-side*.008,.010,.003,.0088,.0088,'#fff9e8');
  }

  // Wing art is registered in the unbent stock coordinates and is shared by
  // the upper arm and the hand. Wrist rotation never slides the ink over a cut.
  const canvas=document.createElement('canvas');
  const artWidth=768;
  canvas.width=artWidth+64;canvas.height=640;
  const c=canvas.getContext('2d');
  const uvWidth=.815, zTop=.236, zBottom=-.48, uvDepth=zTop-zBottom;
  c.setTransform(artWidth/uvWidth,0,0,-canvas.height/uvDepth,0,canvas.height*zTop/uvDepth);
  const grad=c.createLinearGradient(0,.12,.73,-.29);
  grad.addColorStop(0,'#317888');grad.addColorStop(.30,'#245d7b');
  grad.addColorStop(.65,'#244562');grad.addColorStop(1,'#192c49');
  c.fillStyle=grad;c.fillRect(-.02,zBottom-.02,.87,uvDepth+.04);
  c.lineCap='round';c.lineJoin='round';
  function stroke(path,color,width) {c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(path));}
  function fill(path,color) {c.fillStyle=color;c.fill(new Path2D(path));}
  function ellipse(cx,cy,rx,ry,angle,color) {
    c.beginPath();c.ellipse(cx,cy,rx,ry,angle,0,Math.PI*2);c.fillStyle=color;c.fill();
  }
  function blossom(x,z,size,rotation) {
    c.save();c.translate(x,z);c.rotate(rotation);c.scale(size,size);
    for(let i=0;i<5;i++) {
      c.rotate(2*Math.PI/5);
      fill('M0 .07 C-.34 .15 -.55 .52 -.28 .81 Q-.10 .98 0 .79 Q.16 1.01 .32 .84 C.58 .57 .38 .23 0 .07Z','#ffd696');
      fill('M0 .10 C-.25 .20 -.43 .50 -.24 .72 Q-.10 .82 0 .72 Q.16 .84 .24 .72 C.38 .50 .29 .27 0 .10Z','#df4a40');
      stroke('M0 .15 Q-.01 .28 -.07 .42','#b53334',.026);
    }
    ellipse(0,0,.18,.18,0,'#ffd26d');
    ellipse(0,0,.067,.067,0,'#733e38');
    c.restore();
  }
  // Feather shafts follow the backward sweep at the tip.
  const shafts=[
    ['M.224 .102 Q.48 .122 .774 -.381','M.267 .106 Q.55 .089 .755 -.392'],
    ['M.247 .058 Q.469 .010 .683 -.365','M.266 .047 Q.503 -.024 .671 -.349'],
    ['M.246 .010 Q.412 -.037 .568 -.313','M.255 .002 Q.433 -.074 .557 -.307'],
    ['M.222 -.045 Q.371 -.105 .466 -.292','M.225 -.054 Q.379 -.127 .456 -.275']
  ];
  for(const [shaft,shine] of shafts) {
    stroke(shaft,'#147782',.022);
    stroke(shine,'#efbd68',.0068);
  }
  fill('M.017 -.092 Q.125 -.105 .264 -.153 Q.354 -.197 .410 -.250 Q.294 -.198 .185 -.178 Q.078 -.171 .017 -.155Z','#e9d29e');
  fill('M.010 -.124 Q.12 -.140 .249 -.177 Q.337 -.206 .400 -.251 Q.290 -.213 .183 -.202 Q.061 -.191 .010 -.167Z','#ca4a41');
  // Curved branch, six willow leaves and two plum blossoms form one dorsal motif.
  stroke('M.043 .028 C.108 -.011 .159 .000 .204 .036 S.290 .108 .372 .110','#e9ba67',.011);
  stroke('M.139 .009 Q.169 .080 .233 .116','#e9ba67',.007);
  stroke('M.217 .050 Q.253 .003 .315 -.002','#e9ba67',.006);
  for(const [x,z,a] of [[.102,.010,2.4],[.180,.047,1.6],[.234,.083,2.1],[.287,.099,.64],[.263,.019,-.58],[.308,-.001,-.24]]) {
    c.save();c.translate(x,z);c.rotate(a);
    fill('M0 0 Q.018 .025 .058 .009 Q.039 -.013 .010 -.006Z','#eec784');
    stroke('M.006 .000 L.045 .007','#589a98',.0036);c.restore();
  }
  blossom(.145,.020,.072,.20);blossom(.309,.101,.051,-.26);
  for (const [x,z,r] of [[.197,.12,.011],[.226,.124,.008],[.327,-.009,.009],[.361,.112,.009]]) {
    ellipse(x,z,r,r*.82,.8,'#f18d60');
  }
  let seed=3490127;
  const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<5900;i++){
    const x=next()*uvWidth,z=zBottom+next()*uvDepth,len=.0013+next()*.003;
    c.beginPath();c.moveTo(x,z);c.lineTo(x+len,z+len*.40);
    c.lineWidth=.0005+next()*.0004;c.strokeStyle=i%3?'rgba(23,35,47,.14)':'rgba(255,239,197,.32)';c.stroke();
  }
  // Two solid swatches share the face print's texture, for the backing and exposed edge.
  c.setTransform(1,0,0,1,0,0);
  c.fillStyle='#46677c';c.fillRect(artWidth,0,32,canvas.height);
  c.fillStyle='#ccad7a';c.fillRect(artWidth+32,0,32,canvas.height);
  const printed=new THREE.CanvasTexture(canvas);
  printed.colorSpace=THREE.SRGBColorSpace;
  const wingMaterial=new THREE.MeshStandardMaterial({
    map:printed,roughness:.95,normalMap:craft.paper.normalMap,
    normalScale:new THREE.Vector2(.20,.20),side:THREE.DoubleSide
  });

  const wingSections=[
    [0,.116,-.190,.012],[.10,.166,-.187,.048],[.218,.196,-.198,.064],
    [.337,.206,-.232,.072],[.428,.173,-.291,.077],[.443,.165,-.267,.077],
    [.555,.061,-.348,.070],[.568,.041,-.319,.068],[.679,-.144,-.392,.050],
    [.691,-.166,-.368,.045],[.754,-.328,-.421,.025],[.790,-.443,-.445,.006]
  ];
  const wristSpot=wingSections[3];
  function featheredCard(rows,xBase,yBase) {
    const points=[],uv=[],front=[],under=[],edge=[];
    for (const [span,lead,trail,height] of rows) {
      const chord=lead-trail;
      for(const [z,y] of [[lead,height*.69],[lead-.25*chord,height],[trail,height-.11*chord]]) {
        points.push(span-xBase,y-yBase,z);
        uv.push(span/uvWidth*artWidth/canvas.width,(z-zBottom)/uvDepth);
      }
    }
    const layer=rows.length*3;
    for(let i=0;i<layer;i++) {
      points.push(points[i*3],points[i*3+1]-.009,points[i*3+2]);
      uv.push(uv[i*2],uv[i*2+1]);
    }
    function hem(a,b){edge.push(a,a+layer,b+layer,a,b+layer,b);}
    for(let i=0;i<rows.length-1;i++){
      const a=i*3;
      for(let j=0;j<2;j++){
        const f=a+j;
        front.push(f,f+3,f+1,f+1,f+3,f+4);
        under.push(f+layer+1,f+layer+3,f+layer,f+layer+4,f+layer+3,f+layer+1);
      }
      hem(a,a+3);hem(a+5,a+2);
    }
    hem(0,1);hem(1,2);hem(layer-2,layer-3);hem(layer-1,layer-2);
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.setIndex([...front,...under,...edge]);
    g.computeVertexNormals();
    const card=g.toNonIndexed();
    const cardUV=card.getAttribute('uv');
    for(let i=front.length;i<cardUV.count;i++){
      const sampleX=artWidth+(i<front.length+under.length ? 16 : 48);
      cardUV.setXY(i,sampleX/canvas.width,.5);
    }
    g.dispose();
    return card;
  }

  const innerWing=featheredCard(wingSections.slice(0,4),0,0);
  const outerWing=featheredCard(wingSections.slice(3),wristSpot[0],wristSpot[3]);
  const tailCard=cutSheet();
  const tailShape=[[0,0,0],[.073,.019,.013],[.160,.019,-.175],[.221,.003,-.375],
    [.268,-.009,-.565],[.181,.000,-.455],[.083,.009,-.278],[.011,-.001,-.170]];
  const tailPaint=['#244e67','#2c657a','#ead2a3','#1d354f','#bb5946'];
  tailCard.panel(tailShape,[[0,1,2,6,7],[2,3,4,5,6]],tailPaint,[0,3]);
  const feather=[[.031,.007,-.025],[.083,.025,-.008],[.147,.028,-.155],[.200,.015,-.356],[.109,.022,-.230]];
  tailCard.panel(feather,[[0,1,2,4],[2,3,4]],tailPaint,[1,0]);
  const stripe=[[.092,.032,-.087],[.106,.032,-.099],[.181,.021,-.302]];
  tailCard.panel(stripe,[[0,1,2]],tailPaint,[2]);
  const pip=[[.155,.026,-.204],[.181,.025,-.234],[.191,.018,-.277],[.167,.019,-.249]];
  tailCard.panel(pip,[[0,1,2,3]],tailPaint,[4]);
  const tailGeometry=tailCard.geometry();
  const bodyGeometry=torso.geometry();

  function makeBird() {
    const bird=craft.group(root);
    const body=craft.add(bird,bodyGeometry,dyedStock);
    const wings=[], tails=[];
    for(const side of [-1,1]){
      const flip=craft.group(body,side*.048,.061,.007);
      flip.scale.x=side;
      const shoulder=craft.add(flip,innerWing,wingMaterial);
      const wrist=craft.add(shoulder,outerWing,wingMaterial,wristSpot[0],wristSpot[3],0);
      wings.push({shoulder,wrist});

      const spread=craft.group(body,side*.017,.035,-.226);
      spread.scale.x=side;
      tails.push(craft.add(spread,tailGeometry,dyedStock));
    }

    function animate(seconds) {
      const beat=seconds*2*Math.PI*2.48+.7*Math.sin(seconds*1.35)+.4;
      const gust=.5+.5*Math.sin(seconds*1.95+.62*Math.sin(seconds*.72)+.32);
      const effort=THREE.MathUtils.smoothstep(gust,.12,.77);
      const amplitude=.085+.54*effort;
      for(const {shoulder,wrist} of wings) {
        shoulder.rotation.z=.09+amplitude*Math.sin(beat);
        shoulder.rotation.y=.018+.07*effort*(1-Math.cos(beat));
        wrist.rotation.z=-.07+amplitude*.53*Math.sin(beat-.89);
        wrist.rotation.y=.02+.075*effort*(1-Math.cos(beat-.5));
      }
      for(const tail of tails) {
        tail.rotation.y=-.042-.055*Math.sin(seconds*2.13+.3);
        tail.rotation.x=-.015+.045*Math.sin(beat-.74)*effort;
      }
      body.rotation.x=-.025+.028*effort*Math.sin(beat-.45);
    }
    animate(0);
    return {root:bird,animate};
  }
  const birds=Array.from({length:count},makeBird);
  return {root,birds};
}
