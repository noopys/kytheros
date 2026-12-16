// Mechanical miniatures. All hinge, axle and impact positions are in local space.
const tau=Math.PI*2;
function ease(t){t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);}
const brass=0xe8ae4c, ink=0x12334a, clay=0xab4829, ivory=0xffefc9, walnut=0x632c20;
function plinth(root,{box},w,d,color){
  box(root,walnut,w-.2,.26,d-.2,0,-.21,0,.12);
  box(root,brass,w,.09,d,0,-.12,0,.045);
  box(root,color,w,.17,d,0,-.035,0,.075);
}
function frontDisc(kit,p,color,r,h,x,y,z){
  const o=kit.cyl(p,color,r,r,h,x,y,z,60);
  o.rotation.x=Math.PI/2;return o;
}

// A mechanical tape reader. The printed plot, knurled drum and hand
// all move by the same tape length as the bolt wheel unlocks or locks.
function ticker(root,kit,T,gold,steel){
  const {group,cyl,mesh,mat,box,ball,ring}=kit;
  const unit=group(root,2.84,.062,-.65);
  unit.rotation.y=.078;
  cyl(unit,walnut,.832,.921,.218,0,.11,0);
  cyl(unit,gold,.828,.846,.092,0,.254,0);
  cyl(unit,steel,.776,.78,.232,0,.411,0);
  box(unit,steel,1.627,1.026,1.093,0,.978,0,.119);
  box(unit,gold,1.601,.865,.116,0,.983,.534,.054);
  box(unit,ink,1.492,.756,.072,0,.983,.587,.036);
  const {map,ctx:c}=picture(T,768,112);
  c.fillStyle='#092932';c.fillRect(0,0,768,112);
  for(let i=0;i<32;i++)line(c,'#174851',2,24*i,0,24*i,112);
  const values=[65,80,57,74,24,43,20,54,39,58,26,19,49,34,67,81,52,69,64,30,46,25,57,22,36,58,43,53,22,38,65,42];
  c.lineCap='round';
  values.forEach((v,i)=>{
    const next=values[(i+1)%32];
    line(c,next<v?'#6bfbb5':'#ff995b',7,i*24,v,(i+1)*24,next);
    if(i%4===0)polygon(c,'#ffd78d',i*24,102,i*24+12,85,i*24+24,102);
  });
  map.wrapS=T.RepeatWrapping;map.repeat.x=.313;
  const chart=mesh(unit,new T.PlaneGeometry(1.413,.694),new T.MeshBasicMaterial({map,toneMapped:false}),0,.985,.633);
  chart.castShadow=chart.receiveShadow=false;
  cyl(unit,gold,.791,.771,.089,0,1.523,0);
  for(const side of [-1,1]){
    cyl(unit,gold,.058,.078,.742,.546*side,1.889,0);
    frontDisc(kit,unit,gold,.091,.075,.546*side,1.884,.023);
  }
  const drum=group(unit,0,1.894,0);
  cyl(drum,ivory,.282,.282,1.024,0,0,0).rotation.z=Math.PI/2;
  for(let i=0;i<14;i++){
    const row=group(drum);row.rotation.x=i*tau/14;
    box(row,ink,i%3?.44:.72,.037,.015,-.103,0,.281,.004);
    box(row,clay,.127,.059,.015,.392,0,.281,.004);
  }
  for(const x of [-.49,.49])cyl(drum,gold,.316,.316,.072,x,0,0).rotation.z=Math.PI/2;
  const bell=mesh(unit,new T.SphereGeometry(.813,44,18,0,tau,0,Math.PI/2),
    new T.MeshStandardMaterial({color:0x8fc5d3,transparent:true,opacity:.192,metalness:.28,roughness:.2,depthWrite:false}),0,1.75,0);
  bell.castShadow=false;
  ring(unit,gold,.809,.037,0,1.739,0).rotation.x=Math.PI/2;
  ball(unit,gold,.114,0,2.583,0);
  return turns=>{drum.rotation.x=turns*tau*.714;map.offset.x=turns*.214;};
}

export function money({root,kit,T}){
  const {box,mat,cyl,group,ring,ball,rod}=kit;
  const gold=mat(0xffb32e,{roughness:.27,metalness:.73});
  const steel=mat(0x385163,{roughness:.32,metalness:.55});
  const chrome=mat(0xa8c0c7,{metalness:.65,roughness:.25});
  const lining=0x144742;
  root.rotation.y=.18;
  plinth(root,kit,8,3.88,lining);
  const advanceTape=ticker(root,kit,T,gold,steel);
  // Recessed compartment with a clearance channel for the locking dogs.
  const vault=group(root,-.07,.06,-.38);
  box(vault,ink,3.9,3.36,.28,0,1.68,-.78,.1);
  for(const d of [-1,1]){
    box(vault,steel,.34,3.36,1.85,1.79*d,1.68,0,.1);
    box(vault,steel,3.44,.28,1.85,0,1.68+1.54*d,0,.065);
    box(vault,gold,.038,3.04,.024,1.8*d,1.68,.93);
    for(let i=0;i<3;i++)box(vault,chrome,.27,.11,.08,d*1.59,.72+i*.97,.79);
    for(const y of [.18,3.18])frontDisc(kit,vault,gold,.08,.065,d*1.78,y,.94);
  }
  // Beveled ingots carry a struck crown on the front face and a mint
  // mark on top. Keep the two surfaces independent of the scene light.
  const {map,ctx:c}=picture(T,256,80);
  c.fillStyle='#ffc03a';c.fillRect(0,0,256,80);
  const stamp='#995722';
  polygon(c,stamp,82,15,110,32,128,9,146,32,174,15,164,52,92,52);
  c.fillStyle=stamp;c.fillRect(91,59,73,7);
  for(const x of [14,187])for(const y of [28,44])c.fillRect(x,y,52,7);
  const struck=mat(0xffffff,{map,metalness:.46,roughness:.32});
  function bullion(parent,x,y,z){
    box(parent,gold,.838,.249,.592,x,y,z,.049);
    box(parent,brass,.371,.011,.18,x,y+.128,z,.005);
    kit.mesh(parent,new T.PlaneGeometry(.741,.184),struck,x,y,z+.298);
  }
  box(vault,0x522c2a,3.34,.11,1.5,0,1.66,.02);
  for(const y of [.415,1.85])for(let i=0;i<4;i++)
    for(let j=0;j<3;j++)bullion(vault,(j-1)*.95,y+i*.268,.31);
  const door=group(vault,-1.64,1.68,1.035);
  box(door,steel,3.28,2.87,.34,1.64,0,0,.11);
  box(door,ink,3.02,2.62,.12,1.64,0,.16,.08);
  const bolts=[];
  for(const d of [-1,1]){
    cyl(door,chrome,.138,.138,.57,0,d*1.05,0);
    if(d===1)for(let i=0;i<3;i++)bolts.push(box(door,chrome,.34,.09,.16,3.26,i*.97-.97,0));
    for(const side of [-1,1])frontDisc(kit,door,gold,.067,.03,1.64+d*1.36,side*1.16,.23);
  }
  const hub=group(door,1.64,0,.3);
  frontDisc(kit,hub,steel,1.13,.13,0,0,0);
  ring(hub,gold,1.07,.043,0,0,.085);
  for(let i=0;i<36;i++){
    const a=tau*i/36;
    box(hub,ivory,.032,i%3?.07:.15,.014,.949*Math.sin(a),.949*Math.cos(a),.08).rotation.z=-a;
  }
  const wheel=group(hub,0,0,.22);
  ring(wheel,chrome,.72,.084,0,0,0);
  for(let i=0;i<6;i++){
    const a=tau*i/6,x=.72*Math.sin(a),y=.72*Math.cos(a);
    rod(wheel,gold,.069,[0,0,0],[x,y,0]);ball(wheel,gold,.095,x,y,0);
  }
  frontDisc(kit,wheel,gold,.228,.28,0,0,0);
  frontDisc(kit,wheel,ink,.145,.05,0,0,.15);
  // A little green banker's lamp on the left, and coin stacks on the right.
  cyl(root,gold,.37,.47,.14,-2.86,.14,-.95);
  rod(root,gold,.052,[-2.86,.2,-.95],[-2.86,1.98,-.95]);
  box(root,0x168760,1.22,.54,.87,-2.86,2,-.95,.24);
  box(root,0xffe69e,1.02,.072,.68,-2.86,1.74,-.95);
  rod(root,gold,.018,[-2.4,1.8,-.69],[-2.4,1.24,-.69]);
  ball(root,gold,.056,-2.4,1.24,-.69);
  const lamp=new T.PointLight(0xffaf45,2.03,2.67);
  lamp.position.set(-2.86,1.53,-.95);root.add(lamp);
  const piles=[[3.437,.364,4],[3.165,1.299,3],[2.365,.75,3],[-3.089,.829,4]];
  const coins=piles.map(([x,z,n])=>{
    for(let j=0;j<n;j++)cyl(root,j%2?gold:brass,.41,.41,.105,x+.036*Math.sin(j*3),.11+.114*j,z,32);
    const coin=group(root,x,0,z);
    cyl(coin,gold,.41,.41,.115,0,0,0);
    ring(coin,0xffdf75,.335,.02,0,.055,0).rotation.x=Math.PI/2;
    return {coin,base:.11+.114*n};
  });
  return (score,t,b)=>{
    const opening=score%2;
    advanceTape(score-(score?1-ease((b-.105)/.76):0));
    const angle=(score?opening?ease((b-.33)/.53):1-ease((b-.04)/.53):0);
    door.rotation.y=-1.52*angle;
    wheel.rotation.z=-2.65*(score?opening?ease(b/.24):1-ease((b-.72)/.27):0);
    const lock=score?opening?ease((b-.21)/.11):1-ease((b-.57)/.13):0;
    bolts.forEach(o=>o.position.x=3.26-lock*.27);
    coins.forEach(({coin,base},i)=>{
      const u=i===score%4&&score?Math.min(1,b*1.45):1;
      const jump=u<.78?Math.sin(Math.PI*u/.78):.085*Math.sin(Math.PI*(u-.78)/.22);
      coin.position.y=base+1.14*jump;
      coin.rotation.z=tau*ease(u/.78);
    });
  };
}

export function geography({root,kit,T}){
  const {box,cyl,ring,group,mat,ball,rod}=kit;
  const gold=mat(brass,{metalness:.58,roughness:.32});
  const brassPin=mat(0xf77835,{roughness:.37});
  // Hand-drawn equirectangular atlas, centered on the Americas. Longitude wraps at the Pacific.
  const c=document.createElement('canvas');c.width=1536;c.height=768;
  const ctx=c.getContext('2d');ctx.scale(c.width/360,c.height/180);ctx.translate(180,90);
  ctx.fillStyle='#17758a';ctx.fillRect(-180,-90,360,180);
  ctx.lineWidth=.33;ctx.strokeStyle='#67b5af';
  for(let a=-180;a<180;a+=15){ctx.beginPath();ctx.moveTo(a,-90);ctx.lineTo(a,90);ctx.moveTo(-180,a);ctx.lineTo(180,a);ctx.stroke();}
  const continents=[
    [[-168,65],[-162,70],[-145,70],[-130,69],[-122,70],[-115,68],[-102,69],[-95,71],[-89,67],[-82,69],[-78,62],[-91,63],[-94,58],[-83,54],[-80,51],[-76,58],[-74,62],[-65,59],[-58,54],[-56,50],[-64,49],[-60,45],[-68,45],[-71,42],[-74,40],[-76,35],[-81,31],[-80,26],[-82,25],[-85,30],[-91,29],[-97,26],[-96,20],[-92,19],[-90,22],[-87,21],[-88,17],[-83,15],[-83,10],[-78,9],[-80,7],[-85,10],[-91,14],[-100,17],[-105,21],[-110,28],[-114,31],[-110,23],[-116,29],[-119,35],[-124,40],[-124,48],[-130,52],[-135,58],[-149,61],[-160,56],[-165,58],[-161,62]],
    [[-81,22],[-76,21],[-74,20],[-79,20],[-85,22]],[[-74,19],[-69,20],[-68,18],[-74,18]],
    [[-80,8],[-74,12],[-65,10],[-60,8],[-50,0],[-45,-2],[-35,-6],[-40,-18],[-45,-24],[-53,-30],[-58,-35],[-62,-42],[-68,-55],[-74,-51],[-75,-39],[-71,-29],[-70,-19],[-78,-12],[-81,-4]],
    [[-72,77],[-58,82],[-22,82],[-17,73],[-37,65],[-44,60],[-54,64],[-58,74]],
    [[-17,15],[-8,31],[9,37],[28,32],[34,29],[45,12],[51,11],[43,-2],[39,-17],[28,-34],[18,-35],[11,-12],[7,4],[-9,5]],
    [[-9,36],[-10,44],[6,52],[6,61],[25,71],[43,68],[61,73],[93,73],[146,69],[174,67],[147,49],[122,35],[109,22],[104,4],[89,22],[77,7],[66,25],[54,27],[49,16],[36,30],[29,41],[15,45],[9,41],[4,43]],
    [[113,-22],[134,-12],[151,-20],[152,-34],[135,-36],[115,-33]]
  ];
  for(const points of continents){
    ctx.beginPath();points.forEach(([x,y])=>ctx.lineTo(x,-y));ctx.closePath();
    ctx.strokeStyle='#ffebbc';ctx.lineWidth=1.42;ctx.stroke();ctx.fillStyle='#8fa84a';ctx.fill();
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const pose=group(root);pose.rotation.y=.46;
  cyl(pose,walnut,2.27,2.44,.29,0,-.12,0,72);
  cyl(pose,gold,2.18,2.26,.08,0,.06,0,72);
  cyl(pose,ink,1.87,2.16,.15,0,.17,0,72);
  cyl(pose,gold,.37,1.06,.35,0,.39,0);
  const axis=group(pose,0,2.07,0);axis.rotation.z=-.34;
  const earth=ball(axis,mat(0xffffff,{map,roughness:.48}),1.48,0,0,0);
  ring(axis,gold,1.68,.048,0,0,0);
  for(const sign of [-1,1])cyl(axis,gold,.11,.11,.29,0,sign*1.645,0);
  const orbit=group(axis);orbit.rotation.z=.09;
  const plane=group(orbit,0,.37,2.87);
  ball(plane,brassPin,.15,0,0,0).scale.set(4,.93,1);
  box(plane,ivory,.22,.07,1.29,0,0,0);
  box(plane,brassPin,.2,.04,.57,-.44,.07,0);
  box(plane,clay,.17,.21,.06,-.45,.14,0).rotation.z=.3;
  for(let i=0;i<6;i++)ball(orbit,ivory,.053-i*.005,-.72-i*.19,.36,2.79-i*.063);
  for(const k of [-1,1]){
    cyl(pose,walnut,.71,.77,.17,k*3.09,.03,0,32);
    cyl(pose,gold,.69,.69,.12,k*3.09,.17,0);
    if(k===1){
      cyl(pose,ivory,.6,.6,.12,3.09,.27,0);
      for(let i=0;i<12;i++)box(pose,ink,.022,.025,.1,3.09+.5*Math.sin(i*tau/12),.34,.5*Math.cos(i*tau/12)).rotation.y=i*tau/12;
    }else{
      rod(pose,walnut,.065,[-3.09,.22,0],[-3.09,1.52,0]);
      box(pose,clay,.87,.51,.05,-2.69,1.23,0);
      ball(pose,gold,.108,-3.09,1.57,0);
    }
  }
  const needle=group(pose,3.09,.36,0);
  for(const k of [-1,1])rod(needle,k===1?clay:ink,.063,[0,0,0],[0,0,.45*k]);
  return (score,t,b)=>{
    const pos=score-(score?1-ease(b):0);
    earth.rotation.y=.17+Math.sin(t*.33)*.075+Math.sin(pos*1.1)*.46;
    orbit.rotation.y=-1.12+pos*.56+Math.sin(t*.47)*.12;
    plane.rotation.x=Math.sin(b*tau)*.44;
    needle.rotation.y=pos*1.43+.26*Math.sin(b*13)*(1-b);
  };
}

// A miniature hand-painted short. The boat runs downwind past a lighthouse.
// Drive the projection and both reels from the same advance so a restored
// frame is the one the viewer saw when the projector came to rest.
function picture(T,w,h) {
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return {map,ctx:canvas.getContext('2d')};
}
function polygon(c,fill,...pts){
  c.fillStyle=fill;c.beginPath();
  for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
  c.closePath();c.fill();
}
function oval(c,fill,x,y,w,h,angle=0) {
  c.fillStyle=fill;c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);c.fill();
}
function line(c,color,width,...pts){
  c.beginPath();c.strokeStyle=color;c.lineWidth=width;
  for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
  c.stroke();
}
function shortFilm(T){
  const {map,ctx:c}=picture(T,384,252);
  const sky=c.createLinearGradient(0,0,0,174);
  sky.addColorStop(0,'#304881');sky.addColorStop(.47,'#ef7d64');sky.addColorStop(1,'#ffca68');
  const water=c.createLinearGradient(0,153,0,252);
  water.addColorStop(0,'#408d9a');water.addColorStop(1,'#133154');
  const navy='#142444',white='#fff5c2';
  let last=-1;
  return {map,run(s){
    if(s===last)return;
    last=s;
    const t=s*1.48,x=134+59*Math.sin(t-.61),y=202+4*Math.sin(t*4);
    c.fillStyle=sky;c.fillRect(0,0,384,168);
    oval(c,'#ffe696',89,85,51,51);
    for(let i=0;i<3;i++){
      const bx=45+i*35+16*Math.cos(t*.83),by=46+i*13,flap=6*Math.sin(t*9+i);
      line(c,navy,3,bx-10,by-flap,bx,by+3,bx+10,by-flap);
    }
    polygon(c,'#8c5971',0,136,35,116,81,133,115,118,182,150,255,114,349,143,384,132,384,160,0,160);
    polygon(c,navy,233,155,266,131,318,122,384,109,384,161);
    polygon(c,white,273,139,292,63,311,63,327,139);
    polygon(c,'#bc3526',280,110,285,91,317,91,321,110);
    c.fillStyle=navy;c.fillRect(281,57,42,12);c.fillRect(288,32,28,28);
    polygon(c,navy,277,35,302,13,326,35);
    const sweep=27*Math.sin(t);
    polygon(c,'rgba(255,245,186,.52)',293,40,120,44+sweep,126,23+sweep,293,52);
    c.fillStyle=white;c.fillRect(293,37,18,15);
    c.fillStyle=water;c.fillRect(0,154,384,98);
    for(let i=0;i<38;i++){
      const h=161+i*47%89;
      line(c,i%3?'#72b6b1':'#f5c377',3,(i*77+t*20)%415-29,h,(i*77+t*20)%415+4,h);
    }
    c.save();c.translate(x,y);c.rotate(Math.sin(t*4)*.083);
    line(c,'#a7dfd4',4,-72,8,-33,8,7,11,51,9);
    line(c,navy,6,0,-120,0,-4);
    polygon(c,white,-6,-108,-6,-22,-50,-18);
    polygon(c,'#ffedaf',6,-97,62,-23,7,-18);
    polygon(c,'#ef492e',6,-65,30,-65,45,-46,6,-44);
    polygon(c,'#ed352b',-2,-119,-33,-111,-2,-103);
    polygon(c,navy,-62,-15,71,-15,49,7,-49,7);
    line(c,'#ec552f',7,-55,-10,60,-10);
    c.restore();
    map.needsUpdate=true;
  }};
}
export function cinema({root,kit,T}){
  const {box,group,mat,cyl,ring,ball,rod,mesh}=kit;
  const velvet=mat(0x8e1324,{roughness:.94}), chrome=mat(0xf3b960,{metalness:.61,roughness:.22});
  const enamel=mat(0x1b3041,{roughness:.34,metalness:.43});
  plinth(root,kit,8.46,4.1,0x771925);
  root.rotation.y=.23;
  const projector=group(root,-2.05,.06,.14);
  // Aim the projector at the film plane, with the booth turned out towards
  // the spectator. The beam is a frustum that meets all four screen corners.
  const sx=2.32,sz=-.83;
  projector.rotation.y=Math.atan2(projector.position.z-sz,sx-projector.position.x);
  box(projector,enamel,2.9,.24,1.55,0,.144,0,.11);
  box(projector,chrome,2.69,.072,1.4,0,.3,0);
  box(projector,enamel,2.42,1.44,1.22,0,1.06,0,.17);
  box(projector,ink,2.22,1.17,.055,0,1.06,.62);
  for(let i=0;i<6;i++)box(projector,chrome,.064,.47,.06,-.85+i*.129,1,.665);
  for(let i=0;i<2;i++)frontDisc(kit,projector,i?0xdf3822:chrome,.137,.11,.51+i*.33,.77,.659);
  const reels=[];
  for(const k of [-1,1]){
    const x=k*1.014;
    rod(projector,chrome,.116,[x,.99,0],[x,2.54,0]);
    const reel=group(projector,x,2.54,0);
    frontDisc(kit,reel,enamel,.943,.35,0,0,0);
    for(const side of [-1,1]){
      frontDisc(kit,reel,chrome,.924,.046,0,0,.197*side);
      ring(reel,enamel,.89,.039,0,0,.216*side);
      for(let i=0;i<6;i++){
        const a=i*tau/6;
        frontDisc(kit,reel,ink,.207,.025,.55*Math.cos(a),.55*Math.sin(a),.226*side);
      }
    }
    frontDisc(kit,reel,ink,.166,.58,0,0,0);
    frontDisc(kit,reel,chrome,.074,.6,0,0,0);
    frontDisc(kit,reel,clay,.071,.042,0,.822,.24);
    reels.push(reel);
  }
  for(const side of [-1,1]){
    const pin=group(projector,.198*side,1.632,.158);
    frontDisc(kit,pin,chrome,.124,.12,0,0,0);
    rod(projector,walnut,.031,[.117*side,2.52,.17],[.303*side,1.67,.17]);
  }
  for(const [x,r,c] of [[1.3,.29,enamel],[1.53,.36,chrome],[1.68,.45,enamel],[1.83,.484,chrome],[1.91,.4,ivory]]){
    cyl(projector,c,r,r,.19,x,1.265,0).rotation.z=Math.PI/2;
  }
  const screen=group(root,sx,1.68,sz);
  screen.rotation.y=-.418;
  box(screen,walnut,3.65,2.92,.22,0,-.14,-.17,.11);
  box(screen,ink,3.45,2.59,.095,0,.04,-.045,.03);
  const film=shortFilm(T);
  const projection=mesh(screen,new T.PlaneGeometry(3.12,2.18),new T.MeshBasicMaterial({map:film.map,toneMapped:false}),0,.066,.024);
  projection.castShadow=projection.receiveShadow=false;
  for(const side of [-1,1])for(let j=0;j<3;j++){
    const dx=side*(1.612+j*.132);
    cyl(screen,j%2?0xbe202b:velvet,.139,.136,3.04,dx,-.108,.086);
    cyl(screen,chrome,.15,.148,.092,dx,-.28,.086);
  }
  box(screen,chrome,4.114,.159,.418,0,1.472,.04);
  box(screen,velvet,3.99,.196,.344,0,1.324,.07,.082);
  for(const side of [-1,1])ball(screen,chrome,.115,side*2.067,1.464,.04);
  const beamPoints=[];
  projector.updateMatrix();screen.updateMatrix();
  for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]]){
    const lens=new T.Vector3(2.02,1.27+y*.17,x*.17).applyMatrix4(projector.matrix);
    const corner=new T.Vector3(x*1.54,.066+y*1.04,.062).applyMatrix4(screen.matrix);
    beamPoints.push(lens,corner);
  }
  const beamGeo=new T.BufferGeometry().setFromPoints(beamPoints);
  beamGeo.setIndex([0,1,2,1,2,3,2,3,4,3,4,5,4,5,6,5,6,7,6,7,8,7,8,9]);
  const beam=mesh(root,beamGeo,new T.MeshBasicMaterial({color:0xffd589,transparent:true,opacity:.14,depthWrite:false,side:T.DoubleSide}));
  beam.castShadow=beam.receiveShadow=false;
  // Upholstered seats on a curved rail. Someone left a striped popcorn tub.
  for(let i=0;i<6;i++){
    const s=group(root,-2.655+i*1.07,.059,1.39+.055*Math.sin(i*.62));
    s.rotation.y=Math.atan2(sx-s.position.x,sz-s.position.z);
    s.scale.set(.903,.976,.89);
    box(s,velvet,.847,.24,.67,0,.24,0,.106);
    box(s,0xc62d32,.857,.728,.283,0,.455,-.29,.14);
    for(const side of [-1,1])box(s,walnut,.104,.45,.67,.42*side,.21,0,.044);
    if(i===5){
      const holder=group(s,-.573,.159,.064);
      box(holder,walnut,.472,.101,.455,0,.321,.054,.04);
      cyl(holder,ivory,.256,.178,.454,0,.58,.052);
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4;
        const stripe=box(holder,clay,.092,.433,.024,.212*Math.sin(a),.58,.052+.212*Math.cos(a),.008);
        stripe.rotation.order='YXZ';stripe.rotation.y=a;stripe.rotation.x=.184;
      }
      for(let j=0;j<9;j++)ball(holder,j%2?0xffcb53:ivory,.094,.151*Math.sin(j*2.4),.837+.04*Math.cos(j*3),.052+.15*Math.cos(j*2.4));
    }
  }
  const bulb=ball(projector,mat(0xffc144,{emissive:0xff8c00}),.091,.52,1.28,.67);
  return (score,t,b)=>{
    const advance=score-(score?1-ease((b-.055)/.86):0);
    reels[0].rotation.z=-advance*tau*1.32;
    reels[1].rotation.z=-advance*tau*1.19;
    film.run(advance);
    const pulse=Math.sin(Math.PI*b)**2;
    beam.material.opacity=.085+pulse*(.07+.022*Math.sin(b*92));
    bulb.material.emissiveIntensity=.45+2.14*pulse;
  };
}

// Distinct drawings on both sides of each sheet, including the turning one.
// Only the two leaves that change are repainted on a new accepted score.
function sketch(T,reverse=false){
  const {map,ctx:c}=picture(T,264,350);
  c.lineJoin='round';c.lineCap='round';
  const pencil='#42252b',salmon='#ed633c',yellow='#f8b544',paper='#fff5cf';
  let prev=-1;
  return {material:new T.MeshStandardMaterial({map,roughness:.84,side:reverse?T.BackSide:T.FrontSide}),draw(frame){
    if(frame===prev)return;
    prev=frame;
    c.save();
    if(reverse){c.translate(264,0);c.scale(-1,1);}
    c.fillStyle='#fff9e4';c.fillRect(0,0,264,350);
    line(c,'#ad9d88',2,26,28,26,17,39,17);
    line(c,'#ad9d88',2,236,311,236,322,222,322);
    const phase=frame*.887;
    const hop=Math.abs(Math.sin(phase));
    const lift=108*hop;
    const y=207-lift,x=131+14*Math.sin(phase*1.8);
    // Blue pencil construction arc, motion marks and a loose ground stroke.
    c.strokeStyle='#aac3bd';c.lineWidth=2;c.setLineDash([8,9]);c.beginPath();
    c.moveTo(26,238);c.quadraticCurveTo(94,38,190,67);c.stroke();c.setLineDash([]);
    line(c,'#556b67',4,27,300,75,297,157,301,231,297);
    oval(c,'#9ba888',x,293,61-26*hop,7-hop*3.5);
    line(c,'#456856',4,211,296,208,279,218,256);
    oval(c,'#569b73',201,277,12,5,.58);
    oval(c,'#75a77d',220,280,11,4,-.71);
    for(let i=0;i<5;i++){
      const a=tau*i/5;
      oval(c,'#e69f32',217+10*Math.cos(a),249+10*Math.sin(a),8,8);
    }
    oval(c,pencil,217,249,6,6);
    c.save();c.translate(x,y);c.rotate(-.14*Math.cos(phase));
    // Hinged legs straighten as the little bird lands.
    for(const side of [-1,1]){
      const fx=side*22-21*hop;
      line(c,pencil,7,side*21,43,fx,79-20*hop,fx+14,82-17*hop);
    }
    polygon(c,pencil,-35,5,-104,-14,-88,25,-95,33,-38,37);
    polygon(c,'#9b3033',-33,10,-96,-7,-81,24,-87,28,-35,31);
    oval(c,pencil,-1,5,67,62);oval(c,salmon,-1,4,63,58);
    oval(c,paper,19,24,33,29,.35);
    // Trailing wing, with the tip changing angle on consecutive drawings.
    c.save();c.translate(-31,3);c.rotate(1.08*Math.sin(phase-.42));
    oval(c,pencil,-22,0,48,26,-.28);oval(c,'#af3930',-22,0,43,21,-.28);
    for(let i=0;i<2;i++)line(c,'#ef8252',3,-49+7*i,5+7*i,-22+7*i,0+6*i);
    c.restore();
    line(c,pencil,5,19,-57,8,-77,1,-79);
    line(c,pencil,5,24,-58,19,-81,14,-86);
    oval(c,pencil,33,-32,39,47);oval(c,salmon,33,-32,35,43);
    oval(c,paper,49,-35,18,24);
    if(frame%7===5)line(c,pencil,5,40,-32,54,-34);
    else {oval(c,pencil,53,-36,9,13);oval(c,'white',56,-41,3,4);}
    polygon(c,pencil,65,-35,103,-22,64,-7);
    polygon(c,yellow,68,-29,94,-22,66,-13);
    line(c,pencil,3,69,-22,90,-22);
    c.restore();
    if(hop>.22){
      line(c,'#376275',4,49,y+57,34,y+72);
      line(c,'#376275',4,73,y+78,67,y+98);
    }
    c.restore();map.needsUpdate=true;
  }};
}

export function animation({root,kit,T}){
  const {group,mat,box,rod,cyl,ball,ring,mesh}=kit;
  const gold=mat(brass,{roughness:.28,metalness:.65}),green=0x13655d;
  plinth(root,kit,7.98,4.36,0xb56b3d);
  root.rotation.y=.215;
  const stand=group(root,-.19,.105,-.196);
  const board=group(stand,0,1.275,0);
  board.rotation.x=-.605;
  for(const k of [-1,1]){
    rod(stand,walnut,.113,[k*1.29,0,-.82],[k*1.29,2.35,-.82]);
    ball(stand,gold,.132,k*1.29,2.32,-.82);
  }
  box(board,walnut,4.61,3.218,.24,0,0,0,.1);
  box(board,gold,4.47,3.083,.09,0,0,.115);
  box(board,ivory,4.28,2.94,.147,0,0,.235);
  const pages=[sketch(T),sketch(T),sketch(T),sketch(T,true)];
  const width=1.94,height=2.8,binding=.124;
  for(let i=0;i<2;i++){
    const side=i?1:-1;
    const handle=group(board,side*(binding+width/2),0,.311);
    box(handle,0xfff9e8,width,height,.033,0,0,0,.014);
    mesh(handle,new T.PlaneGeometry(width,height),pages[i].material,0,0,.02);
    for(let j=0;j<3;j++)box(board,0xb79a7c,width,.008,.021,side*1.12,-1.464,.184+.046*j,.003);
  }
  for(let i=0;i<11;i++)ring(board,ink,.17,.029,0,1.278-i*.256,.311).rotation.x=Math.PI/2;

  // Roll an inextensible sheet over the spiral. The edge rises before
  // the spine. Integrating tangents keeps each strip of paper the same width.
  const sheet=group(board,0,0,.34);
  const segments=28;
  const leaf=new T.PlaneGeometry(width,height,segments,1);
  mesh(sheet,leaf,pages[2].material);mesh(sheet,leaf,pages[3].material);
  const pos=leaf.attributes.position;
  function bend(u){
    const lift=Math.sin(Math.PI*u);
    let x=binding*Math.cos(Math.PI*u),z=lift*.166;
    for(let i=0;i<=segments;i++){
      const angle=Math.PI*u+lift*(i/segments-.5)*1.59;
      for(let j=0;j<2;j++)pos.setXYZ(j*(segments+1)+i,x,(.5-j)*height,z);
      x+=width/segments*Math.cos(angle);z+=width/segments*Math.sin(angle);
    }
    pos.needsUpdate=true;leaf.computeVertexNormals();leaf.computeBoundingSphere();
  }
  const base=group(root,-2.89,.06,-.41);
  cyl(base,green,.48,.66,.17,0,.1,0);
  rod(base,green,.075,[0,.15,0],[-.54,2.24,0]);
  rod(base,green,.072,[-.54,2.24,0],[.66,3.42,0]);
  for(const [x,y] of [[0,.26],[-.54,2.24],[.66,3.42]])ball(base,gold,.157,x,y,0);
  const lamp=group(base,.66,3.42,0);
  cyl(lamp,green,.207,.64,.63,0,-.376,0);
  ring(lamp,gold,.64,.049,0,-.69,0).rotation.x=Math.PI/2;
  ball(lamp,mat(0xffe5ae,{emissive:0xffb74c,emissiveIntensity:1}),.235,0,-.65,0);
  const glow=new T.PointLight(0xffbc62,2.8,4);
  glow.position.y=-.94;lamp.add(glow);
  const cup=group(root,2.76,.07,.075);
  cyl(cup,green,.52,.44,1.15,0,.59,0);
  cyl(cup,ink,.442,.442,.032,0,1.168,0);
  ring(cup,gold,.5,.034,0,1.17,0).rotation.x=Math.PI/2;
  for(let i=0;i<6;i++){
    const pencil=group(cup,0,.42,0);pencil.rotation.z=-.32+.133*i;pencil.rotation.x=.18*Math.cos(i*4);
    const h=1.42+.17*(i%3),color=[clay,ink,brass,0x347788,0xde4425,0x84a245][i];
    cyl(pencil,color,.079,.079,h,0,h/2,0,6);
    cyl(pencil,ivory,.029,.079,.18,0,h+.09,0,6);
    mesh(pencil,new T.ConeGeometry(.029,.1,6),ink,0,h+.23,0);
  }
  // A short drawing pencil and the edge of a brass ruler on the ledge.
  const tool=group(root,-.83,.153,1.733);
  tool.rotation.y=.11;
  cyl(tool,clay,.09,.09,2.54,0,0,0,6).rotation.z=-Math.PI/2;
  cyl(tool,ivory,.025,.09,.205,1.365,0,0,6).rotation.z=-Math.PI/2;
  cyl(tool,ink,.001,.027,.115,1.519,0,0,6).rotation.z=-Math.PI/2;
  cyl(tool,gold,.097,.097,.185,-1.265,0,0).rotation.z=-Math.PI/2;
  cyl(tool,0xea8883,.091,.091,.198,-1.428,0,0).rotation.z=-Math.PI/2;
  box(root,brass,1.91,.067,.47,1.92,.09,1.52);
  for(let i=0;i<18;i++)box(root,walnut,.02,.009,i%3?.125:.226,1.09+.097*i,.128,1.627,0);

  return (score,t,b)=>{
    const u=ease((b-.046)/.821);
    const frame=score*2;
    sheet.visible=score>0&&u<1;
    pages[0].draw(sheet.visible?frame-2:frame);
    pages[1].draw(frame+1);
    if(sheet.visible){
      pages[2].draw(frame-1);pages[3].draw(frame);bend(u);
    }
    const recoil=Math.max(0,b-.84);
    lamp.rotation.z=.49+.018*Math.sin(t*1.2)+.08*Math.sin(recoil*52)*Math.exp(-18*recoil);
  };
}
