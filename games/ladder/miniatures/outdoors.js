import * as THREE from 'three';

// All lengths are in the miniature's local units. Keep the contact plane
// at y=0 so each subject can be posed directly, even on a restored game.
const cream=0xffefd0, amber=0xffaf3e, red=0xd94731, ink=0x163249, steel=0x54748b;
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{const u=clamp(x);return u*u*(3-2*u);};
const pulse=x=>Math.sin(Math.PI*clamp(x));
const cycle=(score,path)=>path[score%path.length];
const track=(score,beat,path)=>THREE.MathUtils.lerp(cycle(Math.max(0,score-1),path),cycle(score,path),ease(beat));
const both=fn=>[-1,1].forEach(fn);

function tools(kit){
  const {mesh,mat,ball,group,cyl,box}=kit;
  const oval=(p,c,x,y,z,a,b,d)=>{const m=ball(p,c,.4,x,y,z);m.scale.set(a*2.5,b*2.5,d*2.5);return m;};
  const pipe=(p,c,r,pts)=>mesh(p,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(v=>new THREE.Vector3(...v))),pts.length*6,r,8),c);
  // Planar profiles with softened edges for fins, roofs and body panels.
  const profile=(p,c,points,depth,z,b=.015)=>{
    const shape=new THREE.Shape(points.map(v=>new THREE.Vector2(...v)));
    return mesh(p,new THREE.ExtrudeGeometry(shape,{depth,bevelSegments:2,bevelSize:b,bevelThickness:b}),c,0,0,z-depth/2);
  };
  const plinth=(p,w,d,c,trim)=>{
    box(p,ink,w-.17,.21,d-.17,0,-.36,0,.095);
    box(p,trim,w-.04,.1,d-.04,0,-.24,0,.045);
    box(p,c,w,.23,d,0,-.115,0,.092);
  };
  const pine=(p,x,y,z,h)=>{
    const a=group(p,x,y,z);
    cyl(a,0x623522,.053,.076,.47,0,.235,0,10);
    [0x0b4b42,0x116852,0x20805d].forEach((color,i)=>cyl(a,color,.016,.36-.055*i,.59,0,.59+i*.255,0,12));
    a.scale.setScalar(h/1.41);
  };
  const cloud=(p,x,y,z,s)=>{
    const a=group(p,x,y,z);a.scale.setScalar(s);
    oval(a,0xc4d4db,0,-.061,0,.692,.108,.157);
    oval(a,cream,0,0,0,.71,.126,.17);
    oval(a,cream,-.23,.093,0,.22,.182,.15);
    oval(a,cream,.09,.158,0,.265,.288,.16);
  };
  const bird=(p,c,x,y,z,s)=>{
    const a=group(p,x,y,z);a.scale.setScalar(s);
    const wings=[];
    both(k=>{
      const joint=group(a);
      pipe(joint,c,.038,[[0,0,0],[k*.21,.12,0],[k*.39,.12,0],[k*.53,.055,0]]);
      wings.push(joint);
    });
    return (t)=>{a.position.y=y+.055*Math.sin(t*1.53+x);wings.forEach((wing,i)=>wing.rotation.z=(i?1:-1)*.34*Math.sin(4*t+x));};
  };
  const lamp=(c)=>mat(c,{emissive:c,emissiveIntensity:.37});
  return {oval,pipe,profile,plinth,pine,cloud,bird,lamp};
}

export function states({root,kit}){
  const {group,box,cyl,rod,ball}=kit;
  const {plinth,lamp}=tools(kit);
  const city=group(root);city.rotation.y=.13;
  plinth(city,8.32,4.18,0x68888c,amber);
  const light=lamp(0xffcd62),windows=[];
  const tower=(x,z,w,h,c,type=0)=>{
    const b=group(city,x,0,z);
    box(b,c,w,h,.84,0,h/2,0,.038);
    box(b,0xd8b283,w+.05,.095,.91,0,h,0);
    // Each lit ribbon is a floor. Narrow mullions cross the ribbons.
    for(let y=.28;y<h-.08;y+=.28){
      const row=box(b,ink,w-.15,.143,.035,0,y,.429,.009);row.userData.off=row.material;windows.push(row);
    }
    for(let i=1;i<=3;i++)box(b,c,.062,h-.04,.073,(i-2)*(w-.09)/4,h/2,.445,.01);
    for(let i=0;i<3;i++)box(b,ink,.027,h-.23,.094,w*.5,h*.5,(i-1)*.21,.008);
    if(type===1){
      box(b,c,w*.78,.31,.63,0,h+.16,0);
      box(b,0xdfaa5a,w*.57,.27,.46,0,h+.45,0);
      cyl(b,cream,.015,.121,.55,0,h+.85,0,8);
      ball(b,red,.048,0,h+1.14,0);
    }else if(type===2){
      cyl(b,ink,.19,.23,.25,0,h+.14,0);
      cyl(b,0xb0472b,.31,.31,.44,0,h+.45,0);
      cyl(b,ink,.02,.39,.22,0,h+.78,0);
      both(k=>cyl(b,0x702715,.318,.318,.035,0,h+.45+k*.15,0));
    }
  };
  tower(-3.42,-1.26,1.04,1.95,0x436482);
  tower(-2.17,-1.31,1.09,2.31,0x528695,1);
  tower(-.88,-1.25,.96,1.91,0x995449);
  tower(.49,-1.21,1.26,2.86,0x395c7a);
  tower(1.86,-1.28,1.11,2.15,0xb96c45,2);
  tower(3.23,-1.29,1.06,2.48,0x497783,1);
  tower(-2.95,-.15,1.53,1.33,0xcf7048);
  tower(-1.14,-.12,1.62,1.91,0x4f7b78,2);
  tower(1.36,-.15,1.41,1.61,0xc99760);
  tower(3.14,-.11,1.42,1.15,0x6c5763);
  const pole=group(city,.2,0,-.02);
  cyl(pole,cream,.034,.054,3.1,0,1.55,0);
  ball(pole,amber,.085,0,3.14,0);
  const flag=group(pole,0,2.71,.01);
  box(flag,cream,1.12,.65,.05,.57,0,0,.008);
  for(let i=-3;i<=3;i++)box(flag,red,1.12,.05,.069,.57,i*.1,0,.004);
  box(flag,ink,.49,.35,.084,.256,.15,0,.009);
  for(let i=0;i<12;i++)ball(flag,cream,.025,.09+i%4*.11,.05+Math.floor(i/4)*.1,.05);
  // The train is supported on a pair of rails on an open truss.
  box(city,ink,8.05,.18,.95,0,.66,1.08);
  for(let i=-3;i<=3;i++){
    const x=i*1.17;
    box(city,steel,.18,.62,.65,x,.31,1.08);
    both(k=>rod(city,ink,.041,[x,.08,1.36],[x+k*.51,.59,1.36]));
  }
  both(k=>box(city,0x948f84,8.04,.06,.09,0,.78,1.08+k*.236,.014));
  box(city,amber,8,.044,.037,0,.68,1.57,.009);
  for(const x of [-3.21,-.39,2.63]){
    cyl(city,ink,.023,.032,.7,x,.35,1.832,12);
    cyl(city,ink,.053,.077,.138,x,.069,1.832,12);
    ball(city,light,.094,x,.765,1.832);
    cyl(city,ink,.017,.113,.082,x,.865,1.832,12);
  }
  const train=group(city,0,.81,1.08),wheels=[];
  for(let i=-1;i<=1;i++){
    const car=group(train,i*1.47);
    box(car,ink,1.47,.13,.41,0,.17,0);
    box(car,red,1.41,.58,.68,0,.45,0,.079);
    box(car,cream,1.42,.34,.695,0,.56,0,.05);
    box(car,0xa6b8b3,1.31,.074,.54,0,.754,0);
    box(car,red,.27,.46,.044,0,.423,.35);
    for(const x of [-.53,-.294,-.063,.063,.294,.53])box(car,ink,Math.abs(x)<.12?.089:.188,.18,.037,x,.551,.361,.016);
    for(let j=0;j<2;j++){
      const side=(j+i)%2?1:-1;
      ball(car,0xefaf7c,.041,side*(j?.531:.295),.576,.378);
      box(car,ink,.087,.043,.044,side*(j?.531:.295),.618,.389,.019);
      box(car,j?amber:0x3d8c93,.104,.084,.037,side*(j?.531:.295),.494,.386,.02);
    }
    both(k=>{
      const wheel=group(car,k*.452,.104,.23);
      cyl(wheel,ink,.109,.109,.102,0,0,0,18).rotation.x=Math.PI/2;
      box(wheel,steel,.11,.038,.024,0,0,.056,.009);wheels.push(wheel);
    });
    if(i===1){
      box(car,ink,.027,.175,.54,.711,.545,0,.01);
      both(k=>ball(car,light,.055,.71,.295,k*.21));
    }
  }
  const stations=[-1.7,-.62,.6,1.72,.92,.02,-.94];
  return (score,t,beat)=>{
    const x=track(score,beat,stations);
    train.position.x=x;
    wheels.forEach(w=>w.rotation.z=-x/.109);
    flag.rotation.y=-.19+Math.sin(2.8*t)*.11+pulse(beat)*.26;
    windows.forEach((w,i)=>{
      const step=score && beat<.19+.18*(i%4) ? score-1 : score;
      const lit=(i*13+Math.floor((step+i%3)/3))%7<3;
      w.material=lit?light:w.userData.off;
    });
  };
}

export function parks({root,kit}){
  const {group,box,cyl,rod,ball,mesh}=kit;
  const {pine,oval,pipe,cloud,profile,lamp}=tools(kit);
  const base=group(root);base.rotation.y=.16;
  // A meandering stream cut into three strata of sandstone.
  const contour=[[-4.05,-.72],[-3.31,-1.83],[-1.32,-2.05],[.34,-1.75],[2.41,-1.95],[3.83,-1.35],[4.16,.21],[3.73,1.22],[2.27,1.81],[.35,2.06],[-1.81,1.85],[-3.53,1.21]];
  const shape=new THREE.Shape(contour.map(([x,z])=>new THREE.Vector2(x,-z)));
  const layer=(c,y,d)=>{
    const m=mesh(base,new THREE.ExtrudeGeometry(shape,{depth:d,bevelSize:.045,bevelThickness:.036,bevelSegments:3}),c,0,y,0);
    m.rotation.x=-Math.PI/2;
  };
  layer(0x8a4227,-.46,.17);layer(0xd38645,-.27,.14);layer(0x91a246,-.115,.12);
  const river=[[-.71,.043,-1.74],[-.29,.043,-1.25],[.41,.043,-.77],[.72,.043,-.15],[.38,.043,.39],[-.1,.043,.87],[.14,.043,1.48],[.67,.043,2.04]];
  const water=group(base);water.scale.y=.075;
  pipe(water,0xf7c774,.384,river.map(([x,,z])=>[x,.47,z]));
  pipe(water,0x239795,.329,river.map(([x,,z])=>[x,.63,z]));
  const ripples=[[.46,-.67],[.71,-.05],[.47,.26],[-.055,.86],[.1,1.37],[.39,1.77]].map(([x,z])=>oval(base,0xbdeac8,x,.076,z,.108,.013,.029));
  const rock=(x,z,w,h,c)=>{
    const m=mesh(base,new THREE.DodecahedronGeometry(1),c,x,h*.48,z);
    m.scale.set(w,h*.50,w*.81);m.rotation.y=x;
    return m;
  };
  for(const [x,z,w,h] of [[-3.03,-.61,.89,1.68],[-2.7,-1.01,.7,2.13],[-1.68,-1.36,.62,1.76],[1.4,-1.3,.64,1.19],[2.3,-.97,.87,2.37],[3.12,-.91,.84,2.92],[3.48,-.29,.61,1.97]]){
    rock(x,z,w,h,0xbd5933);
    rock(x+.12,z,w*.86,h*.62,0xe08b4b);
    rock(x-.11,z+.36,w*.58,h*.43,0x974329);
  }
  for(const [x,z,h] of [[-3.48,.03,1.6],[-3.13,.62,1.16],[-2.59,.91,.89],[-2.47,-.22,1.62],[-1.14,-.93,1.13],[-.52,-.47,.84],[-.51,.19,.55],[-.97,1.3,.65],[-1.47,1.47,.47],[1.15,-.31,.99],[1.61,.16,1.32],[2.23,.07,.78],[3.19,.14,1.74],[3.52,.71,1.22],[2.61,.97,.87],[1.82,1.28,.63],[1.39,1.43,.48]])pine(base,x,.043,z,h);
  const bridge=group(base,.032,.181,1.284);
  bridge.rotation.y=.282;
  for(let i=-4;i<=4;i++)box(bridge,0xcc8050,.118,.051,.348,.124*i,-.018*i*i/4,0,.011);
  both(k=>{
    pipe(bridge,0x834528,.022,[[-.53,.152,k*.154],[0,.233,k*.154],[.53,.152,k*.154]]);
    for(let i=-1;i<=1;i++)cyl(bridge,0x6b3e2a,.022,.026,.258,i*.51,.09-.081*i*i,k*.156,8);
  });
  const tower=group(base,-1.63,.03,.35);
  for(const x of [-1,1])for(const z of [-1,1]){
    rod(tower,0x6b351d,.063,[x*.56,0,z*.56],[x*.388,1.95,z*.388]);
    rod(tower,0x9e532a,.032,[x*.53,.16,z*.53],[-x*.41,1.81,z*.41]);
    rod(tower,0x834126,.032,[x*.53,.16,z*.53],[x*.41,1.81,-z*.41]);
  }
  box(tower,0x703721,1.64,.105,1.56,0,1.92,0);
  box(tower,0xb44125,1.06,.52,1.05,0,2.22,0);
  box(tower,lamp(0xffc462),1.082,.306,1.076,0,2.33,0);
  for(const x of [-.52,-.174,.174,.52]) for(const z of [-.525,.525])box(tower,0x7f391e,.055,.39,.058,x,2.34,z);
  both(k=>{
    box(tower,0x5b321e,1.65,.046,.052,0,2.19,.756*k);
    box(tower,0x5b321e,.051,.046,1.53,.788*k,2.19,0);
    for(const x of [-.77,-.26,.26,.77])box(tower,0x683724,.046,.265,.046,x,2.08,k*.75);
  });
  box(tower,amber,1.41,.088,1.4,0,2.54,0);
  cyl(tower,red,.07,1.07,.36,0,2.743,0,4).rotation.y=Math.PI/4;
  rod(tower,ink,.017,[0,2.87,0],[0,3.27,0]);
  ball(tower,amber,.049,0,3.26,0);
  cloud(base,.23,3.16,-1.44,.88);
  const eagle=group(base);
  oval(eagle,0x523325,0,0,0,.142,.138,.273);
  ball(eagle,cream,.143,0,.032,.194);
  both(k=>ball(eagle,ink,.027,.078*k,.073,.302));
  oval(eagle,amber,0,.011,.34,.062,.041,.097);
  oval(eagle,cream,0,-.025,-.26,.159,.059,.152);
  const wings=[];
  both(k=>{
    const joint=group(eagle);joint.scale.x=k;
    profile(joint,0x492e26,[[0,.064],[.29,.16],[.72,.18],[.67,.025],[.42,.012],[0,-.071]],.208,0);
    for(let n=0;n<4;n++){
      const feather=oval(joint,0x321d1d,.699,.136,.11-.073*n,.25-n*.02,.035,.064);
      feather.rotation.y=n*.112;
    }
    wings.push(joint);
  });
  const flight=[.71,1.81,2.53,1.41,.73,1.46],altitude=[2.55,2.93,2.16,1.94,2.61,3.16];
  return (score,t,beat)=>{
    eagle.position.set(track(score,beat,flight),track(score,beat,altitude)+.19*pulse(beat)+.045*Math.sin(1.5*t),.66+.58*pulse(beat));
    eagle.rotation.y=.11-.33*Math.sin((score-(score?1-ease(beat):0))*1.47)-.29*pulse(beat);
    eagle.rotation.z=.1*Math.sin(t*1.36)+.2*pulse(beat);
    wings.forEach((wing,i)=>wing.rotation.z=(i?1:-1)*(.11*Math.sin(2*t)+pulse(beat)*.49*Math.sin(beat*Math.PI*5)));
    ripples.forEach((r,i)=>{r.scale.x=.3+.12*Math.sin(2.8*t+i);});
  };
}

export function lakes({root,kit}){
  const {group,box,cyl,rod,ball,mesh,ring,mat}=kit;
  const {oval,profile,cloud,pine,bird,lamp}=tools(kit);
  const lake=group(root);lake.rotation.y=.09;
  const disk=(r,y,h,c)=>{const m=cyl(lake,c,r,r,h,0,y,0,80);m.scale.z=.584;return m;};
  disk(4.21,-.34,.22,0x193e53);disk(4.26,-.201,.079,cream);
  disk(4.32,-.09,.18,mat(0x217ea1,{roughness:.29}));
  const breaks=[];
  for(let i=0;i<34;i++){
    const x=(i*1.61)%7.64-3.82,z=(i*.93)%4.21-2.1;
    if((x*x/16+z*z/4.92)<1)breaks.push(oval(lake,i%4?0x79ccc8:cream,x,.012,z,.131+i%5*.028,.019,.026));
  }
  const island=group(lake,1.76,0,-.92);
  oval(island,steel,0,.032,0,1.655,.359,.97);
  oval(island,0x789051,0,.236,0,1.39,.198,.794);
  for(let i=0;i<13;i++){
    const a=i*.45;
    const r=mesh(island,new THREE.DodecahedronGeometry(.21),i%2?0x687976:0x415662,1.52*Math.cos(a),.134,.926*Math.sin(a));
    r.rotation.z=a;r.scale.set(1+i%3*.26,1.16,1);
  }
  pine(island,-1.07,.27,-.18,1.18);pine(island,-.75,.28,-.3,1.51);
  const lighthouse=group(island,.01,.416,.1);
  cyl(lighthouse,ink,.59,.67,.16,0,.03,0);
  for(let i=0;i<5;i++)cyl(lighthouse,i%2?red:cream,.5-(i+1)*.035,.5-i*.035,.419,0,.315+i*.418,0);
  box(lighthouse,ink,.187,.32,.086,.012,.269,.482);
  for(let i=1;i<=4;i++)box(lighthouse,ink,.108,.165,.04,0,.309+i*.41,.501-i*.035,.018);
  cyl(lighthouse,ink,.516,.39,.131,0,2.219,0);
  cyl(lighthouse,lamp(0xffb333),.292,.292,.457,0,2.491,0);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    cyl(lighthouse,ink,.022,.022,.438,.301*Math.sin(a),2.49,.301*Math.cos(a),8);
    cyl(lighthouse,ink,.015,.015,.192,.481*Math.sin(a),2.367,.481*Math.cos(a),8);
  }
  ring(lighthouse,ink,.481,.021,0,2.455,0).rotation.x=Math.PI/2;
  cyl(lighthouse,ink,.056,.46,.247,0,2.811,0);
  ball(lighthouse,amber,.068,0,2.972,0);
  const beacon=group(lighthouse,0,2.526,0);
  const shaft=mat(0xffc042,{transparent:true,opacity:.17,emissive:0xffcc40,emissiveIntensity:.44,depthWrite:false});
  const beam=cyl(beacon,shaft,.071,.441,1.888,0,0,1.24,18);
  beam.rotation.x=-Math.PI/2;beam.castShadow=beam.receiveShadow=false;
  oval(beacon,lamp(0xfff6bb),0,0,.3,.097,.117,.077);
  const cabin=group(island,1.01,.308,-.01);cabin.rotation.y=-.35;
  box(cabin,cream,.847,.495,.76,0,.25,0);
  profile(cabin,red,[[-.53,.471],[0,.777],[.53,.471]],.91,0);
  box(cabin,ink,.204,.357,.04,.16,.18,.39);
  box(cabin,steel,.173,.173,.053,-.168,.264,.391);
  const ship=group(lake,-1.55,.062,.82);
  // Long low hatch deck and separated pilothouse of a lake freighter.
  profile(ship,red,[[-1.87,.442],[1.27,.442],[1.36,.54],[1.98,.54],[1.74,.036],[1.48,-.066],[-1.61,-.066]],.686,0,.058);
  profile(ship,ink,[[-1.79,.146],[1.83,.146],[1.71,-.006],[-1.68,-.004]],.759,0,.029);
  box(ship,cream,3.156,.071,.804,-.29,.469,0);
  box(ship,cream,.726,.069,.815,1.656,.56,0);
  for(let i=0;i<6;i++){
    const x=-1.01+i*.398;
    box(ship,0x652f2b,.362,.112,.663,x,.566,0,.018);
    box(ship,0xbc6341,.334,.041,.632,x,.636,0,.015);
  }
  for(const x of [-1.53,1.52]){
    const b=group(ship,x,x<0?.51:.604,0);
    box(b,cream,.529,.32,.641,0,.16,0);
    box(b,ink,.572,.108,.67,0,.271,0);
    box(b,cream,.638,.059,.716,0,.351,0);
    for(let i=-1;i<=1;i++)box(b,cream,.034,.128,.69,i*.14,.261,0);
  }
  cyl(ship,red,.12,.14,.363,-1.537,1.03,0);
  cyl(ship,ink,.121,.121,.143,-1.537,1.206,0);
  rod(ship,ink,.022,[1.47,.973,0],[1.47,1.44,0]);rod(ship,ink,.018,[1.311,1.298,0],[1.625,1.298,0]);
  for(let i=0;i<5;i++)ball(ship,cream,.032,1.189+.157*i,.341,.405);
  const wake=group(lake);
  both(k=>{
    const f=oval(wake,0xe0f9e7,-.603,.043,k*.528,.658,.022,.069);
    f.rotation.y=k*.358;
    const tail=oval(wake,0x92ded7,-.771,.03,k*.381,.45,.021,.04);
    tail.rotation.y=k*.286;
  });
  const foam=Array.from({length:7},(_,i)=>oval(ship,cream,-1.89+.052*i,.016,.099+i*.058,.199,.041,.069));
  const smoke=Array.from({length:4},()=>ball(ship,cream,.101,-1.537,1.31,0));
  const birds=[bird(lake,ink,-2.73,2.65,-.53,.78),bird(lake,ink,-1.92,2.23,-.43,.52)];
  cloud(lake,-.73,2.93,-.79,.88);
  const berths=[-1.83,-1.19,-.58,.087,.75,1.5];
  return (score,t,beat)=>{
    ship.position.x=track(score,beat,berths);
    ship.position.y=.065+Math.sin(t*1.81)*.023;
    ship.rotation.z=.017*Math.sin(t*1.9)+.063*Math.sin(beat*Math.PI*2)*pulse(beat);
    ship.rotation.y=.07*Math.cos(t*.9);
    wake.position.set(ship.position.x-1.55,0,.82);
    wake.scale.x=Math.max(.04,clamp((ship.position.x+1.86)/1.84))*(1+.161*pulse(beat));
    beacon.rotation.y=-1.37+Math.sin(t*.87+ease(beat)*Math.PI*2)*.947;
    shaft.opacity=.103+.128*pulse(beat);
    smoke.forEach((m,i)=>{
      const k=(t*.52+i/4)%1;
      m.position.set(-1.54-.811*k,1.298+.589*k,0);m.scale.setScalar(Math.sin(k*Math.PI)*1.17);
    });
    foam.forEach((m,i)=>{m.position.x=-1.9+.05*i-.184*pulse(beat)-.067*Math.sin(t*2+i);});
    breaks.forEach((w,i)=>{w.position.y=.004+.014*Math.sin(i+t*1.84);});
    birds.forEach(f=>f(t));
  };
}

export function basketball({root,kit}){
  const {box,group,rod,cyl,ball,ring,mat}=kit;
  const {plinth,pipe,lamp}=tools(kit);
  const court=group(root);court.rotation.y=.106;
  plinth(court,8.17,4.71,0x983722,cream);
  const wood=[0xeda351,0xe79a47,0xf3b062,0xde9447];
  for(let i=0;i<16;i++){
    box(court,wood[(i*3)%4],7.87,.058,.209,0,.039,-1.192+i*.213,.007);
  }
  const stripe=(x,y,z,w,d,c=cream)=>box(court,c,w,.014,d,x,y,z,.004);
  stripe(0,.081,.41,7.55,3.069);
  stripe(0,.091,.41,7.47,2.991,wood[0]);
  stripe(1.67,.101,.39,1.96,2.94,red);
  stripe(1.67,.11,.39,1.86,2.94,0xc94a2f);
  const line=(x,z,r)=>ring(court,cream,r,.026,x,.127,z).rotation.x=Math.PI/2;
  line(-2.77,.368,.88);line(1.67,.754,.922);
  both(k=>stripe(1.67+k*.947,.125,.51,.043,2.74));
  stripe(1.67,.132,.753,1.91,.047);
  stripe(-2.77,.11,.413,.053,3);
  // A small cheering section behind the left baseline.
  const cheers=[];
  for(let row=0;row<3;row++){
    const y=row*.347+.229,z=-1.331-row*.385;
    box(court,ink,4.22,y+.13,.404,-1.69,y/2,z);
    box(court,0x35637e,4.23,.113,.432,-1.69,y+.083,z);
    for(let i=0;i<9;i++){
      const x=-3.48+i*.443;
      const fan=group(court,x,y+.093,z);
      const jersey=[0x177cab,cream,red,amber,0x214270][(i+row*3)%5],skin=[0xd38445,0x8e4c2d,0xf1b37c][(i+row)%3];
      cyl(fan,jersey,.125,.161,.231,0,.135,0,12);
      ball(fan,skin,.122,0,.334,0);
      if((i+row)%3)cyl(fan,(i%2)?ink:jersey,.081,.133,.081,0,.425,0,14);
      if((i+row*2)%4===0)both(k=>rod(fan,skin,.036,[k*.107,.192,0],[k*.18,.437,.069]));
      cheers.push({fan,y:y+.093});
    }
  }
  // The clock hand advances one detent after the net reacts.
  const board=group(court,-1.82,2.38,-1.961);
  both(k=>rod(board,ink,.051,[k*.81,-1.29,0],[k*.81,.176,0]));
  box(board,ink,2.96,1.085,.264,0,0,0,.094);
  box(board,0x285575,2.79,.928,.148,0,0,.133,.068);
  const yellow=lamp(0xffae32);
  cyl(board,ink,.385,.385,.1,0,0,.221).rotation.x=Math.PI/2;
  ring(board,cream,.375,.035,0,0,.278);
  const hand=group(board,0,0,.28);
  box(hand,amber,.047,.331,.051,0,.108,0);
  ball(board,cream,.066,0,0,.307);
  // The counter flips when the ball clears the net. The left bank tracks
  // successful shots. The unopposed side stays at zero on a practice court.
  const flaps=[],lamps=[],masks=[119,36,93,109,46,107,123,37,127,111];
  const digit=(x,place,active)=>{
    const pivot=group(board,x,.109,.252);
    box(pivot,0x8e291d,.271,.471,.078,0,0,0,.019);
    const segments=[];
    for(let i=0;i<7;i++){
      const cross=i%3===0;
      const dx=cross?0:(i%3===1?-.079:.079);
      const dy=cross?.175-i*.175/3:i<3?.09:-.09;
      segments.push(box(pivot,cream,cross?.163:.039,cross?.042:.155,.023,dx,dy,.052,.006));
    }
    flaps.push({pivot,place,segments,active});
  };
  both(k=>{
    box(board,ink,.913,.551,.046,k*.944,.105,.228);
    for(let i=0;i<3;i++)digit(k*.944+.283*(i-1),10**(2-i),k<0);
    for(let i=0;i<4;i++)lamps.push(ball(board,yellow,.061,k*(.62+.212*i),-.295,.233));
  });
  const unlit=mat(0x663c28);
  const assembly=group(court,1.67,0,-1.559);
  box(assembly,ink,1.21,.28,.981,0,.173,0);
  box(assembly,0x234e77,.512,1.48,.486,0,.963,0);
  both(k=>rod(assembly,ink,.084,[.141*k,1.08,0],[k*.41,2.59,.393]));
  box(assembly,ink,2.107,1.342,.145,0,2.849,.431);
  box(assembly,cream,1.934,1.16,.057,0,2.841,.518);
  box(assembly,red,.987,.713,.048,0,2.68,.569);
  box(assembly,cream,.863,.591,.044,0,2.68,.599);
  const hoop=group(court,1.67,2.408,-.311);
  box(hoop,red,.323,.141,.225,0,-.017,-.56);
  ring(hoop,0xf24d1a,.492,.051,0,0,0).rotation.x=Math.PI/2;
  const net=group(hoop);
  for(let i=0;i<10;i++){
    const a=i*Math.PI*.2;
    both(k=>{
      const b=a+.311*k;
      rod(net,cream,.017,[.469*Math.sin(a),-.017,.469*Math.cos(a)],[.34*Math.sin(b),-.567,.34*Math.cos(b)]);
    });
  }
  ring(net,cream,.34,.021,0,-.567,0).rotation.x=Math.PI/2;
  const radius=.311, floor=radius+.131;
  const orange=group(court,-1.47,floor,.73);
  ball(orange,mat(0xf3661a,{roughness:.84}),radius,0,0,0);
  ring(orange,0x321f1c,radius,.016,0,0,0);
  ring(orange,0x321f1c,radius,.016,0,0,0).rotation.x=Math.PI/2;
  both(k=>{
    const pts=Array.from({length:25},(_,i)=>{
      const a=i*Math.PI/12, x=k*radius*(.45-.24*Math.cos(2*a)), h=Math.sqrt(radius*radius-x*x);
      return [x,Math.sin(a)*h,Math.cos(a)*h];
    });
    pipe(orange,0x321f1c,.014,pts);
  });
  const positions=[-2.42,-.731,2.89,-1.613,.122];
  const arc=(n)=>4*n*(1-n);
  return (score,t,beat)=>{
    const x0=cycle(Math.max(score-1,0),positions),x1=cycle(score,positions);
    const n=clamp(beat/.696);
    const flight=clamp(n/.762);
    const run=clamp((beat-.696)/.304);
    const bounce=run<.58?.61*arc(run/.58):.156*arc((run-.58)/.42);
    const x=THREE.MathUtils.lerp(x0,1.67,flight)+(x1-1.67)*run;
    orange.position.set(x,floor+2.93*arc(n)+bounce,.846-1.157*flight+1.157*run);
    orange.rotation.set(.247+beat*2*Math.PI,.29,-x/radius);
    const impact=pulse((beat-.671)/.05)+.58*pulse((beat-.852)/.044);
    orange.scale.set(1+.048*impact,1-.096*impact,1+.048*impact);
    net.scale.y=1+.326*pulse((beat-.536)/.121)-.084*pulse((beat-.658)/.115);
    net.rotation.z=.095*pulse((beat-.625)/.29)*Math.sin(37*beat);
    hand.rotation.z=-Math.PI/6*(Math.max(0,score-1)+(score?ease((beat-.572)/.213):0));
    flaps.forEach(({pivot,place,segments,active})=>{
      const contact=ease((beat-.617)/.228);
      const previous=Math.max(0,score-1);
      const now=active?Math.floor(score/place):0, before=active?Math.floor(previous/place):0;
      const mask=masks[(contact<.5?before:now)%10];
      pivot.rotation.x=now===before?0:(contact<.5?contact:contact-1)*Math.PI;
      segments.forEach((m,i)=>{m.visible=!!(mask&(1<<i));});
    });
    lamps.forEach((bulb,i)=>{
      const chase=(beat-.568)*15-i%4;
      bulb.material=beat===1||beat<.568||chase<0||chase>1.06?yellow:unlit;
    });
    cheers.forEach(({fan,y},i)=>{
      const jump=pulse((beat-.546-i%3*.026)/.26);
      fan.position.y=y+jump*(.105+.047*(i%4));
      fan.rotation.z=.14*jump*Math.cos(i);
    });
  };
}

export function airports({root,kit}){
  const {box,group,cyl,rod,ball,mesh,mat,ring}=kit;
  const {profile,plinth,oval,lamp,cloud}=tools(kit);
  const field=group(root);field.rotation.y=.153;
  plinth(field,8.61,4.52,0x719858,0xf9ae3a);
  box(field,0x485968,8.53,.089,2.41,0,.029,.942);
  box(field,0xabbcbe,8.36,.054,1.64,0,.032,-1.068);
  for(const z of [-.02,1.89])box(field,cream,8.4,.009,.056,0,.078,z,.004);
  const dashes=Array.from({length:11},()=>box(field,cream,.414,.021,.09,0,.076,.88,.003));
  for(let i=0;i<4;i++)both(k=>box(field,cream,.638,.016,.093,k*3.67,.08,.19+i*.188,.002));
  const bulbs=Array.from({length:15},(_,i)=>ball(field,amber,.052,-3.99+.571*i,.093,2.031));
  const tower=group(field,-2.948,.058,-1.084);
  cyl(tower,ink,.431,.501,.201,0,.106,0);
  cyl(tower,cream,.306,.392,1.964,0,1.136,0,12);
  for(let i=0;i<5;i++)box(tower,steel,.094,.153,.047,0,.478+i*.292,.388-.013*i);
  cyl(tower,ink,.74,.305,.298,0,2.212,0,12);
  cyl(tower,amber,.79,.79,.087,0,2.386,0,12);
  cyl(tower,mat(0x247386,{roughness:.26}),.759,.586,.54,0,2.696,0,12);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,x=Math.sin(a),z=Math.cos(a);
    rod(tower,ink,.026,[.597*x,2.431,.597*z],[.761*x,2.957,.761*z]);
  }
  cyl(tower,ink,.572,.841,.159,0,2.996,0,12);
  cyl(tower,cream,.342,.467,.16,0,3.126,0,12);
  cyl(tower,ink,.039,.039,.204,0,3.278,0);
  const radar=group(tower,0,3.411,0);
  box(radar,red,.68,.16,.092,0,0,0);
  box(radar,cream,.24,.177,.107,0,0,0);
  const terminal=group(field,.99,.064,-1.496);
  box(terminal,ink,5.42,.87,1.02,0,.43,0);
  box(terminal,0x36879a,5.38,.57,1.077,0,.491,0);
  for(let i=-8;i<=8;i++)box(terminal,0xcedac9,.06,.77,.079,i*.317,.473,.55);
  box(terminal,cream,5.53,.126,1.21,0,.858,0);
  for(let i=-2;i<=2;i++){
    const x=1.08*i;
    const roof=cyl(terminal,cream,.542,.542,1.19,x,.867,-.01,22);
    roof.rotation.x=Math.PI/2;roof.scale.z=.52;
    const glass=cyl(terminal,0x326474,.452,.452,1.21,x,.866,-.007,22);
    glass.rotation.x=Math.PI/2;glass.scale.z=.47;
  }
  cloud(field,-.719,2.965,-1.72,.863);
  cloud(field,2.661,2.911,-1.42,1.093);

  // A revolved fuselage with swept lifting surfaces and folding landing gear.
  const jet=group(field,.76,.757,.882);
  const hull=[[-2.082,.021],[-1.922,.086],[-1.473,.208],[-1.105,.283],[-.731,.301],[1.293,.301],[1.585,.272],[1.799,.196],[1.936,.098],[1.978,.003]];
  mesh(jet,new THREE.LatheGeometry(hull.map(([x,r])=>new THREE.Vector2(r,x)),36),cream).rotation.z=-Math.PI/2;
  both(k=>{
    const side=group(jet);side.scale.z=k;
    for(let i=0;i<14;i++){
      const x=-.981+i*.178;
      oval(side,ink,x,.081,x<-.74?.276:.291,.045,.057,.023);
    }
    const stripe=box(side,red,2.301,.053,.031,.155,-.039,.292,.014);
    stripe.rotation.x=.11;
    const flightDeck=oval(side,ink,1.611,.124,.176,.169,.085,.071);flightDeck.rotation.y=.41;
    const wing=profile(side,0xdbe2dc,[[.541,.18],[-.427,1.661],[-.723,1.824],[-.821,1.737],[-.429,.17]],.07,-.044);
    wing.rotation.x=Math.PI/2;wing.position.y=-.151;wing.position.z=0;
    profile(side,red,[[-.831,-.111],[-.715,-.106],[-.643,-.037],[-.716,.124],[-.859,.132]],.045,1.748);
    const stabilizer=profile(side,0xd6dcd9,[[-1.308,0],[-1.758,.701],[-1.975,.696],[-1.811,0]],.051,0);
    stabilizer.rotation.x=Math.PI/2;stabilizer.position.y=.052;
    const engine=group(side,.239,-.267,.699);
    box(engine,steel,.36,.211,.076,-.138,.108,0);
    cyl(engine,red,.178,.156,.551,0,0,0).rotation.z=-Math.PI/2;
    cyl(engine,ink,.153,.153,.028,.279,0,0).rotation.z=Math.PI/2;
    ring(engine,cream,.165,.026,.273,0,0).rotation.y=Math.PI/2;
    ball(engine,steel,.058,.304,0,0);
  });
  profile(jet,red,[[-1.936,.05],[-2.116,.822],[-1.831,.822],[-1.217,.163]],.074,0);
  profile(jet,amber,[[-2.012,.44],[-2.049,.588],[-1.679,.639],[-1.574,.503]],.083,0);
  const bogies=[[1.19,0],[-.466,.287],[-.466,-.287]].map(([x,z])=>{
    const hinge=group(jet,x,-.181,z);
    rod(hinge,steel,.039,[0,0,0],[0,-.401,0]);
    const tire=group(hinge,0,-.402,0);
    cyl(tire,ink,.101,.101,.116,0,0,0,16).rotation.x=Math.PI/2;
    cyl(tire,steel,.055,.055,.126,0,0,0,14).rotation.x=Math.PI/2;
    box(tire,cream,.027,.081,.022,0,0,.062,.006);
    return {hinge,tire,z};
  });
  const glow=lamp(0xffed97),standby=bulbs[0].material;
  // Keep the aircraft at a fixed point in the finder. Only the runway advances
  // through the frame, so descent never sends a right-facing jet backwards.
  const climbs=[0,.446,1.33,1.72,1.32,.383],attitudes=[0,.171,.237,.039,-.037,.039];
  return (score,t,beat)=>{
    const landing=score>0&&score%6===0;
    const lift=landing?clamp(beat/.73):beat;
    const h=track(score,lift,climbs),flying=ease(h/.424);
    const compression=landing ? .046*pulse((beat-.73)/.2) : 0;
    const roll=ease(beat);
    jet.position.y=.757+h-compression+flying*.027*Math.sin(2.47*t);
    jet.rotation.set(.083*flying*Math.sin(2.147*t),-.083,track(score,lift,attitudes));
    const fold=ease((h-.491)/.581);
    bogies.forEach(({hinge,tire,z},i)=>{
      hinge.rotation.z=(i?1:-1)*fold*Math.PI/2;
      hinge.position.set(hinge.position.x,-.181+compression+fold*.137,z*(1-.62*fold));
      tire.rotation.z=-Math.PI*10*roll;
    });
    radar.rotation.y=t*1.411+roll*Math.PI*2;
    dashes.forEach((m,i)=>{
      const n=i-roll*4;
      m.position.x=((n+11)%11-5)*.787;
      m.scale.x=clamp((4.127-Math.abs(m.position.x))/.212);
    });
    bulbs.forEach((m,i)=>{
      m.material=((beat>0&&beat<1&&Math.abs(i-14*roll)<1.42)||i===(beat<.5?Math.max(0,score-1):score)%15)?glow:standby;
    });
  };
}
