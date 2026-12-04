// Dec 2 (Kytheros Day 23) Q2: what did Fox charge for a 30-second Super Bowl LIX ad (to the nearest million dollars)?
// Super Bowl night. A big voxel TV on the left plays the FOX broadcast (blocky FOX logo, "SUPER BOWL LIX" lower third, a 30-second
// ad clock). Every count tick = $1M: a green cash bundle with a gold strap flies off the TV and lands on a pallet, stacking
// a pyramid (cap 36 bundles; the count still runs to any guess). The ad clock runs down as the stack grows. On the guess the
// Lombardi trophy (right, on a lit riser) pops with a flash and confetti falls. LIX glows on the stadium ribbon board.
import { Vox, hash3 } from './voxel.js';
import { rig, counter, seg, smooth, clamp01, pulse, lerp, easeOutCubic } from './n27-rig.js';

export const UNIT = 'MILLION $';
// big guesses tick in k / M / B / T so the gold counter never outgrows the stage
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
const D = 3.45, OUT0 = 3.12, S = 0.5, VCAP = 15, TVX = -18, PX = 8, PW = 4.95, BH = 3.2, TRX = 26, BS = 0.8, ROWS = 5;
const GOLD = '#ffc21a';

function standsV() { const v = new Vox();
  for (let x = -180; x <= 180; x++) for (let y = 0; y <= 200; y++) { const z = Math.round(-40 - y * 0.45); const row = Math.floor(y / 6);
    const aisle = ((x % 34) + 34) % 34 < 2; const crowd = hash3(x, y, 3);
    let c = aisle ? '#161a3a' : (y % 6 === 0 ? '#1a2048' : row % 2 ? '#1c2250' : '#171c44');
    if (!aisle && y % 6 > 1 && crowd > 0.94) c = ['#8a3a3a', '#a09a90', '#34509a', '#206a50', '#9a7a30', '#5a3a80'][Math.floor(hash3(x, y, 9) * 6)];
    if (y > 150) c = y % 5 === 0 ? '#0e1230' : '#12173a';
    v.set(x, y, z, c); }
  return v; }
function floorV() { const v = new Vox(); for (let x = -170; x <= 170; x++) for (let z = -42; z <= 230; z++) { const st = Math.floor((x + 400) / 24) % 2; const line = ((x + 400) % 48 === 0) || (z === -41 && 0) ;
  v.set(x, -1, z, line ? '#e8ecf0' : hash3(x >> 1, 4, z >> 1) > 0.8 ? (st ? '#2a7a38' : '#27703a') : st ? '#2f8a40' : '#2b7e3b'); } return v; }
function boardV() { const v = new Vox();
  v.box(-6, 100, -2, 62, 132, 0, '#0d1538'); v.box(-6, 100, 0, 62, 101, 1, '#e8403a'); v.box(-6, 131, 0, 62, 132, 1, '#4a6fd0'); v.box(-7, 100, 0, -7, 132, 1, '#aab0c8'); v.box(63, 100, 0, 63, 132, 1, '#aab0c8');
  const th = 5, h = 22, w = 16, y0 = 105; const dx0 = -22; const G = (x, y, z) => '#ffc21a';
  // L
  v.box(dx0 + 20, y0, 1, dx0 + 20 + th - 1, y0 + h - 1, 2, GOLD, true); v.box(dx0 + 20, y0, 1, dx0 + 20 + w - 1, y0 + th - 1, 2, GOLD, true);
  // I (with serifs)
  v.box(dx0 + 49, y0, 1, dx0 + 49 + th - 1, y0 + h - 1, 2, GOLD, true); v.box(dx0 + 44, y0, 1, dx0 + 54, y0 + 3, 2, GOLD, true); v.box(dx0 + 44, y0 + h - 4, 1, dx0 + 54, y0 + h - 1, 2, GOLD, true);
  // X
  for (let y = 0; y < h; y++) { const dx = Math.round(y / (h - 1) * (w - th)); v.box(dx0 + 72 + dx, y0 + y, 1, dx0 + 72 + dx + th - 1, y0 + y, 2, GOLD, true); v.box(dx0 + 72 + (w - th) - dx, y0 + y, 1, dx0 + 72 + (w - th) - dx + th - 1, y0 + y, 2, GOLD, true); }
  return v; }
function lightBankV() { const v = new Vox(); v.box(0, 0, 0, 15, 5, 1, '#fff4d8', true); v.box(-1, -1, -1, 16, -1, 0, '#333a5a'); v.box(-1, 6, -1, 16, 6, 0, '#333a5a'); return v; }
function tvV() { const v = new Vox(); const BZ = '#2a2d3a', BZL = '#3c4052', BZD = '#1c1e28';
  v.box(-30, -8, -10, 30, -1, 8, '#33384c'); v.box(-30, -1, -10, 30, -1, 8, '#4a5070'); for (let x = -20; x <= 20; x += 20) v.box(x - 6, -7, 8, x + 6, -3, 8, '#1c2034'); v.box(-30, -8, 8, 30, -8, 8, '#e8403a');
  v.box(-26, 0, -6, 26, 38, 6, (x, y, z) => (z === 6 ? ((x + y) % 11 === 0 ? BZL : BZ) : BZD));
  v.box(-22, 4, 5, 22, 34, 6, '#06080e');
  v.box(-20, 4, -20, 20, 33, -7, BZD); v.box(-14, 7, -26, 14, 29, -21, '#16181f');
  v.box(-24, 1, 6, -21, 2, 6, '#e8403a', true); v.set(23, 1, 6, '#5fd46a', true);
  v.line([0, 39, -10], [-13, 54, -10], '#aab0be'); v.line([0, 39, -10], [13, 54, -10], '#aab0be'); v.box(-1, 38, -12, 1, 40, -8, BZL); v.box(-14, 54, -11, -12, 55, -9, GOLD, true); v.box(12, 54, -11, 14, 55, -9, GOLD, true);
  return v; }
function palletV() { const v = new Vox(); const W1 = '#8a5a30', W2 = '#6e4624', W3 = '#a06c3a';
  v.box(-21, 1, -7, 21, 2, 7, (x, y, z) => ((x + 40) % 9 < 7 ? W1 : W2)); for (const x of [-19, 0, 19]) v.box(x - 3, 0, -7, x + 3, 0, 7, W2); v.box(-21, 2, -7, 21, 2, -7, W3); v.box(-21, 2, 7, 21, 2, 7, W3); return v; }
function brickV() { const v = new Vox(); const G1 = '#4fa85a', G2 = '#3e8f4a', G3 = '#6cc276';
  v.box(-3, 0, -2, 2, 3, 1, (x, y, z) => (y === 3 ? G3 : (x + z + y) % 3 === 0 ? G2 : G1));
  v.box(-1, 0, -2, 0, 3, 1, '#f2c438'); v.box(-1, 3, -2, 0, 3, 1, '#ffe27a'); v.set(-1, 2, 1, '#9a6a10'); v.set(0, 1, 1, '#9a6a10'); v.set(-1, 1, 1, '#c89a20'); v.set(0, 2, 1, '#c89a20');
  return v; }
function rizerV() { const v = new Vox();
  for (let x = -12; x <= 12; x++) for (let z = -10; z <= 10; z++) { const r = Math.hypot(x / 12, z / 10); if (r > 1) continue; v.set(x, 0, z, '#12163a'); v.set(x, 1, z, r > 0.86 ? '#6cb4ff' : '#1c2250', r > 0.86); v.set(x, 2, z, r > 0.9 ? '#aab4d8' : '#242c64'); if (r < 0.9) v.set(x, 3, z, '#2e3878'); }
  return v; }
function trophyV() { const v = new Vox(); const sil = (x, r) => (x < -r * 0.35 ? '#dfe4f0' : x < r * 0.35 ? '#b4bccf' : '#7f88a2');
  const disc = (y, r, f) => { for (let x = -Math.ceil(r); x <= Math.ceil(r); x++) for (let z = -Math.ceil(r); z <= Math.ceil(r); z++) if (Math.hypot(x, z) <= r + 0.3) v.set(x, y, z, f(x, z, r)); };
  for (let y = 0; y <= 2; y++) disc(y, 8, (x, z, r) => (x < -2 ? '#dfe3ec' : '#b4bacb'));
  disc(3, 7, () => '#9aa2b8');
  for (let y = 4; y <= 17; y++) { const k = (y - 4) / 13; disc(y, 2.6 + 4.2 * (1 - k) ** 2.2, (x, z, r) => sil(x, r)); }
  for (let y = 18; y <= 49; y++) { const u = (y - 33) / 15.5; const r = 6.6 * Math.pow(Math.max(0, 1 - Math.abs(u) ** 1.5), 0.62); if (r < 0.4) continue; disc(y, r, (x, z, rr) => sil(x, rr)); }
  // laces on the front
  for (let y = 28; y <= 38; y += 2) for (let x = -2; x <= 2; x++) v.set(x, y, 8, '#7e869c'); v.box(0, 27, 8, 0, 39, 8, '#7e869c');
  v.box(-3, 5, 8, 3, 9, 8, GOLD);   // name plate
  return v; }
// blocky FOX wordmark + broadcast graphics on the screen texture
function drawScreen(g, w, h, frac, tt) {
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#1b3f9c'); bg.addColorStop(1, '#0b1b52'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.07)'; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(w * (0.1 + i * 0.13), 0); g.lineTo(w * (0.1 + i * 0.13) + 70, 0); g.lineTo(w * (0.1 + i * 0.13) - 90, h); g.lineTo(w * (0.1 + i * 0.13) - 160, h); g.fill(); }
  // FOX
  const lw = 56, lh = 112, x0 = w * 0.5 - 112, y0 = h * 0.5 - 70, th = 24; g.fillStyle = '#ffffff'; g.strokeStyle = '#0b1b52'; g.lineWidth = 4;
  const R = (x, y, ww, hh) => { g.fillRect(x, y, ww, hh); };
  R(x0, y0, th, lh); R(x0, y0, lw, th - 4); R(x0, y0 + 44, lw - 8, th - 6);   // F
  const ox = x0 + 70; R(ox, y0, lw, th - 4); R(ox, y0 + lh - th + 4, lw, th - 4); R(ox, y0, th, lh); R(ox + lw - th + 2, y0, th - 2, lh);   // O
  const xx = x0 + 140; g.beginPath(); g.moveTo(xx, y0); g.lineTo(xx + 26, y0); g.lineTo(xx + lw + 4, y0 + lh); g.lineTo(xx + lw - 22, y0 + lh); g.closePath(); g.fill(); g.beginPath(); g.moveTo(xx + lw, y0); g.lineTo(xx + lw - 26, y0); g.lineTo(xx - 4, y0 + lh); g.lineTo(xx + 22, y0 + lh); g.closePath(); g.fill();
  // lower third
  g.fillStyle = '#e8403a'; g.fillRect(0, h - 58, w, 8); g.fillStyle = '#081038'; g.fillRect(0, h - 50, w, 50);
  g.fillStyle = '#ffffff'; g.font = "bold 24px 'Press Start 2P', monospace"; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('SUPER BOWL', 14, h - 25);
  g.fillStyle = GOLD; g.fillText('LIX', 14 + 24 * 11, h - 25);
  // 30-second ad clock
  const cx = w - 52, cy = 54, r = 34; g.fillStyle = 'rgba(8,16,56,0.9)'; g.beginPath(); g.arc(cx, cy, r + 6, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#33407a'; g.lineWidth = 9; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = GOLD; g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - frac)); g.stroke();
  g.fillStyle = '#fff'; g.font = "bold 22px 'Press Start 2P', monospace"; g.textAlign = 'center'; g.fillText(String(Math.max(0, Math.round(30 * (1 - frac)))), cx, cy + 2);
  g.fillStyle = '#e8403a'; g.fillRect(14, 14, 74, 24); g.fillStyle = '#fff'; g.font = "bold 14px 'Press Start 2P', monospace"; g.textAlign = 'center'; g.fillText('AD', 51, 27);
  const sc = g.createLinearGradient(0, 0, 0, h); sc.addColorStop(0, 'rgba(255,255,255,0.10)'); sc.addColorStop(0.4, 'rgba(255,255,255,0)'); g.fillStyle = sc; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(0,0,0,0.10)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);
}

export function createScene({ canvas, W, H, from = 0, to, lite }) {
  const R = rig({ canvas, W, H, lite, VW: 100, exposure: 1.1, envI: 0.4, ao: 0.45 }); const { THREE, scene } = R;
  const cnt = counter({ from, to, c0: 0.3, c1: 2.6 }); const HIT = cnt.c1;
  const span = Math.max(0, to - from); const vScale = span > VCAP ? VCAP / span : 1; const vTo = Math.round(span * vScale);
  scene.add(R.vobj(standsV(), { scale: S })); scene.add(R.vobj(floorV(), { scale: S }));
  const board = R.vobj(boardV(), { scale: S }); board.position.set(0, 1, -30); board.scale.set(0.55, 0.55, 0.55); scene.add(board);
  for (const x of [-130, -62, 6, 74, 142]) { const lb = R.vobj(lightBankV(), { scale: S, shadow: false }); lb.position.set(x * S, 164 * S - 20 + (x % 2), -66 * S - 38); scene.add(lb); const gl = R.glow('#fff0c8', 22, 0.35); gl.position.set(x * S + 4, 164 * S - 17, -66 * S - 30); }
  const tv = R.vobj(tvV(), { scale: S }); tv.position.set(TVX, 4.5, 0); scene.add(tv);
  const ST = R.canvasTex(450, 310); drawScreen(ST.g, 450, 310, 0, 0); ST.t.needsUpdate = true;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(45 * S, 31 * S), new THREE.MeshBasicMaterial({ map: ST.t, toneMapped: false })); R.disposables.push(screen.geometry, screen.material);
  screen.position.set(TVX, 4.5 + 19 * S, 6.1 * S + 0.55); scene.add(screen);
  const scrGlow = R.glow('#6a9cff', 34, 0.22); scrGlow.position.set(TVX, 14, 6);
  const pal = R.vobj(palletV(), { scale: S }); pal.position.set(PX, 0, 0); scene.add(pal);
  const riser = R.vobj(rizerV(), { scale: S * 0.9 }); riser.position.set(TRX, 0, 0); scene.add(riser);
  const trophy = R.vobj(trophyV(), { scale: 0.56 }); trophy.position.set(TRX, 2.1, 0); scene.add(trophy);
  const spot0 = 0; const spot = R.glow('#fff2c8', 40, 0.16); spot.position.set(TRX, 22, -6); const halo = R.glow('#ffe9a0', 30, 0); halo.position.set(TRX, 17, 8);
  const brG = R.geoOf(brickV(), { scale: S * BS * 2 });
  const rows = []; { let n = 0; for (let j = 0; j < ROWS && n < VCAP; j++) for (let i = 0; i < ROWS - j && n < VCAP; i++, n++) rows.push({ x: PX - (ROWS * PW) / 2 + PW / 2 + (i + j * 0.5) * PW + 0.2, y: 1.4 + j * BH }); }
  const bricks = Array.from({ length: Math.min(vTo, VCAP) }, (_, n) => { const g = R.objOf(brG); g.visible = false; scene.add(g); return { g, tk: cnt.tAt(from + (n + 1) / vScale), p: rows[n], rz: (hash3(n, 3, 1) - 0.5) * 0.5, sp: (hash3(n, 5, 2) - 0.5) * 6 }; });
  scene.add(new THREE.HemisphereLight('#9ab0ff', '#1a2a1c', 0.75));
  const key = R.keyLight('#fff0d6', 1.8, [-40, 80, 60], 80); key.target.position.set(0, 10, 0);
  const rim = new THREE.DirectionalLight('#7aa0ff', 0.7); rim.position.set(60, 40, -50); scene.add(rim);
  const tvLight = new THREE.PointLight('#8ab0ff', 40, 60, 1.5); tvLight.position.set(TVX + 16, 24, 20); scene.add(tvLight);
  const flash = R.particles(36, '#ffffff', 2.4, 0.9); const fpos = flash.geometry.attributes.position;
  const sparks = R.particles(30, '#ffe27a', 2, 1); const spos = sparks.geometry.attributes.position;
  const NC = 70; const conf = R.cubes(NC, 0.9, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); const cols = ['#ffc21a', '#4a8cff', '#e8403a', '#ffffff', '#5fd46a']; cols.forEach(() => 0); for (let i = 0; i < NC; i++) conf.setColorAt(i, new THREE.Color(cols[i % 5])); conf.instanceColor.needsUpdate = true; R.disposables.push(conf.material);
  const dummy = new THREE.Object3D(); const dir = new THREE.Vector3(0.22, 0.17, 1).normalize(); const pS = (i) => hash3(i, 5, 17);
  let lastClock = -1;
  function update(t) {
    const cf = cnt.cntAt(t), count = Math.min(to, Math.max(from, Math.round(cf))); const ts = t - HIT; const fr = cnt.frac(t);
    const clock = Math.round(30 * (1 - fr)); if (clock !== lastClock) { lastClock = clock; drawScreen(ST.g, 450, 310, fr, t); ST.t.needsUpdate = true; }
    const DUR = 0.34; let lastB = null;
    for (const b of bricks) { const u = clamp01((t - (b.tk - DUR)) / DUR); b.g.visible = u > 0;
      if (u <= 0) continue; const e = easeOutCubic(u), sx = TVX + 13, sy = 20;
      const land = t - b.tk;
      b.g.position.set(lerp(sx, b.p.x, e) + b.sp * (1 - e) * 0.2, lerp(sy, b.p.y, u * u * (3 - 2 * u)) + 11 * Math.sin(Math.PI * Math.min(1, u)) * (1 - u * 0.2) * (u < 1 ? 1 : 0), 1.5 + b.sp * 0.05);
      b.g.rotation.set(0, 0, (1 - e) * (b.rz * 8 + 1.2)); const sq = land > 0 ? 0.1 * Math.exp(-14 * land) * Math.cos(land * 30) : 0; b.g.scale.set(1 + sq, 1 - sq, 1);
      if (u >= 1) lastB = b; }
    // camera: starts on the TV, drifts toward the stack + trophy
    const kick = ts > 0 ? 0.3 * Math.exp(-9 * ts) * Math.sin(ts * 50) : 0; const cm = smooth(seg(t, 0, 2.4));
    R.look(lerp(-4, 0, cm) + kick, 15, 0, lerp(1.42, 1.48, cm), dir);
    // stadium camera flashes
    for (let i = 0; i < 36; i++) { const ph = t * 6 + i * 3.7; const on = (Math.sin(ph) * Math.sin(ph * 2.3 + i) > 0.82) || (ts > 0 && ts < 0.9 && pS(i + 50) > 0.5 && Math.sin(ph * 3) > 0.2);
      if (!on) { fpos.setXYZ(i, 0, -999, 0); continue; } const y = 8 + pS(i) * 30; fpos.setXYZ(i, -50 + pS(i + 9) * 100, y + 6, -30 - y * 0.2); }
    fpos.needsUpdate = true;
    // gold sparks at each landing (latest bricks)
    for (let i = 0; i < 30; i++) { const bi = Math.max(0, bricks.filter((b) => b.tk <= t).length - 1 - (i >> 3)); const b = bricks[bi]; const age = b ? t - b.tk : -1;
      if (!b || age < 0 || age > 0.3) { spos.setXYZ(i, 0, -999, 0); continue; } const a = pS(i + bi * 7) * Math.PI, sp = 6 + pS(i + 3) * 8; spos.setXYZ(i, b.p.x + Math.cos(a) * sp * age, b.p.y + 1 + Math.sin(a) * sp * age - 18 * age * age, 5); }
    spos.needsUpdate = true;
    // finale: trophy pop, halo flash, confetti
    const pop = ts > 0 ? Math.exp(-7 * ts) * Math.sin(ts * 22) : 0; trophy.position.y = 2.1 + (ts > 0 ? 1.4 * Math.exp(-6 * ts) * Math.abs(Math.sin(ts * 14)) : 0); trophy.rotation.y = ts > 0 ? 0.35 * Math.exp(-3 * ts) * Math.sin(ts * 9) : 0;
    halo.material.opacity = ts > 0 ? 0.85 * Math.exp(-3.2 * ts) : 0; spot.material.opacity = 0.16 + (ts > 0 ? 0.3 * Math.exp(-2 * ts) : 0);
    for (let i = 0; i < NC; i++) { const u = ts - pS(i + 100) * 0.35; if (u < 0 || ts < 0) { dummy.position.set(0, -999, 0); dummy.scale.set(0, 0, 0); } else { const a = pS(i) * 6.28; dummy.scale.set(1, 1, 1);
        dummy.position.set(TRX - 10 + pS(i + 20) * 40 + Math.sin(u * 5 + a) * 2, 62 - u * (14 + pS(i + 40) * 14) + pS(i + 60) * 8, 12 + pS(i + 7) * 12); dummy.rotation.set(u * 8 + a, u * 6, u * 5); }
      dummy.updateMatrix(); conf.setMatrixAt(i, dummy.matrix); }
    conf.instanceMatrix.needsUpdate = true;
    scrGlow.material.opacity = 0.2 + 0.04 * Math.sin(t * 9);
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.2), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}
