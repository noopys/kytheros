// Dec 3 (Kytheros Day 24) Q4 answer animation: "Scrabble board squares" (How many squares are on a Scrabble board?).
// A wooden Scrabble board on the table, tilted toward the player. The count is squares laid down: they pop in row by row in the real
// colours (red triple word, pink double word, deep-blue triple letter, light-blue double letter, cream) and the grid is shaped by the GUESS
// alone (a near-square of ceil(sqrt(guess)) columns, last row partial), so nothing hints at the real total. When the count lands, cream letter tiles hop from the rack onto the row under the centre star and spell SCRABBLE (shorter words on small grids) under the gold centre star.
// Count UP from 0; plays for any guess (board drawing is capped at 24x24 cells, the on-screen number still runs to the guess).
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mesh, hash3, Vox } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const easeOutCubic = (k) => 1 - (1 - k) ** 3;
const easeOutBack = (k) => { const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
export const UNIT = 'SQUARES';
// big guesses tick in k / M / B / T so the gold counter never outgrows the stage
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US'); const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.5, outStart: 3.22 };
const MAXN = 1e15, VW = 88, MAXS = 24, BW = 60;      // board drawing cap (cells per side) and board width in world units

// ---- the standard 15x15 Scrabble layout; any other grid size samples it so the colours stay recognisable ----
const TW = [[0, 0], [0, 7], [0, 14], [7, 0], [7, 14], [14, 0], [14, 7], [14, 14]];
const TLS = [[1, 5], [1, 9], [5, 1], [5, 5], [5, 9], [5, 13], [9, 1], [9, 5], [9, 9], [9, 13], [13, 5], [13, 9]];
const DLS = [[0, 3], [0, 11], [2, 6], [2, 8], [3, 0], [3, 7], [3, 14], [6, 2], [6, 6], [6, 8], [6, 12], [7, 3], [7, 11], [8, 2], [8, 6], [8, 8], [8, 12], [11, 0], [11, 7], [11, 14], [12, 6], [12, 8], [14, 3], [14, 11]];
const KIND = new Map(); const mark = (list, k) => list.forEach(([x, y]) => KIND.set(x * 15 + y, k));
mark(DLS, 'dl'); mark(TLS, 'tl'); mark(TW, 'tw');
for (let i = 1; i <= 13; i++) if (i < 5 || i > 9) { KIND.set(i * 15 + i, 'dw'); KIND.set(i * 15 + 14 - i, 'dw'); }
const COL = { tw: '#d6261a', dw: '#f282a4', tl: '#1c58b8', dl: '#6fbbea', plain: '#e8d6a4' };
const kindAt = (cx, cz, s, rows) => { const m = (c, n) => n <= 15 ? Math.round(7 + c - (n - 1) / 2) : Math.round(c * 14 / (n - 1));   // <=15: the central window of the real board; bigger: stretched
  return KIND.get(m(cx, s) * 15 + m(cz, rows)) || 'plain'; };

// ---- tiles ----
const GLY = {
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'], Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'], A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'], E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'], O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'], G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'], W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'], L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'] };
const WORDS = { 1: 'A', 2: 'GO', 3: 'ARE', 4: 'GRID', 5: 'BOARD', 6: 'SQUARE', 7: 'SQUARES', 8: 'SCRABBLE' };
const PTS = { C: 3, L: 1, S: 1, Q: 10, U: 1, A: 1, R: 1, E: 1, B: 3, O: 1, D: 2, G: 2, I: 1, W: 4, N: 1 };
function tileVox(ch) {   // 7x9 footprint (x,z), faces up (+y); glyph reads upright for a viewer on +z
  const v = new Vox(); v.box(0, 0, 0, 6, 1, 8, '#f3c862'); v.box(0, 0, 0, 6, 0, 8, '#a87a2c'); v.box(1, 1, 1, 5, 1, 7, '#fbdc8c');
  GLY[ch].forEach((row, r) => [...row].forEach((b, c) => { if (b === '1') v.set(1 + c, 2, 1 + r, '#24120a'); })); return v; }
function starVox() { const v = new Vox(); const R = ['000010000', '000010000', '000111000', '111111111', '011111110', '001111100', '011101110', '011000110', '010000010'];
  R.forEach((row, r) => [...row].forEach((b, c) => { if (b === '1') v.set(c, 0, r, '#ffd23a', true); })); return v; }

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 225, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.6 : TL.c1;
  const eAt = (t) => easeOutCubic(seg(t, c0, c1));
  const cntAt = (t) => from + (to - from) * eAt(t);
  // grid shaped by the guess only
  const M = Math.max(1, Math.min(to, MAXS * MAXS)); const S = Math.max(1, Math.ceil(Math.sqrt(M))); const ROWS = Math.max(1, Math.ceil(M / S));
  const cs = BW / Math.max(S, ROWS, 2), cellW = cs * 0.93;
  const tAppear = (i) => { const target = to * (i + 1) / M; if (to <= from) return c0; const e = (target - from) / (to - from); if (e <= 0) return c0 - 0.05; return c0 + (1 - (1 - Math.min(1, e)) ** (1 / 3)) * (c1 - c0); };

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.4; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0 }); disposables.push(solidMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.05, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const objOf = (g, shadow = true) => { const grp = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, solidMat); m.castShadow = shadow; m.receiveShadow = true; grp.add(m); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };
  const box = (w, h, d, color, x, y, z, cast = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.62 })); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; disposables.push(m.geometry, m.material); return m; };

  const root = new THREE.Group(); scene.add(root);
  // ---- board: bed + wooden frame + rack ----
  const bw = S * cs, bd = ROWS * cs, FR = 2.6;
  root.add(box(bw + 2 * FR, 2.4, bd + 2 * FR, '#9a6430', 0, -1.2, 0));                          // frame
  root.add(box(bw + 2 * FR - 1.0, 0.5, bd + 2 * FR - 1.0, '#b8803f', 0, 0.1, 0, false));         // frame bevel
  root.add(box(bw + 0.5, 0.7, bd + 0.5, '#2c2118', 0, 0.35, 0, false));                          // dark bed behind the squares
  const RZ = BW / 2 + FR + 8.2;                                                                   // rack in front of the board
  root.add(box(BW * 0.64, 2.0, 7.2, '#8a5428', 0, -1.0, RZ)); root.add(box(BW * 0.64, 2.6, 1.3, '#a8723a', 0, 0.3, RZ + 3.4));
  root.add(box(BW * 0.64 - 1.4, 0.5, 4.6, '#6e411d', 0, 0.35, RZ - 0.4, false));
  // ---- squares: one instanced mesh, per-cell colour, pop-in animation ----
  const cellGeo = new THREE.BoxGeometry(1, 1, 1); disposables.push(cellGeo);
  const cellMat = new THREE.MeshStandardMaterial({ roughness: 0.55 }); disposables.push(cellMat);
  const cells = new THREE.InstancedMesh(cellGeo, cellMat, M); cells.castShadow = true; cells.receiveShadow = true; cells.frustumCulled = false; root.add(cells);
  const cx0 = -(S - 1) / 2 * cs, cz0 = -(ROWS - 1) / 2 * cs; const tmpC = new THREE.Color(); const cellT = new Float32Array(M); const cellPos = [];
  for (let i = 0; i < M; i++) { const cx = i % S, cz = Math.floor(i / S); const k = kindAt(cx, cz, S, ROWS); tmpC.set(COL[k]); const j = 0.96 + 0.08 * hash3(cx, cz, 5); tmpC.multiplyScalar(j); cells.setColorAt(i, tmpC); cellT[i] = tAppear(i); cellPos.push([cx0 + cx * cs, cz0 + cz * cs]); }
  cells.instanceColor.needsUpdate = true;
  const dummy = new THREE.Object3D(); const shine = new Float32Array(M);
  // centre star lies on the board centre
  const star = objOf(geoOf(starVox(), { jitter: 0.02 }), false); { const sc = Math.min(cs * 1.3, 8) / 9; star.scale.setScalar(sc); star.position.set(-4.5 * sc, 1.5, -4.5 * sc); } const starG = new THREE.Group(); starG.add(star); root.add(starG);
  const starIdx = Math.floor(ROWS / 2) * S + Math.floor(S / 2);       // star shows when the centre cell has landed
  // ---- tiles on the rack, hopping to the centre row ----
  const rowIdx = Math.min(ROWS - 1, Math.floor(ROWS / 2) + (ROWS >= 5 ? 2 : ROWS >= 3 ? 1 : 0)), rowCells = Math.max(0, Math.min(S, M - rowIdx * S)), L = to > 0 ? Math.min(8, rowCells) : 0; const word = L ? WORDS[L] : '';
  const startCol = Math.floor((rowCells - L) / 2); const ts = Math.min(cs * 1.22, 11);
  const tileGeos = {}; const tiles = [...word].map((ch, k) => { tileGeos[ch] ||= geoOf(tileVox(ch), { jitter: 0.02, center: [3.5, 0, 4.5] }); const g = objOf(tileGeos[ch]); g.scale.setScalar(5.2 / 9); root.add(g);
    const m = [3, 5, 7, 2].find((q) => { for (let a = 2; a <= q; a++) if (q % a === 0 && L % a === 0) return false; return true; }) || 1; const slot = (k * m + 1) % L; const rx = (slot - (L - 1) / 2) * Math.min(5.6, 34 / L); return { g, k, from: [rx, 1.1, RZ - 0.4], to: [cx0 + (startCol + k) * cs, 1.5, cz0 + rowIdx * cs], rot: (hash3(k, 7, 7) - 0.5) * 0.5 }; });
  const tileDepart = (t) => { let mx = 0; for (let c = 0; c < L; c++) mx = Math.max(mx, cellT[rowIdx * S + startCol + c]); return Math.max(c1 - 0.8, mx + 0.05) + t * 0.075; };
  // ---- sparkles at the end ----
  const gTex = (() => { const m = 32, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.5; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const tx = new THREE.DataTexture(d, m, m); tx.needsUpdate = true; return tx; })(); disposables.push(gTex);
  const pxPerUnit = CH / (VW / aspect); const NSP = lite ? 30 : 60;
  const spG = new THREE.BufferGeometry(); spG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NSP * 3), 3));
  const spM = new THREE.PointsMaterial({ size: 2.2 * pxPerUnit, sizeAttenuation: false, map: gTex, color: '#fff3b8', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }); const sparks = new THREE.Points(spG, spM); sparks.frustumCulled = false; ov.add(sparks); disposables.push(spG, spM);
  const spD = Array.from({ length: NSP }, (_, i) => ({ a: hash3(i, 1, 8) * 6.283, v: 8 + hash3(i, 2, 8) * 22, h: 4 + hash3(i, 3, 8) * 10, ph: hash3(i, 4, 8) }));

  // ---- light: warm key, cool fill ----
  scene.add(new THREE.HemisphereLight('#bcd4ff', '#3a2c20', 0.9));
  const key = new THREE.DirectionalLight('#ffe8c2', 3.0); key.position.set(-40, 80, 55); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 300 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.05; key.shadow.radius = 3; scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#7fb2ff', 0.8); rim.position.set(50, 30, -40); scene.add(rim);

  // ---- camera: tilted down onto the board ----
  const hh = VW / aspect / 2; const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const el = 0.98; const dir = new THREE.Vector3(0, Math.sin(el), Math.cos(el)); const target = new THREE.Vector3(0, 0, 3);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.0, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());
  const fit = Math.min(1, (hh * 2 * 0.9) / 78);

  function update(t) {
    const cnt = Math.round(cntAt(t)); const ts2 = t - c1;
    // squares
    let lastI = -1;
    for (let i = 0; i < M; i++) { const a = (t - cellT[i]) / 0.22; const [x, z] = cellPos[i];
      if (a <= 0 || to === 0) { dummy.position.set(x, -5, z); dummy.scale.set(0.0001, 0.0001, 0.0001); }
      else { const k = easeOutBack(clamp01(a)); const h = 1.1 * Math.max(0.0001, k); dummy.position.set(x, 0.7 + h / 2 + 0.9 * Math.sin(Math.PI * clamp01(a * 1.2)) * (1 - clamp01(a)), z); dummy.scale.set(cellW * (0.5 + 0.5 * Math.min(1.1, k)), h, cellW * (0.5 + 0.5 * Math.min(1.1, k))); lastI = i; }
      dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); cells.setMatrixAt(i, dummy.matrix); }
    cells.instanceMatrix.needsUpdate = true;
    const stT = to > 0 ? cellT[Math.min(M - 1, starIdx)] : 1e9; const sp = clamp01((t - stT) / 0.3); starG.visible = sp > 0 && to > 0; starG.scale.setScalar(easeOutBack(sp) * (1 + 0.08 * Math.sin(t * 6))); starG.position.set(0, 0, 0); starG.rotation.y = 0;
    // tiles hop from the rack onto the centre row
    tiles.forEach((tl) => { const d0 = tileDepart(tl.k), a = clamp01((t - d0) / 0.42); const e = smooth(a); const g = tl.g;
      const land = clamp01((t - d0 - 0.42) / 0.2);
      g.position.set(tl.from[0] + (tl.to[0] - tl.from[0]) * e, tl.from[1] + (tl.to[1] - tl.from[1]) * e + Math.sin(Math.PI * a) * 11, tl.from[2] + (tl.to[2] - tl.from[2]) * e);
      g.rotation.y = tl.rot * (1 - e); g.rotation.z = Math.sin(Math.PI * a) * 0.35 * (tl.k % 2 ? 1 : -1);
      const sc = (5.2 + (ts - 5.2) * e) / 9; const sq = a >= 1 ? 1 - 0.14 * Math.exp(-14 * (t - d0 - 0.42)) * Math.cos((t - d0 - 0.42) * 30) : 1; g.scale.set(sc * (2 - sq * 1), sc * sq, sc * (2 - sq * 1)); g.scale.x = g.scale.z = sc * (1 + (1 - sq) * 0.6); void land; });
    // gentle sway + camera
    root.rotation.y = -0.16 + 0.025 * Math.sin(t * 1.3); root.position.y = 0.4 * Math.sin(t * 2.0) * 0;
    cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = (1.03 + 0.03 * smooth(seg(t, c1 - 0.8, TL.D))) * fit; cam.updateProjectionMatrix();
    // sparkles when the word lands
    const tEnd = L ? tileDepart(L - 1) + 0.42 : c1; const sa = t - tEnd; { const a = spG.attributes.position; spD.forEach((s, i) => { const f = clamp01(sa / 1.1); const r = s.v * easeOutCubic(f) * 0.7; const cxp = Math.cos(s.a) * r, czp = Math.sin(s.a) * r * 0.6; a.setXYZ(i, cxp, 6 + s.h * Math.sin(Math.PI * Math.min(1, f * 0.9)) + czp * 0.3, 14 + czp); }); a.needsUpdate = true; spM.opacity = sa > 0 && L ? 0.9 * (1 - clamp01(sa / 1.1)) : 0; }
    if (L) { /* sparkles live in camera-ish space; world-to-ov is the same ortho cam so keep them in world coords near the board centre */ }
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts2 > 0 ? Math.exp(-6 * ts2) * Math.sin(ts2 * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  void shine; void tmpC;
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); cells.dispose?.(); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
