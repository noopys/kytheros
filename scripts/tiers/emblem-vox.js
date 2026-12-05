// Bake a tier emblem's pixel art into a voxel sprite (browser, three.js). Same mesher (baked AO) and cabinet projection as
// src/stack/voxstack.js, but with brighter, cleaner lighting tuned for metals and gems, and real relief: emblem details
// (chevrons, star, gem) are raised voxels, the rim is chamfered. Used only by scripts/tiers/gen-emblems.mjs (prerender).
import * as THREE from 'three';
import { Vox, mesh, MAT } from '/src/anim/voxel.js';
import { OUTLINE } from './tier-art.js';

const KX = 0.36, KY = 0.36;   // a little shallower than the tower's 0.5 so a flat emblem doesn't read as tilted
let renderer, scene;
function init() {
  if (renderer) return;
  renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#5a5f8a', 0.55));
  scene.add(new THREE.AmbientLight('#ffffff', 0.75));
  const sun = new THREE.DirectionalLight('#fffaf0', 1.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04; sun.shadow.radius = 3;
  scene.add(sun); scene.add(sun.target); scene.userData.sun = sun;
}
const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); };
function rim(px, W, H, x, y) {
  for (let r = 1; r <= 2; r++) for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, -r], [r, -r], [-r, r]]) {
    const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const c = px[Y * W + X]; if (c && c !== OUTLINE) return shade(c, 0.5);
  }
  return '#2a2346';
}
/** pix = { W, H, px, h, glow }: h = relief per pixel (0 = base front face, +n raised), glow = pixels rendered unlit (sparkle). */
export function emblemVox(pix, { depth = 3 } = {}) {
  const { W, H, px } = pix, hmap = pix.h || [], glow = pix.glow || [];
  const maxH = 2;   // fixed so every emblem bakes to the same canvas size (they line up in rows)
  const v = new Vox();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; let c = px[i]; if (!c) continue; const Y = H - 1 - y;
    if (c === OUTLINE) continue;   // the dark outline is added in 2D after the bake (crisp at every size)
    const front = hmap[i] || 0, back = depth - 1;
    for (let z = -back; z <= front; z++) v.set(x, Y, z - maxH, z === front ? c : shade(c, 0.86), !!glow[i] && z === front);
  }
  return { vox: v, depth: depth + maxH };
}
export function bakeEmblem(vox, W, H, depth, px) {
  init();
  const ex = W + depth * KX + 1, ey = H + depth * KY + 1;
  const cw = Math.ceil(ex * px), ch = Math.ceil(ey * px);
  renderer.setSize(cw, ch, false);
  const { solid, glow } = mesh(vox, { jitter: 0.03, center: [-0.5, -0.5, 0.5] });
  const objs = [];
  if (solid) { const m = new THREE.Mesh(solid, MAT.solid()); m.material.roughness = 0.6; m.material.metalness = 0.0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; objs.push(m); }
  if (glow) { const m = new THREE.Mesh(glow, MAT.glow()); m.frustumCulled = false; objs.push(m); }
  objs.forEach((o) => scene.add(o));
  const sun = scene.userData.sun, cx = W / 2, cy = H / 2, cz = -depth / 2;
  sun.position.set(cx - 60, cy + 55, cz + 140); sun.target.position.set(cx, cy, cz);
  const R = Math.hypot(W, H, depth) / 2 + 2; Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 400 }); sun.shadow.camera.updateProjectionMatrix();
  const cam = new THREE.OrthographicCamera(0, ex, ey, 0, 0.1, 400); cam.position.set(0, 0, 100); cam.updateMatrixWorld();
  cam.projectionMatrix.makeOrthographic(0, ex, ey, 0, 0.1, 400, THREE.WebGLCoordinateSystem);
  const S = new THREE.Matrix4().set(1, 0, -KX, -KX * 100, 0, 1, -KY, -KY * 100, 0, 0, 1, 0, 0, 0, 0, 1);
  cam.projectionMatrix.multiply(S); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, cam);
  const out = document.createElement('canvas'); out.width = cw; out.height = ch;
  out.getContext('2d').drawImage(renderer.domElement, 0, 0);
  objs.forEach((o) => { scene.remove(o); o.geometry.dispose(); o.material.dispose(); });
  return out;
}
/** Sticker outline: a dark ring `r` px wide around the sprite's alpha (round brush), drawn behind it. */
export function outlineSprite(src, r, color = OUTLINE) {
  const pad = Math.ceil(r) + 1, out = document.createElement('canvas'); out.width = src.width + pad * 2; out.height = src.height + pad * 2;
  const g = out.getContext('2d');
  const sil = document.createElement('canvas'); sil.width = src.width; sil.height = src.height; const sg = sil.getContext('2d');
  sg.drawImage(src, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = color; sg.fillRect(0, 0, sil.width, sil.height);
  for (let a = 0; a < 48; a++) { const t = (a / 48) * Math.PI * 2; for (const k of [r, r * 0.66, r * 0.33]) g.drawImage(sil, pad + Math.cos(t) * k, pad + Math.sin(t) * k); }
  g.drawImage(src, pad, pad);
  return out;
}
