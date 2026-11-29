import * as THREE from 'three';
import { MAT, Vox, hash3, lin, rng, toObject } from './voxel.js';

const DURATION = 3.5;
const RAD = Math.PI / 180;
const ORBIT_RADIUS = 25;
const LATITUDE = 12.5;
const LONGITUDE = 123;
const ELLIPSOID_CORE = { hex: '#000000' };
const clamp = (n) => Math.max(0, Math.min(1, n));
const phase = (t, a, b) => clamp((t - a) / (b - a));
const smooth = (n) => n * n * (3 - 2 * n);
const mix = (a, b, t) => a + (b - a) * t;

// Public-domain Natural Earth 1:110m global mask, as used in n29-daftpunk.
// The 53×65 detail raster uses the Natural Earth 1:10m Philippine coastline.
const GLOBAL_MASK = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD///8/AwAAAAAAAAAAAAAAAAAA4P/9//8A4AcAAAAOAAAAAAAAAEggP///fwDAAAAAAGAAAAAAAAAA8OkPwP9/AAAAAA6A/wPgAAAAAAA/eT+A/z8AAACAgfD//8EAAAAeAPpj/wH/PwAAHADB/////38Awf////fNA/8PAID/gf/////////P/////4cP/0EBwP///////////4D/////jwc+wAHw/f//////////wP///3/gABwAAPz+/////////z+AP/7/P+AJAAAA/Pz///////+fAQAO8P//wB8AAGBg/P//////P+ABAADg///nPwAA8DD+//////8f4AAAAID//+9/AADQ/f////////9gAAAAgP///38AAMD//////////wAAAAAA////xwEAwP////////+/AAAAAAD+//8fAACA//+//////x8AAAAAAP7//wEAAIC/H57/////jwAAAAAA/v//AQAA8GHfPP////9DAAAAAAD+/38AAADwgPY/////30EAAAAAAPz/PwAAAHBc8v////8/YwAAAAAA/P8/AAAA4B8A/////x89AAAAAADw/x8AAADwf4L/////PwQAAAAAAND/DwAAAPD///////8/AAAAAAAA4B8IAAAA/P//v////z8AAAAAAADAHwAAAAD+/39/////HwAAAAAAAAAfAAAAAP7///7D//8vAAAAAAAAAB4hAAAA/////4N//gMAAAAAAAAAvoEBAAD+///9Az9+AQAAAAAAAAD4AQAAAP7///kAH/wgAAAAAAAAAIAHAAAA////OwAO+CEAAAAAAAAAAAYAAAD+//8PAA7wAQAAAAAAAAAAxB8AAPz//38ADMBAAAAAAAAAAADoPwAA/P//PwAIEIAAAAAAAAAAAOD/AAD4/P8/AAAwGAAAAAAAAAAA4P8BAADw/x8AADgMAAAAAAAAAADg/wMAAPD/DwAAMB8AAAAAAAAAAPD/DwAA8P8HAAAwLgwAAAAAAAAA8P9/AADg/wMAAGBu+AAAAAAAAADw//8AAOD/AQAAwADgBQAAAAAAAOD//wEAwP8DAAAAB+ADAAAAAAAA4P//AADA/wMAAAAAAAQAAAAAAADA/38AAMD/AwAAAACcAAAAAAAAAMD/fwAA4P8jAAAAAJ8AAAAAAAAAAP9/AADg/zMAAADA/wEAAAAAAAAA/n8AAOD/MAAAAMD/AQAAAAAAAAD+PwAAwP84AAAA+P8HAgAAAAAAAP4PAADA/xgAAAD8/wcAAAAAAAAA/wcAAMB/AAAAAPz/DwAAAAAAAAD/AwAAgH8AAAAA+P8PAAAAAAAAAP8DAAAAPwAAAAD4/w8AAAAAAAAA/wEAAAAfAAAAAPj4DwAAAAAAAAD/AAAAAAAAAAAAEOAHAAAAAAAAgH8AAAAAAAAAAAAAwAcgAAAAAACAHwAAAAAAAAAAAAAAAGAAAAAAAIAPAAAAAAAAAAAAAAADMAAAAAAAgAcAAAAAAAAAAAAAAAAYAAAAAACAAwAAAAAAAAAAAAAAAAwAAAAAAMAHAAAAAAAAAAAAAAAAAAAAAAAAwAMAAAAAAAAAAAAAAAAAAAAAAACAAwAAAAAAAAAAAAAAAAAAAAAAAAADAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAAAAAAAgAMAYM4fAAAAAAAAAAAMAAAAAID8f/j///8fAAAAAAAAAB8AACD+//9///////8HAAAAANyTHwAA/v///////////w8AgP////8HAID/////////////AQD8////fwAI/v////////////8BAMD///8/AB7//////////////wAA8P////8f////////////////AT/g/////////////////////////////////////////////////////////////////////////////w==';
const ISLAND_MASK = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAEgACwAAAEAA8AEAAAAAAz8AAAAAAOADAAAAAAz8BwAAAAAB/wEAAABg8z8AgAAA+P8DAAAAAPx/AAAAAAD3DwAAAQAA+AAAQAAAADkAADAAwAADAAAEAAwgAAAAAcB9AAAAQADgpAAAABAALAYAAAAEgMUAAACAAD4IAAAAEMCTDQAAAAB46AAAAAAAARgAAAAAAIgDAAAABIB5AAAAABiIBwAAAIADCAAAAABw0AAAAAAAJwwAAAAAANAAAAAAADAvAQAAAADvAQAAAADgAQAAAAAAWwAAAAAA4AsAAAAAAH4AAAAAAMAPAAAAAAD4AQAAAACAfwAAAAAAgD8AAAAAAPAHAAAAAAD+AAAAAADAPwAAAAAA+AMAAAAAAD8AAAAAAOAHAAAAAAD8AQAAAAAAJwAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';

function maskBit(bits, i) {
  return (bits.charCodeAt(i >> 3) >> (i & 7)) & 1;
}

function globeModel() {
  const globe = new Vox();
  const radius = ORBIT_RADIUS;
  const core = radius - 1.3;
  const bits = atob(GLOBAL_MASK);
  for (let x = -radius; x <= radius; x++) for (let y = -radius; y <= radius; y++) for (let z = -radius; z <= radius; z++) {
    const distance = Math.hypot(x, y, z);
    if (distance > radius || distance < core) continue;
    const lat = Math.asin(y / distance) / RAD;
    const lon = Math.atan2(x, z) / RAD;
    const row = Math.min(79, Math.floor((90 - lat) * 80 / 180));
    const col = Math.min(159, Math.floor((lon + 180) * 160 / 360));
    const philippinesBox = lon > 116.7 && lon < 127 && lat < 20.9 && lat > (lon < 119 ? 8.6 : 4.9);
    const land = maskBit(bits, row * 160 + col) && !philippinesBox;
    const noise = hash3(x, y, z);
    const coast = land
      ? lat < -67 || lat > 69
        ? ['#d2e4f2', '#dfeef6', '#e9f4fa']
        : lat < -15 && lon > 114 && lon < 146
          ? ['#bd8f53', '#c29c63', '#caa568']
          : ['#4c935b', '#60a75e', '#73b46d']
      : ['#22699f', '#296fa9', '#2b75ae'];
    globe.set(x, y, z, coast[Math.floor(noise * coast.length)]);
  }
  const inside = (x, y, z) => x * x + y * y + z * z < core * core;
  return { m: globe.m, inside, get: (x, y, z) => globe.get(x, y, z) || (inside(x, y, z) ? ELLIPSOID_CORE : undefined) };
}

function islandsModel() {
  const islands = new Vox();
  const bits = atob(ISLAND_MASK);
  for (let y = 0; y < 65; y++) for (let x = 0; x < 53; x++) {
    if (!maskBit(bits, y * 53 + x)) continue;
    const noise = hash3(x, y, 37);
    const coastline = x === 0 || x === 52 || y === 0 || y === 64
      || [-1, 1, -53, 53].some((offset) => !maskBit(bits, y * 53 + x + offset));
    islands.set(x - 26, y - 32, 0, coastline ? '#79d39d' : noise > 0.56 ? '#5fbd7d' : '#4fa974');
    if (!coastline && noise > 0.84) islands.set(x - 26, y - 32, 1, '#8bd391');
  }
  return islands;
}

function reefModel() {
  const v = new Vox();
  const sand = ['#648e93', '#769b9c', '#83a5a2', '#91aea7'];
  for (let x = -46; x <= 46; x++) for (let z = -25; z <= 23; z++) {
    const shape = (x / 46) ** 8 + ((z + 1) / 25) ** 8;
    if (shape > 1) continue;
    const tide = Math.sin(z * 0.8 + x * 0.15);
    const hue = sand[Math.min(3, Math.floor(hash3(x, 9, z) * 2 + (tide + 1) * 0.8))];
    v.box(x, -4, z, x, -3, z, '#305263');
    v.box(x, -2, z, x, -1, z, '#476d77');
    v.set(x, 0, z, hue);
  }
  const rocks = [
    [-24, 1, -16, 13, 5.6, 8], [27, 1, -8, 13, 4.0, 10],
    [-33, 1, 8, 7, 2.8, 7], [36, 1, 12, 6, 2.5, 5], [7, 1, -19, 15, 2.4, 4],
  ];
  for (const [cx, cy, cz, rx, ry, rz] of rocks) {
    for (let x = cx - rx; x <= cx + rx; x++) for (let y = 1; y <= Math.ceil(cy + ry); y++) for (let z = cz - rz; z <= cz + rz; z++) {
      const noise = hash3(x, y, z);
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2 > 1 + (noise - 0.5) * 0.19) continue;
      v.set(x, y, z, ['#345367', '#42647a', '#56758a', '#6a8793'][Math.floor(noise * 4)]);
    }
  }
  const random = rng(603);
  for (let i = 0; i < 48; i++) {
    const x = Math.round((random() - 0.5) * 86), z = Math.round((random() - 0.5) * 42);
    if (Math.abs(x) < 16 && Math.abs(z) < 10) continue;
    v.set(x, 1, z, random() > 0.7 ? '#abaca3' : '#647792');
  }
  return v;
}

function coralModel(branches, dark, bright) {
  const v = new Vox();
  for (const [end, split] of branches) {
    v.line([0, 0, 0], split, dark);
    v.line(split, end, bright);
    v.set(end[0] + 1, end[1], end[2], dark);
    v.set(end[0], end[1] + 1, end[2], bright);
    v.line([0, 0, 1], [split[0], split[1], split[2] + 1], dark);
  }
  return v;
}

function octopusModel() {
  const v = new Vox();
  const shades = ['#b9393d', '#c64c4c', '#e26054', '#f3725b', '#ff9374'];
  // The mantle swells out behind the lower head and the eyes sit to either side.
  for (let x = -12; x <= 12; x++) for (let y = 0; y <= 26; y++) for (let z = -13; z <= 12; z++) {
    const mantle = (x / 11.7) ** 2 + ((y - 14) / 12.2) ** 2 + ((z + 1.8) / 10.8) ** 2;
    const web = (x / 9.6) ** 2 + ((y - 5.5) / 5.3) ** 2 + ((z - 1) / 9.4) ** 2;
    if (Math.min(mantle, web) > 1) continue;
    const noise = hash3(x, y, z);
    const hue = Math.min(4, Math.floor(noise * 2.7 + y * 0.076));
    v.set(x, y, z, shades[hue]);
  }
  for (const cx of [-5, 5]) {
    for (let x = cx - 3; x <= cx + 3; x++) for (let y = 9; y <= 15; y++) {
      const r = ((x - cx) / 3.4) ** 2 + ((y - 12) / 2.8) ** 2;
      if (r > 1) continue;
      const z = r > 0.72 ? 9 : 10;
      v.set(x, y, z, r > 0.65 ? '#9e423d' : '#fbbb64');
      if (y === 12 && Math.abs(x - cx) < 2) v.set(x, y, 11, '#2d233c');
    }
    v.set(cx - 1, 13, 11, '#ffe6a5');
    v.line([cx - 2, 15, 9], [cx + 2, 15, 9], '#c95447');
  }
  return v;
}

function fishModel() {
  const v = new Vox();
  v.box(-2, -1, 0, 2, 1, 1, '#f5c279');
  v.box(-2, 0, 0, -3, 0, 1, '#ffe1a2');
  v.box(-1, 2, 0, 1, 2, 0, '#e99266');
  v.box(3, -2, 0, 4, 2, 0, '#ed785b');
  v.set(-2, 0, 2, '#394f6b');
  return v;
}

const ARM_ENDS = [
  [-35, -8, 13], [-38, 10, 10], [-24, 23, 8], [-6, 26, 5],
  [10, 26, 7], [24, 22, 10], [33, 15, 9], [38, -8, 13],
];
const SIDES = 8;
const RINGS = 15;

function makeArmGeometry() {
  const geometry = new THREE.BufferGeometry();
  const colors = [];
  const indices = [];
  for (let i = 0; i <= RINGS; i++) {
    for (let k = 0; k < SIDES; k++) {
      const shade = k >= 4 && k <= 7 ? '#e47765' : (i + k) % 6 === 0 ? '#ec735f' : '#d45149';
      colors.push(...lin(shade));
      if (i === RINGS) continue;
      const a = i * SIDES + k, b = i * SIDES + (k + 1) % SIDES;
      indices.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
    }
  }
  for (let k = 1; k < SIDES - 1; k++) {
    const cap = RINGS * SIDES;
    indices.push(cap, cap + k + 1, cap + k);
  }
  geometry.setIndex(indices);
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const positions = new THREE.Float32BufferAttribute((RINGS + 1) * SIDES * 3, 3);
  positions.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', positions);
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60);
  return geometry;
}

function updateArm(positions, ridge, index, t, suction, placement) {
  const [endX, endZ, curl] = ridge;
  const tangentLength = Math.hypot(endX, endZ);
  const nx = -endZ / tangentLength, nz = endX / tangentLength;
  const side = index < 4 ? 1 : -1;
  const rootX = endX * 0.18, rootZ = endZ * 0.21;
  const curlPush = 0.95 + 0.1 * Math.sin(t * 4.2 + index * 0.8);
  const planted = index === 1 || index === 5;
  for (let i = 0; i <= RINGS; i++) {
    const k = i / RINGS;
    const lift = (planted ? -1.02 : curl * curlPush) * k ** 4;
    const turn = side * (3.8 * Math.sin(k * Math.PI) + (planted ? 3 : 8) * k ** 4);
    const check = Math.sin(t * 3.8 + index * 0.65 - k * 5) * Math.sin(Math.PI * k);
    const forward = 1 - 0.15 * k ** 5;
    const x = mix(rootX, endX, k) * forward + nx * (turn + check * 1.9);
    const z = mix(rootZ, endZ, k) * forward + nz * (turn + check * 1.9);
    const y = 2.2 + 5.3 * (1 - k) ** 3 + lift + check * (planted ? 0.5 : 1.3);
    const width = mix(3.9, 0.68, k ** 0.73);
    for (let j = 0; j < SIDES; j++) {
      const theta = j * Math.PI * 2 / SIDES + Math.PI / 8;
      positions.setXYZ(i * SIDES + j, x + nx * Math.cos(theta) * width,
        y + Math.sin(theta) * width * 0.78, z + nz * Math.cos(theta) * width);
    }
    if (i < 4 || i > 12 || i % 2 !== 0) continue;
    for (let row = 0; row < 2; row++) {
      const sideOffset = (row ? -0.54 : 0.54) * width;
      placement.position.set(x + nx * sideOffset, y - width * 0.58, z + nz * sideOffset);
      placement.rotation.set(-1.1 - 1.5 * k, nz * 0.5, 0);
      placement.scale.setScalar(width * 0.34);
      placement.updateMatrix();
      suction.setMatrixAt(index * 10 + (i - 4) + row, placement.matrix);
    }
  }
  positions.needsUpdate = true;
}

export function createScene({ canvas, W, H, from = 0, to, lite }) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !lite, powerPreference: 'high-performance' });
  renderer.setSize(W, H, false);
  renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const orbit = new THREE.Scene(), water = new THREE.Scene(), surface = new THREE.Scene();
  const geometries = new Set();
  const solid = MAT.solid();
  const glow = MAT.glow();
  const object = (vox, options = {}) => {
    const model = toObject(vox, { jitter: 0.03, ...options }, { solid, glow });
    model.traverse((child) => { if (child.geometry) geometries.add(child.geometry); });
    return model;
  };
  const place = (parent, child, x, y, z) => {
    child.position.set(x, y, z);
    parent.add(child);
    return child;
  };

  const globe = new THREE.Group();
  orbit.add(globe);
  place(globe, object(globeModel()), 0, 0, 0);
  const islands = object(islandsModel(), { scale: ORBIT_RADIUS * 0.27 * RAD, jitter: 0.05 });
  islands.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const position = mesh.geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i);
      position.setZ(i, Math.sqrt((ORBIT_RADIUS + 0.42) ** 2 - x * x - y * y) + position.getZ(i));
    }
    mesh.geometry.computeBoundingSphere();
  });
  const focus = new THREE.Group();
  focus.rotation.set(-LATITUDE * RAD, LONGITUDE * RAD, 0, 'YXZ');
  focus.add(islands);
  globe.add(focus);
  const ringGeometry = new THREE.RingGeometry(3.43, 3.62, 28);
  const ringMat = new THREE.MeshBasicMaterial({ color: '#ffe29a', side: THREE.DoubleSide, depthWrite: false, transparent: true, opacity: 0 });
  const ring = place(focus, new THREE.Mesh(ringGeometry, ringMat), 0.1, 0, ORBIT_RADIUS + 0.65);
  orbit.add(new THREE.HemisphereLight('#d3ecff', '#947bb5', 1.45));
  const sun = new THREE.DirectionalLight('#fff0c6', 2.4);
  place(orbit, sun, -34, 44, 78);

  place(water, object(reefModel()), 0, 0, 0);
  const fan = object(coralModel([
    [[-5, 7, 0], [-3, 3, 0]], [[-3, 10, -1], [-2, 5, 0]],
    [[1, 12, 0], [1, 5, 0]], [[5, 9, 1], [3, 4, 1]],
    [[7, 6, 1], [4, 2, 1]], [[-6, 4, 2], [-2, 2, 1]],
  ], '#336e79', '#65b49a'));
  place(water, fan, -34, 4, -14);
  place(water, fan.clone(), 30, 4, -18).scale.setScalar(0.76);
  const smallCoral = object(coralModel([
    [[-4, 5, 1], [-2, 2, 0]], [[-2, 8, -1], [-1, 3, 0]],
    [[2, 7, 0], [0, 3, 0]], [[5, 6, 1], [2, 2, 0]],
  ], '#575781', '#9986bc'));
  place(water, smallCoral, 38, 2, 10);
  place(water, smallCoral.clone(), -38, 1, 12).scale.setScalar(0.71);

  const octopus = new THREE.Group();
  water.add(octopus);
  const mantle = place(octopus, object(octopusModel(), { sky: 0.16 }), 0, 1.4, 0);
  const armMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, flatShading: true, side: THREE.DoubleSide });
  const arms = ARM_ENDS.map(() => {
    const geometry = makeArmGeometry();
    geometries.add(geometry);
    const arm = new THREE.Mesh(geometry, armMaterial);
    arm.castShadow = true;
    arm.receiveShadow = true;
    octopus.add(arm);
    return geometry.getAttribute('position');
  });
  const cupGeometry = new THREE.RingGeometry(0.4, 1, 8);
  const cupMaterial = new THREE.MeshStandardMaterial({ color: '#f8b894', side: THREE.DoubleSide, roughness: 0.85 });
  const suction = new THREE.InstancedMesh(cupGeometry, cupMaterial, 80);
  suction.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  suction.frustumCulled = false;
  octopus.add(suction);
  const placement = new THREE.Object3D();

  const fish = object(fishModel(), { castShadow: false });
  const school = Array.from({ length: lite ? 4 : 6 }, (_, i) => {
    const body = place(water, fish.clone(), 0, 0, 0);
    body.scale.setScalar(0.41 + (i % 3) * 0.06);
    return body;
  });
  const bubbleGeometry = new THREE.BoxGeometry(1, 1, 1);
  const bubbleMaterial = new THREE.MeshBasicMaterial({ color: '#a9eced', transparent: true, opacity: 0.36, depthWrite: false });
  const bubbles = Array.from({ length: lite ? 12 : 20 }, () => place(water, new THREE.Mesh(bubbleGeometry, bubbleMaterial), 0, 0, 0));
  water.add(new THREE.HemisphereLight('#90d9ef', '#647497', 2.0));
  const key = new THREE.DirectionalLight('#ffe4bc', 2.1);
  place(water, key, -26, 54, 38);
  key.target.position.set(0, 2, 0);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(lite ? 512 : 1024);
  Object.assign(key.shadow.camera, { left: -55, right: 55, top: 46, bottom: -48, near: 2, far: 140 });
  key.shadow.bias = -0.0003;
  key.shadow.normalBias = 0.19;
  key.shadow.radius = 2.1;
  water.add(key.target);
  place(water, new THREE.DirectionalLight('#75cadf', 0.85), 28, 17, -38);

  const washGeometry = new THREE.PlaneGeometry(2, 2);
  const waterLight = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: true,
    depthWrite: false,
    uniforms: { time: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, .9999, 1.0); }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform float time;
      void main() {
        vec2 p = vUv - vec2(.45, .72);
        float window = exp(-7.5 * dot(p, p)) * smoothstep(0.0, .22, vUv.x) * (1.0 - smoothstep(.8, 1.0, vUv.x));
        float cross = vUv.x + .37 * vUv.y;
        float rays = .15 + .85 * pow(.5 + .5 * cos(cross * 36. + sin(time * 1.3) * .7), 5.0);
        gl_FragColor = vec4(.18, .57, .71, window * (rays * .15 + .07));
        #include <colorspace_fragment>
      }`,
  });
  const lightBeams = new THREE.Mesh(washGeometry, waterLight);
  lightBeams.frustumCulled = false;
  lightBeams.renderOrder = -1;
  water.add(lightBeams);
  const washMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: { waterline: { value: -0.2 }, submerged: { value: 0 }, time: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform float waterline;
      uniform float submerged;
      uniform float time;
      void main() {
        vec2 cell = floor(vUv * vec2(65., 47.)) / vec2(65., 47.);
        float ripple = .036 * sin(cell.x * 14. + time * 15.) + .017 * sin(cell.x * 37. - time * 9.);
        float edge = cell.y - waterline + ripple + (cell.x - .5) * .11;
        float covered = mix(1.0 - smoothstep(-.035, .035, edge), smoothstep(-.045, .045, edge), submerged);
        float crest = exp(-44.0 * abs(edge));
        float light = .23 + .15 * sin(cell.x * 12. + cell.y * 5. + time * 5.);
        vec3 color = mix(vec3(.025, .18, .29), vec3(.18, .58, .69), light);
        color = mix(color, vec3(.54, .84, .83), crest * (1.0 - submerged * .55));
        gl_FragColor = vec4(color, max(covered, crest * .8));
        #include <colorspace_fragment>
      }`,
  });
  const washSheet = new THREE.Mesh(washGeometry, washMaterial);
  washSheet.frustumCulled = false;
  surface.add(washSheet);

  const halfHeight = Math.max(33, 52 * H / W);
  const halfWidth = halfHeight * W / H;
  const orbitCam = new THREE.OrthographicCamera(-halfWidth, halfWidth, halfHeight, -halfHeight, 1, 310);
  orbitCam.position.set(0, 0, 160);
  const reefCam = new THREE.OrthographicCamera(-halfWidth, halfWidth, halfHeight, -halfHeight, 1, 280);
  let underwater = false;
  const DIVE_START = 1.69, DIVE_CUT = 1.94, DIVE_END = 2.34;

  function update(t) {
    underwater = t >= DIVE_CUT;
    const sweep = underwater ? phase(t, DIVE_CUT, DIVE_END) : phase(t, DIVE_START, DIVE_CUT);
    washSheet.visible = t > DIVE_START && t < DIVE_END;
    washMaterial.uniforms.waterline.value = mix(-0.18, 1.18, smooth(sweep));
    washMaterial.uniforms.submerged.value = Number(underwater);
    washMaterial.uniforms.time.value = t;

    if (!underwater) {
      const spin = smooth(phase(t, 0.14, 0.94));
      const zoom = smooth(phase(t, 0.42, 1.54));
      const dive = smooth(phase(t, 1.47, DIVE_CUT));
      const scale = mix(0.97, 5.9, zoom) + 8.2 * dive;
      globe.scale.setScalar(scale);
      globe.rotation.set(mix(7, LATITUDE, spin) * RAD, -mix(149, LONGITUDE, spin) * RAD, 0);
      globe.position.set(mix(7, 0, zoom) - dive * 38, mix(-2, -4.4, zoom) + dive * 11, -ORBIT_RADIUS * (scale - 1));
      ring.visible = dive < 0.55;
      ring.scale.setScalar(1 + 0.1 * Math.sin(t * 7.5));
      ringMat.opacity = smooth(phase(t, 0.38, 0.9)) * (1 - smooth(phase(t, 1.43, 1.70)));
    } else {
      waterLight.uniforms.time.value = t;
      const plunge = smooth(phase(t, DIVE_CUT, 2.57));
      const drift = smooth(phase(t, 2.28, 3.22));
      reefCam.position.set(mix(23, 8, drift), mix(67, 43, plunge), 124);
      reefCam.lookAt(0, mix(5, 9, plunge), 0);
      reefCam.zoom = mix(0.86, 1.02, plunge);
      reefCam.updateProjectionMatrix();

      mantle.scale.set(1 + 0.026 * Math.sin(t * 4.6), 1 + 0.034 * Math.sin(t * 4.6), 1);
      for (let i = 0; i < arms.length; i++) updateArm(arms[i], ARM_ENDS[i], i, t, suction, placement);
      suction.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < school.length; i++) {
        const f = school[i];
        f.position.set(34 - phase(t, 2.03, 3.42) * 65 + i * 3.15, 18 + (i % 3) * 3 + Math.sin(t * 5.1 + i) * 1.25, -22 - i * 0.8);
        f.rotation.y = Math.sin(t * 9 + i * 0.7) * 0.2;
      }
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        const elapsed = phase(t, 1.9 + i * 0.018, 2.74 + i * 0.023);
        b.visible = elapsed > 0 && elapsed < 1;
        b.position.set((hash3(i, 3, 45) - 0.5) * 101 + Math.sin(i + t * 4) * 1.5,
          4 + elapsed * 47 + hash3(i, 3, 26) * 12, 7 + hash3(i, 3, 5) * 17);
        b.scale.setScalar((0.66 + hash3(i, 9, 2) * 1.9) * Math.sin(Math.PI * elapsed));
        b.rotation.set(t + i, t * 0.7, i * 0.91);
      }
    }

    const progress = 1 - (1 - phase(t, 0.17, 2.73)) ** 1.78;
    return {
      count: Math.round(mix(from, to, progress)),
      settle: Math.sin(Math.PI * phase(t, 2.73, 3.08)),
      fadeIn: phase(t, 0, 0.25),
      fadeOut: phase(t, 3.17, DURATION),
    };
  }

  function render() {
    renderer.render(underwater ? water : orbit, underwater ? reefCam : orbitCam);
    if (!washSheet.visible) return;
    renderer.autoClear = false;
    renderer.render(surface, orbitCam);
    renderer.autoClear = true;
  }

  // Draw the underwater materials and shadow map before the playback clock
  // starts so a cold GPU cannot skip several frames at the waterline.
  update(DIVE_CUT + 0.02);
  render();
  update(0);

  return {
    D: DURATION,
    update,
    render,
    dispose() {
      for (const geometry of geometries) geometry.dispose();
      for (const resource of [solid, glow, ringGeometry, ringMat, armMaterial, cupGeometry, cupMaterial, bubbleGeometry, bubbleMaterial, washGeometry, washMaterial, waterLight, key.shadow]) resource.dispose();
      renderer.dispose();
    },
  };
}
