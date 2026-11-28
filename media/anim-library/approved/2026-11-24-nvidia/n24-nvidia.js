// Nov 24 Q1 answer animation: "Welcome back". A voxel Jensen Huang (black leather jacket, grey-templed side part, huge grin) struts onto the
// keynote stage in front of the green NVIDIA eye logo, a heart wearing a band-aid floating over him (all forgiven), then thrusts a glowing RTX
// card overhead while a giant green stock-chart candle shoots up beside him, $ signs and sparks rising off its top. The count ticks +$0 -> the
// GUESS (in billions; k/M-style T for trillions) and the candle's top is exactly there at the end, so nothing hints at the answer. At the
// end a green up arrow pops on the candle, confetti bursts and Jensen yells with joy.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Vox, toObject, mesh, hash3 } from './voxel.js';
import { K, pixelText, jensenHead, jensenBody, gpuCard, candleBody, candleWick, upArrow, dollar, heartBandaid, stage, screen, eyeLogo, lamp } from './models-n24-nvidia.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const backOut = (k, s = 2.2) => { k = clamp01(k); return 1 + (s + 1) * (k - 1) ** 3 + s * (k - 1) ** 2; };
const mix = (a, b, k) => a + (b - a) * k;
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.75, outStart: 3.32 };
export const UNIT = '';
/** The count is billions of dollars: "+$888B"; a trillion or more shows as "+$1.5T" (exact digits, trailing zeros trimmed). */
export function FORMAT(n) {
  n = Math.max(0, Math.round(Number(n) || 0)); if (n < 1000) return '+$' + n + 'B';
  const s = String(n), k = n >= 1e6 ? 6 : 3, ip = s.slice(0, s.length - 3), fr = s.slice(s.length - 3).replace(/0+$/, '');
  return '+$' + Number(ip).toLocaleString('en-US') + (fr ? '.' + fr : '') + 'T';
}
/** Longest label the count shows on the way to `to`. */
export function WIDEST(to) { const a = FORMAT(to), b = FORMAT(sig3(to * 0.999)); return b.length > a.length ? b : a; }
const sig3 = (x) => { if (x < 1000) return Math.floor(x); const r = 10 ** (Math.floor(Math.log10(x)) - 2); return Math.round(Math.floor(x / r) * r); };

export function createNvidiaScene({ canvas, W, H, from = 0, to = 1, lite = false, ao = !lite }) {
  to = Math.max(0, Math.round(to)); from = Math.max(0, Math.min(Math.round(from), to));
  const span = to - from;
  const PC = 2.3;
  const prog = (t) => 1 - (1 - seg(t, TL.c0, TL.c1)) ** PC;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const world = new THREE.Group(); world.rotation.y = 0.14; scene.add(world);
  const add = (vox, [x, y, z], opts = {}, parent = world) => { const o = toObject(vox, { jitter: 0.05, ...opts }); o.position.set(x, y, z); parent.add(o); return o; };
  const dm = new THREE.Object3D();
  const glowMat = () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });

  // candle height in voxels: log-ish so a 5 B guess and a 5,000 B guess both read (never taller than 36)
  const HF = to > 0 ? Math.round(Math.max(4, Math.min(36, 4 + 32 * Math.log10(1 + to) / Math.log10(2001)))) : 0;
  const FLOOR = 1.0, CX = 19, CZ = 1, JX = -15, LOWER = 4;

  // ---------- stage + keynote screen ----------
  add(stage(46, 17), [0, 0.5, 0], { jitter: 0.03 });
  const scr = screen(58, 27); add(scr, [-29, 15, -15], { jitter: 0.02, castShadow: false });
  const logo = eyeLogo(); add(logo, [-3.5, 28, -14], { jitter: 0.02, castShadow: false });
  { const t = pixelText('NVIDIA', K.nv, true, 0); add(t.vox, [-12.5, 21, -14], { jitter: 0.02, castShadow: false }); }
  const wb = pixelText('WELCOME BACK!', K.white, true, 0); const wbObj = add(wb.vox, [-wb.w / 2 + 6, 16.5, -14], { jitter: 0.02, castShadow: false }); wbObj.visible = false;
  // mini candles on the screen (last month's chart): flat compared to the day's giant candle
  for (let i = 0; i < 9; i++) { const x = -26 + i * 3.1 * 1, h = 2 + Math.round(hash3(i, 1, 9) * 4), up = hash3(i, 2, 9) > 0.4; const v = new Vox(); v.box(0, 0, 0, 1, h, 0, up ? K.nvD : '#a02a3a'); v.set(0, h + 1, 0, up ? K.nvD : '#a02a3a'); v.set(0, -1, 0, up ? K.nvD : '#a02a3a'); add(v, [x, 17.5 + Math.round(i * 0.3), -14], { jitter: 0.02, castShadow: false }); }
  // truss + lamps hanging over the stage
  const trussV = new Vox(); trussV.box(-46, 0, 0, 46, 0, 0, '#2a3166'); trussV.box(-46, 3, 0, 46, 3, 0, '#2a3166'); for (let x = -46; x <= 46; x += 4) trussV.line([x, 0, 0], [x + 2, 3, 0], '#3d4790');
  add(trussV, [0, 62, -12], { jitter: 0.02, castShadow: false });
  const NS = 22; const stars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshBasicMaterial({ color: '#dfe6ff' }), NS); stars.frustumCulled = false; world.add(stars);
  for (let i = 0; i < NS; i++) { dm.position.set(hash3(i, 1, 4) * 120 - 60, 44 + hash3(i, 2, 4) * 24, -60); dm.scale.setScalar(0.6 + hash3(i, 5, 1)); dm.updateMatrix(); stars.setMatrixAt(i, dm.matrix); }
  // spotlight beams (soft additive cones with a fading alpha)
  const beamTex = (() => { const R = 64, d = new Uint8Array(R * 4); for (let i = 0; i < R; i++) { const k = i / (R - 1); const a = Math.pow(1 - k, 1.5) * 255; d[i * 4] = 255; d[i * 4 + 1] = 255; d[i * 4 + 2] = 255; d[i * 4 + 3] = Math.round(a); } const t = new THREE.DataTexture(d, 1, R, THREE.RGBAFormat); t.needsUpdate = true; return t; })();
  const beams = [];
  for (const [bx, tx, col] of [[-30, JX, '#e8ffc0'], [32, CX, '#9dff2a']]) {
    const g = new THREE.CylinderGeometry(1.2, 13, 62, 20, 1, true); g.translate(0, -31, 0);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, alphaMap: beamTex, toneMapped: false }));
    m.position.set(bx, 63, -4); const dir = new THREE.Vector3(tx - bx, -62, 2).normalize(); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir); m.renderOrder = 2; world.add(m); beams.push(m);
    add(lamp(), [bx, 62, -4], { jitter: 0.02, castShadow: false }).rotation.x = 0.4;
  }

  // ---------- the candle (layer meshes so it grows continuously without clip planes) ----------
  const bodyVox = candleBody(Math.max(1, HF)); const bg = mesh(bodyVox, { jitter: 0.05 }).solid; const bMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.1, emissive: new THREE.Color('#1c3a00'), emissiveIntensity: 0.9 });
  const layers = [];
  if (bg && HF > 0) {
    const pos = bg.attributes.position, nor = bg.attributes.normal, col = bg.attributes.color, idx = bg.index.array; const buckets = Array.from({ length: HF }, () => []);
    for (let i = 0; i < idx.length; i += 3) { const cy = (pos.getY(idx[i]) + pos.getY(idx[i + 1]) + pos.getY(idx[i + 2])) / 3; const L = Math.max(0, Math.min(HF - 1, Math.floor(cy - 0.001 + 0.5))); buckets[L].push(idx[i], idx[i + 1], idx[i + 2]); }
    buckets.forEach((ids, L) => { const P = [], No = [], C = [], I = []; const map = new Map();
      for (const k of ids) { if (!map.has(k)) { map.set(k, P.length / 3); P.push(pos.getX(k), pos.getY(k) - (L - 0.5), pos.getZ(k)); No.push(nor.getX(k), nor.getY(k), nor.getZ(k)); C.push(col.getX(k), col.getY(k), col.getZ(k)); } I.push(map.get(k)); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(No, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
      const m = new THREE.Mesh(g, bMat); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.position.set(CX, FLOOR + LOWER + L - 0.5 + 0.5, CZ); m.visible = false; world.add(m); layers.push(m); });
  }
  add(candleWick(LOWER), [CX, FLOOR - 0.5, CZ], { jitter: 0.03 });                        // lower wick: the candle stands on the stage
  const wickUp = add(candleWick(6), [CX, FLOOR + LOWER, CZ], { jitter: 0.03 }); wickUp.visible = false;
  const topGlow = (() => { const R = 64, d = new Uint8Array(R * R * 4); for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) { const dd = Math.hypot(x - R / 2 + 0.5, y - R / 2 + 0.5) / (R / 2); const k = Math.max(0, 1 - dd); const i = (y * R + x) * 4; d[i] = 150; d[i + 1] = 255; d[i + 2] = 60; d[i + 3] = Math.round(255 * k * k * k); } const t = new THREE.DataTexture(d, R, R, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.0, toneMapped: false })); m.position.set(CX, FLOOR + LOWER, CZ + 6); m.renderOrder = 3; world.add(m); return m; })();
  const arrow = add(upArrow(), [0, 0, 0], { jitter: 0.02, castShadow: false }, world); arrow.visible = false;
  const candleLight = new THREE.PointLight('#8dff2a', 0, 60, 1.4); candleLight.position.set(CX, FLOOR + LOWER, CZ + 10); world.add(candleLight);

  // rising $ glyphs + sparks off the candle top
  const dGeo = mesh(dollar(), { center: [1, 2.5, 0], jitter: 0 }).glow; const ND = 7;
  const dIM = new THREE.InstancedMesh(dGeo, glowMat(), ND); dIM.frustumCulled = false; dIM.count = 0; world.add(dIM);
  const NSP = 26; const spk = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#b6ff3a', toneMapped: false }), NSP); spk.frustumCulled = false; world.add(spk);
  const spk2 = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false }), NSP); spk2.frustumCulled = false; world.add(spk2);
  const NC = 40; const conf = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.4), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), NC); conf.frustumCulled = false; world.add(conf);
  { const cols = ['#b6ff3a', '#ffd23f', '#ffffff', '#ff5fb0', '#76b900', '#6bd7ff']; for (let i = 0; i < NC; i++) conf.setColorAt(i, new THREE.Color(cols[i % cols.length])); }
  const heartSp = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ff7ab0', toneMapped: false }), 10); heartSp.frustumCulled = false; world.add(heartSp);

  // ---------- Jensen ----------
  const JH = jensenHead(), JB = jensenBody(), CARD = gpuCard();
  const jg = new THREE.Group(); jg.position.set(-52, FLOOR + 24.5, 3); jg.scale.setScalar(1.08); world.add(jg);
  const torso = add(JB.body, [0, 0, 0], {}, jg);
  const legL = new THREE.Group(); legL.position.set(-3, -14, 0); jg.add(legL); add(JB.legL, [0, 0, 0], {}, legL);
  const legR = new THREE.Group(); legR.position.set(3, -14, 0); jg.add(legR); add(JB.legR, [0, 0, 0], {}, legR);
  const headG = new THREE.Group(); headG.position.set(0, 0, 0); jg.add(headG); add(JH.head, [0, 0, 0], {}, headG);
  const eyes = Object.fromEntries(Object.entries(JH.eyes).map(([k, v]) => { const o = add(v, [0, 0, 0], { jitter: 0.02 }, headG); o.visible = false; return [k, o]; }));
  const mouths = Object.fromEntries(Object.entries(JH.mouth).map(([k, v]) => { const o = add(v, [0, 0, 0], { jitter: 0.02 }, headG); o.visible = false; return [k, o]; }));
  const showEyes = (key) => { for (const k in eyes) eyes[k].visible = k === key; };
  const showMouth = (key) => { for (const k in mouths) mouths[k].visible = k === key; };
  const arm = (s) => { const up = new THREE.Group(); up.position.set(s * 9, -3, 0); jg.add(up); add(JB.upper, [0, 0, 0], {}, up); const fo = new THREE.Group(); fo.position.set(0, -7.2, 0); up.add(fo); add(JB.fore, [0, 0, 0], {}, fo); return { up, fo }; };
  const armR = arm(1), armL = arm(-1);                                                        // armR = +x (on screen right), holds the card
  const cardG = new THREE.Group(); cardG.position.set(0, -10.5, 0.5); cardG.rotation.z = Math.PI; armR.fo.add(cardG); add(CARD, [0, 0, 0], { jitter: 0.03 }, cardG);
  const cardLight = new THREE.PointLight('#8dff2a', 0, 30, 1.6); cardLight.position.set(0, 0, 6); cardG.add(cardLight);
  // forgiveness heart (band-aid)
  const heart = add(heartBandaid(), [0, 0, 0], { jitter: 0.03, castShadow: false }, world); heart.scale.setScalar(0.001);

  // ---------- lights + camera ----------
  scene.add(new THREE.HemisphereLight('#bcd0ff', '#1a2060', 1.05));
  const key = new THREE.DirectionalLight('#fff0e0', 2.4); key.position.set(-35, 70, 60); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -62, right: 62, top: 58, bottom: -50, near: 1, far: 280 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.05; key.shadow.radius = 3; scene.add(key);
  const fill = new THREE.DirectionalLight('#7ab0ff', 0.7); fill.position.set(60, 20, 40); scene.add(fill);
  const rim = new THREE.DirectionalLight('#9dff3a', 1.5); rim.position.set(20, 40, -80); scene.add(rim);
  const front = new THREE.DirectionalLight('#e8f0ff', 0.9); front.position.set(-10, 0, 80); scene.add(front);
  const half = 40.5, aspect = W / H; const cam = new THREE.OrthographicCamera(-half * aspect, half * aspect, half, -half, 1, 900);
  const dir = new THREE.Vector3(0, 0.5, 1).normalize();
  const setCam = (x) => { const tg2 = new THREE.Vector3(x, 25, 0); cam.position.copy(tg2).addScaledVector(dir, 320); cam.lookAt(tg2); };
  setCam(0); cam.updateProjectionMatrix();
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (ao) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 2.0, distanceExponent: 1.5, thickness: 2, scale: 1.2, samples: 12 }); gt.blendIntensity = 0.7; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const STRUT = 0.95;                      // Jensen has arrived
  function update(t) {
    const p = prog(t), w = t - TL.c1, done = w >= 0;
    setCam(-1 + 2 * smooth(seg(t, 0, TL.c1 + 0.4)));
    const top = HF * (span > 0 ? p : 0);                                  // candle top in voxels (continuous)
    const topY = FLOOR + LOWER + top;
    // ---- candle
    layers.forEach((m, L) => { const k = clamp01(top - L); m.visible = k > 0.002; m.scale.y = Math.max(0.001, k); });
    wickUp.visible = top > 0.05; wickUp.position.y = topY;
    topGlow.position.y = topY; topGlow.material.opacity = (top > 0.05 ? 0.55 : 0) * (0.85 + 0.15 * Math.sin(t * 12)) * (done ? 1 + 0.5 * Math.exp(-6 * w) : 1);
    candleLight.position.y = topY + 3; candleLight.intensity = top > 0.05 ? 60 + 30 * p + (done ? 60 * Math.exp(-5 * w) : 0) : 0;
    // ---- $ signs float up off the candle top, sparks fly
    let nd = 0; const on = span > 0 && t >= TL.c0 + 0.05 && t < TL.c1 + 0.5 && HF > 0;
    if (on) for (let i = 0; i < ND; i++) { const P = 0.9; const u = (((t - TL.c0) / P + hash3(i, 1, 6)) % 1); const x = CX + (hash3(i, 2, 6) - 0.5) * 16, y = topY + 3 + 20 * u, z = CZ + 2 + hash3(i, 3, 6) * 4; const sc = Math.sin(u * Math.PI) * (0.55 + 0.35 * hash3(i, 4, 6)); if (sc < 0.02) continue;
      dm.position.set(x, y, z); dm.rotation.set(0, Math.sin(t * 4 + i) * 0.5, 0); dm.scale.setScalar(sc); dm.updateMatrix(); dIM.setMatrixAt(nd++, dm.matrix); }
    dIM.count = nd; dIM.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NSP; i++) { const P = 0.6; const u = (((t - TL.c0) / P + hash3(i, 5, 6)) % 1); const a = hash3(i, 6, 6) * 6.28; const r = 3 + 8 * u; const live = on && u < 1;
      const sz = live ? (1 - u) * (0.5 + 0.6 * hash3(i, 7, 6)) : 0; dm.position.set(CX + Math.cos(a) * r, topY + 1 + 9 * u * (0.5 + hash3(i, 8, 6)), CZ + 2 + Math.sin(a) * 2); dm.rotation.set(u * 4, u * 3, 0); dm.scale.setScalar(sz); dm.updateMatrix(); (i % 2 ? spk : spk2).setMatrixAt(i, dm.matrix); }
    spk.instanceMatrix.needsUpdate = true; spk2.instanceMatrix.needsUpdate = true;
    // ---- up arrow pops on the candle at the end
    arrow.visible = done && HF > 0 && span > 0; if (arrow.visible) { const k = backOut(seg(w, 0.0, 0.3), 1.9); arrow.position.set(CX, topY + 8 + 1.4 * Math.sin(w * 7) * Math.exp(-2 * w), CZ + 1); arrow.scale.setScalar(Math.max(0.001, k) * 0.95); }
    // confetti burst
    for (let i = 0; i < NC; i++) { const b = Math.max(0, w - 0.02); const a = hash3(i, 1, 8) * 6.28, sp = 8 + 16 * hash3(i, 2, 8); const live = done && b < 0.75;
      const x = CX + Math.cos(a) * sp * (1 - Math.exp(-4 * b)) * 0.9, y = topY + 7 + Math.sin(a) * sp * 0.8 * (1 - Math.exp(-4 * b)) - 28 * b * b; const sz = live ? 1.0 * (1 - b / 0.75) : 0;
      dm.position.set(x, y, CZ + 3); dm.rotation.set(b * 8 * hash3(i, 3, 8), b * 9, b * 6); dm.scale.setScalar(Math.max(0, sz)); dm.updateMatrix(); conf.setMatrixAt(i, dm.matrix); }
    conf.instanceMatrix.needsUpdate = true;
    // ---- Jensen: struts in, gets the card up, watches the candle, yells
    const ad = seg(t, 0.0, STRUT), ae = 1 - (1 - ad) ** 3; jg.position.x = mix(-52, JX, ae);
    const walking = ad < 1, ph = t * 15;
    const hop = walking ? Math.abs(Math.sin(ph)) * 0.9 * (1 - ad * 0.4) : 0;
    const jolt = done ? Math.max(0, Math.sin(Math.min(w * 9, Math.PI))) * Math.exp(-2 * w) : 0;
    jg.position.y = FLOOR + 24.5 + hop + 2.6 * jolt; torso.scale.set(1, 1 + 0.012 * Math.sin(t * 5.3), 1);
    const sw = walking ? 0.8 * (1 - ad * 0.5) : Math.exp(-8 * (t - STRUT)) * 0.5 * Math.sin((t - STRUT) * 22);
    legL.rotation.x = Math.sin(ph) * sw; legR.rotation.x = -Math.sin(ph) * sw;
    jg.rotation.y = walking ? 0.3 * (1 - ae) + 0.05 : 0.05 + (done ? 0.0 : 0);
    // the card goes up as he arrives
    const raise = smooth(seg(t, STRUT - 0.25, STRUT + 0.45)); const hold = done ? 1 : 0;
    armR.up.rotation.set(0, 0, mix(0.15 + 0.5 * Math.sin(ph) * (walking ? 1 : 0), 2.55, raise) + (done ? 0.12 * Math.sin(w * 10) * Math.exp(-3 * w) : 0));
    armR.fo.rotation.set(0, 0, mix(-0.3, 0.55, raise) + (done ? 0.25 * jolt : 0));
    cardG.rotation.y = 0.0; cardLight.intensity = raise * (40 + 25 * Math.sin(t * 9)) * (0.6 + 0.4 * p) + (done ? 60 * Math.exp(-5 * w) : 0);
    const pump = done ? smooth(seg(w, 0.04, 0.22)) : 0;
    armL.up.rotation.set(0, 0, mix(-0.15 - 0.5 * Math.sin(ph + 3) * (walking ? 1 : 0), -0.4, smooth(seg(t, STRUT, STRUT + 0.5))) - pump * 2.3);
    armL.fo.rotation.set(0, 0, mix(0, -0.2, 1) - pump * 0.5);
    const look = clamp01((t - STRUT) / 0.4);
    headG.rotation.set(-0.12 * look - (done ? 0.18 : 0) + 0.03 * Math.sin(t * 3), 0.05 + 0.28 * look * (done ? 0.7 : 1) + (done ? 0.0 : 0), 0.03 * Math.sin(t * 3.1));
    showEyes(done ? 'happy' : (t % 1.9) < 0.07 && t > STRUT ? 'happy' : (p > 0.5 ? 'wide' : 'open'));
    showMouth(done ? 'open' : p > 0.3 ? 'grin' : 'smile');
    // screen text pops when he arrives
    wbObj.visible = t > STRUT + 0.15 && (t < STRUT + 0.15 + 0.32 ? Math.floor(t * 18) % 2 === 0 : true);
    // forgiveness heart: floats over his head, pops into pink pixels as the card goes up
    const hp = seg(t, 0.1, 0.35), hd = seg(t, 1.1, 1.3); const hs = backOut(hp, 1.8) * (1 - smooth(hd));
    heart.visible = hs > 0.01; heart.scale.setScalar(Math.max(0.001, hs) * 1.05); heart.position.set(jg.position.x - 8.5, jg.position.y + 18 + 1.0 * Math.sin(t * 7), 4); heart.rotation.set(0, 0.2 * Math.sin(t * 5), 0.1 * Math.sin(t * 6));
    for (let i = 0; i < 10; i++) { const b = t - 1.1; const a = i / 10 * 6.28; const live = b > 0 && b < 0.4; const r = 3 + 10 * (1 - Math.exp(-6 * Math.max(0, b))); const sz = live ? (1 - b / 0.4) * 1.2 : 0;
      dm.position.set(jg.position.x - 8.5 + Math.cos(a) * r, jg.position.y + 19 + Math.sin(a) * r * 0.9, 4); dm.rotation.set(0, 0, Math.PI / 4); dm.scale.setScalar(Math.max(0, sz)); dm.updateMatrix(); heartSp.setMatrixAt(i, dm.matrix); }
    heartSp.instanceMatrix.needsUpdate = true;
    beams.forEach((m, i) => { m.material.opacity = (0.16 + 0.05 * Math.sin(t * 4 + i * 2)) * seg(t, 0, 0.4); });
    const raw = from + span * p; const count = raw >= to - 1e-6 ? to : Math.min(to, sig3(raw));
    return { count, settle: done ? Math.exp(-6 * w) * Math.sin(w * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
export const createScene = createNvidiaScene;
