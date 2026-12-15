// Twelve bespoke stage dioramas: each timeline is seekable, with fixed geometry
// and an exact guess counter. Neither the meshes nor the choreography use answers.
import * as THREE from 'three';
import { Vox, toObject, MAT } from './voxel.js';

const D=3.5, clamp=n=>Math.max(0,Math.min(1,n)), step=(t,a,b)=>clamp((t-a)/(b-a));
const ease=p=>p*p*(3-2*p), tau=2*Math.PI, R=Math.round;
const ell=(v,x,y,z,rx,ry,rz,c)=>{
  for(let X=-rx;X<=rx;X++) for(let Y=-ry;Y<=ry;Y++) for(let Z=-rz;Z<=rz;Z++)
    if((X/rx)**2+(Y/ry)**2+(Z/rz)**2<=1) v.set(x+X,y+Y,z+Z,typeof c==='function'?c(X,Y,Z):c);
};
const line=(v,a,b,c,n=1)=>{
  const d=Math.max(...b.map((z,j)=>Math.abs(z-a[j])),1);
  for(let i=0;i<=d;i++){const [x,y,z]=a.map((z,j)=>R(z+(b[j]-z)*i/d));v.box(x,y,z,x+n-1,y+n-1,z+n-1,c)}
};
const platform=(v,a='#466476',b='#263747',x=23,z=11,y=0)=>{
  v.box(-x,y-2,-z,x,y-1,z,b);v.box(-x,y,-z,x,y,z,a);
  for(let i=-x+3;i<x;i+=4)v.set(i,y+1,z-1,i%3===0?'#a6bac0':b);
};
const orb=(v,r,c)=>ell(v,0,0,0,r,r,r,c);
const rock=(x,y,z)=>((x*57+y*171+z*313)&15);

function mercury({fixed,part}){
  fixed(v=>orb(v,9,(x,y,z)=>y>4&&rock(x,y,z)<8?'#ffe298':rock(x,y,z)<4?'#d77437':'#f8a54b'),-5,14,0);
  fixed(v=>{for(let i=0;i<48;i++){const a=tau*i/48;v.set(R(-5+23*Math.cos(a)),R(14+6*Math.sin(a)),R(11*Math.sin(a)),'#606377')}});
  const m=part(v=>orb(v,5,(x,y,z)=>rock(x,y,z)<5?'#676b88':'#b4a99e'));
  return (p,t)=>{const a=.5+tau*p; m.position.set(-5+23*Math.cos(a),14+6*Math.sin(a),11*Math.sin(a));m.rotation.y=p*2.2};
}
function narwhal({fixed,part}){
  fixed(v=>{platform(v,'#285e86','#19354f');for(let i=0;i<7;i++){const x=-23+i*7;v.box(x,1,-10,x+4,2,-6,'#5b8395');v.box(x+1,3,-9,x+2,i%2?5:4,-8,'#accdd1')}});
  const whale=part(v=>{
    ell(v,-2,0,0,12,5,4,(x,y,z)=>y<-1?'#d2d8d5':rock(x,y,z)<4?'#8e9da9':'#52667e');
    ell(v,8,0,0,5,4,4,'#8194a3');v.set(10,1,4,'#1a2333');
    line(v,[12,0,0],[27,2,0],'#f6e8c5');for(let i=14;i<27;i+=3)v.set(i,1,1,'#ceac7e');
    line(v,[-10,0,0],[-16,1,0],'#596b83',2);ell(v,-17,1,0,4,1,6,'#526a88');
    line(v,[1,-2,2],[-5,-4,7],'#455e79',2);
  });
  const bubbles=Array.from({length:5},(_,j)=>part(v=>{v.set(0,0,0,j%2?'#afdce2':'#76b8ce')}));
  return (p,t)=>{whale.position.set(-17+17*p,12+3*Math.sin(p*Math.PI),0);whale.rotation.z=.1*Math.sin(p*tau); whale.rotation.y=.13*Math.sin(p*Math.PI); bubbles.forEach((o,j)=>{const q=(p+j/7)%1;o.position.set(-21+j*3,4+19*q,4+j%2);o.scale.setScalar(.65+.5*q)})};
}
function eisenhower({fixed,part}){
  fixed(v=>{platform(v,'#425168','#222c42',20,9); v.box(-11,1,-6,11,5,5,'#34485f');
    v.box(-5,2,6,5,4,6,'#a3b6af'); for(let x=-4;x<=4;x++)v.set(x,4,7,'#647c79');
    v.box(-1,5,0,1,9,1,'#7c8c90')});
  const pan=part(v=>{v.box(-9,0,-5,9,0,5,'#929faa');v.box(-9,1,-5,9,1,-5,'#b7c7cd');v.box(-9,1,5,9,1,5,'#b7c7cd')});
  const coin=part(v=>{
    const silver='#cfd8df',rim='#889eae';
    for(let x=-13;x<=13;x++)for(let y=-13;y<=13;y++){const r=x*x+y*y;if(r<=(13**2))v.box(x,y,-1,x,y,1,r>144?rim:silver)}
    for(let j=0;j<39;j++){const a=j*tau/39;v.box(R(13*Math.cos(a)),R(13*Math.sin(a)),-2,R(13*Math.cos(a)),R(13*Math.sin(a)),2,j%2?'#e3e3de':'#849baa')}
    // The bald profile faces left. Reverse: descending eagle, olive branch, lunar horizon.
    ell(v,1,3,2,6,7,1,'#8c9da8');v.box(-6,2,2,-4,3,2,'#889aa9');
    line(v,[2,0,2],[2,-7,2],'#7f909e',3);line(v,[0,-5,2],[7,-8,2],'#8e9dae',3);
    line(v,[-1,9,3],[3,9,3],'#eee9df');
    line(v,[-9,-7,-2],[9,-7,-2],'#9baab3',2);
    line(v,[-9,7,-2],[-4,3,-2],'#eef0e7',2);line(v,[-5,3,-2],[0,1,-2],'#eef0e7',2);
    line(v,[8,7,-2],[4,4,-2],'#eef0e7',2);line(v,[5,4,-2],[0,1,-2],'#eef0e7',2);
    v.box(-1,-2,-2,1,3,-2,'#ebede6');v.box(-2,-3,-2,2,-3,-2,'#698d79');
    for(const [x,y] of [[-7,-1],[-6,4],[7,1],[6,5],[-4,7],[2,8]])v.set(x,y,-2,'#f7f4e4');
  });
  return(p,t)=>{const landing=step(t,1.8,2.55),dip=.8*Math.sin(Math.PI*step(t,2.55,2.93));
    pan.position.y=9-dip;coin.position.set(0,16+8*Math.sin(Math.PI*p)-6*ease(landing)-dip,0);
    coin.rotation.y=.15+Math.PI*ease(step(t,.25,1.7));coin.rotation.x=Math.PI*.47*ease(landing);coin.rotation.z=.1*Math.sin(tau*p);
  };
}
function snowperson({fixed,part}){
  fixed(v=>{platform(v,'#b8d2df','#556883',23,11);for(const x of [-20,-14,16]){v.box(x-3,1,-8,x+3,5,-3,'#5e777e');for(let i=0;i<4;i++)v.box(x-3+i,6+i,-8+i,x+3-i,6+i,-3-i,'#eef5ee');v.set(x+1,3,-2,'#e9aa66')}});
  const base=part(v=>ell(v,0,7,0,9,8,6,'#edf2ed')),mid=part(v=>{
    ell(v,0,0,0,7,7,5,'#f3f6ed');for(const y of [-3,0,3])v.set(0,y,5,'#272d33');
    for(const s of [-1,1]){line(v,[s*4,0,0],[s*14,6,0],'#5e4330',2);for(let i=1;i<=3;i++)line(v,[s*(6+2*i),i,0],[s*(8+2*i),i*2+2,1],'#455c59')}
    v.box(-5,5,-4,5,6,4,'#b03e48');v.box(4,0,4,5,5,4,'#c35259');
  }),head=part(v=>{
    ell(v,0,0,0,5,5,4,'#faf6e8');for(const x of [-2,2]){v.set(x,1,4,'#262a38');line(v,[x,2,4],[x*2,4,4],'#34394a')};
    v.box(0,0,4,0,0,6,'#e68342');v.box(-3,5,-3,3,6,3,'#533035');v.box(-2,7,-2,2,8,2,'#a13d46');
  });
  const flakes=Array.from({length:12},(_,j)=>part(v=>v.set(0,0,0,j%3?'#e1edf2':'#a9cddd')));
  return(p,t)=>{base.scale.y=.9+.1*ease(step(t,.3,.7));mid.position.y=14+12*(1-ease(step(t,.26,1.19)));head.position.y=24+10*(1-ease(step(t,1,2.35)));head.rotation.y=.34*(1-p);flakes.forEach((o,j)=>{o.position.set(-22+j*4+Math.sin(j+t)*1.5,4+((38+j*8-t*5)%29),4+j%6);o.scale.setScalar(.54)})};
}
function oscar({fixed,part}){
  fixed(v=>{platform(v,'#7a3444','#3c2234',22,11);for(const x of [-20,20])for(let i=0;i<4;i++)v.box(x-2,1,-9+i,x+2,28,-9+i,i%2?'#913747':'#632631');v.box(-21,27,-10,21,29,-10,'#ad613d')});
  const stage=part(v=>{ell(v,0,0,0,9,2,7,'#3c3040');ell(v,0,2,0,7,1,6,'#b78d4c');for(const x of [-4,0,4])v.set(x,3,0,'#302331');});
  const figure=part(v=>{
    const g='#efb656', l='#ffe08e';
    ell(v,0,23,0,3,4,2,l);line(v,[0,19,0],[0,9,0],g,3);v.box(-4,14,-1,4,19,2,g);
    for(const x of [-2,2]){line(v,[x,10,0],[x,1,0],g,2);v.box(x,1,0,x+1,1,3,l)}
    line(v,[-5,18,0],[-2,13,3],g,2);line(v,[4,18,0],[1,13,3],g,2);
    line(v,[0,2,4],[0,15,4],l);v.box(-2,15,4,2,15,4,'#df9d4b');
  });
  return(p,t)=>{stage.position.y=4-.85*Math.sin(Math.PI*p);figure.position.y=stage.position.y+2+9*(1-ease(step(t,.3,2.37)));figure.rotation.y=-.55+tau*p};
}
function bridge({fixed,part}){
  fixed(v=>{
    platform(v,'#3a7682','#233e54',28,9);
    for(let i=0;i<14;i++){let x=-28+i*4,z=-7+(i*13)%14;v.box(x,1,z,x+2,1,z,'#75a2a9')}
    v.box(-29,7,-3,29,8,3,'#644750');v.box(-28,9,-2,28,9,2,'#695760');
    for(let j=-27;j<28;j+=4)v.set(j,10,0,'#d9bfa2');
    for(const x of [-15,15]){
      for(const z of [-5,4])v.box(x-1,3,z,x+1,26,z+1,'#c04c3a');
      for(const y of [9,15,20,24])v.box(x-1,y,-5,x+1,y+1,5,'#de6b4c');
      v.box(x-2,2,-6,x+2,3,6,'#655258');
    }
    for(let x=-29;x<=29;x++)for(const z of [-5,5]){
      const y=R(12+14*(Math.abs(x)<=15?(x/15)**2:1-(Math.abs(x)-15)/15));
      v.set(x,y,z,'#e88661');if(x%3===0)v.box(x,9,z,x,y,z,'#ae614d')
    }
  });
  const car=part(v=>{v.box(-2,0,-1,2,1,1,'#e7bf6f');v.box(-1,2,-1,1,2,1,'#efcf88');for(const x of [-1,1])v.set(x,0,2,'#212e3d')});
  const fog=Array.from({length:3},(_,j)=>part(v=>ell(v,0,0,0,6-j,1,2,'#8ca5b2')));
  return(p,t)=>{car.position.set(-25+50*p,10,1);fog.forEach((o,j)=>o.position.set(-19+j*17+5*p,4+j,-7))};
}
function pool({fixed,part}){
  fixed(v=>{
    platform(v,'#7da9b8','#365873',26,12);
    v.box(-23,1,-9,23,1,9,'#3d98bc');for(const z of [-8,-4,0,4,8])for(let x=-22;x<=22;x++) v.set(x,2,z,(x< -17||x>17)?'#ca7168':x%4?'#7fb4bf':'#edf0d7');
    for(const z of [-6,-2,2,6]){v.box(-26,1,z-1,-24,3,z+1,'#edd4aa');v.set(-25,4,z,'#b84852');v.box(22,2,z-1,22,2,z+1,'#a9deee');}
  });
  const swimmer=part(v=>{v.box(-5,0,-1,0,1,1,'#dfab81');v.box(-5,0,-1,-3,1,1,'#c74b54');ell(v,1,1,0,2,1,1,'#f2bf72'); v.set(2,1,1,'#254472');});
  const arms=[-1,1].map(s=>part(v=>line(v,[0,0,0],[5,0,0],'#d49b79')));
  const drops=Array.from({length:8},()=>part(v=>v.set(0,0,0,'#b0e4ef')));
  return(p,t)=>{const x=-18+38*p;swimmer.position.set(x,2,2);swimmer.rotation.x=.12*Math.sin(t*17);
    for(const [j,o] of arms.entries()){o.position.set(x,3,1+2*j);o.rotation.z=.91*Math.sin(t*13+j*Math.PI);}
    drops.forEach((o,j)=>{const w=(p*6+j/8)%1;o.position.set(x-1-9*w,2+3*Math.sin(w*Math.PI),2+(j%2?1:-1)*(w+.3));o.scale.setScalar(.8*(1-w))});
  };
}
function bell({fixed,part}){
  fixed(v=>{
    platform(v,'#b18d73','#4f3839',21,11);
    for(const x of [-15,15]){v.box(x-2,1,-3,x+2,26,3,'#81583f');for(const y of [4,12,22])v.box(x-3,y,-4,x+3,y+1,4,'#4a3a33')}
    v.box(-17,25,-4,17,28,4,'#866447'); for(let i=-13;i<=13;i+=3)v.set(i,27,5,'#ba8a52');
  });
  const bronze=part(v=>{
    for(let y=-15;y<=-2;y++){const r=y<-12?10:y<-10?8:y<-6?7:6;
      for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++){const d=x*x+z*z;if(d>=(r-2)**2&&d<=r*r)v.set(x,y,z,y===-15||y===-12?'#b78c53':y%4===0?'#9c7243':'#ad8758')}}
    v.box(-4,-2,-4,4,-1,4,'#8b613d'); line(v,[2,-15,9],[1,-12,7],'#292631');line(v,[1,-12,7],[3,-10,7],'#292631');line(v,[3,-10,7],[2,-7,6],'#292631');
    line(v,[0,-3,0],[0,-16,0],'#6d4a31');ell(v,0,-16,0,2,2,2,'#7f5939');
  });
  return(p,t)=>{bronze.position.set(0,25,0);bronze.rotation.y=-.28+.6*p;bronze.rotation.z=.16*Math.sin(8*t)*Math.exp(-1.6*t)};
}
function chess({fixed,part}){
  fixed(v=>{platform(v,'#8b644f','#593e3c',17,17);
    for(let x=0;x<8;x++)for(let z=0;z<8;z++)v.box(-16+x*4,1,-16+z*4,-13+x*4,1,-13+z*4,(x+z)%2?'#896254':'#eddbad')});
  const piece=(v,i,c)=>{
    v.box(-1,0,-1,1,1,1,c);
    if(i===1){v.box(-1,2,0,1,5,1,c);v.box(-1,5,0,0,7,1,c);v.box(0,6,0,2,7,1,c);return;}
    v.box(0,2,0,0,5,0,c); v.box(-1,5,-1,1,5,1,c);
    if(i===4){v.box(0,6,0,0,8,0,c);v.box(-1,7,0,1,7,0,c);}
    else if(i===0) for(const x of [-1,1])for(const z of [-1,1])v.set(x,6,z,c);
    else v.set(0,6,0,c);
  };
  // Use separate motion only for the knight; the two static ranks are merged below.
  fixed(v=>{for(let i=0;i<8;i++)for(const z of [-14,-10,10,14]){
    if(i===1&&z===14)continue;const x=-14+4*i,c=z<0?'#383745':'#e0c899';
    v.box(x-1,2,z-1,x+1,3,z+1,c);v.box(x,4,z,x,6,z,c);
    if(Math.abs(z)===14){v.box(x-1,7,z,x+1,7,z,c);if(i===4){v.box(x,8,z,x,10,z,c);v.box(x-1,9,z,x+1,9,z,c)}}
  }});
  const k=part(v=>piece(v,1,'#f4dfae')),mark=part(v=>{for(const edge of [-2,2]){v.box(-2,0,edge,2,0,edge,'#dc9b50');v.box(edge,0,-2,edge,0,2,'#dc9b50')}});
  return(p,t)=>{const q=ease(step(t,.45,2.45));k.position.set(-10+4*q,2+8*Math.sin(q*Math.PI),14-8*q);k.rotation.y=.31*Math.sin(q*Math.PI);mark.position.set(-6,1.12,6);mark.visible=q>.95};
}
function matterhorn({fixed,part}){
  fixed(v=>{
    platform(v,'#798a74','#414653',24,11);
    for(let y=1;y<31;y++){const x0=R(8*y/30)-2,rx=23-y*.68,rz=10-y*.27;
      for(let x=-24;x<=24;x++)for(let z=-9;z<=9;z++){const a=Math.abs((x-x0)/rx)+.72*Math.abs(z/rz);
        if(a<=1+(rock(x,y,z)%5)*.025)v.set(x,y,z,y>15+(x+3*z)%5?'#dbe3df':rock(x,y,z)<4?'#656d78':'#8c9496')}}
    for(let x=-22;x<=20;x++){const y=R(7+9*Math.sin((x+22)/42*Math.PI)); v.box(x,y,10,x,y,11,'#60514f');if(x%4===0)v.box(x,2,11,x,y,11,'#765b50')}
    for(const x of [-21,21])for(let i=0;i<5;i++)v.box(x-3+i,3+2*i,7,x+3-i,4+2*i,9,'#42695d');
  });
  const sled=part(v=>{
    v.box(-2,0,-1,2,1,1,'#b44146');v.box(-2,-1,-1,2,-1,-1,'#a79780');v.box(-2,-1,1,2,-1,1,'#a79780');
    v.box(-1,1,0,1,2,0,'#426d86');v.set(-1,3,0,'#f6ca9d');v.set(1,3,0,'#e3a96f');
  });
  return(p,t)=>{const x=-21+40*p;sled.position.set(x,1+R(7+9*Math.sin((x+22)/42*Math.PI)),10);sled.rotation.z=Math.cos(p*Math.PI)*.42;};
}
function postal({fixed,part}){
  fixed(v=>{platform(v,'#64727f','#3d485e',25,11);
    v.box(3,1,-7,19,19,5,'#366793');v.box(2,20,-6,20,21,4,'#527aa4');v.box(5,22,-4,17,22,3,'#547fa9');
    v.box(5,14,6,17,16,6,'#9cb1b5');v.box(7,14,7,15,15,7,'#1f3a55');v.box(8,7,6,14,10,6,'#7796ad');
    for(let i=0;i<5;i++)v.box(-22+i*3,1,7,-20+i*3,1,7,'#9e9190');
  });
  const stack=Array.from({length:4},(_,j)=>part(v=>{
    const c=j%2?'#e2ccb1':'#f3e3c6';v.box(-5,-3,0,5,3,0,c);
    line(v,[-5,3,1],[0,-1,1],'#bda88c');line(v,[0,-1,1],[5,3,1],'#bda88c');
    v.box(3,1,1,4,2,1,j%2?'#ac775b':'#ad5961');
  }));
  return(p,t)=>{stack.forEach((o,j)=>{const q=ease(step(t,.27+j*.21,1.70+j*.25));o.position.set(-17+j*2+(26-j*2)*q,8+j+7*q,7.6-j*.13);o.rotation.z=(.13-j*.06)*(1-q);o.scale.y=.36+.64*(1-q);o.visible=q<.99})};
}
function hubble({fixed,part}){
  const earth=part(v=>orb(v,12,(x,y,z)=>Math.abs(y)>10?'#cedfe5': ((x*x+3*z+4*y+63)%53+53)%53<18?'#71957d':'#456d9d'));
  const scope=part(v=>{
    ell(v,0,0,0,6,3,3,'#d6cbd4');v.box(-4,-2,-2,4,2,2,'#b6bdcd');
    ell(v,5,0,0,1,3,3,'#d8d6cf');ell(v,6,0,0,1,2,2,'#36495d');v.set(7,0,0,'#82aab5');
    line(v,[0,0,-9],[0,0,9],'#bcc2cf'); 
    for(const z of [-10,5]){v.box(-3,0,z,3,0,z+5,'#b89055');for(let x=-2;x<=2;x++)for(let i=1;i<5;i++)v.set(x,1,z+i,(i+x)%2?'#6283af':'#425e8a')}
    line(v,[-3,0,0],[-5,6,0],'#ccb98b');ell(v,-5,7,0,3,1,2,'#dcc8a5');
  });
  fixed(v=>{for(let j=0;j<34;j++){const a=tau*j/34;v.set(R(-2+22*Math.cos(a)),R(13+9*Math.sin(a)),R(13*Math.sin(a)),'#596b8c')}});
  return(p,t)=>{earth.position.set(-2,13,0);earth.rotation.y=.3+t*.21;const a=tau*p+.1;scope.position.set(-2+22*Math.cos(a),13+9*Math.sin(a),13*Math.sin(a));scope.rotation.y=.6+p*1.7;scope.rotation.z=.2*Math.cos(a)};
}

const manifests={mercury,narwhal,eisenhower,snowperson,oscar,bridge,pool,bell,chess,matterhorn,postal,hubble};
function create(build,{canvas,W,H,from=0,to,lite=false}){
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:!lite,powerPreference:'low-power'});
  renderer.setClearColor(0,0);renderer.setSize(W,H,false);renderer.shadowMap.enabled=!lite;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const scene=new THREE.Scene(), mats={solid:MAT.solid(),glow:MAT.glow()};
  const part=(draw,x=0,y=0,z=0)=>{
    const v=new Vox();draw(v);const o=toObject(v,{scale:1,sky:.11,aoStrength:.69,jitter:.017},mats);
    o.position.set(x,y,z);scene.add(o);return o;
  };
  const light=new THREE.DirectionalLight(0xffdfb8,1.65);light.position.set(-26,48,34);light.castShadow=!lite;
  Object.assign(light.shadow.camera,{left:-36,right:36,top:42,bottom:-35,near:1,far:140});light.shadow.mapSize.setScalar(512);light.shadow.normalBias=.08;light.shadow.bias=-.00025;
  const rim=new THREE.DirectionalLight(0x92c7ff,1.07);rim.position.set(25,15,-24);
  scene.add(new THREE.HemisphereLight(0xd8e9ff,0x7f6264,1.36),light,rim);
  const frame=build({fixed:part,part}), aspect=W/H, vertical=Math.max(43,68/aspect);
  const camera=new THREE.OrthographicCamera(-vertical*aspect/2,vertical*aspect/2,vertical/2,-vertical/2,1,180);
  const update=(t)=>{
    const p=1-(1-step(t,.18,2.65))**2.35;
    frame(p,t); camera.position.set(16-4*ease(p),43,93);camera.lookAt(0,13.5,0);
    return {count:p===1?to:R(from+(to-from)*p),settle:step(t,2.57,2.74)*(1-step(t,2.74,2.97)),fadeIn:ease(step(t,0,.27)),fadeOut:ease(step(t,3.17,D))};
  };
  return {D,update,render:()=>renderer.render(scene,camera),dispose(){scene.traverse(o=>o.geometry?.dispose());for(const m of Object.values(mats))m.dispose();light.shadow.map?.dispose();renderer.dispose();}};
}
export const scenes=Object.fromEntries(Object.entries(manifests).map(([key,build])=>[key,{createScene:args=>create(build,args)}]));
