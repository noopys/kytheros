import * as THREE from 'three';
import { Vox, toObject } from './voxel.js';
import { person } from './models.js';
const sat=x=>Math.max(0,Math.min(1,x));
const at=(t,a,b)=>sat((t-a)/(b-a));
const ease=x=>x*x*(3-2*x);
const out=x=>1-(1-x)**3;
const mix=(a,b,x)=>a+(b-a)*x;
function stage({canvas,W,H,from=0,to=0,lite=false},build,target=[0,7,0],offset=[15,12,44]){
 const r=new THREE.WebGLRenderer({canvas,alpha:true,antialias:!lite,powerPreference:'high-performance'});
 r.setSize(W,H,false);r.setClearColor(0,0);
 const s=new THREE.Scene(), a=W/H, half=Math.max(13.6,16.7/a);
 const c=new THREE.OrthographicCamera(-half*a,half*a,half,-half,1,170);
 c.position.set(...target).add(new THREE.Vector3(...offset));c.lookAt(...target);
 s.add(new THREE.HemisphereLight('#e6efff','#6b4b72',2.3));
 [['#fff0d5',2.3,[-15,32,24]],['#85b6ff',1.3,[16,18,-20]]].forEach(([color,n,p])=>{const l=new THREE.DirectionalLight(color,n);l.position.set(...p);s.add(l);});
 const boxGeo=new THREE.BoxGeometry(), mats=new Map();
 function box(p,color,x,y,z,w,h,d){
  if(!mats.has(color))mats.set(color,new THREE.MeshStandardMaterial({color,roughness:.9}));
  const b=new THREE.Mesh(boxGeo,mats.get(color));b.position.set(x,y,z);b.scale.set(w,h,d);p.add(b);return b;
 }
 function group(p=s){const g=new THREE.Group();p.add(g);return g;}
 function vox(p,v,x=0,y=0,z=0,k=1){const o=toObject(v,{jitter:.035});o.position.set(x,y,z);o.scale.setScalar(k);p.add(o);return o;}
 const tick=build({s,box,group,vox});
 return {D:3.6,update(t){const u=out(at(t,.11,2.72));tick(t,u);return {count:u===1?to:Math.round(mix(from,to,u)),settle:Math.sin(Math.PI*at(t,2.72,3)),fadeIn:ease(at(t,0,.22)),fadeOut:ease(at(t,3.3,3.6))};},render(){r.render(s,c);},dispose(){const geos=new Set([boxGeo]),materials=new Set(mats.values());s.traverse(o=>{if(o.isMesh){geos.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});geos.forEach(x=>x.dispose());materials.forEach(x=>x.dispose());r.dispose();}};
}
export const createYoyoScene=o=>stage(o,({s,box,group,vox})=>{
 const steel='#fcb241', ink='#382e4b',plat=new Vox();
 for(let x=-15;x<=15;x++)for(let z=-5;z<=5;z++){plat.set(x,-1,z,'#67537a');plat.set(x,0,z,(x*11+z*7)%13===0?'#c39f9a':'#9a7b8b');}
 vox(s,plat,0,-1);box(s,'#655276',4,-.41,1,10,.13,3);
 box(s,steel,-9,1,0,10,2,4);box(s,ink,-9,-.15,0,8,1.6,4.8);
 box(s,steel,-12,2.8,0,3,2.4,3.6);box(s,'#659bb6',-12,3,1.9,2,.95,.22);
 for(const x of [-12,-9,-6])for(const z of [-2.5,2.5])box(s,'#292036',x,.1,z,2.3,1.8,.7);
 const beam=(p,color,x,y,X,Y,z,w)=>{const b=box(p,color,(x+X)/2,(y+Y)/2,z,w,Math.hypot(X-x,Y-y),w);b.rotation.z=Math.atan2(x-X,Y-y);return b;};
 beam(s,'#e89735',-10,3,4,18,0,1.23);beam(s,steel,-10,3.3,4,18,-.8,.42);beam(s,ink,-7,1.8,-4,9,0,.55);
 const yoyo=group(), shape=new Vox();
 for(let x=-5;x<=5;x++)for(let y=-5;y<=5;y++){
   const d=Math.hypot(x,y),ang=Math.atan2(y,x);
   if(d<=5.1)for(const z of [-2,-1,1,2])shape.set(x,y,z,d>4.1?'#109bca':d>3.5?'#2251a0':'#327ad0');
   if(d<1.6)shape.set(x,y,3,'#ffdb72');
   else if(d<4.05&&d>2&&Math.cos(ang*5)>.66)shape.set(x,y,3,'#ffda69');
   if(d<1.65)shape.set(x,y,0,'#325c82');
 }
 vox(yoyo,shape,.0,0,0,.87);const rope=box(s,'#f4dabc',4.25,0,0,.18,1,.18);
 for(const [x,z] of [[-1,4],[10,-3],[12,-2]]){box(s,'#ff9a44',x,0,z,.7,1,.7);box(s,'#fff0c0',x,.1,z,.77,.2,.77);}
 return t=>{const down=at(t,.22,1.37),up=at(t,1.37,2.65),Y=15-11*down**2+4.2*out(up);yoyo.position.set(4.25,Y,0);yoyo.rotation.z=-down*4.4+up*1.4;rope.scale.y=18-Y;rope.position.y=(18+Y)/2;};
},[0,8.3,0],[8,7,42]);
export const createBaseballScene=o=>stage(o,({s,box,group,vox})=>{
 const field=new Vox();for(let x=-15;x<=15;x++)for(let z=-8;z<=10;z++){
   const d=Math.abs(x)+Math.abs(z-2),g=(Math.floor((x+15)/3)%2?'#457840':'#3e6d3b');
   field.set(x,-1,z,'#665367');field.set(x,0,z,d>=6&&d<=8?'#ca8859':g);
 }
 vox(s,field,0,-1);for(const [x,z] of [[0,10],[8,2],[0,-6],[-8,2]])box(s,'#ffedda',x,-.38,z,.75,.25,.75);
 const line=(x,z,X,Z)=>{const b=box(s,'#e7deba',(x+X)/2,-.38,(z+Z)/2,.12,.13,Math.hypot(X-x,Z-z));b.rotation.y=Math.atan2(X-x,Z-z);};
 line(0,10,15,-5);line(0,10,-15,-5);box(s,'#e0ad88',0,-.38,1,2.7,.22,2.2);
 // McCoy Stadium-inspired backstop lights and manual inning board.
 for(const x of [-12,12]){box(s,'#727e9d',x,4,-9,.25,9,.25);box(s,'#405372',x,8.7,-9,4,1.05,.44);for(let k=-1;k<=1;k++)box(s,'#fff2ad',x+k*1.2,8.7,-8.7,.75,.62,.2);}
 box(s,'#234946',0,3.1,-9,9,3.4,.8);
 for(let k=-3;k<=3;k++)for(let j=0;j<2;j++)box(s,(k+j)%2?'#efb46a':'#ffe0a4',k*1.04,2.52+j*1.12,-8.54,.41,.53,.19);
 const batter=group(), runner=group(), pitcher=group();
 vox(batter,person({shirt:'#eee3d1',pants:'#e8e0d6',hat:'cap',hatColor:'#9b323c'}),-.32,0,0,.45);
 vox(runner,person({shirt:'#eee3d1',hat:'cap',hatColor:'#9b323c'}),-.32,0,0,.43);
 vox(pitcher,person({shirt:'#b45251',hat:'cap'}),-.32,0,0,.44);
 batter.position.set(-1.6,-.46,9.5);pitcher.position.set(0,-.44,1);
 const swing=group(batter);swing.position.set(.35,1.25,.2);box(swing,'#f5c184',.7,.22,0,1.72,.21,.23);
 const ball=box(s,'#fff8dc',0,0,0,.41,.41,.41);
 return t=>{const pitch=at(t,.28,.91),hit=at(t,.91,2.38),run=at(t,1.03,2.67);ball.position.set(hit?mix(0,13,hit):0,hit?1.2+10*Math.sin(Math.PI*hit):mix(1.5,1.2,pitch),hit?mix(9.5,-7,hit):mix(1,9.5,pitch));ball.visible=hit<.96;swing.rotation.y=-.85+3.3*ease(at(t,.74,1.07));batter.rotation.y=-.3+1.25*ease(at(t,.76,1.2));pitcher.rotation.x=.18*Math.sin(Math.PI*pitch);runner.position.set(mix(-8,0,run),-.45+.24*Math.abs(Math.sin(run*12*Math.PI)),mix(2,10,run));runner.rotation.y=.72;runner.rotation.z=-.14*Math.sin(Math.PI*run);};
},[0,3,0],[3,24,40]);
export const createGatewayScene=o=>stage(o,({s,box,group,vox})=>{
 const land=new Vox();for(let x=-15;x<=15;x++)for(let z=-5;z<=7;z++){land.set(x,-2,z,'#5d7180');land.set(x,-1,z,z>2?(x%3?'#317b99':'#3a89ac'):(z===1?'#dac5a2':'#6f966e'));}vox(s,land);
 const arch=new Vox();
 // Tapered, weighted catenary silhouette in stainless steel.
 for(let x=-10;x<=10;x++){
   const X=Math.abs(x),Y=Math.round(19*(1-(Math.cosh(X*.162)-1)/(Math.cosh(1.62)-1)));
   const prev=Math.round(19*(1-(Math.cosh(Math.min(10,X+1)*.162)-1)/(Math.cosh(1.62)-1)));
   for(let y=prev;y<=Y+1;y++)for(let z=-1;z<=(X>7?1:0);z++){
     arch.set(x,y,z,z>=0?'#d0deed':'#8da7bf');
     if(X>6)arch.set(x+(x>0?1:-1),y,z,'#b5c9dc');
   }
 }
 const gateway=vox(s,arch,0,0,-.7);
 const tree=new Vox();for(let y=0;y<3;y++)tree.set(0,y,0,'#775845');
 for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++)for(let y=2;y<=4;y++)if(Math.abs(x)+Math.abs(z)+Math.abs(y-3)<3)tree.set(x,y,z,y===4?'#8dac6d':'#507b68');
 for(const [x,z] of [[-13,-2],[13,-3],[-6,-4],[4,-4],[7,-3]])vox(s,tree,x,0,z,.55);
 const boat=group();box(boat,'#e5d8bc',0,0,0,4.2,.5,1.3);box(boat,'#b74f4c',0,-.33,0,3.9,.25,1.21);box(boat,'#fff1d7',-.4,.42,0,2.6,.45,1);box(boat,'#455f74',-1,.84,0,.32,.65,.32);
 for(let j=0;j<4;j++)box(boat,'#8fc7d0',-1.37+j*.58,.44,.53,.28,.22,.14);
 const wakes=Array.from({length:6},(_,j)=>box(s,j%2?'#80c2ce':'#4c9cb8',0,-.47,0,.8,.12,.17));
 return t=>{const travel=ease(at(t,.21,2.7));gateway.position.y=-.35+.35*travel;boat.position.set(mix(-11,10,travel),-.16+.09*Math.sin(t*4),4.8);wakes.forEach((b,j)=>{b.position.x=boat.position.x-2.6-j*.52;b.position.z=4.8+(j%2?.34:-.34)*(1+j*.18);b.scale.x=.8-j*.08;});};
},[0,8.5,0],[8,6,44]);
