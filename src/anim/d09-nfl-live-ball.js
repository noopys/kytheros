// Day 30 · One live play: the quarterback sets, throws a spiral and the receiver
// secures it across the goal line. The official waits for the landing before signaling.
import * as T from 'three';
import { Vox, toObject, MAT, hash3 } from './voxel.js';

export const UNIT = 'MINUTES';
export const UNIT1 = 'MINUTE';
const clamp = x => Math.max(0, Math.min(1, x));
const seg = (t,a,b) => clamp((t-a)/(b-a));
const ease = p => p*p*(3-2*p);
const mix = (a,b,p) => a+(b-a)*p;
const vec = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
const white='#f1f2de', navy='#172b4b', blue='#165cb3', gold='#ffc337', skinA='#9f6348', skinB='#74462e';
const phase = (t,a,b) => ease(seg(t,a,b));

function terrain() {
  const v=new Vox(), turf=['#2a8055','#32855c','#337f59','#39835d'];
  // Alternating mown strips, a single goal line and four orange pylons.
  for(let x=-29;x<=29;x++) for(let z=-11;z<=10;z++) {
    const l=(13-x)%10===0, hash=(z===-5||z===5) && (x+29)%2===0;
    const c=x===13||z===10||z===-11||x<13&&(l||hash)?'#e1e4cb':
      x>13?(Math.floor((x+z+70)/4)%2?'#204980':'#234e88'):
      turf[(Math.floor((x+30)/10)%2)*2+(hash3(x,0,z)>.77?1:0)];
    v.set(x,0,z,c);
  }
  v.box(-29,-1,-11,29,-1,10,'#2e5149'); v.box(-29,-2,-11,29,-2,10,'#202f3b');
  for(const x of [13,28])for(const z of [-10,9])v.box(x,1,z,x,3,z,'#ff792f');
  // A little section of stadium seating deliberately kept darker than the actors.
  const coat=['#424867','#87584d','#456779','#515a87','#95784d','#414761'];
  for(let row=0;row<3;row++) {
    const z=-14-row*2,y=1+row*2;
    v.box(-24,y,z,24,y,z+1,'#455166');
    for(let p=-23+row%2;p<=23;p+=3){
      const h=hash3(p,row,7);if(h<.15)continue;
      const c=coat[Math.floor(h*coat.length)];v.box(p,y+1,z,p+1,y+2,z,c);
      v.set(p,y+3,z,h>.65?'#b08964':'#897059');if(h>.55)v.set(p,y+4,z,navy);
    }
  }
  // Night-game lights flank the action and give the upper corners some depth.
  for(const x of [-23,14]){
    const z=-18;v.box(x,1,z,x,17,z,'#56677c');v.box(x-3,16,z,x+3,19,z,'#45546b');
    for(const dx of [-2,0,2])for(const y of [17,19])v.set(x+dx,y,z+1,'#fff0be',true);
  }
  return v;
}
function helmet(skin) {
  const v=new Vox();
  v.box(-3,-2,-3,3,2,2,blue);v.box(-2,3,-2,2,3,1,blue);
  // Crown stripe running front-to-back, ear holes and open face/full facemask.
  v.box(0,3,-2,0,3,2,gold);v.box(-3,0,2,3,1,3,blue);
  v.box(-2,-2,2,2,0,3,skin);v.set(-1,0,3,navy);v.set(1,0,3,navy);
  v.box(-3,-2,1,-3,-1,2,gold);v.box(3,-2,1,3,-1,2,gold);
  v.line([-3,-1,2],[-3,-2,4],white);v.line([3,-1,2],[3,-2,4],white);
  v.box(-3,-2,4,3,-2,4,white);v.box(-2,-3,3,2,-3,3,'#bbc5c5');
  v.set(-2,-3,4,'#aebbc0');v.set(2,-3,4,'#aebbc0');
  return v;
}
function uniform(receiver){
  const v=new Vox();
  v.box(-2,0,-1,2,4,1,blue);v.box(-3,3,-1,3,5,1,blue);
  v.box(-3,4,-1,-3,4,1,gold);v.box(3,4,-1,3,4,1,gold);
  v.set(-1,5,1,white);v.set(1,5,1,white);v.set(0,4,1,navy);
  // A stitched jersey digit, painted on the chest instead of floating in the UI.
  const glyph=receiver?['111','101','111','101','111']:['111','001','010','010','010'];
  for(let j=0;j<glyph.length;j++)for(let i=0;i<3;i++)if(glyph[j][i]==='1')v.set(i-1,4-j,2,white);
  v.box(-2,-1,-1,2,-1,1,white);v.set(0,-1,2,navy);v.box(-2,-2,-1,2,-2,1,gold);
  return v;
}
function football(){
  // Elliptical leather panels, tapering ends and real raised stitching.
  const v=new Vox();for(let x=-6;x<=6;x++)for(let y=-3;y<=3;y++)for(let z=-3;z<=3;z++){
    if((x/6.4)**2+(y/3.2)**2+(z/3.2)**2>1)continue;
    v.set(x,y,z,y>=2?'#d99456':hash3(x,y,z)>.72?'#bf7542':'#a95430');
  }
  v.box(-2,2,2,2,2,2,'#ead6ac'); for(const x of [-2,0,2])v.box(x,2,2,x,3,2,white);
  return v;
}
export function createScene({canvas,W,H,from=0,to,lite=false}){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:!lite,powerPreference:'low-power'});
  renderer.setSize(W,H,false);renderer.setClearColor(0,0);renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene(), mats={solid:MAT.solid(),glow:MAT.glow()};
  function vox(parent,v,x=0,y=0,z=0,scale=1){
    const o=toObject(v,{scale,aoStrength:.65,jitter:.035},mats);parent.add(o);o.position.set(x,y,z);return o;
  }
  function group(parent){const g=new T.Group();parent.add(g);return g;}
  vox(scene,terrain());
  // Regulation-style single gooseneck, squared-off yellow crossbar and uprights;
  // the far end is visible in profile from the broadcast sideline.
  const goal=new Vox(); goal.box(27,1,-1,28,4,0,navy);goal.box(27,5,-1,27,8,-1,gold);
  goal.box(26,8,-1,27,8,-1,gold);goal.box(26,8,-6,26,8,5,gold);
  for(const z of [-6,5])goal.box(26,9,z,26,15,z,gold);
  vox(scene,goal);
  const cube=new T.BoxGeometry(1,1,1), cubemats=new Map();
  function box(parent,color,sx,sy,sz){
    if(!cubemats.has(color))cubemats.set(color,new T.MeshStandardMaterial({color,roughness:.85}));
    const m=new T.Mesh(cube,cubemats.get(color));m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
  }
  const up=vec(0,1,0),axis=vec();
  function link(m,a,b){
    axis.subVectors(b,a);m.position.copy(a).addScaledVector(axis,.5);
    m.scale.y=axis.length()+.13;m.quaternion.setFromUnitVectors(up,axis.normalize());
  }
  function athlete(x,z,receiver){
    const root=group(scene),body=group(root);root.position.set(x,.6,z);root.scale.setScalar(1.16);
    const skin=receiver?skinB:skinA;
    const torso=vox(body,uniform(receiver),0,5.9,0,.85);
    const head=vox(body,helmet(skin),0,12,0,.8);
    const arms=[-1,1].map(side=>{
      const upper=box(body,blue,1.55,1,1.6),fore=box(body,skin,1.05,1,1.1),glove=box(body,white,1.45,1.35,1.5);
      const shoulder=vec(side*2.85,9.4,0),elbow=vec();
      return (hand,bend=1)=>{elbow.copy(shoulder).lerp(hand,.48);elbow.x+=side*.66;elbow.z-=.95*bend;elbow.y-=.74*bend;
        link(upper,shoulder,elbow);link(fore,elbow,hand);glove.position.copy(hand);};
    });
    const legs=[-1,1].map(side=>{
      const hip=vec(side*1.1,4.75,0),thigh=box(root,gold,1.72,1,1.7),sock=box(root,white,1.35,1,1.37),shoe=box(root,navy,1.65,.82,2.55),knee=vec(),foot=vec();
      return (y,z,bob)=>{hip.y=4.75+bob;foot.set(side*1.15,y+.65,z);knee.copy(hip).lerp(foot,.46);knee.z+=.52;
        link(thigh,hip,knee);link(sock,knee,foot);shoe.position.copy(foot);shoe.position.z+=.34;shoe.position.y-=.18;};
    });
    const grip=group(body);return {root,body,head,torso,arms,legs,grip};
  }
  const passer=athlete(-15,3,false), rec=athlete(2,-1,true);
  // Sideline official: black cap, zebra jersey and two full overhead arms on the catch.
  const ref=group(scene);ref.position.set(4.5,.6,-5.6);ref.scale.setScalar(1.16);ref.rotation.y=-.15;
  const rv=new Vox(); rv.box(-1,1,0,-1,4,1,navy);rv.box(1,1,0,1,4,1,navy);rv.box(-1,0,0,-1,0,2,navy);rv.box(1,0,0,1,0,2,navy);
  rv.box(-1,4,0,1,7,1,(x)=>x===0?navy:white);rv.box(-1,8,0,1,9,1,'#be916a');rv.box(-1,10,0,1,10,2,navy);
  vox(ref,rv,0,0,0,.72);const refHands=[-1,1].map(s=>{const g=group(ref);g.position.set(s*1.22,5.05,.1);
    const a=box(g,'#b38b66',.72,3.55,.78);a.position.y=-1.50;const sl=box(g,white,.98,1.0,1.05);sl.position.y=-.38;return g;});
  const ball=vox(scene,football(),0,0,0,.41);
  const turfBits=Array.from({length:lite?6:9},(_,i)=>box(scene,i%3?'#69a15e':'#a4ad74',.38,.22,.3));
  const hemi=new T.HemisphereLight('#d9eaff','#6c8160',1.5);scene.add(hemi);
  const key=new T.DirectionalLight('#fff2dc',2.2);key.position.set(-22,49,32);key.castShadow=true;
  key.shadow.mapSize.setScalar(lite?512:1024);Object.assign(key.shadow.camera,{left:-41,right:41,top:33,bottom:-26,near:1,far:130});
  key.shadow.normalBias=.07;key.shadow.bias=-.0004;scene.add(key);
  const rim=new T.DirectionalLight('#b5ceff',1.0);rim.position.set(14,22,-25);scene.add(rim);
  const aspect=W/H,span=Math.max(66,aspect*36);
  const cam=new T.OrthographicCamera(-span/2,span/2,span/aspect/2,-span/aspect/2,.1,240);
  const target=vec(0,9.9,0);cam.position.copy(target).add(vec(-19,32,83));cam.lookAt(target);

  const release=1.08,caught=2.37,D=3.55;
  const qR=vec(),qL=vec(),rR=vec(),rL=vec(),a=vec();
  function pose(t){
    const load=phase(t,.22,.83),throwing=phase(t,.83,release),follow=phase(t,release,1.34),rest=phase(t,1.38,2.22);
    passer.root.rotation.y=.65;passer.root.position.x=-15+throwing*.7;
    passer.body.position.y=-.55*load+.68*throwing-.13*rest;
    passer.head.rotation.y=.18+.16*load-.23*throwing;
    // Back hand winds up behind the ear, then uncoils above the throwing shoulder.
    qR.set(-.35,7.6,2.8).lerp(a.set(-3.7,11.25,-1.45),load).lerp(a.set(-.35,12.2,4.45),throwing)
      .lerp(a.set(1.4,9.1,4.65),follow).lerp(a.set(-2.9,6.2,1),rest);
    qL.set(1.3,7.8,2.6).lerp(a.set(2.7,8.4,2.6),load).lerp(a.set(2.2,7.5,-.2),throwing);
    passer.arms[0](qR);passer.arms[1](qL);passer.grip.position.copy(qR).add(a.set(-.2,.4,.35));
    passer.legs[0](0,-1.0,passer.body.position.y);passer.legs[1](0,1.6,passer.body.position.y);

    const run=phase(t,.12,2.12),reach=phase(t,1.55,2.23),jump=Math.sin(Math.PI*seg(t,1.94,2.75))*3.2;
    const tuck=phase(t,caught,2.72),impact=Math.sin(Math.PI*seg(t,2.73,3.04));
    const stride=Math.sin((run*14.5+.35))*1.9*(1-phase(t,1.65,2.18))*phase(t,.1,.42);
    rec.root.position.set(1.2+run*15.8,.6+jump,-.8+1.85*run);
    rec.root.rotation.y=mix(1.20,-.69,reach)+.57*phase(t,2.55,3.07);
    const bob=Math.abs(stride)*.16-.72*impact;rec.body.position.y=bob;
    rec.head.rotation.y=-.15-.72*phase(t,.62,1.65)+.6*reach+.1*tuck;
    rR.set(-2.9,6.9,1.0-stride*.6).lerp(a.set(-3.65,10.1,4.45),reach).lerp(a.set(-2.5,7.3,3.25),tuck);
    rL.set(2.9,6.8,1.0+stride*.65).lerp(a.set(-1.05,10.3,4.8),reach).lerp(a.set(.05,7.6,3.25),tuck);
    rec.arms[0](rR);rec.arms[1](rL);rec.grip.position.copy(rR).lerp(rL,.5);rec.grip.position.z+=.45;
    rec.legs[0](Math.max(0,stride)*.32,-.6+stride-.52*jump,bob);
    rec.legs[1](Math.max(0,-stride)*.32,.64-stride+.38*jump,bob);
    const signal=phase(t,2.78,3.18);refHands.forEach((g,i)=>{g.rotation.z=(i?1:-1)*mix(.15,2.94,signal);});
  }
  const start=vec(),end=vec();pose(release);passer.grip.getWorldPosition(start);pose(caught);rec.grip.getWorldPosition(end);
  const settle=t=>Math.sin(t*18)*Math.exp(-8*t);
  function update(t){
    pose(t);const f=seg(t,release,caught);
    if(t<release){passer.grip.getWorldPosition(ball.position);ball.rotation.set(-.22,0,mix(-.12,.53,phase(t,.4,release)));}
    else if(t<caught){ ball.position.lerpVectors(start,end,f);ball.position.y+=6.3*4*f*(1-f);
      ball.rotation.set(-.22+f*Math.PI*4,0,Math.atan2(end.y-start.y+25.2*(1-2*f),end.x-start.x));}
    else {rec.grip.getWorldPosition(ball.position);ball.rotation.set(-.22,0,mix(-.53,.12,phase(t,caught,2.71)));}
    // A few torn blades kick backwards under the receiver's planting foot, then fall.
    const hop=seg(t,2.73,3.11);turfBits.forEach((p,i)=>{
      p.visible=hop>0 && hop<1;const side=(i%2?1:-1);
      p.position.set(17+side*(.7+hop*(1.2+i*.22)),.7+4*hop*(1-hop)*(1.1+i*.12),1.3+hop*(i%3-.5));
      p.rotation.z=hop*(4+i);p.scale.set(.38*(1-hop),.22*(1-hop),.3*(1-hop));
    });
    const progress=seg(t,.16,caught),count=t>=caught?to:Math.floor(mix(from,to,1-(1-progress)**1.5));
    return {count,settle:t>caught?settle(t-caught):0,fadeIn:seg(t,0,.2),fadeOut:seg(t,3.28,D)};
  }
  update(0);
  return {D,update,render:()=>renderer.render(scene,cam),dispose(){
    const gs=new Set();scene.traverse(o=>{if(o.geometry)gs.add(o.geometry);});gs.forEach(g=>g.dispose());
    for(const m of [...Object.values(mats),...cubemats.values()])m.dispose();key.shadow.dispose();renderer.dispose();
  }};
}
