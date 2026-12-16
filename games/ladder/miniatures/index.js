import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {makeKit} from './kit.js';
import {builders} from './registry.js';

const stage=document.querySelector('#daily-scene');
const canvas=document.querySelector('#miniature');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function mount(){
  const build=builders[stage.dataset.scene];
  if(!build)return;
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.91;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-6,6,2.9,-2.9,.1,60);
  camera.position.set(5,4.5,10); camera.lookAt(0,1.3,0);
  const environment=new RoomEnvironment(),baker=new T.PMREMGenerator(renderer);
  const env=baker.fromScene(environment,.02);
  scene.environment=env.texture;
  scene.environmentIntensity=.42;
  environment.dispose(); baker.dispose();
  const sun=new T.DirectionalLight(0xffe6bf,2.45);
  sun.position.set(-3.15,9,3.85);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1536,1536);
  Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.5,far:22});
  sun.shadow.normalBias=.014;
  sun.shadow.bias=-.00018;
  const rim=new T.DirectionalLight(0xc3deff,1.8);
  rim.position.set(1,4,-6);
  scene.add(sun,rim,new T.HemisphereLight(0xfffaf3,0xdebea1,.66));
  const root=new T.Group(); scene.add(root);
  const update=build({root,T,kit:makeKit()});
  const bounds=new T.Box3().setFromObject(root);
  // Let the shadow dissolve before the canvas edge, including a high
  // satellite's shadow on a narrow phone. Keep local contact at the feet.
  const shadow=new T.ShadowMaterial({color:0x75573f,opacity:.15});
  shadow.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 edge;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nedge=gl_Position.xy/gl_Position.w;');
    shader.fragmentShader='varying vec2 edge;\n'+shader.fragmentShader.replace('#include <fog_fragment>',
      'gl_FragColor.a *= (1.-smoothstep(.58,.98,abs(edge.x)))*(1.-smoothstep(.68,.98,abs(edge.y)));');
  };
  const floor=new T.Mesh(new T.PlaneGeometry(30,30),shadow);
  floor.position.y=bounds.min.y-.008;
  floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; scene.add(floor);
  const contact=document.createElement('canvas');contact.width=contact.height=128;
  const brush=contact.getContext('2d'),gradient=brush.createRadialGradient(64,64,19,64,64,64);
  gradient.addColorStop(0,'rgba(83,46,19,.31)');gradient.addColorStop(.68,'rgba(83,46,19,.12)');gradient.addColorStop(1,'rgba(83,46,19,0)');
  brush.fillStyle=gradient;brush.fillRect(0,0,128,128);
  const pad=new T.Mesh(new T.PlaneGeometry(Math.min(10,bounds.max.x-bounds.min.x+2),Math.min(6,bounds.max.z-bounds.min.z+1)),
    new T.MeshBasicMaterial({map:new T.CanvasTexture(contact),transparent:true,depthWrite:false}));
  pad.rotation.x=-Math.PI/2;pad.position.y=floor.position.y+.002;scene.add(pad);
  let score=+stage.dataset.score, target=score, beat=1, rate=1;
  const began=performance.now();
  let frame=0, last=-Infinity, visible=true;
  function render(now){
    const still=reduced.matches;
    // Finish the current stroke before engaging the next. Accelerate only
    // when answers queue up, keeping the input independent of the mechanism.
    if(still){score=target;beat=1;}
    else if(beat===1&&target>score){score++;beat=0;}
    else if(beat<1){
      const dt=Math.max(0,now-last);
      const speed=Math.min(5,1+2*(target-score));
      rate+=(speed-rate)*(1-Math.exp(-dt/130));
      beat=Math.min(1,beat+dt*rate/1650);
    }
    update(score,still?0:(now-began)/1000,Math.max(0,beat));
    renderer.render(scene,camera);
    canvas.dataset.pose=String(score);
    canvas.dataset.moving=String(beat<1||target>score);
    canvas.parentElement.classList.add('modeled');
    last=now;
  }
  function schedule(){
    if(!frame&&!document.hidden&&visible&&!reduced.matches)frame=requestAnimationFrame(tick);
  }
  function tick(now){
    frame=0;
    if(document.hidden||!visible||reduced.matches)return;
    if(now-last>=(beat<1||score<target?15:40))render(now);
    schedule();
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const half=Math.max(2.9,5.55*h/w);
    camera.top=half; camera.bottom=-half;
    camera.right=half*w/h;camera.left=-camera.right;
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
    render(performance.now());schedule();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  const view=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule();});
  view.observe(canvas);
  function move(){
    const next=+stage.dataset.score;
    if(next===target)return;
    if(next<target||!stage.classList.contains('scene-move')||document.hidden||!visible){
      score=next;beat=1;
    }
    if(beat===1)rate=1;
    target=next;
    render(performance.now());schedule();
  }
  function change(){score=target;beat=1;resize();}
  const scores=new MutationObserver(move);
  scores.observe(stage,{attributes:true,attributeFilter:['data-score']});
  document.addEventListener('visibilitychange',schedule);
  reduced.addEventListener('change',change);
  canvas.addEventListener('webglcontextlost',()=>canvas.parentElement.classList.remove('modeled'));
  canvas.addEventListener('webglcontextrestored',change);
  resize();
  addEventListener('pagehide',e=>{
    if(e.persisted)return;
    observer.disconnect();scores.disconnect();view.disconnect();cancelAnimationFrame(frame);
    reduced.removeEventListener('change',change);document.removeEventListener('visibilitychange',schedule);
    const resources=new Set();
    scene.traverse(obj=>{
      if(obj.geometry)resources.add(obj.geometry);
      for(const material of [].concat(obj.material||[])){
        resources.add(material);
        for(const prop of Object.values(material))if(prop?.isTexture)resources.add(prop);
      }
    });
    resources.forEach(r=>r.dispose());env.dispose();sun.shadow.dispose();renderer.dispose();
  });
}
function init(){
  if(!stage.dataset.scene)return;
  ready.disconnect();
  try{mount();}catch(e){console.warn('Ladder miniature unavailable',e);}
}
const ready=new MutationObserver(init);
ready.observe(stage,{attributes:true,attributeFilter:['data-scene']});
init();
