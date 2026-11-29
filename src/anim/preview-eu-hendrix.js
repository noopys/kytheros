import * as THREE from 'three';
import { MAT, Vox, hash3, toObject } from './voxel.js';
import { chair, deskMic, papers, seatedBody, waterGlass } from './models-q1.js';

const DURATION = 3.5;
const NECK_Y = 24;
const TABLE_Y = 13;
const clamp = (value) => Math.max(0, Math.min(1, value));
const phase = (t, start, end) => clamp((t - start) / (end - start));
const ease = (value) => value * value * (3 - 2 * value);
const mix = (a, b, amount) => a + (b - a) * amount;
const skin = { main: '#ae654b', light: '#c27956', shade: '#734033' };

function chamberModel() {
  const vox = new Vox();
  vox.box(-47, -3, -22, 47, -1, 27, '#273452');
  vox.box(-45, 0, -21, 45, 0, 26, (x, y, z) => (x + z + 70) % 7 === 0 ? '#273973' : '#304172');
  vox.box(-45, 1, -21, -44, 1, 24, '#637198');
  vox.box(44, 1, -21, 45, 1, 24, '#637198');
  vox.box(-44, 1, -22, 44, 4, -20, '#304162');
  vox.box(-43, 4, -22, 43, 31, -21, '#445374');
  vox.box(-43, 5, -20, 43, 6, -20, '#64769b');
  vox.box(-43, 27, -20, 43, 28, -20, '#566c9a');
  for (let x = -40; x <= 40; x += 8) {
    vox.box(x, 7, -20, x + 1, 26, -20, '#506184');
  }
  vox.box(-40, 31, -22, 40, 32, -21, '#283955');
  // Recessed interpreting booths echo the conference hall without competing with the flag.
  vox.box(-37, 27, -22, -11, 38, -20, '#313d5a');
  for (const x of [-35, -27, -19]) {
    vox.box(x, 29, -19, x + 5, 35, -19, '#294362');
    vox.line([x, 34, -18], [x + 5, 35, -18], '#3e6284');
    vox.set(x + 4, 30, -18, '#74a5ac');
  }
  vox.box(-37, 36, -20, -11, 37, -19, '#556581');
  for (const side of [-1, 1]) {
    const x = side * 40;
    vox.box(x - 2, 3, -21, x + 2, 34, -19, '#52617e');
    vox.box(x - 2, 21, -18, x + 2, 29, -18, '#2c3d62');
    vox.box(x, 22, -17, x, 28, -17, '#efd8a4', true);
  }
  return vox;
}

function tableModel() {
  const vox = new Vox();
  for (let x = -43; x <= 43; x++) for (let z = -4; z <= 23; z++) {
    const edge = (x / 43) ** 2 + ((z - 8) / 16) ** 2;
    if (edge > 1) continue;
    const grain = Math.floor((z + 6) / 2) % 3;
    vox.box(x, TABLE_Y - 1, z, x, TABLE_Y, z, ['#8c4e35', '#995a3b', '#8f5039'][grain]);
    if (edge > 0.88) {
      vox.set(x, TABLE_Y, z, '#ba8150');
      if (z > 8) vox.box(x, 5, z, x, TABLE_Y - 2, z, '#623932');
      if (z > 16) vox.set(x, TABLE_Y - 3, z, '#a46843');
    }
  }
  return vox;
}

function flagModel() {
  const vox = new Vox();
  const halfWidth = 42, halfHeight = 28;
  vox.box(-halfWidth, -halfHeight, 0, halfWidth, halfHeight, 0,
    (x) => Math.floor((x + halfWidth) / 11) % 3 === 0 ? '#123f91' : '#134797');
  vox.box(-halfWidth - 2, halfHeight + 1, -1, halfWidth + 2, halfHeight + 2, 0, '#9b794e');
  // Twelve upright stars, the emblem's fixed design.
  const points = Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 ? 1.65 : 3.8;
    return [Math.sin(i * Math.PI / 5) * radius, Math.cos(i * Math.PI / 5) * radius];
  });
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    const cx = Math.round(Math.sin(angle) * 18.6), cy = Math.round(Math.cos(angle) * 18.6);
    for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) {
      let inside = false;
      for (let a = 0, b = 9; a < points.length; b = a++) {
        const [ax, ay] = points[a], [bx, by] = points[b];
        if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) inside = !inside;
      }
      if (inside) vox.set(cx + x, cy + y, 1, '#ffd34a');
    }
  }
  return vox;
}

function faceModel(colors) {
  const v = new Vox();
  v.box(-1, -1, -1, 1, 1, 1, colors.shade);
  v.box(-3, 1, -3, 3, 8, 3, colors.main);
  v.box(-4, 3, -2, 4, 8, 2, colors.main);
  v.box(-3, 2, 3, 3, 2, 3, colors.shade);
  v.box(-1, 4, 4, 1, 5, 4, colors.light);
  v.set(0, 5, 5, colors.light);
  v.box(-1, 2, 4, 1, 2, 4, '#673432');
  for (const side of [-1, 1]) {
    v.box(side * 4, 3, 1, side * 4, 5, 2, colors.shade);
    v.line([side, 6, 3], [side * 3, 6, 3], '#33232e');
    v.set(side * 2, 5, 3, '#f1d0ae');
    v.set(side * 2, 5, 4, '#29202b');
  }
  return v;
}

function hendrixHead() {
  const v = faceModel(skin);
  for (let x = -7; x <= 7; x++) for (let y = 4; y <= 17; y++) for (let z = -6; z <= 5; z++) {
    if (y < 10 && Math.abs(x) < 5 && z > 1) continue;
    const shape = Math.hypot(x / 7.1, (y - 10) / 7.6, (z + 0.6) / 6.3);
    const curl = hash3(x, y, z);
    if (shape < 0.95 + curl * 0.12) v.set(x, y, z, curl > 0.72 ? '#422b39' : curl < 0.18 ? '#211b29' : '#302330');
  }
  v.box(-4, 8, 4, 4, 9, 5, '#cc303d');
  for (const x of [-5, 5]) v.box(x, 8, 1, x, 9, 4, '#ab263c');
  for (const x of [-3, 0, 3]) v.set(x, 9, 5, '#efad8a');
  v.box(-6, 8, 2, -5, 9, 3, '#e3464d');
  v.line([-6, 8, 3], [-7, 5, 2], '#bd3444');
  v.line([-2, 3, 4], [2, 3, 4], '#3a272e');
  v.set(-2, 2, 4, '#513033');
  v.set(2, 2, 4, '#513033');
  return v;
}

function joplinHead() {
  const v = faceModel({ main: '#e4a77d', light: '#ffd1a1', shade: '#b2705c' });
  const brown = ['#814638', '#9a553e', '#ab674a'];
  for (let x = -6; x <= 6; x++) for (let y = -1; y <= 12; y++) for (let z = -5; z <= 3; z++) {
    if (Math.abs(x) < 4 && z > 0 && y < 9) continue;
    if (Math.hypot(x / 6.1, (y - 5.8) / 8.0, (z + 1.4) / 4.9) < 1.05) {
      v.set(x, y, z, brown[Math.floor(hash3(x, y, z) * brown.length)]);
    }
  }
  for (const center of [-2, 2]) {
    for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) {
      const radius = Math.hypot(x, y);
      if (radius <= 2.05) v.set(center + x, 5 + y, 5, radius >= 1.35 ? '#dcaa56' : '#995070');
    }
  }
  v.set(0, 5, 5, '#dcaa56').set(-3, 6, 5, '#d0809a').set(1, 6, 5, '#d0809a');
  return v;
}

function morrisonHead() {
  const v = faceModel({ main: '#d79a72', light: '#edb089', shade: '#9c5f51' });
  const brown = ['#30222b', '#442e34', '#533638'];
  for (let x = -5; x <= 5; x++) for (let y = 1; y <= 14; y++) for (let z = -5; z <= 4; z++) {
    if (Math.abs(x) < 4 && z > 1 && y < 8 + (x < 0 ? 2 : 0)) continue;
    if (Math.hypot(x / 5.5, (y - 8) / 7.2, (z + 0.9) / 5.3) < 1.04) {
      v.set(x, y, z, brown[Math.floor(hash3(x, y, z) * brown.length)]);
    }
  }
  v.line([-3, 8, 4], [-1, 10, 4], '#5c3a3b');
  v.line([2, 10, 4], [4, 7, 4], '#36242d');
  return v;
}

function jacketModel() {
  const v = new Vox();
  v.box(-6, -15, -3, 6, -3, 3, '#e0c7aa');
  v.box(-7, -5, -3, 7, -2, 2, '#f3dcc0');
  v.box(-5, -2, -2, 5, -1, 2, '#f8e0c5');
  v.box(-2, -9, 4, 2, -1, 4, '#9c5947');
  v.box(-1, -5, 5, 1, 0, 5, skin.main);
  for (const side of [-1, 1]) {
    v.line([side * 2, -2, 5], [side * 3, -7, 4], '#fff0d5');
    for (let x = 3; x <= 7; x++) v.line([side * x, -4, 4], [side * x, -6 - x % 3, 4], '#fae1bc');
  }
  return v;
}

function sleeveModel(length) {
  return new Vox().box(-1, 0, -1, 1, length, 1, '#eee0c6')
    .line([1, 1, 2], [1, length - 2, 2], '#fff0d8')
    .line([-1, 0, 2], [-1, length - 3, 2], '#d5b28e');
}

function guitarModel() {
  const v = new Vox();
  for (let y = -6; y <= 7; y++) for (let x = -7; x <= 7; x++) {
    const lower = ((x + 0.5) / 6.1) ** 2 + ((y + 1) / 5.5) ** 2 < 1;
    const upper = (x < -2 && y > 2 && x > -6 && y <= 7) || (x > 1 && x < 5 && y > 2 && y < 6);
    if (lower || upper) v.box(x, y, -2, x, y, 0, '#f6e2bd');
  }
  v.box(-2, -3, 1, 2, 2, 1, '#fff6df');
  v.box(-1, 3, -1, 1, 22, 0, '#bb814f');
  v.box(-1, 4, 1, 1, 22, 1, '#634233');
  v.box(-1, 23, 0, 3, 27, 0, '#d7a66f');
  v.box(2, 24, 0, 4, 26, 0, '#d7a66f');
  for (let y = 24; y <= 27; y++) v.set(3, y, 1, '#e6d9cc');
  v.line([0, -3, 2], [0, 22, 2], '#dac9b0');
  for (const y of [-2, 0, 2]) v.line([-2, y, 2], [2, y, 2], '#ad9f98');
  v.set(3, -3, 1, '#dbc1a0').set(4, -2, 1, '#dbc1a0');
  return v;
}

function ashtrayModel() {
  const v = new Vox().box(-2, 0, -1, 2, 0, 1, '#a6a9ad');
  v.box(-2, 1, -1, -2, 1, 1, '#c5c6c4').box(2, 1, -1, 2, 1, 1, '#c5c6c4');
  v.line([-1, 1, -1], [1, 1, -1], '#bec1c2').line([-1, 1, 1], [1, 1, 1], '#bec1c2');
  v.set(0, 0, 0, '#563d3a');
  return v;
}

function morrisonJacket() {
  const v = seatedBody({ suit: '#382d39', suitD: '#27212f', suitL: '#5e4650', tie: '#473643', pocket: false });
  v.box(-1, -7, 4, 1, -1, 4, null);
  v.box(-1, -3, 3, 1, -1, 3, '#b87b63');
  v.line([-3, 0, 3], [-1, -5, 3], '#ccaa95');
  v.line([3, 0, 3], [1, -5, 3], '#e4c5a3');
  return v;
}

function cigaretteTip(pose) {
  return {
    x: pose.x + 2.74 * Math.cos(pose.angle) - Math.sin(pose.angle),
    y: pose.y + 2.74 * Math.sin(pose.angle) + Math.cos(pose.angle),
    z: pose.z + 1,
  };
}

export function createScene({ canvas, W, H, from, to, lite }) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !lite, powerPreference: 'high-performance' });
  renderer.setSize(W, H, false);
  renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const solid = MAT.solid(), glow = MAT.glow();
  const ownedModels = [];
  const object = (vox, options = {}) => {
    const model = toObject(vox, { jitter: 0.025, ...options }, { solid, glow });
    ownedModels.push(model);
    return model;
  };
  const place = (parent, model, x, y, z) => {
    model.position.set(x, y, z);
    parent.add(model);
    return model;
  };

  place(scene, object(chamberModel()), 0, 0, 0);
  place(scene, object(tableModel()), 0, 0, 0);
  place(scene, object(flagModel(), { scale: 0.31, castShadow: false, jitter: 0 }), 27, 46.5, -20);
  const seat = object(chair(), { scale: 1.12 });
  const mic = object(deskMic(), { scale: 0.62 });
  const glass = object(waterGlass(), { scale: 0.8 });
  const documents = object(papers(), { scale: 0.8 });
  const microphonePositions = [-26, -2, 24];
  const conferenceMics = microphonePositions.map((x, i) => {
    place(scene, seat.clone(), x, 0, -8);
    const microphone = place(scene, mic.clone(), x + 4, TABLE_Y + 0.6, 6);
    microphone.rotation.y = i === 0 ? 0.24 : -0.25;
    place(scene, glass.clone(), x - 4, TABLE_Y + 0.5, 9);
    const document = place(scene, documents.clone(), x - 4, TABLE_Y + 0.58, 14);
    document.rotation.y = i % 2 ? 0.24 : -0.13;
    return microphone;
  });

  const janis = new THREE.Group();
  place(scene, janis, -28, NECK_Y - 1, -4);
  place(janis, object(seatedBody({ suit: '#bc5d47', suitD: '#83413d', suitL: '#ed8d58', tie: '#9b768d', pocket: false }), { scale: 1.05 }), 0, 0, 0);
  const janisHead = place(janis, object(joplinHead(), { scale: 1.1 }), 0, 0, 0);
  const beads = new Vox().line([-3, -3, 0], [-1, -7, 0], '#e5a95d')
    .line([-1, -7, 0], [2, -6, 0], '#ebc182').line([2, -6, 0], [3, -3, 0], '#e5a95d')
    .set(-1, -8, 0, '#df798a');
  place(janis, object(beads), 0, 0, 4.5);

  const jim = new THREE.Group();
  place(scene, jim, 26, NECK_Y - 1, -4);
  place(jim, object(morrisonJacket(), { scale: 1.1 }), 0, 0, 0);
  const jimHead = place(jim, object(morrisonHead(), { scale: 1.17 }), 0, 0, 0);

  const jimi = new THREE.Group();
  place(scene, jimi, -4, NECK_Y, -1);
  place(jimi, object(jacketModel()), 0, 0, 0);
  const jimiHead = place(jimi, object(hendrixHead()), 0, 0, 0);
  const strap = new Vox().line([-5, -1, 0], [4, -13, 0], '#a24a3f')
    .line([-4, -1, 0], [5, -13, 0], '#d87a4d');
  place(jimi, object(strap), 0, 0, 4);
  const guitar = place(scene, object(guitarModel(), { scale: 0.85 }), 9.8, 7.4, 22.8);
  guitar.rotation.set(-0.12, -0.18, -0.36);
  const stand = new Vox().line([-4, 1, 2], [-2, 5, 0], '#404557')
    .line([4, 1, 2], [2, 5, 0], '#3b4052').line([-2, 2, 2], [2, 2, 2], '#596078')
    .line([0, 1, -3], [0, 7, 0], '#3f4354');
  place(scene, object(stand), 9.8, 0, 22.4);
  place(scene, object(ashtrayModel()), -13, TABLE_Y + 0.5, 11);
  const ash = place(scene, object(new Vox().set(0, 0, 0, '#746d72'), { scale: 0.62, castShadow: false }), -12.7, TABLE_Y + 1.17, 11.2);
  place(jimi, object(new Vox().box(-2, -8, 1, 2, -6, 5, '#e7ccaf').box(-1, -8, 6, 2, -6, 7, skin.main)), 5, 0, 0);

  const upper = place(jimi, object(sleeveModel(7)), 0, 0, 0);
  const lower = place(jimi, object(sleeveModel(8)), 0, 0, 0);
  const hand = new THREE.Group();
  jimi.add(hand);
  place(hand, object(new Vox().box(-1, -1, -1, 1, 1, 0, skin.main).box(0, 0, 1, 1, 1, 1, skin.light)), 0, 0, 0);
  const cigarette = new Vox().box(0, 0, 0, 3, 0, 0, '#eadbc5').set(0, 0, 0, '#d3a773').set(4, 0, 0, '#f08040', true);
  place(hand, object(cigarette, { scale: 0.56, castShadow: false }), 0.5, 1.0, 1);

  const smokeGeometry = new THREE.BoxGeometry(1, 1, 1);
  const smokeMaterial = new THREE.MeshBasicMaterial({ color: '#d5dcec', transparent: true, opacity: 0.27, depthWrite: false });
  const smokePuffs = Array.from({ length: 11 }, () => {
    const puff = new THREE.Mesh(smokeGeometry, smokeMaterial);
    jimi.add(puff);
    return puff;
  });

  scene.add(new THREE.HemisphereLight('#d1dcff', '#796888', 1.28));
  const key = new THREE.DirectionalLight('#ffe4bc', 2.3);
  key.position.set(-21, 50, 53);
  key.target.position.set(0, 14, 0);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(lite ? 512 : 1024);
  Object.assign(key.shadow.camera, { left: -53, right: 53, top: 43, bottom: -45, near: 5, far: 155 });
  key.shadow.bias = -0.00025;
  key.shadow.normalBias = 0.18;
  key.shadow.radius = 2.4;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#98afff', 1.27);
  rim.position.set(32, 38, -27);
  scene.add(rim);
  const warmPanel = new THREE.PointLight('#ffcf94', 31, 24);
  warmPanel.position.set(-37, 25, -13);
  scene.add(warmPanel);

  const halfHeight = Math.max(36, 55 * H / W);
  const halfWidth = halfHeight * W / H;
  const camera = new THREE.OrthographicCamera(-halfWidth, halfWidth, halfHeight * 1.18, -halfHeight * 0.82, 1, 280);
  const up = new THREE.Vector3(0, 1, 0);
  const direction = new THREE.Vector3();
  const shoulder = new THREE.Vector3(-5.8, -2.6, 0.5);
  const elbow = new THREE.Vector3(-8.2, -8.0, 5.6);
  const forearmEnd = new THREE.Vector3();
  const mouth = { x: -0.8, y: 3.0, z: 5.7 };

  function armMotion(t) {
    const lift = ease(phase(t, 0.22, 1.05));
    const lower = ease(phase(t, 1.72, 2.63));
    const tap = Math.sin(Math.PI * phase(t, 2.57, 2.87));
    return {
      x: mix(mix(-8.6, -3.65, lift), -11.6, lower),
      y: mix(mix(-6.7, 2.1, lift), -8.45, lower) - 0.7 * tap,
      z: mix(mix(9.4, 5.4, lift), 11.2, lower),
      angle: mix(mix(0.62, 0.07, lift), -0.38, lower),
    };
  }

  function aimSleeve(mesh, start, end, length) {
    direction.subVectors(end, start);
    mesh.position.copy(start);
    mesh.scale.y = direction.length() / length;
    mesh.quaternion.setFromUnitVectors(up, direction.normalize());
  }

  function update(t) {
    const pose = armMotion(t);
    hand.position.set(pose.x, pose.y, pose.z);
    hand.rotation.z = pose.angle;
    ash.visible = t >= 2.72;
    forearmEnd.copy(hand.position);
    aimSleeve(upper, shoulder, elbow, 7);
    aimSleeve(lower, elbow, forearmEnd, 8);
    const notice = ease(phase(t, 1.7, 2.45));
    const nod = Math.sin(Math.PI * phase(t, 2.43, 3.13));
    jimiHead.rotation.set(0.05 - 0.10 * notice, -0.18 + 0.15 * notice, -0.04 + 0.03 * Math.sin(t * 2.2));
    janisHead.rotation.set(0.06 * nod, -0.10 + 0.40 * notice, -0.09 * notice);
    jimHead.rotation.set(0.06 + 0.15 * nod, 0.13 - 0.44 * notice, 0.055 * notice);
    conferenceMics[2].rotation.x = -0.045 * nod;

    for (let i = 0; i < smokePuffs.length; i++) {
      const puff = smokePuffs[i];
      const exhale = i >= 5;
      const born = exhale ? 1.54 + (i - 5) * 0.112 : 0.64 + i * 0.15;
      const age = (t - born) / (exhale ? 1.48 : 0.86);
      puff.visible = age > 0 && age < 1;
      if (!puff.visible) continue;
      const origin = exhale ? mouth : cigaretteTip(armMotion(born));
      const spread = Math.sin(i * 1.8 + age * 3.2);
      puff.position.set(origin.x - (exhale ? 11.5 : 5.5) * age + spread * age,
        origin.y + (exhale ? 12 : 8.3) * age, origin.z + age * 1.6);
      puff.rotation.set(age * 0.8, i, age * 2);
      puff.scale.setScalar((exhale ? 2.3 : 1.55) * Math.sin(Math.PI * age));
    }

    const slide = ease(phase(t, 0.14, 2.67));
    camera.position.set(mix(19, 7, slide), 53, 116);
    camera.lookAt(-1.6, 20, 0);
    camera.zoom = mix(1, 1.06, slide);
    camera.updateProjectionMatrix();

    const count = 1 - (1 - phase(t, 0.28, 2.64)) ** 2.05;
    return {
      count: Math.round(mix(from, to, count)),
      settle: Math.sin(Math.PI * phase(t, 2.64, 2.98)),
      fadeIn: phase(t, 0, 0.29),
      fadeOut: phase(t, 3.17, DURATION),
    };
  }

  return {
    D: DURATION,
    update,
    render: () => renderer.render(scene, camera),
    dispose() {
      for (const model of ownedModels) model.traverse((child) => child.geometry?.dispose());
      for (const resource of [solid, glow, smokeGeometry, smokeMaterial, key.shadow]) resource.dispose();
      renderer.dispose();
    },
  };
}
