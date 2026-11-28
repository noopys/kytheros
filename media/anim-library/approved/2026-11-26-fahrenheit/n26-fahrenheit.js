// Nov 26 (Kytheros Day 17) answer animation: "Bradbury's Bonfire" (Ray Bradbury named his novel after the temperature paper catches fire).
// A night street: a voxel Ray Bradbury (white swept hair, thick black glasses, big grin, tweed jacket) holds up his orange novel beside a pyre of
// books and a tall thermometer. The count is the temperature: mercury climbs, the pyre heats from a glowing ember to a roaring fire, and when the
// count lands on the guess the flames flare and a flurry of loose pages lifts off, igniting and charring in the updraft.
// The scale is always relative to the guess (the tube is "full" at the guess), so nothing hints at the real answer.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Vox, mesh, toObject, hash3 } from './voxel.js';

export const UNIT = '°F';
const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const easeOutCubic = (k) => 1 - (1 - k) ** 3;
const lerp = (a, b, k) => a + (b - a) * k;
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.7, outStart: 3.32 };

// ------------------------------------------------------------------ models (1 voxel = 1 unit, floor top at y=0)
const C = {
  skin: '#f0b68e', skinD: '#d8946c', hair: '#f4f4f8', hairD: '#d4d6e2', glass: '#14141c', teeth: '#ffffff', mouth: '#8c3a36',
  tweed: '#8d6a46', tweedD: '#765638', tweedL: '#a98258', shirt: '#f4f1e6', tie: '#c0342c', pants: '#46465a', shoe: '#16161e',
  cover: '#ee5a1c', coverD: '#c4430f', flame: '#ffd21e', flameD: '#ff9a1a', page: '#f6efd8', pageD: '#dcd0aa',
  slate: '#2b3263', slateD: '#222850', slateL: '#3a4380', curb: '#4a5490',
  cream: '#c9b88a', creamD: '#a8966a', ink: '#2a1e22', glassT: '#8fb8d8',
};

/** Ray Bradbury, facing +x. Body: legs+torso (feet y=0). */
function bodyVox() {
  const v = new Vox();
  v.box(-2, 0, -3, 3, 1, -1, C.shoe); v.box(-2, 0, 1, 3, 1, 3, C.shoe);                 // shoes
  v.box(-1, 2, -3, 1, 10, -1, C.pants); v.box(-1, 2, 1, 1, 10, 3, C.pants);               // legs
  v.box(-1, 9, -3, 1, 10, 3, C.pants);
  for (let x = -4; x <= 4; x++) for (let y = 11; y <= 24; y++) for (let z = -4; z <= 4; z++) {
    const belly = y <= 16, chest = y > 16;
    if (belly && x > 4) continue; if (chest && x > 3) continue; if (!belly && x < -4) continue;
    if (y === 11 && (Math.abs(z) === 4 || x === -4 || x === 4)) continue;
    const h = hash3(x, y, z); v.set(x, y, z, h > 0.8 ? C.tweedL : h < 0.22 ? C.tweedD : C.tweed); }
  v.box(3, 17, -1, 3, 23, 1, C.shirt); v.box(4, 12, -1, 4, 16, 1, C.shirt);               // shirt V at the front
  v.box(3, 17, 0, 4, 22, 0, C.tie); v.box(4, 12, 0, 4, 16, 0, C.tie);                      // tie
  v.set(3, 23, 0, C.shirt); v.box(-1, 24, -3, 2, 24, 3, C.tweedD);                         // collar line
  v.set(3, 22, 3, C.shirt); v.set(4, 22, 3, C.shirt);                                       // pocket square
  return v;
}
/** Head, local origin at the neck centre; face on +x. */
function headVox() {
  const v = new Vox();
  for (let x = -3; x <= 3; x++) for (let y = 0; y <= 8; y++) for (let z = -3; z <= 3; z++) {
    if ((Math.abs(x) === 3 && Math.abs(z) === 3) || (y === 0 && (Math.abs(x) === 3 || Math.abs(z) === 3)) || (y === 8 && Math.abs(x) === 3 && Math.abs(z) >= 2)) continue;
    v.set(x, y, z, C.skin); }
  // white swept-back hair: crown, sides, back; receding hairline on the face plane
  for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) { if (v.has(x, 8, z)) v.set(x, 8, z, C.hair); if (v.has(x, 7, z) && (x <= 1 || Math.abs(z) === 3 || (x === 2 && Math.abs(z) >= 2))) v.set(x, 7, z, (x + z) & 1 ? C.hair : C.hairD); }
  for (let y = 2; y <= 8; y++) for (let x = -3; x <= 0; x++) for (const z of [-3, 3]) if (v.has(x, y, z) && !(y < 5 && x >= -1)) v.set(x, y, z, C.hair);
  for (let y = 1; y <= 8; y++) for (let z = -3; z <= 3; z++) if (v.has(-3, y, z)) v.set(-3, y, z, y > 1 ? C.hair : C.skin);
  for (let z = -2; z <= 2; z++) { v.set(3, 8, z, C.hair); v.set(3, 7, z, Math.abs(z) === 2 ? C.hair : C.skin); } // forehead
  v.box(-2, 9, -2, 1, 9, 2, C.hair); v.box(-2, 10, -1, 0, 10, 1, C.hairD); v.set(1, 9, 0, C.hairD);                  // swept tuft
  v.box(0, -1, -1, 1, 0, 1, C.skin);                                                                                      // neck
  // thick round glasses (frames stand off the face by one voxel)
  for (const zc of [-2, 2]) { for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) if (dy || dz) v.set(4, 4 + dy, zc + dz, C.glass); v.set(3, 4, zc, C.glass); }
  v.set(4, 4, 0, C.glass); v.set(3, 4, 0, C.glass);
  for (let x = -1; x <= 3; x++) for (const z of [-3, 3]) v.set(x, 4, z, C.glass);                                          // temples
  v.set(4, 6, -3, C.hair); v.set(4, 6, -2, C.hair); v.set(4, 6, -1, C.hair); v.set(4, 6, 1, C.hair); v.set(4, 6, 2, C.hair); v.set(4, 6, 3, C.hair); // bushy brows
  v.set(4, 3, 0, C.skinD); v.set(4, 2, 0, C.skinD); v.set(3, 3, 0, C.skinD);                                            // nose
  v.set(3, 1, -2, C.mouth); v.set(3, 1, 2, C.mouth); v.box(3, 1, -1, 3, 1, 1, C.teeth); v.set(3, 2, -3, C.skinD); v.set(3, 2, 3, C.skinD); // wide grin
  v.set(3, 2, -2, C.skinD); v.set(3, 2, 2, C.skinD);
  v.box(-1, 3, -4, 0, 4, -4, C.skinD); v.box(-1, 3, 4, 0, 4, 4, C.skinD);                                                // ears
  return v;
}
function armVox() { const v = new Vox(); v.box(-1, -8, -1, 1, 0, 1, C.tweed); v.box(-1, -9, -1, 1, -9, 1, C.shirt); v.box(-1, -12, -1, 1, -10, 1, C.skin); v.set(0, -8, 1, C.tweedD); v.set(1, -4, 1, C.tweedD); return v; }
/** The orange novel with a flame emblem (cover faces +z). 8 wide x 11 tall x 2 thick. */
function novelVox() {
  const v = new Vox(); v.box(0, 0, 1, 7, 10, 1, C.cover); v.box(0, 0, 0, 7, 10, 0, C.page); v.box(0, 0, -1, 7, 10, -1, C.coverD);
  v.box(0, 0, 1, 0, 10, 1, C.coverD);
  v.box(1, 9, 1, 6, 9, 1, C.flame); v.box(2, 9, 1, 5, 9, 1, C.cover);                       // clear title strip (no text)
  v.box(1, 8, 1, 6, 8, 1, C.coverD);
  const F = ['...ff...', '..ffff..', '..fyyf..', '.ffyyff.', '.ffyyyf.', 'ffyyyyff', 'ffyyyyff', '.ffyyyf.', '..ffff..'];                  // flame icon
  F.forEach((row, ri) => { for (let ci = 0; ci < 8; ci++) { const c = row[ci]; if (c !== '.') v.set(ci, 7 - ri, 1, c === 'y' ? C.flame : C.flameD); } });
  v.box(1, 0, 1, 6, 0, 1, C.coverD);
  return v;
}
function bookVox(cover, w = 8) { const v = new Vox(); v.box(0, 0, 0, w - 1, 0, 4, cover); v.box(0, 2, 0, w - 1, 2, 4, cover); v.box(1, 1, 0, w - 1, 1, 4, C.page); v.box(0, 1, 0, 0, 1, 4, cover); v.box(1, 1, 1, w - 2, 1, 3, C.pageD); return v; }
const BOOKCOL = ['#a8322c', '#2f7a4a', '#2c4aa0', '#d49a1c', '#6a3f24', '#7b2a6a', '#1f7f86', '#c4521c', '#4a5a6a', '#8a1f3a'];
/** Layered pyre of books (log-cabin stacking) around the origin. */
function pyreVox() {
  const v = new Vox(); let n = 0;
  for (let l = 0; l < 4; l++) {
    const along = l % 2 === 0; const rows = l < 2 ? 3 : 2; const gaps = [-5, 0, 5];
    for (let r = 0; r < rows; r++) { const off = l < 2 ? gaps[r] : (r === 0 ? -3 : 3);
      for (let k = 0; k < 2; k++) { const col = BOOKCOL[(n++ * 3 + l) % BOOKCOL.length]; const b = bookVox(col, 8); const jx = Math.round((hash3(l, r, k) - 0.5) * 2), jz = Math.round((hash3(r, k, l) - 0.5) * 1.4);
        const px = along ? -8 + k * 8 + jx : off - 2 + jz, pz = along ? off - 2 + jz : -8 + k * 8 + jx;
        if (along) v.add(b, px, l * 3, pz); else { const rb = new Vox(); for (const q of b.m.values()) rb.set(q.z, q.y, q.x, q.hex); v.add(rb, px + 0, l * 3, pz); } } } }
  return v;
}
function houseVox(w, h, d, wall, roof, seed) {
  const v = new Vox(); v.box(0, 0, 0, w - 1, h - 1, d - 1, wall);
  const r = Math.ceil(w / 2); for (let i = 0; i < r + 1; i++) v.box(i - 1, h + i, -1, w - i, h + i, d, roof);
  for (let x = 2; x < w - 2; x += 4) for (let y = 3; y < h - 2; y += 5) { const lit = hash3(x, y, seed) > 0.35; v.box(x, y, d, x + 1, y + 2, d, lit ? '#ffd27a' : '#3a4688', lit); }
  v.box(Math.floor(w / 2) - 1, 0, d, Math.floor(w / 2), 4, d, '#3a2418');
  return v;
}
function lampVox() { const v = new Vox(); v.box(0, 0, 0, 0, 22, 0, '#2a2f4a'); v.box(-1, 0, -1, 1, 1, 1, '#2a2f4a'); v.box(-1, 23, -1, 1, 25, 1, '#ffe7a0', true); v.box(-2, 26, -2, 2, 26, 2, '#2a2f4a'); return v; }
function plaqueVox(len) { // thermometer backboard + tick marks. tube spans y=TUBE0..TUBE0+len
  const v = new Vox(); const T0 = 14;
  v.box(-5, 0, -4, 5, T0 + len + 6, -3, C.cream); v.box(-5, 0, -4, 5, 0, -3, C.creamD); v.box(-5, T0 + len + 6, -4, 5, T0 + len + 6, -3, C.creamD);
  v.box(-5, 0, -4, -5, T0 + len + 6, -3, C.creamD); v.box(5, 0, -4, 5, T0 + len + 6, -3, C.creamD);
  for (let i = 0; i <= 10; i++) { const y = T0 + Math.round(i * len / 10); const major = i % 5 === 0; v.box(3, y, -2, major ? 4 : 3, y, -2, C.ink); v.box(-3, y, -2, major ? -4 : -3, y, -2, C.ink); }
  v.set(-4, T0 + len + 3, -2, '#d83a2e'); v.set(-4, 3, -2, '#d83a2e');
  return v;
}
const TUBE0 = 14, TUBE_LEN = 34;
const glassTubeVox = (len) => { const v = new Vox(); v.box(-2, 0, -2, 2, len + 2, 2, C.glassT); return v; };
const bulbVox = () => { const v = new Vox(); for (let x = -5; x <= 5; x++) for (let y = -5; y <= 5; y++) for (let z = -5; z <= 5; z++) if (x * x + y * y + z * z <= 28) v.set(x, y, z, '#ff3c2c'); return v; };
const bulbGlassVox = () => { const v = new Vox(); for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) for (let z = -6; z <= 6; z++) { const d = x * x + y * y + z * z; if (d <= 41 && d > 28) v.set(x, y, z, C.glassT); } return v; };

const glowTex = () => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 2.0; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; return t; };
const FIRE = ['#fff4a8', '#ffd02a', '#ff8e1c', '#f0541a', '#c8321a'].map((c) => new THREE.Color(c));
const fireColor = (a, out) => { const p = clamp01(a) * (FIRE.length - 1); const i = Math.min(FIRE.length - 2, Math.floor(p)); return out.copy(FIRE[i]).lerp(FIRE[i + 1], p - i); };

export function createScene({ canvas, W, H, from = 0, to = 451, lite = false }) {
  to = Math.round(to); from = Math.min(Math.round(from), to);
  const span = Math.max(1, to - from);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(); const aspect = W / H; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.28; pmrem.dispose(); disposables.push(envTex);
  const gTex = glowTex(); disposables.push(gTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }); disposables.push(solidMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const obj = (vox, opts = {}, mats = { solid: solidMat, glow: glowMat }) => toObject(vox, { jitter: 0.045, ...opts }, mats);

  // ---------- sky (screen-aligned) with stars ----------
  const VW = 78; const VH = VW / aspect;
  const bg = new THREE.Group(); scene.add(bg);
  const skyTex = (() => { const hgt = 256, d = new Uint8Array(hgt * 4); const stops = [[0, '#070a2a'], [0.45, '#10186a'], [0.7, '#2a2a96'], [0.88, '#5a3a9a'], [1, '#a04a7a']];
    for (let i = 0; i < hgt; i++) { const u = 1 - i / (hgt - 1); let a = stops[0], b = stops.at(-1); for (let s = 0; s < stops.length - 1; s++) if (u >= stops[s][0] && u <= stops[s + 1][0]) { a = stops[s]; b = stops[s + 1]; }
      const k = (u - a[0]) / (b[0] - a[0] || 1); const c = new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), k); d[i * 4] = Math.round(c.r * 255); d[i * 4 + 1] = Math.round(c.g * 255); d[i * 4 + 2] = Math.round(c.b * 255); d[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(d, 1, hgt); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; return t; })(); disposables.push(skyTex);
  const skyMesh = new THREE.Mesh(new THREE.PlaneGeometry(520, 420), new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false, depthWrite: false })); skyMesh.position.set(0, 40, -170); bg.add(skyMesh); disposables.push(skyMesh.geometry, skyMesh.material);
  { const sv = new Vox(); for (let i = 0; i < 80; i++) { const x = Math.round((hash3(i, 1, 1) - 0.5) * 200), y = Math.round(18 + hash3(i, 2, 2) * 100); const c = i % 5 === 0 ? '#ffe9a8' : '#cfd6ff'; sv.set(x, y, 0, c, true); if (i % 7 === 0) { sv.set(x + 1, y, 0, c, true); sv.set(x - 1, y, 0, c, true); sv.set(x, y + 1, 0, c, true); sv.set(x, y - 1, 0, c, true); } }
    const so = toObject(sv, { jitter: 0, castShadow: false }); so.position.set(0, 0, -150); so.scale.setScalar(0.8); bg.add(so); }
  // moon
  { const mv = new Vox(); for (let x = -5; x <= 5; x++) for (let y = -5; y <= 5; y++) { const d = x * x + y * y; if (d <= 27 && !((x + 2) ** 2 + (y - 1) ** 2 <= 17)) mv.set(x, y, 0, '#fff4c8', true); } const mo = toObject(mv, { jitter: 0, castShadow: false }); mo.position.set(-27, 75, -140); mo.scale.setScalar(0.9); bg.add(mo); }

  // ---------- street: slab, curb, houses, lamp ----------
  const world = new THREE.Group(); scene.add(world);
  { const v = new Vox(); const X0 = -60, X1 = 60, Z0 = -34, Z1 = 44;
    for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) { const h = hash3(x, z, 9); let c = h > 0.88 ? C.slateL : h < 0.14 ? C.slateD : C.slate; if (z < -18) c = (x + z) % 2 ? '#3d7a46' : '#368041'; if (z >= -18 && z < -15) c = C.curb; v.set(x, -1, z, c); v.set(x, -2, z, C.slateD); }
    const g = obj(v, { jitter: 0.03, castShadow: false }); g.traverse((o) => { if (o.isMesh) o.receiveShadow = true; }); world.add(g); }
  const houses = [[-62, 0, '#46508a', '#5a2a3a', 1], [-38, 0, '#7a5a4a', '#32285a', 2], [-12, 0, '#4a627e', '#4a2a30', 3], [14, 0, '#6e5e4a', '#262f52', 4], [40, 0, '#5a4e86', '#5a3430', 5]];
  houses.forEach(([x, , wall, roof, sd]) => { const w = 22 + (sd % 2) * 4, h = 14 + (sd % 3) * 3; const o = obj(houseVox(w, h, 12, wall, roof, sd), { castShadow: false }); o.position.set(x, 0, -34); world.add(o); });
  { const lp = obj(lampVox(), {}); lp.position.set(33, 0, -12); world.add(lp);
    const hl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: gTex, color: '#ffd27a', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); hl.scale.set(30, 30, 1); hl.position.set(33, 26, -10); world.add(hl); disposables.push(hl.geometry, hl.material); }

  // ---------- Bradbury ----------
  const BX = -22, BZ = 6;
  const brad = new THREE.Group(); brad.position.set(BX, 0, BZ); brad.rotation.y = -0.5; brad.scale.setScalar(1.28); world.add(brad);
  const body = obj(bodyVox()); brad.add(body);
  const head = obj(headVox()); head.position.set(0, 25, 0); brad.add(head);
  const armN = obj(armVox()); armN.position.set(0, 23, 5); brad.add(armN);
  const armF = obj(armVox()); armF.position.set(0, 23, -5); brad.add(armF);
  const novel = obj(novelVox(), { jitter: 0.02 }); novel.position.set(7, 18, 6.2); brad.add(novel);

  // ---------- pyre ----------
  const PX = 0, PZ = 4; const pyre = obj(pyreVox(), { jitter: 0.05 }); pyre.position.set(PX, 0, PZ); pyre.rotation.y = 0.12; world.add(pyre);
  const PTOP = 12;
  // ---------- thermometer ----------
  const TX = 26, TZ = 2; const thermo = new THREE.Group(); thermo.position.set(TX, 0, TZ); world.add(thermo);
  const plaque = obj(plaqueVox(TUBE_LEN)); thermo.add(plaque);
  const glassMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0, transparent: true, opacity: 0.2, depthWrite: false }); disposables.push(glassMat);
  const tube = obj(glassTubeVox(TUBE_LEN), { jitter: 0, castShadow: false }, { solid: glassMat, glow: glowMat }); tube.position.set(0, TUBE0 - 1, 0); tube.renderOrder = 3; thermo.add(tube);
  const bulbY = TUBE0 - 5;
  const bulb = obj(bulbVox(), { jitter: 0.02 }); bulb.position.set(0, bulbY, 0); thermo.add(bulb);
  const bulbG = obj(bulbGlassVox(), { jitter: 0, castShadow: false }, { solid: glassMat, glow: glowMat }); bulbG.position.set(0, bulbY, 0); bulbG.renderOrder = 3; thermo.add(bulbG);
  const merMat = new THREE.MeshBasicMaterial({ color: '#e8200e', toneMapped: false }); disposables.push(merMat);
  const merGeo = new THREE.BoxGeometry(3, 1, 3); merGeo.translate(0, 0.5, 0); disposables.push(merGeo);
  const mercury = new THREE.Mesh(merGeo, merMat); mercury.position.set(0, bulbY, 0); thermo.add(mercury);
  const merTop = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 3.2), new THREE.MeshBasicMaterial({ color: '#ffb0a0', toneMapped: false })); thermo.add(merTop); disposables.push(merTop.geometry, merTop.material);

  // ---------- fire: instanced glowing cubes (pure function of time) ----------
  const NF = lite ? 150 : 240; const box = new THREE.BoxGeometry(1, 1, 1); disposables.push(box);
  const fireMat = new THREE.MeshBasicMaterial({ toneMapped: false }); disposables.push(fireMat);
  const fire = new THREE.InstancedMesh(box, fireMat, NF); fire.frustumCulled = false; fire.setColorAt(0, new THREE.Color('#fff')); world.add(fire);
  const NE = lite ? 24 : 44; const embers = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ toneMapped: false }), NE); embers.frustumCulled = false; embers.setColorAt(0, new THREE.Color('#fff')); world.add(embers); disposables.push(embers.material);
  const NP = 16; const pageMat = new THREE.MeshBasicMaterial({ toneMapped: false }); disposables.push(pageMat);
  const pages = new THREE.InstancedMesh(box, pageMat, NP); pages.frustumCulled = false; pages.setColorAt(0, new THREE.Color('#fff')); world.add(pages);
  const mkGlow = (col) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: gTex, color: col, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); disposables.push(m.geometry, m.material); return m; };
  const halo = mkGlow('#ff8a2a'); halo.position.set(PX, PTOP + 6, PZ - 6); world.add(halo);
  const halo2 = mkGlow('#ffc860'); halo2.position.set(PX - 2, PTOP + 2, PZ + 12); world.add(halo2);
  const floorGlow = mkGlow('#ff7a1a'); floorGlow.rotation.x = -Math.PI / 2; floorGlow.position.set(PX, 0.15, PZ); world.add(floorGlow);
  const merGlow = mkGlow('#ff5a3a'); merGlow.position.set(TX, bulbY, TZ - 4.5); world.add(merGlow);

  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight('#8a9cff', '#2a2a4a', 0.75));
  const key = new THREE.DirectionalLight('#b4c4ff', 1.5); key.position.set(-50, 90, 60); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -30, near: 1, far: 400 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.06; key.shadow.radius = 3; scene.add(key); key.target.position.set(0, 0, 0); scene.add(key.target);
  const fl = new THREE.PointLight('#ff8a30', 0, 90, 1.2); fl.position.set(PX, PTOP + 6, PZ + 10); scene.add(fl);
  const fl2 = new THREE.PointLight('#ff7a2a', 0, 60, 1.4); fl2.position.set(PX - 4, 6, PZ + 14); scene.add(fl2);

  // ---------- camera ----------
  const hh = VH / 2; const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.06, 0.34, 1).normalize(); const target = new THREE.Vector3(0, 24, 0);
  const place = (t) => { const k = smooth(seg(t, 0, TL.D)); target.set(2.0 + 0.8 * k, 24.5 - 0.5 * k, 0); cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 1.06 + 0.03 * k; cam.updateProjectionMatrix(); };
  place(0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.5, thickness: 2, scale: 1.2, samples: 12 }); gt.blendIntensity = 0.55; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  // ---------- per-frame ----------
  const d = new THREE.Object3D(); const col = new THREE.Color(); const c1 = TL.c1;
  const T_PAGES0 = c1 - 0.9;
  function update(t) {
    place(t);
    const e = easeOutCubic(seg(t, TL.c0, c1)); const done = t >= c1;
    const count = done ? to : from + Math.floor(span * e + 1e-9);   // never overshoots; lands exactly on the guess
    const f = clamp01(done ? 1 : (from + span * e - from) / span);
    const ts = t - c1; const flare = ts > 0 ? Math.exp(-ts * 4.5) : 0;                          // whoomph on landing
    const heat = 0.1 + 0.9 * f;                                                                  // 0.1 = glowing embers
    const flick = 0.86 + 0.14 * Math.sin(t * 31) * Math.sin(t * 17.3 + 1);

    // thermometer
    const lev = (TUBE_LEN + 2) * f; mercury.scale.set(1, lev + 5, 1); merTop.position.set(0, bulbY + lev + 5.2, 0);
    merGlow.material.opacity = 0.1 + 0.4 * f + 0.4 * flare; merGlow.scale.setScalar(20 + 10 * flare);
    merMat.color.set('#e8200e').lerp(col.set('#ff9a70'), flare * 0.35);

    // bonfire
    const act = Math.min(1, heat * 1.08) ** 0.9;
    const R = 4 + 5.5 * heat, Hh = 8 + 34 * heat + 14 * flare;
    for (let i = 0; i < NF; i++) {
      const life = 0.5 + 0.4 * hash3(i, 1, 1); const ph = hash3(i, 2, 2) * life; const u = (t + ph) / life; const k = Math.floor(u); const age = u - k;
      const on = i / NF < act; const rx = (hash3(i, k, 3) - 0.5) * 2, rz = (hash3(i, k, 4) - 0.5) * 2; const rr = Math.min(1, Math.hypot(rx, rz));
      const rise = Hh * (0.35 + 0.65 * (1 - rr * rr)) * (0.55 + 0.45 * hash3(i, k, 5));
      const sz = (1.2 + 1.9 * hash3(i, k, 6)) * (0.6 + 0.6 * heat + 0.35 * flare) * (1 - age) ** 0.9 * (on ? 1 : 0);
      d.position.set(PX + rx * R * (1 - 0.75 * age) + Math.sin(age * 7 + i) * 1.6 * age, PTOP - 1 + age * rise + 1.0, PZ + rz * R * 0.9 * (1 - 0.75 * age));
      const sy = Math.max(0, sz); d.scale.set(sy, sy * (1.5 + 0.8 * age), sy); d.rotation.set(0, i, 0); d.updateMatrix(); fire.setMatrixAt(i, d.matrix);
      fireColor(0.14 + age * 0.76 + rr * 0.2 - 0.1 * flare, col); fire.setColorAt(i, col);
    }
    fire.instanceMatrix.needsUpdate = true; fire.instanceColor.needsUpdate = true;
    // rising sparks
    for (let i = 0; i < NE; i++) {
      const life = 0.9 + 0.9 * hash3(i, 7, 1); const u = (t + hash3(i, 8, 1) * life) / life; const k = Math.floor(u); const age = u - k;
      const on = (i / NE) < clamp01((heat - 0.3) * 1.5 + flare); const x0 = (hash3(i, k, 9) - 0.5) * 2 * R;
      d.position.set(PX + x0 + Math.sin(age * 5 + i * 2) * 4 * age + age * 3, PTOP + 2 + age * (24 + 20 * heat + 14 * flare) * (0.5 + 0.5 * hash3(i, k, 10)), PZ + (hash3(i, k, 11) - 0.5) * R);
      d.scale.setScalar(on ? 0.75 * (1 - age) + 0.1 : 0); d.rotation.set(0, 0, 0); d.updateMatrix(); embers.setMatrixAt(i, d.matrix);
      col.set('#ffe08a').lerp(col.set('#ff7a2a'), age); col.set('#ffe08a').lerp(new THREE.Color('#ff7a2a'), age); embers.setColorAt(i, col);
    }
    embers.instanceMatrix.needsUpdate = true; embers.instanceColor.needsUpdate = true;
    // loose pages caught by the updraft: ignite and char
    for (let j = 0; j < NP; j++) {
      const t0 = j < 5 ? T_PAGES0 + j * 0.2 : c1 - 0.04 + (j - 5) * 0.045; const age = (t - t0) / 1.25;
      if (age <= 0 || age >= 1 || (j < 5 && heat < 0.4)) { d.scale.setScalar(0); d.updateMatrix(); pages.setMatrixAt(j, d.matrix); continue; }
      const h1 = hash3(j, 1, 7), h2 = hash3(j, 2, 7), h3 = hash3(j, 3, 7);
      const burn = clamp01((age - 0.1) / 0.75); const sh = 1 - Math.max(0, (burn - 0.82) / 0.18);
      d.position.set(PX + (h1 - 0.5) * 8 + Math.sin(age * 5 + j) * 5 * age + (h2 - 0.3) * 14 * age, PTOP + 2 + 46 * easeOutCubic(age) * (0.7 + 0.3 * h3), PZ + (h2 - 0.5) * 8 + 6 * age);
      d.rotation.set(age * (5 + 4 * h1) + j, age * 6 * h2, age * 4 * (h3 - 0.5)); d.scale.set(5 * sh, 0.45, 6.5 * sh); d.updateMatrix(); pages.setMatrixAt(j, d.matrix);
      if (burn < 0.35) col.set(C.page).lerp(new THREE.Color('#ffb14a'), burn / 0.35); else if (burn < 0.7) col.set('#ffb14a').lerp(new THREE.Color('#d8401c'), (burn - 0.35) / 0.35); else col.set('#d8401c').lerp(new THREE.Color('#1a1214'), (burn - 0.7) / 0.3);
      pages.setColorAt(j, col);
    }
    pages.instanceMatrix.needsUpdate = true; pages.instanceColor.needsUpdate = true;
    // glows + lights
    const gl = (0.15 + 0.85 * heat) * flick + 0.6 * flare;
    halo.material.opacity = 0.55 * gl; halo.scale.setScalar(34 + 36 * heat + 20 * flare);
    halo2.material.opacity = 0.2 * gl; halo2.scale.setScalar(20 + 14 * heat);
    floorGlow.material.opacity = 0.5 * gl; floorGlow.scale.setScalar(50 + 30 * heat);
    fl.intensity = (30 + 900 * heat * heat) * flick * (1 + 0.6 * flare); fl2.intensity = (10 + 300 * heat * heat) * flick * (1 + 0.5 * flare);

    // Bradbury: reads his book, nods along with the rising heat, then hoists it with a hop when the temperature lands
    const hop = ts > 0 ? Math.max(0, Math.sin(Math.min(1, ts / 0.34) * Math.PI)) * 3.2 : 0; const cheer = ts > 0 ? smooth(seg(ts, 0, 0.18)) * (1 - 0.35 * seg(ts, 0.6, 0.9)) : 0;
    brad.position.set(BX, hop * 1.28, BZ); brad.rotation.y = -0.5 + 0.06 * Math.sin(t * 2.2);
    head.rotation.set(0, -0.1 - 0.2 * f + 0.1 * Math.sin(t * 5) * (1 - cheer), 0.04 * Math.sin(t * 4.1) - 0.06 * cheer);
    head.position.y = 25 + 0.35 * Math.abs(Math.sin(t * 6)) * (done ? 0.3 : f);
    armN.rotation.set(0, 0, 1.25 + 0.25 * cheer + 0.04 * Math.sin(t * 3)); armF.rotation.set(0, 0, 0.1 + 0.9 * cheer + 0.06 * Math.sin(t * 2.7));
    novel.position.set(7.4 + 0.3 * cheer, 18.5 + 5.5 * cheer + 0.2 * Math.sin(t * 3), 6.2); novel.rotation.set(0, 0, -0.05 - 0.1 * cheer);
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); o.material?.dispose?.(); } }); disposables.forEach((x) => x.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
