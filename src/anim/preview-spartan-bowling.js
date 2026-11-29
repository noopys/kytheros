import * as THREE from 'three';
import { MAT, Vox, rng, toObject } from './voxel.js';

const DURATION = 3.5;
const CONTACT_START = 1.67;
const STEP = 1 / 120;
const BALL_RADIUS = 4.4;
const BALL_START_X = 3.4;
const PIN_SPOTS = Array.from({ length: 4 }, (_, row) =>
  Array.from({ length: row + 1 }, (_, column) => [(column - row / 2) * 8.3, -12 - row * 7.1])).flat();
const clamp = (value) => Math.max(0, Math.min(1, value));
const phase = (t, start, end) => clamp((t - start) / (end - start));
const smooth = (k) => k * k * (3 - 2 * k);
const mix = (a, b, k) => a + (b - a) * k;

function laneModel() {
  const wood = ['#d29a60', '#bf854e', '#ce945d', '#daa36c', '#c78e55'];
  const stone = ['#827284', '#a18d95', '#726579', '#b6a1a3'];
  const vox = new Vox();
  vox.box(-21, -4, -44, 21, -3, 36, '#32314d');
  vox.box(-16, -2, -43, 16, -1, -40, '#392d41');
  vox.box(-16, -2, -39, 16, 0, 36, (x, y, z) =>
    wood[(x + 16 + Math.floor((z + 44 + (x + 16) * 11 % 23) / 23) * 2) % wood.length]);
  for (const side of [-1, 1]) {
    vox.box(side * 17, -2, -43, side * 20, -1, 36, '#3d4262');
    vox.box(side * 21, -2, -43, side * 21, 0, 36, '#777eaa');
  }
  vox.box(-16, 0, 26, 16, 0, 26, '#9c603e');
  for (const x of [-12, -8, -4, 0, 4, 8, 12]) {
    const z = 10 + Math.abs(x) / 4;
    vox.set(x, 0, z - 1, '#814c41');
    vox.line([x - 1, 0, z], [x + 1, 0, z], '#814c41');
  }
  // Inlaid locator spots and the faintly worn path into the pocket.
  for (const [x, z] of PIN_SPOTS) {
    const spot = '#a77953';
    vox.line([x - 1, 0, z], [x + 1, 0, z], spot);
    vox.line([x, 0, z - 1], [x, 0, z + 1], spot);
  }
  for (let z = -7; z <= 17; z++) {
    const x = 4 + Math.round((z + 7) * 0.13);
    if (z % 6 !== 0) vox.set(x, 0, z, z % 3 ? '#d3a16e' : '#daad78');
    if (z % 4 === 0) vox.set(x + 1, 0, z, '#ce9a65');
  }

  // The pin deck sits under a little Greek portico.
  vox.box(-22, -2, -51, 22, 0, -44, stone[0]);
  vox.box(-22, 0, -51, 22, 1, -47, stone[2]);
  for (const x of [-18, 18]) {
    vox.box(x - 3, 1, -51, x + 3, 2, -46, stone[1]);
    vox.box(x - 2, 3, -50, x + 2, 16, -47, (vx, y, z) => stone[(vx + z + 80) % stone.length]);
    vox.box(x - 3, 17, -51, x + 3, 18, -46, stone[1]);
  }
  vox.box(-22, 19, -51, 22, 20, -46, stone[1]);
  vox.box(-20, 21, -50, 20, 22, -46, '#884650');
  const inlay = '#c5a183';
  for (let x = -18; x <= 12; x += 6) {
    vox.line([x, 21, -45], [x, 22, -45], inlay);
    vox.line([x, 22, -45], [x + 3, 22, -45], inlay);
    vox.line([x + 3, 22, -45], [x + 3, 21, -45], inlay);
    vox.line([x + 3, 21, -45], [x + 5, 21, -45], inlay);
  }
  for (let y = 23; y <= 31; y++) {
    const half = 22 - (y - 23) * 2;
    vox.box(-half, y, -51, half, y, -46, y % 2 ? stone[1] : stone[0]);
    vox.line([-half, y, -45], [-half + 1, y, -45], stone[3]);
    vox.line([half - 1, y, -45], [half, y, -45], stone[3]);
  }
  return vox;
}

function sconceModel() {
  const vox = new Vox();
  vox.box(-1, -4, -4, 1, 0, -4, '#76606a');
  vox.box(-1, -3, -3, 1, -2, 0, '#6c3b2f');
  vox.box(-1, -1, -1, 1, -1, 1, '#9e5938');
  for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) {
    const radius = Math.hypot(x, z);
    if (radius <= 2.35) vox.set(x, 0, z, radius > 1.2 ? '#bc8250' : '#503237');
  }
  return vox;
}

function flameModel() {
  const vox = new Vox();
  vox.box(-1, 0, 0, 1, 1, 0, '#ee713c', true);
  vox.set(0, 0, 1, '#ffc565', true);
  vox.set(0, 1, 0, '#ffe09a', true);
  vox.set(0, 2, 0, '#ffad4d', true);
  return vox;
}

function pinModel() {
  const vox = new Vox();
  // A white bowling pin, with two scarlet neck rings under the helmet.
  const profile = [2, 3, 3, 3, 3, 2, 2, 1.5, 1.5, 1.5, 2, 2, 1.5];
  profile.forEach((radius, y) => {
    for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) {
      if (Math.hypot(x, z) <= radius + 0.25) vox.set(x, y, z, y === 7 || y === 9 ? '#de3a48' : '#fff1d8');
    }
  });
  const bronze = '#cf9248', bright = '#ffcd70', dark = '#9f602d';
  vox.box(-2, 11, -2, 2, 13, 2, bronze);
  vox.box(-1, 14, -2, 1, 14, 1, bright);
  vox.box(-2, 10, -1, -2, 11, 2, dark).box(2, 10, -1, 2, 11, 2, bronze);
  vox.box(-1, 12, 3, 1, 12, 3, '#342031').box(0, 11, 3, 0, 12, 3, bright);
  vox.line([-2, 13, 3], [2, 13, 3], bright);
  vox.box(0, 15, -3, 0, 16, 2, '#d13645');
  vox.box(0, 16, -2, 0, 17, 1, '#f35458');
  vox.set(0, 14, -4, '#a92743');

  // Bronze hoplite shield, angled in front of the pin's belly.
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) {
    const radius = Math.hypot(x, y);
    if (radius < 2.55) vox.set(x - 1, y + 4, 3, radius > 1.7 ? bright : '#a95436');
  }
  vox.line([-2, 3, 4], [-1, 5, 4], '#fbc265');
  vox.line([-1, 5, 4], [0, 3, 4], '#fbc265');
  return vox;
}

function ballModel() {
  const vox = new Vox();
  for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) for (let z = -4; z <= 4; z++) {
    if (Math.hypot(x, y, z) > BALL_RADIUS) continue;
    const band = Math.abs(x - y * 0.45 + z * 0.32);
    vox.set(x, y, z, band < 0.65 ? '#f4b3ff' : band < 1.5 ? '#b474f1' : '#613cca');
  }
  for (const [x, y] of [[-1, 2], [1, 2], [0, -1]]) {
    const surface = Math.floor(Math.sqrt(BALL_RADIUS ** 2 - x ** 2 - y ** 2));
    vox.set(x, y, surface, null);
    vox.set(x, y, surface - 1, '#211431');
  }
  return vox;
}

// Resolve contact in the lane plane once. Sampling a fixed timeline keeps
// the strike identical during playback, direct seeks, and the held reveal.
function strikeTrack() {
  const body = (x, z, radius, inverseMass) =>
    ({ x, z, radius, inverseMass, vx: 0, vz: 0, frames: [[x, z]], hit: null });
  const ball = body(BALL_START_X, 0, BALL_RADIUS, 1 / 16);
  ball.vx = -2;
  ball.vz = -51;
  const pins = PIN_SPOTS.map(([x, z]) => body(x, z, 3.3, 1));
  const bodies = [ball, ...pins];
  let impact;

  function collide(a, b, time) {
    if (a === ball && a.z < -40) return;
    const dx = b.x - a.x, dz = b.z - a.z;
    const distance = Math.hypot(dx, dz);
    const separation = a.radius + b.radius;
    if (distance >= separation || distance < 0.00001) return;
    const nx = dx / distance, nz = dz / distance;
    const inverseMass = a.inverseMass + b.inverseMass;
    const correction = (separation - distance) / inverseMass;
    a.x -= nx * correction * a.inverseMass;
    a.z -= nz * correction * a.inverseMass;
    b.x += nx * correction * b.inverseMass;
    b.z += nz * correction * b.inverseMass;
    const closingSpeed = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
    if (closingSpeed <= 0) return;
    const impulse = 1.38 * closingSpeed / inverseMass;
    a.vx -= nx * impulse * a.inverseMass;
    a.vz -= nz * impulse * a.inverseMass;
    b.vx += nx * impulse * b.inverseMass;
    b.vz += nz * impulse * b.inverseMass;
    if (impulse <= 1.25) return;
    if (a === ball) impact ??= { x: a.x + nx * a.radius, z: a.z + nz * a.radius, time };
    else a.hit ??= { time, x: -nx, z: -nz, impulse };
    b.hit ??= { time, x: nx, z: nz, impulse };
  }

  const frames = Math.ceil((DURATION - CONTACT_START) / STEP);
  for (let i = 1; i <= frames; i++) {
    for (const b of bodies) {
      b.x += b.vx * STEP;
      b.z += b.vz * STEP;
      const friction = Math.exp(-(b === ball ? 0.29 : 1.4) * STEP);
      b.vx *= friction;
      b.vz *= friction;
    }
    for (let a = 0; a < bodies.length; a++) {
      for (let b = a + 1; b < bodies.length; b++) collide(bodies[a], bodies[b], i * STEP);
    }
    for (const b of bodies) {
      const edge = b === ball ? 17 : 21;
      if (Math.abs(b.x) > edge) {
        b.x = Math.sign(b.x) * edge;
        b.vx *= -0.35;
      }
      if (b !== ball && b.z < -43) {
        b.z = -43;
        b.vz *= -0.28;
      }
      b.frames.push([b.x, b.z]);
    }
  }
  return { ball, pins, impact };
}

function trackPosition(body, frame) {
  const index = Math.min(Math.floor(frame), body.frames.length - 2);
  const [x, z] = body.frames[index];
  const [nextX, nextZ] = body.frames[index + 1];
  return [mix(x, nextX, frame - index), mix(z, nextZ, frame - index)];
}

export function createScene({ canvas, W, H, from, to, lite }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setSize(W, H, false);
  renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const solid = MAT.solid();
  const glow = MAT.glow();
  const ballMaterial = MAT.solid();
  ballMaterial.roughness = 0.28;
  const lane = toObject(laneModel(), { jitter: 0.035 }, { solid });
  const pin = toObject(pinModel(), { center: [0, 6, 0], sky: 0.18, jitter: 0.025 }, { solid });
  const ball = toObject(ballModel(), { sky: 0.15 }, { solid: ballMaterial });
  const sconce = toObject(sconceModel(), { castShadow: false }, { solid });
  const flame = toObject(flameModel(), {}, { glow });
  scene.add(lane, ball);
  const lamps = [-18, 18].map((x, i) => {
    const bracket = sconce.clone();
    bracket.position.set(x, 11, -43);
    const fire = flame.clone();
    fire.position.set(x, 11.6, -43);
    const light = new THREE.PointLight('#ffb66d', 24, 13);
    light.position.set(x, 13, -42);
    scene.add(bracket, fire, light);
    return { fire, light, offset: i * 2.1 };
  });

  const track = strikeTrack();
  const upright = new THREE.Vector3(0, 1, 0);
  const pins = track.pins.map((body, i) => {
    const object = pin.clone();
    const hit = body.hit;
    const axis = new THREE.Vector3(hit?.z ?? -1, 0, -(hit?.x ?? 0));
    const yaw = new THREE.Quaternion().setFromAxisAngle(upright, PIN_SPOTS[i][0] * 0.011);
    scene.add(object);
    return { object, body, axis, yaw };
  });

  const random = rng(22);
  const dustGeometry = new THREE.BoxGeometry(1, 1, 1);
  const dustMaterial = new THREE.MeshBasicMaterial({ color: '#dfbc9c', transparent: true, depthWrite: false });
  const dust = Array.from({ length: 9 }, () => {
    const object = new THREE.Mesh(dustGeometry, dustMaterial);
    const angle = random() * Math.PI * 2;
    scene.add(object);
    return { object, angle, speed: 3 + random() * 5, lift: 2 + random() * 3 };
  });

  scene.add(new THREE.HemisphereLight('#ced9fb', '#896d7d', 1.2));
  const key = new THREE.DirectionalLight('#ffe7c9', 2.38);
  key.position.set(-47, 65, 20);
  key.target.position.set(0, 0, -8);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(lite ? 512 : 1024);
  key.shadow.camera.left = -51;
  key.shadow.camera.right = 51;
  key.shadow.camera.top = 61;
  key.shadow.camera.bottom = -45;
  key.shadow.camera.near = 10;
  key.shadow.camera.far = 160;
  key.shadow.normalBias = 0.16;
  key.shadow.bias = -0.0003;
  key.shadow.radius = 2.35;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#9baeff', 1.3);
  rim.position.set(28, 24, -49);
  scene.add(rim);
  const halfHeight = Math.max(38, 42 * H / W);
  const halfWidth = halfHeight * W / H;
  const camera = new THREE.OrthographicCamera(-halfWidth, halfWidth, halfHeight * 1.24, -halfHeight * 0.76, 1, 350);

  function update(t) {
    const roll = phase(t, 0.37, CONTACT_START);
    const elapsed = Math.max(0, t - CONTACT_START);
    const frame = elapsed / STEP;
    const [ballX, ballZ] = roll < 1
      ? [mix(9, BALL_START_X, smooth(roll)), mix(33, 0, roll ** 2)]
      : trackPosition(track.ball, frame);
    const drop = smooth(phase(-ballZ, 38, 43.5));
    ball.visible = drop < 1;
    ball.position.set(ballX, 4.85 - 10 * drop, ballZ);
    ball.rotation.set(-(33 - ballZ) / BALL_RADIUS - 0.14, 0.34, (9 - ballX) / BALL_RADIUS);

    for (const { fire, light, offset } of lamps) {
      const flicker = Math.sin(t * 13 + offset) * 0.085 + Math.sin(t * 23 + offset) * 0.04;
      fire.scale.y = 1 + flicker;
      fire.rotation.z = Math.sin(t * 7 + offset) * 0.13;
      light.intensity = 24 * (1 + flicker);
    }

    for (const { object, body, axis, yaw } of pins) {
      const [x, z] = trackPosition(body, frame);
      const start = body.hit?.time ?? Infinity;
      const fall = clamp((elapsed - start) / 0.53);
      const lift = Math.sin(fall * Math.PI) * Math.min(3.8, (body.hit?.impulse ?? 0) * 0.15);
      const bounce = Math.sin(phase(elapsed - start, 0.46, 0.68) * Math.PI) * fall * 0.75;
      const tilt = Math.PI / 2 * smooth(fall);
      const gutter = smooth(phase(Math.abs(x), 16, 20));
      object.position.set(x, mix(6.5, 4.1 - gutter, smooth(fall)) + lift + bounce, z);
      object.quaternion.setFromAxisAngle(axis, tilt).multiply(yaw);
    }

    const { impact } = track;
    const burst = phase(elapsed, impact.time, impact.time + 0.44);
    dustMaterial.opacity = 0.65 * (1 - burst);
    for (const { object, angle, speed, lift } of dust) {
      object.visible = burst > 0 && burst < 1;
      object.position.set(impact.x + Math.cos(angle) * burst * speed, 0.7 + Math.sin(Math.PI * burst) * lift, impact.z + Math.sin(angle) * burst * speed);
      object.rotation.set(burst * 4, angle, burst * 6);
      object.scale.setScalar(0.75 * (1 - burst));
    }

    const approach = smooth(phase(t, 0.35, 2.45));
    const recoil = Math.sin(Math.PI * burst) * (1 - burst);
    const targetZ = mix(-5, -10, approach);
    camera.position.set(mix(34, 43, approach) + recoil * 1.6, 63 + recoil, 104 + targetZ);
    camera.lookAt(0, 3.4, targetZ);
    camera.zoom = mix(1, 1.035, approach);
    camera.updateProjectionMatrix();

    const count = smooth(phase(t, 0.32, 2.72));
    const settle = phase(t, 2.72, 3.03);
    return {
      count: Math.round(mix(from, to, count)),
      settle: Math.sin(settle * Math.PI),
      fadeIn: phase(t, 0, 0.34),
      fadeOut: phase(t, 3.19, DURATION),
    };
  }

  return {
    D: DURATION,
    update,
    render: () => renderer.render(scene, camera),
    dispose() {
      for (const model of [lane, pin, ball, sconce, flame]) model.traverse((object) => object.geometry?.dispose());
      for (const resource of [solid, glow, ballMaterial, dustGeometry, dustMaterial, key.shadow]) resource.dispose();
      renderer.dispose();
    },
  };
}
