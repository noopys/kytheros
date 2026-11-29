import * as THREE from 'three';
import { MAT, Vox, hash3, rng, toObject } from './voxel.js';

const DURATION = 3.5;
const WHEEL_RADIUS = 6.4;
const ROAD_Z = 12;
const clamp = (x) => Math.max(0, Math.min(1, x));
const phase = (t, start, end) => clamp((t - start) / (end - start));
const smooth = (x) => x * x * (3 - 2 * x);
const mix = (a, b, x) => a + (b - a) * x;

const PALETTE = {
  paint: '#9f2637', bright: '#b83843', darkRed: '#6e2034',
  brass: '#ddac59', brassDark: '#976a35', brassLight: '#fad083',
  metal: '#2b2733', seat: '#362b31', edge: '#524044',
  hide: ['#827c86', '#8e8590', '#99909a', '#a39aa3'],
  horn: '#dfcbbc', hoof: '#514957', fold: '#6d6471',
};

function ellipsoid(vox, cx, cy, cz, rx, ry, rz, shade) {
  for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) {
    for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) {
      for (let z = Math.ceil(cz - rz); z <= cz + rz; z++) {
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2 <= 1) {
          vox.set(x, y, z, typeof shade === 'function' ? shade(x, y, z) : shade);
        }
      }
    }
  }
}

const hide = (x, y, z) => PALETTE.hide[Math.min(3, Math.floor(hash3(x, y, z) * 2 + (y > 11 ? 1 : 0)))];

function groundModel() {
  const v = new Vox();
  v.box(-55, -3, -24, 55, -1, 24, '#4e353e');
  for (let x = -56; x <= 56; x++) {
    for (let z = -25; z <= 25; z++) {
      if (Math.abs(x) > 52 && Math.abs(z) > 22 && Math.abs(x) + Math.abs(z) > 77) continue;
      const noise = hash3(x, 0, z);
      const trail = z > 3 && z < 20 + Math.sin(x * 0.16) * 1.5;
      const rut = trail && (Math.abs(z - 6) < 1.3 || Math.abs(z - 16) < 1.3);
      const shades = rut ? ['#a36a47', '#ab7250', '#bb8258'] : trail
        ? ['#b17d4f', '#be8b55', '#c3925c']
        : ['#686645', '#79734a', '#908357'];
      const distance = ((x - 8) / 29) ** 2 + ((z + 15) / 9) ** 2;
      const height = trail ? 0 : Math.round(4 * Math.exp(-distance));
      v.box(x, 0, z, x, height, z, shades[Math.floor(noise * shades.length)]);
    }
  }
  return v;
}

function scrubModel() {
  const v = new Vox();
  const random = rng(531);
  for (let i = 0; i < 44; i++) {
    const x = Math.round(-52 + random() * 104);
    const z = random() > 0.22 ? Math.round(-23 + random() * 23) : 21 + Math.round(random() * 3);
    if (Math.abs(x - 10) < 23 && z > -22 && z < -2) continue;
    const y = 1 + Math.floor(random() * 2);
    v.line([x, 1, z], [x - 1, y + 1, z], '#b7a26b');
    v.line([x, 1, z], [x + 1, y + 2, z + 1], '#8a8857');
    v.line([x, 1, z], [x - 2, y, z - 1], '#797449');
  }
  for (const [x, y, z, rx, rz] of [[-47, 2, -12, 5, 3], [45, 2, -19, 7, 5], [48, 2, -13, 4, 3], [40, 1, -21, 5, 3]]) {
    ellipsoid(v, x, y, z, rx, y + 1, rz, (a, b, c) => hash3(a, b, c) > 0.5 ? '#9b8774' : '#88746d');
  }
  return v;
}

function acaciaModel() {
  const v = new Vox();
  v.box(-1, 0, -1, 1, 14, 1, '#6c4d41');
  v.box(0, 1, 1, 1, 11, 1, '#946f4b');
  v.line([0, 9, 0], [-10, 18, -1], '#735744');
  v.line([1, 12, 0], [12, 19, -1], '#735744');
  v.line([-1, 12, 0], [2, 23, 0], '#705142');
  v.line([-4, 13, 0], [-14, 18, 3], '#624d45');
  const color = (x, y, z) => ['#686d48', '#838253', '#93965d', '#ada066'][Math.floor(hash3(x, y, z) * 4)];
  ellipsoid(v, -11, 20, -1, 10, 3.2, 5.5, color);
  ellipsoid(v, 10, 21, -1, 12, 3.1, 6, color);
  ellipsoid(v, 0, 24, 0, 13, 3.5, 5.2, color);
  return v;
}

function modelTBody() {
  const { paint, bright, darkRed, brass, brassDark, brassLight, metal, seat, edge } = PALETTE;
  const v = new Vox();
  v.box(-18, 7, -6, 18, 8, 6, darkRed);
  v.box(-17, 9, -6, 7, 11, 6, paint);
  v.box(-17, 11, -6, -14, 14, 6, paint);
  for (const z of [-6, 6]) {
    v.box(-14, 11, z, -6, 14, z, bright);
    v.box(-5, 11, z, 4, 12, z, darkRed);
    v.line([-16, 10, z], [5, 10, z], '#bf664d');
    v.set(-9, 13, z, brass);
    v.box(-10, 7, z, 9, 7, z + Math.sign(z) * 3, metal);
    v.line([-9, 7, z + Math.sign(z) * 3], [7, 7, z + Math.sign(z) * 3], brassDark);
    for (const axle of [-12, 13]) {
      for (let offset = -6; offset <= 6; offset++) {
        const arch = 7 + Math.round(Math.sqrt(48 - offset ** 2));
        v.box(axle + offset, arch, z, axle + offset, arch + 1, z + 3 * Math.sign(z), offset < -3 ? paint : bright);
      }
    }
  }

  // Pleated touring benches and the long hood of the early brass-era car.
  for (const x of [-13, -3]) {
    v.box(x - 1, 12, -5, x + 3, 13, 5, seat);
    v.box(x - 2, 13, -5, x, 16, 5, seat);
    for (let z = -4; z <= 4; z += 2) v.line([x, 14, z], [x, 16, z], edge);
  }
  v.box(5, 9, -4, 16, 14, 4, paint);
  v.box(6, 15, -3, 16, 15, 3, bright);
  v.line([6, 16, 0], [16, 16, 0], '#cf5351');
  for (const side of [-1, 1]) {
    for (const x of [9, 11, 13, 15]) v.line([x, 11, side * 5], [x, 13, side * 5], darkRed);
    v.box(15, 12, side * 6, 17, 15, side * 8, brassDark);
    v.box(17, 12, side * 6, 18, 15, side * 8, brass);
    v.box(19, 13, side * 6, 19, 14, side * 8, '#ffe7a4', true);
    v.box(5, 13, side * 6, 5, 16, side * 6, brassDark);
    v.set(6, 15, side * 6, brassLight);
  }
  v.box(17, 9, -4, 18, 16, 4, brass);
  v.box(19, 10, -3, 19, 15, 3, '#37303a');
  for (const y of [11, 13, 15]) v.line([19, y, -2], [19, y, 2], '#5e4b47');
  v.box(17, 17, -1, 18, 17, 1, brassLight);
  v.set(17, 18, 0, brass);
  v.box(18, 7, -1, 19, 8, 1, metal);
  v.line([20, 8, -1], [20, 10, -1], brassDark);

  // Open sides, thin canopy stays and a weathered canvas roof.
  for (const z of [-6, 6]) {
    v.line([-16, 14, z], [-17, 23, z], metal);
    v.line([5, 14, z], [3, 23, z], '#49333a');
    v.line([-12, 15, z], [-7, 24, z], '#433843');
  }
  v.box(-18, 23, -7, 5, 24, 7, '#352a34');
  v.box(-16, 25, -5, 3, 25, 5, '#483941');
  v.box(-17, 22, -6, 4, 22, 6, '#67413b');
  for (const x of [-14, -7, 0]) v.line([x, 25, -5], [x, 25, 5], '#54414a');
  v.line([4, 14, 2], [1, 18, 3], metal);
  for (const [y, z] of [[19, 3], [18, 2], [18, 4], [17, 3]]) v.set(0, y, z, '#bb9356');
  return v;
}

function wheelModel() {
  const v = new Vox();
  for (let x = -7; x <= 7; x++) for (let y = -7; y <= 7; y++) {
    const radius = Math.hypot(x, y);
    if (radius >= 4.9 && radius <= WHEEL_RADIUS) {
      v.box(x, y, -1, x, y, 1, radius > 5.65 ? '#777279' : '#542e3b');
    }
  }
  for (let spoke = 0; spoke < 10; spoke++) {
    const angle = spoke * Math.PI / 5;
    v.line([0, 0, 1], [Math.sin(angle) * 5, Math.cos(angle) * 5, 1], '#9f3f43');
  }
  v.box(-1, -1, -1, 1, 1, 1, '#744138');
  v.set(0, 0, 2, PALETTE.brassLight);
  return v;
}

function driverModel() {
  const v = new Vox();
  v.box(-3, 0, -2, 0, 4, 2, '#b99462');
  v.box(-3, 5, -2, -1, 8, 1, '#916343');
  v.box(-4, 8, -3, 0, 8, 2, '#d8b179');
  v.box(-3, 9, -2, -1, 10, 1, '#c6a370');
  v.set(-1, 6, 1, '#4a3837');
  v.line([-1, 3, 1], [2, 4, 1], '#bd9a63');
  v.set(2, 4, 1, '#b98459');
  return v;
}

function rhinoBody() {
  const v = new Vox();
  ellipsoid(v, 2, 14, 0, 16.8, 9.6, 7, hide);
  ellipsoid(v, -6, 17, 0, 10, 10, 6.5, hide);
  ellipsoid(v, -10, 14, 0, 7, 7.8, 5.6, hide);
  ellipsoid(v, 13, 13, 0, 6.6, 8.8, 6.3, hide);
  for (const side of [-1, 1]) {
    v.line([-7, 12, side * 7], [-7, 16, side * 7], '#817984');
    v.line([-6, 11, side * 6], [-5, 13, side * 7], '#766d77');
  }
  return v;
}

function rhinoLeg() {
  const v = new Vox();
  ellipsoid(v, 0, -3, 0, 3.4, 5.7, 2.8, hide);
  v.box(-2, -11, -1, 2, -5, 1, '#756e77');
  v.box(-2, -12, -2, 2, -11, 2, PALETTE.hoof);
  for (const z of [-1, 0, 1]) v.set(-3, -12, z, '#af9b96');
  return v;
}

function rhinoHead() {
  const v = new Vox();
  ellipsoid(v, -5, 0, 0, 7, 5.4, 4.7, hide);
  ellipsoid(v, -10, -3, 0, 5.6, 3.7, 4.3, hide);
  v.box(-15, -6, -2, -12, -4, 2, '#827780');
  v.box(-14, -5, -3, -12, -4, 3, '#8d838b');
  v.line([-16, -5, -2], [-16, -5, 2], '#5b535b');
  for (const side of [-1, 1]) {
    v.set(-14, -3, side * 3, '#514851');
    v.set(-7, 0, side * 5, '#3e3540');
    v.set(-7, 1, side * 5, '#564858');
    v.set(-8, 0, side * 5, '#9f8f97');
    v.line([-11, -4, side * 4], [-9, -4, side * 4], PALETTE.fold);
  }
  // The larger nasal horn sits ahead of the smaller second horn.
  for (const { x, y, length, base } of [{ x: -13, y: -1, length: 9, base: 2.3 }, { x: -7, y: 2, length: 5, base: 1.8 }]) {
    for (let i = 0; i < length; i++) {
      const radius = mix(base, 0.35, i / (length - 1));
      const bend = Math.round(i * 0.2);
      for (let dx = -2; dx <= 2; dx++) for (let z = -2; z <= 2; z++) {
        if (Math.hypot(dx, z) <= radius) v.set(x + dx + bend, y + i, z, i > 1 ? PALETTE.horn : '#a39794');
      }
    }
  }
  return v;
}

function rhinoEar() {
  const v = new Vox();
  v.box(-1, 0, -1, 1, 1, 1, '#78707e');
  v.box(-1, 2, -1, 1, 4, 1, '#9b9099');
  v.set(0, 5, 0, '#9b9099');
  v.line([0, 2, 2], [0, 4, 2], '#594d60');
  return v;
}

function carX(t) {
  const travel = phase(t, 0.1, 3.45);
  const torque = smooth(phase(t, 1.25, 2.45));
  return -35 + 61 * travel + 8 * torque;
}

export function createScene({ canvas, W, H, from = 0, to, lite }) {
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
    const model = toObject(vox, { jitter: 0.035, ...options }, { solid, glow });
    model.traverse((child) => { if (child.geometry) geometries.add(child.geometry); });
    return model;
  };
  const place = (parent, child, x, y, z) => {
    child.position.set(x, y, z);
    parent.add(child);
    return child;
  };

  place(scene, object(groundModel()), 0, 0, 0);
  place(scene, object(scrubModel(), { castShadow: false }), 0, 0, 0);
  const acacia = object(acaciaModel());
  place(scene, acacia, -34, 1, -21);
  acacia.scale.y = 1.1;
  const sapling = place(scene, acacia.clone(), 44, 1, -20);
  sapling.scale.setScalar(0.43);
  sapling.rotation.y = -0.8;

  const car = new THREE.Group();
  scene.add(car);
  const carriage = new THREE.Group();
  car.add(carriage);
  place(carriage, object(modelTBody(), { sky: 0.2 }), 0, 0, 0);
  const driver = place(carriage, object(driverModel()), -1, 12, 3.3);
  const wheel = object(wheelModel(), { jitter: 0.025 });
  const wheels = [-12, 13].flatMap((x) => [-8, 8].map((z) => {
    const hub = new THREE.Group();
    place(car, hub, x, 6.6, z);
    const tire = wheel.clone();
    if (z < 0) tire.rotation.y = Math.PI;
    hub.add(tire);
    return hub;
  }));

  const rhino = new THREE.Group();
  place(scene, rhino, 18, 3, -16);
  place(rhino, object(rhinoBody(), { sky: 0.16 }), 0, 0, 0);
  const leg = object(rhinoLeg(), { sky: 0.14 });
  const legs = [-8, 12].flatMap((x) => [-4, 4].map((z) => place(rhino, leg.clone(), x, 12.7, z)));
  const head = place(rhino, object(rhinoHead(), { sky: 0.1 }), -8, 16, 0);
  const ear = object(rhinoEar());
  const ears = [-3, 3].map((z) => place(head, ear.clone(), -3, 3.5, z));
  const tailVox = new Vox().line([0, 0, 0], [2, -4, 0], '#77717e').box(2, -5, 0, 3, -4, 0, '#524956');
  const tail = place(rhino, object(tailVox), 18, 13, 0);

  const dustGeometry = new THREE.BoxGeometry(1, 1, 1);
  const dustMaterials = ['#c89161', '#daa96c'].map((color) =>
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.47, depthWrite: false }));
  const random = rng(157);
  const dust = Array.from({ length: lite ? 11 : 20 }, (_, i) => {
    const particle = new THREE.Mesh(dustGeometry, dustMaterials[i % dustMaterials.length]);
    scene.add(particle);
    return {
      particle, birth: 0.29 + i * (lite ? 0.23 : 0.125), lifetime: 0.9 + random() * 0.4,
      side: i % 2 ? -1 : 1, drift: 1.3 + random() * 3.3, seed: random(),
    };
  });

  scene.add(new THREE.HemisphereLight('#ede2ff', '#a28567', 1.53));
  const key = new THREE.DirectionalLight('#ffe0b0', 2.5);
  key.position.set(-49, 59, 48);
  key.target.position.set(0, 8, 0);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(lite ? 512 : 1024);
  Object.assign(key.shadow.camera, { left: -68, right: 68, top: 48, bottom: -47, near: 5, far: 175 });
  key.shadow.bias = -0.0003;
  key.shadow.normalBias = 0.18;
  key.shadow.radius = 2.25;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#b3bbff', 1.05);
  rim.position.set(36, 35, -34);
  scene.add(rim);

  const halfHeight = Math.max(34, 66 * H / W);
  const halfWidth = halfHeight * W / H;
  const camera = new THREE.OrthographicCamera(-halfWidth, halfWidth, halfHeight * 1.12, -halfHeight * 0.88, 1, 300);

  function update(t) {
    const x = carX(t);
    car.position.set(x, 0, ROAD_Z);
    const bump = Math.sin(t * 19) * 0.22 + Math.sin(t * 31) * 0.09;
    const shift = Math.sin(Math.PI * phase(t, 1.31, 1.75));
    carriage.position.y = bump + shift * 0.41;
    carriage.rotation.z = 0.015 * Math.sin(t * 13) + shift * 0.05;
    driver.rotation.z = -0.1 * shift;
    for (const tire of wheels) tire.rotation.z = -(x + 35) / WHEEL_RADIUS;

    const notice = smooth(phase(t, 0.78, 1.44));
    const relax = smooth(phase(t, 2.46, 3.29));
    head.rotation.z = 0.2 - 0.43 * notice + 0.16 * relax;
    head.rotation.y = 0.07 + 0.32 * notice - 0.14 * relax;
    ears.forEach((earModel, i) => {
      const flick = Math.sin(phase(t, 1.03 + i * 0.18, 1.47 + i * 0.22) * Math.PI);
      earModel.rotation.z = (i ? -0.28 : 0.14) + 0.48 * flick;
      earModel.rotation.x = i ? 0.23 : -0.26;
    });
    tail.rotation.x = Math.sin(t * 5.1) * 0.35;
    const step = smooth(phase(t, 2.05, 2.66));
    legs[1].position.x = -8 - step * 1.7;
    legs[1].position.y = 12.7 + Math.sin(step * Math.PI) * 1.6;

    for (const { particle, birth, lifetime, side, drift, seed } of dust) {
      const age = phase(t, birth, birth + lifetime);
      particle.visible = age > 0 && age < 1;
      if (!particle.visible) continue;
      particle.position.set(carX(birth) - 13 - age * drift * 2.4, 1 + age * (2.6 + seed * 2.7), ROAD_Z + side * (8 + 1.9 * age));
      const shiftDust = birth > 1.15 && birth < 1.94 ? 1.35 : 1;
      particle.scale.setScalar((0.9 + seed * 1.5) * Math.sin(Math.PI * age) * shiftDust);
      particle.rotation.set(age * 2.5, seed * 6, age * 3);
    }

    const pan = smooth(phase(t, 0.12, 3.1));
    camera.position.set(mix(23, 32, pan), 73, 141);
    camera.lookAt(mix(-4, 1, pan), 12.5, 0);
    camera.zoom = mix(1, 1.01, pan);
    camera.updateProjectionMatrix();

    const p = 1 - (1 - phase(t, 0.16, 2.59)) ** 2.15;
    return {
      count: Math.round(mix(from, to, p)),
      settle: Math.sin(Math.PI * phase(t, 2.59, 2.93)),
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
      for (const resource of [solid, glow, dustGeometry, ...dustMaterials, key.shadow]) resource.dispose();
      renderer.dispose();
    },
  };
}
