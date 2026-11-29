import * as THREE from 'three';
import { MAT, Vox, hash3, rng, toObject } from './voxel.js';

const DURATION = 3.5;
const WARM_START = 0.46;
const WARM_END = 2.74;
const TUBE_LENGTH = 27;
const THERMOMETER_X = -23;
const THERMOMETER_Z = -8;
const MUG_X = -15.5;
const MUG_Y = 18.0;
const MUG_Z = 5.5;
const clamp = (value) => Math.min(1, Math.max(0, value));
const phase = (t, start, end) => clamp((t - start) / (end - start));
const smooth = (value) => value * value * (3 - 2 * value);
const mix = (a, b, amount) => a + (b - a) * amount;

function apartmentModel() {
  const vox = new Vox();
  vox.box(-47, -3, -16, 46, -1, 22, '#4c3440');
  for (let x = -47; x <= 46; x++) for (let z = -16; z <= 22; z++) {
    const row = Math.floor((z + 16) / 4);
    const joint = (x + 47 + row * 13) % 27 === 0 || (z + 16) % 4 === 0;
    const tone = hash3(row, Math.floor((x + 47 + row * 13) / 27), 5);
    vox.set(x, 0, z, joint ? '#82604d' : ['#aa7958', '#ac7f5d', '#bd8a65'][Math.floor(tone * 3)]);
  }
  vox.box(-47, 1, -16, -7, 58, -13, '#66607b');
  vox.box(-6, 1, -16, 46, 22, -13, '#69637c');
  vox.box(-6, 62, -16, 46, 65, -13, '#736985');
  vox.box(43, 23, -16, 46, 61, -13, '#68627c');
  vox.box(-47, 1, -12, 46, 3, -12, '#a18a88');
  vox.box(-47, 4, -12, 46, 4, -12, '#b29a94');

  const wallColors = ['#79718a', '#776d87', '#847790'];
  vox.box(-46, 8, -12, -8, 55, -12, (x, y) => wallColors[Math.floor(hash3(x, y, 7) * 3)]);
  vox.box(-47, 1, -13, -45, 49, -4, '#514b68');
  vox.box(-44, 2, -11, -41, 37, -11, '#685d79');
  vox.box(-42, 2, -10, -42, 31, -10, '#a28691');

  const outer = '#876d70', frame = '#dfc4a4', pale = '#f4dab8';
  vox.box(-8, 22, -16, -5, 63, -10, outer);
  vox.box(40, 22, -16, 44, 63, -10, outer);
  vox.box(-8, 60, -16, 44, 63, -10, outer);
  vox.box(-8, 22, -15, 44, 23, -10, outer);
  vox.box(-7, 23, -11, -5, 61, -9, frame);
  vox.box(41, 23, -11, 43, 61, -9, frame);
  vox.box(-7, 59, -11, 43, 61, -9, frame);
  vox.box(-10, 22, -15, 45, 23, -7, frame);
  vox.box(-10, 23, -8, 45, 23, -7, pale);
  vox.box(-5, 39, -15, 41, 40, -10, frame);
  vox.box(-5, 40, -10, 41, 40, -9, pale);
  vox.box(18, 24, -14, 19, 59, -11, frame);
  vox.box(16, 41, -10, 18, 41, -10, '#a57b54');
  vox.set(17, 42, -10, '#edc88b');
  return vox;
}

function cityModel() {
  const vox = new Vox();
  const sky = ['#1e2c49', '#283551', '#3c405a', '#584b65', '#77576f', '#976971'];
  vox.box(-15, 18, -24, 49, 63, -24, (x, y) => sky[Math.min(sky.length - 1, Math.floor((63 - y) / 7.55))], true);
  for (const [x, y] of [[-3, 53], [6, 56], [13, 50], [24, 57], [36, 53], [39, 47]]) {
    vox.set(x, y, -23, '#b9a5bd', true);
  }

  // Layer the dark glass towers behind the nearer brick street.
  for (const [x, width, top, hue] of [
    [-12, 7, 46, '#2d385a'], [-6, 8, 48, '#3c405a'], [1, 8, 44, '#33364e'],
    [10, 7, 47, '#383758'], [19, 7, 43, '#333450'], [26, 6, 45, '#303958'],
    [36, 8, 48, '#33435f'], [44, 6, 43, '#4f475d'],
  ]) {
    vox.box(x, 21, -23, x + width, top, -21, hue);
    for (let ix = x + 1; ix < x + width; ix += 2) for (let y = 33; y < top - 1; y += 3) {
      if (hash3(ix, y, 4) > 0.7) vox.set(ix, y, -20, '#9a797a', true);
    }
  }

  // The Empire State Building's setbacks narrow into its bright mast.
  const tower = new Vox();
  tower.box(26, 27, -19, 37, 45, -16, '#62576d');
  tower.box(28, 35, -19, 35, 49, -16, '#817185');
  tower.box(29, 39, -18, 34, 52, -15, '#9a8890');
  tower.box(30, 49, -17, 33, 53, -15, '#b19da1');
  tower.box(31, 53, -17, 32, 56, -16, '#e2cabb', true);
  tower.box(31, 56, -16, 31, 59, -16, '#eebcab', true);
  tower.set(31, 59, -15, '#e68a85', true);
  tower.box(30, 50, -15, 33, 50, -15, '#e6bf91', true);
  for (const x of [29, 31, 34]) for (let y = 37; y <= 47; y += 2) {
    if (hash3(x, y, 23) > 0.2) tower.set(x, y, -14, '#f4c88d', true);
  }
  vox.add(tower, 0, -2, 0);

  const rows = [[-5, 7, 34, '#795663'], [3, 14, 33, '#885b63'], [15, 22, 31, '#76505d'], [26, 39, 30, '#724c5e'], [40, 46, 34, '#63475d']];
  for (const [left, right, roof, brick] of rows) {
    vox.box(left, 20, -17, right, roof, -15, brick);
    vox.box(left - 1, roof, -17, right + 1, roof + 1, -14, '#5a4359');
    vox.box(left - 1, roof + 1, -15, right + 1, roof + 1, -14, '#9c6870');
    for (let x = left + 2; x < right - 1; x += 4) for (let y = 26; y < roof - 1; y += 4) {
      const lit = hash3(x, y, 23) > 0.38;
      vox.box(x, y, -14, x + 1, y + 1, -14, lit ? '#ffc58e' : '#403d58', lit);
      vox.box(x - 1, y - 1, -14, x + 2, y - 1, -14, '#b48079');
    }
  }
  const iron = '#302539';
  for (const y of [27, 31]) {
    vox.line([4, y, -13], [12, y, -13], iron);
    for (let x = 4; x <= 12; x += 2) vox.line([x, y, -13], [x, y + 1, -13], iron);
  }
  vox.line([4, 27, -13], [11, 31, -13], '#52374a');
  vox.line([11, 25, -13], [11, 27, -13], iron);

  for (const x of [6, 11]) vox.box(x, 34, -16, x, 44, -14, '#594253');
  for (let x = -3; x <= 3; x++) for (let z = -2; z <= 2; z++) {
    if (x * x + z * z > 10) continue;
    vox.box(8 + x, 43, -15 + z, 8 + x, 48, -15 + z, (x + z) % 2 ? '#8b604e' : '#9b705a');
    vox.set(8 + x, 49 - Math.floor(Math.hypot(x, z) / 1.35), -15 + z, '#64465e');
    vox.set(8 + x, 44, -15 + z, '#523a4e');
    vox.set(8 + x, 47, -15 + z, '#5e4552');
  }
  vox.set(8, 50, -15, '#705668');
  for (const { x, y, z } of vox.m.values()) {
    if (x < -10 || x > 41 || y > 60) vox.set(x, y, z, null);
  }
  return vox;
}

function furnitureModel() {
  const vox = new Vox();
  for (const [x, z] of [[-41, 1], [-12, 1], [-41, 11], [-12, 11]]) {
    vox.box(x, 1, z, x + 2, 14, z + 2, '#664738');
    vox.set(x + 1, 2, z + 2, '#966343');
  }
  vox.box(-44, 13, 0, -9, 15, 14, '#8a543c');
  vox.box(-44, 15, 13, -9, 15, 14, '#b87d54');
  vox.box(-41, 11, 11, -12, 13, 13, '#74503e');
  vox.box(-39, 12, 14, -14, 13, 14, '#9b6749');
  vox.box(-27, 12, 15, -24, 12, 15, '#d1a76b');
  vox.box(-38, 5, 3, -16, 6, 11, '#87604b');

  const shadow = '#7e777f', paint = '#c9b5a7';
  for (let x = 1; x <= 37; x += 4) {
    vox.box(x, 4, -8, x + 2, 18, -3, paint);
    vox.box(x, 7, -3, x, 15, -2, '#e6ccb5');
    vox.box(x + 2, 4, -3, x + 2, 17, -3, shadow);
    vox.box(x, 17, -7, x + 2, 19, -4, '#dfc3af');
  }
  vox.box(-1, 2, -7, 40, 4, -4, shadow);
  vox.box(38, 4, -7, 39, 11, -5, '#a38578');
  vox.box(38, 11, -9, 41, 12, -5, '#8c746f');
  vox.box(13, 1, 10, 42, 1, 20, '#a85958');
  vox.box(15, 1, 12, 40, 1, 18, '#a17074');
  vox.line([18, 2, 13], [37, 2, 13], '#c08070');
  return vox;
}

function phoneModel() {
  const vox = new Vox();
  vox.box(-6, 0, -4, 6, 1, 4, '#322b43');
  vox.box(-5, 2, -4, 5, 3, 2, '#4a3a51');
  vox.box(-5, 3, -4, 5, 4, 0, '#524258');
  for (let x = -4; x <= 4; x++) {
    const y = Math.abs(x) > 2 ? 5 : 6;
    vox.box(x, y, -4, x, y + 1, -2, '#493b50');
    vox.set(x, y + 1, -1, '#8a6e76');
  }
  for (const x of [-5, 5]) vox.box(x - 1, 4, -4, x + 1, 6, -1, '#3c3147');
  for (let x = -3; x <= 3; x++) for (let z = -2; z <= 3; z++) {
    const d = Math.hypot(x, (z - 1) * 1.18);
    if (d > 3.2) continue;
    const y = z >= 2 ? 2 : z >= 0 ? 3 : 4;
    vox.set(x, y, z, d > 1.65 ? '#dac0aa' : '#765f6d');
  }
  for (const [x, y, z] of [[0, 3, -1], [2, 3, 0], [2, 2, 2], [1, 2, 3], [-2, 2, 2], [-2, 3, 0]]) {
    vox.set(x, y + 1, z, '#50394f');
  }
  vox.set(0, 4, 1, '#e2c9ab');
  for (let i = 0; i < 21; i++) {
    vox.set(-6 - i * 0.24, 1 + Math.round(Math.sin(i * 1.9) * 0.65), -1 + i * 0.23, '#46344e');
  }
  return vox;
}

function mugModel() {
  const vox = new Vox();
  for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) {
    const d = Math.hypot(x, z);
    if (d > 2.65) continue;
    vox.set(x, 0, z, '#4b78a4');
    if (d > 1.48) {
      for (let y = 1; y <= 4; y++) vox.set(x, y, z, y === 2 ? '#c6d0c1' : '#749ac1');
      vox.set(x, 5, z, '#ebdbbd');
    } else vox.set(x, 3, z, '#875747');
  }
  vox.line([2, 1, 0], [4, 1, 0], '#7295b8');
  vox.line([4, 1, 0], [4, 4, 0], '#7da2c6');
  vox.line([4, 4, 0], [2, 4, 0], '#a0bdca');
  return vox;
}

function gaugeModel() {
  const vox = new Vox();
  const edge = '#765761', enamel = '#f1d7b9';
  vox.box(-6, 0, -1, 6, 34, 1, edge);
  vox.box(-5, -1, -1, 5, 35, 1, edge);
  vox.box(-5, 0, 2, 5, 34, 2, enamel);
  vox.line([-5, 33, 2], [5, 33, 2], '#dcc1a8');
  vox.box(-2, 5, 3, 2, 32, 3, '#8d9bb2');
  vox.line([-2, 5, 4], [-2, 32, 4], '#fbebd1');
  vox.line([2, 6, 4], [2, 31, 4], '#c9d6db');
  vox.line([-1, 32, 4], [1, 32, 4], '#fbebd1');
  for (let y = 8; y < 32; y += 3) {
    vox.line([-5, y, 3], [-3, y, 3], '#665871');
    if (y % 2 === 0) vox.set(4, y, 3, '#665871');
  }
  vox.set(0, 34, 3, '#c29b80');
  for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) {
    if (x * x + y * y > 9) continue;
    vox.set(x, 4 + y, 4, x * x + y * y > 5 ? '#f0d3b3' : '#e95363');
  }
  vox.set(-1, 5, 5, '#ffa28e');
  return vox;
}

function dialFill(value) {
  // The column uses a bounded visual scale while the counter displays the full guess.
  return Math.min(1, 0.04 + Math.log1p(Math.max(0, value)) / 8);
}

export function createScene({ canvas, W, H, from = 0, to = 0, lite }) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !lite, powerPreference: 'high-performance' });
  renderer.setSize(W, H, false);
  renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const solid = MAT.solid();
  const glow = MAT.glow();
  const geometries = new Set();
  const object = (vox, options = {}) => {
    const model = toObject(vox, { jitter: 0.025, ...options }, { solid, glow });
    model.traverse((child) => { if (child.geometry) geometries.add(child.geometry); });
    return model;
  };
  const place = (item, x, y, z) => {
    item.position.set(x, y, z);
    scene.add(item);
    return item;
  };

  place(object(apartmentModel()), 0, 0, 0);
  const city = object(cityModel(), { castShadow: false });
  city.traverse((mesh) => { if (mesh.isMesh) mesh.receiveShadow = false; });
  place(city, 0, 0, 0);
  place(object(furnitureModel()), 0, 0, 0);
  const phone = place(object(phoneModel(), { scale: 1.08 }), -33, 15.7, 8);
  phone.rotation.set(0.04, 0.30, 0);
  place(object(mugModel()), MUG_X, 15.5, MUG_Z);
  place(object(gaugeModel()), THERMOMETER_X, 21, THERMOMETER_Z);

  const liquid = new Vox().box(-1, 0, 0, 1, 1, 0, '#f55260', true);
  liquid.line([-1, 0, 1], [-1, 1, 1], '#ffb192', true);
  const mercury = place(object(liquid, { castShadow: false }), THERMOMETER_X, 25.5, THERMOMETER_Z + 4.45);
  const cursor = place(object(new Vox().set(0, 0, 0, '#ffbea5', true), { castShadow: false }), THERMOMETER_X, 26, THERMOMETER_Z + 5.1);

  const steamGeometry = new THREE.BoxGeometry(1, 1, 1);
  const random = rng(1954);
  const steam = Array.from({ length: lite ? 9 : 15 }, (_, index) => {
    const material = new THREE.MeshBasicMaterial({ color: '#e5e9f5', transparent: true, opacity: 0, depthWrite: false });
    const particle = place(new THREE.Mesh(steamGeometry, material), 0, 0, 0);
    return { particle, birth: 0.06 + index * (lite ? 0.25 : 0.145), seed: random(), lifetime: 1.06 + random() * 0.28 };
  });

  scene.add(new THREE.HemisphereLight('#d8d4f7', '#9c765e', 1.32));
  const key = new THREE.DirectionalLight('#ffe0b0', 2.23);
  key.position.set(-29, 52, 68);
  key.target.position.set(-7, 17, 0);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(lite ? 512 : 1024);
  Object.assign(key.shadow.camera, { left: -56, right: 56, top: 48, bottom: -43, near: 3, far: 164 });
  key.shadow.bias = -0.00027;
  key.shadow.normalBias = 0.18;
  key.shadow.radius = 2.35;
  scene.add(key, key.target);
  place(new THREE.DirectionalLight('#a9bbef', 1.05), 31, 39, -31);
  const mugGlow = place(new THREE.PointLight('#ffd1a6', 26, 21), MUG_X - 2, MUG_Y + 4, MUG_Z + 1);

  const halfHeight = Math.max(40, 58.5 * H / W);
  const halfWidth = halfHeight * W / H;
  const camera = new THREE.OrthographicCamera(-halfWidth, halfWidth, halfHeight * 1.21, -halfHeight * 0.79, 1, 295);
  const startLevel = dialFill(from);
  const endLevel = dialFill(to);

  function update(t) {
    const elapsed = phase(t, WARM_START, WARM_END);
    const warming = 1 - (1 - elapsed) ** 2.03;
    const settle = Math.sin(Math.PI * phase(t, WARM_END, 3.09));
    const height = TUBE_LENGTH * mix(startLevel, endLevel, warming);
    mercury.scale.y = height / 2;
    mercury.position.y = 25.5 + mercury.scale.y / 2;
    cursor.position.y = 25.5 + height;
    mugGlow.intensity = 24 + 9 * warming;

    for (const { particle, birth, seed, lifetime } of steam) {
      const age = phase(t, birth, birth + lifetime);
      particle.visible = age > 0 && age < 1;
      if (!particle.visible) continue;
      particle.material.opacity = 0.63 * smooth(phase(age, 0, 0.20)) * (1 - smooth(phase(age, 0.42, 1)));
      particle.position.set(
        MUG_X - age ** 0.82 * 7.4 + Math.sin(age * Math.PI) * 5 + Math.sin(age * 8 + seed * 6) * (0.4 + age),
        MUG_Y + 2.6 + age * 15.3,
        MUG_Z - age * 10.4 + (seed - 0.5) * 1.8,
      );
      const grow = Math.sin(Math.PI * age) * (1.25 + age * 2.2);
      particle.scale.set(grow, grow * 1.45, grow);
      particle.rotation.set(seed * 4 + age, age * 2, age * 3);
    }

    const approach = smooth(phase(t, 0.1, 2.97));
    camera.position.set(mix(22, 14, approach), mix(47, 42, approach), 143);
    camera.lookAt(mix(-2, -4, approach), 26, 0);
    camera.zoom = mix(1, 1.023, approach);
    camera.updateProjectionMatrix();

    return {
      count: Math.round(mix(from, to, warming)),
      settle,
      fadeIn: phase(t, 0, 0.23),
      fadeOut: phase(t, 3.17, DURATION),
    };
  }

  return {
    D: DURATION,
    update,
    render() { renderer.render(scene, camera); },
    dispose() {
      for (const geometry of geometries) geometry.dispose();
      for (const { particle } of steam) particle.material.dispose();
      for (const resource of [solid, glow, steamGeometry, key.shadow]) resource.dispose();
      renderer.dispose();
    },
  };
}
