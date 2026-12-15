import * as T from 'three';
import { Vox, mesh, hash3 } from './voxel.js';

const D = 3.46;
const clamp = x => Math.min(1, Math.max(0, x));
const phase = (t, start, end) => clamp((t - start) / (end - start));
const ease = t => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;
const box = (...args) => new Vox().box(...args);
const round = (v, cx, cy, cz, rx, ry, rz, color) => {
  for (let x = -rx; x <= rx; x++) for (let y = -ry; y <= ry; y++) for (let z = -rz; z <= rz; z++)
    if ((x / rx) ** 2 + (y / ry) ** 2 + (z / rz) ** 2 <= 1) v.set(cx + x, cy + y, cz + z, typeof color === 'function' ? color(x,y,z) : color);
  return v;
};

function stage({canvas, W, H, from = 0, to, lite}, config, build) {
  const renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:!lite, powerPreference:'high-performance'});
  renderer.setSize(W, H, false);
  renderer.setClearColor(0, 0);
  const scene = new T.Scene();
  const aspect = W / H;
  const hh = Math.max(config.height, config.width / aspect);
  const camera = new T.OrthographicCamera(-hh*aspect,hh*aspect,hh,-hh,1,700);
  const light = new T.DirectionalLight(config.key ?? '#fff0d7', 2.25);
  light.position.set(-36,70,35);
  const rim = new T.DirectionalLight(config.rim ?? '#98b7ff',1.0);
  rim.position.set(42,15,-38);
  scene.add(light,rim,new T.HemisphereLight('#e4f8ff',config.ground ?? '#433044',2.0));
  const ink = new T.MeshStandardMaterial({vertexColors:true,roughness:.83});
  const glow = new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const model = (vox, parent=scene) => {
    const group = new T.Group(); parent.add(group);
    const {solid,glow:g} = mesh(vox,{jitter:.09,aoStrength:1,sky:.11});
    if (solid) group.add(new T.Mesh(solid,ink));
    if (g) group.add(new T.Mesh(g,glow));
    return group;
  };
  const tick = build(model,scene);
  const update = t => {
    const p = phase(t,.16,2.68);
    const travel = 1 - (1-p)**2.2;
    const turn = config.yaw + ease(phase(t,0,2.6)) * .105;
    camera.position.set(Math.sin(turn)*106, config.look+config.raise, Math.cos(turn)*106);
    camera.lookAt(0,config.look,0);
    tick(t);
    return {count: p===1 ? to : Math.round(mix(from,to,travel)), fadeIn:ease(phase(t,0,.20)), fadeOut:ease(phase(t,3.20,D)), settle:0};
  };
  update(0);
  return {D,update,render:()=>renderer.render(scene,camera),dispose(){
    scene.traverse(o=>o.geometry?.dispose()); ink.dispose(); glow.dispose(); renderer.dispose(); renderer.forceContextLoss();
  }};
}

export function apollo(opts) {
  return stage(opts,{width:32,height:25,yaw:.43,look:15,raise:42,key:'#faf0dd',rim:'#9aabed',ground:'#47485b'}, model=>{
    const floor = new Vox();
    for(let x=-28;x<=28;x++)for(let z=-15;z<=16;z++) {
      if ((x/29)**2 + (z/17)**2>1.04) continue;
      const crater=Math.hypot(x-16, z+3);
      let y=crater<5?-2:crater<6?-1:0;
      const c=['#757889','#8d8f99','#a5a7ad','#9498a7'][Math.floor(hash3(x,z,10)*4)];
      floor.box(x,-3,z,x,y,z,c);
    }
    for(let i=0;i<24;i++){
      const x=Math.round(hash3(i,190,3)*48-24),z=Math.round(hash3(i,41,3)*23-11);
      if (Math.hypot(x,z)>11) floor.set(x,1,z,'#aaacb9');
    }
    floor.box(-19,1,-4,-19,11,-4,'#b4bdda')
      .box(-18,7,-4,-11,11,-4,(x,y)=>y%2 ? '#db5461':'#fbf3dc')
      .box(-18,9,-3,-15,11,-3,'#244d97').set(-17,10,-2,'#f6f6ff',true);
    model(floor);
    const descent = new Vox().box(-5,4,-4,5,8,4,(x,y,z)=>((x+z)%3===0?'#d29435':'#ffca62'))
      .box(-4,3,-3,4,4,3,'#322d37').box(-7,5,-2,7,7,2,'#efa840');
    for(const x of [-1,1])for(const z of [-1,1]){
      descent.line([x*4,6,z*3],[x*9,1,z*7],'#d6b88b');
      descent.line([x*3,4,z*2],[x*9,1,z*7],'#8f765d');
      descent.box(x*9-1,1,z*7-1,x*9+1,1,z*7+1,'#d7c7ae');
    }
    descent.box(5,2,4,5,6,4,'#c3c8cf').box(7,2,4,7,6,4,'#d4d9da');
    for(let y=2;y<=6;y+=2) descent.box(5,y,4,7,y,4,'#e7d9bb');
    const base=model(descent);
    const cabin=new Vox().box(-4,9,-3,4,14,3,'#c0c5d1')
      .box(-3,10,4,3,13,4,'#ccd0d9').box(-2,11,5,-1,12,5,'#171e35')
      .box(1,11,5,2,12,5,'#171e35').set(-2,12,5,'#4b6085').set(1,12,5,'#4b6085')
      .box(-2,15,-3,3,15,2,'#d9d4b8').box(-4,10,-5,4,13,-3,'#777c8b')
      .line([1,15,-1],[5,19,-1],'#b4bcca').box(4,18,-3,7,19,0,'#cfcfd7')
      .box(-4,14,1,-4,18,1,'#b4bcca').set(-4,18,1,'#ffebbc',true);
    const top=model(cabin);
    const grains=Array.from({length:18},(_,j)=>model(box(0,0,0,0,0,0,j%3===0?'#d2b68e':'#aaa3a9')));
    const flame=model(new Vox().box(-1,-3,-1,1,0,1,'#ff8e44',true).box(0,-5,0,0,1,0,'#fff2bf',true));
    const earth=round(new Vox(),0,0,0,4,4,4,(x,y,z)=>hash3(x,y,z)<.22?'#8fbcad':'#3f85c8');
    const globe=model(earth); globe.position.set(-21,27,-12);
    return t=>{
      const land=ease(phase(t,.08,1.16));
      const lift=phase(t,1.84,2.73);
      base.position.y=13*(1-land);
      top.position.y=base.position.y+lift**1.6*21;
      flame.position.set(0,8+top.position.y,0);
      flame.visible=lift>0 && lift<.99;
      flame.scale.y=.65+.2*Math.sin(t*60);
      const dust=phase(t,1.0,1.88);
      grains.forEach((g,j)=>{
        const a=(j/18)*Math.PI*2;
        const r=7+dust*(5+5*hash3(j,45,2));
        g.visible=dust>0&&dust<1;
        g.position.set(Math.cos(a)*r,1+Math.sin(dust*Math.PI)*(1+3*hash3(j,2,2)),Math.sin(a)*r*.68);
        g.scale.setScalar(.8*(1-.65*dust));
      });
      globe.rotation.y=t*.18;
    };
  });
}

export function pizza(opts) {
  return stage(opts,{width:35,height:22,yaw:.44,look:5,raise:76,key:'#fff0dc',rim:'#a8c1fe',ground:'#4b3333'},model=>{
    const tray=new Vox().box(-31,-3,-20,31,-1,20,'#435261')
      .box(-29,-1,-18,29,0,18,'#e1dad6')
      .box(-27,1,-15,27,2,15,(x,y,z)=>hash3(x,y,z)>.3?'#e4a55f':'#d69550')
      .box(-25,2,-13,25,2,13,'#f5bf7b');
    for(const x of [-29,29]) tray.box(x,0,-18,x,1,18,'#8ca0ad');
    for(const z of [-18,18]) tray.box(-29,0,z,29,1,z,'#8ca0ad');
    model(tray);
    const strips=Array.from({length:17},(_,j)=>{
      const x=-24+j*3;
      const a=new Vox().box(0,0,-12,2,0,12,(x,y,z)=>hash3(x+j,j,z)>.17?'#c84429':'#ab2c22');
      const cheese=new Vox();
      for(let z=-12;z<=12;z++)for(let i=0;i<3;i++)if(hash3(i,j+22,z)>.16)cheese.set(i,0,z,hash3(i,j,z)>.35?'#ffdc83':'#e9b864');
      const sauce=model(a), shreds=model(cheese);
      sauce.position.set(x,3,0);shreds.position.set(x,4,0);
      return {sauce,shreds};
    });
    const toppings=[];
    for(let x=-22;x<=22;x+=6)for(let z=-10;z<=10;z+=5){
      const ox=x+(hash3(x,z,11)-.5)*2,oz=z+(hash3(z,x,1)-.5)*2;
      const v=new Vox().box(-1,0,-1,1,0,1,'#ac2d31').set(0,0,-2,'#b83f3d').set(0,0,2,'#ab3031')
        .set(-2,0,0,'#af3233').set(2,0,0,'#b63d38').set(0,1,0,'#c25343');
      toppings.push({g:model(v),x:ox,z:oz,when:1.65+(ox+23)*.019+hash3(x,5,z)*.15});
    }
    const blade=new Vox().box(-1,-1,-15,1,1,15,'#cbd1dd')
      .box(0,0,-13,2,1,13,'#a6b4c5')
      .box(0,2,1,0,10,3,'#d1985d')
      .box(-1,7,0,1,13,4,'#ad5f32');
    const spread=model(blade);
    const spatula=model(new Vox().box(-2,0,-4,2,0,0,'#bdc9d0').box(-1,1,-1,1,1,0,'#8192a6').box(0,1,1,0,2,9,'#d19368'));
    spatula.position.set(18,1,17);spatula.rotation.y=-.3;
    return t=>{
      const p=ease(phase(t,.28,1.56));
      strips.forEach(({sauce,shreds},j)=>{
        const laid=clamp(p*18-j);
        sauce.visible=laid>.02;sauce.scale.x=Math.max(.02,laid);
        shreds.visible=t>1.41+j*.032;
      });
      spread.position.set(mix(-27,26,p),3+7*ease(phase(t,1.53,1.92)),0);
      spread.rotation.z=-.3*ease(phase(t,1.56,1.96));spread.visible=t<1.99;
      toppings.forEach(({g,x,z,when},j)=>{
        const land=phase(t,when,when+.30);
        g.visible=land>0; g.position.set(x,5+9*(1-land**2)+Math.max(0,Math.sin(phase(t,when+.30,when+.48)*Math.PI))*.5,z);
        g.rotation.y=(1-land)*2+j*.39;
      });
    };
  });
}

export function kelp(opts) {
  return stage(opts,{width:32,height:27,yaw:.17,look:14,raise:24,key:'#c7fbf3',rim:'#83dfd9',ground:'#194c68'},model=>{
    const seabed=new Vox();
    for(let x=-25;x<=25;x++)for(let z=-15;z<=15;z++)if((x/26)**2+(z/16)**2<1)
      seabed.box(x,-3,z,x,0,z,hash3(x,0,z)>.83?'#6b9b93':'#447f83');
    [-20,-8,6,17].forEach((x,j)=>round(seabed,x,1,j%2?3:-3,4,3,3,(x,y,z)=>hash3(x,y,z)>.58?'#52757b':'#41596b'));
    for(let j=0;j<20;j++){
      const x=Math.round(hash3(j,1,3)*39-19),z=Math.round(hash3(j,8,3)*19-9);
      seabed.set(x,1,z,j%3?'#a4b69a':'#d1bba8');
    }
    model(seabed);
    const stalks=[];
    for(const [j,x,z,h] of [[0,-19,-3,23],[1,-11,-5,31],[2,-3,0,35],[3,6,-5,26],[4,14,3,31],[5,20,-4,22],[6,-10,8,17]]){
      const v=new Vox();
      for(let y=0;y<=h;y++){
        const dx=Math.round(Math.sin(y*.16+j*.8)*2.3);
        const dz=Math.round(Math.cos(y*.14+j*.9)*1.7);
        v.set(dx,y,dz,'#aca64d').set(dx-1,y,dz,'#827831');
        if (y<3||y%3)continue;
        const s=(y+j)%2===0?1:-1,l=3+(y+j)%5;
        for(let k=1;k<=l;k++){
          const py=Math.min(h,y+Math.floor((l-k)*.4));
          v.set(dx+s*k,py,dz, k%3?'#979549':'#acab54')
            .set(dx+s*k,py+1,dz,'#c2b952');
          if(k<l) v.set(dx+s*k,py,dz+1,'#78763b');
        }
        v.set(dx+s,y,dz+1,'#d3b56d');
      }
      const g=model(v);g.position.set(x,2,z);stalks.push(g);
    }
    const fish=[];
    for(let j=0;j<7;j++){
      const f=new Vox().box(-2,0,0,2,1,0,j<4?'#83e6df':'#ffb461')
        .box(-1,-1,0,1,2,0,j<4?'#4cbebd':'#f29744')
        .set(2,1,1,'#173e56').set(-3,0,0,'#6ecdd0').set(-4,-1,0,'#75dad8')
        .set(-4,1,0,'#75dad8');
      fish.push(model(f));
    }
    const bubbles=Array.from({length:10},(_,j)=>model(box(0,0,0,0,0,0,j%3?'#a2d9d9':'#bafff1',true)));
    return t=>{
      stalks.forEach((g,j)=>{
        g.scale.y=.16+.84*ease(phase(t,.11+j*.055,2.23+j*.047));
        g.rotation.z=Math.sin(t*1.8+j*.70)*.105;
        g.rotation.x=Math.cos(t*1.6+j*.9)*.11;
      });
      fish.forEach((f,j)=>{
        const base=ease(phase(t,.34+j*.038,3.45)),x=mix(-29,27,base)-j*2;
        f.position.set(x,11+j*1.48+Math.sin(t*2+j)*1.7,3+Math.sin(t*1.5+j)*4.4);
        f.rotation.y=Math.sin(t*4+j)*.25;
        f.visible=Math.abs(x)<27;
      });
      bubbles.forEach((g,j)=>{
        const k=(t*.53+j*.197)%1;
        g.position.set(-18+j*3.9+Math.sin(k*4+j),4+k*32,11-j*.9);
        g.scale.setScalar(.35+.2*Math.sin(Math.PI*k));
        g.visible=k>.05&&k<.93;
      });
    };
  });
}
