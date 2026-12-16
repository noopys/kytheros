import * as THREE from 'three';

const clamp=n=>Math.max(0,Math.min(1,n));
const ease=n=>{const t=clamp(n);return t*t*(3-2*t);};

// Draw an original tiny driving game right on the curved glass. The horizon,
// hillside, verge markings and car travel at different rates. Only upload the
// canvas while the controller is pressed or the car is coasting to a stop.
function race(){
  const canvas=document.createElement('canvas');
  canvas.width=320;canvas.height=224;
  const ctx=canvas.getContext('2d');
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  const sky=ctx.createLinearGradient(0,0,0,126);
  sky.addColorStop(0,'#322f78');sky.addColorStop(.49,'#d74e87');sky.addColorStop(1,'#fc8947');
  const rect=(c,x,y,w,h)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  function poly(c,...pts){
    ctx.beginPath();
    for(let i=0;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1]);
    ctx.closePath();ctx.fillStyle=c;ctx.fill();
  }
  let last=-1;
  function update(distance,velocity){
    if(last===distance)return;
    last=distance;
    const drift=Math.sin(distance*1.61);
    const x=160+drift*34;
    rect(sky,0,0,320,224);
    for(let i=0;i<18;i++)rect('#ffe492',(i*73)%305,6+(i*37)%42,3,3);
    const sun=168+Math.sin(distance*.46)*59;
    ctx.fillStyle='#ffda66';ctx.beginPath();ctx.arc(sun,90,49,0,Math.PI*2);ctx.fill();
    for(let i=0;i<6;i++)rect('#ff8b50',sun-48,79+i*8,96,i+1);
    for(let i=-1;i<8;i++){
      const a=i*56-22*drift;
      poly('#703b87',a-43,117,a,71+Math.sin(i*8)*23,a+51,118);
      poly('#a44f94',a-43,117,a,71+Math.sin(i*8)*23,a-7,101,a+19,111);
    }
    rect('#303067',0,112,320,112);
    for(let i=0;i<14;i++){
      const bx=i*28-(distance*22)%28;
      rect('#393878',bx,95+(i%3)*6,19,18);
      rect('#ffe586',bx+3,98+(i%3)*6,6,3);
    }
    rect('#f07c50',0,122,320,102);
    poly('#f7df91',134,115,186,115,338,224,-18,224);
    poly('#41375c',141,115,179,115,315,224,5,224);
    for(let i=0;i<8;i++){
      const t=((i+distance*3.5)%8)/8;
      const y=117+112*t*t;
      for(const dir of [-1,1]){
        const pt=160+dir*(11+70*t*t);
        rect('#fff2c3',pt,y,2+6*t*t,1+16*t*t);
        const px=160+dir*(27+135*t*t);
        rect('#d34056',px,y,dir*(4+11*t),1+14*t*t);
      }
    }
    // The sunset palms sweep past the driver on both sides of the road.
    for(const side of [-1,1]){
      const q=(distance*.73+(side>0?.62:.38))%1;
      ctx.save();ctx.translate(160+side*(58+135*q),125+85*q*q);
      ctx.scale(side*(.45+q),.45+q);
      poly('#211d49',0,0,6,0,13,-57,8,-57);
      for(let i=0;i<6;i++){
        ctx.save();ctx.translate(11,-55);ctx.rotate(-2.55+i*.8);
        poly('#211d49',0,1,13,-9,26,-7,36,3,21,-2,14,1);ctx.restore();
      }
      ctx.restore();
    }
    ctx.save();ctx.translate(x,184+Math.sin(distance*35)*velocity*2);ctx.rotate(-velocity*.045*Math.cos(distance*1.61));
    rect('#1d1936',-48,-5,96,21);
    poly('#8c1d49',-50,9,-50,-14,-36,-17,-27,-38,27,-38,36,-17,50,-14,50,9);
    poly('#ff392f',-48,5,-48,-14,-36,-17,-25,-36,25,-36,36,-17,48,-14,48,5);
    poly('#291f49',-30,-17,-22,-32,22,-32,30,-17);
    poly('#849bdd',-26,-20,-21,-30,10,-30,24,-24);
    rect('#271938',-46,-11,92,13);
    rect('#fff0b4',-40,-9,20,8);rect('#fff0b4',20,-9,20,8);
    rect('#ffc23a',-9,-7,18,10);
    if(velocity>.15)for(const side of [-1,1])poly('#ffce70',side*23,10,side*29,10,side*26,12+velocity*19);
    ctx.restore();
    for(let i=0;i<12;i++)rect(i<Math.round(distance)?'#ffdc76':'#241b41',42+20*i,15,15,8);
    if(distance>=12){
      for(let j=0;j<3;j++)for(let i=0;i<32;i++)rect((i+j)%2?'#fff7e0':'#292041',i*10,48+j*10,10,10);
    }
    for(let y=0;y<224;y+=4)rect('rgba(16,12,42,.2)',0,y,320,1);
    poly('rgba(245,255,255,.11)',0,0,169,0,18,224,0,224);
    map.needsUpdate=true;
  }
  return {map,update};
}

function printed(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d'));
  const map=new THREE.CanvasTexture(c);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return map;
}

function glass(){
  const g=new THREE.PlaneGeometry(2.88,2.2,36,26);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),u=x/1.44,v=y/1.1;
    p.setXYZ(i,x*(1-.074*v**6),y*(1-.064*u**6),.11*(1-u*u)*(1-v*v));
  }
  g.computeVertexNormals();return g;
}

export default function build({root,kit}){
  const {group,mat,box,cyl,ball,rod,mesh}=kit;
  const world=group(root,0,-.25,0);
  world.rotation.y=.215;
  const cocoa=0x683427,oak=0xb36232,maple=0xdf9b5d,ink=0x191c31,slate=0x393954;
  const cream=mat(0xf6d9aa,{roughness:.38}),ivory=0xffe7bf,red=0xce2834,gold=0xf3ad2b;
  const black=mat(ink,{roughness:.66});
  const lamp=mat(gold,{roughness:.35,metalness:.15});
  const led=mat(0x32ad7d,{emissive:0x65ffbb,emissiveIntensity:.9});
  function wire(points){
    const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    mesh(world,new THREE.TubeGeometry(path,48,.037,8,false),black);
  }
  // Low display plinth with a grooved walnut lip and staggered maple boards.
  box(world,cocoa,7.92,.29,4.57,0,.17,0,.13);
  box(world,maple,7.94,.055,4.57,0,.246,0,.025);
  box(world,oak,7.82,.13,4.49,0,.33,0,.058);
  const grain=printed(512,80,c=>{
    c.fillStyle='#fff7e8';c.fillRect(0,0,512,80);
    c.strokeStyle='rgba(104,41,18,.18)';
    for(let i=0;i<18;i++){
      const x=i*113%430,y=i*37%80;
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+75,y+9*Math.sin(i),x+131,y-2);c.stroke();
    }
    c.beginPath();c.ellipse(385,44,16,3,.06,0,Math.PI*2);c.stroke();
  });
  const boards=[0xc2763f,0xd88a4c].map(color=>mat(color,{map:grain}));
  for(let i=0;i<6;i++)box(world,boards[i%2],7.72,.08,.727,0,.414,-1.85+i*.74,.028);
  // CRT cabinet. An inset glass face and a pair of chunky rotary controls.
  const tv=group(world,-.48,1.98,-.65);
  for(const x of [-1.57,1.57])box(tv,black,.42,.22,1.45,x,-1.43,0,.055);
  box(tv,0xa67e69,3.75,2.69,2.24,0,-.03,-.18,.22);
  box(tv,cream,4.14,2.96,1.12,0,0,.53,.2);
  box(tv,0xa47663,3.29,2.66,.15,-.265,.025,1.086,.14);
  box(tv,black,3.16,2.53,.16,-.265,.025,1.16,.13);
  const game=race();
  const image=mesh(tv,glass(),new THREE.MeshBasicMaterial({map:game.map,toneMapped:false}),-.265,.03,1.25);
  image.castShadow=image.receiveShadow=false;
  box(tv,0x9b7264,.52,2.53,.128,1.667,.024,1.09,.09);
  for(const y of [.925,.405]){
    cyl(tv,ink,.208,.208,.116,1.669,y,1.173).rotation.x=Math.PI/2;
    cyl(tv,cream,.169,.184,.077,1.669,y,1.246).rotation.x=Math.PI/2;
    box(tv,0x573549,.056,.265,.045,1.669,y,1.29,.015).rotation.z=y;
  }
  for(let i=0;i<8;i++)box(tv,slate,.33,.05,.046,1.664,.006-i*.096,1.156,.018);
  box(tv,ink,.315,.165,.04,1.664,-.98,1.16,.02);
  ball(tv,led,.065,1.664,-.98,1.184);
  for(let i=0;i<8;i++)box(tv,0x754649,.03,.83,.052,1.881,.52,-1.04+i*.115,.01);

  // The deck, its inserted cartridge and a little collection of games.
  const deck=group(world,2.5,.48,.67);
  deck.rotation.y=.14;
  box(deck,slate,2.135,.27,1.58,0,.15,0,.085);
  box(deck,cream,2.18,.34,1.67,0,.43,0,.1);
  box(deck,ink,1.31,.045,.196,0,.603,-.284,.017);
  box(deck,0x565075,1.14,.867,.163,0,.984,-.284,.042);
  // Match the little label to the mountain road on screen.
  const label=printed(128,112,c=>{
    c.fillStyle='#fc6e37';c.fillRect(0,0,128,112);
    c.fillStyle='#ffe383';c.beginPath();c.arc(75,48,36,0,Math.PI*2);c.fill();
    c.fillStyle='#502757';c.beginPath();c.moveTo(0,60);c.lineTo(32,24);c.lineTo(65,72);c.lineTo(98,53);c.lineTo(128,79);c.lineTo(128,112);c.lineTo(0,112);c.fill();
    c.fillStyle='#ee8f52';c.beginPath();c.moveTo(65,72);c.lineTo(110,112);c.lineTo(15,112);c.fill();
  });
  box(deck,mat(0xffffff,{map:label}),.747,.648,.032,0,.969,-.195,.014);
  box(deck,ink,1.22,.19,.04,-.24,.42,.837,.022);
  for(const x of [-.552,.012])box(deck,slate,.384,.152,.075,x,.42,.872,.017);
  const button=box(deck,red,.4,.064,.28,.691,.618,.448,.037);
  ball(deck,led,.07,.716,.421,.835);
  for(let i=0;i<4;i++)box(deck,0x997875,.615,.02,.058,-.453,.603,.165+.103*i,.009);
  const books=group(world,1.919,.47,-1.355);
  for(let i=0;i<5;i++){
    const h=[1.5,1.42,1.69,1.45,1.25][i],p=group(books,i*.238,h/2,.047*(i%2));
    box(p,[0x364265,red,ivory,gold,0x206560][i],.235,h,.934,0,0,0,.023);
    box(p,i===2?ink:ivory,.132,h*.374,.018,0,.132,.472,.005);
    box(p,slate,.126,.147,.018,0,-h*.34,.472,.005);
  }

  // The lamp is hinged at the steel pin, with an actual luminous bulb.
  const stand=group(world,3.316,.468,-1.32);
  cyl(stand,slate,.368,.42,.13,0,.065,0);
  cyl(stand,lamp,.124,.173,.163,0,.185,0);
  rod(stand,slate,.072,[0,.187,0],[.19,2.37,0]);
  ball(stand,slate,.15,.19,2.37,0);
  rod(stand,slate,.061,[.19,2.37,0],[-.801,2.931,0]);
  const shade=group(stand,-.801,2.931,0);
  shade.rotation.z=-.47;shade.rotation.x=-.38;
  cyl(shade,lamp,.202,.525,.68,0,-.31,0);
  cyl(shade,0x733741,.525,.525,.059,0,-.65,0);
  cyl(shade,new THREE.MeshBasicMaterial({color:0xffedaa,toneMapped:false}),.48,.48,.025,0,-.69,0);
  ball(shade,mat(0xffeca1,{emissive:0xffcd77,emissiveIntensity:1.7}),.173,0,-.66,0);
  const light=new THREE.PointLight(0xffa448,3.75,3.6,2);
  light.position.set(0,-1.05,0);shade.add(light);

  const cactus=group(world,-3.162,.465,-.94);
  cyl(cactus,0xbd4021,.53,.35,.78,0,.407,0);
  cyl(cactus,0xe7612d,.585,.585,.151,0,.77,0);
  cyl(cactus,cocoa,.52,.52,.022,0,.854,0);
  for(let i=0;i<14;i++){
    const blade=group(cactus,0,.867,0);
    blade.rotation.y=2.4*i;
    const leaf=group(blade);
    leaf.rotation.z=.15+.95*i/14;
    const length=.832-i*.022;
    ball(leaf,[0x336539,0x689343,0x338275][i%3],.124,0,length*.89,0).scale.set(1.1,length/.124,1.86);
  }
  const handheld=group(world,-3.065,1.385,.747);
  handheld.rotation.y=.61;handheld.rotation.x=-.21;
  box(handheld,lamp,1.145,1.885,.355,0,0,0,.135);
  box(handheld,slate,.975,.924,.093,0,.368,.18,.083);
  const lcd=printed(96,80,c=>{
    c.fillStyle='#afbf73';c.fillRect(0,0,96,80);
    c.fillStyle='#718346';c.fillRect(0,62,96,19);
    c.fillStyle='#304731';c.fillRect(19,12,6,51);
    for(let i=0;i<6;i++)for(let j=0;j<4;j++)if((i+j)%2===0)c.fillRect(24+9*i,12+9*j,9,9);
    c.fillStyle='rgba(251,255,202,.11)';c.beginPath();c.moveTo(0,0);c.lineTo(67,0);c.lineTo(10,80);c.lineTo(0,80);c.fill();
  });
  box(handheld,mat(0xffffff,{map:lcd}),.789,.665,.033,0,.381,.237,.029);
  for(let i=0;i<3;i++)box(handheld,ink,.027,.17,.016,.273+i*.068,-.691,.18,.008).rotation.z=-.252;
  box(handheld,ink,.137,.433,.077,-.266,-.39,.202,.02);
  box(handheld,ink,.422,.135,.08,-.266,-.39,.202,.02);
  for(let i=0;i<2;i++)cyl(handheld,red,.103,.106,.09,.128+i*.217,-.443+i*.137,.214).rotation.x=Math.PI/2;

  // A cabled gamepad. Its two rubber buttons rock independently, with the
  // direction pad following the steering motor of the car.
  const pad=group(world,-.766,.819,1.563);
  pad.rotation.x=.273;pad.rotation.y=-.08;
  box(pad,0x573e57,2.32,.283,1.116,0,-.115,0,.139);
  box(pad,cream,2.34,.215,1.14,0,.033,0,.101);
  box(pad,slate,2.145,.053,.962,0,.151,0,.027);
  for(const x of [-1.54,-.063])box(world,black,.202,.242,.22,x,.57,1.224,.031);
  const cross=group(pad,-.715,.207,0);
  box(cross,black,.241,.131,.713,0,0,0,.035);
  box(cross,black,.713,.134,.24,0,0,0,.035);
  const pads=[];
  for(const dir of [-1,1]){
    const x=.698+dir*.19,z=-.11*dir;
    cyl(pad,ink,.187,.187,.053,x,.19,z);
    pads.push(cyl(pad,red,.16,.169,.106,x,.239,z));
    box(pad,ink,.19,.062,.098,dir*.124,.206,.158,.03);
  }
  wire([[2.074,.902,1.669],[2.11,.641,2.043],[1.498,.505,2.117],[.721,.497,1.89],[.99,.496,1.094],[.36,.492,.734],[-.661,.73,.931],[-.691,.936,1.112]]);
  wire([[1.45,.722,-.495],[1.76,.78,-.209],[2.054,.721,-.044]]);

  return (score,_t,beat)=>{
    const press=ease(beat/.107)*(1-ease((beat-.28)/.184));
    const drive=ease((beat-.08)/.86);
    const speed=Math.sin(Math.PI*drive);
    const progress=score-1+drive;
    game.update(progress,speed);
    pads.forEach((key,i)=>{key.position.y=.239-(i===score%2 ? .075 : 0)*press;});
    cross.rotation.z=-.137*Math.cos(progress*1.61)*speed;
    button.position.y=.618-.019*press;
    led.emissiveIntensity=.7+1.85*press+.6*speed;
  };
}
