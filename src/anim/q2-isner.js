// Nov 23 Q2 answer animation: "Games without end" (Isner vs Mahut, Wimbledon 2010).
// Night on the Wimbledon grass under the floodlights: a towering, crew-cut John Isner (USA) and a lean, curly-haired Nicolas Mahut
// (France, tricolour headband) rally under the clock while a stack of tennis balls rains down beside the court, one ball per game,
// and builds into a cannonball pyramid. The last ball lands exactly on the player's number, gold-and-purple confetti pops, and both
// raise their rackets. The pyramid is always sized to the guess, so the scene never hints at the answer.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { toObject, hash3 } from './voxel.js';
import { TC, ISNER, MAHUT, tennisPlayer, court, net, umpireChair, backWall, crowdRow, terrace, flagUS, flagFR, floodlight, scoreboardClock, clockHand } from './models-n23q2.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const lerp = (a, b, k) => a + (b - a) * k;
// timeline (seconds): 3.6 s including fade in/out. The count runs c0 -> c1 (ease-out), then the salute + hold.
const FALL = 0.3;
export const TL = { D: 3.6, inEnd: 0.22, c0: FALL + 0.05, c1: 2.75, outStart: 3.32 };
export const UNIT = 'GAMES';

// ---- rally choreography (poses are pure functions of time-to-contact, so the ball can be sourced from the racket) ----
// pose = [upper arm angle, forearm bend, torso lean, stride, torso twist]
const READY = [0.4, 0.85, -0.06, 0, 0], BACK = [-0.85, 0.15, 0.1, -1, 0.35], HIT = [0.85, 0.35, -0.2, 1, -0.2], FOLLOW = [2.2, 0.7, -0.12, 0.6, -0.5];
const KEYS = [[-0.62, READY], [-0.42, READY], [-0.16, BACK], [0, HIT], [0.18, FOLLOW], [0.44, READY], [0.62, READY]];
const poseAt = (tc) => {
  let i = 0; while (i < KEYS.length - 2 && tc > KEYS[i + 1][0]) i++;
  const [t0, a] = KEYS[i], [t1, b] = KEYS[i + 1]; const k = clamp01((tc - t0) / (t1 - t0)); const e = i === 2 ? k * k : smooth(k);
  return a.map((v, j) => lerp(v, b[j], e));
};
const TP = 0.55, TH0 = 0.36;                       // seconds between hits; first contact (Isner)
const hitTimes = (who) => (who === 0 ? TH0 : TH0 + TP);   // player's first contact; repeats every 2*TP
const tcOf = (t, who) => { const per = 2 * TP, t0 = hitTimes(who); const k = Math.round((t - t0) / per); return t - (t0 + k * per); };

export function createScene({ canvas, W, H, from = 0, to = 100, lite = false }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = Math.max(0, Math.min(Math.round(from) || 0, to));
  const N = to;
  const PC = N <= 12 ? 1.5 : 1.9;
  const ease = (k) => 1 - (1 - k) ** PC, easeInv = (e) => 1 - (1 - e) ** (1 / PC);
  const prog = (t) => ease(seg(t, TL.c0, TL.c1));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const disposables = [];
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.84 }); const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(solidMat, glowMat);
  const obj = (v, o = {}) => toObject(v, { jitter: 0.045, ...o }, { solid: solidMat, glow: glowMat });
  const put = (parent, o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); parent.add(o); return o; };

  // ---------- the venue (court group, turned so the net runs diagonally) ----------
  const CY = 0.26;
  const C = new THREE.Group(); C.rotation.y = CY; scene.add(C);
  put(C, obj(court(), { jitter: 0.025 }));
  put(C, obj(net(), { jitter: 0.02 }));
  put(C, obj(umpireChair(), { jitter: 0.03 }), 2, -0.5, -17);
  // back wall + terraces + crowd
  const WZ = -22;
  put(C, obj(backWall(-60, 60, 12), { jitter: 0.04 }), 0, -0.5, WZ);
  const rows = [];
  for (let r = 0; r < 2; r++) {
    put(C, obj(terrace(-60, 60, 5, 11 + r * 5, r % 2 ? '#1a2152' : '#202a62'), { jitter: 0.03 }), 0, -0.5, WZ - 2 - r * 5);
    const g = new THREE.Group(); put(C, g, 0, 10.5 + r * 5, WZ - 3 - r * 5 + 1.5); rows.push(g);
    g.add(obj(crowdRow(-58, 58, 31 + r * 7, true), { jitter: 0.05 }));
  }
  const clockG = put(C, obj(scoreboardClock(), { jitter: 0.02 }), 44, 33, WZ - 6.5);
  const hourH = obj(clockHand(5, '#1b1420'), { jitter: 0, castShadow: false }), minH = obj(clockHand(7, '#1b1420'), { jitter: 0, castShadow: false });
  const hubH = new THREE.Group(), hubM = new THREE.Group(); hubH.add(hourH); hubM.add(minH); hubH.position.z = 1.2; hubM.position.z = 1.8; clockG.add(hubH, hubM);
  // flags behind each baseline + floodlights
  const fUS = put(C, obj(flagUS(), { jitter: 0.02 }), -34, 15.5, WZ + 3), fFR = put(C, obj(flagFR(), { jitter: 0.02 }), 22, 15.5, WZ + 3);
  put(C, obj(floodlight(36), { jitter: 0.02 }), -50, 0, WZ - 18); put(C, obj(floodlight(36), { jitter: 0.02 }), 50, 0, WZ - 18);

  // ---------- players ----------
  const mk = (cfg, x, yaw, mirror) => {
    const P = tennisPlayer(cfg); const D = P.dims;
    const root = new THREE.Group(); put(C, root, x, 0, 0); root.rotation.y = yaw; root.scale.setScalar(1.3);
    const flip = new THREE.Group(); flip.scale.x = mirror ? -1 : 1; root.add(flip);
    const hip = put(flip, new THREE.Group(), 0, D.legH + 0.5, 0);
    const lN = put(hip, obj(P.legN, { jitter: 0.03 })), lF = put(hip, obj(P.legF, { jitter: 0.03 }));
    const tor = new THREE.Group(); hip.add(tor);
    tor.add(obj(P.torso, { jitter: 0.03 }));
    const head = put(tor, new THREE.Group(), 0, D.torsoH + 1, 0); head.add(obj(P.head, { jitter: 0.03 }));
    const shN = put(tor, new THREE.Group(), 0.5, D.shoulderY, 3), shF = put(tor, new THREE.Group(), 0.5, D.shoulderY, -3);
    shN.add(obj(P.upN, { jitter: 0.03 })); shF.add(obj(P.armF, { jitter: 0.03 }));
    const elb = put(shN, new THREE.Group(), 0, -Math.round(cfg.upL), 0); elb.add(obj(P.foN, { jitter: 0.02 }));
    const mark = put(elb, new THREE.Object3D(), P.racketMark[0], P.racketMark[1], 2.2);
    return { cfg, D, root, flip, hip, lN, lF, tor, head, shN, shF, elb, mark, mirror };
  };
  const A = mk(ISNER, -27, -0.62, false), B = mk(MAHUT, 27, 0.42, true);
  const players = [A, B];
  const applyPose = (pl, tc, t, cel) => {
    const [u, f, lean, st, tw] = poseAt(tc);
    const w = cel;                                           // salute blend 0..1
    pl.shN.rotation.z = lerp(u, 2.85, w); pl.elb.rotation.z = lerp(f, 0.05, w);
    pl.shF.rotation.z = lerp(-0.35 * u + 0.1, 2.6, w); pl.shF.rotation.x = lerp(0, 0.1, w);
    pl.tor.rotation.z = lerp(lean, -0.04, w); pl.tor.rotation.y = lerp(tw * 0.5, 0, w);
    pl.lN.rotation.z = lerp(0.3 * st, 0.1, w); pl.lF.rotation.z = lerp(-0.3 * st, -0.1, w);
    pl.head.rotation.z = lerp(0.05 - lean * 0.6, 0.12, w); pl.head.rotation.y = pl.mirror ? 0.25 : -0.75;
    const hop = w > 0 ? 0.7 * Math.abs(Math.sin((t - 2.7) * 9)) * w : 0.28 * Math.abs(Math.sin(t * 10 + (pl.mirror ? 1 : 0)));
    pl.hip.position.y = pl.D.legH + 0.5 + hop;
  };
  // where each racket meets the ball (contact pose), in world space
  const hitPos = players.map((pl) => { applyPose(pl, 0, 0, 0); pl.hip.position.y = pl.D.legH + 0.5; scene.updateMatrixWorld(true); return pl.mark.getWorldPosition(new THREE.Vector3()); });

  // ---------- rally ball + the ball pyramid (one ball per game) ----------
  const ballGeo = (() => { const g = new THREE.IcosahedronGeometry(1, 2); const pos = g.attributes.position; const col = new Float32Array(pos.count * 3);
    const a = new THREE.Color(TC.ball), b = new THREE.Color(TC.ballSeam), n = new THREE.Vector3();
    for (let i = 0; i < pos.count; i += 3) { n.set(0, 0, 0); for (let k = 0; k < 3; k++) n.add(new THREE.Vector3().fromBufferAttribute(pos, i + k)); n.normalize();
      const s = Math.abs(n.y - 0.5 * Math.sin(2 * Math.atan2(n.z, n.x))) < 0.14 || Math.abs(n.y + 0.5 * Math.sin(2 * Math.atan2(n.z, n.x))) < 0.0; const c = s ? b : a; for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g; })(); disposables.push(ballGeo);
  const ballMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, flatShading: true, emissive: '#3c4a0a', emissiveIntensity: 0.55 }); disposables.push(ballMat);
  const rally = new THREE.Mesh(ballGeo, ballMat); rally.castShadow = true; rally.scale.setScalar(1.5); scene.add(rally);

  // a round stepped mound of balls (cannonball nesting: every layer sits in the pockets of the one below, and shrinks by one ball each step).
  // The mound is built for exactly N balls: bottom layer first, each layer centre-out, so any N gives a clean cone with a filled top disc.
  const mound = (RB) => { const out = [];
    for (let j = 0; RB - j >= 0; j++) { const rad = RB - j, off = j & 1 ? 1 : 0, lay = [];
      for (let i = -Math.ceil(rad) - 1; i <= Math.ceil(rad) + 1; i++) for (let k = -Math.ceil(rad) - 1; k <= Math.ceil(rad) + 1; k++) {
        const x = (i + off * 0.5) * 2, z = (k + off * 0.5) * 2; const d = Math.hypot(x, z); if (d <= rad * 2 + 0.01) lay.push({ x, y: 1 + j * Math.SQRT2, z, d: d + hash3(i, k, j) * 0.3 }); }
      lay.sort((p, q) => p.d - q.d); out.push(...lay); }
    return out; };
  let RBu = 0, unit = mound(0); while (unit.length < N && RBu < 40) { RBu += 0.5; unit = mound(RBu); }
  const R = Math.min(4.2, 11.5 / (2 * RBu + 1));
  const HEAP = new THREE.Vector3(4, -0.5, 40);
  const slots = unit.slice(0, N).map((p) => ({ x: p.x * R, y: p.y * R, z: p.z * R }));
  const heap = new THREE.InstancedMesh(ballGeo, ballMat, Math.max(1, N)); heap.castShadow = true; heap.receiveShadow = true; heap.frustumCulled = false; scene.add(heap);
  const rot = Array.from({ length: Math.max(1, N) }, (_, i) => new THREE.Euler(hash3(i, 1, 1) * 6.28, hash3(i, 2, 1) * 6.28, hash3(i, 3, 1) * 6.28));
  const land = Array.from({ length: N }, (_, i) => TL.c0 + easeInv(Math.min(0.9999, (i + 0.56) / N)) * (TL.c1 - TL.c0));
  const dummy = new THREE.Object3D();
  if (N === 0) heap.visible = false;
  // pedestal: a low purple-and-green Wimbledon crate-pad under the stack
  const padSize = (4 * RBu + 2) * R + 2.4; const pad = new THREE.Mesh(new THREE.CylinderGeometry(padSize * 0.5, padSize * 0.56, 0.9, 10), new THREE.MeshStandardMaterial({ color: '#4b2a7a', roughness: 0.8 })); disposables.push(pad.geometry, pad.material);
  pad.position.set(HEAP.x, HEAP.y + 0.4, HEAP.z); pad.visible = N > 0; pad.receiveShadow = true; pad.castShadow = true; scene.add(pad);
  const padTop = HEAP.y + 0.85;

  // ---------- confetti + sparkle when the last ball lands ----------
  const NC = 34; const conf = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), NC); conf.frustumCulled = false; scene.add(conf); disposables.push(conf.geometry, conf.material);
  const cCols = ['#ffc21a', '#ffd23f', '#7a45b4', '#f6f6f2', '#4fc24a', '#ffc21a'].map((c) => new THREE.Color(c));
  const cDir = Array.from({ length: NC }, (_, i) => { const a = (i / NC) * Math.PI * 2 + hash3(i, 5, 5); const sp = 16 + hash3(i, 6, 5) * 22; return [Math.cos(a) * sp * 0.9, 18 + hash3(i, 7, 5) * 14, Math.sin(a) * sp * 0.5 + 2, hash3(i, 8, 5) * 6]; });
  for (let i = 0; i < NC; i++) conf.setColorAt(i, cCols[i % cCols.length]);

  // ---------- glow (lamps) ----------
  const gTex = (() => { const n = 64, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2); const a = Math.max(0, 1 - r) ** 2.2; const i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
    const t = new THREE.DataTexture(d, n, n); t.needsUpdate = true; return t; })(); disposables.push(gTex);
  const pxPerUnit = H / 100;
  const lampPts = new THREE.BufferGeometry(); const lampPos = [];
  for (const sx of [-50, 50]) { const p = new THREE.Vector3(sx + 0.5, 39, WZ - 17.5); C.localToWorld(p); lampPos.push(p.x, p.y, p.z); }
  lampPts.setAttribute('position', new THREE.Float32BufferAttribute(lampPos, 3));
  const lampM = new THREE.PointsMaterial({ size: 26 * pxPerUnit, sizeAttenuation: false, map: gTex, color: '#fff2c0', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const lamps = new THREE.Points(lampPts, lampM); lamps.frustumCulled = false; scene.add(lamps); disposables.push(lampPts, lampM);

  // ---------- lights + camera ----------
  scene.add(new THREE.HemisphereLight('#b4c0ff', '#243060', 1.15));
  const key = new THREE.DirectionalLight('#f2f4ff', 2.3); key.position.set(-30, 80, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -52, right: 52, top: 52, bottom: -52, near: 1, far: 300 }); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.05; key.shadow.radius = 3; scene.add(key);
  const fill = new THREE.DirectionalLight('#ffd9a0', 0.55); fill.position.set(60, 25, 50); scene.add(fill);
  const heapL = new THREE.PointLight('#fff0a0', 22, 40, 1.5); heapL.position.set(HEAP.x, 14, HEAP.z + 6); scene.add(heapL);
  const half = 44, aspect = W / H; const cam = new THREE.OrthographicCamera(-half * aspect, half * aspect, half, -half, 1, 900);
  const dir = new THREE.Vector3(0, 0.42, 1).normalize(); const target = new THREE.Vector3(0, 21, 4);
  const place = (t) => { target.set(1.5 - 3 * smooth(seg(t, 0, TL.D)), 21, 4); cam.position.copy(target).addScaledVector(dir, 400); cam.lookAt(target); };
  place(0); cam.updateProjectionMatrix();
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 1.6, distanceExponent: 1.5, thickness: 2, scale: 1.1, samples: 12 }); gt.blendIntensity = 0.65; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const GROUND = 0.65;
  function rallyBall(t) {
    // hit k happens at TH0 + k*TP, player k%2 hits (0 = Isner)
    const k = Math.floor((t - TH0) / TP);
    if (t < TH0) { const a = hitPos[0]; const k0 = (TH0 - t) / TH0; rally.position.set(a.x, a.y + 16 * k0 * k0, a.z); return true; }
    const a = hitPos[k & 1], b = hitPos[(k + 1) & 1]; const u = (t - (TH0 + k * TP)) / TP; const bu = 0.62;
    let y; if (u < bu) { const v = u / bu; y = lerp(a.y, GROUND, v) + 12 * 4 * v * (1 - v); } else { const v = (u - bu) / (1 - bu); y = lerp(GROUND, b.y, v) + 6 * 4 * v * (1 - v); }
    rally.position.set(lerp(a.x, b.x, u), y, lerp(a.z, b.z, u)); return true;
  }

  function update(t) {
    place(t);
    const p = prog(t); const ts = t - TL.c1;
    const cel = smooth(seg(t, TL.c1 - 0.18, TL.c1 + 0.2));
    players.forEach((pl, i) => applyPose(pl, tcOf(t, i), t, cel));
    scene.updateMatrixWorld(true);
    rallyBall(t); const rs = 1 - smooth(seg(t, TL.c1 - 0.12, TL.c1 + 0.12)); rally.scale.setScalar(1.5 * rs); rally.visible = rs > 0.01; rally.rotation.set(t * 9, t * 7, 0);
    // balls rain down onto the stack, one per game
    let n = 0;
    for (let i = 0; i < N; i++) {
      const s = slots[i]; const tl = land[i]; const ts0 = tl - FALL;
      if (t < ts0) { dummy.scale.setScalar(0); dummy.position.set(0, -50, 0); dummy.updateMatrix(); heap.setMatrixAt(i, dummy.matrix); continue; }
      const u = clamp01((t - ts0) / FALL); const sq = t > tl ? 1 + 0.16 * Math.exp(-22 * (t - tl)) * Math.cos((t - tl) * 38) : 1; if (t >= tl) n++;
      const hgt = 24 * (1 - u * u);
      dummy.position.set(HEAP.x + s.x, padTop + s.y + hgt, HEAP.z + s.z);
      dummy.rotation.copy(rot[i]); dummy.scale.set(R * (2 - sq), R * sq, R * (2 - sq)); if (t >= tl) dummy.scale.set(R * (1 + (1 - sq)), R * sq, R * (1 + (1 - sq)));
      dummy.updateMatrix(); heap.setMatrixAt(i, dummy.matrix);
    }
    heap.instanceMatrix.needsUpdate = true;
    // confetti on the stop
    const top = N > 0 ? slots[N - 1] : { x: 0, y: 3, z: 0 };
    for (let i = 0; i < NC; i++) {
      const [vx, vy, vz, dl] = cDir[i]; const q = ts - dl * 0.01;
      if (q < 0 || q > 0.95) { dummy.scale.setScalar(0); dummy.position.set(0, -50, 0); }
      else { dummy.position.set(HEAP.x + top.x + vx * q, padTop + top.y + R + vy * q - 38 * q * q, HEAP.z + top.z + vz * q); dummy.rotation.set(q * 9 + i, q * 7, i); dummy.scale.setScalar((1.7 + hash3(i, 9, 5) * 1.2) * (1 - smooth(seg(q, 0.6, 0.95)))); }
      dummy.updateMatrix(); conf.setMatrixAt(i, dummy.matrix);
    }
    conf.instanceMatrix.needsUpdate = true;
    // the clock spins through the hours; crowd bobs and cheers; flags flutter
    const spin = t * 22; hubM.rotation.z = -spin; hubH.rotation.z = -spin / 12;
    rows.forEach((g, i) => { g.position.y = (10.5 + i * 5) + 0.55 * Math.abs(Math.sin(t * 8 + i * 1.3)) * (1 + 1.4 * cel); });
    heapL.intensity = 22 + 40 * clamp01(ts > 0 ? Math.exp(-5 * ts) : 0);
    return { count: N ? Math.min(N, n) : 0, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { composer.dispose?.(); scene.traverse((o) => { if (o.isMesh) o.geometry?.dispose?.(); if (o.material && !disposables.includes(o.material)) o.material.dispose?.(); }); for (const d of disposables) d.dispose?.(); heap.dispose?.(); gt?.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
