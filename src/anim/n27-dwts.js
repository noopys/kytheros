// Nov 27 (Kytheros Day 18) Q4: Connor Wood's DWTS finale judges' score (out of 90).
// The Season 35 ballroom: glass-panel back wall glowing purple, the Mirrorball trophy on its pedestal, a Gene Kelly street lamp,
// and rain falling on a glossy floor. Voxel caricatures of Connor Wood (tousled dark-brown mop, big grin) and Rylee Arnold
// (long wavy platinum hair) in their matching black suits dance the "Singin' in the Rain" / "Umbrella" freestyle:
// synced jazz kicks, he opens the umbrella and twirls her, then a dip on the guess while the trophy flashes and confetti falls.
// Every point ticks a floor-tile flash. Count UP from 0 to the guess. The answer is never used.
import { Vox, hash3 } from './voxel.js';
import { rig, counter, seg, smooth, clamp01, pulse, lerp } from './n27-rig.js';
import { pixText, textWidth } from './n27-font.js';
import { CONNOR, RYLEE, torsoVox, headVox, upperArmVox, foreArmVox, thighVox, shinVox } from './n27-dancer.js';

export const UNIT = 'POINTS';
const D = 3.45, OUT0 = 3.1, MAXN = 90, S = 0.42;

// ---------- choreography (keyframes; angles in radians) ----------
// fields: x,z (root offset), y (bob), ry (yaw), tl (torso lean fwd+), tr (torso roll), hn (head nod), hr (head roll)
// ls/rs = [fwd pitch, outward roll] shoulders, le/re elbow bend, lh/rh = [fwd pitch, outward roll] hips, lk/rk knee bend
const Z = { x: 0, z: 0, y: 0, ry: 0, tl: 0, tr: 0, hn: 0, hr: 0, ls: [0.1, 0.15], rs: [0.1, 0.15], le: 0.2, re: 0.2, lh: [0, 0.04], rh: [0, 0.04], lk: 0, rk: 0, umb: 0 };
const K = (t, o) => ({ t, p: { ...Z, ...o } });
const CON = [
  K(0.0, { ry: 0.25, rs: [0.6, 0.25], re: 1.9, ls: [0.2, 0.5], le: 0.4, hr: 0.08 }),
  K(0.3, { ry: 0.2, y: -0.4, lk: 0.35, rk: 0.35, lh: [0.25, 0.05], rh: [0.25, 0.05], rs: [0.6, 0.25], re: 1.9, ls: [0.3, 1.1], le: 0.3 }),
  K(0.55, { ry: 0.15, y: 0.9, lh: [1.25, 0.05], lk: 0.1, rs: [0.6, 0.3], re: 1.9, ls: [0.2, 1.45], le: 0.1, tl: -0.1, hn: -0.1 }),
  K(0.8, { ry: 0.15, y: -0.4, lk: 0.4, rk: 0.4, lh: [0.3, 0.05], rh: [0.3, 0.05], rs: [0.6, 0.3], re: 1.9, ls: [0.2, 1.2], le: 0.3 }),
  K(1.05, { ry: 0.15, y: 0.9, rh: [1.25, 0.05], rk: 0.1, rs: [0.6, 0.3], re: 1.9, ls: [0.2, 1.45], le: 0.1, tl: -0.1, hn: -0.1 }),
  K(1.3, { ry: 0.35, y: -0.2, lk: 0.2, rk: 0.2, rs: [1.4, 0.4], re: 0.9, ls: [0.4, 1.6], le: 0.3, umb: 0.3 }),
  K(1.6, { ry: 0.45, x: 0.2, rs: [2.45, 0.75], re: 0.1, ls: [0.5, 2.5], le: 0.2, umb: 1, hn: -0.15 }),
  K(2.05, { ry: 0.45, x: 0.2, y: -0.3, lk: 0.3, rk: 0.3, rs: [2.55, 0.75], re: 0.1, ls: [0.6, 2.6], le: 0.25, umb: 1, hn: -0.2 }),
  K(2.45, { ry: 0.22, x: 0.1, y: 0.2, tr: 0.1, lh: [0.15, 0.45], lk: 0.15, rh: [0.0, 0.06], rk: 0.0, rs: [2.55, 0.8], re: 0.08, ls: [0.4, 0.6], le: 0.9, umb: 1, hn: -0.08, hr: -0.12 }),
  K(3.6, { ry: 0.25, x: 0.1, y: 0.2, tr: 0.12, lh: [0.15, 0.5], lk: 0.18, rh: [0.0, 0.06], rk: 0.0, rs: [2.6, 0.8], re: 0.06, ls: [0.4, 0.62], le: 0.92, umb: 1, hn: -0.1, hr: -0.14 }),
];
const RYL = [
  K(0.0, { ry: -0.25, rs: [0.1, 0.65], re: 1.7, ls: [0.3, 0.4], le: 0.5, hr: -0.1, y: 0 }),
  K(0.3, { ry: -0.2, y: -0.4, lk: 0.35, rk: 0.35, lh: [0.25, 0.05], rh: [0.25, 0.05], ls: [0.3, 1.1], le: 0.3, rs: [0.2, 1.1], re: 0.3 }),
  K(0.55, { ry: -0.15, y: 0.9, rh: [1.4, 0.05], rk: 0.05, ls: [0.2, 1.45], le: 0.1, rs: [0.2, 1.45], re: 0.1, tl: -0.12, hn: -0.15 }),
  K(0.8, { ry: -0.15, y: -0.4, lk: 0.4, rk: 0.4, lh: [0.3, 0.05], rh: [0.3, 0.05], ls: [0.2, 1.2], le: 0.3, rs: [0.2, 1.2], re: 0.3 }),
  K(1.05, { ry: -0.15, y: 0.9, lh: [1.4, 0.05], lk: 0.05, ls: [0.2, 1.45], le: 0.1, rs: [0.2, 1.45], re: 0.1, tl: -0.12, hn: -0.15 }),
  K(1.3, { ry: -0.3, x: -0.5, y: 0.2, rs: [0.6, 2.2], re: 0.4, ls: [0.2, 0.9], le: 0.6, rk: 0.6, rh: [0.3, 0.1] }),
  K(1.7, { ry: -0.3 - Math.PI, x: -1.4, y: 0.4, rs: [0.4, 2.8], re: 0.2, ls: [0.1, 1.2], le: 0.5, lk: 0.9, lh: [0.4, 0.1], hn: -0.1 }),
  K(2.1, { ry: -0.3 - Math.PI * 2, x: -1.2, y: 0.4, rs: [0.4, 2.8], re: 0.2, ls: [0.1, 1.3], le: 0.5, rk: 0.9, rh: [0.4, 0.1], hn: -0.1 }),
  K(2.45, { ry: -0.3 - Math.PI * 2, x: -0.1, y: 0.3, tl: -0.1, tr: -0.26, hn: -0.12, hr: 0.3, lh: [-0.5, 0.12], lk: 1.2, rh: [0.0, 0.05], rk: 0.0, rs: [0.45, 0.3], re: 1.2, ls: [0.25, 1.85], le: 0.2 }),
  K(3.6, { ry: -0.32 - Math.PI * 2, x: -0.2, y: 0.3, tl: -0.12, tr: -0.28, hn: -0.14, hr: 0.32, lh: [-0.55, 0.12], lk: 1.25, rh: [0.0, 0.05], rk: 0.0, rs: [0.45, 0.3], re: 1.2, ls: [0.25, 1.9], le: 0.18 }),
];
const ease = (k) => k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
function poseAt(keys, t) {
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1], p0 = keys[Math.max(0, i - 1)], p3 = keys[Math.min(keys.length - 1, i + 2)]; const u = clamp01((t - a.t) / (b.t - a.t)); const o = {};
  const cr = (P0, P1, P2, P3) => { const u2 = u * u, u3 = u2 * u; return 0.5 * ((2 * P1) + (-P0 + P2) * u + (2 * P0 - 5 * P1 + 4 * P2 - P3) * u2 + (-P0 + 3 * P1 - 3 * P2 + P3) * u3); };
  for (const f in a.p) { const A = a.p[f], B = b.p[f], A0 = p0.p[f], B3 = p3.p[f]; o[f] = Array.isArray(A) ? [cr(A0[0], A[0], B[0], B3[0]), cr(A0[1], A[1], B[1], B3[1])] : cr(A0, A, B, B3); }
  return o;
}

// ---------- set pieces ----------
function floorVox() { const v = new Vox();
  for (let x = -110; x <= 110; x++) for (let z = -40; z <= 130; z++) { const tile = (Math.floor(x / 10) + Math.floor(z / 10)) & 1; const line = x % 10 === 0 || z % 10 === 0;
    v.set(x, -1, z, line ? '#6a4cc8' : tile ? '#24123e' : '#1b0e30'); }
  return v; }
function wallVox() { const v = new Vox();   // DWTS-style faceted glass panels with glowing frames, three stair steps in front
  for (let x = -120; x <= 120; x++) for (let y = 0; y <= 110; y++) {
    const px = ((x % 16) + 16) % 16, py = y % 26; const diag = (px + Math.floor(y / 26) * 5) % 16 === Math.floor(py * 0.6) % 16;
    const frame = px === 0 || py === 0; let c = diag ? '#4a3a96' : (hash3(x >> 2, y >> 2, 1) > 0.5 ? '#21164a' : '#1c1240');
    v.set(x, y, frame ? 1 : 0, frame ? '#7a5ac8' : c, frame && px === 0 && hash3(x >> 4, y, 3) > 0.6);
  }
  for (let s = 0; s < 3; s++) for (let x = -120; x <= 120; x++) for (let z = 0; z <= 4; z++) { v.set(x, -1 - s * 3 + 0, 2 + s * 5 + z, null); }
  for (let s = 0; s < 3; s++) for (let x = -120; x <= 120; x++) { for (let z = 2 + s * 5; z <= 6 + s * 5; z++) v.set(x, 8 - s * 3, z, '#1a1030'); v.set(x, 8 - s * 3, 6 + s * 5 + 1, '#c9a8ff', true); }
  return v; }
function trophyVox() { const v = new Vox(); const G = '#e8b830', GD = '#b8861c', GL = '#ffe27a';
  // black pedestal (diamond)
  for (let y = 0; y <= 34; y++) { const w = Math.round(Math.abs(17 - y) * 0.55) + 3; for (let x = -w; x <= w; x++) if (Math.abs(x) >= w - 1) { v.set(x, y, 0, '#101018'); v.set(x, y, 1, '#2a2a3a'); } }
  for (let x = -6; x <= 6; x++) for (let z = -4; z <= 4; z++) v.set(x, 35, z, '#14141c');
  // gold stem + cup
  for (let y = 36; y <= 50; y++) { const w = y < 39 ? 4 : y < 46 ? 1 : 1 + Math.round((y - 46) * 0.9); for (let x = -w; x <= w; x++) for (let z = -w; z <= w; z++) if (Math.hypot(x, z) <= w + 0.3) v.set(x, y, z, (x + y) % 3 === 0 ? GL : y % 2 ? G : GD); }
  // mirror ball
  for (let x = -8; x <= 8; x++) for (let y = -8; y <= 8; y++) for (let z = -8; z <= 8; z++) { const r = Math.hypot(x, y, z); if (r > 8.3 || r < 7) continue;
    const h = hash3(x, y, z); v.set(x, 59 + y, z, h > 0.85 ? '#ffffff' : h > 0.55 ? '#d6dbe6' : h > 0.25 ? '#a9b0c0' : '#7a8296', h > 0.93); }
  v.box(-1, 68, -1, 1, 69, 1, GL);
  return v; }
function lampVox() { const v = new Vox(); const I = '#1c1c24';
  v.box(-2, 0, -2, 2, 2, 2, I); v.box(-1, 3, -1, 1, 4, 1, '#2a2a36'); v.box(0, 5, 0, 0, 52, 0, I); v.box(-1, 5, -1, 1, 7, 1, I); v.box(-1, 30, -1, 1, 30, 1, I);
  v.box(-3, 53, -3, 3, 53, 3, I); for (let y = 54; y <= 60; y++) { const w = y < 58 ? 2 : 3; for (let x = -w; x <= w; x++) for (let z = -w; z <= w; z++) v.set(x, y, z, (Math.abs(x) === w || Math.abs(z) === w) && y < 60 ? '#fff1b8' : I, (Math.abs(x) === w || Math.abs(z) === w) && y < 60); }
  v.box(-4, 61, -4, 4, 61, 4, I); v.box(-1, 62, -1, 1, 63, 1, I); v.set(0, 64, 0, I);
  for (const s of [-1, 1]) { v.set(s * 2, 48, 0, I); v.set(s * 3, 49, 0, I); v.set(s * 4, 50, 0, I); } return v; }
function umbrellaVox() { const v = new Vox(); // open umbrella, handle in the hand (origin), shaft along +y; the scene flips it so it rises out of the fist
  const SH = '#c9ccd6', CAN = '#121118', CAN2 = '#26232f', RIB = '#8a8a99', TIP = '#e8e2ff';
  v.box(-1, -1, -1, 1, 18, 1, SH); v.box(-1, -5, -1, 1, -2, 1, '#6a3e1e'); v.box(-1, -7, 0, 1, -6, 3, '#6a3e1e'); v.box(-1, -6, 3, 1, -4, 4, '#6a3e1e');   // shaft + wooden crook
  const R0 = 17, TOP = 26, DROP = 10;
  for (let x = -R0; x <= R0; x++) for (let z = -R0; z <= R0; z++) { const r = Math.hypot(x, z); if (r > R0 + 0.4) continue; const y = TOP - Math.round((r / R0) ** 1.6 * DROP);
    const ang = Math.atan2(z, x); const panel = Math.floor(((ang + Math.PI) / (Math.PI * 2)) * 8 + 0.5) % 8; const ribLine = Math.abs(Math.sin(ang * 4)) < 0.12 && r > 2;
    const c = ribLine ? RIB : panel % 2 ? CAN : CAN2; v.set(x, y, z, c); v.set(x, y - 1, z, r > R0 - 1.2 ? TIP : '#0a090e');
    if (r > R0 - 0.8) { const sc = Math.abs(Math.sin(ang * 4)) < 0.25 ? 1 : 0; if (sc) v.set(x, y - 2, z, TIP); } }
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 - Math.PI; const x = Math.round(Math.cos(a) * R0), z = Math.round(Math.sin(a) * R0); v.set(x, TOP - DROP - 2, z, '#f4f0ff'); }   // rib tips
  for (let k = 1; k < 9; k++) { for (let q = 0; q < 8; q++) { const a = q / 8 * Math.PI * 2; v.set(Math.round(Math.cos(a) * k * 1.1), 18 + Math.round(k * 0.7), Math.round(Math.sin(a) * k * 1.1), RIB); } }   // stretchers
  v.box(0, TOP + 1, 0, 0, TOP + 3, 0, '#e0e0ea'); return v; }

function dancer(R, p, who) {
  const girl = who === 'rylee'; const geo = (vx) => R.vobj(vx, { scale: S, jitter: 0.03 });
  const root = new R.THREE.Group(); const hips = new R.THREE.Group(); hips.position.y = 27 * S; root.add(hips);
  const torso = geo(torsoVox(p, girl)); hips.add(torso);
  const neck = new R.THREE.Group(); neck.position.y = 19 * S; torso.add(neck); const head = geo(headVox(p, who)); neck.add(head);
  const arm = (s) => { const sh = new R.THREE.Group(); sh.position.set(s * 9 * S, 16.5 * S, 0); torso.add(sh); const up = geo(upperArmVox()); sh.add(up);
    const el = new R.THREE.Group(); el.position.y = -10 * S; sh.add(el); el.add(geo(foreArmVox(p))); const hand = new R.THREE.Group(); hand.position.y = -11.5 * S; el.add(hand); return { sh, el, hand }; };
  const leg = (s) => { const hp = new R.THREE.Group(); hp.position.set(s * 3.5 * S, 0, 0); hips.add(hp); hp.add(geo(thighVox()));
    const kn = new R.THREE.Group(); kn.position.y = -13 * S; hp.add(kn); kn.add(geo(shinVox(girl))); return { hp, kn }; };
  const L = arm(1), Rr = arm(-1), LL = leg(1), RL = leg(-1);
  root.scale.setScalar(p.h);
  const apply = (q, bx) => {
    root.position.set(bx + q.x, q.y * S * 2, q.z); root.rotation.y = q.ry;
    torso.rotation.set(q.tl, 0, q.tr); neck.rotation.set(q.hn, 0, q.hr);
    L.sh.rotation.set(-q.ls[0], 0, q.ls[1]); L.el.rotation.x = -q.le; Rr.sh.rotation.set(-q.rs[0], 0, -q.rs[1]); Rr.el.rotation.x = -q.re;
    LL.hp.rotation.set(-q.lh[0], 0, q.lh[1]); LL.kn.rotation.x = q.lk; RL.hp.rotation.set(-q.rh[0], 0, -q.rh[1]); RL.kn.rotation.x = q.rk;
    // keep the standing foot on the floor: lift the root by the lower foot's height deficit
    const legLen = 27 * S; const h1 = Math.cos(q.lh[0]) * 13 * S + Math.cos(q.lh[0] - q.lk) * 14 * S, h2 = Math.cos(q.rh[0]) * 13 * S + Math.cos(q.rh[0] - q.rk) * 14 * S;
    const drop = legLen - Math.max(h1, h2); hips.position.y = 27 * S - drop;
  };
  return { root, hips, torso, head, L, R: Rr, LL, RL, apply };
}

export function createScene({ canvas, W, H, from = 0, to = 82, lite = false }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = 0;
  const R = rig({ canvas, W, H, lite, VW: 64, exposure: 1.12, envI: 0.45, ao: 0.45 }); const { THREE, scene } = R;
  const cnt = counter({ from, to, c0: 0.3, c1: 2.45 });
  const NB = Math.max(1, Math.min(to, 10)); const beats = cnt.beats(NB);
  // set
  const floor = R.objOf(R.geoOf(floorVox(), { scale: S, jitter: 0.02 }), false, R.glossMat); scene.add(floor);
  const wall = R.objOf(R.geoOf(wallVox(), { scale: S, jitter: 0.03 }), false); wall.position.set(0, -2 * S, -40 * S); scene.add(wall);
  const trophy = R.vobj(trophyVox(), { scale: S * 0.62, mat: 'metal' }); trophy.position.set(15.5, 0, -8); scene.add(trophy);
  const lamp = R.vobj(lampVox(), { scale: S }); lamp.position.set(-15.5, 0, -6); scene.add(lamp);
  const lampGlow = R.glow('#ffe6a0', 14, 0.55); lampGlow.position.set(-15.5, 57 * S, -4);
  const ballGlint = R.glow('#ffffff', 10, 0); ballGlint.position.set(15.5, 59 * S * 0.62, -4);
  // "DWTS" sign in lights on the wall
  if (false) { const v = new Vox(); const txt = 'DWTS'; const w = textWidth(txt) * 3; pixText(txt, (x, y) => v.box(x * 3, -y * 3, 0, x * 3 + 2, -y * 3 + 2, 0, '#ffd86a', true)); const o = R.vobj(v, { scale: S * 0.9 }); o.position.set(-w * S * 0.45, 31, -37 * S); scene.add(o); }
  // dancers
  const con = dancer(R, CONNOR, 'connor'), ryl = dancer(R, RYLEE, 'rylee'); scene.add(con.root, ryl.root);
  const CX = -6, RX = 6;
  const umb = R.vobj(umbrellaVox(), { scale: S * 0.85, mat: 'gloss' }); con.R.hand.add(umb); umb.rotation.x = Math.PI; umb.position.y = -0.6 * S;
  const furl = (() => { const v = new Vox(); v.box(0, -2, 0, 0, 33, 0, '#2a2a30'); v.set(0, -3, 1, '#5a3a20'); v.set(0, -4, 2, '#5a3a20'); v.set(0, -4, 3, '#5a3a20'); v.set(0, -3, 4, '#5a3a20');
    for (let y = 8; y <= 30; y++) { const r = Math.round((30 - y) / 22 * 2.2); for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (Math.hypot(x, z) <= r + 0.3) v.set(x, y, z, (x + z + y) % 4 === 0 ? '#35333f' : '#1c1b22'); } return R.vobj(v, { scale: S * 0.9, mat: 'gloss' }); })();
  con.R.hand.add(furl); furl.rotation.x = Math.PI; // handle in the hand, canopy up the arm
  // lights
  scene.add(new THREE.HemisphereLight('#b9a6ff', '#1a0f2a', 0.7));
  const key = R.keyLight('#fff2e6', 1.7, [12, 60, 60], 40); key.target.position.set(0, 8, 0);
  const rimL = new THREE.SpotLight('#9a6cff', 900, 120, 0.5, 0.6, 1.2); rimL.position.set(-28, 40, -10); rimL.target.position.set(0, 6, 0); scene.add(rimL, rimL.target);
  const rimR = new THREE.SpotLight('#ff6cc8', 700, 120, 0.5, 0.6, 1.2); rimR.position.set(28, 40, -10); rimR.target.position.set(0, 6, 0); scene.add(rimR, rimR.target);
  const spot = new THREE.SpotLight('#ffffff', 0, 120, 0.32, 0.5, 1.0); spot.position.set(0, 60, 25); spot.target.position.set(0, 0, 0); scene.add(spot, spot.target);
  // spotlight cones (additive), floor pool
  const coneMat = new THREE.MeshBasicMaterial({ color: '#cbb8ff', transparent: true, opacity: 0.08, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }); R.disposables.push(coneMat);
  const cones = [-16, 0, 16].map((x, i) => { const g = new THREE.ConeGeometry(9, 60, 24, 1, true); R.disposables.push(g); const m = new THREE.Mesh(g, coneMat); m.position.set(x, 30, -6); m.rotation.z = i === 0 ? -0.25 : i === 2 ? 0.25 : 0; scene.add(m); return m; });
  const pool = R.glow('#d8c8ff', 34, 0.25); pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.05, 0);
  // rain (streaks) + splashes
  const NR = lite ? 140 : 260; const rainG = new THREE.BufferGeometry(); const rp = new Float32Array(NR * 6); rainG.setAttribute('position', new THREE.BufferAttribute(rp, 3)); R.disposables.push(rainG);
  const rainM = new THREE.LineBasicMaterial({ color: '#cfe4ff', transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }); R.disposables.push(rainM);
  const rain = new THREE.LineSegments(rainG, rainM); rain.frustumCulled = false; scene.add(rain);
  const spl = R.particles(lite ? 40 : 70, '#dfeaff', 0.9, 0.8, scene);
  // floor tile flashes on each beat (two glow quads under the dancers) + confetti
  const tileF = [R.glow('#ffd86a', 14, 0), R.glow('#b98cff', 14, 0)]; tileF.forEach((m) => { m.rotation.x = -Math.PI / 2; m.position.y = 0.08; });
  const NC = lite ? 60 : 120; const conf = R.cubes(NC, 0.55, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, metalness: 0.6 })); R.disposables.push(conf.material);
  const col = new THREE.Color(); for (let i = 0; i < NC; i++) conf.setColorAt(i, col.set(['#ffd86a', '#e6e6f0', '#ff8ad0', '#b98cff'][i % 4])); conf.instanceColor.needsUpdate = true;
  const mtx = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const dir = new THREE.Vector3(0, 0.2, 1).normalize();
  function update(t) {
    const cf = cnt.cntAt(t), count = Math.min(to, Math.max(0, Math.round(cf))); const ts = t - cnt.c1; const win = ts > 0 ? Math.exp(-2.4 * ts) : 0;
    const zk = smooth(seg(t, 1.2, 2.4)); R.look(0, 12.5 + 3.2 * zk, 0, 1.45 - 0.14 * zk + 0.04 * smooth(seg(t, 2.4, 3.5)), dir);
    const tt = Math.min(t, 3.6); con.apply(poseAt(CON, tt), CX); ryl.apply(poseAt(RYL, tt), RX);
    // groove on top of the keys: hip sway + counter-swaying shoulders + a little bounce on the beat (settles in the final pose)
    { const g = 1 - 0.75 * smooth(seg(t, 2.3, 2.7)), w = Math.PI * 2 * 1.6; [[con, 0], [ryl, 0.9]].forEach(([d, ph]) => { const sw = Math.sin(t * w + ph);
        d.hips.rotation.z = 0.09 * sw * g; d.hips.rotation.y = 0.07 * Math.sin(t * w * 0.5 + ph) * g; d.torso.rotation.z += -0.11 * sw * g; d.hips.position.y += 0.35 * Math.abs(Math.cos(t * w + ph)) * g; d.head.rotation.z = 0.06 * sw * g; }); }
    const op = smooth(seg(t, 1.4, 1.72)); umb.visible = op > 0; furl.visible = !umb.visible; { const k = op, ob = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; const xz = lerp(0.1, 1, k < 1 ? Math.max(0, ob) : 1); umb.scale.set(xz, lerp(1.12, 1, k), xz); umb.rotation.y = (1 - k) * 2.2; }
    // beats
    let li = -1; for (let i = 0; i < NB; i++) if (beats[i] <= t) li = i; const since = li >= 0 ? t - beats[li] : 9; const bk = pulse(since, 6) * (to > 0 ? 1 : 0);
    tileF[0].position.set(CX + (li % 2 ? 3 : -3), 0.08, 2); tileF[1].position.set(RX + (li % 2 ? -3 : 3), 0.08, 2); tileF[0].material.opacity = 0.55 * bk; tileF[1].material.opacity = 0.55 * bk;
    // lights
    spot.intensity = 380 * smooth(seg(t, 1.3, 2.2)) + 500 * win; pool.material.opacity = 0.2 + 0.15 * smooth(seg(t, 1.3, 2.2)) + 0.2 * win;
    rimL.intensity = 900 + 500 * bk; rimR.intensity = 700 + 500 * bk; coneMat.opacity = 0.05 + 0.04 * bk + 0.06 * win;
    cones.forEach((c, i) => { c.rotation.z = (i - 1) * 0.25 + Math.sin(t * 1.6 + i * 2) * 0.12; });
    ballGlint.material.opacity = 0.3 + 0.25 * Math.sin(t * 9) ** 2 + 0.5 * win; ballGlint.scale.setScalar(1 + 0.5 * win); trophy.rotation.y = t * 0.6;
    lampGlow.material.opacity = 0.5 + 0.05 * Math.sin(t * 13);
    // rain
    const rainK = 0.65 + 0.35 * smooth(seg(t, 1.2, 2)); rainM.opacity = 0.5 * rainK;
    for (let i = 0; i < NR; i++) { const x = (hash3(i, 1, 1) - 0.5) * 70, z = (hash3(i, 2, 1) - 0.5) * 30 - 2, sp = 34 + hash3(i, 3, 1) * 10; const y = 46 - ((t * sp + hash3(i, 4, 1) * 50) % 50);
      rp.set([x, y, z, x - 0.25, y + 2.2, z], i * 6); }
    rainG.attributes.position.needsUpdate = true;
    { const a = spl.geometry.attributes.position; for (let k = 0; k < a.count; k++) { const life = (t * 2.2 + hash3(k, 9, 2)) % 1; a.setXYZ(k, (hash3(k, 5, Math.floor(t * 2.2 + hash3(k, 9, 2))) - 0.5) * 60, 0.2 + life * 1.2 * (1 - life) * 4, (hash3(k, 6, 2) - 0.5) * 24); } a.needsUpdate = true; }
    // confetti on the guess
    for (let i = 0; i < NC; i++) { const k = ts > 0 ? ts : -1; const x = (hash3(i, 7, 7) - 0.5) * 56, z = (hash3(i, 8, 7) - 0.5) * 18; const y = k < 0 ? 999 : 44 - k * (8 + hash3(i, 9, 7) * 8) + Math.sin(k * 6 + i) * 0.6;
      e3.set(k * 5 + i, k * 4, i); q4.setFromEuler(e3); v3.set(x + Math.sin(k * 3 + i) * 1.5, y, z); mtx.compose(v3, q4, one); conf.setMatrixAt(i, mtx); }
    conf.instanceMatrix.needsUpdate = true;
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.22), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}
