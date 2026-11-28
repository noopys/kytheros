// Nov 25 (Kytheros Day 16) answer animation: "Sunrise on the Reaping".
// A voxel Katniss-style tribute (braid, dark jacket, quiver) looses arrows across the arena at a golden Cornucopia; every
// count tick a gold coin tumbles out of the horn onto a growing heap while the sun rises behind the pines and a glowing
// Mockingjay pin hangs in the sky. At the end she raises the bow and the three-finger salute. The heap only ever grows up to
// the player's number, so nothing hints at the real answer. Count runs UP from 0.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Vox, toObject, hash3, rng } from './voxel.js';

export const UNIT = 'MILLION $';
const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const lerp = (a, b, k) => a + (b - a) * k;
const outBack = (k) => { const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * (k - 1) ** 3 + c1 * (k - 1) ** 2; };
// timeline (seconds): 3.6 s including fade in/out; count 0.12 -> 2.75 s, then the salute + hold
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.75, outStart: 3.32 };

const C = {
  skin: '#d9a074', skinD: '#b9805a', cheek: '#e0836a', hair: '#3a2416', hairD: '#26160c', hairL: '#5a3a22', eye: '#1c1218', brow: '#2a1a10',
  jk: '#38413a', jkD: '#262d28', jkL: '#4a5648', pants: '#3a3630', pantsD: '#2a2722', boot: '#2a1d16', bootL: '#43301f', belt: '#6a4524', strap: '#8a5a2e',
  quiver: '#7a4726', quiverD: '#5a3218', fletch: '#f4ecd6', fletchR: '#d8322c', ribbon: '#e8403a',
  bow: '#7a4a24', bowL: '#a8703c', string: '#f4ecd6', shaft: '#d8b27a', tip: '#cfd6e6',
  gold: '#ffc21a', goldL: '#ffe27a', goldD: '#c98a0e', goldDD: '#8a5a08', inner: '#2a170c', apple: '#d8322c', bread: '#d89a4a',
  grass: '#4b8a3a', grassD: '#3a6e30', grassL: '#6aa84a', dirt: '#7a5a38', dirtD: '#5e4228', rock: '#7d8296', rockD: '#5b6074',
  pineA: '#1f4a3a', pineB: '#2a6048', pineC: '#17382e', pinD: '#0f2a22',
};

// ---------------------------------------------------------------- models (1 voxel = 1 unit, scenes scale the groups)
function tributeBody() {
  const b = new Vox();
  for (const s of [-1, 1]) {   // boots + trousers
    b.box(3 * s - 2, 0, -2, 3 * s + 2, 3, 4, (x, y) => (y === 3 ? C.bootL : C.boot));
    b.box(3 * s - 2, 4, -2, 3 * s + 2, 11, 2, (x, y) => (y % 4 === 0 ? C.pantsD : C.pants));
  }
  // jacket (dark hunting jacket) + belt
  b.box(-6, 12, -3, 6, 25, 3, (x, y, z) => (y === 12 || Math.abs(x) === 6 || z === -3 ? C.jkD : y === 25 ? C.jkL : C.jk));
  b.box(-7, 22, -3, 7, 25, 3, C.jk); b.box(-6, 25, -3, 6, 25, 3, C.jkL);
  b.box(-6, 14, -3, 6, 15, 3, C.belt); b.set(0, 14, 4, C.goldD); b.set(0, 15, 4, C.goldD);
  for (let y = 16; y <= 24; y++) b.set(0, y, 4, C.jkD);                      // zipper line
  b.box(-5, 18, 4, -3, 19, 4, C.jkD); b.box(3, 18, 4, 5, 19, 4, C.jkD);       // pockets
  b.box(-2, 26, -2, 2, 28, 2, C.skin);                                        // neck
  b.box(-3, 25, 3, 3, 26, 4, C.jkL);                                          // collar
  // quiver on the back with arrows
  b.box(-3, 12, -7, 3, 27, -4, (x, y, z) => (y % 5 === 0 ? C.quiverD : C.quiver));
  b.box(-5, 20, -4, 5, 21, 3, C.strap);                                       // strap
  for (let i = -2; i <= 2; i++) { b.box(i, 28, -6, i, 31, -6, C.shaft); b.set(i, 32, -6, i % 2 ? C.fletch : C.fletchR); b.set(i, 33, -6, i % 2 ? C.fletchR : C.fletch); }
  // braid over the shoulder
  b.box(-7, 10, 4, -6, 22, 4, (x, y) => (y % 3 === 0 ? C.hairD : C.hair)); b.box(-7, 8, 4, -6, 9, 4, C.hair); b.set(-7, 7, 4, C.ribbon); b.set(-6, 7, 4, C.ribbon);
  const arm = () => {
    const up = new Vox(), fo = new Vox();
    up.box(-2, -8, -2, 2, 0, 2, (x, y) => (y === -8 ? C.jkD : C.jk));
    fo.box(-2, -8, -2, 2, 0, 2, (x, y) => (y === -8 ? C.jkD : C.jk)); fo.box(-2, -9, -2, 2, -9, 2, C.jkL);
    fo.box(-2, -12, -2, 2, -10, 2, C.skin); fo.box(-1, -13, -1, 1, -13, 1, C.skinD);
    return { up, fo };
  };
  return { body: b, armL: arm(), armR: arm(), pivotL: [8.5, 23, 0], pivotR: [-8.5, 23, 0], elbow: -8, headY: 27 };
}
function tributeHead() {
  const v = new Vox();
  v.box(-5, 0, -4, 5, 10, 4, C.skin);
  for (let y = 0; y <= 10; y++) for (const x of [-5, 5]) v.set(x, y, 4, C.skinD);
  for (const s of [-1, 1]) { v.set(4 * s, 3, 4, C.cheek); v.set(3 * s, 3, 4, C.cheek); v.set(4 * s, 2, 4, C.cheek); }
  v.box(0, 3, 5, 0, 5, 5, C.skinD); v.set(0, 3, 6, C.cheek);                  // nose
  for (const s of [-1, 1]) {                                                  // determined eyes, strong brows
    const ex = 3 * s; v.box(ex - 1, 6, 4, ex + 1, 6, 4, '#f6f2e8'); v.box(ex, 6, 4, ex, 7, 4, C.eye); v.set(ex + s, 6, 4, C.eye); v.set(ex - s, 6, 4, '#f6f2e8');
    v.box(ex - 2, 9, 4, ex + 2, 9, 4, C.brow); v.set(ex - 2 * s, 8, 4, C.brow);
  }
  v.box(-1, 1, 4, 1, 1, 4, '#a85a4a');                                        // set mouth
  // dark hair: swept up, part, back + a plait started at the nape
  const H = (x, y, z, c) => { if (v.has(x, y, z)) return; v.set(x, y, z, c); };
  for (let x = -7; x <= 7; x++) for (let y = 3; y <= 15; y++) for (let z = -8; z <= 5; z++) {
    const r = (x / 6.6) ** 2 + ((y - 7.2) / 8.0) ** 2 + ((z + 1.6) / 6.6) ** 2; if (r > 1) continue;
    if (z >= 4 && y < 10) continue; if (z >= 4 && y === 10 && Math.abs(x) < 5 && hash3(x, y, 3) < 0.45) continue;
    const q = hash3(x + 9, y, z); H(x, y, z, q < 0.2 ? C.hairD : q < 0.32 ? C.hairL : C.hair);
  }
  for (const s of [-1, 1]) for (let y = 3; y <= 7; y++) { v.set(5 * s, y, -2, C.hair); v.set(5 * s, y, -3, C.hairD); }   // sideburn
  v.box(-3, -2, -6, 3, 3, -4, C.hair); v.box(-2, -4, -6, 2, -3, -5, C.hairD);
  return v;
}
function bowModel() {              // local frame: grip at origin, vertical along z, limbs curve toward +y (the archer)
  const v = new Vox();
  for (let z = -15; z <= 15; z++) { const k = Math.abs(z) / 15; const y = Math.round(5.2 * k * k + (k > 0.8 ? 1.4 * (k - 0.8) / 0.2 : 0)); v.box(-1, y, z, 0, y + 1, z, (a, b, c) => (Math.abs(z) < 3 ? C.belt : (Math.abs(z) % 6 < 3 ? C.bow : C.bowL))); }
  v.box(-1, 0, -2, 0, 1, 2, C.belt);
  return v;
}
function arrowModel() {            // along +x, centre at 0
  const v = new Vox();
  v.box(-8, 0, 0, 7, 0, 0, C.shaft); v.box(8, 0, 0, 10, 0, 0, C.tip); v.set(9, 1, 0, C.tip); v.set(9, -1, 0, C.tip);
  for (let i = 0; i < 4; i++) { v.set(-8 + i, 1, 0, i % 2 ? C.fletch : C.fletchR); v.set(-8 + i, -1, 0, i % 2 ? C.fletchR : C.fletch); v.set(-8 + i, 0, 1, C.fletch); v.set(-8 + i, 0, -1, C.fletch); }
  return v;
}
// the Cornucopia: a golden woven horn lying on its side, wide mouth facing the archer (-x), tip curling up and back
const HORN = (() => {
  const P0 = [0, 0, 0], P1 = [14, -1, -3], P2 = [28, 6, -4], P3 = [33, 21, -2];
  const bez = (t) => P0.map((_, i) => (1 - t) ** 3 * P0[i] + 3 * (1 - t) ** 2 * t * P1[i] + 3 * (1 - t) * t * t * P2[i] + t ** 3 * P3[i]);
  const n = 90; const pts = []; for (let i = 0; i <= n; i++) pts.push(bez(i / n));
  const rad = (s) => 8.2 * (1 - s) ** 1.15 + 1.6 * (1 - (1 - s) ** 3) * 0 + 1.3;
  return { pts, n, rad, bez };
})();
function horn() {
  const v = new Vox(); const { pts, n, rad } = HORN;
  for (let x = -4; x <= 42; x++) for (let y = -12; y <= 32; y++) for (let z = -14; z <= 10; z++) {
    let best = 1e9, bi = 0; for (let i = 0; i <= n; i += 1) { const p = pts[i]; const d = (p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2; if (d < best) { best = d; bi = i; } }
    const s = bi / n, d = Math.sqrt(best), r = rad(s); if (d > r) continue;
    if (bi === 0) { const t0 = [pts[1][0] - pts[0][0], pts[1][1] - pts[0][1], pts[1][2] - pts[0][2]]; if ((x - pts[0][0]) * t0[0] + (y - pts[0][1]) * t0[1] + (z - pts[0][2]) * t0[2] < 0) continue; }
    const ang = Math.atan2(z - pts[bi][2], y - pts[bi][1]); const wick = (Math.floor(s * 46) + Math.floor((ang + 3.2) * 2.2)) % 2;
    let col; if (s < 0.1 && d < r - 1.2) col = d < r - 3 ? C.inner : C.goldDD;
    else if (s < 0.1 && d > r - 2.2) col = C.goldL;
    else col = wick ? C.gold : C.goldD; if (s > 0.1 && hash3(x, y, z) < 0.07) col = C.goldL;
    v.set(x, y, z, col);
  }
  return v;
}
function mockingjay() {            // gold disc + dark bird in flight (wings raised, arrow across), glowing
  const v = new Vox(); const GL = C.gold, GB = C.goldL, R = 17, BD = '#3a1c06';
  for (let x = -R - 1; x <= R + 1; x++) for (let y = -R - 1; y <= R + 1; y++) {
    const r = Math.hypot(x, y);
    if (r <= R + 0.4) { v.set(x, y, 0, r > R - 1.1 ? GB : r > R - 3 ? GL : (hash3(x, y, 1) < 0.08 ? GB : GL), true); v.set(x, y, 1, GL, true); }
  }
  const G = (x, y, c = BD) => { v.set(Math.round(x), Math.round(y), 2, c, true); v.set(Math.round(x), Math.round(y), 3, c, true); };
  const line = (a, b, w) => { const n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) * 2) + 1; for (let i = 0; i <= n; i++) { const k = i / n; for (let dx = 0; dx < w; dx++) for (let dy = 0; dy < w; dy++) G(a[0] + (b[0] - a[0]) * k + dx - (w - 1) / 2, a[1] + (b[1] - a[1]) * k + dy - (w - 1) / 2); } };
  for (const s of [-1, 1]) {
    [[7, 13], [10, 12], [12.5, 9.5], [13, 6], [11.5, 3]].forEach((tp, i) => line([s * 2.5, 1], [s * tp[0], tp[1]], i < 2 ? 3 : 2));
    for (let x = 2; x <= 7; x++) for (let y = 0; y <= 6; y++) if (y <= (x - 2) * 1.3 + 2 && y >= 0) G(s * x, y + 0);
  }
  for (let x = -6; x <= 6; x++) for (let y = -6; y <= 3; y++) if ((x / 6.2) ** 2 + ((y + 1.2) / 4.6) ** 2 <= 1) G(x, y);
  for (let x = -11; x <= -5; x++) for (let y = -4; y <= 2; y++) if (((x + 8) / 3.2) ** 2 + ((y + 0.5) / 2.8) ** 2 <= 1) G(x, y);
  G(-12, -1); G(-13, -1); G(-14, -1);
  line([4, -4], [7, -12], 2); line([5, -3], [11, -11], 2); line([3, -5], [4, -13], 2);
  for (let x = -14; x <= 14; x++) v.set(x, -3, 4, GB, true);                                     // arrow shaft
  for (const e of [[-14, -2], [-14, -4], [-15, -3], [14, -2], [14, -4], [15, -3]]) v.set(e[0], e[1], 4, GB, true);
  return v;
}
function sky(w, h, y0) {           // dusk-to-sunrise bands + stars
  const v = new Vox(); const stops = [[0, '#ffd27a'], [10, '#ff9a4a'], [24, '#e0643a'], [40, '#a8366a'], [58, '#5a2a78'], [80, '#2a1c5e'], [110, '#10123a'], [200, '#080a26']];
  const at = (wy) => { for (let i = stops.length - 1; i >= 0; i--) if (wy >= stops[i][0]) return stops[i][1]; return stops[0][1]; };
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) {
    const wy = y + y0 - 18; let c = at(wy); if (wy > 70 && hash3(x, y, 5) > 0.992) c = '#ffffff'; else if (hash3(x, y, 8) < 0.06) c = at(wy + 8); v.set(x, y, 0, c);
  }
  return v;
}
function mountains(w, seed) {
  const v = new Vox(); const r = rng(seed); let h = 12;
  for (let x = 0; x < w; x++) { h += (r() - 0.5) * 2.4; h = Math.max(6, Math.min(26, h)); const H = Math.round(h + 6 * Math.sin(x / 11)); for (let y = 0; y < H; y++) v.set(x, y, 0, y > H - 3 ? '#4a2a6a' : '#3a2058'); }
  return v;
}
function pineRow(w, base, seed, cols) {
  const v = new Vox(); const r = rng(seed);
  for (let x = 2; x < w - 2; x += 3 + Math.floor(r() * 3)) {
    const h = base + Math.floor(r() * 9); const wid = 3 + Math.floor(h / 6);
    for (let y = 0; y < h; y++) { const k = 1 - y / h; const hw = Math.max(0, Math.round(wid * k * (y % 3 === 0 ? 1.0 : 0.72))); for (let dx = -hw; dx <= hw; dx++) for (let z = 0; z < 2; z++) v.set(x + dx, y + 2, z, y > h - 3 ? cols[0] : hash3(x + dx, y, 1) < 0.2 ? cols[1] : cols[2]); v.set(x, y, 0, C.quiverD); }
    for (let y = 0; y < 2; y++) v.set(x, y, 0, C.quiverD);
  }
  return v;
}
function ground(w, d) {
  const v = new Vox();
  for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) {
    const path = Math.abs(z - (d * 0.42 + 3 * Math.sin(x / 9))) < 7;
    const c = path ? (hash3(x, z, 2) < 0.2 ? C.dirtD : C.dirt) : (hash3(x, z, 4) < 0.18 ? C.grassL : hash3(x, z, 6) < 0.3 ? C.grassD : C.grass);
    v.set(x, 0, z, c); for (let y = -1; y >= -6; y--) v.set(x, y, z, y === -1 ? (path ? C.dirtD : C.grassD) : (hash3(x, y, z) < 0.2 ? C.dirtD : C.dirt));
  }
  return v;
}
function rockBit(s, seed) { const v = new Vox(); const r = rng(seed); for (let x = -s; x <= s; x++) for (let y = 0; y <= s; y++) for (let z = -s; z <= s; z++) if ((x / s) ** 2 + (y / s) ** 2 * 1.6 + (z / s) ** 2 < 0.9 + (r() - 0.5) * 0.3) v.set(x, y, z, y > s * 0.6 ? C.rock : C.rockD); return v; }
function tuft(seed) { const v = new Vox(); const r = rng(seed); for (let i = 0; i < 5; i++) { const x = Math.floor(r() * 5) - 2, h = 2 + Math.floor(r() * 3); v.box(x, 0, 0, x, h, 0, i % 2 ? C.grassL : C.grass); } return v; }

// ---------------------------------------------------------------- the scene
const GY = 10;                                         // ground surface y
const KAT = { x: -24, z: 2, s: 1.0 };                  // archer
const HORN_AT = [3, GY + 6, -8];                        // horn mouth centre
const HS = 0.78;
export function createScene({ canvas, W, H, from = 0, to = 100, lite = false }) {
  to = Math.max(0, Math.round(to)); from = Math.max(0, Math.min(Math.round(from), to));
  const PC = to <= 12 ? 1.5 : to <= 60 ? 1.8 : 2.1;
  const ease = (k) => 1 - (1 - k) ** PC, easeInv = (e) => 1 - (1 - e) ** (1 / PC);
  const prog = (t) => ease(seg(t, TL.c0, TL.c1));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.24; pmrem.dispose();
  const disposables = [];
  const add = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); scene.add(o); return o; };
  const box = new THREE.BoxGeometry(1, 1, 1); disposables.push(box);

  // ---------- backdrop ----------
  add(toObject(sky(260, 190, -20), { jitter: 0.02, castShadow: false, receiveShadow: false }, { solid: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }) }), -130, -20, -62);
  // rising sun (half disc behind the pines) + rays
  const sunV = new Vox(); for (let x = -16; x <= 16; x++) for (let y = 0; y <= 16; y++) { const r = Math.hypot(x, y); if (r <= 16) sunV.set(x, y, 0, r > 13 ? '#ffd27a' : r > 8 ? '#ffe9a0' : '#fff6d0', true); }
  const sun = add(toObject(sunV, { jitter: 0 }), 10, 8, -58); sun.scale.setScalar(1.35);
  const raysV = new Vox(); for (let i = 0; i < 14; i++) { const a = (i / 13) * Math.PI; for (let r = 20; r < 30 + (i % 2) * 14; r++) { const x = Math.round(Math.cos(a) * r), y = Math.round(Math.sin(a) * r); raysV.set(x, y, 0, '#ffcf70', true); raysV.set(x + 1, y, 0, '#ffcf70', true); } }
  const rays = add(toObject(raysV, { jitter: 0 }), 10, 8, -59); rays.scale.setScalar(1.35); rays.children.forEach((m) => { m.material.transparent = true; m.material.opacity = 0.35; m.material.depthWrite = false; });
  add(toObject(mountains(260, 7), { jitter: 0.03, castShadow: false }, { solid: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }) }), -130, GY - 4, -54);
  add(toObject(pineRow(240, 18, 11, [C.pineB, C.pineA, C.pineC]), { jitter: 0.04, castShadow: false }), -120, GY - 3, -44).scale.setScalar(1.35);
  add(toObject(pineRow(200, 16, 23, [C.pineB, C.pineA, C.pineC]), { jitter: 0.04, castShadow: false }), -105, GY - 2, -34).scale.setScalar(1.35);
  add(toObject(pineRow(200, 12, 41, ['#2f7050', '#25583f', '#1c4632']), { jitter: 0.05, castShadow: true }), -105, GY - 1, -24).scale.setScalar(1.4);
  const grd = add(toObject(ground(190, 56), { jitter: 0.03, castShadow: false }), -95, GY, -28);
  const rockO = [[-38, 4, 7, -2], [34, 3, 12, 8], [-12, 2, 9, 3], [44, 3, 5, -1]]; rockO.forEach(([x, s, z, sd]) => add(toObject(rockBit(s, sd + 3), { jitter: 0.04 }), x, GY + 1, z));
  [[-18, 8], [-3, 14], [18, 12], [30, 9], [-34, 6], [38, 15]].forEach(([x, z], i) => add(toObject(tuft(i + 2), { jitter: 0.03 }), x, GY + 1, z).scale.setScalar(1.3));

  // ---------- Mockingjay pin (glows in the sky) ----------
  const pinG = add(new THREE.Group(), 14, 50, -30); pinG.scale.setScalar(0.78);
  const pinO = toObject(mockingjay(), { jitter: 0.02, castShadow: false }); pinG.add(pinO);

  // ---------- the Cornucopia + loot heap ----------
  const hornO = add(toObject(horn(), { jitter: 0.03 }), HORN_AT[0], HORN_AT[1], HORN_AT[2]); hornO.scale.setScalar(HS); hornO.rotation.y = 0.0;
  const mouthW = new THREE.Vector3(HORN_AT[0] + 1.5, HORN_AT[1] + 0.5, HORN_AT[2] + 1);
  const NC = Math.max(1, Math.min(to, lite ? 70 : 120)); const CS = NC < 8 ? 2.0 : NC < 20 ? 1.6 : NC < 45 ? 1.25 : 1;
  const coinGeo = new THREE.BoxGeometry(3.1, 3.1, 1.1); const coinMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, metalness: 0.7, emissive: '#7a4a00', emissiveIntensity: 0.55 }); disposables.push(coinGeo, coinMat);
  const coins = new THREE.InstancedMesh(coinGeo, coinMat, NC); coins.castShadow = true; coins.receiveShadow = true; coins.frustumCulled = false; scene.add(coins);
  const dummy = new THREE.Object3D(); const zero = new THREE.Matrix4().makeScale(0, 0, 0); const tmpC = new THREE.Color();
  const heap = []; {
    const R = 12 * (0.45 + 0.55 * Math.min(1, NC / 70)), Hmax = 11.5 * (0.5 + 0.5 * Math.min(1, NC / 70)); const r = rng(77);
    for (let i = 0; i < NC; i++) { const a = r() * Math.PI * 2, rr = R * Math.sqrt(r()); const hh = Hmax * Math.max(0, 1 - (rr / R) ** 1.6) + r() * 1.2;
      heap.push({ x: -2 + Math.cos(a) * rr * 1.1, z: 4 + Math.sin(a) * rr * 0.62, y: GY + 1 + hh, rr, rot: r() * 3, tilt: (r() - 0.5) * 0.9, k: r() }); }
    heap.sort((p, q) => q.rr - p.rr + (p.k - q.k) * 4);     // outer ring first, crown last
    heap.forEach((h, i) => { coins.setColorAt(i, tmpC.set(h.k < 0.1 ? C.apple : h.k < 0.16 ? C.bread : h.k < 0.5 ? C.gold : h.k < 0.8 ? C.goldL : '#ffd23f')); });
    coins.instanceColor.needsUpdate = true;
  }
  for (let i = 0; i < NC; i++) coins.setMatrixAt(i, zero);
  const popTime = (i) => (to <= 0 ? 9 : TL.c0 + easeInv(Math.min(1, (Math.floor(((i + 1) / NC) * to) + 0 - 1e-4) / to + 1e-6)) * (TL.c1 - TL.c0));

  // ---------- the tribute ----------
  const kG = add(new THREE.Group(), KAT.x, GY + 0.5, KAT.z); kG.scale.setScalar(KAT.s); kG.rotation.y = 1.15;
  const KB = tributeBody(); kG.add(toObject(KB.body, { jitter: 0.03 }));
  const mkArm = (A, piv) => { const sh = new THREE.Group(), fo = new THREE.Group(); sh.rotation.order = 'YXZ'; sh.position.set(...piv); fo.position.y = KB.elbow; sh.add(toObject(A.up, { jitter: 0.025 }), fo); fo.add(toObject(A.fo, { jitter: 0.025 })); kG.add(sh); return { sh, fo }; };
  const armBow = mkArm(KB.armL, KB.pivotL), armDraw = mkArm(KB.armR, KB.pivotR);
  const headG = new THREE.Group(); headG.position.set(0, KB.headY, 0); kG.add(headG); headG.add(toObject(tributeHead(), { jitter: 0.03 }));
  headG.children[0].position.y = 0;
  const bowG = new THREE.Group(); armBow.fo.add(bowG); bowG.position.set(0, -12, 0); bowG.add(toObject(bowModel(), { jitter: 0.02 }));
  // string: two thin boxes from limb tips to the nock point (follows the drawing hand)
  const strMat = new THREE.MeshBasicMaterial({ color: C.string, toneMapped: false }); disposables.push(strMat);
  const str1 = new THREE.Mesh(box, strMat), str2 = new THREE.Mesh(box, strMat); scene.add(str1, str2);
  const arrowO = toObject(arrowModel(), { jitter: 0.02 }); const arrowGeoms = arrowO.children.map((m) => m.geometry);
  const NA = 8; const arrows = []; for (let i = 0; i < NA; i++) { const a = toObject(arrowModel(), { jitter: 0.02 }); a.visible = false; scene.add(a); arrows.push({ o: a, t0: 0, from: new THREE.Vector3(), to: new THREE.Vector3(), live: false }); }
  const nock = toObject(arrowModel(), { jitter: 0.02 }); nock.visible = false; scene.add(nock);

  // ---------- particles ----------
  const NB = lite ? 80 : 150;
  const mkPool = (n) => { const m = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ toneMapped: false }), n); m.frustumCulled = false; m.setColorAt(0, new THREE.Color('#fff')); scene.add(m); disposables.push(m.material); for (let i = 0; i < n; i++) m.setMatrixAt(i, zero); return m; };
  const sparks = mkPool(NB), glints = mkPool(24);

  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight('#ffd8b8', '#2a1850', 1.05));
  const key = new THREE.DirectionalLight('#ffe0b8', 1.9); key.position.set(-50, 110, 90); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -62, right: 62, top: 62, bottom: -34, near: 1, far: 420 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.08; key.shadow.radius = 3; scene.add(key);
  key.target.position.set(0, 20, 0); scene.add(key.target);
  const rim = new THREE.DirectionalLight('#ff9a5a', 1.1); rim.position.set(60, 30, -80); scene.add(rim);
  const hornL = new THREE.PointLight('#ffb838', 160, 60, 1.3); hornL.position.set(-2, GY + 14, 8); scene.add(hornL);

  // ---------- camera ----------
  const aspect = W / H; const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 1200);
  const dir = new THREE.Vector3(0, 0.36, 1).normalize(); const up = new THREE.Vector3(0, 1, 0).addScaledVector(dir, -dir.y).normalize();
  const target = new THREE.Vector3(); const FRAME = 88;
  const place = (t) => {
    const f = FRAME * (1.012 - 0.012 * smooth(seg(t, 0, TL.D)));
    target.set(0, (f / 2 - 7) / up.y, 0);
    const hh = f / 2; cam.left = -hh * aspect; cam.right = hh * aspect; cam.top = hh; cam.bottom = -hh; cam.updateProjectionMatrix();
    cam.position.copy(target).addScaledVector(dir, 600); cam.lookAt(target);
  };
  place(0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 2.4, distanceExponent: 1.5, thickness: 3, scale: 1.1, samples: 12 }); gt.blendIntensity = 0.55; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  // ---------- poses ----------
  const PERIOD = 0.4;
  const setPose = (draw, salute, tt) => {
    // bow arm: held out toward the horn; draw arm: elbow back, hand to the nock
    armBow.sh.rotation.set(lerp(-1.42, -2.9, salute), lerp(-0.18, 0.1, salute), lerp(0, 0.1, salute)); armBow.fo.rotation.set(lerp(0.0, -0.2, salute), 0, 0);
    armDraw.sh.rotation.set(lerp(-1.22, -2.75, salute), lerp(0.55 - 0.1 * draw, 0.05, salute), lerp(0, -0.2, salute)); armDraw.fo.rotation.set(lerp(lerp(0.55, 2.35, draw), -0.2, salute), 0, 0);
  };
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), q1 = new THREE.Quaternion();
  const place2 = (m, a, b, th = 0.35) => { v1.copy(a); v2.copy(b); const len = v1.distanceTo(v2); m.position.copy(v1).add(v2).multiplyScalar(0.5); m.scale.set(th, th, len); m.lookAt(v2); };
  const HORN_HIT = new THREE.Vector3(HORN_AT[0] + 3, GY + 10, HORN_AT[2] + 1);
  const white = new THREE.Color('#ffffff');
  let lastShot = -1;
  const handW = new THREE.Vector3(), gripW = new THREE.Vector3(), tipT = new THREE.Vector3(), tipB = new THREE.Vector3();
  const lt = new THREE.Vector3();

  function update(t) {
    const p = prog(t); const count = Math.min(to, Math.max(from, Math.floor(to * p + 1e-6))); const ts = t - TL.c1;
    place(t);
    const salute = ts > 0 ? smooth(seg(ts, 0, 0.3)) : 0;
    const shooting = t > 0.02 && t < TL.c1 + 0.02;
    // archery cycle
    const cyc = shooting ? ((t - 0.02) / PERIOD) : 0; const cu = cyc - Math.floor(cyc); const shotNo = Math.floor(cyc);
    const draw = shooting ? (cu < 0.58 ? smooth(cu / 0.58) : cu < 0.64 ? 1 : cu < 0.8 ? 1 - smooth((cu - 0.64) / 0.16) : 0) : 0;
    setPose(draw, salute, t);
    kG.position.y = GY + 0.5 + salute * 0.8 * Math.abs(Math.sin(ts * 9)) * (ts > 0 ? Math.exp(-ts * 2) : 0);
    kG.rotation.y = 1.15 - salute * 0.25 + (cu > 0.62 && cu < 0.75 ? -0.03 : 0);
    headG.rotation.set(0.02 - salute * 0.15, 0.0 - salute * 0.2, 0);
    kG.updateMatrixWorld(true);
    // release: spawn an arrow on the first frame of a new shot cycle past the release point
    if (shooting) { const rel = Math.floor(cyc - 0.64 + 0.0) ; if (rel > lastShot && cu >= 0.64 - 1e-9 || (cyc >= 0.64 && Math.floor(cyc - 0.64) > lastShot)) { lastShot = Math.floor(cyc - 0.64); const a = arrows[((lastShot % NA) + NA) % NA]; a.live = true; a.t0 = t; armBow.fo.getWorldPosition(a.from); bowG.getWorldPosition(a.from); a.to.copy(HORN_HIT).add(lt.set((hash3(lastShot, 1, 1) - 0.5) * 4, (hash3(lastShot, 2, 1) - 0.5) * 4, 0)); } }
    if (t < 0.03) lastShot = -1;
    // string + nocked arrow
    armDraw.fo.getWorldPosition(handW); armDraw.fo.localToWorld(lt.set(0, -12.5, 0)); handW.copy(lt);
    bowG.localToWorld(gripW.set(0, 0, 0));
    bowG.localToWorld(tipT.set(0, 5.4, 15.4)); bowG.localToWorld(tipB.set(0, 5.4, -15.4));
    const nockOn = shooting && !(cu > 0.64 && cu < 0.8) && draw > 0.02;
    if (nockOn || (shooting && cu >= 0.8 && false)) { place2(str1, tipT, handW, 0.28); place2(str2, tipB, handW, 0.28); } else { place2(str1, tipT, tipB, 0.28); str2.scale.set(0.0001, 0.0001, 0.0001); }
    if (shooting && nockOn) { nock.visible = true; const d = v3.copy(gripW).sub(handW); const len = d.length(); d.normalize(); nock.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d); nock.position.copy(handW).addScaledVector(d, 8.0); nock.scale.setScalar(1.3); } else nock.visible = false;
    // flying arrows
    let nsp = 0; for (let i = 0; i < NB; i++) sparks.setMatrixAt(i, zero);
    for (const a of arrows) {
      if (!a.live) { a.o.visible = false; continue; }
      const k = (t - a.t0) / 0.15; if (k >= 1) { a.live = false; a.o.visible = false; a.hit = t; a.hitP = a.to.clone(); continue; }
      a.o.visible = true; const pos = v1.copy(a.from).lerp(a.to, k); pos.y += Math.sin(k * Math.PI) * 1.6; a.o.position.copy(pos); const d = v2.copy(a.to).sub(a.from).normalize(); a.o.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d); a.o.scale.setScalar(1.3);
    }
    // impact sparks at the horn
    for (const a of arrows) { if (a.hit == null) continue; const age = t - a.hit; if (age > 0.35) { a.hit = null; continue; } for (let k = 0; k < 6; k++) { const idx = (arrows.indexOf(a) * 6 + k) % NB; const ang = (k / 6) * Math.PI * 2 + hash3(k, 3, 3); const sp = 8 + hash3(k, 7, 1) * 9; const sz = (0.7 + hash3(k, 2, 2) * 0.6) * (1 - age / 0.35);
      dummy.position.set(a.hitP.x + Math.cos(ang) * sp * age * 0.5, a.hitP.y + Math.sin(ang) * sp * age - 12 * age * age, a.hitP.z + 3); dummy.rotation.set(0, 0, age * 8); dummy.scale.setScalar(Math.max(0.001, sz)); dummy.updateMatrix(); sparks.setMatrixAt(idx, dummy.matrix); sparks.setColorAt(idx, tmpC.set(k % 2 ? '#fff0b0' : '#ffb838')); } }
    sparks.instanceMatrix.needsUpdate = true; if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true;
    // coins: spill from the horn mouth along an arc onto the heap
    for (let i = 0; i < NC; i++) {
      const a = t - popTime(i); const h = heap[i]; if (a < 0) { coins.setMatrixAt(i, zero); continue; }
      const k = clamp01(a / 0.3); const e = smooth(k);
      const x = lerp(mouthW.x, h.x, e), z = lerp(mouthW.z, h.z, e), y = lerp(mouthW.y + 1, h.y, e * e) + Math.sin(k * Math.PI) * 9;
      dummy.position.set(x, y, z); dummy.rotation.set(h.tilt + (1 - k) * 6, h.rot + (1 - k) * 4, 0); dummy.scale.setScalar(CS * Math.max(0.01, outBack(Math.min(1, k * 1.4)))); dummy.updateMatrix(); coins.setMatrixAt(i, dummy.matrix);
    }
    coins.instanceMatrix.needsUpdate = true;
    // glints on the heap
    for (let i = 0; i < 24; i++) { const ph = (t * 1.6 + i / 24) % 1; const idx = Math.min(NC - 1, Math.floor(hash3(i, 1, 1) * Math.max(1, Math.min(NC, count * NC / Math.max(1, to)))));
      const h = heap[idx]; const on = count > 0 && a_alive(idx) ? Math.sin(ph * Math.PI) : 0; dummy.position.set(h.x, h.y + 1.6, h.z + 2); dummy.rotation.set(0, 0, Math.PI / 4); dummy.scale.setScalar(Math.max(0.0001, on * 1.3)); dummy.updateMatrix(); glints.setMatrixAt(i, dummy.matrix); glints.setColorAt(i, tmpC.set('#fff6c0')); }
    function a_alive(idx) { return t > popTime(idx) + 0.3; }
    glints.instanceMatrix.needsUpdate = true; if (glints.instanceColor) glints.instanceColor.needsUpdate = true;
    // sunrise + pin glow tied to progress
    sun.position.y = GY - 12 + 22 * smooth(clamp01(p * 1.05)); rays.position.y = sun.position.y; rays.children.forEach((m) => { m.material.opacity = 0.18 + 0.3 * p; });
    pinG.position.y = 50 + 1.0 * Math.sin(t * 3); pinG.scale.setScalar(0.78 * (1 + 0.1 * salute * Math.sin(Math.min(ts, 0.6) * 10)));
    hornL.intensity = 140 + 160 * p + 80 * salute;
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose?.()); } }); disposables.forEach((d) => d.dispose?.()); coins.dispose(); sparks.dispose(); glints.dispose(); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
