import * as THREE from 'three';
import { Vox, toObject, MAT } from './voxel.js';

const clamp = x => Math.max(0, Math.min(1, x));
const smooth = x => { x = clamp(x); return x*x*(3-2*x); };
const TAU = Math.PI*2;
const ivory='#fff1d5', steel='#a9bbce', gold='#ffbc4c', ink='#262536', red='#d94a38', grass='#4b8155', water='#238ab0';
function build(scene, mats, type) {
  const group = () => { const g=new THREE.Group(); scene.add(g); return g; };
  const stage=group(), prop=group();
  function shape(g, paint, x=0,y=0,z=0) {
    const v=new Vox(); paint(v); const node=toObject(v, {ao:true}, mats);
    node.position.set(x,y,z); g.add(node); return node;
  }
  const box=(g,x,y,z,X,Y,Z,c)=>shape(g,v=>v.box(x,y,z,X,Y,Z,c));
  const orb=(g,cx,cy,cz,rx,ry,rz,color)=>shape(g,v=>{
    for(let x=-rx;x<=rx;x++)for(let y=-ry;y<=ry;y++)for(let z=-rz;z<=rz;z++)
      if((x/rx)**2+(y/ry)**2+(z/rz)**2<=1.02) v.set(x,y,z,typeof color==='function'?color(x,y,z):color);
  },cx,cy,cz);
  const ground=(c=grass,d='#363648')=>shape(stage,v=>{
    for(let x=-25;x<=25;x++)for(let z=-13;z<=13;z++){
      if(Math.abs(x)+Math.abs(z)>35)continue;
      v.set(x,-3,z,d);v.set(x,-2,z,d);v.set(x,-1,z,c);
      if((x*19+z*23)%17===0)v.set(x,0,z,c);
    }
  });
  const shadows=(x=0,z=0)=>orb(stage,x,0,z,12,1,5,'#383448');
  const waves = () => shape(stage,v=>{
    for(let j=0;j<10;j++){const x=((13*j)%44)-22,z=((7*j)%22)-11;v.box(x,0,z,x+2,0,z,'#62bfd0');}
  });
  const person=(g,x,y,z,shirt,hair='#453329')=>shape(g,v=>{
    v.box(-2,0,-1,-1,3,1,ink);v.box(1,0,-1,2,3,1,ink);v.box(-2,4,-1,2,8,1,shirt);
    v.box(-3,4,-1,-3,7,1,shirt);v.box(3,4,-1,3,7,1,shirt);v.box(-1,9,-1,1,12,1,'#ca875a');
    v.box(-2,12,-1,2,13,1,hair);v.set(-1,11,2,ink);v.set(1,11,2,ink);
  },x,y,z);
  switch(type){
    case 'pumpkin': {
      ground('#ad7844'); box(stage,-13,0,-7,13,2,7,steel); const plate=box(prop,-12,2,-7,12,3,7,ink);
      orb(prop,0,10,0,13,8,8,(x,y,z)=>Math.cos(Math.atan2(z,x)*10)>.5?'#ff983d':'#e76525');
      box(prop,-1,17,-1,1,20,1,'#777b36');box(stage,15,0,2,18,8,5,steel);box(stage,14,6,6,19,9,6,ink);
      box(stage,15,7,7,18,8,7,'#8eeeac'); person(stage,-20,0,-5,'#802f32');
      return p=>{prop.position.y=12*(1-smooth(p*1.8))-.6*Math.sin(clamp((p-.56)*3)*Math.PI);prop.scale.y=1-.05*Math.sin(clamp((p-.55)*3)*Math.PI);};
    }
    case 'duck': {
      ground(water,'#1b4969');waves(); box(stage,-24,0,-13,24,1,-9,'#996143');
      for(let x=-22;x<23;x+=9)box(stage,x,0,-11,x+1,3,-9,'#ddc094');
      orb(prop,0,6,0,12,6,7,'#ffc83b');orb(prop,7,13,0,6,6,5,'#ffe15a');
      box(prop,11,11,-3,16,13,3,'#fb712b');box(prop,8,15,4,9,16,5,ink);
      orb(prop,-3,7,6,5,3,2,'#f6ad28');box(prop,-12,7,-1,-10,11,1,gold);
      return (p,t)=>{prop.position.x=-9+16*p;prop.position.y=.55*Math.sin(t*8);prop.rotation.z=.06*Math.sin(t*7);};
    }
    case 'bottle': {
      ground(water);waves();
      shape(stage,v=>{for(let x=10;x<=25;x++)for(let z=-13;z<=13;z++){
        if(x>14+Math.round(Math.sin(z*.3)*4))v.set(x,0,z,'#d4b483');
        else if(x>12+Math.round(Math.sin(z*.3)*4))v.set(x,0,z,'#8ed1cb');
      }});
      orb(prop,0,2,0,7,3,3,'#4e9674');
      box(prop,5,1,-1,11,3,1,'#75b58d');box(prop,10,1,-1,12,3,1,'#ac7447');
      box(prop,-3,3,2,2,4,3,'#dec798');
      return (p,t)=>{prop.position.set(-11+24*p,1+.55*Math.sin(t*8)*(1-p),4);prop.rotation.z=.16*Math.sin(t*8)*(1-p);};
    }
    case 'paper': {
      ground('#6c6764'); shape(stage,v=>{for(let x=-23;x<=23;x++)if(x%6<3)v.box(x,0,0,x,0,1,ivory);});
      shape(prop,v=>{for(let x=-9;x<=10;x++){
        const w=Math.ceil((10-x)*.58);for(let z=-w;z<=w;z++) if(x>=-6||Math.abs(z)>3)v.set(x,Math.floor(Math.abs(z)/4),z,z>0?ivory:'#aab8d4');
        v.box(x,-1,0,x,0,0,'#e4e9f2');
      }});
      return p=>{prop.position.set(-19+38*p,2+12*Math.sin(Math.PI*p),-2+4*p);prop.rotation.z=.22*Math.cos(Math.PI*p);};
    }
    case 'voyager': {
      const disk=shape(prop,v=>{for(let x=-11;x<=11;x++)for(let y=-11;y<=11;y++){
        const r=Math.hypot(x,y);if(r>11.2)continue;
        v.box(x,y,-1,x,y,1,r>10?'#fadd8c':Math.round(r)%2?gold:'#b98241');
      }v.box(-1,-1,2,1,1,2,ink);});
      shape(stage,v=>{for(let x=-11;x<=8;x++)for(let z=-8;z<=7;z++){
        const r=Math.hypot(x+2,z);if(r<9)v.set(x,17-Math.round(r*r/34),z,r>8?steel:ivory);
      }v.box(-3,2,-2,1,13,3,steel);v.box(-5,1,-4,3,5,5,'#64677f');v.box(1,4,-1,19,4,0,steel);v.box(17,3,-1,20,5,1,'#9b544c');});
      return p=>{prop.position.set(13,9+4*p,8);disk.rotation.y=-.8+2.1*p;disk.rotation.z=TAU*p;};
    }
    case 'library': {
      ground('#ab754e'); const sp=['#a83b43','#345b83','#69814b','#b68e45','#4b416f'];
      shape(stage,v=>{for(const x of [-21,-2,17])v.box(x,0,-10,x+1,23,-3,'#67382d');
        for(const h of [1,8,15,22])v.box(-22,h,-11,19,h,-2,'#b47b4b');
        for(let x=-19;x<17;x+=2)if(x!==5)for(const h of [2,9,16]){
          const c=sp[Math.abs(x+h)%sp.length];v.box(x,h,-8,x,h+3+Math.abs(x)%3,-3,c);v.set(x,h+1,-2,gold);}
      });
      box(prop,-3,-1,-2,3,1,3,'#7c304f');box(prop,-2,0,-1,2,0,4,ivory);box(prop,-3,1,-1,-2,1,2,gold);
      return p=>{prop.position.set(12-6*p,5+7*p,10-11*p);prop.rotation.z=(1-p)*.56;};
    }
    case 'rubber': {
      ground('#6e8285');box(stage,15,0,-10,21,22,-5,'#645041');
      box(stage,-3,21,-8,21,23,-6,gold);box(stage,1,11,-8,1,21,-8,steel);
      const bands=['#cf745c','#cc9381','#d4ad88','#edac47','#8bbd8d','#9a7187'];
      orb(prop,0,0,0,11,11,10,(x,y,z)=>bands[Math.abs(Math.round(Math.sin(y*.44+x*.25)*7+Math.cos(z*.55-x*.3)*9))%6]);
      return p=>{prop.position.set(1,11+6*p,2);prop.rotation.z=.34*p;};
    }
    case 'eiffel': {
      ground('#81936b');shape(stage,v=>{
        for(let y=0;y<=31;y++){
          const s=Math.max(1,Math.round(12*Math.exp(-y/12))), w=y<13?2:1;
          for(const a of [-1,1])for(const b of [-1,1])v.box(a*s-w,y,b*s-w,a*s+w,y,b*s+w,'#be9965');
          if(y===7||y===13||y===24) v.box(-s-2,y,-s-2,s+2,y+1,s+2,'#d2b384');
          if(y%3===0){v.box(-s,y,-s,s,y,-s,'#855d50');v.box(-s,y,s,s,y,s,'#855d50');}
        }v.box(0,30,0,0,35,0,ivory);
      });
      box(prop,-2,0,-1,2,2,1,'#e09840');box(prop,-1,1,2,1,2,2,'#fff0bb');
      return p=>prop.position.set(10*(1-p),1+28*p,10*(1-p)+1);
    }
    case 'scarf': {
      ground('#55565e'); shape(stage,v=>{for(let x=-24;x<24;x+=4)v.box(x,0,11,x+1,0,12,ivory);v.box(17,0,-11,18,18,-10,steel);v.box(17,0,9,18,18,10,steel);v.box(17,16,-10,18,18,10,red);});
      person(prop,0,0,0,'#2b849e');
      const scarf=Array.from({length:12},(_,j)=>box(prop,0,0,0,1,1,1,['#fba732','#e44e49','#5ba79d','#e9cf8f'][j%4]));
      const needles=[box(prop,1,7,4,6,7,4,steel),box(prop,-5,7,4,0,7,4,steel)];
      return (p,t)=>{prop.position.set(-14+26*p,Math.abs(Math.sin(t*18))*.72,3);scarf.forEach((s,j)=>{s.visible=j<=p*12;s.position.set(-2-j,8+Math.sin(t*8-j*.52)*1.1-j*.18,2);}); needles[0].rotation.z=.14*Math.sin(t*20);needles[1].rotation.z=-needles[0].rotation.z;};
    }
    case 'iphone': {
      ground('#5f5362');shadows();
      shape(prop,v=>{v.box(-8,0,-2,8,25,2,ink);v.box(-8,1,-2,-8,24,2,steel);v.box(8,1,-2,8,24,2,steel);
        v.box(-6,5,3,6,22,3,'#356597');v.box(-2,1,3,2,3,3,'#414357');v.box(-1,24,3,1,24,3,steel);});
      const icons=[];for(let y=7;y<22;y+=4)for(let x=-5;x<=5;x+=4)icons.push(box(prop,x,y,4,x+1,y+1,4,[red,grass,gold,water][(x+y+50)%4]));
      return (p,t)=>{prop.rotation.y=-.8+.62*p;prop.position.y=2+p*2;icons.forEach((o,j)=>o.visible=p*icons.length>=j);};
    }
    case 'dream':
    case 'penalty': {
      const basket=type==='dream'; ground(basket?'#b9804e':'#5c9a55');
      shape(stage,v=>{const x=16;if(basket){
          v.box(x+5,0,-4,x+6,21,-3,ink);v.box(x+2,17,-7,x+3,23,1,ivory);
          for(let a=0;a<TAU;a+=.3){v.set(x+Math.round(2.8*Math.cos(a)),17,-3+Math.round(2.8*Math.sin(a)),red);
            v.set(x+Math.round(2.0*Math.cos(a)),14,-3+Math.round(2.0*Math.sin(a)),ivory);}
        }else{
          v.box(x,0,-9,x,12,-8,ivory);v.box(x,0,8,x,12,9,ivory);v.box(x,11,-9,x,12,9,ivory);
          for(let y=0;y<12;y+=2) v.box(x+5,y,-9,x+5,y,9,steel);
          for(let z=-8;z<=8;z+=3)v.box(x+5,0,z,x+5,11,z,steel);
          v.set(-13,0,0,ivory);
        }});
      person(stage,-19,0,-2,basket?'#263e80':'#b5444c');orb(prop,0,0,0,2,2,2,(x,y,z)=>basket?(y===0?ink:'#f58742'):((x+y+z)%3===0?ink:ivory));
      return (p)=>{const k=smooth(p*1.3);prop.position.set(-15+31*k,basket?8+9*k+11*Math.sin(Math.PI*k)-5*smooth((p-.79)*5):2+7*Math.sin(Math.PI*k),basket?-3:0);prop.rotation.z=-k*TAU;};
    }
    case 'hope': {
      ground('#554563');box(stage,-11,0,-7,11,6,7,'#795b56');box(stage,-12,6,-8,12,7,8,'#b89a83');
      shape(prop,v=>{for(let y=-10;y<=7;y++){const r=Math.min(8,Math.ceil((y+11)*.72),24-y*2);
        for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++){if(Math.abs(x)+Math.abs(z)>r*1.58)continue;
          v.set(x,y,z,z>=0?(x>0?'#1d6bba':'#4fc1ec'):(x<0?'#17387e':'#315eb9'));}}
        for(let j=0;j<18;j++){const a=TAU*j/18;v.set(Math.round(11*Math.cos(a)),0,Math.round(11*Math.sin(a)),ivory,true);}
      });
      return (p,t)=>{prop.position.y=16+2*p; prop.rotation.y=p*1.4;prop.rotation.z=.18*Math.sin(t*2);};
    }
    case 'frozen': {
      ground('#bbdfe8','#4d7797');const ice=[];
      for(const [x,h,z] of [[-14,13,-6],[-8,20,-9],[0,26,-10],[9,18,-9],[15,11,-7]]){
        ice.push(shape(stage,v=>{for(let y=0;y<=h;y++){const w=y>h-5?1:3;v.box(-w,y,-w,w,y,w,y%3===0?'#a9effd':'#60afdc');v.set(w,y,w,'#ddf8ff');}},x,0,z));
      }
      shape(prop,v=>{for(let y=1;y<=13;y++){const w=y<6?5:y<10?3:2;v.box(-w,y,-2,w,y,2,y%3===0?'#78deef':'#358cbe');
        if(y<10)v.box(-w-1,y,-4,w+1,y,-3,'#92d8eb');}
        v.box(-2,14,-1,2,18,2,'#f2c1a0');v.box(-3,18,-2,3,20,1,'#f5e2ae');
        v.box(2,12,0,4,19,1,'#e2bf87');v.box(-6,13,0,-3,14,1,'#cbe8eb');v.box(3,12,0,6,13,1,'#cbe8eb');
        v.set(-1,17,3,'#2e4e77');v.set(1,17,3,'#2e4e77');
      });
      return p=>{prop.position.z=7;prop.rotation.y=-.35+.5*p;ice.forEach((o,j)=>o.scale.y=.15+.85*smooth(p*1.75-j*.08));};
    }
    case 'home': {
      ground('#ccdbe2');
      function front(v,y,c){v.box(-13,y,-7,13,y,7,c);}
      const walls=shape(prop,v=>{
        for(let y=0;y<16;y++)front(v,y,y%3===0?'#a65c52':'#873e38');
        for(const x of [-9,-3,3,9])for(const y of [5,12]){v.box(x-1,y-1,8,x+1,y+1,8,gold);v.box(x,y-1,9,x,y+1,9,ivory);}
        v.box(-2,0,8,2,6,8,'#592934');v.box(-3,7,8,3,8,9,ivory);v.box(-3,0,9,3,0,12,steel);
      });
      const roof=shape(prop,v=>{for(let y=16;y<=25;y++){const w=24-y;v.box(-14,y,-Math.max(0,w),14,y,Math.max(0,w),y%3===0?ivory:'#443746');}v.box(-11,20,-5,-8,27,-2,'#8e493b');});
      for (const x of [-19,19])shape(stage,v=>{for(let y=0;y<10;y++)v.box(x-Math.floor((10-y)/3),y,-2,x+Math.floor((10-y)/3),y,2,y%3===0?ivory:grass);});
      return p=>{walls.scale.y=.22+.78*smooth(p*2.5);roof.position.y=9*(1-smooth((p-.3)*2.2));roof.visible=p>.15;};
    }
    case 'canyon': {
      ground(water);
      shape(stage,v=>{for(let x=-25;x<=25;x++){const r=Math.round(Math.sin(x*.17)*3);
        for(const side of [-1,1])for(let y=0;y<14;y++){
          const limit=Math.min(12,3+Math.floor(y*.53)+Math.abs((x+27)%8-4)%2);
          for(let z=limit;z<=13;z++)v.set(x,y,z*side+r,y>10?'#db9b62':y%4===0?'#874735':'#b86a49');
        }}});
      box(prop,-3,0,-2,3,0,2,'#de6543');box(prop,-2,1,-1,2,1,1,'#e6b245');
      box(prop,0,2,-4,0,2,4,ivory);
      return (p,t)=>{const x=-23+46*p;prop.position.set(x,1+Math.sin(t*10)*.24,Math.sin(x*.17)*3);prop.rotation.y=-.48*Math.cos(x*.17);};
    }
    case 'ginger': {
      ground('#e5cda7','#986b4d');
      shape(stage,v=>{v.box(-19,0,-8,19,13,8,'#a65e35');
        v.box(-3,0,8,3,9,9,'#783c32');v.box(-4,9,8,4,10,9,ivory);
        for(const x of [-13,13]){v.box(x-3,4,9,x+3,9,9,gold);v.box(x,4,10,x,9,10,ivory);}
        for(const x of [-18,18])for(let y=0;y<14;y++)v.set(x,y,9,y%3===0?red:ivory);
      });
      shape(prop,v=>{for(let y=13;y<=22;y++){const z=22-y;v.box(-20,y,-z,20,y,z,'#a8593b');v.box(-20,y,z,20,y,z,y%2===0?ivory:'#eabb8e');}
        for(let x=-18;x<=18;x+=4)v.box(x,22,0,x+1,23,0,x%3===0?red:grass);
      });
      return p=>{prop.position.y=12*(1-smooth(p*1.36));prop.rotation.z=.18*(1-p)*Math.sin(p*8);};
    }
    case 'clockface': {
      ground('#7c7174');const tan='#c19a61';
      shape(stage,v=>{
        v.box(-11,0,-6,11,25,0,tan);v.box(-13,3,-5,13,4,1,'#e6ba7c');v.box(-12,26,-6,12,28,1,tan);
        for(let k=0;k<7;k++)v.box(-10+k,29+k,-5+k,10-k,29+k,1-k,'#695149');
        v.box(0,35,-2,0,39,-2,tan);
        for(let x=-9;x<=9;x++)for(let y=-9;y<=9;y++){
          const r=Math.hypot(x,y);if(r>9.5)continue;v.set(x,y+16,2,r>8?gold:((x+y)%5===0?'#e9c98d':ivory),r<=8);if(r>6&&r<8&&Math.abs(Math.sin(Math.atan2(y,x)*6))<.35)v.set(x,y+16,3,ink);
        }
      });
      box(prop,0,0,0,0,7,0,ink);box(prop,-4,0,0,0,0,0,ink);prop.position.set(0,16,4);
      return p=>{prop.rotation.z=-TAU*p*.88;};
    }
  }
  throw new Error('Unknown weekend scene: '+type);
}
const D=3.5;
function make(type) {
  return ({ canvas,W,H,from=0,to,lite })=>{
    const scene=new THREE.Scene();
    const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:!lite});
    renderer.setPixelRatio(Math.min(lite?1:2,globalThis.devicePixelRatio||1));
    renderer.setSize(W,H,false);renderer.setClearColor(0x000000,0);
    const a=W/H, h=Math.max(30,34/a), camera=new THREE.OrthographicCamera(-h*a,h*a,h,-h,1,330);
    const target=new THREE.Vector3(0,13,0);
    const light=new THREE.DirectionalLight(0xffdfa4,2.35);light.position.set(-32,57,35);scene.add(light);
    const rim=new THREE.DirectionalLight(0x83b8ff,1.7);rim.position.set(27,17,-27);scene.add(rim);
    scene.add(new THREE.HemisphereLight(0xd4e2ff,0x523446,1.7));
    const mats={solid:MAT.solid(),glow:MAT.glow()};
    const motion=build(scene,mats,type);
    return {D,update(t){
      const p=1-(1-clamp((t-.16)/2.49))**2;
      motion(p,t);camera.position.set(46-5*p,33-2*p,91);camera.lookAt(target);
      camera.zoom=1+.055*smooth((t-2.3)/.6);camera.updateProjectionMatrix();
      return {count:Math.round(from+(to-from)*p),settle:Math.sin(clamp((t-2.65)/.29)*Math.PI),fadeIn:smooth(t/.19),fadeOut:1-smooth((t-3.17)/.33)};
    },render(){renderer.render(scene,camera);},dispose(){scene.traverse(o=>o.geometry?.dispose());mats.solid.dispose();mats.glow.dispose();renderer.dispose();}};
  };
}
export const scenes=Object.fromEntries(['pumpkin','duck','bottle','paper','voyager','library','rubber','eiffel','scarf','iphone','dream','hope','frozen','home','canyon','penalty','ginger','clockface'].map(k=>[k,make(k)]));
