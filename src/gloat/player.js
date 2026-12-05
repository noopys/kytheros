// Gloat player: the ONE trusted renderer for gloat scenes. Draws a validated scene spec (src/gloat/scene.js) as a looping
// three.js voxel diorama in the Kytheros style (baked-AO voxels, chunky particles, warm key light). It reads only the
// spec's enums, numbers and #rrggbb colours: no text, no URLs, no code. Everything moves as a pure function of t, so
// the 6 s loop is seamless and two players see the same thing.
// createGloatScene({ canvas, W, H, scene, lite }) -> { D, update(t), render(), resize(W, H), dispose() }
import * as THREE from 'three';
import { Vox, toObject, mesh, hash3 } from '../anim/voxel.js';
import { validateScene } from './scene.js';
import { biped, quad, isBiped, hat as hatModel, shades as shadesModel, prop as propModel, shade } from './models.js';

export const LOOP = 6;
const TAU = Math.PI * 2;
const clamp01 = (k) => Math.max(0, Math.min(1, k));
const frac = (x) => x - Math.floor(x);
const easeOutBack = (k) => { const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };

const SKY = {
  night: { top: '#0b1033', bot: '#3a2a6a', hemi: ['#c9c4ff', '#2a2050', 1.1], key: ['#fff0d0', 2.6], rim: '#7d82ff' },
  dusk: { top: '#2a2a6a', bot: '#ff9a6a', hemi: ['#ffd8c0', '#3a2050', 1.2], key: ['#ffd0a0', 2.8], rim: '#ff7ab8' },
  day: { top: '#3f9cf0', bot: '#cfefff', hemi: ['#ffffff', '#5a7a50', 1.5], key: ['#fff6e0', 3.0], rim: '#ffffff' },
  party: { top: '#1a0b3a', bot: '#7a1a8a', hemi: ['#ff9af0', '#20104a', 1.1], key: ['#fff0ff', 2.4], rim: '#5fd4f4' },
  space: { top: '#03040c', bot: '#1a1040', hemi: ['#b8c0ff', '#101030', 1.0], key: ['#ffffff', 2.8], rim: '#9b6cf0' },
  storm: { top: '#151a28', bot: '#4a5068', hemi: ['#b0b8d0', '#202430', 1.0], key: ['#d0d8f0', 2.0], rim: '#9ab8ff' },
  hell: { top: '#1a0303', bot: '#c8401a', hemi: ['#ffb090', '#300808', 1.1], key: ['#ffc080', 2.6], rim: '#ff5a1f' },
};
const GROUND = {
  podium: ['#3a4378', '#2e3668', '#4a5390'], grass: ['#5cc23a', '#3f9a2c', '#86dc4e'], stage: ['#a8703c', '#8a5a32', '#c48a58'],
  moon: ['#b8bdcc', '#9aa0b4', '#d0d4e0'], sand: ['#f2d48a', '#dcb86a', '#ffe0a0'], snow: ['#f4f8ff', '#dce8f8', '#ffffff'], lava: ['#3a2a2a', '#2a1a1a', '#4a3030'],
};

function gradientTexture(top, bot) {
  const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const solidGeo = (vox, opts = {}) => mesh(vox, { jitter: 0.05, ...opts });

export function createGloatScene({ canvas, W, H, scene: spec, lite = false }) {
  const chk = validateScene(spec); if (!chk.ok) throw new Error('invalid gloat scene: ' + chk.error);
  const S = chk.scene; const sky = SKY[S.sky];
  const R = (i, k = 0) => hash3(i, k, S.seed & 0xffff);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); scene.background = gradientTexture(sky.top, sky.bot);
  const disposables = [scene.background];
  const own = (o) => { o.traverse?.((m) => { if (m.geometry) disposables.push(m.geometry); if (m.material) disposables.push(m.material); }); return o; };
  const add = (o, parent = scene) => { parent.add(own(o)); return o; };
  const vobj = (vox, opts = {}) => toObject(vox, { jitter: 0.05, ...opts });

  // ---------------- lights + camera
  const hemi = new THREE.HemisphereLight(...sky.hemi); scene.add(hemi);
  const key = new THREE.DirectionalLight(sky.key[0], sky.key[1]); key.position.set(-24, 50, 40); key.castShadow = true;
  const sm = lite ? 1024 : 2048; key.shadow.mapSize.set(sm, sm); Object.assign(key.shadow.camera, { left: -26, right: 26, top: 30, bottom: -14, near: 1, far: 140 }); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.04;
  scene.add(key);
  const rim = new THREE.DirectionalLight(sky.rim, 1.3); rim.position.set(30, 20, -30); scene.add(rim);
  const camera = new THREE.PerspectiveCamera(36, W / H, 0.5, 400);
  const target = new THREE.Vector3(1.5, 12.5, 0);

  // ---------------- sky decor
  const starryish = ['night', 'space', 'party', 'storm', 'hell'].includes(S.sky);
  let stars = null;
  if (starryish && S.sky !== 'storm') {
    const NS = S.sky === 'space' ? 90 : 50; stars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshBasicMaterial({ color: S.sky === 'hell' ? '#ffb080' : '#dfe6ff' }), NS); stars.frustumCulled = false;
    const d = new THREE.Object3D(); for (let i = 0; i < NS; i++) { d.position.set(R(i, 1) * 160 - 80, 14 + R(i, 2) * 60, -70 - R(i, 3) * 20); d.scale.setScalar(0.6 + R(i, 4) * 1.2); d.updateMatrix(); stars.setMatrixAt(i, d.matrix); }
    add(stars);
  }
  const decor = new THREE.Group(); scene.add(decor);
  if (S.sky === 'night') { const m = new Vox(); for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) if (x * x + y * y <= 17) m.set(x, y, 0, (x + y) % 3 ? '#f4f0d8' : '#dcd6b8', true); const o = vobj(m); o.position.set(26, 44, -70); add(o, decor); }
  if (S.sky === 'space') { const m = new Vox(); for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) for (let z = -6; z <= 6; z++) if (x * x + y * y + z * z <= 36 && x * x + y * y + z * z > 25) m.set(x, y, z, y > 2 ? '#ff9a6a' : y > -2 ? '#e87a4a' : '#c85a3a'); for (let a = 0; a < 48; a++) m.set(Math.round(Math.cos(a / 48 * TAU) * 10), 0, Math.round(Math.sin(a / 48 * TAU) * 10), '#ffd8a0'); const o = vobj(m, { castShadow: false }); o.position.set(-34, 40, -70); o.rotation.set(0.35, 0, 0.3); add(o, decor); }
  if (S.sky === 'day' || S.sky === 'dusk' || S.sky === 'storm') {
    const col = S.sky === 'storm' ? '#4a5068' : S.sky === 'dusk' ? '#ffc8b0' : '#ffffff';
    for (let i = 0; i < 4; i++) { const m = new Vox(); const w = 6 + Math.floor(R(i, 5) * 5); for (let x = -w; x <= w; x++) for (let y = 0; y < 4; y++) for (let z = -2; z <= 2; z++) if (Math.abs(x) / w + y / 4 < 1.1 - R(x, y + i) * 0.25) m.set(x, y, z, col); const o = vobj(m, { castShadow: false }); o.position.set(-48 + i * 32 + R(i, 6) * 10, 30 + R(i, 7) * 14, -60); add(o, decor); }
  }
  let disco = null;
  if (S.sky === 'party') { const m = new Vox(); for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) for (let z = -3; z <= 3; z++) if (x * x + y * y + z * z <= 10 && x * x + y * y + z * z > 4) m.set(x, y, z, ['#dfe6ff', '#9aa0b4', '#ffffff', '#5fd4f4', '#ff7ab8'][(x * 7 + y * 3 + z * 5 + 50) % 5], (x + y + z) % 3 === 0); disco = vobj(m, { castShadow: false }); disco.position.set(0, 34, -6); add(disco); const line = new THREE.Mesh(new THREE.BoxGeometry(0.3, 20, 0.3), new THREE.MeshBasicMaterial({ color: '#9aa0b4' })); line.position.set(0, 47, -6); add(line); }

  // ---------------- ground island + podium
  const ground = new Vox();
  if (S.ground !== 'none') {
    const G = GROUND[S.ground]; const RAD = 21;
    for (let x = -RAD; x <= RAD; x++) for (let z = -RAD + 4; z <= RAD - 4; z++) {
      const d = Math.hypot(x / RAD, z / (RAD - 4)); if (d > 1) continue;
      const h = hash3(x, 7, z); const top = S.ground === 'podium' ? ((Math.floor(x / 3) + Math.floor(z / 3)) & 1 ? G[0] : G[1]) : (h < 0.12 ? G[2] : h < 0.3 ? G[1] : G[0]);
      ground.set(x, 0, z, top);
      if (S.ground === 'lava' && h > 0.86) ground.set(x, 0, z, h > 0.94 ? '#ffb020' : '#ff5a1f', true);
      if (S.ground === 'moon' && hash3(x >> 2, 9, z >> 2) > 0.9 && h > 0.5) ground.set(x, 0, z, '#8a90a4');
      if (S.ground === 'grass' && h > 0.97) ground.set(x, 1, z, ['#ff7ab8', '#ffd23f', '#ffffff'][Math.floor(h * 1000) % 3]);
      const depth = 2 + Math.floor((1 - d) * 7); for (let y = 1; y <= depth; y++) ground.set(x, -y, z, y < 3 ? shade(S.ground === 'podium' ? '#2a3160' : '#7a5a3a', 1) : (y % 2 ? '#5a4030' : '#4a3424'));
    }
    if (S.ground === 'stage') for (let x = -16; x <= 16; x++) if (x % 4 === 0) ground.set(x, 1, -12, '#ffd23f', true);
  }
  const PH = 5; // podium height
  for (let x = -6; x <= 6; x++) for (let z = -5; z <= 5; z++) for (let y = 1; y <= PH; y++) ground.set(x, y, z, y === PH ? '#ffc21a' : (x + y + z) & 1 ? '#3a4378' : '#343c6e');
  const ONE = ['.#.', '##.', '.#.', '.#.', '###'];
  ONE.forEach((row, yy) => [...row].forEach((ch, xx) => { if (ch === '#') ground.set(xx - 1, PH - yy - 0.0 - 0 + 0, 5.6, '#ffd23f', true); }));
  add(vobj(ground, { sky: 0.6 }));
  const base = PH + 0.5; // hero feet

  // ---------------- characters
  function buildBiped(kind, color, { tint = null } = {}) {
    const b = biped(kind, color); const root = new THREE.Group(); const body = new THREE.Group(); root.add(body); body.position.y = b.hipY + 0.5;
    const torso = vobj(b.torso); body.add(torso);
    const mk = (vox, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); if (vox.size) g.add(vobj(vox)); return g; };
    const legL = mk(b.legL, -b.legX, 0, 0), legR = mk(b.legR, b.legX - 1, 0, 0); body.add(legL, legR);
    const top = b.shoulderY - b.hipY;
    const armL = mk(b.armL, -b.shoulderX, top, 0), armR = mk(b.armR, b.shoulderX - 1, top, 0); body.add(armL, armR);
    const head = mk(b.head, -0.5, top + 1, 0); body.add(head);
    let mouth = null; if (b.mouth) { mouth = new THREE.Mesh(new THREE.BoxGeometry(2, 1.2, 0.4), new THREE.MeshBasicMaterial({ color: '#3a0a14' })); mouth.position.set(0.5, 1, b.headFront - 0.4); mouth.scale.y = 0.4; head.add(mouth); }
    if (tint) root.traverse((m) => { if (m.material && m.material.color) m.material.color = new THREE.Color(tint); });
    return { b, root, body, legL, legR, armL, armR, head, mouth, hand: (arm) => { const g = new THREE.Group(); g.position.set(0.5, -b.armH, 0.5); arm.add(g); return g; }, headTop: () => { const g = new THREE.Group(); g.position.set(0.5, b.head ? 6 : 6, 0); head.add(g); return g; }, face: () => { const g = new THREE.Group(); g.position.set(0.5, 3.5, b.headFront); head.add(g); return g; } };
  }
  function buildQuad(kind, color) {
    const q = quad(kind, color); const root = new THREE.Group(); const body = new THREE.Group(); root.add(body); body.position.y = q.legH + 0.5 + (q.legH ? 0 : 4);
    body.add(vobj(q.body));
    const head = new THREE.Group(); head.position.set(q.L / 2 - 1, q.BH - 2, 0); head.add(vobj(q.head)); body.add(head);
    const tail = new THREE.Group(); tail.position.set(-q.L / 2 - 1, q.BH - 1, 0); tail.add(vobj(q.tail)); body.add(tail);
    const legs = q.legs.map((v, i) => { const g = new THREE.Group(); g.position.set(q.legPos[i][0], 0, q.legPos[i][1]); g.add(vobj(v)); body.add(g); return g; });
    return { q, root, body, head, tail, legs, headTop: () => { const g = new THREE.Group(); g.position.set(2.5, 6, 0); head.add(g); return g; }, face: () => { const g = new THREE.Group(); g.position.set(6.5, 4, 0); g.rotation.y = Math.PI / 2; head.add(g); return g; } };
  }
  const HS = 0.95;
  const hero = isBiped(S.hero.kind) ? buildBiped(S.hero.kind, S.hero.color) : buildQuad(S.hero.kind, S.hero.color);
  hero.root.scale.setScalar(HS); hero.root.position.set(0, base, 0); add(hero.root);
  if (hero.q) hero.root.rotation.y = -0.55;
  if (S.hero.hat !== 'none' && S.hero.hat !== 'shades') { const h = vobj(hatModel(S.hero.hat)); hero.headTop().add(own(h)); }
  if (S.hero.hat === 'shades') { const f = hero.face(); f.add(own(vobj(shadesModel()))); f.position.y -= 0.5; }
  if (hero.b && S.hero.anim === 'takethel') {
    // the L: index finger along the arm (up when the arm is raised) and the thumb across the forehead, on the dancer's right hand
    // (viewer's left), so the viewer reads a proper L
    const skin = hero.b.kind === 'president' ? '#f39a4f' : '#f0b98a'; const L = new Vox();
    L.box(0, -1, 0, 0, -3, 0, skin); L.box(-1, 0, 0, -3, 0, 0, skin); L.set(0, 0, 0, skin);
    const g = hero.hand(hero.armL); const o = vobj(L); o.position.set(-0.5, 0, -0.5); g.add(own(o));
  }
  let held = null;
  if (S.hero.holds !== 'none') {
    held = vobj(propModel(S.hero.holds, null)); held.scale.setScalar(0.42);
    if (hero.b) hero.hand(hero.armR).add(own(held)); else { const top = hero.headTop(); held.scale.setScalar(0.5); top.position.y += 1; top.add(own(held)); }
  }
  // rival (the friend who lost): smaller, greyer, off to the side on the ground
  let rival = null;
  if (S.rival) {
    rival = isBiped(S.rival.kind) ? buildBiped(S.rival.kind, S.rival.color) : buildQuad(S.rival.kind, S.rival.color);
    rival.root.scale.setScalar(0.72); rival.root.position.set(15, 0.5, 5); rival.root.rotation.y = rival.q ? Math.PI * 0.85 : -0.5; add(rival.root);
    if (rival.mouth) rival.mouth.scale.set(0.8, 0.3, 1);
  }
  // rival extras: a little rain cloud / tears / dizzy stars / steam
  const rivalFx = new THREE.Group(); scene.add(rivalFx);
  const cubeGeo = new THREE.BoxGeometry(1, 1, 1); disposables.push(cubeGeo);
  const glowMat = (c, o = 1) => { const m = new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, toneMapped: false }); disposables.push(m); return m; };
  const stdMat = (c, o = 1) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, transparent: o < 1, opacity: o }); disposables.push(m); return m; };
  let tears = null, dizzy = null, steam = null, rainCloud = null;
  if (S.rival) {
    if (S.rival.mood === 'sad' || S.rival.mood === 'cry') {
      const cv = new Vox(); for (let x = -4; x <= 4; x++) for (let y = 0; y < 3; y++) for (let z = -2; z <= 2; z++) if (Math.abs(x) / 4.5 + y / 3 < 1.15) cv.set(x, y, z, '#6f7488');
      rainCloud = vobj(cv, { castShadow: false }); rainCloud.scale.setScalar(0.8); rainCloud.position.set(15, 17, 5); add(rainCloud, rivalFx);
      tears = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 0.8, 0.25), glowMat('#7fc8ff'), 24); tears.frustumCulled = false; add(tears, rivalFx);
    }
    if (S.rival.mood === 'flat') { dizzy = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), glowMat('#ffd23f'), 5); dizzy.frustumCulled = false; add(dizzy, rivalFx); }
    if (S.rival.mood === 'angry') { steam = new THREE.InstancedMesh(cubeGeo, stdMat('#f0f0f8', 0.8), 16); steam.frustumCulled = false; rivalFx.add(steam); }
  }

  // ---------------- props
  const props = S.props.map((p, i) => {
    const o = vobj(propModel(p.kind, p.color), { sky: 0.3 }); const g = new THREE.Group(); g.add(o); add(g);
    g.position.set(p.x * 1.2, 0.5, p.z * 1.2); g.userData = { p, s: p.s * 0.75, i }; g.rotation.y = (R(i, 11) - 0.5) * 0.8; return g;
  });

  // ---------------- particles (pure functions of t)
  const dummy = new THREE.Object3D(); const col = new THREE.Color();
  const systems = [];
  const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = false; add(m); return m; };
  const N = (a) => Math.round(lite ? a * 0.6 : a);
  for (const f of S.fx) {
    if (f === 'confetti') { const n = N(200); const m = inst(new THREE.BoxGeometry(0.7, 0.7, 0.18), new THREE.MeshStandardMaterial({ roughness: 0.5, side: THREE.DoubleSide }), n); const C = ['#ffd23f', '#ff4a6a', '#5fd4f4', '#7dff6a', '#9b6cf0', '#ff8a1f', '#ffffff'];
      for (let i = 0; i < n; i++) m.setColorAt(i, col.set(C[i % C.length]));
      systems.push((t) => { for (let i = 0; i < n; i++) { const k = frac(t / 3 + R(i, 21)); dummy.position.set((R(i, 22) - 0.5) * 44 + Math.sin(t * 2 + i) * 1.2, 34 - k * 36, (R(i, 23) - 0.5) * 26); dummy.rotation.set(t * (2 + R(i, 24) * 4) + i, t * 3 + i, t * (1 + R(i, 25) * 3)); dummy.scale.setScalar(1); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); } m.instanceMatrix.needsUpdate = true; }); }
    if (f === 'fireworks') { const B = 4, P = N(36); const m = inst(cubeGeo, new THREE.MeshBasicMaterial({ toneMapped: false }), B * P); const C = ['#ffd23f', '#ff4a6a', '#5fd4f4', '#7dff6a'];
      for (let i = 0; i < B * P; i++) m.setColorAt(i, col.set(C[Math.floor(i / P) % C.length]));
      systems.push((t) => { for (let b = 0; b < B; b++) { const k = frac(t / 1.5 + b / B); const cx = (R(b, 31) - 0.5) * 40, cy = 26 + R(b, 32) * 10, cz = -14 - R(b, 33) * 6; const r = 9 * (1 - (1 - clamp01(k / 0.5)) ** 3);
        for (let j = 0; j < P; j++) { const i = b * P + j; const a = j / P * TAU, e = (R(j, 34) - 0.5) * 2.4; dummy.position.set(cx + Math.cos(a) * Math.cos(e) * r, cy + Math.sin(e) * r - 6 * k * k, cz + Math.sin(a) * Math.cos(e) * r); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(k < 0.05 ? 0 : 0.9 * (1 - clamp01((k - 0.55) / 0.45))); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); } } m.instanceMatrix.needsUpdate = true; }); }
    if (f === 'sparkles') { const n = N(46); const m = inst(cubeGeo, glowMat('#fff2a8'), n);
      systems.push((t) => { for (let i = 0; i < n; i++) { const a = R(i, 41) * TAU + t * 0.5, r = 7 + R(i, 42) * 9; const k = frac(t / 1.5 + R(i, 43)); dummy.position.set(Math.cos(a) * r, base + 2 + R(i, 44) * 16, Math.sin(a) * r * 0.6 + 2); dummy.rotation.set(0.6, 0.6, 0); dummy.scale.setScalar(0.7 * Math.sin(k * Math.PI)); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); } m.instanceMatrix.needsUpdate = true; }); }
    if (f === 'hearts') { const n = N(16); const hg = solidGeo(propModel('heart', '#ff4a6a'), { scale: 0.35 }).solid; disposables.push(hg); const m = inst(hg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: '#ff2a4a', emissiveIntensity: 0.3 }), n);
      systems.push((t) => { for (let i = 0; i < n; i++) { const k = frac(t / 3 + R(i, 51)); dummy.position.set((R(i, 52) - 0.5) * 36 + Math.sin(t * 2 + i) * 1.5, k * 32, (R(i, 53) - 0.5) * 18); dummy.rotation.set(0, Math.sin(t * 2 + i) * 0.6, 0); dummy.scale.setScalar(Math.sin(k * Math.PI) * 1.2); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); } m.instanceMatrix.needsUpdate = true; }); }
    if (f === 'fire') { const n = N(90); const m = inst(cubeGeo, new THREE.MeshBasicMaterial({ toneMapped: false }), n); const C = ['#ff5a1f', '#ff8a1f', '#ffd23f'];
      for (let i = 0; i < n; i++) m.setColorAt(i, col.set(C[i % 3]));
      systems.push((t) => { for (let i = 0; i < n; i++) { const k = frac(t / 1 + R(i, 61)); const a = R(i, 62) * TAU; const r = 8.5 + R(i, 63) * 2; dummy.position.set(Math.cos(a) * r, 0.8 + k * (5 + R(i, 64) * 4), Math.sin(a) * r * 0.75); dummy.rotation.set(t * 3, t * 2, 0); dummy.scale.setScalar(1.3 * (1 - k)); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); } m.instanceMatrix.needsUpdate = true; }); }
    if (f === 'rain') { const n = N(220); const m = inst(new THREE.BoxGeometry(0.15, 1.4, 0.15), glowMat('#9fd8ff', 0.7), n);
      systems.push((t) => { for (let i = 0; i < n; i++) { const k = frac(t / 0.75 + R(i, 71)); dummy.position.set((R(i, 72) - 0.5) * 60, 40 - k * 42, (R(i, 73) - 0.5) * 30); dummy.rotation.set(0, 0, 0.12); dummy.scale.setScalar(1); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); } m.instanceMatrix.needsUpdate = true; }); }
    if (f === 'snow') { const n = N(160); const m = inst(new THREE.BoxGeometry(0.45, 0.45, 0.45), glowMat('#ffffff', 0.95), n);
      systems.push((t) => { for (let i = 0; i < n; i++) { const k = frac(t / 6 + R(i, 81)); dummy.position.set((R(i, 82) - 0.5) * 60 + Math.sin(t + i) * 1.5, 40 - k * 42, (R(i, 83) - 0.5) * 30); dummy.rotation.set(t + i, t, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); } m.instanceMatrix.needsUpdate = true; }); }
    if (f === 'bubbles') { const n = N(40); const m = inst(new THREE.SphereGeometry(0.6, 8, 6), stdMat('#bfe8ff', 0.45), n);
      systems.push((t) => { for (let i = 0; i < n; i++) { const k = frac(t / 3 + R(i, 91)); dummy.position.set((R(i, 92) - 0.5) * 40 + Math.sin(t * 3 + i) * 0.8, k * 34, (R(i, 93) - 0.5) * 20); dummy.scale.setScalar(0.6 + R(i, 94) * 1.2); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); } m.instanceMatrix.needsUpdate = true; }); }
    if (f === 'smoke') { const n = N(30); const m = inst(cubeGeo, stdMat('#8a8aa0', 0.5), n);
      systems.push((t) => { for (let i = 0; i < n; i++) { const k = frac(t / 3 + R(i, 101)); dummy.position.set((R(i, 102) - 0.5) * 30, 2 + k * 24, -10 - R(i, 103) * 8); dummy.rotation.set(t * 0.5 + i, t * 0.3, 0); dummy.scale.setScalar((1 + k * 4) * Math.sin(k * Math.PI)); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); } m.instanceMatrix.needsUpdate = true; }); }
    if (f === 'lasers') { const C = ['#ff2a6a', '#2affd0', '#7d82ff', '#7dff6a', '#ff2a6a', '#2affd0']; const beams = C.map((c, i) => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 80), glowMat(c, 0.75)); b.position.z = 40; g.add(b); g.position.set(i % 2 ? 24 : -24, 2, -18); add(g); return g; });
      systems.push((t) => beams.forEach((g, i) => { g.rotation.set(-0.35 - 0.25 * Math.sin(t * TAU / 3 + i), (i % 2 ? -1 : 1) * (0.5 + 0.35 * Math.sin(t * TAU / 2 + i * 1.3)), 0); })); }
    if (f === 'spotlights') { const cones = [-1, 1].map((sd) => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.ConeGeometry(7, 40, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#fff6c0', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); c.position.y = -20; g.add(c); g.position.set(sd * 20, 44, -4); add(g); return { g, sd }; });
      systems.push((t) => cones.forEach(({ g, sd }) => { g.rotation.z = sd * (0.45 + 0.12 * Math.sin(t * TAU / 3 + sd)); })); }
    if (f === 'lightning') { const bolt = new Vox(); let x = 0; for (let y = 0; y < 26; y++) { x += (hash3(y, 3, S.seed & 255) - 0.5) * 2.2; bolt.set(Math.round(x), -y, 0, '#e8f4ff', true); bolt.set(Math.round(x) + 1, -y, 0, '#bfe0ff', true); } const o = vobj(bolt, { castShadow: false }); o.position.set(-14, 44, -16); add(o);
      systems.push((t) => { const k = frac(t / 2); const on = (k > 0.02 && k < 0.07) || (k > 0.11 && k < 0.15); o.visible = on; hemi.intensity = sky.hemi[2] * (on ? 2.2 : 1); }); }
  }
  if (S.shower) {
    const n = N(26); const geo = solidGeo(propModel(S.shower, null), { scale: 0.42 }).solid; disposables.push(geo);
    const m = inst(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), n); m.castShadow = true;
    systems.push((t) => { for (let i = 0; i < n; i++) { const k = frac(t / 3 + R(i, 111)); dummy.position.set((R(i, 112) - 0.5) * 46, 40 - k * 44, (R(i, 113) - 0.5) * 22); dummy.rotation.set(t * (1 + R(i, 114) * 2) + i, t * 1.5 + i, t * R(i, 115)); dummy.scale.setScalar(k > 0.93 ? (1 - k) / 0.07 : 1); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); } m.instanceMatrix.needsUpdate = true; });
  }

  // ---------------- animation
  const BEAT = 0.5; // 120 bpm
  function poseBiped(c, anim, t) {
    const b = t / BEAT, s = Math.sin(b * Math.PI), s2 = Math.sin(b * Math.PI * 2), sq = Math.abs(s);
    const { root, body, legL, legR, armL, armR, head, mouth } = c; const y0 = root.userData.y0 ?? (root.userData.y0 = root.position.y);
    root.position.y = y0; root.position.x = root.userData.x0 ?? (root.userData.x0 = root.position.x); root.rotation.set(0, root.userData.ry0 ?? (root.userData.ry0 = root.rotation.y), 0);
    body.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0); for (const g of [legL, legR, armL, armR]) g.rotation.set(0, 0, 0); body.scale.set(1, 1, 1);
    if (mouth) mouth.scale.y = 0.4;
    switch (anim) {
      case 'dance': root.position.y = y0 + sq * 1.1; body.rotation.z = 0.12 * s; armL.rotation.z = -(1.4 + 0.9 * s); armR.rotation.z = 1.4 - 0.9 * s; legL.rotation.x = 0.4 * s; legR.rotation.x = -0.4 * s; head.rotation.z = 0.22 * s; root.rotation.y += 0.4 * Math.sin(b * Math.PI / 2); if (mouth) mouth.scale.y = 1; break;
      case 'flex': { const p = 0.5 + 0.5 * Math.sin(b * Math.PI); armL.rotation.z = -(2.1 + 0.35 * p); armR.rotation.z = 2.1 + 0.35 * p; armL.rotation.x = armR.rotation.x = -0.3; body.scale.set(1 + 0.06 * p, 1, 1 + 0.06 * p); root.position.y = y0 + 0.3 * p; head.rotation.x = -0.15; if (mouth) mouth.scale.y = 0.8; break; }
      case 'jump': { const k = frac(t / 1); const h = 4 * k * (1 - k); root.position.y = y0 + h * 4.5; const air = h > 0.15; armL.rotation.z = air ? -2.7 : -0.4; armR.rotation.z = air ? 2.7 : 0.4; legL.rotation.x = air ? -0.5 : 0; legR.rotation.x = air ? 0.4 : 0; body.scale.set(1, k < 0.08 || k > 0.92 ? 0.85 : 1, 1); if (mouth) mouth.scale.y = air ? 1 : 0.5; break; }
      case 'spin': root.rotation.y += t * TAU / 1.5; armL.rotation.z = -1.5; armR.rotation.z = 1.5; root.position.y = y0 + 0.4 * sq; if (mouth) mouth.scale.y = 1; break;
      case 'dab': { const side = Math.floor(t / 1.5) % 2 ? -1 : 1; const k = clamp01(frac(t / 1.5) / 0.12); const e = easeOutBack(k); armL.rotation.z = side > 0 ? -2.3 * e : -0.8 * e; armR.rotation.z = side > 0 ? -2.6 * e + 0 : 2.3 * e; armR.rotation.x = side > 0 ? -0.6 * e : 0; armL.rotation.x = side < 0 ? -0.6 * e : 0; if (side < 0) armL.rotation.z = 2.6 * e; head.rotation.x = 0.45 * e; head.rotation.y = -0.4 * side * e; body.rotation.z = 0.1 * side * e; break; }
      case 'laugh': { const sh = Math.sin(t * TAU * 7); body.rotation.z = 0.05 * sh; root.position.y = y0 + 0.25 * Math.abs(sh); head.rotation.x = -0.45 + 0.08 * sh; armL.rotation.z = 0.5; armR.rotation.z = -0.5; armL.rotation.x = armR.rotation.x = -0.9; if (mouth) mouth.scale.y = 1.3; break; }
      case 'wave': armR.rotation.z = 2.5 + 0.45 * Math.sin(t * TAU * 2); armL.rotation.z = -0.2; body.rotation.z = 0.06 * s; head.rotation.z = 0.15 * s; if (mouth) mouth.scale.y = 1; break;
      case 'moonwalk': { root.position.x = root.userData.x0 + 3.2 * Math.sin(t * TAU / 3); root.rotation.y += -0.6; legL.rotation.x = 0.5 * s; legR.rotation.x = -0.5 * s; body.rotation.z = -0.08; armL.rotation.x = 0.4 * s; armR.rotation.x = -0.4 * s; head.rotation.y = 0.5; break; }
      case 'twerk': { const f = Math.sin(t * TAU * 4); root.rotation.y += Math.PI + 0.35; body.rotation.x = 0.55; body.position.y = c.b.hipY + 0.5 - 0.8 + 0.5 * Math.abs(f); body.rotation.z = 0.12 * f; legL.rotation.x = legR.rotation.x = -0.4; head.rotation.y = 0.9; armL.rotation.z = -0.4; armR.rotation.z = 0.4; armL.rotation.x = armR.rotation.x = -1.0; break; }
      case 'float': root.position.y = y0 + 3 + 1.2 * Math.sin(t * TAU / 3); root.rotation.y += 0.35 * Math.sin(t * TAU / 6); armL.rotation.z = -1.3 - 0.3 * Math.sin(t * TAU / 1.5); armR.rotation.z = 1.3 + 0.3 * Math.sin(t * TAU / 1.5); legL.rotation.x = 0.2; legR.rotation.x = -0.1; break;
      case 'takethel': {
        // "Take the L": one hand makes an L on the forehead while the legs kick out to the side, alternating each beat, with a hop
        const n = Math.floor(b), side = n % 2 ? -1 : 1, k = frac(b), kick = Math.sin(k * Math.PI), hop = 4 * k * (1 - k);
        root.position.y = y0 + 0.9 * hop; root.rotation.y += 0.28 * Math.sin(t * TAU / 3);
        body.rotation.z = -0.1 * side * kick; body.rotation.x = -0.06;
        if (side > 0) { legR.rotation.z = 1.05 * kick; legR.rotation.x = -0.25 * kick; legL.rotation.z = -0.08 * kick; }
        else { legL.rotation.z = -1.05 * kick; legL.rotation.x = -0.25 * kick; legR.rotation.z = 0.08 * kick; }
        armL.rotation.set(0.56, 0, Math.PI - 0.06 - 0.03 * kick);              // dancer's right hand straight up beside the face, L on the forehead
        armR.rotation.set(-0.35 * kick, 0, 0.55 + 0.55 * kick);                // free arm pumps out with the kick
        head.rotation.z = 0.12 * side * kick; head.rotation.x = -0.12; head.rotation.y = -0.12;
        if (mouth) mouth.scale.y = 0.9 + 0.5 * kick; break;
      }
      case 'headbang': { const k = Math.abs(Math.sin(t * TAU * 1.5)); head.rotation.x = 0.7 * k - 0.15; body.rotation.x = 0.15 * k; armR.rotation.z = 2.8; armL.rotation.z = -0.5; armL.rotation.x = -0.9; root.position.y = y0 + 0.4 * k; if (mouth) mouth.scale.y = 1.2; break; }
    }
    if (anim !== 'twerk') body.position.y = c.b.hipY + 0.5;
  }
  function poseQuad(c, anim, t) {
    const b = t / BEAT, s = Math.sin(b * Math.PI), sq = Math.abs(s);
    const { root, body, head, tail, legs } = c; const y0 = root.userData.y0 ?? (root.userData.y0 = root.position.y); const x0 = root.userData.x0 ?? (root.userData.x0 = root.position.x); const ry0 = root.userData.ry0 ?? (root.userData.ry0 = root.rotation.y);
    root.position.set(x0, y0, root.position.z); root.rotation.set(0, ry0, 0); body.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0); tail.rotation.set(0, Math.sin(t * TAU * 3) * 0.6, 0);
    legs.forEach((g, i) => { g.rotation.set(0, 0, 0); });
    const swim = !c.q.legH;
    if (swim) { root.position.y = y0 + 0.8 * Math.sin(t * TAU / 1.5); body.rotation.y = 0.15 * Math.sin(t * TAU); }
    switch (anim) {
      case 'dance': case 'headbang': root.position.y += sq * 1.2; head.rotation.z = (anim === 'headbang' ? 0.5 : 0.25) * s; body.rotation.x = 0.1 * s; legs.forEach((g, i) => { g.rotation.z = 0.5 * s * (i % 2 ? 1 : -1); }); root.rotation.y += 0.3 * Math.sin(b * Math.PI / 2); break;
      case 'flex': case 'jump': { const k = frac(t / 1); const h = 4 * k * (1 - k); root.position.y += h * 4; legs.forEach((g, i) => { g.rotation.z = h > 0.2 ? (i < 2 ? 0.6 : -0.6) : 0; }); head.rotation.z = h * 0.3; break; }
      case 'spin': root.rotation.y += t * TAU / 1.5; root.position.y += 0.5 * sq; break;
      case 'dab': case 'laugh': case 'wave': { const sh = Math.sin(t * TAU * (anim === 'laugh' ? 6 : 2)); head.rotation.z = 0.35 + 0.15 * sh; body.rotation.x = 0.05 * sh; root.position.y += 0.3 * Math.abs(sh); tail.rotation.y = sh; break; }
      case 'moonwalk': root.position.x = x0 + 3.2 * Math.sin(t * TAU / 3); legs.forEach((g, i) => { g.rotation.z = 0.5 * s * (i % 2 ? 1 : -1); }); break;
      case 'twerk': root.rotation.y = ry0 + Math.PI * 0.75; body.rotation.x = 0.2 * Math.sin(t * TAU * 4); tail.rotation.y = 1.2 * Math.sin(t * TAU * 4); root.position.y += 0.4 * Math.abs(Math.sin(t * TAU * 4)); head.rotation.y = -0.5; break;
      case 'float': root.position.y += 3 + 1.2 * Math.sin(t * TAU / 3); legs.forEach((g, i) => { g.rotation.z = 0.3 * Math.sin(t * TAU / 1.5 + i); }); break;
    }
  }
  function poseRival(c, mood, t) {
    if (c.q) { poseQuad(c, 'float', 0); c.root.position.y = c.root.userData.y0; }
    else poseBiped(c, 'none', t);
    const { root } = c;
    switch (mood) {
      case 'sad': case 'cry': { const sh = mood === 'cry' ? Math.sin(t * TAU * 5) : Math.sin(t * TAU / 3); c.head.rotation.x = c.q ? 0 : 0.5; if (c.q) c.head.rotation.z = -0.4; c.body.rotation.z = (mood === 'cry' ? 0.04 : 0.05) * sh; if (c.armL) { c.armL.rotation.z = 0.15; c.armR.rotation.z = -0.15; if (mood === 'cry') { c.armL.rotation.x = c.armR.rotation.x = -2.2; c.armL.rotation.z = 0.5; c.armR.rotation.z = -0.5; } } break; }
      case 'flat': root.scale.set(0.72 * 1.35, 0.72 * 0.22, 0.72 * 1.35); break;
      case 'angry': { const k = Math.abs(Math.sin(t * TAU * 2)); root.position.y = root.userData.y0 + 0.9 * k; if (c.armL) { c.armL.rotation.z = -0.9 - 0.5 * k; c.armR.rotation.z = 0.9 + 0.5 * k; } c.head.rotation.z = 0.1 * Math.sin(t * TAU * 6); break; }
    }
    if (mood !== 'flat') root.scale.setScalar(0.72);
  }
  const headWorld = new THREE.Vector3();
  function rivalExtras(t) {
    if (!rival) return;
    rival.head.getWorldPosition(headWorld);
    if (rainCloud) { rainCloud.position.set(headWorld.x + 0.5, headWorld.y + 9 + 0.4 * Math.sin(t * TAU / 3), headWorld.z); }
    if (tears) { const n = 24; for (let i = 0; i < n; i++) { const k = frac(t / 0.75 + i / n); const fromCloud = i % 2 === 0 || S.rival.mood === 'sad';
        if (fromCloud) dummy.position.set(headWorld.x + (R(i, 121) - 0.5) * 5, headWorld.y + 8 - k * 8, headWorld.z + (R(i, 122) - 0.5) * 3);
        else { const sd = i % 4 === 1 ? -1 : 1; dummy.position.set(headWorld.x + 0.5 + sd * (1.6 + k * 2.5), headWorld.y + 2.2 - k * k * 6, headWorld.z + 3); }
        dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(k > 0.9 ? 0 : 1); dummy.updateMatrix(); tears.setMatrixAt(i, dummy.matrix); } tears.instanceMatrix.needsUpdate = true; }
    if (dizzy) { for (let i = 0; i < 5; i++) { const a = t * TAU / 1.5 + i / 5 * TAU; dummy.position.set(headWorld.x + Math.cos(a) * 3.2, rival.root.position.y + 3.2, headWorld.z + Math.sin(a) * 3.2); dummy.rotation.set(t * 3, t * 2, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); dizzy.setMatrixAt(i, dummy.matrix); } dizzy.instanceMatrix.needsUpdate = true; }
    if (steam) { for (let i = 0; i < 16; i++) { const k = frac(t / 1.5 + i / 16); const sd = i % 2 ? -1 : 1; dummy.position.set(headWorld.x + 0.5 + sd * (2.5 + k * 2), headWorld.y + 4 + k * 5, headWorld.z); dummy.rotation.set(t, t, 0); dummy.scale.setScalar((0.5 + k * 1.4) * (1 - k)); dummy.updateMatrix(); steam.setMatrixAt(i, dummy.matrix); } steam.instanceMatrix.needsUpdate = true; }
  }
  function poseProp(g, t) {
    const { p, s, i } = g.userData; const intro = easeOutBack(clamp01((t - 0.2 - p.delay * 0.4) / 0.45)); const base0 = 0.5;
    let sc = s * Math.max(0, intro), y = base0, ry = g.rotation.y, rx = 0;
    switch (p.anim) {
      case 'bounce': y = base0 + Math.abs(Math.sin((t + p.delay) * Math.PI / BEAT)) * 1.6; break;
      case 'spin': ry = t * TAU / 3 + i; y = base0 + 0.5; break;
      case 'float': y = base0 + 2 + 1.2 * Math.sin((t + p.delay) * TAU / 3); break;
      case 'pop': sc *= 1 + 0.12 * Math.max(0, Math.sin((t + p.delay) * Math.PI / BEAT)); break;
      case 'orbit': { const a = t * TAU / 6 + i; g.position.x = Math.cos(a) * 14; g.position.z = Math.sin(a) * 9; break; }
      case 'shake': rx = 0.08 * Math.sin(t * TAU * 8); break;
      case 'fall': { const k = frac((t + p.delay) / 3); y = base0 + Math.max(0, 22 * (1 - k * 2.2)); rx = k * 3; break; }
    }
    g.position.y = y; g.rotation.set(rx, ry, 0); g.scale.setScalar(Math.max(0.0001, sc));
  }
  function poseCamera(t) {
    const w = t * TAU / LOOP; let az = 0, r = 60, h = 19;
    if (S.camera === 'orbit') { az = 0.42 * Math.sin(w); h = 19 + 2 * Math.sin(w * 2); }
    if (S.camera === 'push') { r = 60 - 7 * (0.5 - 0.5 * Math.cos(w)); az = 0.18 * Math.sin(w); }
    if (S.camera === 'swing') { az = 0.3 * Math.sin(w); h = 17 + 4 * (0.5 - 0.5 * Math.cos(w)); }
    const intro = 1 - easeOutBack(clamp01(t / 0.8)) ; r += 12 * Math.max(0, intro);
    const aspect = camera.aspect; const fit = aspect < 1 ? 1 / Math.max(0.62, aspect) : 1; r *= fit;
    camera.position.set(Math.sin(az) * r, h + 2 * (fit - 1), Math.cos(az) * r); camera.lookAt(target);
  }

  function update(t) {
    if (hero.b) poseBiped(hero, S.hero.anim, t); else poseQuad(hero, S.hero.anim, t);
    if (rival) poseRival(rival, S.rival.mood, t);
    rivalExtras(t);
    for (const g of props) poseProp(g, t);
    for (const f of systems) f(t);
    if (disco) disco.rotation.y = t * TAU / 3;
    if (stars) stars.rotation.z = 0;
    poseCamera(t);
  }
  update(0);
  return {
    D: LOOP,
    update,
    render() { renderer.render(scene, camera); },
    resize(w, h) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    dispose() { for (const d of new Set(disposables)) { try { d.dispose(); } catch {} } scene.traverse((m) => { if (m.geometry) m.geometry.dispose?.(); if (m.material) m.material.dispose?.(); }); renderer.dispose(); },
  };
}
