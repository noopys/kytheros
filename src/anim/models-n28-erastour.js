// Day 19 (Nov 28) Q2 Eras Tour: own helpers (renderer rig + count timeline + 3x5 pixel font, copied from the Day 18 kit so this
// scene only imports three + ./voxel.js) and the voxel models: Taylor Swift in her Lover-era Eras look, Eras tickets, LED wall, crowd.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mesh, Vox, hash3 } from './voxel.js';

export const clamp01 = (k) => Math.max(0, Math.min(1, k));
export const seg = (t, a, b) => clamp01((t - a) / (b - a));
export const smooth = (k) => k * k * (3 - 2 * k);
export const easeOutCubic = (k) => 1 - (1 - k) ** 3;
export const lerp = (a, b, k) => a + (b - a) * k;
export const pulse = (dt, rate = 8) => (dt >= 0 && dt < 9 ? Math.exp(-rate * dt) : 0);

/** Count timeline: ease-out from `from` to `to` over [c0, c1]; tAt(c) inverts it; beats(n) = times when the count crosses n even steps. */
export function counter({ from = 0, to, c0 = 0.3, c1 = 2.5 }) {
  if (to <= 3) c1 = Math.min(c1, 1.7);
  const cntAt = (t) => from + (to - from) * easeOutCubic(seg(t, c0, c1));
  const tAt = (c) => { if (to <= from) return c1; const k = clamp01((c - from) / (to - from)); return c0 + (c1 - c0) * (1 - Math.cbrt(1 - k)); };
  const beats = (n) => Array.from({ length: n }, (_, i) => tAt(from + (to - from) * (i + 1) / n));
  return { c0, c1, cntAt, tAt, beats, frac: (t) => (to > from ? clamp01((cntAt(t) - from) / (to - from)) : 1) };
}

export function rig({ canvas, W, H, lite, VW = 96, exposure = 1.1, envI = 0.35, ao = 0.45, shadow = 2048 }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = exposure;
  const scene = new THREE.Scene(), ov = new THREE.Scene(), disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex; scene.environmentIntensity = envI; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0 });
  const metalMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.7 });
  const glossMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.05 });
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  disposables.push(solidMat, metalMat, glossMat, glowMat);
  const geoOf = (vox, o = {}) => { const g = mesh(vox, { jitter: 0.05, ...o }); if (g.solid) disposables.push(g.solid); if (g.glow) disposables.push(g.glow); return g; };
  const objOf = (g, castShadow = true, mat = solidMat) => { const grp = new THREE.Group();
    if (g.solid) { const m = new THREE.Mesh(g.solid, mat); m.castShadow = castShadow; m.receiveShadow = true; grp.add(m); }
    if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };
  /** vox -> Group. o.scale (voxel size), o.center, o.mat ('solid'|'metal'|'gloss'), o.shadow */
  const vobj = (vox, o = {}) => objOf(geoOf(vox, o), o.shadow !== false, o.mat === 'metal' ? metalMat : o.mat === 'gloss' ? glossMat : solidMat);
  const gTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 2; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; return t; })();
  disposables.push(gTex);
  const glow = (color, size, opacity = 0.6, parent = scene) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: gTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); disposables.push(m.geometry, m.material); parent.add(m); return m; };
  const aspect = W / H, hh = VW / aspect / 2, pxPerUnit = H / (VW / aspect);
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 2000);
  const dir = new THREE.Vector3(0, 0.18, 1).normalize(), target = new THREE.Vector3();
  const look = (x, y, z, zoom = 1, d = dir) => { target.set(x, y, z); cam.position.copy(target).addScaledVector(d, 800); cam.lookAt(target); cam.zoom = zoom; cam.updateProjectionMatrix(); };
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite && ao > 0) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.5, thickness: 1.5, scale: 1.0, samples: 10 }); gt.blendIntensity = ao; composer.addPass(gt); }
  composer.addPass(new OutputPass());
  const keyLight = (color, I, pos, ext = 70) => { const k = new THREE.DirectionalLight(color, I); k.position.set(...pos); k.castShadow = true; const s = lite ? Math.min(1024, shadow) : shadow; k.shadow.mapSize.set(s, s);
    Object.assign(k.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 500 }); k.shadow.bias = -0.0004; k.shadow.normalBias = 0.05; k.shadow.radius = 3; scene.add(k, k.target); return k; };
  /** Additive soft particles in the overlay scene (drawn on top, no depth). */
  const particles = (n, color, sizeU, opacity = 1, parent = ov) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: sizeU * pxPerUnit, sizeAttenuation: false, map: gTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const p = new THREE.Points(g, m); p.frustumCulled = false; parent.add(p); disposables.push(g, m); return p; };
  /** Solid voxel-ish particles (tiny cubes) as an InstancedMesh. */
  const cubes = (n, size = 1, mat = null, parent = scene) => { const g = new THREE.BoxGeometry(size, size, size); const m = mat || new THREE.MeshStandardMaterial({ roughness: 0.5 }); const im = new THREE.InstancedMesh(g, m, n); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.castShadow = false; parent.add(im); disposables.push(g); if (!mat) disposables.push(m); return im; };
  const canvasTex = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; disposables.push(t); return { c, g: c.getContext('2d'), t }; };
  return {
    THREE, renderer, scene, ov, cam, composer, solidMat, metalMat, glossMat, glowMat, geoOf, objOf, vobj, gTex, glow, look, keyLight, particles, cubes, canvasTex, disposables, hh, VW, aspect, pxPerUnit,
    render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; },
    degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine) o.geometry?.dispose?.(); }); disposables.forEach((d) => d.dispose?.()); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); },
  };
}
const G = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100',
  G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
  M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101',
  S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
  Y: '101101010010010', Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
  4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110',
  $: '011110010011110', '+': '000010111010000', '-': '000000111000000', '.': '000000000000010', ' ': '000000000000000', '!': '010010010000010', '/': '001001010100100', ':': '000010000010000', '%': '101001010100101',
};
/** Calls px(x, y) for each lit pixel of `text` (y = 0 is the TOP row). Returns width in pixels. */
export function pixText(text, px, gap = 1) {
  let x0 = 0;
  for (const ch of String(text).toUpperCase()) { const g = G[ch] || G[' ']; for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) if (g[y * 3 + x] === '1') px(x0 + x, y); x0 += 3 + gap; }
  return x0 - gap;
}
export const textWidth = (text, gap = 1) => String(text).length * (3 + gap) - gap;

// ---------------------------------------------------------------------------------------------------------------------
// Taylor Swift, Eras Tour opening (Lover set) look: honey-blonde waves with her straight-across bangs, red lip, cat-eye
// liner, the pink-and-blue jewelled Versace bodysuit, sparkly tights, silver crystal knee-high Louboutin boots and a
// bedazzled mic. Articulated like the Day 18 dancers: each part is its own mesh on a pivot. Faces +z. Units: voxels.
export const TAY = { skin: '#e9b08f', skinD: '#cf9170', hair: '#e0b052', hairL: '#f4d488', hairD: '#b07e30', eye: '#3f86d6', lip: '#d4142c', liner: '#141018' };
const PINK = '#f590c8', PINKL = '#ffc2e2', PINKD = '#d8609e', BLUE = '#5aa8f0', BLUEL = '#a8d6ff', BLUED = '#3a6fc8', GEM = '#ffffff';
const BOOT = '#c6cbd8', BOOTL = '#eef1f8', BOOTD = '#8d93a6';
/** Bodysuit jewel pattern: pink with sweeping blue swirls, silver gems (some glow as sequin glints). */
const jewel = (x, y, z) => { const h = hash3(x, y, z * 7 + 3); if (h > 0.93) return [GEM, true]; if (h > 0.86) return [h > 0.9 ? PINKL : BLUEL, false];
  const s = Math.sin(x * 0.55 + y * 0.42 + Math.sin(y * 0.3 + z) * 1.6); return [s > 0.55 ? BLUE : s > 0.35 ? BLUED : s < -0.7 ? PINKD : PINK, false]; };
const sparkle = (base, lite, dark, x, y, z) => { const h = hash3(x * 3 + 1, y, z); return h > 0.9 ? [GEM, true] : h > 0.62 ? [lite, false] : h < 0.18 ? [dark, false] : [base, false]; };

/** Torso: pivot at the hips (y = 0). Bodysuit to the sweetheart neckline, bare shoulders, jewelled straps. Shoulders at y = 17, x = +-6. */
export function taylorTorso(p = TAY) {
  const v = new Vox();
  for (let y = -1; y <= 18; y++) {
    const w = y >= 15 ? 6 : y >= 11 ? 5 : y >= 5 ? 4 : 5;            // shoulders / bust / waist / hips
    const d = y >= 10 && y <= 14 ? 3 : 2;
    for (let x = -w; x <= w; x++) for (let z = -d; z <= d; z++) {
      if (Math.abs(x) < w && Math.abs(z) < d && y > -1 && y < 18) continue;
      if (y === 18 && Math.abs(x) > 4) continue;
      const neck = 14 + (Math.abs(x) >= 2 && Math.abs(x) <= 4 ? 1 : 0);  // sweetheart curve
      let c, g = false;
      if (y > neck) c = (Math.abs(x) === 3 || Math.abs(x) === 4) && y <= 17 && z >= d - 1 ? null : p.skin;
      else [c, g] = jewel(x, y, z);
      if (c == null) { [c, g] = sparkle('#dfe6ff', '#ffffff', '#b8c0dc', x, y, z); }   // crystal straps
      if (y === neck && z === d) { c = '#ffe6f4'; g = hash3(x, y, 9) > 0.6; }            // jewelled neckline trim
      if (y >= 16 && Math.abs(x) >= 5) c = p.skin;                                        // bare shoulder caps
      v.set(x, y, z, c, g);
    }
  }
  return v;
}
/** Head: pivot at the neck base (y = 0). Oval face, blue eyes + black wing, red lip, fringe straight across the brows. */
export function taylorHead(p = TAY) {
  const v = new Vox(); const hw = 5;
  v.box(-2, 0, -2, 2, 3, 2, p.skinD);                                          // neck
  for (let y = 3; y <= 15; y++) for (let x = -hw; x <= hw; x++) for (let z = -5; z <= 5; z++) {
    const jaw = y < 7 ? (7 - y) : 0; if (Math.abs(x) > hw - jaw * 0.9) continue; if (z === 5 && y < 5 && Math.abs(x) > 2) continue;
    v.set(x, y, z, p.skin);
  }
  const ey = 8;
  for (const s of [-1, 1]) {
    v.set(s * 1, ey, 5, '#fff8f4'); v.set(s * 2, ey, 5, '#2c5ea8'); v.set(s * 3, ey, 5, p.eye); v.set(s * 2, ey - 1, 5, '#fff8f4'); v.set(s * 3, ey - 1, 5, '#3a6fc0');
    for (let x = 1; x <= 4; x++) v.set(s * x, ey + 1, 5, p.liner);                                             // upper lid liner
    v.set(s * 4, ey, 5, p.liner); v.set(s * 5, ey + 1, 5, p.liner);                                             // the cat-eye wing
  }
  v.set(0, 6, 6, p.skinD); v.set(0, 7, 6, p.skin);                                     // nose
  // signature red lip, closed-mouth smile
  for (let x = -2; x <= 2; x++) { v.set(x, 5, 5, p.lip); if (Math.abs(x) < 2) v.set(x, 4, 5, '#c0102a'); }
  // hair: skull cap
  for (let x = -7; x <= 7; x++) for (let z = -7; z <= 6; z++) for (let y = 10; y <= 19; y++) {
    const r = Math.hypot(x / 6.9, (y - 13) / 6.2, z / 6.7); if (r > 1) continue; if (z >= 4 && y < 16 && Math.abs(x) <= 5) continue;
    const st = ((x * 2 + (y >> 2) + 40) % 5); v.set(x, y, z, st === 0 ? p.hairL : st === 3 ? p.hairD : p.hair);
  }
  // THE bangs: a thick fringe straight across, bottom edge just above the eyes, hiding the brows
  for (let x = -6; x <= 6; x++) for (let y = 11; y <= 16; y++) { const edge = 11 + (Math.abs(x) >= 6 ? 1 : 0);
    if (y < edge) continue; for (let z = 5; z <= 7; z++) { if (z === 7 && y > 14) continue; v.set(x, y, z, y === edge ? p.hairD : (x + 40) % 3 === 0 ? p.hairL : p.hair); } }
  for (const x of [-5, -3, 0, 3, 5]) v.set(x, 11, 8, p.hairL);                                                     // wispy fringe tips
  // face-framing waves down past the chin
  for (const s of [-1, 1]) for (let y = 0; y <= 13; y++) { const wv = Math.round(Math.sin(y * 0.7) * 0.8);
    for (let k = 0; k <= 1; k++) for (let z = -3; z <= 4; z++) v.set(s * (6 + k + Math.max(0, wv)), y, z, (y + z + k) % 5 === 0 ? p.hairL : (y + z) % 7 === 0 ? p.hairD : p.hair); }
  return v;
}
/** Long wavy back hair: pivot at the back of the crown (y = 0); hangs down to y = -24 (mid-back). */
export function taylorHairBack(p = TAY) {
  const v = new Vox();
  for (let y = -24; y <= 2; y++) { const wave = Math.round(Math.sin(y * 0.5) * 1.3), flare = y < -6 ? Math.round((-6 - y) * 0.16) : 0;
    for (let x = -7 - flare; x <= 7 + flare; x++) for (let z = -3; z <= 0; z++) {
      if (y < -20 && (hash3(x, y, 2) > 0.55 || Math.abs(x) > 6)) continue;                                  // uneven wavy ends
      const st = (x * 5 + Math.floor((y + 60) / 5) * 3 + 99) % 6; v.set(x + (z === -3 ? wave : 0), y, z, st === 0 ? p.hairL : st === 3 ? p.hairD : p.hair); } }
  return v;
}
/** Upper arm (bare): pivot at the shoulder, to y = -10. Forearm: pivot at the elbow, crystal cuff, hand. */
export function taylorUpperArm(p = TAY) { const v = new Vox(); v.box(-2, -10, -2, 2, 1, 2, p.skin); for (let y = -10; y <= 1; y++) v.set(-2, y, 2, p.skinD); return v; }
export function taylorForeArm(p = TAY) { const v = new Vox(); v.box(-2, -8, -2, 2, 0, 2, p.skin); v.box(-2, -8, -2, 2, -8, 2, (x) => x % 2 ? '#e6ecff' : '#ffffff'); v.set(0, -8, 3, GEM, true);
  v.box(-1, -12, -2, 1, -9, 2, p.skin); v.box(-2, -11, -1, -2, -10, 1, p.skin); v.set(0, -12, 2, '#d4142c'); return v; }
/** Thigh: pivot at the hip joint, to y = -13: shimmery tights with a fishnet grid; boot tops from y = -11. */
export function taylorThigh(p = TAY) { const v = new Vox();
  for (let y = -13; y <= 0; y++) for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) { if (Math.abs(x) < 3 && Math.abs(z) < 3) continue;
    const hh = hash3(x, y, z + 11); let c = hh > 0.92 ? '#f6d2b8' : hh < 0.3 ? '#c48a6c' : '#d69c7e'; let g = false;
    if (y <= -11) [c, g] = sparkle(BOOT, BOOTL, BOOTD, x, y, z);
    if (y >= -1) [c, g] = jewel(x, y, z);                                                                       // high-cut bodysuit leg
    v.set(x, y, z, c, g); }
  return v; }
/** Shin: pivot at the knee: silver crystal knee-high boot with a stiletto heel and pointed toe. */
export function taylorShin() { const v = new Vox();
  for (let y = -11; y <= 0; y++) for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) { const w = y < -6 ? 3 : 3; if (Math.abs(x) > w) continue; const [c, g] = sparkle(BOOT, BOOTL, BOOTD, x, y, z); v.set(x, y, z, c, g); }
  for (let x = -2; x <= 2; x++) for (let z = -3; z <= 6; z++) { if (z > 4 && Math.abs(x) > 1) continue; const [c, g] = sparkle(BOOT, BOOTL, BOOTD, x, -12, z); v.set(x, -12, z, c, g); }
  v.box(-1, -14, -3, 1, -13, -2, '#9aa0b4'); v.box(-2, -13, 0, 2, -13, 6, '#2a2a34'); v.box(-1, -13, -3, 1, -13, -3, '#c8102e');   // heel, sole, red sole flash
  return v; }
/** Bedazzled handheld mic: origin in the fist, capsule along +y. */
export function micVox() { const v = new Vox();
  for (let y = -4; y <= 6; y++) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) { const h = hash3(x, y, z + 40); v.set(x, y, z, h > 0.8 ? GEM : h > 0.5 ? '#ffb8de' : '#d8dcea', h > 0.86); }
  for (let x = -2; x <= 2; x++) for (let y = 7; y <= 11; y++) for (let z = -2; z <= 2; z++) { if (Math.hypot(x, (y - 9) * 1.1, z) > 2.6) continue; v.set(x, y, z, (x + y + z) % 2 ? '#9aa0b4' : '#e6e8f2', hash3(x, y, z) > 0.85); }
  return v; }

/** An Eras Tour ticket stub, lying flat (x = length, z = width, 1 voxel thick): era-coloured body, white perforated stub, a gold star. */
export function ticketVox(c1, c2) { const v = new Vox(); const L = 15, Wd = 7;
  for (let x = 0; x < L; x++) for (let z = 0; z < Wd; z++) {
    if ((x === 0 || x === L - 1) && (z === 0 || z === Wd - 1)) continue;                                         // rounded corners
    if ((x === 4) && z === 3) continue;                                                                          // perforation notch
    let c = x < 4 ? '#f6f2ff' : (z === 1 || z === Wd - 2) ? c2 : c1; if (x === 4) c = z % 2 ? '#c9c4dc' : '#f6f2ff';
    if (x >= 7 && x <= 12 && z >= 2 && z <= 4) c = (x === 9 || x === 10 || z === 3) ? '#ffd84a' : c;            // star
    if (x >= 1 && x <= 2 && z >= 2 && z <= 4) c = (x + z) % 2 ? '#2a2440' : '#f6f2ff';                         // barcode-ish
    v.set(x, 0, z, c); }
  return v; }
