import * as THREE from 'three';
import { MAT, Vox, hash3, rng, toObject } from './voxel.js';

const DURATION = 3.5;
const RED = '#cf102e';
const PAPER = '#f8f0df';
const POLE_X = -36;
const TOP_Y = 52;
const FLAG_Z = -4;
const COUNTER_Y = 13.5;
const clamp = (x) => Math.max(0, Math.min(1, x));
const phase = (t, start, end) => clamp((t - start) / (end - start));
const smooth = (x) => x * x * (3 - 2 * x);
const mix = (a, b, w) => a + (b - a) * w;

// Voxel-size samples of the Canadian Heritage flag, cropped to the white square.
const MAPLE_SPANS = [
  '35,37', '35,37', '34,38', '34,38', '33,39', '33,39', '32,40', '24,25,32,40,47,48',
  '24,27,31,41,45,48', '24,29,31,41,43,48', '25,47', '25,47', '25,47', '25,47', '25,47', '26,46',
  '18,19,26,46,53,54', '18,20,26,46,52,54', '17,21,26,46,51,55', '17,22,27,45,50,55',
  '8,14,16,23,27,45,49,56,58,64', '9,24,27,45,48,63', '9,24,27,45,48,63', '9,26,27,45,46,63',
  '10,62', '10,62', '10,62', '11,61', '11,61', '10,62', '8,64', '9,63', '10,62', '11,61', '12,60', '13,59',
  '15,57', '16,56', '17,55', '18,54', '19,53', '20,52', '21,51', '21,51', '21,51', '21,51',
  '20,30,34,38,42,52', '20,25,35,37,47,52', '35,37', '35,37', '35,37', '35,37',
  '34,38', '34,38', '34,38', '34,38', '34,38', '34,38', '34,38', '34,38', '35,37',
];

// Pixel sampling of the KFC Canada wordmark. The sign and the bucket share the same lettering.
const WORDMARK = [
  '...XXXXXX..XXXXXX.XXXXXXXXXXX....XXXXXXX...',
  '..XXXXXXX..XXXXXXXXXXXXXXXXX..XXXXXXXXXX..',
  '...XXXXX...XXXX...XXXXX...XX..XXXXX...XX...',
  '...XXXXX.XXXX.....XXXXX...XX.XXXXX....XX...',
  '...XXXX.XXXX......XXXX......XXXXX..........',
  '...XXXXXXXX.......XXXXXXXX..XXXXX..........',
  '..XXXXXXXXX......XXXXXXXXX..XXXX...........',
  '..XXXXXXXXXX.....XXXXXXXXX..XXXX...........',
  '..XXXX.XXXXXX....XXXX.......XXXXX..........',
  '..XXXX..XXXXX....XXXX.......XXXXXX.........',
  '.XXXXX...XXXXX..XXXXX........XXXXXXXXXX...',
  'XXXXXXX..XXXXXXXXXXXX.........XXXXXXXX....',
  'XXXXXX.....XXXX.XXXXX...........XXXXXX.....',
];

function flagTexture() {
  const pixels = document.createElement('canvas');
  pixels.width = 144;
  pixels.height = 72;
  const paint = pixels.getContext('2d');
  paint.fillStyle = '#fff8ed';
  paint.fillRect(0, 0, 144, 72);
  paint.fillStyle = RED;
  paint.fillRect(0, 0, 36, 72);
  paint.fillRect(108, 0, 36, 72);
  for (const [index, row] of MAPLE_SPANS.entries()) {
    const spans = row.split(',').map(Number);
    for (let i = 0; i < spans.length; i += 2) paint.fillRect(36 + spans[i], 6 + index, spans[i + 1] - spans[i], 1);
  }
  const texture = new THREE.CanvasTexture(pixels);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  return texture;
}

function wordmarkModel(color) {
  const vox = new Vox();
  for (const [row, line] of WORDMARK.entries()) {
    for (let col = 0; col < line.length; col++) {
      if (line[col] === 'X') vox.set(col - 21, 6 - row, 0, color);
    }
  }
  return vox;
}

function lotModel() {
  const vox = new Vox();
  vox.box(-46, -4, -19, 45, -2, 25, '#283451');
  vox.box(-45, -1, -18, 44, 0, 24, (x, y, z) => hash3(x, y, z) > 0.83 ? '#5b5970' : '#494a62');
  vox.box(-45, 1, -17, -41, 1, 23, '#9292a2');
  vox.box(40, 1, -17, 44, 1, 23, '#8c8997');
  vox.box(-40, 0, -17, -17, 0, 6, (x, y, z) => hash3(x, y, z) > 0.77 ? '#6d5847' : '#574940');
  for (let x = -32; x <= 36; x += 8) vox.box(x, 0, 21, x + 2, 0, 22, '#ac997f');
  vox.box(-40, 1, -6, -32, 2, 1, '#a49aa0');
  vox.box(-38, 3, -5, -34, 4, -1, '#c3b9ad');
  const pole = (x) => x === POLE_X ? '#ded1b3' : '#8d8ba9';
  vox.box(POLE_X - 1, 5, FLAG_Z, POLE_X, TOP_Y - 1, FLAG_Z, pole);
  vox.box(POLE_X - 1, TOP_Y, FLAG_Z - 1, POLE_X + 1, TOP_Y + 1, FLAG_Z + 1, '#c4a46e');
  vox.set(POLE_X, TOP_Y + 2, FLAG_Z, '#dfc18a');
  for (const y of [TOP_Y - 2, TOP_Y - 20]) vox.set(POLE_X + 1, y, FLAG_Z, '#e4d4b1');
  for (let i = 0; i < 35; i++) {
    const x = Math.round(-41 + hash3(i, 4, 9) * 30);
    const z = Math.round(-8 + hash3(i, 3, 7) * 27);
    vox.set(x, 0, z, ['#af562f', '#c88944', '#8d3d37'][i % 3]);
  }
  return vox;
}

function treeModel() {
  const vox = new Vox();
  vox.box(-1, 0, -1, 1, 13, 1, '#65443e');
  for (const side of [-1, 1]) vox.line([0, 9, 0], [side * 5, 17, side], '#67463d');
  const crowns = [[-4, 16, 0, 5], [0, 19, -1, 6], [4, 18, 1, 5], [0, 23, 0, 4]];
  const shades = ['#81323b', '#a64340', '#c06046', '#d88751'];
  for (const [cx, cy, cz, radius] of crowns) {
    for (let x = -radius; x <= radius; x++) for (let y = -radius; y <= radius; y++) for (let z = -radius; z <= radius; z++) {
      const noise = hash3(x + cx, y + cy, z + cz);
      if (Math.hypot(x, y * 1.15, z) <= radius - 1 + noise * 1.5) {
        vox.set(cx + x, cy + y, cz + z, shades[Math.min(3, Math.floor(noise * 3 + (y > 1 ? 1 : 0)))]);
      }
    }
  }
  return vox;
}

function standModel() {
  const vox = new Vox();
  vox.box(-5, 0, -15, 37, 2, 10, '#6d6269');
  vox.box(-4, 3, -15, 36, 33, -14, '#a09382');
  vox.box(-4, 3, -15, -2, 33, 10, '#d8c8ac');
  vox.box(34, 3, -15, 36, 33, 10, '#c0a691');
  vox.box(-4, 3, 7, 36, 11, 10, (x, y) => (y + 1) % 4 === 0 ? '#ad9180' : '#cbb79d');
  vox.box(-4, 3, 11, 36, 5, 11, '#af6b57');
  vox.box(-5, 12, -7, 36, 13, 21, '#815747');
  vox.box(-6, 12, 20, 37, 13, 22, '#b28464');
  vox.box(-5, 14, 7, -2, 33, 9, '#f1e3cb');
  vox.box(34, 14, 7, 37, 33, 9, '#e2ceb3');
  vox.box(-4, 32, 8, 36, 33, 10, '#ae2440');
  vox.box(-6, 33, -16, 38, 35, 10, '#d5c4a8');
  vox.box(-7, 35, -17, 39, 37, 18, '#7b263b');
  for (let x = -7; x <= 39; x++) {
    const color = Math.floor((x + 7) / 5) % 2 ? '#cc1836' : '#f3e4cc';
    vox.box(x, 37, 9, x, 37, 13, color);
    vox.box(x, 36, 14, x, 36, 17, color);
    vox.set(x, 35, 18, color);
  }
  vox.box(3, 18, -13, 29, 28, -12, '#584352');
  for (const x of [5, 14, 23]) {
    vox.box(x, 20, -11, x + 5, 26, -11, '#b69b78');
    vox.box(x, 25, -10, x + 5, 26, -10, '#bb5960');
    for (const y of [21, 23]) vox.line([x + 1, y, -10], [x + 4, y, -10], '#746567');
  }
  vox.box(2, 23, 3, 5, 26, 6, '#38475b');
  vox.box(30, 23, 3, 33, 26, 6, '#38475b');
  for (const x of [3, 31]) vox.box(x, 23, 6, x + 1, 24, 6, '#ffe0a0', true);
  vox.box(27, 14, 3, 31, 15, 7, '#626170');
  vox.box(27, 16, 3, 31, 18, 4, '#7a808d');
  vox.box(28, 16, 5, 30, 17, 5, '#aad1b5');
  vox.box(0, 14, -3, 7, 19, 4, '#564658');
  for (let y = 15; y <= 19; y += 2) vox.line([1, y, 5], [6, y, 5], '#bb9f81');
  vox.box(5, 41, 4, 8, 43, 7, '#594b55');
  vox.box(23, 37, 5, 25, 40, 7, '#6a3746');
  vox.box(8, 37, 5, 10, 40, 7, '#6a3746');
  vox.box(2, 39, 6, 32, 50, 8, '#822b3c');
  vox.box(3, 40, 9, 31, 49, 9, '#f8ebd2');
  return vox;
}

function chickenBucketModel() {
  const vox = new Vox();
  for (let y = 0; y < 15; y++) {
    const radius = 5.25 + y * 0.156;
    for (let x = -8; x <= 8; x++) for (let z = -8; z <= 8; z++) {
      const r = Math.hypot(x, z);
      if (r > radius || (r < radius - 1.1 && y > 0)) continue;
      const angle = Math.atan2(x, z);
      let color = PAPER;
      if (Math.abs(angle) > 0.46 && Math.floor((angle + Math.PI) * 1.92) % 2 === 0) color = RED;
      if (y === 0) color = '#b36e68';
      if (y === 14) color = '#fff5de';
      vox.set(x, y, z, color);
    }
  }
  // The inset logo face follows the taper while staying flat enough to read.
  vox.box(-3, 5, 5, 3, 10, 7, '#f7ebdb');
  return vox;
}

function chickenModel() {
  const vox = new Vox();
  const colors = ['#9b522e', '#b86b35', '#cc8743', '#e8a655', '#f1ba69'];
  for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) for (let y = 3; y <= 11; y++) {
    const noise = hash3(x, y, z);
    if (Math.hypot(x * 1.04, (y - 7) * 0.82, z) <= 3.4 + noise * 0.65) {
      vox.set(x, y, z, colors[Math.min(4, Math.floor(noise * 4 + y * 0.07))]);
    }
  }
  vox.box(0, 0, 0, 0, 5, 0, '#e6c6a0');
  vox.box(-1, 0, 0, 1, 0, 0, '#fff1cc');
  return vox;
}

function staffModel() {
  const vox = new Vox();
  vox.box(-3, 0, -2, 3, 11, 2, '#99273e');
  vox.box(-4, 9, -2, 4, 12, 2, '#b23c47');
  vox.box(-2, 12, -2, 2, 17, 2, '#b67d61');
  vox.box(-3, 16, -2, 3, 18, 2, '#603446');
  vox.box(-3, 16, 2, 3, 16, 3, '#7e3648');
  vox.box(-1, 9, 3, 1, 12, 3, '#d9b39b');
  vox.set(-1, 15, 3, '#513643').set(1, 15, 3, '#513643');
  return vox;
}

export function createScene({ canvas, W, H, from = 0, to, lite }) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !lite, powerPreference: 'high-performance' });
  renderer.setSize(W, H, false);
  renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const solid = MAT.solid(), glow = MAT.glow();
  const geometries = new Set();
  function object(vox, options = {}) {
    const mesh = toObject(vox, { jitter: 0.035, ...options }, { solid, glow });
    mesh.traverse((child) => { if (child.geometry) geometries.add(child.geometry); });
    return mesh;
  }

  function place(parent, child, x, y, z) {
    child.position.set(x, y, z);
    parent.add(child);
    return child;
  }

  place(scene, object(lotModel()), 0, 0, 0);
  place(scene, object(standModel()), 0, 0, 0);
  place(scene, object(wordmarkModel(RED), { scale: 0.61, castShadow: false, jitter: 0 }), 17, 44.4, 9.75);
  const tree = object(treeModel(), { scale: 0.91 });
  place(scene, tree, -27, 0.5, -12);
  const worker = object(staffModel(), { scale: 0.82 });
  place(scene, worker, 26.5, 11.8, -8.4);
  const sleeve = object(new Vox().box(-1, -1, 0, 1, 1, 3, '#9f2d43').box(-1, -1, 4, 1, 1, 5, '#e1b995'));
  scene.add(sleeve);
  const armAxis = new THREE.Vector3(0, 0, 1);
  const reachVector = new THREE.Vector3();
  const handTarget = new THREE.Vector3();
  const restingHand = new THREE.Vector3(25, 18, -0.6);

  const bucket = new THREE.Group();
  place(scene, bucket, 16.5, COUNTER_Y, -0.4);
  place(bucket, object(chickenBucketModel()), 0, 0, 0);
  place(bucket, object(wordmarkModel('#a51732'), { scale: 0.15, jitter: 0, castShadow: false }), 0, 7.7, 7.68);
  const chicken = object(chickenModel());
  const pieces = [
    [-3.8, 11.8, 2.2, 0.31, -0.36], [2.0, 12.6, 2.0, 0.29, 0.38], [4.2, 11.2, -1.7, -0.47, 0.34],
    [-2.2, 12.4, -2.2, -0.44, -0.28], [0.1, 12.8, -0.7, -0.19, 0.19],
  ].map(([x, y, z, tilt, slant], index) => {
    const piece = place(bucket, chicken.clone(), x, y, z);
    piece.scale.setScalar(index === 2 ? 0.62 : 0.68);
    return { piece, tilt, slant };
  });

  const texture = flagTexture();
  const flagMaterial = new THREE.MeshStandardMaterial({ map: texture, side: THREE.DoubleSide, roughness: 0.9 });
  const flagWidth = 40;
  const flagHeight = flagWidth / 2;
  const flagGeometry = new THREE.PlaneGeometry(flagWidth, flagHeight, lite ? 24 : 36, lite ? 10 : 16);
  const flagPositions = flagGeometry.attributes.position;
  const flatFlag = Float32Array.from(flagPositions.array);
  flagPositions.setUsage(THREE.DynamicDrawUsage);
  flagGeometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 27);
  const flag = new THREE.Mesh(flagGeometry, flagMaterial);
  flag.castShadow = !lite;
  place(scene, flag, POLE_X + 1.1 + flagWidth / 2, TOP_Y - 1.5 - flagHeight / 2, FLAG_Z + 0.3);

  const steamGeometry = new THREE.BoxGeometry(1, 1, 1);
  const steamMaterial = new THREE.MeshBasicMaterial({ color: '#f0dfcf', opacity: 0.31, transparent: true, depthWrite: false });
  const steam = Array.from({ length: lite ? 6 : 10 }, (_, index) => {
    const puff = new THREE.Mesh(steamGeometry, steamMaterial);
    scene.add(puff);
    return { puff, index };
  });

  const leafGeometry = new THREE.BoxGeometry(1.3, 0.3, 0.85);
  const leafMaterials = ['#e38a42', '#b74639', '#d06b41'].map((color) => new THREE.MeshLambertMaterial({ color }));
  const random = rng(2781);
  const leaves = Array.from({ length: 6 }, (_, index) => {
    const leaf = new THREE.Mesh(leafGeometry, leafMaterials[index % leafMaterials.length]);
    scene.add(leaf);
    return { leaf, x: -39 + 11 * random(), y: 2.4 + 4.8 * random(), z: 5 + 9 * random(), offset: random() * 3 };
  });

  scene.add(new THREE.HemisphereLight('#dce5ff', '#7c5e71', 1.25));
  const key = new THREE.DirectionalLight('#ffe1b8', 2.42);
  key.position.set(-29, 61, 56);
  key.target.position.set(0, 18, 0);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(lite ? 512 : 1024);
  Object.assign(key.shadow.camera, { left: -52, right: 52, top: 50, bottom: -43, near: 6, far: 170 });
  key.shadow.bias = -0.00025;
  key.shadow.normalBias = 0.18;
  key.shadow.radius = 2.25;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#a9b8ff', 1.07);
  rim.position.set(22, 48, -48);
  scene.add(rim);
  const heater = new THREE.PointLight('#ffd19b', 100, 38);
  place(scene, heater, 17, 24.5, 4.8);

  const halfHeight = Math.max(39, 53 * H / W);
  const halfWidth = halfHeight * W / H;
  const camera = new THREE.OrthographicCamera(-halfWidth, halfWidth, halfHeight * 1.23, -halfHeight * 0.77, 1, 265);

  function update(t) {
    const serve = smooth(phase(t, 0.52, 2.32));
    const settle = Math.sin(Math.PI * phase(t, 2.32, 2.62));
    bucket.position.z = mix(-0.4, 13.5, serve);
    bucket.rotation.y = mix(-0.10, 0.04, serve);
    for (const { piece, tilt, slant } of pieces) piece.rotation.set(tilt + 0.045 * settle, 0, slant - 0.065 * settle);

    const retract = smooth(phase(t, 2.17, 2.8));
    worker.position.z = mix(-8.4, -1.5, serve * (1 - retract));
    worker.rotation.y = -0.22 - 0.1 * serve;
    worker.rotation.x = 0.04 * Math.sin(serve * Math.PI);
    sleeve.position.set(24.1, 20.3, worker.position.z + 1.4);
    handTarget.set(22.7, 19, bucket.position.z + 1.1).lerp(restingHand, retract);
    reachVector.subVectors(handTarget, sleeve.position);
    sleeve.scale.z = reachVector.length() / 5.5;
    sleeve.quaternion.setFromUnitVectors(armAxis, reachVector.normalize());

    const gust = Math.sin(Math.PI * phase(t, 0.65, 2.88));
    for (let i = 0; i < flagPositions.count; i++) {
      const x = flatFlag[3 * i], y = flatFlag[3 * i + 1];
      const u = (x + flagWidth / 2) / flagWidth;
      const wind = u ** 1.24 * (0.78 + 0.33 * gust);
      flagPositions.setXYZ(i, x - u * (0.31 + 0.65 * wind), y - 0.7 * wind + 1.05 * wind * Math.sin(u * 7 - t * 3.6),
        wind * (2.15 * Math.sin(u * 8.1 - t * 4.0 + y * 0.035) + 0.6 * Math.sin(u * 17 - t * 6.5)));
    }
    flagPositions.needsUpdate = true;
    flagGeometry.computeVertexNormals();

    for (const { puff, index } of steam) {
      const age = phase(t, 1.87 + index * 0.095, 2.78 + index * 0.095);
      puff.visible = age > 0 && age < 1;
      if (!puff.visible) continue;
      const puffScale = Math.sin(age * Math.PI) * (0.85 + age * 0.77);
      puff.scale.set(puffScale, puffScale * 1.14, puffScale);
      puff.position.set(16 + (index % 4) - age * 6, COUNTER_Y + 19 + age * 3.2,
        mix(-0.4, 13.5, smooth(phase(t - age * 0.35, 0.52, 2.32))) + 3.6 + age * 3.4);
      puff.rotation.set(age, index, age * 2);
    }

    for (const { leaf, x, y, z, offset } of leaves) {
      const travel = phase(t, 0.38 + offset * 0.16, 2.9 + offset * 0.13);
      const lift = Math.sin(travel * Math.PI);
      leaf.position.set(x + travel * (12 + offset), 0.65 + lift * y, z + 2 * lift);
      leaf.rotation.set(offset + travel * 5.6, offset + travel * 3.1, travel * 3.8);
    }

    const push = smooth(phase(t, 0.2, 2.88));
    camera.position.set(mix(29, 16, push), mix(50, 46, push), 132);
    camera.lookAt(0, 22.8, 0);
    camera.zoom = mix(1, 1.025, push);
    camera.updateProjectionMatrix();

    const count = 1 - (1 - phase(t, 0.2, 2.55)) ** 2.2;
    return {
      count: Math.round(mix(from, to, count)),
      settle: Math.sin(Math.PI * phase(t, 2.55, 2.93)),
      fadeIn: phase(t, 0, 0.27),
      fadeOut: phase(t, 3.17, DURATION),
    };
  }

  return {
    D: DURATION,
    update,
    render: () => renderer.render(scene, camera),
    dispose() {
      for (const geometry of geometries) geometry.dispose();
      for (const resource of [solid, glow, texture, flagGeometry, flagMaterial, steamGeometry, steamMaterial, leafGeometry, ...leafMaterials, key.shadow]) resource.dispose();
      renderer.dispose();
    },
  };
}
