// Nov 29 (Kytheros Day 20) Q4: how many times is the phrase "around the world" sung in Daft Punk's "Around the World".
// Night, side-on stage. Daft Punk at the decks: Thomas (chrome helmet, black eye-level visor scrolling red LED text) on the
// left, Guy-Man (gold helmet, big black visor full of rainbow LED rows) on the right, black leather jackets, scratching their
// spinning records and nodding. Behind them a voxel Earth turns inside a tilted orbit ring of LEDs: every time the phrase is
// sung, the light runs one LED further AROUND THE WORLD (a full lap re-paints the ring in the next rainbow colour). On the
// guess the ring blazes, both robots throw their arms up and Guy-Man's visor shows a heart. Count UP from 0 to the guess.
// The real answer is never used.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Vox, mesh, hash3 } from './voxel.js';

export const UNIT = 'TIMES';
export const UNIT1 = 'TIME';
const D = 3.45, OUT0 = 3.1, S = 0.5;
const clamp01 = (k) => Math.max(0, Math.min(1, k));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const easeOutCubic = (k) => 1 - (1 - k) ** 3;
const lerp = (a, b, k) => a + (b - a) * k;
const pulse = (dt, rate = 8) => (dt >= 0 && dt < 9 ? Math.exp(-rate * dt) : 0);

function counter({ from = 0, to, c0 = 0.15, c1 = 2.6 }) {
  if (to - from <= 3) c1 = Math.min(c1, 1.8);
  const frac = (t) => easeOutCubic(seg(t, c0, c1));
  return { c0, c1, frac, cntAt: (t) => from + (to - from) * frac(t) };
}

// ---------- renderer rig (same recipe as the Day 19 scenes) ----------
function rig({ canvas, W, H, lite, VW }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene(), disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex; scene.environmentIntensity = 0.3; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, metalness: 0 });
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  disposables.push(solidMat, glowMat);
  const meshed = new Map();   // same Vox + scale -> one shared geometry (turntables, records, arm segments)
  const vobj = (vox, o = {}) => { const mk = `${o.scale ?? S}|${o.sky ?? 0}`; let mm = meshed.get(vox); if (!mm) meshed.set(vox, (mm = {}));
    const g = mm[mk] || (mm[mk] = mesh(vox, { jitter: o.jitter ?? 0.05, scale: o.scale ?? S, center: o.center ?? [0, 0, 0], sky: o.sky ?? 0 })); const grp = new THREE.Group();
    if (g.solid) { disposables.push(g.solid); const m = new THREE.Mesh(g.solid, o.mat || solidMat); m.castShadow = o.shadow !== false; m.receiveShadow = true; grp.add(m); }
    if (g.glow) { disposables.push(g.glow); grp.add(new THREE.Mesh(g.glow, glowMat)); } return grp; };
  const gTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 2; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; return t; })();
  disposables.push(gTex);
  // additive glow that stays valid premultiplied output over the page's sky (alpha grows with the glow)
  const glowMatOf = (color, opacity) => new THREE.MeshBasicMaterial({ map: gTex, color, transparent: true, opacity, depthWrite: false, toneMapped: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const glow = (color, size, opacity = 0.6, parent = scene) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), glowMatOf(color, opacity)); disposables.push(m.geometry, m.material); parent.add(m); return m; };
  const aspect = W / H, hh = VW / aspect / 2, pxPerUnit = H / (VW / aspect);
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 2000);
  const dir = new THREE.Vector3(0, 0.2, 1).normalize(), target = new THREE.Vector3();
  const look = (x, y, z, zoom = 1) => { target.set(x, y, z); cam.position.copy(target).addScaledVector(dir, 800); cam.lookAt(target); cam.zoom = zoom; cam.updateProjectionMatrix(); };
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.5, thickness: 1.5, scale: 1.0, samples: 10 }); gt.blendIntensity = 0.45; composer.addPass(gt); }
  composer.addPass(new OutputPass());
  return {
    renderer, scene, cam, composer, solidMat, vobj, glow, look, disposables, aspect, hh, VW, pxPerUnit, gTex, envTex,
    render: () => composer.render(),
    degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine) o.geometry?.dispose?.(); }); disposables.forEach((d) => d.dispose?.()); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); },
  };
}

// ---------- Earth (Natural Earth 1:110m land mask, 160x80 equirectangular, 1 bit per cell) ----------
const MASK = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD///8/AwAAAAAAAAAAAAAAAAAA4P/9//8A4AcAAAAOAAAAAAAAAEggP///fwDAAAAAAGAAAAAAAAAA8OkPwP9/AAAAAA6A/wPgAAAAAAA/eT+A/z8AAACAgfD//8EAAAAeAPpj/wH/PwAAHADB/////38Awf////fNA/8PAID/gf/////////P/////4cP/0EBwP///////////4D/////jwc+wAHw/f//////////wP///3/gABwAAPz+/////////z+AP/7/P+AJAAAA/Pz///////+fAQAO8P//wB8AAGBg/P//////P+ABAADg///nPwAA8DD+//////8f4AAAAID//+9/AADQ/f////////9gAAAAgP///38AAMD//////////wAAAAAA////xwEAwP////////+/AAAAAAD+//8fAACA//+//////x8AAAAAAP7//wEAAIC/H57/////jwAAAAAA/v//AQAA8GHfPP////9DAAAAAAD+/38AAADwgPY/////30EAAAAAAPz/PwAAAHBc8v////8/YwAAAAAA/P8/AAAA4B8A/////x89AAAAAADw/x8AAADwf4L/////PwQAAAAAAND/DwAAAPD///////8/AAAAAAAA4B8IAAAA/P//v////z8AAAAAAADAHwAAAAD+/39/////HwAAAAAAAAAfAAAAAP7///7D//8vAAAAAAAAAB4hAAAA/////4N//gMAAAAAAAAAvoEBAAD+///9Az9+AQAAAAAAAAD4AQAAAP7///kAH/wgAAAAAAAAAIAHAAAA////OwAO+CEAAAAAAAAAAAYAAAD+//8PAA7wAQAAAAAAAAAAxB8AAPz//38ADMBAAAAAAAAAAADoPwAA/P//PwAIEIAAAAAAAAAAAOD/AAD4/P8/AAAwGAAAAAAAAAAA4P8BAADw/x8AADgMAAAAAAAAAADg/wMAAPD/DwAAMB8AAAAAAAAAAPD/DwAA8P8HAAAwLgwAAAAAAAAA8P9/AADg/wMAAGBu+AAAAAAAAADw//8AAOD/AQAAwADgBQAAAAAAAOD//wEAwP8DAAAAB+ADAAAAAAAA4P//AADA/wMAAAAAAAQAAAAAAADA/38AAMD/AwAAAACcAAAAAAAAAMD/fwAA4P8jAAAAAJ8AAAAAAAAAAP9/AADg/zMAAADA/wEAAAAAAAAA/n8AAOD/MAAAAMD/AQAAAAAAAAD+PwAAwP84AAAA+P8HAgAAAAAAAP4PAADA/xgAAAD8/wcAAAAAAAAA/wcAAMB/AAAAAPz/DwAAAAAAAAD/AwAAgH8AAAAA+P8PAAAAAAAAAP8DAAAAPwAAAAD4/w8AAAAAAAAA/wEAAAAfAAAAAPj4DwAAAAAAAAD/AAAAAAAAAAAAEOAHAAAAAAAAgH8AAAAAAAAAAAAAwAcgAAAAAACAHwAAAAAAAAAAAAAAAGAAAAAAAIAPAAAAAAAAAAAAAAADMAAAAAAAgAcAAAAAAAAAAAAAAAAYAAAAAACAAwAAAAAAAAAAAAAAAAwAAAAAAMAHAAAAAAAAAAAAAAAAAAAAAAAAwAMAAAAAAAAAAAAAAAAAAAAAAACAAwAAAAAAAAAAAAAAAAAAAAAAAAADAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAAAAAAAgAMAYM4fAAAAAAAAAAAMAAAAAID8f/j///8fAAAAAAAAAB8AACD+//9///////8HAAAAANyTHwAA/v///////////w8AgP////8HAID/////////////AQD8////fwAI/v////////////8BAMD///8/AB7//////////////wAA8P////8f////////////////AT/g/////////////////////////////////////////////////////////////////////////////w==';
let maskBits = null;
function land(lat, lon) {
  if (!maskBits) { const s = atob(MASK); maskBits = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) maskBits[i] = s.charCodeAt(i); }
  const x = Math.min(159, Math.max(0, Math.floor((lon + 180) / 360 * 160))), y = Math.min(79, Math.max(0, Math.floor((90 - lat) / 180 * 80)));
  const i = y * 160 + x; return (maskBits[i >> 3] >> (i & 7)) & 1;
}
// Solid interiors are never stored: the mesher only needs get() to answer "solid" for them, so a proxy reports the core
// analytically and only the visible skin is iterated (4-7x fewer voxels to mesh at createScene).
const CORE = { hex: '#000000', glow: false };
const cored = (vox, inside) => ({ m: vox.m, inside, get: (x, y, z) => vox.get(x, y, z) || (inside(x, y, z) ? CORE : undefined) });   // inside: voxel.js mesh() fast path
const OCEAN = ['#1b5fc4', '#2170d6', '#1866cc'];
function earthVox(R) {
  const v = new Vox(), r = Math.ceil(R), RC = R - 1.2;   // a voxel deeper than 1 unit can never have an empty neighbour
  for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) {
    const d = Math.hypot(x, y, z); if (d > R || d <= RC) continue;
    const lat = Math.asin(y / d) * 180 / Math.PI, lon = Math.atan2(x, z) * 180 / Math.PI, h = hash3(x, y, z);
    let c;
    if (lat < -66 || (lat > 74 && !land(lat, lon) ? lat > 78 : false)) c = h < 0.3 ? '#d8ecff' : '#f4f8ff';
    else if (land(lat, lon)) {
      if (lat > 60 && lon > -75 && lon < -10) c = h < 0.3 ? '#dcecf8' : '#f2f6fc';                                   // Greenland ice
      else if (lat > 66) c = h < 0.5 ? '#c8d8c0' : '#e8eef0';                                                      // tundra / snow
      else if ((lat > 13 && lat < 34 && lon > -17 && lon < 58) || (lat > -31 && lat < -18 && lon > 117 && lon < 145) || (lat > 30 && lat < 45 && lon > 75 && lon < 110 && h < 0.6)) c = h < 0.4 ? '#e6c27a' : '#f0d28e';   // Sahara, Arabia, outback, Gobi
      else c = h < 0.25 ? '#2e8a2a' : h < 0.7 ? '#3fa034' : '#58b83c';
    } else {
      let near = 0; for (const [a, b] of [[2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]]) near += land(lat + a, lon + b);
      c = near ? (h < 0.5 ? '#3a9ae8' : '#47a8ee') : OCEAN[Math.floor(h * 2.99)];
    }
    v.set(x, y, z, c);
  }
  const RC2 = RC * RC; return cored(v, (x, y, z) => x * x + y * y + z * z <= RC2);
}
const sm = (k) => k * k * (3 - 2 * k);
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi), h = (a, b, c) => hash3(a + 4000, b + 4000, c + 4000);
  return lerp(lerp(lerp(h(xi, yi, zi), h(xi + 1, yi, zi), xf), lerp(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), xf), yf),
    lerp(lerp(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), xf), lerp(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), xf), yf), zf);
}
function cloudVox(R) {
  const v = new Vox(), r = Math.ceil(R);
  for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) {
    const d = Math.hypot(x, y, z); if (d > R || d < R - 1) continue;
    const n = vnoise(x * 0.18, y * 0.45, z * 0.18) * 0.7 + vnoise(x * 0.45, y * 0.9, z * 0.45) * 0.3; if (n > 0.69 && Math.abs(y / d) < 0.78) v.set(x, y, z, hash3(x, y, z) < 0.3 ? '#e6eefc' : '#ffffff');
  }
  return v;
}

// ---------- Daft Punk helmets (voxel units: x right, y up, z toward camera; neck at y = 0) ----------
const sEll = (x, y, z, a, b, c, p) => Math.abs(x / a) ** p + Math.abs(y / b) ** p + Math.abs(z / c) ** p;
const HY = 15;   // helmet centre height above the neck
// occupancy grid of an analytic solid: in(x,y,z) is a table lookup; deep() = in and all 6 neighbours in (never visible)
function solidGrid(x0, x1, y0, y1, z0, z1, f) {
  const nx = x1 - x0 + 1, ny = y1 - y0 + 1, nz = z1 - z0 + 1, g = new Uint8Array(nx * ny * nz);
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) g[((x - x0) * ny + (y - y0)) * nz + (z - z0)] = f(x, y, z) ? 1 : 0;
  const at = (x, y, z) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && z >= z0 && z <= z1 && g[((x - x0) * ny + (y - y0)) * nz + (z - z0)] === 1;
  const deep = (x, y, z) => at(x, y, z) && at(x + 1, y, z) && at(x - 1, y, z) && at(x, y + 1, z) && at(x, y - 1, z) && at(x, y, z + 1) && at(x, y, z - 1);
  return { at, deep };
}
function thomasHead() {
  const shell = new Vox(), visor = new Vox(), dark = new Vox();
  const G = solidGrid(-16, 16, HY - 16, HY + 17, -14, 14, (x, Y, z) => { const y = Y - HY; return sEll(x, y > 0 ? y * 0.98 : y * 1.08, z, 14.5, 16, 13.5, 2.6) <= 1; });
  for (let x = -16; x <= 16; x++) for (let y = -16; y <= 17; y++) for (let z = -14; z <= 14; z++) {
    const Y = y + HY; if (!G.at(x, Y, z) || G.deep(x, Y, z)) continue;   // only the 1-voxel skin is stored; the core is implicit (cored)
    if (z > 3 && y >= -1 && y <= 6) { visor.set(x, Y, z, '#08080c'); continue; }                                  // eye-level visor band
    if (z > 6 && y === -7 && Math.abs(x) <= 6) { dark.set(x, Y, z, '#3a3e48'); continue; }                        // mouth slit
    if (z > 6 && y === -6 && Math.abs(x) >= 6 && Math.abs(x) <= 7) { dark.set(x, Y, z, '#3a3e48'); continue; }  // smile corners
    const k = hash3(x, y, z); shell.set(x, Y, z, y > 9 ? (k < 0.5 ? '#f2f4f8' : '#e4e8f0') : (k < 0.5 ? '#d8dce6' : '#c8ccd8'));
  }
  // ear discs (the Pepsi-can bottoms)
  for (const sx of [-1, 1]) for (let dy = -5; dy <= 5; dy++) for (let dz = -5; dz <= 5; dz++) { const rr = Math.hypot(dy, dz); if (rr > 5.2) continue;
    for (let dx = 0; dx <= 2; dx++) shell.set(sx * (14 + dx), HY + 1 + dy, dz - 1, rr < 2 ? '#9aa0ae' : rr > 4.3 ? '#b8bec8' : '#eef0f6'); }
  // neck collar
  for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) for (let y = -2; y <= 0; y++) if (Math.hypot(x, z) < 6.5) dark.set(x, y, z, '#16161c');
  return { shell: cored(shell, G.deep), visor: cored(visor, G.deep), dark };
}
function guyHead() {
  const shell = new Vox(), visor = new Vox(), dark = new Vox();
  const G = solidGrid(-16, 16, HY - 16, HY + 17, -15, 15, (x, Y, z) => sEll(x, Y - HY, z, 14.5, 16, 14, 2.3) <= 1);
  for (let x = -16; x <= 16; x++) for (let y = -16; y <= 17; y++) for (let z = -15; z <= 15; z++) {
    const Y = y + HY; if (!G.at(x, Y, z) || G.deep(x, Y, z)) continue;
    const k = hash3(x, y, z);
    // big black visor: a rounded rectangle on the front, forehead to chin
    const vx = Math.abs(x) / 10.5, vy = (y - 0.5) / 11.5;
    if (z > 1 && vx ** 4 + Math.abs(vy) ** 4 < 1) { visor.set(x, Y, z, '#07070b'); continue; }
    if (z > 1 && vx ** 4 + Math.abs(vy) ** 4 < 1.35) { shell.set(x, Y, z, '#b8861a'); continue; }   // visor rim
    shell.set(x, Y, z, y > 8 ? (k < 0.5 ? '#ffd76a' : '#f8c84a') : (k < 0.5 ? '#eab53a' : '#dca42c'));
  }
  // ear pieces: gold blocks with a little row of LEDs
  for (const sx of [-1, 1]) { for (let dy = -4; dy <= 4; dy++) for (let dz = -4; dz <= 3; dz++) for (let dx = 0; dx <= 2; dx++) shell.set(sx * (14 + dx), HY + dy, dz, Math.abs(dy) === 4 || dz === -4 || dz === 3 ? '#c8961e' : '#e8b030');
    for (let dz = -2; dz <= 1; dz++) dark.set(sx * 17, HY + 1, dz, ['#ff3a3a', '#ffd21f', '#3ae06a', '#2ec8ff'][dz + 2], true); }
  for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) for (let y = -2; y <= 0; y++) if (Math.hypot(x, z) < 6.5) dark.set(x, y, z, '#16161c');
  return { shell: cored(shell, G.deep), visor: cored(visor, G.deep), dark };
}
// leather jacket torso, neck at the origin top
function torso(gold) {
  const v = new Vox(); const trim = gold ? '#e2a830' : '#c8ccd8';
  const wOf = (y) => (y > -6 ? 14 - (y + 6) * 0.7 : y > -14 ? 14 : y > -30 ? 13 - (y + 14) * 0.08 : 11.7);
  const body = (x, y, z) => y >= -44 && y <= -2 && Math.abs(x) <= wOf(y) && !(Math.abs(x) > 10 && y > -4) && Math.abs(z / (y > -14 ? 8 : 7.2)) <= 1;
  const inner = (x, y, z) => body(x, y, z) && body(x + 1, y, z) && body(x - 1, y, z) && body(x, y + 1, z) && body(x, y - 1, z) && body(x, y, z + 1) && body(x, y, z - 1);
  for (let x = -18; x <= 18; x++) for (let y = -44; y <= -2; y++) for (let z = -8; z <= 8; z++) {
    const w = wOf(y);
    if (!body(x, y, z) || inner(x, y, z)) continue;
    const k = hash3(x, y, z);
    let c = k < 0.5 ? '#1c1c24' : '#202029';
    if (z > 5 && Math.abs(x) <= 0 && y < -6) c = '#9aa0ae';                                                  // zipper
    if (z > 5 && y > -10 && Math.abs(x) >= 2 && Math.abs(x) <= 7 && y > -3 - (7 - Math.abs(x))) c = '#2e2e3a';    // collar lapels
    if (y < -40) c = '#121216';
    if (z > 6 && (y === -18) && Math.abs(x) > 3 && Math.abs(x) < 9) c = trim;                               // chest piping
    if (Math.abs(x) >= Math.floor(w) - 0 && y < -8 && y > -40 && (y & 3) === 0) c = '#2e2e3a';
    if (z > 6 && Math.abs(x) >= 9 && Math.abs(x) <= 10 && y < -6 && y > -40) c = '#2a2a34';
    v.set(x, y, z, c);
  }
  for (const sx of [-1, 1]) for (let x = -6; x <= 6; x++) for (let y = -6; y <= 5; y++) for (let z = -6; z <= 6; z++) { if (Math.hypot(x, y * 1.1, z) > 5.6) continue;
    const X = sx * 11 + x, Y = -6 + y; if (Y > -1) continue; v.set(X, Y, z, hash3(X, Y, z) < 0.5 ? '#22222c' : '#272732'); }
  for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) { const r = Math.hypot(x, z); if (r > 7.4 || r < 5.4) continue; for (let y = -3; y <= -1; y++) v.set(x, y, z, z > 2 ? '#2a2a36' : '#1e1e26'); }
  return cored(v, inner);
}
function armSeg(len, r, col, glove) {
  const v = new Vox();
  for (let y = -len; y <= 0; y++) for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) { if (Math.hypot(x, z) > r + 0.4) continue;
    let c = hash3(x, y, z) < 0.5 ? col[0] : col[1];
    if (glove && y < -len + 7) c = (y & 1) ? '#2a2a32' : glove;                                       // plated glove
    v.set(x, y, z, c); }
  return v;
}

// ---------- the decks ----------
function deckVox() {
  const v = new Vox();   // scale 2 (solid, so only the outer surface is meshed): x -26..26, y -20..0 (top), z 0..7
  const inner = (x, y, z) => x > -26 && x < 26 && y > -20 && y < 0 && z > 0 && z < 7;
  for (let x = -26; x <= 26; x++) for (let y = -20; y <= 0; y++) for (let z = 0; z <= 7; z++) {
    if (inner(x, y, z)) continue;
    let c = '#121218';
    if (y === 0) c = (x + z) & 1 ? '#1c1c24' : '#202028';
    if (z === 7 && y === 0) c = '#b8bec8';                                    // chrome edge
    else if (z === 7) c = (x & 3) === 0 || y === -1 ? '#16161c' : '#0c0c10';
    v.set(x, y, z, c);
  }
  return cored(v, inner);
}
function turntable() {
  const v = new Vox();   // scale S, top surface at y = 0, record centred at x = -2
  const inner = (x, y, z) => x > -16 && x < 16 && z > -14 && z < 14 && y > -3 && y < 0;
  for (let x = -16; x <= 16; x++) for (let z = -14; z <= 14; z++) for (let y = -3; y <= 0; y++) if (!inner(x, y, z)) v.set(x, y, z, y === 0 ? ((x + z) & 3 ? '#3a3c46' : '#34363e') : '#2a2c34');
  for (let i = 0; i <= 15; i++) v.set(13 - Math.round(i * 0.3), 3, -11 + i, '#d8dce6'); v.box(12, 1, -13, 15, 3, -10, '#9aa0ae'); v.box(8, 2, 4, 10, 3, 6, '#e8ecf2');
  v.set(-14, 1, 12, '#ff3a3a', true); v.set(-11, 1, 12, '#3ae06a', true);
  return cored(v, inner);
}
function recordVox() {
  const v = new Vox();
  for (let x = -13; x <= 13; x++) for (let z = -13; z <= 13; z++) { const r = Math.hypot(x, z); if (r > 13.3) continue;
    const c = r < 1.2 ? '#d8dce6' : r < 5.2 ? (x > 0 && z > 0 ? '#ffd21f' : '#e8203a') : (Math.round(r) % 3 === 0 ? '#2a2a32' : '#0e0e12'); v.set(x, 1, z, c); if (r < 12) v.set(x, 0, z, '#0e0e12'); }
  return v;
}
function mixerVox() {
  const v = new Vox();
  v.box(-8, -2, -14, 8, 1, 14, '#22242c'); v.box(-8, 1, -14, 8, 1, 14, '#2c2e38');
  for (let i = -1; i <= 1; i++) for (let j = 0; j < 3; j++) v.box(i * 4 - 1, 2, -10 + j * 5, i * 4, 3, -9 + j * 5, '#d8dce6');
  v.box(-6, 2, 9, 6, 2, 9, '#0c0c10'); v.box(-1, 2, 8, 1, 4, 10, '#e8ecf2');
  const inner = (x, y, z) => x > -8 && x < 8 && y > -2 && y < 1 && z > -14 && z < 14;
  for (const e of [...v.m.values()]) if (inner(e.x, e.y, e.z)) v.set(e.x, e.y, e.z, null);
  return cored(v, inner);
}

// ---------- pixel font for Thomas's scrolling visor ----------
const GL = { A: ['.#.', '#.#', '###', '#.#', '#.#'], R: ['##.', '#.#', '##.', '#.#', '#.#'], O: ['.#.', '#.#', '#.#', '#.#', '.#.'], U: ['#.#', '#.#', '#.#', '#.#', '###'],
  N: ['#..#', '##.#', '#.##', '#..#', '#..#'], D: ['##.', '#.#', '#.#', '#.#', '##.'], T: ['###', '.#.', '.#.', '.#.', '.#.'], H: ['#.#', '#.#', '###', '#.#', '#.#'],
  E: ['###', '#..', '##.', '#..', '###'], W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'], L: ['#..', '#..', '#..', '#..', '###'], ' ': ['..', '..', '..', '..', '..'] };
function textCols(s) { const cols = []; for (const ch of s) { const g = GL[ch]; for (let x = 0; x < g[0].length; x++) cols.push(g.map((row) => row[x] === '#')); cols.push([0, 0, 0, 0, 0].map(() => false)); } return cols; }
const HEART = ['.............', '..###...###..', '.#####.#####.', '#############', '#############', '#############', '.###########.', '..#########..', '...#######...', '....#####....', '.....###.....', '......#......', '.............'];
const HC = new Map(), hc = (hex) => { let c = HC.get(hex); if (!c) HC.set(hex, (c = new THREE.Color(hex))); return c; };
const RAINBOW = ['#ff3a4a', '#ff8a1f', '#ffd21f', '#4ee06a', '#2ec8ff', '#4a7aff', '#a85aff', '#ff5ac8'];

export function createScene({ canvas, W, H, from = 0, to, lite = false }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = Math.min(from, to);
  const R = rig({ canvas, W, H, lite, VW: 80 }); const { scene } = R;
  const cnt = counter({ from, to });
  const N = 40, VCAP = 8 * N;                                   // LED ring: one LED per time sung; past 8 laps the chase is scaled
  const WHITE = new THREE.Color('#ffffff'), c2 = new THREE.Color(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), q4 = new THREE.Quaternion(), col = new THREE.Color(), DOWN = new THREE.Vector3(0, -1, 0);

  // ---- lights ----
  scene.add(new THREE.HemisphereLight('#6a7ad8', '#120c22', 0.9));
  const key = new THREE.DirectionalLight('#fff2e0', 2.4); key.position.set(-40, 70, 80); key.castShadow = true;
  key.shadow.mapSize.set(lite ? 512 : 1024, lite ? 512 : 1024); Object.assign(key.shadow.camera, { left: -50, right: 50, top: 50, bottom: -20, near: 1, far: 300 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.3;
  scene.add(key, key.target);
  const rimA = new THREE.DirectionalLight('#ff4ac8', 1.6); rimA.position.set(70, 30, -60); scene.add(rimA);
  const rimB = new THREE.DirectionalLight('#3ab8ff', 1.4); rimB.position.set(-70, 30, -60); scene.add(rimB);

  // ---- Earth + orbit ring ----
  const GC = new THREE.Vector3(0, 32, -34), ER = 23, ES = 0.678;   // Earth radius 23 vox * 0.678 = 15.6 units (same size as before, ~30% fewer voxels to mesh)
  const tiltG = new THREE.Group(); tiltG.position.copy(GC); tiltG.rotation.z = -0.41; scene.add(tiltG);
  const spinG = new THREE.Group(); tiltG.add(spinG);
  const earthMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 }); R.disposables.push(earthMat);
  spinG.add(R.vobj(earthVox(ER), { scale: ES, mat: earthMat, jitter: 0.03, shadow: false }));
  const cloudG = new THREE.Group(); tiltG.add(cloudG); cloudG.add(R.vobj(cloudVox(ER + 1.4), { scale: ES, shadow: false, jitter: 0.02 }));
  const atmo = R.glow('#4aa8ff', ER * ES * 2.9, 0.42); atmo.position.copy(GC).add(v3.set(0, 0, -24));
  const earthLight = new THREE.PointLight('#8ac8ff', 0, 90, 1.6); earthLight.position.copy(GC).add(v3.set(0, 0, 26)); scene.add(earthLight);

  const RING_R = 22, ringG = new THREE.Group(); ringG.position.copy(GC); ringG.rotation.set(0.5, 0, -0.2); scene.add(ringG);
  const track = new Vox(); const RV = RING_R / S;
  for (let a = 0; a < 2 * Math.PI * RV; a++) { const th = a / RV; for (let dr = -1.5; dr <= 1.5; dr += 1) for (let y = -2; y <= 0; y++) { const rr = RV + dr;
    track.set(Math.cos(th) * rr, y, Math.sin(th) * rr, y === 0 ? (Math.abs(dr) > 1 ? '#b8bec8' : '#3a3e4c') : '#22242e'); } }
  ringG.add(R.vobj(track, { shadow: false }));
  const ledGeo = new THREE.BoxGeometry(1.9, 1.3, 1.9), ledMat = new THREE.MeshBasicMaterial({ toneMapped: false }); R.disposables.push(ledGeo, ledMat);
  const leds = new THREE.InstancedMesh(ledGeo, ledMat, N); ringG.add(leds);
  const ledAng = (k) => 0.82 * Math.PI - k * 2 * Math.PI / N;   // starts front-left, runs left -> right across the front
  const ledGlow = [];
  for (let k = 0; k < N; k++) { const a = ledAng(k); v3.set(Math.cos(a) * RING_R, 0.6, Math.sin(a) * RING_R); leds.setMatrixAt(k, new THREE.Matrix4().makeRotationY(-a).setPosition(v3)); leds.setColorAt(k, col.set('#2a2e3e'));
    const g = R.glow('#ffffff', 5.5, 0, ringG); g.position.copy(v3).add(v4.set(0, 0.6, 0)); g.userData.a = a; ledGlow.push(g); }
  const comet = R.glow('#ffffff', 12, 0, ringG);

  // ---- the decks ----
  const deck = R.vobj(deckVox(), { scale: 2, jitter: 0.01, shadow: false }); deck.position.set(0, 6.5, -2.5); scene.add(deck);
  const ttVox = turntable(), ttL = R.vobj(ttVox, { sky: 0.55 }); ttL.position.set(-14, 7.6, 4); scene.add(ttL);
  const ttR = R.vobj(ttVox, { sky: 0.55 }); ttR.scale.x = -1; ttR.position.set(14, 7.6, 4); scene.add(ttR);
  const recL = new THREE.Group(), recR = new THREE.Group(); recL.position.set(-15, 7.7, 4); recR.position.set(15, 7.7, 4); scene.add(recL, recR);
  const recGeo = recordVox(); recL.add(R.vobj(recGeo, { shadow: false })); recR.add(R.vobj(recGeo, { shadow: false }));
  const mixer = R.vobj(mixerVox(), { sky: 0.55 }); mixer.position.set(0, 7.9, 4); scene.add(mixer);
  // EQ wall on the front of the decks: rainbow columns bouncing to the beat
  const EQC = 34, EQR = 4, eqGeo = new THREE.BoxGeometry(2.4, 1.5, 0.6); R.disposables.push(eqGeo);
  const eq = new THREE.InstancedMesh(eqGeo, ledMat, EQC * EQR); scene.add(eq);
  for (let c = 0; c < EQC; c++) for (let r = 0; r < EQR; r++) { eq.setMatrixAt(c * EQR + r, new THREE.Matrix4().setPosition(-49.5 + c * 3, -3.6 + r * 1.9, 12.85)); eq.setColorAt(c * EQR + r, col.set('#000')); }

  // ---- Daft Punk ----
  const metal = (hex) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.9, envMap: R.envTex, envMapIntensity: 1.5 }); R.disposables.push(m); return m; };
  const visorMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.6, envMap: R.envTex, envMapIntensity: 0.9 });
  const leatherMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.15, envMap: R.envTex, envMapIntensity: 0.6 });
  R.disposables.push(visorMat, leatherMat);
  const silverMat = metal(), goldMat = metal();
  const pixGeo = new THREE.BoxGeometry(0.46, 0.46, 0.3); R.disposables.push(pixGeo);
  function makeBot(gold, X) {
    const root = new THREE.Group(); root.position.set(X, -8, -4); root.scale.setScalar(BS); scene.add(root);
    const body = R.vobj(torso(gold), { mat: leatherMat }); body.position.y = 26; root.add(body);
    const headP = new THREE.Group(); headP.position.set(0, 26, 0); root.add(headP);
    const hd = gold ? guyHead() : thomasHead();
    headP.add(R.vobj(hd.shell, { mat: gold ? goldMat : silverMat })); headP.add(R.vobj(hd.visor, { mat: visorMat })); headP.add(R.vobj(hd.dark));
    // visor LED matrix
    let pix, cols, rows, P;
    if (gold) { cols = 13; rows = 13; P = 0.78; pix = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 0.6, 0.3), ledMat, cols * rows); R.disposables.push(pix.geometry);
      for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) pix.setMatrixAt(c * rows + r, new THREE.Matrix4().setPosition((c - (cols - 1) / 2) * P, (HY + 0.5 + (r - (rows - 1) / 2) * P * 1.0) * S, 14.9 * S));
    } else { cols = 27; rows = 5; P = 0.5; pix = new THREE.InstancedMesh(pixGeo, ledMat, cols * rows);
      for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { const x = (c - (cols - 1) / 2) * P, zf = 14.15 * Math.max(0, 1 - Math.abs(x / (14.5 * S)) ** 2.6) ** (1 / 2.6);
        pix.setMatrixAt(c * rows + r, new THREE.Matrix4().setPosition(x, (HY + 2.5 + (2 - r) * 1.0) * S, zf * S + 0.12)); } }
    for (let i = 0; i < cols * rows; i++) pix.setColorAt(i, col.set('#000'));
    headP.add(pix);
    const visGlow = R.glow(gold ? '#ff6ad0' : '#ff2a2a', gold ? 16 : 13, 0, headP); visGlow.position.set(0, (HY + (gold ? 0.5 : 2.5)) * S, 16 * S);
    // arms: shoulder pivots, 2-bone chains posed by hand targets
    const segU = armSeg(19, 3.6, ['#1c1c24', '#22222c']), segF = armSeg(20, 3.1, ['#1e1e26', '#262630'], gold ? '#d8a030' : '#c8ccd8');
    const arms = [-1, 1].map((sd) => { const u = R.vobj(segU, { mat: leatherMat }), f = R.vobj(segF, { mat: leatherMat }); root.add(u, f);
      return { sd, u, f, sh: new THREE.Vector3(sd * 6.0, 22.8, 0) }; });
    return { root, headP, pix, cols, rows, visGlow, arms, gold, X };
  }
  const L1 = 19 * S, L2 = 20 * S, BS = 1.2;
  const elbow = new THREE.Vector3(), sw = new THREE.Vector3(), tl = new THREE.Vector3(), hint = new THREE.Vector3(), ax = new THREE.Vector3(), bx = new THREE.Vector3();
  const TL3 = new THREE.Vector3();
  function poseArm(bot, arm, T, hintV) {
    bot.root.updateMatrixWorld(); TL3.copy(T); bot.root.worldToLocal(TL3);
    sw.copy(arm.sh); tl.copy(TL3).sub(sw); let d = tl.length(); d = Math.min(d, (L1 + L2) * 0.995); ax.copy(tl).normalize();
    const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    bx.copy(hintV).addScaledVector(ax, -hintV.dot(ax)).normalize();
    elbow.copy(sw).addScaledVector(ax, a).addScaledVector(bx, h);
    arm.u.position.copy(sw); arm.u.quaternion.setFromUnitVectors(DOWN, v3.copy(elbow).sub(sw).normalize());
    arm.f.position.copy(elbow); arm.f.quaternion.setFromUnitVectors(DOWN, v3.copy(sw).addScaledVector(ax, d).sub(elbow).normalize());
  }
  const thomas = makeBot(false, -26), guy = makeBot(true, 26);
  thomas.root.rotation.y = 0.18; guy.root.rotation.y = -0.18;

  // disco beams behind the stage
  const beamGeo = new THREE.CylinderGeometry(0.3, 6, 120, 24, 1, true); beamGeo.translate(0, 60, 0); R.disposables.push(beamGeo);
  const beams = [-46, -18, 18, 46].map((x, i) => { const m = new THREE.MeshBasicMaterial({ color: RAINBOW[[0, 4, 6, 2][i]], transparent: true, opacity: 0.05, depthWrite: false, toneMapped: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    R.disposables.push(m); const b = new THREE.Mesh(beamGeo, m); b.position.set(x, -4, -60); scene.add(b); return b; });

  // rainbow sparks thrown off the ring when the count lands
  const NS = lite ? 60 : 110, sparkPos = new Float32Array(NS * 3), sparkCol = new Float32Array(NS * 3);
  const sparkGeo = new THREE.BufferGeometry(); sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3)); sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3));
  const sparkMat = new THREE.PointsMaterial({ size: Math.max(3, R.pxPerUnit * 1.1), sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  R.disposables.push(sparkGeo, sparkMat); const sparks = new THREE.Points(sparkGeo, sparkMat); ringG.add(sparks);
  for (let i = 0; i < NS; i++) { col.set(RAINBOW[i % 8]).lerp(WHITE, 0.25); sparkCol.set([col.r, col.g, col.b], i * 3); }
  const textC = textCols('AROUND THE WORLD   '), TL = textC.length;
  const handT = new THREE.Vector3(), hintOut = new THREE.Vector3();
  let lastBeat = -1;

  function update(t) {
    const fr = cnt.frac(t), cf = cnt.cntAt(t); const count = t >= cnt.c1 ? to : Math.min(to, Math.floor(cf + 1e-9));
    const ts = t - cnt.c1, landed = ts >= 0 && to > 0;
    const vis = to <= VCAP ? count : Math.min(VCAP, Math.floor(VCAP * fr + 1e-9));
    const rate = to > 0 ? (to - from) * 3 * (1 - seg(t, cnt.c0, cnt.c1)) ** 2 / (cnt.c1 - cnt.c0) : 0;   // counts per second
    const act = to > 0 ? clamp01(t < cnt.c1 ? 0.35 + Math.log10(1 + rate) * 0.35 : 0) : 0.25;
    const fin = landed ? pulse(ts, 2.6) : 0, flash = landed ? pulse(ts, 7) : 0, finUp = landed ? smooth(seg(ts, 0, 0.35)) : 0;
    // beat (Around the World is ~121 BPM; the robots nod on the beat while the count runs)
    const BPS = 2.02, bph = t * BPS, beat = Math.max(0, Math.sin(bph * Math.PI * 2)) ** 3;

    // ---- LED ring ----
    const lap = Math.floor(vis / N), pos = vis % N;
    for (let k = 0; k < N; k++) {
      let c = null, b = 0;
      if (k < pos) { c = RAINBOW[lap % 8]; b = 1; } else if (lap > 0) { c = RAINBOW[(lap - 1) % 8]; b = 0.8; }
      const age = pos > 0 ? (pos - 1 - k + N) % N : (N - 1 - k);   // 0 = newest
      const head = vis > 0 && age < 5 ? 1 - age / 5 : 0;
      if (c) col.copy(hc(c)).multiplyScalar(0.55 + 0.45 * b); else col.copy(hc('#2a2e3e'));
      if (head > 0) col.lerp(WHITE, 0.6 * head);
      if (landed && c) col.lerp(WHITE, 0.75 * flash).multiplyScalar(1 + 0.5 * fin);
      leds.setColorAt(k, col);
      const g = ledGlow[k]; g.material.opacity = c ? 0.3 + 0.4 * head + 0.3 * fin + 0.3 * flash : 0; g.material.color.copy(hc(c || '#ffffff'));
    }
    leds.instanceColor.needsUpdate = true;
    if (vis > 0 && !landed) { const a = ledAng((pos + N - 1) % N); comet.position.set(Math.cos(a) * RING_R, 1.2, Math.sin(a) * RING_R); comet.material.opacity = 0.75; comet.material.color.copy(hc(RAINBOW[lap % 8])).lerp(WHITE, 0.4); }
    else comet.material.opacity = 0;
    // ---- Earth: turns with the count, then drifts ----
    spinG.rotation.y = -1.9 + 2.2 * Math.PI * fr * (to > 0 ? 1 : 0.15) + t * 0.12; cloudG.rotation.y = spinG.rotation.y * 1.08 + 0.4;
    atmo.material.opacity = 0.36 + 0.3 * fin; earthLight.intensity = 260 * fin;
    // ---- records spin, EQ wall ----
    recL.rotation.y = -(t * 3.5 + fr * 14); recR.rotation.y = -(t * 3.5 + fr * 14) + 1;
    for (let c = 0; c < EQC; c++) { const n = 0.5 + 0.5 * Math.sin(t * (6 + hash3(c, 1, 9) * 7) + c * 1.7), lvl = landed ? EQR * (0.55 + 0.45 * fin) * (0.7 + 0.3 * n) : EQR * (0.18 + 0.75 * act * n * (0.6 + 0.4 * beat));
      const hue = RAINBOW[Math.floor(c / EQC * 8)];
      for (let r = 0; r < EQR; r++) { const on = r < lvl; col.copy(hc(on ? hue : '#14141c')); if (on) col.multiplyScalar(0.55 + 0.1 * r); if (on && r >= EQR - 1) col.lerp(WHITE, 0.35); eq.setColorAt(c * EQR + r, col); } }
    eq.instanceColor.needsUpdate = true;
    // ---- robots ----
    for (const bot of [thomas, guy]) {
      const sd = bot.gold ? 1 : -1, ph = bot.gold ? 0.5 : 0;
      const nod = landed ? 0.08 * pulse(ts, 3) - 0.16 * finUp : 0.13 * beat * (to > 0 || t < 3 ? 1 : 0);
      bot.headP.rotation.x = nod; bot.headP.rotation.z = landed ? -sd * 0.06 * finUp : Math.sin(t * Math.PI * BPS) * 0.04 * sd;
      bot.root.position.y = -8 - 0.6 * beat * (1 - finUp) + 0.8 * finUp;
      // inner hand: scratches the record, then up; outer hand: fist pumps on the beat, then up
      const inner = bot.arms[bot.gold ? 0 : 1], outer = bot.arms[bot.gold ? 1 : 0];
      const recX = bot.gold ? 15 : -15;
      const sc = Math.sin(t * 9 + ph * 3) * (0.6 + act);
      handT.set(recX + sd * (2.5 + sc * 1.4), 10.4, 5 + sc * 2); const upI = v4.set(bot.X - sd * 10, 45, 1);
      handT.lerp(upI, finUp); const arc = Math.sin(Math.PI * finUp); handT.x -= sd * 3 * arc; handT.z += 5 * arc;
      poseArm(bot, inner, handT, hintOut.set(lerp(sd * 0.6, -sd, finUp), -0.2 + 0.2 * finUp, lerp(-0.8, 0.3, finUp)).normalize());
      const pump = Math.max(0, Math.sin((bph + ph * 0.5) * Math.PI * 2));
      handT.set(bot.X + sd * 10, 20 + 13 * pump * (to > 0 ? 1 : 0.5), 3); const upO = v4.set(bot.X + sd * 11.5, 45, 1);
      handT.lerp(upO, finUp); poseArm(bot, outer, handT, hintOut.set(sd, -0.3 + finUp * 0.5, -0.5).normalize());
      // visor LEDs
      if (!bot.gold) { const off = Math.floor(t * 13); for (let c = 0; c < bot.cols; c++) { const tc = textC[(c + off) % TL]; for (let r = 0; r < bot.rows; r++) bot.pix.setColorAt(c * bot.rows + r, col.copy(hc(tc[r] ? '#ff2a2a' : '#1a0608'))); } bot.visGlow.material.opacity = 0.2 + 0.15 * beat; }
      else {
        const heart = landed ? seg(ts, 0.05, 0.2) : 0;
        for (let c = 0; c < bot.cols; c++) { const lvl = bot.rows * (0.25 + 0.7 * act * (0.5 + 0.5 * Math.sin(t * (7 + hash3(c, 2, 3) * 6) + c))) * (0.55 + 0.45 * beat);
          for (let r = 0; r < bot.rows; r++) { const dist = Math.abs(r - (bot.rows - 1) / 2) * 2; let on = dist < lvl; col.set(on ? RAINBOW[Math.min(7, Math.floor(r / bot.rows * 8))] : '#0a0610');
            if (heart > 0) { const hch = HEART[bot.rows - 1 - r][c], hl = (r === bot.rows - 3 && (c === 2 || c === 3)) || (r === bot.rows - 4 && c === 2); col.copy(hc(hch === '#' ? (hl ? '#ffd0dc' : heart >= 1 ? '#ff2a5a' : '#ff8ab0') : '#0a0610')); }
            bot.pix.setColorAt(c * bot.rows + r, col); } }
        bot.visGlow.material.opacity = 0.14 + 0.14 * beat + 0.3 * (landed ? heart * (0.6 + 0.4 * fin) : 0); bot.visGlow.material.color.copy(hc(landed ? '#ff3a7a' : '#a86aff'));
      }
      bot.pix.instanceColor.needsUpdate = true;
    }
    if (landed) { const k = ts; sparkMat.opacity = Math.max(0, 1 - k / 0.9);
      for (let i = 0; i < NS; i++) { const a = hash3(i, 3, 5) * Math.PI * 2, sp = 10 + 16 * hash3(i, 4, 5), rr = RING_R + sp * (1 - Math.exp(-3 * k)) / 3 * 3 * 0.35;
        sparkPos.set([Math.cos(a) * rr, (hash3(i, 6, 5) - 0.4) * 10 * (1 - Math.exp(-3 * k)) - 6 * k * k, Math.sin(a) * rr], i * 3); }
      sparkGeo.attributes.position.needsUpdate = true; } else sparkMat.opacity = 0;
    beams.forEach((b, i) => { b.rotation.z = (i < 2 ? -1 : 1) * (0.25 + 0.2 * Math.sin(t * 1.3 + i * 1.7)) * (1 - 0.5 * finUp); b.material.opacity = 0.022 + 0.03 * beat * act + 0.05 * fin; });
    R.look(0, 26, 0, 1);
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.22), fadeOut: seg(t, OUT0, D) };
  }
  try { R.renderer.compile(scene, R.cam); } catch {}
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}
