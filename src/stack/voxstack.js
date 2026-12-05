// Voxel tower: every stacked piece (plinth, ? block, each answer block, the crumbling block) is re-rendered as a three.js
// voxel model in the answer-animation style (chunky cubes, baked AO, soft shadows, site palette) and baked ONCE into a
// sprite canvas inside the existing DOM element. The DOM keeps doing all layout + motion (drop, squash, wobble,
// crumble, tower scale, Dash sign, labels), so behaviour is unchanged and nothing renders while the tower is idle.
// One shared offscreen WebGLRenderer bakes every sprite. If WebGL is missing, start() returns false and the
// pixel-art canvases simply stay visible.
import * as THREE from 'three';
import './voxstack.css';
import { Vox, mesh, MAT } from '../anim/voxel.js';
import { customPiece } from './pieces.js';

export const VPX = 3;                       // css px per voxel (same as pixel.js PX: 1 art pixel -> 1 voxel)
const KX = 0.5, KY = 0.5;                   // oblique (cabinet) projection: 1 voxel of depth shows KX right, KY up
export const SLAB = ['#3a3f52', '#565c74']; // drawIcon / drawPlane slab colours
const OUTLINE = '#17122b';

let renderer = null, scene, sun, hemi, amb, lite = false, dpr = 1;
const isLite = () => { try { return matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4; } catch { return true; } };

let glFailed = false;
function initRenderer() {
  if (renderer) return true;
  if (glFailed) return false;
  try {
    const cv = document.createElement('canvas');
    const pc = document.createElement('canvas'), probe = pc.getContext('webgl2') || pc.getContext('webgl');   // probe first: three logs console errors on failure
    if (!probe) { glFailed = true; return false; }
    probe.getExtension('WEBGL_lose_context')?.loseContext();
    lite = isLite(); dpr = Math.min(2, window.devicePixelRatio || 1);
    renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: !lite, preserveDrawingBuffer: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(1); renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = lite ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.NoToneMapping;   // keep the site palette exact
    scene = new THREE.Scene();
    hemi = new THREE.HemisphereLight('#e9e6ff', '#3a3266', 1.05); scene.add(hemi);
    amb = new THREE.AmbientLight('#ffffff', 0.35); scene.add(amb);
    sun = new THREE.DirectionalLight('#fff4dc', 1.55); sun.castShadow = true;
    sun.shadow.mapSize.set(lite ? 512 : 1024, lite ? 512 : 1024); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04; sun.shadow.radius = 2.5;
    scene.add(sun); scene.add(sun.target);
    return true;
  } catch (e) { renderer = null; glFailed = true; return false; }
}

// ---------- pixel canvas -> voxels ----------
const hex2 = (r, g, b) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); };

/** Read a canvas into a grid of hex colours (null = empty), row 0 = top. */
export function readPixels(cv) {
  const W = cv.width, H = cv.height, d = cv.getContext('2d').getImageData(0, 0, W, H).data, px = new Array(W * H);
  for (let i = 0; i < W * H; i++) px[i] = d[i * 4 + 3] > 40 ? hex2(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) : null;
  return { W, H, px };
}

/**
 * Extrude a pixel-art sprite into a puffy voxel model. Bottom `slabRows` rows of slab colour become a full-depth slab;
 * everything else is extruded by its distance from the silhouette (thin parts thin, big bodies chunky), centred on the
 * slab's depth. Dark outline pixels on the silhouette take the darkened colour of the body they outline.
 * Returns { vox, depth } in voxel coords: x right, y up (0 = bottom row), front face at z = 0, going back to -depth.
 */
export function extrude({ W, H, px }, { slabRows = 3, slabDepth = 10, objDepth = 8, full = 0 } = {}) {
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? null : px[y * W + x];
  const isSlab = (x, y) => full === 0 && y >= H - slabRows && SLAB.includes(at(x, y));
  // chessboard distance to empty/slab, capped
  const dist = new Int16Array(W * H).fill(0); const CAP = 12;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) dist[y * W + x] = at(x, y) && !isSlab(x, y) ? CAP : 0;
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!dist[i]) continue;
      const n = Math.min(x ? dist[i - 1] : 0, y ? dist[i - W] : 0, x && y ? dist[i - W - 1] : 0, y && x < W - 1 ? dist[i - W + 1] : 0) + 1; if (n < dist[i]) dist[i] = n; }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (!dist[i]) continue;
      const n = Math.min(x < W - 1 ? dist[i + 1] : 0, y < H - 1 ? dist[i + W] : 0, x < W - 1 && y < H - 1 ? dist[i + W + 1] : 0, y < H - 1 && x ? dist[i + W - 1] : 0) + 1; if (n < dist[i]) dist[i] = n; }
  }
  const v = new Vox(); const depth = full || slabDepth; const mid = depth / 2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let c = at(x, y); if (!c) continue; const Y = H - 1 - y;
    if (full) { if (c === OUTLINE) c = rimColour(at, x, y) || '#2a2346'; for (let z = 0; z < full; z++) v.set(x, Y, -z, c); continue; }
    if (isSlab(x, y)) { const top = y === H - slabRows || !isSlab(x, y - 1);
      for (let z = 0; z < slabDepth; z++) v.set(x, Y, -z, top ? SLAB[1] : (z === 0 && y === H - 1 ? '#2e3244' : SLAB[0])); continue; }
    const dd = dist[y * W + x]; const edge = dd <= 1;
    if (c === OUTLINE && edge) c = rimColour(at, x, y) || '#2a2346';
    const d = Math.max(1, Math.min(objDepth, Math.round(1 + (dd - 1) * 1.6)));
    const z0 = Math.round(mid - d / 2);
    for (let z = z0; z < z0 + d; z++) v.set(x, Y, -z, c);
  }
  return { vox: v, depth };
}
function rimColour(at, x, y) {
  for (let r = 1; r <= 2; r++) for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, -r], [r, -r], [-r, r]]) {
    const c = at(x + dx, y + dy); if (c && c !== OUTLINE && !SLAB.includes(c)) return shade(c, 0.62);
  }
  return null;
}

// ---------- bake a voxel model to a 2D sprite ----------
/** Render vox (front face z=0, depth back to -depth, x 0..W, y 0..H in voxels) to a canvas. */
export function bake(vox, W, H, depth, { px = VPX * dpr } = {}) {   // px: device px per voxel (tier emblem prerender uses a bigger one)
  if (!initRenderer()) return null;
  const ex = W + depth * KX + 1, ey = H + depth * KY + 1;      // sprite extent in voxels
  const cw = Math.ceil(ex * px), ch = Math.ceil(ey * px);
  renderer.setSize(cw, ch, false);
  const { solid, glow } = mesh(vox, { jitter: 0.045, center: [-0.5, -0.5, 0.5] });   // voxel (x,y,-z) occupies [x,x+1]x[y,y+1]x[-z-1,-z]
  const objs = [];
  if (solid) { const m = new THREE.Mesh(solid, MAT.solid()); m.material.roughness = 0.9; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; objs.push(m); }
  if (glow) { const m = new THREE.Mesh(glow, MAT.glow()); m.frustumCulled = false; objs.push(m); }
  objs.forEach((o) => scene.add(o));
  // light from upper-left-front, shadow camera fitted to the model
  const cx = W / 2, cy = H / 2, cz = -depth / 2;
  sun.position.set(cx - 60, cy + 110, cz + 80); sun.target.position.set(cx, cy, cz);
  const R = Math.hypot(W, H, depth) / 2 + 2; Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 400 }); sun.shadow.camera.updateProjectionMatrix();
  // orthographic camera looking down -z, sheared so depth goes up-right (cabinet projection)
  const cam = new THREE.OrthographicCamera(0, ex, ey, 0, 0.1, 400); cam.position.set(0, 0, 100); cam.updateMatrixWorld();
  cam.projectionMatrix.makeOrthographic(0, ex, ey, 0, 0.1, 400, THREE.WebGLCoordinateSystem);
  const S = new THREE.Matrix4().set(1, 0, -KX, -KX * 100, 0, 1, -KY, -KY * 100, 0, 0, 1, 0, 0, 0, 0, 1);  // x' = x - KX*z_world
  cam.projectionMatrix.multiply(S); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, cam);
  const out = document.createElement('canvas'); out.width = cw; out.height = ch;
  out.getContext('2d').drawImage(renderer.domElement, 0, 0);
  objs.forEach((o) => { scene.remove(o); o.geometry.dispose(); o.material.dispose(); });
  out.style.width = (cw / dpr) + 'px'; out.style.height = (ch / dpr) + 'px';
  return { canvas: out, cssW: cw / dpr, cssH: ch / dpr };
}

// ---------- DOM wiring ----------
function kindOf(el) {
  if (el.classList?.contains('block')) return 'block';
  if (el.classList?.contains('plinth')) return 'plinth';
  if (el.classList?.contains('qblock')) return 'qblock';
  return null;
}
export const stats = { pieces: 0, ms: 0, maxMs: 0 };
function voxelize(el) {
  if (el.__vox) return; const kind = kindOf(el); if (!kind) return;
  const t0 = performance.now();
  const cv = el.querySelector(':scope > canvas'); if (!cv || !cv.width) return;
  el.__vox = true;
  try {
    const pix = readPixels(cv);
    let model = null;
    if (kind === 'block') model = customPiece({ el, q: el._kq, icon: el.dataset.icon, pix, crumble: el.classList.contains('vx-crumble') });
    if (!model) model = kind === 'plinth' ? extrude(pix, { full: 12 }) : kind === 'qblock' ? extrude(pix, { full: 12 }) : extrude(pix);
    const s = bake(model.vox, pix.W, pix.H, model.depth); if (!s) return;
    const img = s.canvas; img.className = 'vx';
    // bottom-left of the sprite's front face = bottom-left of the pixel canvas
    img.style.left = '0px'; img.style.top = (pix.H * VPX - s.cssH) + 'px';
    el.insertBefore(img, cv.nextSibling); el.classList.add('vx-on');
  } catch (e) { console.warn('voxel piece skipped', e); }
  const dt = performance.now() - t0; stats.pieces++; stats.ms += dt; stats.maxMs = Math.max(stats.maxMs, dt);
}

const started = new WeakSet();
/** Turn the tower into voxels. Returns false (and changes nothing) if WebGL isn't available. */
export function start(tower) {
  if (started.has(tower)) return true;
  if (!initRenderer()) return false;
  started.add(tower); tower.classList.add('vx-tower');
  // pieces already on screen are converted one per frame (no long main-thread stall on a restored tower); new pieces
  // are converted immediately so a dropping block is voxel from its first frame.
  const queue = [...tower.children];
  const next = () => { const el = queue.shift(); if (!el) return; voxelize(el); requestAnimationFrame(next); };
  next();
  new MutationObserver((list) => { for (const m of list) for (const n of m.addedNodes) if (n.nodeType === 1) voxelize(n); }).observe(tower, { childList: true });
  window.__vxStats = stats;
  return true;
}
