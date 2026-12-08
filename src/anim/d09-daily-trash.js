// A curbside wheelie bin tips its tied bag onto a spring scale. The impact, needle
// swing and pan rebound are deterministic; neither the geometry nor dial encodes the answer.
import * as THREE from 'three';
import { Vox, toObject, MAT } from './voxel.js';

export const UNIT = 'LB';
export const UNIT1 = 'LB';
const D = 3.5, land = 1.85, clamp = x => Math.min(1, Math.max(0, x));
const part = (t, a, b) => clamp((t - a) / (b - a));
const ease = x => x * x * (3 - 2 * x);
const mix = (a,b,p) => a + (b-a)*p;

// Hand-shaped silhouettes, merged into a small fixed number of draw calls.
function curb() {
  const v = new Vox();
  for (let x=-29;x<=28;x++) for(let z=-13;z<=11;z++) {
    if (Math.abs(x+.5)>26 && (z>9 || z< -11) || x+z>36 || z-x>36) continue;
    const grass=z < -7, road=z>6;
    v.set(x,road?-1:0,z,grass ? ((x-z)%7===0?'#80975c':'#79905c') :
      road ? '#596577' : z===6 ? '#bdab95' : x===-4||x===20 ? '#a69d91' : '#d4c9af');
    if (z===11 || x===-29 || x===28 || z===-13 || z===6) v.set(x,-1,z,road?'#455262':'#9e9683');
  }
  // A few fence pickets and a letterbox place this at a house, not a dump.
  v.box(-25,3,-11,-6,4,-11,'#9f9178');
  for(let x=-25;x< -5;x+=4) {
    v.box(x,0,-10,x+2,6,-10,'#e0d6b8');v.set(x+1,7,-10,'#f1e6c3');
  }
  v.box(23,1,-11,24,14,-10,'#917456');v.box(20,14,-12,26,17,-9,'#658198');
  v.box(21,18,-12,25,18,-9,'#81a2ac');v.box(20,15,-8,26,16,-8,'#435f77');
  v.box(25,17,-8,25,19,-8,'#c15f4e');v.box(25,19,-8,27,20,-8,'#dd7760');
  for (let i=0;i<7;i++) {
    const x=-27+i*8;v.set(x,1,-8,'#9ca765');v.set(x+1,1,-9,'#526f50');
  }
  // Shallow street drain slots and a fallen leaf.
  v.box(-20,-1,8,-10,-1,10,'#717884');
  for(let x=-19;x<=-11;x+=2)v.box(x,-1,8,x,-1,9,'#384652');
  v.set(18,1,5,'#d9a65e');v.set(19,1,5,'#ab8752');
  return v;
}

function binBody() {
  const v=new Vox(), green='#367d67', highlight='#56947a', edge='#22584d';
  for(let y=0;y<=14;y++){
    const x=y<6?4:5,z=y<4?3:4;
    for(let i=-x;i<=x;i++)for(let j=-z;j<=z;j++) {
      if(Math.abs(i)===x&&Math.abs(j)===z) continue;
      if(y>0&&Math.abs(i)<x&&Math.abs(j)<z)continue;
      v.set(i,y,j, y>=13 ? edge : j===z && (i===-3||i===3) ? highlight : green);
    }
  }
  v.box(-6,14,-4,6,15,-4,green);v.box(-6,14,4,6,15,4,highlight);
  v.box(-6,14,-3,-6,15,3,edge);v.box(6,14,-3,6,15,3,green);
  v.box(-7,12,-3,-7,13,3,'#233e3c');
  for(const z of [-4,4]){
    for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++)if(x*x+y*y<=5)v.set(x,y,z,'#293239');
    v.set(0,0,z,'#949a93');
  }
  return v;
}

function binLid(){
  const v=new Vox();
  v.box(0,0,-5,12,0,5,'#235b4e');v.box(1,1,-4,11,1,4,'#4a8b70');
  v.box(3,2,-3,9,2,-3,'#58977a');v.box(3,2,3,9,2,3,'#58977a');
  v.box(9,2,-1,10,2,1,'#285c50');
  return v;
}

function bagVox(){
  const v=new Vox();
  // Irregular creases run from the bunched neck into the wider, weighted base;
  // specular blue ridges keep a black polyethylene bag legible on the navy stage.
  for(let y=0;y<=13;y++){
    const r=[3.7,5.2,6.0,6.45,6.55,6.45,6.2,5.8,5.3,4.65,3.85,3.05,2.1,1.25][y];
    for(let x=-8;x<=8;x++)for(let z=-7;z<=7;z++){
      const a=Math.atan2(z/0.84,x), wr=Math.cos(a*5 + y*.08), s=1+.095*wr;
      if(Math.hypot((x+Math.max(0,y-4)*.115)/s,z/.84/s)>r)continue;
      const seam=Math.cos(a*5+y*.08+.18);
      let c= seam>.88?'#526073':seam<-.62?'#232c3c':'#354357';
      if(y>=9&&seam>.22)c='#617082'; if(y<=1)c='#2a3445';
      v.set(x,y,z,c);
    }
  }
  // Orange ties tighten the neck and two crumpled ears fan above it.
  v.box(-2,12,-1,0,13,1,'#df8951');
  v.line([-1,13,0],[-4,17,0],'#435267');v.line([-2,14,0],[-5,17,0],'#59677b');
  v.line([0,13,0],[3,16,0],'#516073');v.line([0,14,0],[3,17,0],'#626e80');
  v.line([0,13,2],[2,11,3],'#f4a356');
  return v;
}

function scaleBody(){
  const v=new Vox();
  v.box(-9,0,-6,9,1,6,'#5f4644');v.box(-9,1,-6,9,2,6,'#a6463c');
  for(let y=3;y<=11;y++){
    const w=y<6?8:y<10?7:6;v.box(-w,y,-5,w,y,5,y<5?'#ad5044':'#c95d4b');
  }
  for(const x of [-7,7])v.box(x,0,-4,x+1,0,4,'#3b4546');
  // Unnumbered mechanical dial: only the shared gold game counter gives a value.
  for(let x=-7;x<=7;x++)for(let y=-7;y<=7;y++){
    const r=Math.hypot(x,y);if(r>6.6)continue;
    v.set(x,7+y,6,r>5.65?'#667580':'#fff0c9');
  }
  for(let i=0;i<9;i++){
    const a=-2.22+i*.555;v.set(Math.round(4.8*Math.sin(a)),7+Math.round(4.8*Math.cos(a)),7,'#454f55');
  }
  v.box(-4,12,-3,4,13,3,'#66717a');
  v.box(-2,14,-2,2,14,2,'#a7aaa3');
  return v;
}

function trayVox(){
  const v=new Vox();
  for(let x=-10;x<=10;x++)for(let z=-6;z<=6;z++){
    if(Math.abs(x)>8&&Math.abs(z)>4)continue;
    const lip=Math.abs(x)>8 || Math.abs(z)>4;
    v.set(x,lip?1:0,z,lip?'#a4c4cf':'#d5e1d7');
  }
  return v;
}

export function createScene({canvas,W,H,from=0,to,lite=false}){
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:!lite,powerPreference:'low-power'});
  renderer.setSize(W,H,false);renderer.setClearColor(0,0);renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const scene=new THREE.Scene(), mats={solid:MAT.solid(),glow:MAT.glow()};
  const make=(v,parent=scene,s=1)=>{
    const m=toObject(v,{scale:s,sky:.16,aoStrength:.68,jitter:.026},mats);parent.add(m);return m;
  };
  const pivot=(x,y,z,parent=scene)=>{const o=new THREE.Group();o.position.set(x,y,z);parent.add(o);return o;};
  make(curb());
  const bin=pivot(-14,3,-1), lidPivot=pivot(-5.5,15.5,-.2,bin);
  make(binBody(),bin);make(binLid(),lidPivot);
  const bag=make(bagVox()), scale=pivot(11,1,0);make(scaleBody(),scale);
  const tray=make(trayVox(),scale); const trayY=15;
  const crumbs=[[-1,.6,1.9],[1,.9,1.7],[-1,1.35,1.1],[1,1.6,1.4]].map(([dir,reach,arc],i)=>{
    const paper=new Vox();paper.set(0,0,0,i%2?'#bbab90':'#d3c1a0');
    const m=make(paper,scale,.36);return {m,dir,reach,arc};
  });
  const dial=pivot(0,7,7.3,scale);const needle=new Vox();
  needle.box(0,0,0,0,4,0,'#c6463e');needle.box(0,-1,0,0,0,0,'#b04a3e');make(needle,dial);
  const pin=new Vox();pin.set(0,7,8,'#514949');make(pin,scale);
  const sun=new THREE.DirectionalLight(0xffe0af,2.0);sun.position.set(-23,51,32);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-36,right:36,top:37,bottom:-30,near:1,far:145});
  sun.shadow.mapSize.setScalar(lite?256:512);sun.shadow.normalBias=.085;sun.shadow.bias=-.00025;
  scene.add(sun,new THREE.HemisphereLight(0xe7f0fd,0xb9987a,1.7));
  const rim=new THREE.DirectionalLight(0x9bc9ff,.95);rim.position.set(22,25,-30);scene.add(rim);
  const aspect=W/H, h=Math.max(43,64/aspect), camera=new THREE.OrthographicCamera(-h*aspect/2,h*aspect/2,h/2,-h/2,1,240);
  const target=new THREE.Vector3(-1,16,0);
  camera.position.set(target.x+17,target.y+27,105);camera.lookAt(target);
  const local=new THREE.Vector3(),releaseT=1.16;
  // A tilt about the axle, followed by the smaller rebound as the bag's weight leaves.
  const binAngle=t=>.06*Math.sin(Math.PI*part(t,.18,.54))-
    .82*ease(part(t,.48,releaseT))+.08*ease(part(t,releaseT,1.53))+
    .74*ease(part(t,1.68,2.82))+.036*Math.sin(part(t,2.82,3.25)*Math.PI);
  function bagInBin(t,vec){
    const q=ease(part(t,.64,releaseT)),a=binAngle(t),x=.2+q*1.55,y=9.3+q*14.5;
    return vec.set(bin.position.x+x*Math.cos(a)-y*Math.sin(a),bin.position.y+x*Math.sin(a)+y*Math.cos(a),-.7+q*.7);
  }
  const start=bagInBin(releaseT,new THREE.Vector3()),swingStart=binAngle(releaseT)*.78;
  function update(t){
    bin.rotation.z=binAngle(t);
    lidPivot.rotation.z=1.02+1.38*ease(part(t,.43,1.21))-2.4*ease(part(t,1.82,2.72))+
      .15*Math.sin(Math.PI*part(t,2.72,2.97));
    const after=Math.max(0,t-land),load= t>=land ? 1-Math.exp(-7.3*after)*Math.cos(17*after) : 0;
    tray.position.y=trayY-load*1.1;
    dial.rotation.z=1.48-load*2.75;
    // A few flecks hop a voxel or two along the pan, then disappear behind the lip.
    const dust=part(t,land+.015,land+.36);
    for(const {m,dir,reach,arc} of crumbs){
      m.visible=dust>0 && dust<1;
      m.position.set(dir*(4.1+reach*dust),tray.position.y+.55+arc*4*dust*(1-dust),2.8+reach*.38);
      m.scale.setScalar(1-dust*.65);m.rotation.z=dir*dust*3;
    }
    if(t<releaseT){
      bagInBin(t,local);bag.position.copy(local);bag.rotation.z=binAngle(t)*.78;
    }else if(t<land){
      const p=part(t,releaseT,land);
      bag.position.set(mix(start.x,scale.position.x,p),mix(start.y,scale.position.y+trayY+1,p)+3.0*4*p*(1-p),mix(start.z,0,p));
      bag.rotation.z=mix(swingStart,.045,ease(p));
    }else{
      bag.position.set(scale.position.x,scale.position.y+tray.position.y+1,0);
      bag.rotation.z=.045*Math.exp(-8*after)*Math.cos(14*after);
    }
    const squash=t>=land? .22*Math.exp(-7.8*after)*Math.sin(23*after):0;
    const freed=.72+.28*ease(part(t,.60,1.46));
    bag.scale.set(freed*(1+squash*.4),freed*(1-squash),freed*(1+squash*.35));
    // Counter accelerates with the tip and slows with the spring; it lands exactly on the guess.
    const p=part(t,land-.10,2.67),count=p>=1?to:Math.round(mix(from,to,1-(1-p)**2.15));
    return {count,settle:t>2.67?Math.exp(-8*(t-2.67))*Math.sin(16*(t-2.67))*.5:0,
      fadeIn:part(t,0,.22),fadeOut:part(t,3.2,D)};
  }
  update(0);
  return {D,update,render(){renderer.render(scene,camera);},degrade(){renderer.shadowMap.enabled=false;},
    dispose(){scene.traverse(o=>{if(o.geometry)o.geometry.dispose();});mats.solid.dispose();mats.glow.dispose();sun.shadow.dispose();renderer.dispose();}};
}
