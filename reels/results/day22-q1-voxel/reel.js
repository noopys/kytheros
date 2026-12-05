import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ease, range } from './art.js';
import { createBroadcast } from './broadcast.js';
import { buildRoom } from './room.js';

const data = await fetch('./data.json').then((response) => {
  if (!response.ok) throw new Error(`Could not load puzzle data (${response.status})`);
  return response.json();
});
if (data.quarterPoints.reduce((a,b) => a+b,0) !== data.answer) throw new Error('Quarter totals do not match the answer');
await Promise.all(['32px Terminal','32px Pixel','700 30px Silk'].map((font) => document.fonts.load(font)));
const beat = data.timeline;
const width = 1080;
const height = 1920;
const scale = Number(new URLSearchParams(location.search).get('scale') || 1);
const pixelWidth = Math.round(width*scale);
const pixelHeight = Math.round(height*scale);
const canvas = document.querySelector('#world');
const overlay = document.querySelector('#overlay');
const ui = overlay.getContext('2d');
const reel = document.querySelector('#reel').getContext('2d', { alpha:false });
reel.canvas.width = pixelWidth;
reel.canvas.height = pixelHeight;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference:'high-performance' });
renderer.setSize(pixelWidth,pixelHeight,false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.16;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#4b3a49');
scene.add(new THREE.HemisphereLight('#f6e9df','#817283',1.27));
const sun = new THREE.DirectionalLight('#ffd6a1',2.8);
sun.position.set(-5.3,7.2,5.68);
sun.target.position.set(-.72,.9,-1.82);
sun.castShadow = true;
sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{ left:-7.4,right:7.4,top:6.7,bottom:-7,near:.3,far:20 });
sun.shadow.bias = -.00018;
sun.shadow.normalBias = .029;
sun.shadow.radius = 3;
scene.add(sun,sun.target);
const rim = new THREE.DirectionalLight('#bacbff',.80);
rim.position.set(4,3,4);
scene.add(rim);
const bounce = new THREE.DirectionalLight('#fee4c4',.58);
bounce.position.set(5,4,-6);
scene.add(bounce);

const camera = new THREE.PerspectiveCamera(49,width/height,.06,100);
const target = new THREE.Vector3();
const rt = new THREE.WebGLRenderTarget(pixelWidth,pixelHeight,{type:THREE.HalfFloatType});
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene,camera));
const ao = new GTAOPass(scene,camera,pixelWidth,pixelHeight);
ao.updateGtaoMaterial({radius:.66,thickness:.42,distanceExponent:1.3,scale:1.15,samples:12});
ao.blendIntensity = .72;
composer.addPass(ao);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(pixelWidth,pixelHeight),.26,.57,.75));
composer.addPass(new OutputPass());
const broadcast = createBroadcast(data);
const room = buildRoom(scene,broadcast.map);

function renderScene(t) {
  const push = ease(t,.0,beat.answer+.20);
  const settle = ease(t,beat.end-.15,beat.end+.7);
  camera.position.set(.38-1.07*push+.18*settle,5.12-.60*push,14.80-.68*push+.39*settle);
  target.set(.48+.12*push,2.50+.13*push,-2.00);
  camera.lookAt(target);
  camera.setViewOffset(width,height,0,-274,width,height);
  broadcast.paint(t);
  room.pose(t,beat);
  composer.render();
}

function rounded(x,y,w,h,r,color) {
  ui.fillStyle = color;
  ui.beginPath();
  ui.roundRect(x,y,w,h,r);
  ui.fill();
}

function write(label,x,y,font,color,align='left',outline) {
  ui.font = font;
  ui.textAlign = align;
  ui.textBaseline = 'alphabetic';
  if (outline) {
    ui.strokeStyle = outline;
    ui.lineJoin = 'round';
    ui.lineWidth = 9;
    ui.strokeText(label,x,y);
  }
  ui.fillStyle = color;
  ui.fillText(label,x,y);
}

function lines(text,font,max) {
  ui.font = font;
  const result = [''];
  for (const word of text.split(' ')) {
    const current = result.at(-1);
    const next = current ? `${current} ${word}` : word;
    if (ui.measureText(next).width > max && current) result.push(word);
    else result[result.length-1] = next;
  }
  return result;
}

const gold = '#ffd152';
const ivory = '#f1efff';
const muted = '#c4c8e8';
const questionFont = '58px Terminal';
const question = lines(data.question,questionFont,864);
const fact = lines(data.fact,'48px Terminal',854);
const date = new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',timeZone:'UTC'})
  .format(new Date(data.date)).toUpperCase();

function label(text,x,y,color,w) {
  rounded(x,y,w,50,10,color);
  write(text,x+w/2,y+36,'700 30px Silk',ivory,'center');
}

function renderUI(t) {
  ui.clearRect(0,0,width,height);
  const shade = ui.createLinearGradient(0,0,0,630);
  shade.addColorStop(0,'rgba(27,19,43,.61)');
  shade.addColorStop(1,'rgba(27,19,43,0)');
  ui.fillStyle = shade;
  ui.fillRect(0,0,width,630);
  const vignette = ui.createRadialGradient(548,1200,330,548,1140,1090);
  vignette.addColorStop(0,'rgba(30,20,36,0)');
  vignette.addColorStop(1,'rgba(33,18,35,.24)');
  ui.fillStyle = vignette;
  ui.fillRect(0,0,width,height);

  const glint = ui.createLinearGradient(0,297,0,356);
  glint.addColorStop(0,'#fff2a4');
  glint.addColorStop(.55,gold);
  glint.addColorStop(1,'#ee9823');
  write('KYTHEROS',540,355,'62px Pixel',glint,'center','#3e251e');
  rounded(56,393,968,518,32,'rgba(18,14,29,.67)');
  rounded(56,380,968,520,31,'#4a5188');
  rounded(62,386,956,508,25,'#171f4a');

  if (t < beat.answer) {
    label(`Q${data.number}`,101,420,'#c84279',94);
    write(`of ${data.total}  ·  ${date}`,215,457,'40px Terminal',muted);
    let remaining = Math.ceil(data.question.length*range(t,-.05,beat.typed));
    question.forEach((line,index) => {
      write(line.slice(0,Math.max(0,remaining)),101,530+index*57,questionFont,ivory);
      remaining -= line.length+1;
    });
    if (t >= beat.countdown && t < beat.reveal) {
      const shown = Math.ceil(beat.reveal-t);
      const shades = ['#ee6a73','#f39054','#e8b749','#c8d35d','#72d67c'];
      for (let i=0; i<shown; i++) {
        const x = 106+i*71;
        ui.fillStyle = '#111634';
        ui.fillRect(x+5,813,51,43);
        ui.fillStyle = shades[i];
        ui.fillRect(x,808,51,43);
        ui.fillStyle = '#fff9de65';
        ui.fillRect(x+4,811,43,6);
      }
    }
    if (t >= beat.pause && t < beat.reveal) {
      const reveal = ease(t,beat.pause,beat.pause+.22);
      ui.save();
      ui.globalAlpha = reveal;
      ui.translate(0,12*(1-reveal));
      rounded(162,931,756,85,17,'#57362c');
      rounded(162,921,756,85,16,'#ffce55');
      rounded(197,945,12,35,2,'#513425');
      rounded(219,945,12,35,2,'#513425');
      write('PAUSE FOR MORE TIME',565,977,'31px Pixel','#513425','center');
      ui.restore();
    }
  } else if (t < beat.end) {
    label('ANSWER',101,420,'#338863',160);
    write(String(data.answer),107,625,'138px Pixel',gold,'left','#422821');
    write(data.unit.toUpperCase(),421,620,'49px Pixel',ivory);
    fact.forEach((line,index) => write(line,104,713+52*index,'48px Terminal',ivory));
    write('Box score: Ohio State Athletics',105,852,'34px Terminal',muted);
  } else {
    write(`THAT WAS ${data.number} OF ${data.total}.`,540,478,'700 36px Silk',muted,'center');
    write(`${data.total-data.number} more today at`,540,555,'55px Terminal',ivory,'center');
    write('KYTHEROS.APP',540,657,'57px Pixel',gold,'center','#412a2a');
    write('FREE  ·  NO SIGN-UP',540,724,'700 28px Silk',muted,'center');
    rounded(267,775,546,86,15,'#236744');
    rounded(267,765,546,86,15,'#53ba6c');
    write('PLAY FREE',540,821,'41px Pixel','#fff2db','center');
  }
}

window.renderScene = renderScene;
window.renderFrame = (t, raw = false) => {
  renderScene(t);
  reel.drawImage(canvas,0,0,pixelWidth,pixelHeight);
  if (!raw) {
    renderUI(t);
    reel.drawImage(overlay,0,0,pixelWidth,pixelHeight);
  }
  return reel.canvas;
};
window.renderFrame(0);
window.ready = true;
