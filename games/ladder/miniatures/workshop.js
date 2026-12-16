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

export function money({root,kit}){
  const {box,mat,cyl,group,ring,ball,rod}=kit;
  const gold=mat(0xffb32e,{roughness:.27,metalness:.73});
  const steel=mat(0x385163,{roughness:.32,metalness:.55});
  const chrome=mat(0xa8c0c7,{metalness:.65,roughness:.25});
  const lining=0x144742;
  root.rotation.y=.18;
  plinth(root,kit,7.6,3.8,lining);
  // Recessed compartment with a clearance channel for the locking dogs.
  const vault=group(root,.42,.06,-.38);
  box(vault,ink,3.9,3.36,.28,0,1.68,-.78,.1);
  for(const d of [-1,1]){
    box(vault,steel,.34,3.36,1.85,1.79*d,1.68,0,.1);
    box(vault,steel,3.44,.28,1.85,0,1.68+1.54*d,0,.065);
    box(vault,gold,.038,3.04,.024,1.8*d,1.68,.93);
    for(let i=0;i<3;i++)box(vault,chrome,.27,.11,.08,d*1.59,.72+i*.97,.79);
    for(const y of [.18,3.18])frontDisc(kit,vault,gold,.08,.065,d*1.78,y,.94);
  }
  function bullion(parent,x,y,z){
    box(parent,gold,.82,.25,.58,x,y,z,.045);
    box(parent,0xffcf58,.37,.008,.18,x,y+.128,z);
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
    for(let i=0;i<3;i++)bolts.push(box(door,chrome,.34,.09,.16,3.26,i*.97-.97,0));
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
  const piles=[[2.98,-.89,13],[3.21,.08,9],[2.83,.96,5],[-2.96,.83,4]];
  const coins=piles.map(([x,z,n])=>{
    for(let j=0;j<n;j++)cyl(root,j%2?gold:brass,.41,.41,.105,x+.036*Math.sin(j*3),.11+.114*j,z,32);
    const coin=group(root,x,0,z);
    cyl(coin,gold,.41,.41,.115,0,0,0);
    ring(coin,0xffdf75,.335,.02,0,.055,0).rotation.x=Math.PI/2;
    return {coin,base:.11+.114*n};
  });
  return (score,t,b)=>{
    const opening=score%2;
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

export function cinema({root,kit,T}){
  const {box,group,mat,cyl,ring,ball,rod,mesh}=kit;
  const velvet=mat(0x9a1724,{roughness:.94}), chrome=mat(0xf3b960,{metalness:.68,roughness:.22});
  const enamel=mat(0x1b3041,{roughness:.34,metalness:.43});
  plinth(root,kit,7.8,3.85,0x771925);
  root.rotation.y=.13;
  // A cutaway of the projection booth. The take-up belt runs over both hubs.
  const projector=group(root,-1.48,.08,-.36);
  box(projector,enamel,2.9,.24,1.55,0,.16,0,.11);
  box(projector,chrome,2.69,.072,1.4,0,.31,0);
  box(projector,enamel,2.44,1.45,1.22,0,1.06,0,.17);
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
    reels.push(reel);
  }
  for(const [x,r,c] of [[1.41,.29,enamel],[1.66,.36,chrome],[1.89,.45,enamel],[2.07,.484,chrome],[2.13,.4,ivory]]){
    cyl(projector,c,r,r,.25,x,1.27,0).rotation.z=Math.PI/2;
  }
  const beam=mesh(projector,new T.CylinderGeometry(.33,1.16,2.53,44,1,true),
    new T.MeshBasicMaterial({color:0xffe69c,transparent:true,opacity:.17,depthWrite:false,side:T.DoubleSide}),3.52,1.27,0);
  beam.rotation.z=Math.PI/2;beam.castShadow=false;
  const screen=group(root,3.28,1.46,-.33);
  box(screen,walnut,.15,2.72,2.8,0,0,0);
  box(screen,ivory,.12,2.44,2.54,-.121,0,0);
  for(const side of [-1,1])for(let j=0;j<3;j++)cyl(screen,velvet,.19,.18,2.88,-.16,0,side*(1.18+j*.17));
  box(screen,chrome,.42,.175,3.63,-.1,1.4,0);
  const seats=[];
  for(let i=0;i<5;i++){
    const s=group(root,-1.5+i*.91,.07,1.295);seats.push(s);
    box(s,velvet,.82,.25,.65,0,.28,0,.11);
    box(s,0xc62d32,.82,.72,.29,0,.45,-.29,.14);
    for(const k of [-1,1])box(s,walnut,.11,.42,.63,.405*k,.21,0,.04);
  }
  const bulb=ball(projector,mat(0xffc144,{emissive:0xff8c00}),.091,.52,1.28,.67);
  return (score,t,b)=>{
    const advance=score-(score?1-ease(b):0);
    reels.forEach((o,i)=>o.rotation.z=-advance*tau*(1.2+i*.25)-t*.24);
    const pulse=Math.sin(Math.PI*b)**2;
    beam.material.opacity=.105+pulse*(.23+.06*Math.sin(b*92));
    bulb.material.emissiveIntensity=.45+1.63*pulse;
    seats.forEach((s,i)=>s.rotation.x=-.11*pulse*Math.sin(b*9-i*.47));
  };
}

export function animation({root,kit,T}){
  const {group,mat,box,rod,cyl,ball,ring,mesh}=kit;
  const gold=mat(brass,{roughness:.28,metalness:.65}), green=0x13655d;
  plinth(root,kit,7.7,3.9,0xb56b3d);
  root.rotation.y=.19;
  const stand=group(root,-.25,.16,-.19);
  // A flipbook on a sloping animation desk. Each cel advances a bouncing ball.
  for(const k of [-1,1])rod(stand,walnut,.125,[k*1.29,0,-.78],[k*1.29,1.38,-.78]);
  const board=group(stand,0,.89,0);
  board.rotation.x=-.89;
  box(board,walnut,4.23,3.07,.24,0,0,0,.1);
  box(board,gold,4.04,2.91,.09,0,0,.115);
  box(board,ivory,3.83,2.7,.175,0,0,.235);
  for(let i=0;i<11;i++)ring(board,ink,.158,.033,0,1.19-i*.238,.311).rotation.x=Math.PI/2;
  const pages=[];
  for(const side of [-1,1]){
    const leaf=group(board,.99*side,0,.32);
    box(leaf,0xfff9e8,1.76,2.52,.034,0,0,0);
    box(leaf,0x6c7b89,1.29,.024,.012,0,-.68,.031);
    const shadow=ball(leaf,0xc8ac83,.18,0,-.644,.048);shadow.scale.set(1,.23,.08);
    const dot=ball(leaf,0xeb4822,.278,0,0,.05);dot.scale.z=.18;
    const fleck=ball(leaf,ivory,.049,0,0,.102);fleck.scale.z=.24;
    pages.push({dot,fleck,shadow});
  }
  const flip=group(board,.032,0,.441);
  box(flip,ivory,1.67,2.38,.028,.94,0,0);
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
  return (score,t,b)=>{
    const u=ease((b-.08)/.72);
    flip.visible=b>.08&&b<.8;flip.rotation.y=-Math.PI*u;
    lamp.rotation.z=.49+.045*Math.sin(t*1.2)+Math.sin(b*tau)*.13;
    pages.forEach(({dot,fleck,shadow},i)=>{
      const angle=(score-(score?1-u:0)+i)*1.07;
      const bounce=Math.abs(Math.sin(angle)),squash=1-.4*(1-ease(bounce*4));
      dot.position.y=-.405+bounce*1.04;
      dot.scale.set(1/Math.sqrt(squash),squash,.18);
      fleck.position.set(-.105,dot.position.y+.123*squash,.102);
      shadow.scale.x=1.24-.62*bounce;
    });
  };
}
