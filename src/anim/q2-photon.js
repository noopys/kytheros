// Q2 answer animation: "Sunlight's commute". A photon leaves the Sun's surface and races left->right across space while
// the solar system scrolls past (stars stretch into streaks, Mercury and Venus slide by). The minutes counter ticks up
// from 0 and the photon decelerates to land on Earth exactly when the count reaches the player's guess. Earth always
// arrives at the guess (whatever it is), so the scene never hints at the real answer.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { toObject, hash3, rng } from './voxel.js';
import { sunVox, prominence, rockyVox, MERCURY, VENUS, earthVox, glowSprite, emissiveObject } from './models-q2.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.75, outStart: 3.32 };
const PCOUNT = 3.0; const ease = (k) => 1 - (1 - k) ** PCOUNT;
const prog = (t) => ease(seg(t, TL.c0, TL.c1));
const speedN = (t) => (t < TL.c0 || t > TL.c1) ? 0 : (1 - seg(t, TL.c0, TL.c1)) ** (PCOUNT - 1);
export const UNIT = 'MIN';

export function createPhotonScene({ canvas, W, H, from = 0, to = 8, lite = false, ao = false }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = false;   // nothing to shadow in open space; avoids terminator acne on the spheres
  renderer.toneMapping = THREE.NeutralToneMapping;   // keeps the site palette saturated (ACES washes the golds out)
  const scene = new THREE.Scene();
  const half = 24, aspect = W / H, HW = half * aspect;                 // visible half-height / half-width (world units)
  const SPAN = 132;                                                    // world units scrolled over the whole trip
  const S = (t) => SPAN * prog(t);
  const PY = 2;                                                        // the photon's flight line (y)
  const tilt = new THREE.Group(); tilt.rotation.y = -0.32; scene.add(tilt);   // every body is turned a little so it reads as 3D

  // ---------- Sun (left, huge, self-lit) ----------
  const RS = 14;
  const sunG = new THREE.Group(); scene.add(sunG);
  const sunBody = emissiveObject(sunVox(RS), { jitter: 0.05 }, { top: 1, side: 0.9, front: 0.97, bottom: 0.8 });
  sunBody.children.forEach(m => m.material.color.setScalar(1.08)); sunG.add(sunBody);
  const proms = [[0.62, 7, 9, 3], [-0.7, 5, 7, 5]].map(([a, h, w, sd]) => {
    const p = emissiveObject(prominence(h, w, sd), {}, {}); p.children.forEach(m => m.material.color.setScalar(1.3));
    const holder = new THREE.Group(); holder.rotation.z = a; p.position.x = RS - 1.5; holder.add(p); sunG.add(holder); return { holder, p, a, ph: sd };
  });
  const sunHalo = glowSprite('#ffb030', RS * 3.6, 0.8); sunG.add(sunHalo);
  const sunCore = glowSprite('#fff1c0', RS * 2.6, 0.7); sunCore.position.z = RS + 1; sunG.add(sunCore);
  const SUN_X0 = -HW + 2.5;                                               // sun centre at t=0 (screen x)

  // ---------- rocky planets in the middle distance (cross the screen at 39% / 72% of the trip, like their orbits) ----------
  const mid = (vox, x0, f, y, z) => { const o = toObject(vox, { jitter: 0.05 }); o.position.set(0, y, z); tilt.add(o); return { o, x0, f }; };
  const mercury = mid(rockyVox(2.6, MERCURY, 4), 0, 0.55, 15, -30); mercury.x0 = 0.55 * SPAN * 0.39 + 6;
  const venus = mid(rockyVox(4.2, VENUS, 7), 0, 0.75, -11, -24); venus.x0 = 0.75 * SPAN * 0.72 - 11;
  for (const p of [mercury, venus]) p.o.children.forEach(m => { m.castShadow = false; });

  // ---------- Earth (arrives from the right, lit by the Sun from the left) ----------
  const RE = 8.2; const EARTH_X = HW - RE - 1.2;                       // final screen x of Earth's centre
  const earthG = new THREE.Group(); scene.add(earthG);
  const earthSpin = new THREE.Group(); earthSpin.rotation.z = 0.41; earthG.add(earthSpin);
  const earthBody = toObject(earthVox(RE), { jitter: 0.04 }); earthSpin.add(earthBody);
  // day/night: bake a soft terminator into Earth's vertex colours each frame (sun from the left), city lights on the night side
  const eGeo = earthBody.children[0].geometry; const eBase = eGeo.attributes.color.array.slice(); const ePos = eGeo.attributes.position;
  const SUND = new THREE.Vector3(-1, 0.22, 0.32).normalize(); const _v = new THREE.Vector3(); const _q = new THREE.Quaternion();
  const night = (k) => { const e = clamp01((k + 0.25) / 0.6); return e * e * (3 - 2 * e); };
  function shadeEarth() { earthSpin.updateMatrixWorld(); _q.setFromRotationMatrix(earthSpin.matrixWorld); const c = eGeo.attributes.color.array;
    for (let i = 0; i < ePos.count; i++) { _v.fromBufferAttribute(ePos, i).normalize().applyQuaternion(_q); const k = 0.16 + 0.84 * night(_v.dot(SUND));
      c[i * 3] = eBase[i * 3] * k; c[i * 3 + 1] = eBase[i * 3 + 1] * k; c[i * 3 + 2] = eBase[i * 3 + 2] * (0.25 + 0.75 * k); }
    eGeo.attributes.color.needsUpdate = true; }
  const atmo = glowSprite('#5fd4f4', RE * 3.4, 0.5); atmo.position.z = -RE - 2; earthG.add(atmo);
  const atmoRim = glowSprite('#8fe4ff', RE * 2.5, 0.0); atmoRim.position.set(-RE * 0.9, 0, -RE); earthG.add(atmoRim);   // dayside flare on arrival

  // ---------- starfield: 3 parallax layers of voxel stars; they stretch into streaks with speed ----------
  const starMat = new THREE.MeshBasicMaterial({ vertexColors: false, color: '#ffffff', toneMapped: false });
  const layers = [[46, 0.05, 0.32, -60], [30, 0.13, 0.42, -50], [16, 0.28, 0.55, -40]].map(([n, f, s, z], li) => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), starMat, n); m.frustumCulled = false; scene.add(m);
    const cols = ['#dfe6ff', '#ffffff', '#ffe9b0', '#c9c4ff', '#9fd8ff'];
    const pts = Array.from({ length: n }, (_, i) => { m.setColorAt(i, new THREE.Color(cols[Math.floor(hash3(i, li, 3) * cols.length)])); return [hash3(i, li, 1) * 2 - 1, (hash3(i, li, 2) * 2 - 1) * half * 1.05, s * (0.7 + hash3(i, li, 4) * 0.6)]; });
    m.instanceColor.needsUpdate = true; return { m, f, z, pts };
  });

  // ---------- the photon: a white-hot voxel core with a golden light-wave ribbon trailing behind it ----------
  const photon = new THREE.Group(); scene.add(photon);
  const coreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.5, 1.2), toneMapped: false });
  const core = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), coreMat); photon.add(core);
  const shellMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd84a'), toneMapped: false, transparent: true, opacity: 0.55, depthWrite: false });
  const shell = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 2.6), shellMat); photon.add(shell);
  const pGlow = glowSprite('#ffe9a0', 13, 1); photon.add(pGlow);
  const pGlow2 = glowSprite('#ffffff', 5, 0.9); photon.add(pGlow2);
  const NT = 90; const trailMat = new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, depthWrite: false, opacity: 0.95 });
  const trail = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), trailMat, NT); trail.frustumCulled = false; scene.add(trail);
  const tc = new THREE.Color(); const TCOL = ['#ffffff', '#fff1a8', '#ffd84a', '#ffc21a', '#ff8a1f', '#ff5a3a'];
  const NS = 40; const sparkMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff1a8'), toneMapped: false });
  const sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), sparkMat, NS); sparks.frustumCulled = false; scene.add(sparks);
  const R = rng(17); const sparkSeed = Array.from({ length: NS }, () => [R(), R(), R(), R()]);
  // arrival burst: ring of voxel sparks on Earth's day side
  const NB = 36; const burstMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.2, 0.9), toneMapped: false });
  const burst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), burstMat, NB); burst.frustumCulled = false; scene.add(burst);
  const flash = glowSprite('#fff4c8', 1, 0); scene.add(flash);

  // ---------- lights + camera (light comes from the Sun: left) ----------
  scene.add(new THREE.HemisphereLight('#b8b4ff', '#1a1640', 0.55));
  const sun = new THREE.DirectionalLight('#fff0d0', 4.2); sun.position.set(-80, 22, 34); sun.castShadow = false;
  scene.add(sun);
  const rim = new THREE.DirectionalLight('#7a8cff', 0.5); rim.position.set(60, -10, 30); scene.add(rim);
  const cam = new THREE.OrthographicCamera(-HW, HW, half, -half, 1, 800);
  const target = new THREE.Vector3(0, 4, 0); cam.position.copy(target).addScaledVector(new THREE.Vector3(0, 0.12, 1).normalize(), 300); cam.lookAt(target); cam.updateProjectionMatrix();
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (ao && !lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 1.6, distanceExponent: 1.5, thickness: 2, scale: 1.1, samples: 12 }); gt.blendIntensity = 0.6; composer.addPass(gt); }
  composer.addPass(new OutputPass());
  // soft edge mask (premultiplied: scale rgb and alpha) so glows never show the canvas rectangle against the page sky
  composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null }, asp: { value: aspect } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); float ex = smoothstep(0.0, 0.07, vUv.x) * smoothstep(0.0, 0.07, 1.0 - vUv.x); float ey = smoothstep(0.0, 0.06, vUv.y) * smoothstep(0.0, 0.10, 1.0 - vUv.y); float m = ex * ey; gl_FragColor = vec4(c.rgb * m, c.a * m); }' }));

  const dummy = new THREE.Object3D();
  // the minutes counter: ease-out (power 1.5), floored so it lands on the guess exactly as the photon touches Earth
  const kc = (t) => 1 - (1 - seg(t, TL.c0, TL.c1)) ** 1.5;
  const countAt = (t) => { const v = from + (to - from) * kc(t); return t >= TL.c1 ? to : (to >= from ? Math.floor(v + 1e-9) : Math.ceil(v - 1e-9)); };
  // seconds since the counter last ticked (each new minute gives the photon a little pulse)
  const sinceTick = (t) => { const span = Math.abs(to - from); if (span < 1 || t < TL.c0) return 9; const c = Math.abs(countAt(t) - from); if (c < 1) return 9;
    const k = 1 - Math.max(0, 1 - c / span) ** (1 / 1.5); return t - (TL.c0 + k * (TL.c1 - TL.c0)); };
  const PX0 = SUN_X0 + RS + 1.8, PX1 = EARTH_X - RE - 1.5;
  const px = (t) => PX0 + (PX1 - PX0) * prog(t) ** 1.6;                // screen x of the photon (world scrolls too)
  function update(t) {
    const sc = S(t), sp = speedN(t), pr = prog(t), ts = t - TL.c1;
    const settle = ts > 0 ? Math.exp(-5 * ts) * Math.sin(ts * 12) : 0;
    // Sun: slides away left (a bit slower than the near layer so it lingers), slowly turning and boiling
    sunG.position.set(SUN_X0 - sc * 0.11 - 14 * pr ** 4, PY + 1, -20); sunBody.rotation.z = t * 0.05;
    proms.forEach(({ holder, p, a, ph }) => { const k = 0.85 + 0.25 * Math.sin(t * 3 + ph); p.scale.set(k, 1, 1); holder.rotation.z = a + 0.05 * Math.sin(t * 1.3 + ph); });
    sunHalo.material.opacity = (0.75 + 0.07 * Math.sin(t * 5)) * (1 - 0.7 * pr); sunCore.material.opacity = 0.6 * (1 - 0.6 * pr);
    for (const p of [mercury, venus]) { p.o.position.x = p.x0 - p.f * sc; p.o.rotation.y = t * 0.4; }
    // Earth: x = EARTH_X + SPAN*(1-prog)
    earthG.position.set(EARTH_X + (SPAN - sc) + (ts > 0 ? 0 : 0), PY + 0.5, 0); earthSpin.rotation.y = 0.6 + t * 0.35; shadeEarth();
    // stars: wrap horizontally, stretch with speed
    for (const L of layers) { const span = HW * 2 + 12; L.pts.forEach(([u, y, s], i) => {
      const x = ((u * span / 2 - sc * L.f) % span + span * 1.5) % span - span / 2; const stretch = 1 + sp * 26 * L.f;
      dummy.position.set(x + stretch * s * 0.5, y, L.z); dummy.scale.set(s * stretch, s / (1 + 0.25 * (stretch - 1)) , s); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); L.m.setMatrixAt(i, dummy.matrix); });
      L.m.instanceMatrix.needsUpdate = true; }
    // photon
    const x = px(t), bob = 0.35 * Math.sin(t * 9) * (0.3 + 0.7 * sp); const y = PY + bob - 0.6 * settle;
    photon.position.set(x, y, 6); core.rotation.set(t * 3, t * 4, 0); shell.rotation.set(-t * 2, t * 1.5, t);
    const st = Math.abs(to - from) <= 60 ? sinceTick(t) : 9; const tick = st < 0.22 ? (1 - st / 0.22) ** 2 : 0;
    const pulse = 1 + 0.08 * Math.sin(t * 20) + 0.45 * tick; pGlow.scale.setScalar(13 * pulse * (1 + 0.5 * sp)); shell.scale.setScalar(1 + 0.08 * Math.sin(t * 16) + 0.5 * tick); pGlow2.scale.setScalar(5 * (1 + 0.6 * tick));
    // trail: a light wave (sine ribbon) whose length follows speed; colour cools from white to orange
    const len = 2 + 52 * Math.min(1, sp * 1.3) + (t < TL.c0 ? 0 : 0); const ph = sc * 0.9;
    for (let i = 0; i < NT; i++) { const k = i / (NT - 1); const d = k * len; if (d < 0.6) { dummy.scale.setScalar(0); dummy.updateMatrix(); trail.setMatrixAt(i, dummy.matrix); continue; }
      const amp = 1.5 * Math.sin(Math.min(1, d / 6) * Math.PI / 2) * (1 - k * 0.5);
      dummy.position.set(x - d, y + amp * Math.sin(d * 0.7 - ph), 6); const s = (1.05 - k * 0.75); dummy.scale.setScalar(Math.max(0.12, s)); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); trail.setMatrixAt(i, dummy.matrix);
      tc.set(TCOL[Math.min(TCOL.length - 1, Math.floor(k * TCOL.length))]).multiplyScalar(1.25 - k * 0.6); trail.setColorAt(i, tc); }
    trail.instanceMatrix.needsUpdate = true; trail.instanceColor.needsUpdate = true;
    // sparks shed behind the photon (more when fast)
    for (let i = 0; i < NS; i++) { const [a, b, c, d] = sparkSeed[i]; const life = 0.5; const age = ((t + a * life) % life) / life; const on = hash3(i, Math.floor((t + a * life) / life), 1) < 0.25 + sp;
      const s = on && t > TL.c0 * 0.5 ? 0.55 * (1 - age) : 0; dummy.position.set(x - 1 - age * (4 + 14 * sp + 2 * b), y + (b - 0.5) * 5 * age + (c - 0.5) * 2, 6 + (d - 0.5) * 3);
      dummy.scale.setScalar(s); dummy.rotation.set(0, 0, age * 3); dummy.updateMatrix(); sparks.setMatrixAt(i, dummy.matrix); }
    sparks.instanceMatrix.needsUpdate = true;
    // arrival: flash + spark ring + dayside flare (starts just as the photon touches Earth)
    const ta = t - (TL.c1 - 0.05); const ex = earthG.position.x - RE - 0.4;
    for (let i = 0; i < NB; i++) { const th = i / NB * Math.PI * 2 + 0.2 * hash3(i, 2, 2); const rr = ta > 0 ? 1 + ta * (9 + 5 * hash3(i, 1, 1)) : 0; const life = 0.7;
      const s = ta > 0 && ta < life ? 0.9 * (1 - ta / life) : 0; dummy.position.set(ex - Math.abs(Math.cos(th)) * rr * 0.55, y + Math.sin(th) * rr, 6 + Math.cos(th) * 2);
      dummy.scale.setScalar(s); dummy.rotation.set(0, 0, th); dummy.updateMatrix(); burst.setMatrixAt(i, dummy.matrix); }
    burst.instanceMatrix.needsUpdate = true;
    const fk = ta > 0 ? Math.exp(-3.2 * ta) : 0; flash.position.set(ex, y, 8); flash.scale.setScalar(4 + 26 * (ta > 0 ? Math.min(1, ta * 4) : 0)); flash.material.opacity = 0.95 * fk;
    atmoRim.material.opacity = ta > 0 ? 0.25 + 0.6 * fk : 0; atmo.material.opacity = 0.45 + (ta > 0 ? 0.25 * fk + 0.1 : 0);
    const absorbed = ta > 0 ? clamp01(ta * 5) : 0; core.scale.setScalar(1 - 0.55 * absorbed); shell.material.opacity = 0.55 * (1 - absorbed);
    pGlow.material.opacity = 1 - 0.55 * absorbed;
    const count = countAt(t);
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
export const createScene = createPhotonScene;
