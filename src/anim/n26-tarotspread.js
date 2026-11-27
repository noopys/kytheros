// Nov 26 (Kytheros Day 17) Q2 answer animation: "Tarot spread" (How many cards are in a standard tarot deck?).
// A fortune teller's table in a draped tent: purple velvet with gold fringe, a glowing crystal ball, dripping candles and
// a reader in a coin-trimmed headscarf. Cards fly one by one off the deck and land face up in a growing spread (the Sun,
// the Moon, the Star, the Wheel, cups and swords; a few land face down showing the starry back). The cards on the table
// always equal the displayed count, which stops on the player's guess as the crystal ball flares. The real answer is never used.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mesh, hash3, Vox } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const easeOutCubic = (k) => 1 - (1 - k) ** 3;
export const UNIT = 'CARDS';
export const TL = { D: 3.6, inEnd: 0.2, c0: 0.3, c1: 2.55, outStart: 3.32 };
const MAXN = 500;
const VW = 112;
const FLY = 0.28;

// ---------------- card art (10x16 pixel textures) ----------------
const PAL = { '.': null, G: '#e8b830', g: '#b8861a', W: '#f6ecd2', P: '#3a1f5e', p: '#5a3590', N: '#172048', Y: '#ffd23f', O: '#ff8a1f', R: '#d8322c', B: '#3f6bd8', S: '#c8d0e0', K: '#17122b', L: '#fff2a8', C: '#8fd0ff' };
function art(rows, bg) {   // rows: 12 inner rows of 8 chars, framed by a gold border; returns 10x16 RGBA
  const w = 10, h = 16, d = new Uint8Array(w * h * 4); const col = (hex) => new THREE.Color(hex);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let hex = bg; const border = x === 0 || y === 0 || x === w - 1 || y === h - 1;
    if (border) hex = PAL.G; else if (y === 1 || y === h - 2 || x === 1 || x === w - 2) hex = (y === 1 && x >= 4 && x <= 5) ? PAL.K : bg;
    else if (y === h - 3 || y === 13) hex = y === 13 ? PAL.g : bg;
    else { const r = rows[y - 2]; const ch = r ? r[x - 2] : '.'; if (ch && ch !== '.') hex = PAL[ch]; }
    const c = col(hex); const i = ((h - 1 - y) * w + x) * 4; d[i] = c.r * 255; d[i + 1] = c.g * 255; d[i + 2] = c.b * 255; d[i + 3] = 255;
  }
  return d;
}
const ARTS = [
  ['SUN', PAL.W, ['........', '..Y..Y..', '...YY...', '.YOOOOY.', 'Y.OYYO.Y', '..OYYO..', '.YOOOOY.', '...YY...', '..Y..Y..', '........', '.RRRRRR.']],
  ['MOON', PAL.N, ['.L....L.', '...LL...', '..LL....', '.LL.....', '.LL.....', '.LL...L.', '..LL....', '...LL...', '........', '.S....S.', 'CCCCCCCC']],
  ['STAR', PAL.p, ['...Y....', 'Y..Y..Y.', '.YYYYY..', '..YYY...', '.YYYYY..', 'Y..Y..Y.', '...Y....', '........', '...W....', '..WWW...', 'CCCCCCCC']],
  ['WHEEL', PAL.W, ['........', '..OOOO..', '.O.OO.O.', '.OOGGOO.', '.OOGGOO.', '.O.OO.O.', '..OOOO..', '........', '........', '..B..B..', '.BBBBBB.']],
  ['CUPS', PAL.W, ['........', '.G....G.', '.GG..GG.', '..G..G..', '.GGG.GG.', '........', '..GGGG..', '..GGGG..', '...GG...', '..GGGG..', '........']],
  ['SWORDS', PAL.W, ['........', '.S....S.', '..S..S..', '...SS...', '...SS...', '..S..S..', '.G....G.', 'G......G', '........', '........', '........']],
  ['BACK', PAL.P, ['..G..G..', '........', '...GG...', '..GYYG..', '.GYYYYG.', '.GYYYYG.', '..GYYG..', '...GG...', '........', '..G..G..', '...G....']],
];
function texOf(d) { const t = new THREE.DataTexture(d, 10, 16); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }

// ---------------- props ----------------
function tableVox(X0, X1, Z0, Z1) {
  const v = new Vox(); const vel = ['#4a2470', '#52287c', '#432066'];
  for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) v.set(x, 0, z, vel[Math.floor(hash3(x >> 1, 0, z >> 1) * 3)]);
  for (let x = X0; x <= X1; x++) for (let y = -14; y <= -1; y++) { const fringe = y <= -12; v.set(x, y, Z1, fringe ? ((x & 1) ? '#e8b830' : null) : (y === -11 ? '#e8b830' : vel[Math.floor(hash3(x, y, 2) * 3)])); }
  for (let x = X0; x <= X1; x++) v.set(x, 0, Z1 + 1, '#e8b830');
  return v;
}
function deckVox() { const v = new Vox(); for (let y = 1; y <= 4; y++) v.box(0, y, 0, 5, y, 8, y === 4 ? '#5a3590' : (y % 2 ? '#f0e6cc' : '#e0d4b4')); v.box(1, 4, 1, 4, 4, 7, '#3a1f5e'); v.set(2, 4, 4, '#e8b830'); v.set(3, 4, 4, '#e8b830'); return v; }
function ballVox() {
  const v = new Vox();
  for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) for (let y = 1; y <= 4; y++) { const r = Math.hypot(x, z); if (r <= 5.2 - (y - 1) * 0.6 && r >= 0) v.set(x, y, z, y === 4 ? '#b8861a' : (y === 1 ? '#8a5a20' : '#e8b830')); }
  for (let x = -7; x <= 7; x++) for (let y = 4; y <= 18; y++) for (let z = -7; z <= 7; z++) { const r = Math.hypot(x, y - 11, z); if (r <= 7.2) v.set(x, y, z, r < 2.5 ? '#ffffff' : r < 4.5 ? (hash3(x, y, z) > 0.5 ? '#ff9af0' : '#c8a0ff') : (hash3(x, y, z) > 0.6 ? '#8a5aff' : '#6a3ae8'), true); }
  return v;
}
function candleVox(h) { const v = new Vox(); v.box(0, 1, 0, 1, h, 1, '#f4ecd6'); v.set(-1, h - 1, 1, '#f4ecd6'); v.set(2, h - 3, 0, '#f4ecd6'); v.box(-1, 1, -1, 2, 1, 2, '#b8861a'); v.set(0, h + 1, 0, '#2a1a10'); return v; }
function flameVox() { const v = new Vox(); v.set(0, 0, 0, '#ffb020', true); v.set(0, 1, 0, '#ffd23f', true); v.set(0, 2, 0, '#fff2a8', true); return v; }
function readerVox() {   // fortune teller, facing the camera (+z)
  const v = new Vox(); const skin = '#d99a6c', skinD = '#b87a50', scarf = '#c8242c', scarfD = '#9a1a22', shawl = '#2a6a7a', shawlD = '#1e5260';
  for (let x = -14; x <= 14; x++) for (let y = 0; y <= 16; y++) { const w = 14 - Math.max(0, y - 6) * 0.55; if (Math.abs(x) <= w) for (let z = -3; z <= 2; z++) v.set(x, y, z, (x + y) % 5 === 0 ? shawlD : shawl); }   // shoulders / shawl
  for (let x = -14; x <= 14; x += 2) v.set(x, 0, 3, '#e8b830');
  v.box(-3, 15, -1, 3, 18, 2, skin);   // neck
  for (let x = -6; x <= 6; x++) for (let y = 18; y <= 31; y++) for (let z = -5; z <= 4; z++) { const d = (x / 6.2) ** 2 + ((y - 24.5) / 7.2) ** 2 + ((z + 0.5) / 5) ** 2; if (d <= 1) v.set(x, y, z, skin); }   // head
  // headscarf with gold coins, knot + tails at the side
  for (let x = -7; x <= 7; x++) for (let y = 25; y <= 33; y++) for (let z = -6; z <= 5; z++) { const d = (x / 7.2) ** 2 + ((y - 25) / 6.6) ** 2 + ((z + 0.5) / 6) ** 2; if (d <= 1 && !(z >= 2 && y < 27 && Math.abs(x) < 6)) v.set(x, y, z, (y + x) % 4 === 0 ? scarfD : scarf); }
  for (let x = -6; x <= 6; x += 2) v.set(x, 26, 5, '#ffd23f', true);
  v.box(7, 22, -2, 8, 26, 0, scarf); v.box(8, 16, -2, 9, 22, -1, scarfD);
  for (const sx of [-1, 1]) for (let y = 17; y <= 25; y++) { v.set(sx * 7, y, 0, '#2a1a14'); v.set(sx * 7, y, -1, '#2a1a14'); if (y < 23) v.set(sx * 8, y, -1, '#2a1a14'); }   // dark locks under the scarf
  // face: eyes (closed-ish, mystic), lashes, red lips, beauty mark
  v.set(-3, 25, 5, '#ffffff'); v.set(-2, 25, 5, '#17122b'); v.set(3, 25, 5, '#ffffff'); v.set(2, 25, 5, '#17122b'); v.box(-4, 26, 5, -2, 26, 5, '#5a2a8a'); v.box(2, 26, 5, 4, 26, 5, '#5a2a8a');
  v.box(-1, 21, 5, 1, 21, 5, '#c8242c'); v.set(0, 23, 5, skinD); v.set(3, 22, 5, '#5a2a1a');
  // big gold hoop earrings
  for (const sx of [-7, 7]) { v.set(sx, 20, 1, '#ffd23f', true); v.set(sx, 18, 1, '#ffd23f', true); v.set(sx, 19, 1 + (sx < 0 ? 0 : 0), '#ffd23f'); v.set(sx + (sx < 0 ? -1 : 1), 19, 1, '#ffd23f', true); }
  // necklace of coins
  for (let x = -5; x <= 5; x++) v.set(x, 14 - Math.round((x * x) / 12), 3, x % 2 ? '#ffd23f' : '#e8b830');
  // hands hovering over the table
  for (const sx of [-12, 12]) { v.box(sx - 1, 1, 3, sx + 1, 3, 7, shawl); v.box(sx - 1, 2, 8, sx + 1, 3, 10, skin); v.set(sx, 3, 10, '#ffd23f'); }
  return v;
}
function curtainVox(h, flip) { const v = new Vox(); for (let x = 0; x < 14; x++) for (let y = 0; y < h; y++) { const fold = Math.round(1.5 * Math.sin(x * 1.1)); const tie = Math.abs(y - h * 0.45) < 1.5 && x < 10; v.set(flip ? -x : x, y, fold, tie ? '#e8b830' : (x % 3 === 0 ? '#6a1420' : '#8a1c2a')); } return v; }

// ---------------- the scene ----------------
export function createScene({ canvas, W: CW, H: CH, from = 0, to = 40, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0 + FLY * 0.5, c1 = to <= 3 ? 1.5 : TL.c1;
  const cntAt = (t) => from + (to - from) * easeOutCubic(seg(t, c0, c1));
  const timeOf = (n) => { const f = clamp01((n - from) / Math.max(1, to - from)); return c0 + (1 - (1 - f) ** (1 / 3)) * (c1 - c0); };

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.3; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 }); disposables.push(solidMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const obj = (vox, o = {}) => { const g = mesh(vox, { jitter: o.jitter ?? 0.05 }); const grp = new THREE.Group();
    if (g.solid) { disposables.push(g.solid); const m = new THREE.Mesh(g.solid, solidMat); m.castShadow = o.cast !== false; m.receiveShadow = true; grp.add(m); }
    if (g.glow) { disposables.push(g.glow); grp.add(new THREE.Mesh(g.glow, glowMat)); } scene.add(grp); return grp; };

  const X0 = -54, X1 = 54, Z0 = -24, Z1 = 26;
  obj(tableVox(X0, X1, Z0, Z1), { jitter: 0.04 });
  const reader = obj(readerVox(), { jitter: 0.03 }); reader.position.set(0, -2, -30);
  obj(curtainVox(110, false)).position.set(X0 - 6, -16, -40); obj(curtainVox(110, true)).position.set(X1 + 6, -16, -40);
  const deck = obj(deckVox()); deck.position.set(X0 + 3, 0, -20);
  const ball = obj(ballVox(), { jitter: 0.02 }); ball.position.set(X1 - 11, 0, -17);
  const flames = [];
  for (const [x, z, h] of [[X0 + 14, -20, 9], [X0 + 18, -15, 6], [X1 - 24, -21, 7]]) { obj(candleVox(h)).position.set(x, 0, z); const f = obj(flameVox(), { jitter: 0, cast: false }); f.position.set(x, h + 2, z); flames.push(f); }

  // spread layout: biggest cards that fit the play area (in front of the reader, clear of the ball/deck)
  const AX0 = X0 + 3, AX1 = X1 - 3, AZ0 = -9, AZ1 = Z1 - 1; const AW = AX1 - AX0, AD = AZ1 - AZ0;
  const n = Math.max(1, to); let ch = 16; let cols = 1, rows = 1;
  for (; ch > 1.6; ch -= 0.2) { const cw = ch * 0.62, gap = Math.max(0.35, ch * 0.14); cols = Math.floor((AW + gap) / (cw + gap)); rows = Math.floor((AD + gap) / (ch + gap)); if (cols * rows >= n) break; }
  const cw = ch * 0.62, gap = Math.max(0.35, ch * 0.14);
  const usedCols = Math.min(cols, n), usedRows = Math.ceil(n / usedCols);
  const gx0 = (AX0 + AX1) / 2 - (usedCols * (cw + gap) - gap) / 2 + cw / 2, gz0 = AZ0 + (AD - (usedRows * (ch + gap) - gap)) / 2 + ch / 2;
  const slot = (i) => { const r = Math.floor(i / usedCols), c = i % usedCols; return [gx0 + c * (cw + gap), gz0 + r * (ch + gap)]; };

  // cards: one instanced mesh per art (top face textured, rest cream edge)
  const cardGeo = new THREE.BoxGeometry(1, 1, 1); disposables.push(cardGeo);
  const edgeMat = new THREE.MeshStandardMaterial({ color: '#efe4c8', roughness: 0.7 }); disposables.push(edgeMat);
  const designs = ARTS.map(([name, bg, rows]) => { const tex = texOf(art(rows, bg)); disposables.push(tex); void name; const top = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.25 }); disposables.push(top);
    return { name, mats: [edgeMat, edgeMat, top, edgeMat, edgeMat, edgeMat], idx: [] }; });
  const cards = []; for (let i = 0; i < to; i++) { const h = hash3(i, 7, 3); const d = h < 0.14 ? 6 : Math.floor(hash3(i, 9, 1) * 6); const [sx, sz] = slot(i); cards.push({ d, sx, sz, rot: (hash3(i, 3, 3) - 0.5) * 0.14, t: timeOf(i + 1), k: designs[d].idx.length }); designs[d].idx.push(i); }
  for (const ds of designs) { ds.im = new THREE.InstancedMesh(cardGeo, ds.mats, Math.max(1, ds.idx.length)); ds.im.frustumCulled = false; ds.im.castShadow = true; ds.im.receiveShadow = true; ds.im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); ds.im.count = ds.idx.length; scene.add(ds.im); }
  const dummy = new THREE.Object3D();
  const deckTop = new THREE.Vector3(X0 + 6, 5, -16);

  // sparkles when a card lands (small gold glints) + final flare from the ball
  const box = new THREE.BoxGeometry(1, 1, 1); disposables.push(box);
  const NSP = lite ? 40 : 80; const spMat = new THREE.MeshBasicMaterial({ color: '#ffe08a', toneMapped: false, transparent: true }); disposables.push(spMat);
  const sparks = new THREE.InstancedMesh(box, spMat, NSP); sparks.frustumCulled = false; scene.add(sparks);
  const gTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.8; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(gTex);
  const plane = new THREE.PlaneGeometry(1, 1); disposables.push(plane);
  const haloMat = new THREE.MeshBasicMaterial({ map: gTex, color: '#a07aff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.5 }); disposables.push(haloMat);
  const halo = new THREE.Mesh(plane, haloMat); halo.renderOrder = 5; scene.add(halo);
  const candleHaloMat = new THREE.MeshBasicMaterial({ map: gTex, color: '#ffb040', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.45 }); disposables.push(candleHaloMat);
  const cHalos = flames.map(() => { const m = new THREE.Mesh(plane, candleHaloMat); m.renderOrder = 5; scene.add(m); return m; });

  // light
  scene.add(new THREE.HemisphereLight('#9a8aff', '#2a1838', 0.75));
  const key = new THREE.DirectionalLight('#ffe0c0', 1.7); key.position.set(-50, 120, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 1, far: 400 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.05; key.shadow.radius = 3; key.target.position.set(0, 0, 0); scene.add(key, key.target);
  const ballLight = new THREE.PointLight('#a07aff', 900, 90, 1.6); ballLight.position.set(X1 - 11, 14, -10); scene.add(ballLight);
  const candleLight = new THREE.PointLight('#ffa040', 600, 80, 1.6); candleLight.position.set(X0 + 16, 14, -14); scene.add(candleLight);

  // camera: looking down onto the table, the reader behind
  const target = new THREE.Vector3(0, 8, -6); const hh = VW / aspect / 2;
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0, 0.95, 1).normalize();
  const place = (t) => { const k = smooth(seg(t, 0, TL.D)); target.set(-1.5 + 3 * k, 19 - 1.5 * k, -6); cam.position.copy(target).addScaledVector(dir, 600); cam.lookAt(target); cam.zoom = 1.0 + 0.04 * k; cam.updateProjectionMatrix(); };
  place(0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.5, distanceExponent: 1.5, thickness: 2, scale: 1.1, samples: 12 }); gt.blendIntensity = 0.5; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const thick = Math.max(0.25, Math.min(0.6, ch * 0.05));
  function update(t) {
    place(t);
    const cnt = Math.round(cntAt(t));
    for (let i = 0; i < to; i++) { const c = cards[i]; const ds = designs[c.d];
      const landed = i < cnt; const k = landed ? 1 : clamp01(1 - (c.t - t) / FLY);
      if (!landed && (t < c.t - FLY)) { dummy.position.set(0, -999, 0); dummy.scale.setScalar(0); dummy.rotation.set(0, 0, 0); }
      else { const e = landed ? 1 : smooth(k); const arc = Math.sin(e * Math.PI) * (10 + 6 * hash3(i, 1, 1));
        dummy.position.set(deckTop.x + (c.sx - deckTop.x) * e, deckTop.y + (0.4 + thick / 2 - deckTop.y) * e + arc + (landed ? Math.max(0, 1 - (t - c.t) / 0.08) * 0.6 : 0), deckTop.z + (c.sz - deckTop.z) * e);
        const flip = c.d === 6 ? 0 : (1 - e) * Math.PI; dummy.rotation.set(0, c.rot * e + (1 - e) * 0.8, flip, 'YXZ'); dummy.rotation.z = flip;
        dummy.scale.set(cw, thick, ch); }
      dummy.updateMatrix(); ds.im.setMatrixAt(c.k, dummy.matrix); }
    for (const ds of designs) ds.im.instanceMatrix.needsUpdate = true;
    // glints on the most recent landings
    for (let s = 0; s < NSP; s++) { const ci = cnt - 1 - Math.floor(s / 4); const c = ci >= 0 ? cards[ci] : null; const age = c ? t - c.t : 9;
      if (c && age >= 0 && age < 0.35) { const a = s * 2.399, rr = (1.5 + 6 * (age / 0.35)) * (0.6 + 0.4 * hash3(s, 2, 2)); dummy.position.set(c.sx + Math.cos(a) * rr, 1.5 + age * 8, c.sz + Math.sin(a) * rr); dummy.scale.setScalar(0.7 * (1 - age / 0.35)); }
      else { dummy.position.set(0, -999, 0); dummy.scale.setScalar(0); }
      dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); sparks.setMatrixAt(s, dummy.matrix); }
    sparks.instanceMatrix.needsUpdate = true;
    // crystal ball pulse, flare when the count lands
    const fl = t > c1 ? Math.exp(-(t - c1) * 3.2) : 0; const pulse = 0.5 + 0.5 * Math.sin(t * 5);
    halo.position.set(X1 - 11, 11, -17 + 8); halo.quaternion.copy(cam.quaternion); halo.scale.setScalar(26 + 6 * pulse + 40 * fl); haloMat.opacity = (0.32 + 0.12 * pulse + 0.5 * fl) * (1 - seg(t, 3.3, 3.6));
    ballLight.intensity = 700 + 300 * pulse + 2200 * fl;
    flames.forEach((f, j) => { const fk = 1 + 0.18 * Math.sin(t * 23 + j * 2) + 0.1 * Math.sin(t * 37 + j); f.scale.set(1, fk, 1); f.rotation.z = 0.15 * Math.sin(t * 17 + j); cHalos[j].position.set(f.position.x, f.position.y + 1.5, f.position.z + 2); cHalos[j].quaternion.copy(cam.quaternion); cHalos[j].scale.setScalar(9 * fk); });
    candleLight.intensity = 520 + 120 * Math.sin(t * 23);
    reader.rotation.y = 0.05 * Math.sin(t * 1.3); reader.position.y = -2 + 0.3 * Math.sin(t * 2);
    const ts = t - c1;
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
