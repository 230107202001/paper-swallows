// Articulated card figures, attached to the district, bridge or boat that supports them.
export function buildStreetLife(THREE, craft, {westRoot, marketRoot, hillsRoot, wharf: landing}) {
  const {group, add, mat} = craft;
  const pi = Math.PI;
  const paper = mat('#ffffff', {vertexColors:true, side:THREE.DoubleSide});
  const ink = '#343747', sole = '#503c36', skin = '#efb587', light = '#ffdaab';
  const straw = '#e2b65f', wicker = '#b3773a';
  const clock = [];
  const colors = new Map();
  const up = new THREE.Vector3(0,1,0);
  const cube = new THREE.BoxGeometry(1,1,1);
  const bead = new THREE.SphereGeometry(1,10,7);
  const tube = new THREE.CylinderGeometry(1,1,1,8);
  const panels = new Map();
  const suits = {
    coral:['#db5859','#a4404d','#3d526c','#f7c974'],
    jade:['#337980','#25606a','#384c62','#f5c878'],
    yellow:['#e5ad42','#b47b35','#395c72','#fce4ab'],
    indigo:['#4e628b','#34496e','#6b4d58','#eac27e'],
    peach:['#e28775','#c15d64','#3a706e','#ffe2a7'],
    ivory:['#eed8a6','#cdab80','#537367','#af4851'],
  };

  // One draw call per moving joint. The small paper facets keep their own dyed faces.
  function part(parent, draw) {
    const positions=[], normals=[], tints=[], uvs=[];
    const point=new THREE.Vector3(), normal=new THREE.Vector3();
    const center=new THREE.Vector3(), size=new THREE.Vector3(), orient=new THREE.Quaternion();
    const transform=new THREE.Matrix4(), fixNormal=new THREE.Matrix3();
    function stamp(geo, paint, at, scale, turn) {
      if (!colors.has(paint)) colors.set(paint,new THREE.Color(paint));
      const color=colors.get(paint), a=geo.attributes;
      center.fromArray(at);
      size.fromArray(scale);
      transform.compose(center,turn || orient.identity(),size);
      fixNormal.getNormalMatrix(transform);
      for(let i=0,n=geo.index?.count ?? a.position.count;i<n;i++) {
        const k=geo.index?geo.index.getX(i):i;
        point.fromBufferAttribute(a.position,k).applyMatrix4(transform);
        normal.fromBufferAttribute(a.normal,k).applyNormalMatrix(fixNormal);
        positions.push(point.x,point.y,point.z);
        normals.push(normal.x,normal.y,normal.z);
        tints.push(color.r,color.g,color.b);
        uvs.push(a.uv.getX(k)*.33,a.uv.getY(k)*.33);
      }
    }
    function ring(at,top,bottom,h,paint,ellipticity=1,sides=10) {
      const key=[top,bottom,h,sides].join('/');
      if(!panels.has(key)) panels.set(key,new THREE.CylinderGeometry(top,bottom,h,sides));
      stamp(panels.get(key),paint,at,[1,1,ellipticity]);
    }
    function rod(start,end,r,paint,flat=1) {
      const a=new THREE.Vector3(...start), b=new THREE.Vector3(...end);
      const offset=b.clone().sub(a);
      const mid=a.lerp(b,.5);
      const q=new THREE.Quaternion().setFromUnitVectors(up,offset.clone().normalize());
      stamp(tube,paint,mid.toArray(),[r,offset.length(),r*flat],q);
    }
    function plate(points,thick,paint,z=0) {
      const shape=new THREE.Shape();
      points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));
      shape.closePath();
      const geo=new THREE.ExtrudeGeometry(shape,{depth:thick,bevelEnabled:false});
      stamp(geo,paint,[0,0,z-thick/2],[1,1,1]);
      geo.dispose();
    }
    draw({
      ring,rod,plate,
      egg:(at,shape,paint)=>stamp(bead,paint,at,shape),
      block:(at,shape,paint)=>stamp(cube,paint,at,shape),
    });
    const geo=new THREE.BufferGeometry();
    for (const [name,values,n] of [['position',positions,3],['normal',normals,3],['color',tints,3],['uv',uvs,2]]) {
      geo.setAttribute(name,new THREE.Float32BufferAttribute(values,n));
    }
    add(parent,geo,paper);
  }

  function basket(p,x,y,z,r=.13,filled=true) {
    p.ring([x,y+r*.37,z],r,r*.67,r*.70,wicker,.92,12);
    for (const t of [.16,.39,.68]) p.ring([x,y+r*t,z],r*(.75+.32*t),r*(.74+.32*t),r*.085,straw,.92,12);
    if(filled) for(let i=0;i<5;i++) {
      const a=i*2.40, d=Math.sqrt(i/5)*r*.60;
      p.egg([x+d*Math.cos(a),y+r*(.74+.17*(1-i/5)),z+d*Math.sin(a)],[r*.31,r*.32,r*.31],i%3?'#de7547':'#eaa74a');
    }
  }

  // A ring of scored triangles gives the sunshade its pleated dome and dark cut edge.
  function shade(parent,radius,hue) {
    part(parent,p=>{
      p.rod([0,-.36,0],[0,.052,0],.012,wicker);
      p.ring([0,0,0],.028,radius,.145,hue,1,12);
      p.ring([0,-.073,0],radius,radius*.982,.012,'#e2af77',1,12);
      const trim='#fff0b9';
      for(let j=0;j<12;j++){
        const a=(j+.5)*pi/6, dx=Math.sin(a), dz=Math.cos(a);
        p.rod([0,.077,0],[dx*radius*.966,-.070,dz*radius*.966],.0048,trim);
        p.egg([dx*radius*.72,-.022,dz*radius*.72],[.014,.006,.014],trim);
      }
      p.egg([0,.079,0],[.023,.018,.023],wicker);
    });
  }

  const holds={
    rest:[[-.04,-.16,.024],[-.047,-.259,.050]],
    greet:[[.07,-.074,.070],[.09,.073,.112]],
    trade:[[.052,-.12,.065],[.004,-.092,.23]],
    grip:[[.038,-.124,.072],[.025,-.112,.182]],
    lift:[[.056,-.099,.09],[.035,.046,.144]],
    balance:[[.086,-.076,.070],[.102,-.002,.130]],
    sip:[[.064,-.077,.105],[-.105,.042,.137]],
    reach:[[.022,-.13,.115],[-.035,-.155,.226]],
  };

  function figure(parent,x,y,z,yaw,options) {
    const {suit='indigo', hat='bun', scale=1, poses=['rest','rest']}=options;
    const [coat,fold,pants,trim]=suits[suit];
    const foot=group(parent,x,y,z);
    foot.rotation.y=yaw;
    foot.scale.setScalar(scale);
    const chest=group(foot,0,.35,0);
    part(chest,p=>{
      p.ring([0,.106,0],.116,.169,.212,coat,.69);
      p.ring([0,.252,0],.162,.118,.084,coat,.65);
      p.ring([0,.297,0],.113,.159,.036,coat,.65);
      p.ring([0,.112,0],.148,.15,.034,fold,.70);
      p.ring([0,.120,0],.15,.15,.014,trim,.70);
      p.plate([[-.086,.302],[-.022,.29],[.026,.265],[.090,.303],[.111,.288],[.04,.232],[-.054,.132],[-.076,.142],[.002,.244]],.014,trim,.092);
      p.rod([-.057,.128,-.09],[.050,.283,-.070],.010,fold,.55);
      p.ring([0,.324,.005],.052,.054,.06,skin,.81);
      if(options.apron) {
        p.plate([[-.086,.243],[.075,.243],[.098,.108],[.123,-.015],[.038,-.043],[-.122,-.025],[-.109,.136]],.014,options.apron,.106);
        p.plate([[-.085,.237],[-.045,.297],[-.038,.294],[-.065,.227]],.009,trim,.107);
      }
    });
    const head=group(chest,0,.403,.004);
    part(head,p=>{
      p.egg([0,-.006,.004],[.095,.110,.09],skin);
      p.egg([0,.028,-.022],[.098,.097,.088],ink);
      p.egg([0,-.012,.043],[.086,.084,.057],light);
      p.egg([0,-.017,.103],[.016,.015,.015],skin);
      for(const s of [-1,1]){
        p.egg([s*.037,.004,.094],[.009,.006,.004],ink);
        p.egg([s*.083,-.014,.022],[.022,.024,.017],skin);
      }
      if(hat==='straw') {
        p.ring([0,.082,0],.031,.190,.094,straw,1,12);
        p.ring([0,.033,0],.190,.184,.012,wicker,1,12);
        p.ring([0,.096,0],.077,.081,.012,'#a16f46',1,12);
      } else if (hat==='wrap') {
        p.ring([0,.048,-.007],.096,.103,.056,coat,.93);
        p.plate([[-.078,.076],[-.138,.087],[-.125,.032],[-.153,.014],[-.141,-.035],[-.066,.039]],.022,trim,-.046);
        p.rod([-.075,.057,.044],[.052,.062,.076],.009,trim);
      } else {
        p.egg([-.013,.102,-.048],[.057,.057,.050],ink);
        p.ring([-.011,.084,-.048],.053,.056,.016,trim);
        p.rod([-.084,.09,-.060],[.086,.121,-.050],.006,trim);
        p.egg([.089,.121,-.049],[.016,.015,.013],coat);
      }
    });
    const legs=[], arms=[], hands=[];
    for(const [i,s] of [-1,1].entries()){
      const leg=group(foot,s*.071,.346,0);
      legs.push(leg);
      part(leg,p=>{
        if(options.seated){
          p.rod([0,-.008,-.025],[s*.016,-.010,.163],.061,pants,.90);
          p.rod([s*.016,-.012,.159],[s*.019,-.196,.181],.044,pants,.84);
          p.ring([s*.019,-.180,.181],.045,.044,.022,trim,.85);
          p.egg([s*.019,-.205,.209],[.052,.031,.083],sole);
          p.block([s*.019,-.235,.211],[.088,.012,.126],ink);
          return;
        }
        p.rod([0,-.007,0],[s*.014,-.18,.012],.057,pants,.85);
        p.rod([s*.014,-.174,.012],[s*.019,-.300,0],.046,pants,.83);
        p.ring([s*.019,-.282,.001],.044,.043,.028,trim,.85);
        p.egg([s*.019,-.317,.029],[.052,.031,.089],sole);
        p.block([s*.019,-.340,.030],[.089,.012,.130],ink);
      });
      const arm=group(chest,s*.137,.278,.007);
      arms.push(arm);
      const path=holds[poses[i]];
      const elbow=[s*Math.abs(path[0][0]),path[0][1],path[0][2]];
      const end=[s*path[1][0],path[1][1],path[1][2]];
      const cuff=elbow.map((v,k)=>v+(end[k]-v)*.80);
      part(arm,p=>{
        p.rod([0,0,0],elbow,.062,coat,.85);
        p.egg(elbow,[.050,.051,.051],coat);
        p.rod(elbow,cuff,.051,fold,.93);
        const brim=cuff.map((v,k)=>v+(end[k]-v)*.33);
        p.rod(cuff,brim,.054,trim,.88);
        p.egg(end,[.033,.038,.033],skin);
      });
      hands.push(group(arm,...end));
    }
    return {foot,chest,head,legs,arms,hands};
  }
  function look(actor,t,phase=0) {
    actor.head.rotation.y=.16*Math.sin(t*1.37+phase);
    actor.head.rotation.x=.043*Math.sin(t*.96+phase);
  }
  function walk(actor,s,amplitude=.32) {
    actor.legs[0].rotation.x=amplitude*Math.sin(s);
    actor.legs[1].rotation.x=-actor.legs[0].rotation.x;
    actor.chest.position.y=.346+.012*Math.sin(s)**2;
    actor.chest.rotation.z=.031*Math.cos(s);
  }

  const [westBank,eastBank,bridges,,sailBoat,canopyBoat]=marketRoot.children;
  const [tulou,,,ridgeVillage]=hillsRoot.children[0].children;
  const westLand=westRoot.children[0];

  // Fishing jetty at the lake's north bank. Its floor and its occupants unfold together.
  const jetty=group(westLand,-15.27,0,2.67);
  jetty.rotation.y=.27;
  part(jetty,p=>{
    for(let i=0;i<11;i++) p.block([0,.245,-.75+i*.146],[.86,.060,.135],i%3?'#bd8b63':'#d0a077');
    for(const s of [-1,1]) for(const z of [-.69,.64]) {
      p.rod([s*.36,.103,z],[s*.36,.37,z],.048,'#90634e');
      p.ring([s*.36,.348,z],.05,.05,.03,straw);
    }
    basket(p,-.25,.278,-.26,.149);
  });
  const fisher=figure(jetty,.02,.277,.44,.34,{suit:'jade',hat:'straw',poses:['rest','grip'],scale:.98});
  const rod=group(fisher.hands[1]);
  part(rod,p=>{
    const points=[[0,-.12,-.13],[0,.03,.05],[.035,.287,.37],[.095,.404,.75],[.171,.427,1.01]];
    for(let i=1;i<points.length;i++)p.rod(points[i-1],points[i],.013-i*.0018,'#a47445');
    p.rod(points.at(-1),[.187,-.77,1.05],.0034,'#ac9781');
    p.egg([.187,-.68,1.05],[.025,.043,.025],'#d9534a');
  });
  clock.push(t=>{
    fisher.head.rotation.y=.16+.17*Math.sin(t*.92);
    fisher.arms[1].rotation.x=-.06+.053*Math.sin(t*1.55);
    fisher.chest.rotation.z=.035*Math.sin(t*.8);
  });

  // The burden and the two suspended baskets move together as the carrier crosses the arch.
  const porter=figure(bridges,0,0,9.47,pi/2,{suit:'yellow',hat:'straw',poses:['rest','balance'],scale:1.02});
  const yoke=group(porter.chest,.132,.293,.0);
  part(yoke,p=>{
    p.rod([0,-.012,-.08],[0,.032,-.42],.018,wicker);
    p.rod([0,.032,-.42],[0,-.004,-.58],.015,wicker);
    p.rod([0,-.014,-.08],[0,.028,.41],.018,wicker);
    p.rod([0,.028,.41],[0,-.004,.58],.015,wicker);
    for(const s of [-1,1]) {
      const z=s*.55;
      for(const u of [-1,1]) p.rod([0,.010,z],[u*.102,-.317,z],.008,straw);
      basket(p,0,-.421,z,.154);
    }
  });
  function bridgeY(localX,span) {
    return .106+.142+1.16*Math.pow(Math.max(0,1-(localX/(span*.5))**2),1.2);
  }
  clock.push(t=>{
    const x=THREE.MathUtils.clamp((t-7.4)*.29,-1.29,1.31);
    porter.foot.position.set(7.53+x,bridgeY(x,3.67),9.47);
    walk(porter,t*5.2);
    yoke.rotation.x=.052*Math.sin(t*5.2+.3);
    look(porter,t,.6);
  });
  const shopper=figure(bridges,0,0,4.79,-pi/2,{suit:'coral',hat:'bun',poses:['grip','rest'],scale:1.04});
  const parasol=group(shopper.hands[0],-.064,.341,.016);
  parasol.rotation.z=.28;
  shade(parasol,.301,'#df6063');
  part(shopper.hands[1],p=>{p.rod([0,0,0],[0,-.082,0],.009,straw);basket(p,0,-.184,0,.114);});
  clock.push(t=>{
    const x=THREE.MathUtils.clamp(.45-(t-9)*.24,-1.20,1.24);
    shopper.foot.position.set(8.65+x,bridgeY(x,3.84),4.79);
    walk(shopper,t*4.1+.7,.235);
    shopper.arms[1].rotation.x=-.20*Math.sin(t*4.1+.7);
    look(shopper,t,3.4);
  });

  // Shopkeepers stand at the back of the tables and hand produce over the counters.
  const trades=[
    [westBank,5.59,5.01,pi/2,'coral',6.70,5.28,'yellow'],
    [eastBank,10.95,6.46,-pi/2,'yellow',9.98,6.72,'peach'],
    [eastBank,11.44,3.09,-pi/2,'jade',10.39,2.96,'ivory'],
  ];
  trades.forEach(([bank,x,z,yaw,color,bx,bz,buyerColor],i)=>{
    const vendor=figure(bank,x,.128,z,yaw-.22,{suit:color,hat:'wrap',poses:['reach','trade'],apron:'#f3d998',scale:.91});
    const buyer=figure(bank,bx,.143,bz,yaw+pi+.22,{suit:buyerColor,hat:i===2?'straw':'bun',poses:['grip','trade'],scale:.86+i*.019});
    part(vendor.hands[1],p=>p.egg([0,.035,.02],[.046,.042,.042],i===2?'#c26952':'#eaa83f'));
    part(buyer.hands[0],p=>{
      for(const dx of [-.075,.075])p.rod([0,0,0],[dx,-.110,0],.008,straw);
      basket(p,0,-.187,0,.10);
    });
    clock.push(t=>{
      const beat=Math.sin(t*2.05+i*1.34);
      vendor.arms[1].rotation.x=-.44+.33*beat;
      vendor.arms[0].rotation.x=.21+.12*Math.sin(t*1.71+i);
      vendor.chest.rotation.x=.065+.073*beat;
      buyer.arms[1].rotation.x=-.17-.26*beat;
      look(vendor,t,i);
      look(buyer,t*.84,i+1.82);
    });
  });

  // The sterns move with the hulls. The pole sweeps outside the gunwale.
  const poler=figure(sailBoat,0,.165,.505,pi*.83,{suit:'jade',hat:'straw',poses:['rest','lift'],scale:.66});
  const pole=group(poler.hands[1]);
  part(pole,p=>{
    p.rod([.08,-1.31,-.43],[0,.48,.16],.017,'#8b633d');
    p.rod([.077,-1.252,-.41],[.079,-1.287,-.42],.021,wicker);
  });
  const stern=figure(canopyBoat,.0,.165,.496,.35,{suit:'yellow',hat:'wrap',poses:['rest','reach'],scale:.62});
  part(stern.hands[1],p=>{
    p.rod([0,.10,.021],[.079,-.549,.33],.018,wicker);
    p.rod([.079,-.549,.33],[.097,-.76,.42],.043,'#916149',.44);
  });
  clock.push(t=>{
    const s=Math.sin(t*1.62);
    poler.chest.rotation.x=.09+.098*s;
    poler.arms[1].rotation.x=.03+.30*s;
    poler.head.rotation.y=.19*Math.cos(t*.88);
    stern.chest.rotation.x=.13+.10*Math.sin(t*1.88+2);
    stern.arms[1].rotation.x=-.17+.32*Math.sin(t*1.88+2);
  });

  // Dockhands turn a lashed tea chest toward the next pair of hands.
  const wharf=group(landing,0,.34,0);
  const loader=figure(wharf,-.135,0,-.30,.09,{suit:'coral',hat:'wrap',poses:['grip','grip'],scale:.88});
  part(loader.chest,p=>{
    p.block([0,.144,.214],[.302,.183,.17],'#bf8755');
    for(const s of [-1,1]) {
      p.block([s*.082,.144,.214],[.024,.190,.18],straw);
      p.block([0,.144+s*.077,.300],[.302,.018,.016],'#8a5942');
    }
  });
  const mate=figure(wharf,.14,0,.52,pi+.29,{suit:'indigo',hat:'straw',poses:['reach','reach'],scale:.85});
  part(mate.hands[0],p=>{
    for (let j=0;j<3;j++) {
      for(let i=0;i<10;i++) {
        const a=i*pi/5,b=(i+1)*pi/5;
        p.rod([.064*Math.cos(a),-.06+.087*Math.sin(a),j*.012],[.064*Math.cos(b),-.06+.087*Math.sin(b),j*.012],.010,straw);
      }
    }
  });
  clock.push(t=>{
    const b=.5+.5*Math.sin(t*1.56);
    loader.foot.rotation.y=.16+.69*b;
    loader.chest.rotation.x=.02+.24*(1-b);
    loader.head.rotation.y=.18*b;
    mate.chest.rotation.x=.05+.29*b;
    mate.arms[0].rotation.x=.19+.23*b;
    mate.arms[1].rotation.x=.28-.28*b;
  });

  // Her hips rest on the front bench; her bent knees and shoes clear the table pedestal.
  const teaVeranda=group(ridgeVillage,5.26,.109,-2.25);
  teaVeranda.rotation.y=.58;
  const guest=figure(teaVeranda,-.69,.138,.692,1.59,{suit:'jade',hat:'bun',poses:['sip','rest'],scale:.87,seated:true});
  const cup=group(guest.hands[0],0,.018,.013);
  part(cup,p=>{
    p.ring([0,.019,0],.044,.028,.046,'#fff0d3',1,12);
    p.ring([0,.040,0],.044,.043,.009,'#5c8298',1,12);
    p.ring([0,.045,0],.035,.035,.003,'#995b30',1,12);
    p.ring([0,-.007,0],.023,.022,.010,'#efe7c9');
  });
  clock.push(t=>{
    const sip=.5+.5*Math.sin(t*1.80+.52);
    guest.arms[0].rotation.x=.77-.91*sip;
    cup.rotation.x=-guest.arms[0].rotation.x*.84;
    guest.head.rotation.x=.11-.19*sip;
    guest.head.rotation.y=-.17+.10*Math.cos(t*.85);
  });

  // A child turns a paper windmill in the tulou courtyard while an elder watches.
  const child=figure(tulou,1.30,.143,-.24,2.50,{suit:'coral',hat:'bun',poses:['rest','lift'],scale:.70});
  const toy=group(child.hands[1]);
  part(toy,p=>p.rod([0,-.045,0],[.012,.242,.016],.012,wicker));
  const wheel=group(toy,.012,.229,.026);
  part(wheel,p=>{
    const tints=['#efae49','#dc5551','#f0c277','#508b89'];
    for(let i=0;i<4;i++) {
      const a=i*pi/2;
      const rotate=(x,y)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
      p.plate([[0,0],rotate(.016,.126),rotate(.111,.116),rotate(.051,.032)],.009,tints[i],.002*i);
    }
    p.egg([0,0,.013],[.020,.020,.016],straw);
  });
  const elder=figure(tulou,1.55,1.445,-1.25,-.87,{suit:'jade',hat:'bun',poses:['rest','greet'],scale:.90});
  clock.push(t=>{
    wheel.rotation.z=-t*5.4;
    child.arms[1].rotation.x=-.10+.18*Math.sin(t*2.28);
    child.chest.rotation.z=.064*Math.sin(t*2.28);
    elder.arms[1].rotation.z=.12+.19*Math.sin(t*1.6);
    look(child,t*1.2,.64);
    look(elder,t*.75,2);
  });

  function update(t) {
    for(const animate of clock) animate(t);
  }
  update(0);
  return {update};
}
