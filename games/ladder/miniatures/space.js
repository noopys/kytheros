import * as THREE from 'three';

const tau=Math.PI*2;
function painted(w,h,draw){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  const ctx=c.getContext('2d');
  draw(ctx);
  const image=ctx.getImageData(0,0,w,h);
  let seed=251;
  for(let i=0;i<image.data.length;i+=4){
    seed=(seed*16807)%2147483647;
    const delta=(seed/2147483647-.5)*18;
    for(let k=0;k<3;k++)image.data[i+k]+=delta;
  }
  ctx.putImageData(image,0,0);
  const map=new THREE.CanvasTexture(c);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

function enamel(colors){
  // The paint undulates continuously across the sphere's UV seam.
  return painted(512,256,c=>{
    c.fillStyle=colors[0]; c.fillRect(0,0,512,256);
    for(let i=0;i<30;i++){
      const y=i*8.8,h=[6,19,9,3,4][i%5];
      c.beginPath();
      const edge=x=>y+4*Math.sin(x*tau/512+i*.29)+2*Math.cos(x*tau/128+.12*i);
      for(let x=0;x<=512;x+=4)c.lineTo(x,edge(x));
      for(let x=512;x>=0;x-=4)c.lineTo(x,edge(x)+h+2*Math.cos(x*tau/256));
      c.fillStyle=colors[(i*7+Math.floor(i/3))%colors.length];c.fill();
    }
  });
}
function dial(){
  return painted(768,768,c=>{
    c.fillStyle='#112d3c'; c.fillRect(0,0,768,768);
    c.translate(384,384); c.strokeStyle='#b68746'; c.fillStyle='#ffd28a';
    for(const r of [145,222,271,289,324,365,372]){
      c.beginPath();c.arc(0,0,r,0,tau);c.lineWidth=2;c.stroke();
    }
    for(let i=0;i<120;i++){
      c.rotate(tau/120);
      c.fillRect(-1.5,327,3,i%5===0?34:16);
      if(i%10===0){
        c.beginPath();
        for(let j=0;j<8;j++){
          const a=j*tau/8,r=j%2===0?14:4;
          c.lineTo(r*Math.cos(a),306+r*Math.sin(a));
        }
        c.fill();
      }
    }
  });
}

// One extruded outline per wheel keeps the toothed edges real at grazing angles.
function cog(teeth,pitch){
  const outline=new THREE.Shape();
  for(let i=0;i<teeth;i++){
    for(const [offset,bump] of [[0,-.034],[.18,-.034],[.3,.039],[.64,.039],[.76,-.034]]){
      const a=tau*(i+offset)/teeth,r=pitch+bump;
      outline[i===0&&offset===0?'moveTo':'lineTo'](Math.cos(a)*r,Math.sin(a)*r);
    }
  }
  for(let i=0;i<5;i++){
    const hole=new THREE.Path(),a=tau*i/5,r=pitch*.54;
    hole.absarc(Math.cos(a)*r,Math.sin(a)*r,.21*pitch,0,tau,true);
    outline.holes.push(hole);
  }
  const geo=new THREE.ExtrudeGeometry(outline,{depth:.055,bevelSize:.006,bevelThickness:.007,bevelSegments:1,curveSegments:6});
  return geo.rotateX(-Math.PI/2);
}

export default function build({root,kit}){
  const {group,mesh,mat,cyl,ring,ball,rod}=kit;
  const brass=mat(0xe7a44c,{metalness:.34,roughness:.31});
  const brassEdge=mat(0xffda84,{metalness:.28,roughness:.24});
  const bronze=mat(0x854529,{metalness:.26,roughness:.42});
  const ink=mat(0x153648,{roughness:.29});
  const body=group(root,0,-.29,0);body.rotation.y=.464;body.scale.setScalar(1.05);
  const hoop=(p,m,r,t,h)=>{const o=ring(p,m,r,t,0,h,0);o.rotation.x=Math.PI/2;return o;};
  const wood=mat(0xffffff,{roughness:.55,map:enamel(['#5c2920','#7e3922','#693025','#753427'])});
  for(let i=0;i<4;i++){
    const a=tau*(i+.5)/4,x=Math.cos(a)*2.21,z=Math.sin(a)*2.21;
    cyl(body,bronze,.13,.22,.18,x,.12,z);
    ball(body,brass,.18,x,.22,z);
  }
  cyl(body,bronze,2.82,2.72,.12,0,.29,0,96);
  cyl(body,wood,2.77,2.79,.3,0,.46,0,96);
  hoop(body,brass,2.78,.046,.34);
  hoop(body,brassEdge,2.76,.024,.5);
  cyl(body,brass,2.84,2.79,.09,0,.63,0,96);
  cyl(body,ink,2.8,2.8,.065,0,.7,0,96);
  hoop(body,brassEdge,2.8,.042,.722);
  mesh(body,new THREE.CircleGeometry(2.8,96),mat(0xffffff,{map:dial(),roughness:.53}),0,.737,0).rotation.x=-Math.PI/2;
  // Clockwork. Neighbours touch at their pitch radii and turn oppositely.
  const gears=[];
  for(const [x,z,n] of [[0,1.33,22],[-.988,1.485,14],[1.054,1.383,16],[-1.66,1.09,14],[1.69,.917,12]]){
    const axle=group(body,x,.79,z),r=n/36;
    mesh(axle,cog(n,r),gears.length%2?brassEdge:brass);
    cyl(axle,bronze,.11,.13,.12,0,.035,0);
    cyl(axle,brassEdge,.08,.09,.042,0,.112,0);
    cyl(body,bronze,.09,.13,.06,x,.765,z);
    // Centre one tooth on its neighbour’s gap before applying their gear ratio.
    const neighbour=gears[gears.length<3?0:gears.length-2];
    let phase=0;
    if(neighbour){
      const a=Math.atan2(neighbour.z-z,x-neighbour.x);
      const p=(a-neighbour.phase)*neighbour.n/tau;
      phase=a+Math.PI+(p-.44)*tau/n;
    }
    gears.push({axle,n,phase,x,z});
  }
  for(let i=0;i<12;i++){
    const angle=i*tau/12;
    ball(body,brassEdge,.054,Math.cos(angle)*2.69,.75,Math.sin(angle)*2.69);
  }
  // Eight small glass cabochons rise out of the walnut rim as each
  // indexed turn catches. Their pose is derived from the accepted score.
  const jewels=Array.from({length:8},(_,i)=>{
    const a=(i-3.5)*.238;
    const socket=group(body,2.805*Math.sin(a),.488,2.805*Math.cos(a));
    socket.rotation.y=a;
    ring(socket,brassEdge,.1,.023,0,0,0);
    const lens=ball(socket,mat(0x163044,{roughness:.2,emissive:0x15cacc}),.095,0,0,.004);
    lens.scale.z=.72;
    return lens;
  });
  // The spindle is built of independent collars, each carrying one arm.
  cyl(body,bronze,.33,.48,.18,0,.83,0);
  cyl(body,brass,.12,.23,1.46,0,1.61,0);
  for(const [y,r] of [[.91,.34],[1.04,.32],[1.22,.28],[1.4,.24],[1.58,.21],[1.76,.18],[1.96,.21],[2.1,.25]]){
    cyl(body,brass,r,r,.08,0,y,0);hoop(body,brassEdge,r,.024,y+.03);
  }
  const sun=ball(body,mat(0xffffff,{map:enamel(['#ffa024','#ffbc37','#ffd55f','#ffac2a','#ff9c26']),emissive:0xf4870d,emissiveIntensity:.32,roughness:.4}),.81,0,2.91,0);
  const meridian=group(body,0,2.91,0);
  meridian.rotation.y=.4;
  ring(meridian,brass,.97,.032,0,0,0);
  for(const h of [2.065,3.75,3.94])ball(body,brassEdge,.088,0,h,0);
  rod(body,brass,.039,[0,3.6,0],[0,3.95,0]);
  const halo=group(body,0,2.91,0);
  halo.rotation.z=-.36;
  hoop(halo,brassEdge,1.07,.016,0);
  ball(halo,brassEdge,.077,.76,0,.75);

  function arm(length,start,height,r,colors,tilt){
    const pivot=group(body,0,start,0);
    const lift=height-start;
    rod(pivot,brass,.055,[0,0,0],[length,0,0]);
    rod(pivot,brassEdge,.034,[length*.63,0,0],[length,(lift-r)*.66,0]);
    ball(pivot,bronze,.11,length,0,0);
    cyl(pivot,brassEdge,.047,.054,lift,length,lift/2,0);
    cyl(pivot,bronze,.116,.065,.11,length,lift-r-.034,0);
    const axis=group(pivot,length,lift,0);
    axis.rotation.z=tilt;
    const globe=ball(axis,mat(0xffffff,{map:enamel(colors),roughness:.43}),r,0,0,0);
    ball(axis,brassEdge,.064,0,r,0);
    return {pivot,axis,globe};
  }
  const blue=arm(2.78,1.12,2.32,.74,['#2c6998','#76c3c1','#2e94ab','#305481','#f5d493'],.37);
  const copper=arm(2.75,1.3,2.64,.6,['#bf4535','#ffb051','#e86637','#ffe7ad','#dc5833'],-.24);
  const sea=arm(1.91,1.49,1.95,.29,['#206376','#6ebc9e','#a0ddd1'],.3);
  const rose=arm(1.56,1.66,2.04,.22,['#713358','#f99188','#bf3c4b'],-.3);
  hoop(blue.axis,brassEdge,1.047,.045,0);
  hoop(blue.axis,brass,1.15,.021,0);
  hoop(blue.axis,bronze,.937,.027,0);
  const moon=group(copper.axis);
  rod(moon,bronze,.025,[0,0,0],[.92,.06,0]);
  const craters=painted(128,64,c=>{
    c.fillStyle='#bcb5ab';c.fillRect(0,0,128,64);
    c.fillStyle='#79655c';
    for(let i=0;i<13;i++){
      c.beginPath();c.arc(i*33%119+4,12+i*13%39,i%3+2,0,tau);c.fill();
    }
  });
  ball(moon,mat(0xffffff,{roughness:.66,map:craters}),.16,.92,.06,0);
  ball(moon,bronze,.055,.92,.219,0);
  const smooth=x=>{const u=Math.max(0,Math.min(1,x));return u*u*(3-2*u);};
  return (score,t,beat)=>{
    // Gear train takes up the slack before the arms move. The heavier outer
    // arms trail the escapement, then settle without drift on restored runs.
    // Take up the drive pawl, then click through the last tooth as the train seats.
    const takeup=.035*Math.sin(Math.PI*Math.min(1,beat/.09));
    const drive=score-1-takeup+smooth((beat-.06)/.64)+.016*Math.sin(Math.PI*smooth((beat-.70)/.10));
    const index=score-1+smooth((beat-.065)/.82)+.014*Math.sin(beat*tau*2)*Math.sin(Math.PI*beat);
    const a=index*tau/8;
    gears.forEach(({axle,n,phase},i)=>{axle.rotation.y=phase+(i===1||i===2?-1:1)*drive*tau*5/n;});
    blue.pivot.rotation.y=.6*Math.sin(a-.54);
    copper.pivot.rotation.y=Math.PI+.62*Math.sin(a-.32);
    sea.pivot.rotation.y=-1+.3*Math.sin(a+.43);
    rose.pivot.rotation.y=-2.23+.36*Math.sin(a-1);
    jewels.forEach((lens,i)=>{
      const light=smooth((drive-i-.25)*2);
      lens.material.emissiveIntensity=light;
      lens.position.z=light*.035;
    });
    sun.rotation.y=a*.83+t*.052;
    halo.rotation.y=a*.64+.1*t;
    moon.rotation.y=1.4*a+.16*t+.6;
    for(const world of [blue,copper,sea,rose])world.globe.rotation.y=a*.95+t*.13;
  };
}
