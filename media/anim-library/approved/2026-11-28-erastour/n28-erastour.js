// Nov 28 (Kytheros Day 19) Q2: how many shows were in Taylor Swift's Eras Tour.
// Night, a stadium full of glowing wristbands, the Eras main stage and its giant LED wall ("TAYLOR SWIFT | THE ERAS TOUR").
// A voxel caricature of Taylor in the Lover-set opener look (honey-blonde waves + bangs, red lip, pink/blue jewelled bodysuit,
// silver crystal knee-high boots, bedazzled mic) struts left to right along the stage. Every show is one Eras ticket that
// flutters down onto a growing stack beside her, and the LED wall + crowd flip to the next era's colour. On the guess she hits
// the arms-wide finale pose and fireworks go off. Count UP from 0 to the guess. The answer is never used.
import { Vox, hash3 } from './voxel.js';
import { rig, counter, seg, smooth, clamp01, pulse, lerp, pixText, textWidth, TAY,
  taylorTorso, taylorHead, taylorHairBack, taylorUpperArm, taylorForeArm, taylorThigh, taylorShin, micVox, ticketVox } from './models-n28-erastour.js';

export const UNIT = 'SHOWS';
export const UNIT1 = 'SHOW';
const D = 3.45, OUT0 = 3.1, S = 0.42;
// era colours: Lover, Fearless, Speak Now, Red, 1989, evermore, Midnights, debut
const ERAS = [['#ff7cc4', '#5eb0ff'], ['#ffc83a', '#fff0a0'], ['#a45ae6', '#f0a8ff'], ['#e8203a', '#ff9a6a'], ['#3cc4f0', '#c0f0ff'],
  ['#e8823a', '#ffd08a'], ['#4a40c8', '#c07aff'], ['#2ab87a', '#c8f080']];

const ease = (k) => k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;

function stageVox() { const v = new Vox();
  for (let x = -110; x <= 110; x++) for (let z = -46; z <= 22; z++) { const line = x % 8 === 0 || z % 8 === 0;
    v.set(x, -1, z, line ? '#3a2c6a' : ((x >> 3) + (z >> 3)) & 1 ? '#191334' : '#140f2c'); }
  for (let x = -110; x <= 110; x++) for (let y = -9; y <= -2; y++) v.set(x, y, 22, y === -2 ? '#ffd6f0' : '#0e0b20', y === -2);   // stage lip + light strip
  return v; }
/** Stadium bowl behind the stage: dark tiers rising to the sides, under the starry sky. */
function bowlVox() { const v = new Vox();
  for (let x = -160; x <= 160; x++) { const top = 26 + Math.round(Math.abs(x) * 0.22 + Math.sin(x * 0.05) * 2); for (let y = 0; y <= top; y++) { const tier = y % 9 === 0;
    v.set(x, y, 0, tier ? '#221a44' : (hash3(x >> 1, y >> 1, 4) > 0.5 ? '#120e28' : '#100c24')); } }
  return v; }
function wallFrameVox(w, h) { const v = new Vox(); for (let x = -w; x <= w; x++) for (let y = 0; y <= h; y++) if (x <= -w + 1 || x >= w - 1 || y <= 1 || y >= h - 1) v.set(x, y, 0, '#0a0814');
  return v; }
/** Foreground crowd: heads + raised arms in silhouette. Returns { vox, bands: [[x,y,z]], phones: [[x,y,z]] } in voxel units. */
function crowdVox() { const v = new Vox(), bands = [], phones = [];
  for (let i = 0; i < 46; i++) { const x = -100 + i * 4.4 + (hash3(i, 1, 3) - 0.5) * 2, z = (hash3(i, 2, 3) - 0.5) * 6, hy = Math.round(hash3(i, 3, 3) * 3);
    const c = hash3(i, 4, 3) > 0.5 ? '#0b0918' : '#0e0b1e';
    for (let dx = -3; dx <= 3; dx++) for (let dz = -2; dz <= 2; dz++) for (let y = 0; y <= 4 + hy; y++) v.set(x + dx, y, z + dz, c);               // shoulders
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let y = 5 + hy; y <= 9 + hy; y++) if (Math.hypot(dx, dz, (y - 7 - hy) * 0.8) < 2.8) v.set(x + dx, y, z + dz, c);   // head
    const up = hash3(i, 5, 3); if (up > 0.35) { const s = up > 0.7 ? 1 : -1; for (let y = 4 + hy; y <= 14 + hy; y++) v.set(x + s * 4 + Math.round((y - 4 - hy) * 0.15) * s, y, z, c);
      const tx = x + s * (4 + Math.round(10 * 0.15)), ty = 14 + hy; if (hash3(i, 6, 3) > 0.7) phones.push([tx, ty + 2, z + 1]); else bands.push([tx, ty - 1, z + 1]); }
    bands.push([x + (hash3(i, 7, 3) > 0.5 ? 3 : -3), 3 + hy, z + 2]); }
  return { vox: v, bands, phones }; }

function taylor(R, p) {
  const geo = (vx) => R.vobj(vx, { scale: S, jitter: 0.03 });
  const root = new R.THREE.Group(); const hips = new R.THREE.Group(); hips.position.y = 27 * S; root.add(hips);
  const torso = geo(taylorTorso(p)); hips.add(torso);
  const neck = new R.THREE.Group(); neck.position.y = 18 * S; torso.add(neck); const head = geo(taylorHead(p)); neck.add(head);
  const hairPiv = new R.THREE.Group(); hairPiv.position.set(0, 13 * S, -4 * S); neck.add(hairPiv); hairPiv.add(geo(taylorHairBack(p)));
  const arm = (s) => { const sh = new R.THREE.Group(); sh.position.set(s * 8 * S, 16 * S, 0); torso.add(sh); sh.add(geo(taylorUpperArm(p)));
    const el = new R.THREE.Group(); el.position.y = -10 * S; sh.add(el); el.add(geo(taylorForeArm(p))); const hand = new R.THREE.Group(); hand.position.y = -11 * S; el.add(hand); return { sh, el, hand }; };
  const leg = (s) => { const hp = new R.THREE.Group(); hp.position.set(s * 2.6 * S, 0, 0); hips.add(hp); hp.add(geo(taylorThigh(p)));
    const kn = new R.THREE.Group(); kn.position.y = -13 * S; hp.add(kn); kn.add(geo(taylorShin())); return { hp, kn }; };
  const L = arm(1), Rr = arm(-1), LL = leg(1), RL = leg(-1);
  const apply = (q, bx) => {
    root.position.set(bx, 0, q.z || 0); root.rotation.y = q.ry;
    torso.rotation.set(q.tl, 0, q.tr); neck.rotation.set(q.hn, 0, q.hr);
    L.sh.rotation.set(-q.ls[0], 0, q.ls[1]); L.el.rotation.x = -q.le; Rr.sh.rotation.set(-q.rs[0], 0, -q.rs[1]); Rr.el.rotation.x = -q.re;
    LL.hp.rotation.set(-q.lh[0], 0, q.lh[1]); LL.kn.rotation.x = q.lk; RL.hp.rotation.set(-q.rh[0], 0, -q.rh[1]); RL.kn.rotation.x = q.rk;
    const h1 = Math.cos(q.lh[0]) * 13 * S + Math.cos(q.lh[0] - q.lk) * 14 * S, h2 = Math.cos(q.rh[0]) * 13 * S + Math.cos(q.rh[0] - q.rk) * 14 * S;
    hips.position.y = Math.max(h1, h2) + (q.y || 0);
  };
  return { root, hips, torso, head, neck, hairPiv, L, R: Rr, LL, RL, apply };
}
// walking strut (phase ph) and the finale pose; blended by k
function strut(ph) { const s = Math.sin(ph), c = Math.cos(ph);
  return { ry: 0.55, z: 0, y: 0.25 * Math.abs(c), tl: 0.04, tr: 0.06 * s, hn: 0.02, hr: -0.05 * s,
    lh: [0.34 * s, 0.03], rh: [-0.34 * s, 0.03], lk: Math.max(0, -c) * 0.45 + 0.05, rk: Math.max(0, c) * 0.45 + 0.05,
    ls: [-0.35 * s + 0.05, 0.22], le: 0.35 + 0.15 * Math.max(0, s), rs: [0.32, 0.22], re: 1.3 }; }
const FIN = { ry: 0.22, z: 0, y: 0, tl: -0.05, tr: 0.0, hn: -0.18, hr: 0.06, lh: [0.05, 0.16], rh: [-0.02, 0.1], lk: 0.05, rk: 0.12,
  ls: [0.35, 2.25], le: 0.25, rs: [0.55, 2.35], re: 0.35 };
const mix = (a, b, k) => { const o = {}; for (const f in a) o[f] = Array.isArray(a[f]) ? [lerp(a[f][0], b[f][0], k), lerp(a[f][1], b[f][1], k)] : lerp(a[f], b[f], k); return o; };

export function createScene({ canvas, W, H, from = 0, to = 40, lite = false }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = 0;
  const R = rig({ canvas, W, H, lite, VW: 64, exposure: 0.98, envI: 0.35, ao: 0.45 }); const { THREE, scene } = R;
  const cnt = counter({ from, to, c0: 0.3, c1: 2.55 });
  const NT = Math.min(to, lite ? 30 : 36); const lands = cnt.beats(Math.max(1, NT));
  // ---- set ----
  const stage = R.objOf(R.geoOf(stageVox(), { scale: S, jitter: 0.02 }), false, R.glossMat); scene.add(stage);
  const bowl = R.objOf(R.geoOf(bowlVox(), { scale: S, jitter: 0.04 }), false); bowl.position.set(0, 2, -46); scene.add(bowl);
  // stadium wristbands: a sea of tiny lights over the stands
  const NS = lite ? 380 : 700; const starG = new THREE.BufferGeometry(); const sp = new Float32Array(NS * 3), sc = new Float32Array(NS * 3);
  for (let i = 0; i < NS; i++) { const x = (hash3(i, 1, 9) - 0.5) * 130, top = (26 + Math.abs(x / S) * 0.22) * S - 2; sp.set([x, 3 + hash3(i, 2, 9) * top, -44], i * 3); }
  starG.setAttribute('position', new THREE.BufferAttribute(sp, 3)); starG.setAttribute('color', new THREE.BufferAttribute(sc, 3)); R.disposables.push(starG);
  const starM = new THREE.PointsMaterial({ size: 0.9 * R.pxPerUnit, sizeAttenuation: false, map: R.gTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }); R.disposables.push(starM);
  const stands = new THREE.Points(starG, starM); stands.frustumCulled = false; scene.add(stands);
  // LED wall: era-coloured screen with the tour name in pixel letters (canvas texture, redrawn when the era flips)
  const WW = 34, WH = 16, WY = 15, WZ = -24;
  const frame = R.vobj(wallFrameVox(Math.round(WW / 2 / S) + 2, Math.round(WH / S) + 3), { scale: S }); frame.position.set(0, WY - 1.3, WZ - 0.6); scene.add(frame);
  const led = R.canvasTex(296, 100); led.t.magFilter = THREE.NearestFilter; led.t.minFilter = THREE.LinearFilter;
  const ledMat = new THREE.MeshBasicMaterial({ map: led.t, toneMapped: false, color: new THREE.Color(0.92, 0.92, 0.92) }); R.disposables.push(ledMat);
  const ledG = new THREE.PlaneGeometry(WW, WH); R.disposables.push(ledG); const ledM = new THREE.Mesh(ledG, ledMat); ledM.position.set(0, WY + WH / 2, WZ); scene.add(ledM);
  const drawLED = (e, flash) => { const g = led.g, [c1, c2] = ERAS[e % ERAS.length];
    const gr = g.createLinearGradient(0, 0, 296, 100); gr.addColorStop(0, c1); gr.addColorStop(0.55, c2); gr.addColorStop(1, '#1a1040'); g.fillStyle = gr; g.fillRect(0, 0, 296, 100);
    g.fillStyle = 'rgba(14,8,40,0.38)'; g.fillRect(0, 0, 296, 100); g.fillStyle = 'rgba(0,0,0,0.3)'; for (let y = 0; y < 100; y += 4) g.fillRect(0, y + 3, 296, 1); for (let x = 0; x < 296; x += 4) g.fillRect(x + 3, 0, 1, 100);   // LED pixel grid
    const put = (txt, px, y0, col) => { const w = textWidth(txt) * px; const x0 = Math.round((296 - w) / 2);
      g.fillStyle = 'rgba(12,6,30,0.85)'; pixText(txt, (x, y) => g.fillRect(x0 + x * px + 1, y0 + y * px + 2, px, px));
      g.fillStyle = col; pixText(txt, (x, y) => g.fillRect(x0 + x * px, y0 + y * px, px - 1, px - 1)); };
    put('TAYLOR SWIFT', 3, 9, '#ffffff'); put('THE ERAS TOUR', 4, 30, flash ? '#ffffff' : '#fff2a8');
    led.t.needsUpdate = true; };
  let curEra = -1, curFlash = false; drawLED(0, false); curEra = 0;
  // stage light rigs (truss) above the wall
  const truss = (() => { const v = new Vox(); for (let x = -90; x <= 90; x++) { v.set(x, 0, 0, '#2a2640'); v.set(x, 3, 0, '#2a2640'); if (x % 3 === 0) v.box(x, 1, 0, x, 2, 0, '#1c1a2c'); }
    for (let x = -84; x <= 84; x += 14) { v.box(x - 1, -3, -1, x + 1, -1, 1, '#14121e'); v.set(x, -3, 2, '#fff4d8', true); } return R.vobj(v, { scale: S }); })();
  truss.position.set(0, WY + WH + 2.5, WZ + 6); scene.add(truss);
  // ---- Taylor ----
  const tay = taylor(R, TAY); scene.add(tay.root);
  const mic = R.vobj(micVox(), { scale: S, mat: 'metal' }); tay.R.hand.add(mic); mic.rotation.x = Math.PI * 0.62; mic.position.set(0, -0.3, 0.5);
  const X0 = -16, X1 = -5.5;
  // ---- tickets ----
  const tickGeo = []; for (let e = 0; e < ERAS.length; e++) tickGeo.push(R.geoOf(ticketVox(ERAS[e][0], ERAS[e][1]), { scale: 0.32, center: [7, 0, 3], jitter: 0.03 }));
  const PX = 10.5, PZ = 5;
  const tickets = []; for (let k = 0; k < NT; k++) { const o = R.objOf(tickGeo[k % ERAS.length], true); o.visible = false; scene.add(o);
    const rest = { x: PX + (hash3(k, 1, 5) - 0.5) * 1.4, z: PZ + (hash3(k, 2, 5) - 0.5) * 1.0, y: 0.16 + k * 0.34, ry: (hash3(k, 3, 5) - 0.5) * 0.9, rx: 0.32 + (hash3(k, 4, 5) - 0.5) * 0.2, rz: (hash3(k, 5, 5) - 0.5) * 0.12 };
    tickets.push({ o, rest, land: lands[k], dx: (hash3(k, 6, 5) - 0.5) * 10, sp: 3 + hash3(k, 7, 5) * 4 }); }
  const FALL = 0.55;
  // ---- crowd ----
  const cw = crowdVox(); const crowd = R.objOf(R.geoOf(cw.vox, { scale: S, jitter: 0.02 }), false); crowd.position.set(0, -9.5, 16); scene.add(crowd);
  const mkPts = (list, size, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap(([x, y, z]) => [x * S, y * S - 9.5, z * S + 16]), 3)); R.disposables.push(g);
    const m = new THREE.PointsMaterial({ size: size * R.pxPerUnit, sizeAttenuation: false, map: R.gTex, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }); R.disposables.push(m);
    const p = new THREE.Points(g, m); p.frustumCulled = false; scene.add(p); return p; };
  const bandsP = mkPts(cw.bands, 1.6, '#ff8fcf'), phonesP = mkPts(cw.phones, 2.2, '#fff6e0');
  // ---- lights ----
  scene.add(new THREE.HemisphereLight('#c8b8ff', '#1a0f2a', 0.5));
  const key = R.keyLight('#fff0e8', 1.0, [10, 60, 60], 40); key.target.position.set(0, 10, 0);
  const rimL = new THREE.SpotLight('#ff8fcf', 900, 140, 0.55, 0.6, 1.2); rimL.position.set(-30, 44, -12); rimL.target.position.set(-4, 10, 0); scene.add(rimL, rimL.target);
  const rimR = new THREE.SpotLight('#6fb8ff', 900, 140, 0.55, 0.6, 1.2); rimR.position.set(30, 44, -12); rimR.target.position.set(4, 10, 0); scene.add(rimR, rimR.target);
  const spot = new THREE.SpotLight('#ffffff', 300, 140, 0.3, 0.5, 1.0); spot.position.set(0, 70, 30); spot.target.position.set(-5, 0, 0); scene.add(spot, spot.target);
  const coneMat = new THREE.MeshBasicMaterial({ color: '#ffd8f4', transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }); R.disposables.push(coneMat);
  const cones = [-20, 20].map((x, i) => { const g = new THREE.ConeGeometry(7, 40, 20, 1, true); R.disposables.push(g); const m = new THREE.Mesh(g, coneMat); m.position.set(x, WY + WH - 18, WZ + 8); scene.add(m); return m; });
  const wallGlow = R.glow('#ff8fcf', 56, 0.15); wallGlow.position.set(0, WY + WH / 2, WZ + 1);
  const pool = R.glow('#ffe0f4', 26, 0.3); pool.rotation.x = -Math.PI / 2; pool.position.set(X1, 0.05, 0);
  const tickGlow = R.glow('#ffe27a', 9, 0); tickGlow.position.set(PX, 2, PZ + 2);
  // ---- finale: fireworks + confetti ----
  const NF = lite ? 3 : 4, NPF = lite ? 40 : 70; const fw = []; for (let f = 0; f < NF; f++) { const p = R.particles(NPF, ['#ffd86a', '#ff8fcf', '#8fd0ff', '#ffffff'][f % 4], 1.1, 1, scene); fw.push({ p, cx: [-18, 18, -14, 15][f], cy: [24, 26, 30, 29][f], dt: [0, 0.12, 0.22, 0.32][f] }); }
  const NC = lite ? 60 : 110; const conf = R.cubes(NC, 0.55, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, metalness: 0.5 })); R.disposables.push(conf.material);
  { const col = new THREE.Color(); for (let i = 0; i < NC; i++) conf.setColorAt(i, col.set(['#ffd86a', '#ff8fcf', '#8fd0ff', '#ffffff'][i % 4])); conf.instanceColor.needsUpdate = true; }
  const mtx = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const dir = new THREE.Vector3(0, 0.2, 1).normalize(); const cA = new THREE.Color(), cB = new THREE.Color();

  function update(t) {
    const cf = cnt.cntAt(t), count = Math.min(to, Math.max(0, Math.round(cf))); const ts = t - cnt.c1; const win = ts > 0 ? Math.exp(-2.2 * ts) : 0;
    const zk = smooth(seg(t, 0.2, 2.6)); R.look(1 - 1 * zk, 15 + 0.3 * zk, 0, 1.4 + 0.05 * zk, dir);
    // tickets landed so far -> era index
    let li = -1; for (let k = 0; k < NT; k++) if (tickets[k].land <= t) li = k; const since = li >= 0 ? t - tickets[li].land : 9; const bk = pulse(since, 7) * (NT > 0 ? 1 : 0);
    const era = Math.max(0, li + 1) % ERAS.length, flash = win > 0.5; if (era !== curEra || flash !== curFlash) { drawLED(era, flash); curEra = era; curFlash = flash; }
    cA.set(ERAS[era][0]); cB.set(ERAS[era][1]);
    rimL.color.copy(cA); rimR.color.copy(cB); wallGlow.material.color.copy(cA); bandsP.material.color.copy(cA).lerp(cB, 0.3);
    bandsP.material.opacity = 0.75 + 0.25 * bk; rimL.intensity = 600 + 500 * bk; rimR.intensity = 600 + 500 * bk; wallGlow.material.opacity = 0.12 + 0.12 * bk + 0.12 * win;
    // stands twinkle in the current era colours
    for (let i = 0; i < NS; i++) { const tw = 0.35 + 0.65 * Math.max(0, Math.sin(t * (2 + hash3(i, 3, 9) * 5) + hash3(i, 4, 9) * 40)); const c = hash3(i, 5, 9) > 0.5 ? cA : cB; const w = hash3(i, 6, 9) > 0.8 ? 1 : 0;
      sc[i * 3] = (w ? 1 : c.r) * tw; sc[i * 3 + 1] = (w ? 0.95 : c.g) * tw; sc[i * 3 + 2] = (w ? 0.85 : c.b) * tw; }
    starG.attributes.color.needsUpdate = true;
    // Taylor: strut L->R with the count, then the finale pose
    const fk = smooth(seg(t, cnt.c1 - 0.15, cnt.c1 + 0.3)); const xk = cnt.frac(t); const bx = lerp(X0, X1, 1 - (1 - smooth(seg(t, 0, cnt.c1))) ** 2);
    const ph = (bx - X0) * 0.95; const q = mix(strut(ph), FIN, fk); tay.apply(q, bx);
    tay.hairPiv.rotation.x = 0.12 + 0.08 * Math.sin(ph * 2) * (1 - fk) - 0.1 * fk; tay.hairPiv.rotation.z = 0.06 * Math.sin(ph) * (1 - fk);
    pool.position.x = bx + 1; spot.target.position.set(bx, 0, 0); spot.intensity = 120 + 300 * smooth(seg(t, cnt.c1 - 0.2, cnt.c1 + 0.2));
    // tickets: flutter down onto the stack
    for (let k = 0; k < NT; k++) { const T = tickets[k], u = seg(t, T.land - FALL, T.land); const o = T.o; o.visible = t >= T.land - FALL;
      if (!o.visible) continue; const r = T.rest; const fu = 1 - u, sway = Math.sin(u * T.sp * 2) * fu;
      o.position.set(r.x + T.dx * fu * fu + sway * 1.2, r.y + 44 * fu * fu, r.z + 1.5 * fu); o.rotation.set(r.rx + sway * 0.9 + fu * 1.4, r.ry + fu * T.sp, r.rz + sway * 0.6); }
    tickGlow.material.opacity = 0.6 * bk; tickGlow.position.y = li >= 0 ? tickets[li].rest.y + 0.5 : 0.5;
    cones.forEach((c, i) => { c.rotation.z = (i - 0.5) * 0.5 + Math.sin(t * 1.4 + i * 2) * 0.16; }); coneMat.opacity = 0.035 + 0.03 * bk + 0.04 * win; coneMat.color.copy(cA).lerp(cB, 0.5).offsetHSL(0, -0.2, 0.15);
    // fireworks on the guess
    for (const F of fw) { const k = to > 0 ? ts - F.dt : -1; const a = F.p.geometry.attributes.position; const on = k > 0;
      F.p.material.opacity = on ? Math.max(0, 1 - k / 1.0) : 0; const rr = on ? 9 * (1 - Math.exp(-4 * k)) : 0;
      for (let i = 0; i < NPF; i++) { const th = hash3(i, 1, F.cx) * Math.PI * 2, ph2 = Math.acos(2 * hash3(i, 2, F.cx) - 1); const rk = rr * (0.7 + 0.3 * hash3(i, 3, F.cx));
        a.setXYZ(i, F.cx + rk * Math.sin(ph2) * Math.cos(th), F.cy + rk * Math.cos(ph2) - 3 * k * k, -10 + rk * Math.sin(ph2) * Math.sin(th) * 0.3); }
      a.needsUpdate = true; }
    for (let i = 0; i < NC; i++) { const k = ts > 0 && to > 0 ? ts : -1; const x = (hash3(i, 7, 7) - 0.5) * 56, z = (hash3(i, 8, 7) - 0.5) * 18; const y = k < 0 ? 999 : 46 - k * (9 + hash3(i, 9, 7) * 8) + Math.sin(k * 6 + i) * 0.6;
      e3.set(k * 5 + i, k * 4, i); q4.setFromEuler(e3); v3.set(x + Math.sin(k * 3 + i) * 1.5, y, z); mtx.compose(v3, q4, one); conf.setMatrixAt(i, mtx); }
    conf.instanceMatrix.needsUpdate = true;
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.22), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}
