// Daily Dash win celebration (2026-11-21): a gold voxel trophy drops into the stage, lands with a flash + screen
// shake, bursts gold voxel confetti and spins to a stop facing the player (~2.8 s), then rendering stops (the last frame
// stays on the canvas). Lazy-loaded by dash.js only on the win screen. Same voxel kit as the answer animations
// (baked AO, site palette). Reduced motion or `burst: false` (e.g. a reload) -> just the settled trophy, one frame.
// No WebGL -> returns false and the caller keeps its plain ★.
import * as THREE from 'three';
import { Vox, mesh, MAT, rng } from './anim/voxel.js';

const G = { hi: '#fff1a0', y: '#ffd23f', Y: '#f2a900', d: '#c47800', dd: '#8a5200' };
const CONF = ['#ffd23f', '#fff1a0', '#f2a900', '#ffffff', '#ff5c8a', '#a99bff', '#5fd4f4'];

function trophy() {
  const v = new Vox();
  const ring = (y, r, c, hollow = false) => { for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) { const d = Math.hypot(x, z); if (d <= r + 0.35 && (!hollow || d > r - 1.2)) v.set(x, y, z, typeof c === 'function' ? c(x, z) : c); } };
  const shade = (x, z) => (x < 0 && z > 0) || x + z < -3 ? G.hi : x > 2 ? G.Y : G.y;
  // plinth
  for (let y = 0; y <= 2; y++) ring(y, 6, y === 2 ? '#565c74' : '#3a3f52');
  for (let x = -2; x <= 2; x++) v.set(x, 1, 7, '#ffd23f');                      // gold plate on the plinth
  ring(3, 4, G.d); ring(4, 3, G.Y);                                             // base
  for (let y = 5; y <= 8; y++) ring(y, 1, y === 8 ? G.Y : G.y);                 // stem
  ring(9, 3, G.Y); ring(10, 4, shade);
  for (let y = 11; y <= 18; y++) ring(y, Math.round(4 + (y - 10) * 0.32), shade, y > 11);   // cup
  ring(19, 7, G.hi, true);                                                      // rim
  for (let y = 12; y <= 17; y++) for (const s of [-1, 1]) { const x = s * (7 + (y > 13 && y < 16 ? 2 : 1)); v.set(x, y, 0, G.Y); if (y === 12 || y === 17) v.set(x - s, y, 0, G.Y); }   // handles
  for (const [x, y] of [[0, 16], [-1, 15], [0, 15], [1, 15], [0, 14], [-2, 15], [2, 15], [-1, 13], [1, 13]]) v.set(x, y, 6, '#fffbe0', true);   // star emblem
  return v;
}
const isReduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

/** Plays (or just shows) the trophy in `host` (positioned element). Returns a stop() fn, or false without WebGL. */
export function celebrate(host, { burst = true, shakeEl = null } = {}) {
  let renderer;
  try {
    const probe = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl');
    if (!probe) return false;
    probe.getExtension('WEBGL_lose_context')?.loseContext();
    const cv = document.createElement('canvas'); cv.className = 'dashwin-cv'; cv.setAttribute('aria-hidden', 'true');
    host.appendChild(cv);
    const W = host.clientWidth, H = host.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: dpr < 2 });
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); renderer.setClearColor(0, 0);
    renderer.toneMapping = THREE.NoToneMapping;
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight('#fff6e0', '#3a3266', 1.25));
    const sun = new THREE.DirectionalLight('#ffffff', 1.9); sun.position.set(-30, 60, 50); scene.add(sun);
    const rim = new THREE.DirectionalLight('#a99bff', 0.8); rim.position.set(40, 20, -40); scene.add(rim);
    const cam = new THREE.PerspectiveCamera(30, W / H, 1, 1000); cam.position.set(0, 16, 78); cam.lookAt(0, 10, 0);
    const { solid, glow } = mesh(trophy(), { jitter: 0.05 });
    const tg = new THREE.Group(); scene.add(tg);
    if (solid) { const m = new THREE.Mesh(solid, MAT.solid()); m.material.roughness = 0.55; m.material.metalness = 0.15; tg.add(m); }
    if (glow) tg.add(new THREE.Mesh(glow, MAT.glow()));
    // confetti: one instanced cube mesh
    const N = 140, r = rng(7), cube = new THREE.BoxGeometry(1, 1, 0.4);
    const conf = new THREE.InstancedMesh(cube, new THREE.MeshStandardMaterial({ roughness: 0.6 }), N); conf.frustumCulled = false; scene.add(conf);
    const P = Array.from({ length: N }, (_, i) => { const a = r() * Math.PI * 2, up = 0.35 + r() * 0.9, sp = 26 + r() * 34;
      conf.setColorAt(i, new THREE.Color(CONF[i % CONF.length]));
      return { v: [Math.cos(a) * sp * (1 - up * 0.5), up * sp + 10, Math.sin(a) * sp * 0.6], s: [r() * 9, r() * 9, r() * 9], k: 0.7 + r() * 0.9 }; });
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), T = new THREE.Vector3();
    const flash = document.createElement('div'); flash.className = 'dashwin-flash'; host.appendChild(flash);
    const LAND = 0.55, D = 2.8;
    const pose = (t) => {
      // drop with gravity, land at LAND with squash, one small bounce
      let y, sq = 0;
      if (t < LAND) { const k = t / LAND; y = 70 * (1 - k * k); }
      else { const u = t - LAND; y = Math.max(0, 9 * u * Math.exp(-6 * u) * 4); sq = Math.exp(-7 * u) * Math.sin(u * 22) * 0.22; }
      tg.position.set(0, y - 2, 0);
      tg.scale.set(1 + sq, 1 - sq, 1 + sq);
      // fast spin that eases out to exactly 2 full turns at D (faces the player when it settles)
      const k = Math.min(1, t / D); tg.rotation.y = Math.PI * 4 * (1 - (1 - k) ** 3);
      // confetti from the landing point
      const ct = t - LAND;
      for (let i = 0; i < N; i++) {
        const p = P[i];
        if (ct <= 0) { M.makeScale(0, 0, 0); conf.setMatrixAt(i, M); continue; }
        T.set(p.v[0] * ct, 14 + p.v[1] * ct - 30 * ct * ct, p.v[2] * ct);
        E.set(p.s[0] * ct, p.s[1] * ct, p.s[2] * ct); Q.setFromEuler(E);
        const fade = Math.max(0, 1 - Math.max(0, ct - 1.4) / 0.8); S.setScalar(p.k * fade);
        M.compose(T, Q, S); conf.setMatrixAt(i, M);
      }
      conf.instanceMatrix.needsUpdate = true; if (conf.instanceColor) conf.instanceColor.needsUpdate = true;
      // flash + shake on landing
      const f = ct > 0 ? Math.exp(-ct * 7) : 0; flash.style.opacity = (0.75 * f).toFixed(3);
      if (shakeEl) { const a = ct > 0 && ct < 0.45 ? 7 * Math.exp(-ct * 9) : 0; shakeEl.style.transform = a ? `translate(${(Math.sin(ct * 90) * a).toFixed(1)}px, ${(Math.cos(ct * 77) * a * 0.6).toFixed(1)}px)` : ''; }
    };
    let raf = 0, stopped = false;
    const stop = () => { if (stopped) return; stopped = true; cancelAnimationFrame(raf); if (shakeEl) shakeEl.style.transform = ''; flash.style.opacity = 0; };
    if (!burst || isReduced()) { pose(D); renderer.render(scene, cam); stop(); }
    else {
      const t0 = performance.now();
      const loop = () => { if (stopped) return; const t = Math.min(D, (performance.now() - t0) / 1000); pose(t); renderer.render(scene, cam); if (t >= D) return stop(); raf = requestAnimationFrame(loop); };
      raf = requestAnimationFrame(loop);
    }
    return () => { stop(); try { renderer.dispose(); renderer.forceContextLoss?.(); } catch {} cv.remove(); flash.remove(); };
  } catch (e) { try { renderer?.dispose(); } catch {} return false; }
}
