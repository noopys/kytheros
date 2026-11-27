// Nov 28 (Kytheros Day 19) Q3: household AC electricity frequency in Europe, in hertz.
// A European living-room wall at night: a white double Schuko socket (square covers, round recessed wells with two round
// pin holes and earthing clips top and bottom), a black round-pin plug in the lower one, a square rocker switch and a
// panel radiator under a tilt-and-turn window. The plug's cord turns into a glowing gold sine wave across the wall. Out
// the window: a perforated concrete mast with a 4-wire low-voltage line, a transformer kiosk with its yellow warning sign,
// tiled-roof houses with shuttered windows. The wave IS the number: it always shows exactly `count` full cycles between
// the plug and the right edge (one cycle per hertz), new cycles pushing out of the socket as the count rises. 0 Hz = a
// flat line (DC); huge guesses blur into a solid band. Nothing changes at any particular count. Never the answer.
import * as THREE from 'three';
import { Vox, hash3 } from './voxel.js';
import { rig, counter, seg, smooth, clamp01, pulse, lerp } from './models-n28-achertz.js';

export const UNIT = 'HZ';
const D = 3.45, OUT0 = 3.15;
const IVORY = '#f1ead9', IVORYD = '#ddd4bf', IVORYL = '#faf6ec', HOLE = '#17140f';
const WALL = '#34446c', WALL2 = '#2e3d63', WALL3 = '#3a4b75';

// ---------- room (scale 1) ----------
function wallV() { const v = new Vox();
  for (let x = -70; x <= 70; x++) for (let y = -43; y <= 64; y++) {
    if (x >= 8 && x <= 42 && y >= 6 && y <= 41) continue;                       // window opening: the real site sky shows through
    const st = ((x % 8) + 8) % 8; const dm = (x + y * 3) % 11 === 0 && st > 1 && st < 7;
    v.set(x, y, 0, st === 0 ? WALL2 : st === 4 ? WALL3 : dm ? '#3c4d78' : WALL); }
  for (let x = -70; x <= 70; x++) { for (let y = -43; y <= -38; y++) v.set(x, y, 1, y === -38 ? '#d6d0c2' : '#ebe6da'); v.set(x, -38, 2, '#cfc9ba'); }
  return v; }
function floorV() { const v = new Vox(); const PL = ['#6e4b2d', '#7b5634', '#634327', '#74512f'];
  for (let z = 1; z <= 46; z++) { const row = Math.floor((z - 1) / 3); for (let x = -70; x <= 70; x++) { const off = (row * 13) % 21; const seam = ((x + off) % 21 + 21) % 21 === 0 || (z - 1) % 3 === 0 && false;
    v.set(x, -44, z, seam ? '#4a321d' : PL[(row + Math.floor((x + off) / 21)) & 3]); } }
  return v; }
function windowV() { const v = new Vox(); const F = '#ece7dc', FD = '#d4cebf';
  for (let x = 7; x <= 43; x++) for (const y of [5, 42]) for (let z = -1; z <= 2; z++) v.set(x, y, z, z === 2 ? FD : F);
  for (let y = 5; y <= 42; y++) for (const x of [7, 43]) for (let z = -1; z <= 2; z++) v.set(x, y, z, z === 2 ? FD : F);
  for (let y = 6; y <= 41; y++) v.set(25, y, 0, F);                               // mullions (glazing bars)
  for (let x = 8; x <= 42; x++) v.set(x, 23, 0, F);
  v.box(26, 18, 1, 26, 19, 1, F); v.box(26, 14, 2, 26, 19, 2, '#f6f4ee');            // tilt-and-turn sash handle
  for (let x = 4; x <= 46; x++) for (let z = 0; z <= 4; z++) v.set(x, 4, z, z === 4 ? FD : F);   // sill
  for (let x = 6; x <= 44; x++) v.set(x, 3, 1, FD);
  return v; }
function curtainV(flip) { const v = new Vox(); const C1 = '#8e2f2a', C2 = '#a8413a', C3 = '#6f2420';
  for (let y = -6; y <= 47; y++) { const w = 6 + Math.round(2 * smooth(clamp01((y + 6) / 53))); for (let i = 0; i < w; i++) { const z = 1 + Math.round(1 + Math.sin(i * 1.4 + (flip ? 1 : 0)));
    v.set(flip ? -i : i, y, z, i % 3 === 0 ? C3 : i % 3 === 1 ? C2 : C1); } }
  return v; }
function rodV() { const v = new Vox(); for (let x = -2; x <= 52; x++) v.set(x, 0, 0, '#c9a24a'); v.set(-3, 0, 0, '#e2bd5c'); v.set(53, 0, 0, '#e2bd5c'); return v; }

// ---------- European (Schuko) double socket + round-pin plug (scale 0.5) ----------
const WHITE = '#f3f3ef', WHITED = '#d9d9d3', WELL = '#cfd0cb', CLIP = '#a9b0b9';
function socketV() { const v = new Vox(); const W = 34, H = 66;
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) { const e = x === 0 || y === 0 || x === W - 1 || y === H - 1; if ((x === 0 || x === W - 1) && (y === 0 || y === H - 1)) continue; v.set(x, y, 0, e ? WHITED : WHITE); }
  for (const cy of [49.5, 16.5]) { const cx = 16.5;
    for (let x = 2; x <= 31; x++) for (let y = Math.round(cy - 14.5); y <= Math.round(cy + 14.5); y++) { const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy);
      if (Math.abs(dx) > 14 || Math.abs(dy) > 14 || (Math.abs(dx) > 12.5 && Math.abs(dy) > 12.5)) continue;
      if (r < 11.5) { v.set(x, y, 0, Math.hypot(dx - 5.5, dy) < 2.4 || Math.hypot(dx + 5.5, dy) < 2.4 ? HOLE : WELL); continue; }   // recessed round well + two round pin holes
      v.set(x, y, 1, WHITE); v.set(x, y, 2, r < 13.2 ? WHITED : WHITE); if (r < 13.2) v.set(x, y, 3, WHITE); }                         // square cover, raised round collar
    for (const sy of [-1, 1]) for (let x = -3; x <= 3; x++) for (let k = 0; k <= 3; k++) v.set(cx + x + 0.5, cy + sy * (8.5 + k), k === 0 ? 1 : 2, k === 0 ? '#8c939c' : CLIP);   // earthing clips (top + bottom of the well)
  }
  return v; }
function plugV() { const v = new Vox(); const B = '#2b2a2e', BD = '#19181b', BL = '#3a393e';
  for (let x = -11; x <= 11; x++) for (let y = -11; y <= 11; y++) { const r = Math.hypot(x, y); if (r > 11.2) continue;
    for (let z = 0; z <= 7; z++) { const outer = r > 9.8; const rib = outer && z >= 2 && (Math.floor((Math.atan2(y, x) + Math.PI) / (Math.PI / 10)) % 2 === 0); v.set(x, y, z, rib ? BD : B); }
    if (r < 9.6) v.set(x, y, 8, r > 8.4 ? BD : BL); }
  for (const sy of [-1, 1]) for (let x = -2; x <= 2; x++) for (let z = 0; z <= 7; z++) v.set(x, sy * 11, z, BD);   // earthing contact grooves
  for (let x = 11; x <= 15; x++) for (let y = -2; y <= 1; y++) for (let z = 2; z <= 5; z++) v.set(x, y, z, x === 15 ? BD : B);   // angled cord exit, cord runs right
  return v; }

function switchV() { const v = new Vox(); const W = 30;                   // European square rocker switch (scale 0.5)
  for (let x = 0; x < W; x++) for (let y = 0; y < W; y++) { if ((x === 0 || x === W - 1) && (y === 0 || y === W - 1)) continue; const e = x === 0 || y === 0 || x === W - 1 || y === W - 1; v.set(x, y, 0, e ? WHITED : WHITE); if (!e) v.set(x, y, 1, WHITE); }
  for (let x = 6; x <= 23; x++) for (let y = 6; y <= 23; y++) { const e = x === 6 || x === 23 || y === 6 || y === 23; v.set(x, y, 2, e ? WHITED : WHITE); if (y >= 15) v.set(x, y, 3, y === 23 || x === 6 || x === 23 ? WHITED : WHITE); }   // rocker, pressed at the bottom
  return v; }
function radiatorV() { const v = new Vox(); const R1 = '#ecebe5', R2 = '#d5d3cb';      // panel radiator under the window (scale 1)
  for (let x = 0; x <= 30; x++) for (let y = 0; y <= 7; y++) { v.set(x, y, 1, x % 2 ? R2 : R1); v.set(x, y, 2, y === 7 || y === 0 ? R1 : (x % 2 ? R2 : R1)); }
  for (let x = 0; x <= 30; x++) v.set(x, 8, 2, R2);
  v.box(31, 5, 2, 32, 7, 3, '#c9ccd2'); v.box(31, 8, 2, 32, 8, 3, '#e8e8e8');   // thermostat valve
  return v; }

// ---------- outside: a European street ----------
function concretePoleV() { const v = new Vox(); const C = '#9b9a94', CD = '#7c7b76';
  for (let y = 0; y <= 46; y++) { const hw = y < 30 ? 1 : 1; for (let x = -hw; x <= hw; x++) for (let z = -1; z <= 1; z++) { const hole = x === 0 && z === 1 && y % 4 === 2 && y > 3 && y < 42; v.set(x, y, z, hole ? '#3d3d3b' : (y + x) % 7 === 0 ? CD : C); } }   // perforated concrete mast
  for (let x = -9; x <= 9; x++) v.set(x, 43, 0, '#5a5c60');                           // steel crossarm
  for (const x of [-8, -3, 3, 8]) { v.set(x, 44, 0, '#e9e8e2'); v.set(x, 45, 0, '#f4f3ee'); }   // porcelain insulators, 4-wire low-voltage line
  v.set(0, 47, 0, CD);
  return v; }
function kioskV() { const v = new Vox(); const Wc = '#bdb5a2', WcD = '#a59d8a', Rf = '#4a4d52', Dr = '#6f7f72', DrD = '#5a6a5e';   // transformer kiosk (Trafostation)
  for (let x = 0; x <= 17; x++) for (let y = 0; y <= 13; y++) for (let z = 0; z <= 10; z++) { if (x > 0 && x < 17 && z > 0 && z < 10 && y < 13) continue; v.set(x, y, z, y <= 1 ? WcD : Wc); }
  for (let x = -1; x <= 18; x++) for (let z = -1; z <= 11; z++) v.set(x, 14, z, Rf);
  for (const x0 of [2, 10]) for (let x = x0; x <= x0 + 5; x++) for (let y = 2; y <= 11; y++) v.set(x, y, 11, x === x0 || x === x0 + 5 || y === 11 ? DrD : (y % 2 && y > 6 && y < 10 ? DrD : Dr));   // two metal doors, louvres
  v.set(5, 10, 12, '#f2c230'); for (let x = 4; x <= 6; x++) v.set(x, 9, 12, x === 5 ? '#1a1a1a' : '#f2c230'); for (let x = 3; x <= 7; x++) v.set(x, 8, 12, '#f2c230');   // yellow high-voltage warning sign
  v.set(8, 12, 12, '#ffdf9a', true);
  return v; }
function euroHouses() { const v = new Vox(); let x = 0;
  for (let k = 0; k < 6; k++) { const w = 15 + Math.floor(hash3(k, 2, 9) * 7), h = 10 + Math.floor(hash3(k, 3, 9) * 4); const wall = ['#8d8778', '#9a8f7c', '#857f74'][k % 3], roof = ['#7a3226', '#6c2c22', '#843a2b'][k % 3];
    for (let i = 0; i < w; i++) { for (let y = 0; y <= h; y++) v.set(x + i, y, 0, wall); const rh = Math.min(i, w - 1 - i) * 1.15; for (let y = h + 1; y <= h + rh; y++) v.set(x + i, y, 0, (y + i) % 3 === 0 ? '#5e251c' : roof); }   // steep tiled roofs
    v.box(x + w - 5, h + 4, 0, x + w - 4, h + Math.min(w * 0.45, 9) + 2, 0, '#5a4a40');   // chimney
    for (const fy of [2, 7]) for (let i = 2; i < w - 3; i += 5) { const lit = hash3(k, i + fy, 5) < 0.55; v.box(x + i, fy, 1, x + i + 1, fy + 2, 1, lit ? '#ffcf72' : '#2a2f3c', lit); v.set(x + i - 1, fy + 1, 1, '#3e5a46'); v.set(x + i + 2, fy + 1, 1, '#3e5a46'); }   // windows with shutters
    x += w + 1 + Math.floor(hash3(k, 4, 9) * 3); }
  return v; }

export function createScene({ canvas, W, H, from = 0, to = 10, lite = false }) {
  const R = rig({ canvas, W, H, lite, VW: 96, exposure: 1.05, envI: 0.25, ao: 0.4, shadow: 2048 });
  const { scene } = R; to = Math.max(0, Math.round(Number(to) || 0)); from = Math.min(Math.max(0, Math.round(Number(from) || 0)), to);
  const cnt = counter({ from, to, c0: 0.32, c1: 2.6 });
  const add = (vox, o, pos, parent = scene) => { const g = R.vobj(vox, o); g.position.set(...pos); parent.add(g); return g; };
  // room
  add(wallV(), { jitter: 0.03 }, [0, 0, 0]);
  add(floorV(), { jitter: 0.06 }, [0, 0, 0]);
  add(windowV(), { mat: 'gloss', jitter: 0.02 }, [0, 0, 0]);
  add(curtainV(false), { jitter: 0.05 }, [-1, 0, 0]); add(curtainV(true), { jitter: 0.05 }, [51, 0, 0]);
  add(rodV(), { mat: 'metal', jitter: 0 }, [0, 48, 3]);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(35, 36), new THREE.MeshBasicMaterial({ color: '#9fc4ff', transparent: true, opacity: 0.05, depthWrite: false })); glass.position.set(25, 23.5, 0); scene.add(glass); R.disposables.push(glass.geometry, glass.material);
  // outside
  const out = new THREE.Group(); scene.add(out);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 120), new THREE.MeshStandardMaterial({ color: '#1f2a26', roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.set(20, -0.5, -90); out.add(ground); R.disposables.push(ground.geometry, ground.material);
  add(euroHouses(), { jitter: 0.04 }, [-6, 0, -100], out).scale.setScalar(0.42);
  add(kioskV(), { jitter: 0.03 }, [12, 0, -48], out).scale.setScalar(0.5);
  add(concretePoleV(), { jitter: 0.04 }, [31, -1, -40], out).scale.setScalar(0.68);
  const wireMat = new THREE.MeshStandardMaterial({ color: '#4a5272', roughness: 0.6 }); R.disposables.push(wireMat);
  const sag = (a, b, s, n = 40) => { const pts = []; for (let i = 0; i <= n; i++) { const k = i / n; pts.push(new THREE.Vector3(lerp(a[0], b[0], k), lerp(a[1], b[1], k) - s * 4 * k * (1 - k), lerp(a[2], b[2], k))); }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.14, 4, false); R.disposables.push(g); out.add(new THREE.Mesh(g, wireMat)); return pts; };
  const spans = []; for (const x of [-8, -3, 3, 8]) { const px = 31 + x * 0.68, py = -1 + 45.5 * 0.68; spans.push(sag([px, py, -40], [px - 90, py - 1, -40], 6)); sag([px, py, -40], [px + 90, py - 1, -40], 6); }
  const drop = spans[1].slice(0, 22);                                                  // beat pulse runs down the line toward the houses
  const dropGlow = R.glow('#ffe7a0', 2.4, 0, out);
  // socket + plug
  const OX = -33, OY = -8;
  add(switchV(), { scale: 0.5, center: [14.5, 14.5, 0], jitter: 0.02, mat: 'gloss' }, [-15, 21, 0.5]);
  add(radiatorV(), { jitter: 0.02, mat: 'gloss' }, [10, -36, 0]);
  add(socketV(), { scale: 0.5, center: [16.5, 33, 0], jitter: 0.02, mat: 'gloss' }, [OX, OY, 0.5]);
  const plug = add(plugV(), { scale: 0.5, center: [0, 0, 0], jitter: 0.02, mat: 'gloss' }, [OX, OY - 8.25, 1.6]);
  const X0 = OX + 7.6, Y0 = OY - 8.25 - 0.25, Z0 = 3.4, X1 = 46, L = X1 - X0, A = 8.2;
  // wave ribbons (additive, soft profile across the width)
  const prof = (fn) => { const n = 64, d = new Uint8Array(4 * n * 4); for (let j = 0; j < n; j++) { const s = Math.abs((j + 0.5) / n * 2 - 1); const a = Math.round(255 * clamp01(fn(s))); for (let i = 0; i < 4; i++) { const k = (j * 4 + i) * 4; d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = a; } }
    const t = new THREE.DataTexture(d, 4, n); t.needsUpdate = true; t.magFilter = t.minFilter = THREE.LinearFilter; R.disposables.push(t); return t; };
  const MAXP = lite ? 2000 : 3200;
  function ribbon(width, color, opacity, tex, z) {
    const g = new THREE.BufferGeometry(); const pos = new Float32Array(MAXP * 6), uv = new Float32Array(MAXP * 4), idx = new Uint16Array((MAXP - 1) * 6);
    for (let i = 0; i < MAXP; i++) { uv[i * 4] = 0; uv[i * 4 + 1] = 0; uv[i * 4 + 2] = 0; uv[i * 4 + 3] = 1; }
    for (let i = 0; i < MAXP - 1; i++) { const a = 2 * i; idx.set([a, a + 1, a + 2, a + 1, a + 3, a + 2], i * 6); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    const m = new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide });
    const me = new THREE.Mesh(g, m); me.frustumCulled = false; R.ov.add(me); R.disposables.push(g, m);   // overlay pass: no AO halo around the light
    return { me, m, set(px, py, n, ws = 1) { const hw = width / 2 * ws; for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); let dx = px[b] - px[a], dy = py[b] - py[a]; const l = Math.hypot(dx, dy) || 1; const nx = -dy / l * hw, ny = dx / l * hw;
      pos[i * 6] = px[i] + nx; pos[i * 6 + 1] = py[i] + ny; pos[i * 6 + 2] = z; pos[i * 6 + 3] = px[i] - nx; pos[i * 6 + 4] = py[i] - ny; pos[i * 6 + 5] = z; }
      g.attributes.position.needsUpdate = true; g.setDrawRange(0, Math.max(0, n - 1) * 6); } };
  }
  const coreTex = prof((s) => (1 - s) ** 0.35 * 1.2), glowTex = prof((s) => (1 - s) ** 2.2);
  const halo = ribbon(2.1, '#ff9d1a', 0.5, glowTex, Z0 - 0.1), core = ribbon(0.44, '#fff3c4', 1.0, coreTex, Z0);
  const px = new Float32Array(MAXP), py = new Float32Array(MAXP);
  // dense-band fallback for huge guesses (a sine spends most time near its peaks: bright edges)
  const band = new THREE.Mesh(new THREE.PlaneGeometry(L, 2 * A + 1.2), new THREE.MeshBasicMaterial({ map: prof((s) => 0.35 + 0.65 * Math.min(1, 0.25 / Math.sqrt(Math.max(1e-3, 1 - s * s * 0.96)) ** 1.0 * (s > 0.97 ? (1 - s) / 0.03 : 1))), color: '#ffb22e', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  band.position.set(X0 + L / 2, Y0, Z0); R.ov.add(band); R.disposables.push(band.geometry, band.material);
  const wallGlow = R.glow('#ffb52e', 40, 0, R.ov); wallGlow.scale.set(2.2, 0.75, 1); wallGlow.position.set(X0 + L / 2, Y0, 1.2);
  const plugGlow = R.glow('#fff1b0', 7, 0, R.ov); plugGlow.position.set(X0, Y0, Z0 + 0.5);
  const NSP = lite ? 26 : 56; const sparks = R.particles(NSP, '#ffe79a', 0.75, 1); const spP = sparks.geometry.attributes.position;
  // lights: warm lamp from the left (off screen), cool moonlight through the window, gold light from the wave
  scene.add(new THREE.HemisphereLight('#8ea2d6', '#2a2230', 0.75));
  const key = R.keyLight('#ffd9a8', 1.15, [-70, 50, 90], 80); key.target.position.set(0, -5, 0);
  const moon = new THREE.DirectionalLight('#9fb8ff', 0.35); moon.position.set(40, 60, -40); scene.add(moon);
  const wl = [0.12, 0.45, 0.8].map((k) => { const p = new THREE.PointLight('#ffb43a', 0, 50, 1.2); p.position.set(X0 + L * k, Y0, 9); scene.add(p); return p; });
  const tb = cnt.beats(Math.min(to - from, 14));
  const dir = new THREE.Vector3(0.16, 0.14, 1).normalize();
  // phase: integral of frequency (wave travels right at a steady visual speed per cycle); deterministic in t
  const phaseAt = (t) => { let ph = 0; const n = Math.ceil(t * 240); for (let i = 0; i < n; i++) { const tt = (i + 0.5) / 240; ph += cnt.cntAt(Math.min(tt, t)) * (Math.min(t, (i + 1) / 240) - i / 240); } return ph; };
  function update(t) {
    const cf = cnt.cntAt(t), count = Math.min(to, Math.max(from, Math.round(cf))); const ts = t - cnt.c1; const win = ts > 0 ? Math.exp(-2.4 * ts) : 0;
    let lb = -9; for (const b of tb) if (b <= t) lb = b; const kick = pulse(t - lb, 9);
    const drift = smooth(seg(t, 0, D)); R.look(1 + 3 * drift, 2 - 0.8 * drift, 0, 1.0 + 0.03 * drift + 0.012 * win, dir);
    // the wave: exactly cf cycles over [X0, X1], anchored at the right edge so new cycles push out of the plug
    const reach = smooth(seg(t, 0.04, 0.34));                                     // flat line runs out of the plug on fade-in
    const N = cf, ph = phaseAt(t) * 0.18; const vis = 1 - smooth(clamp01((N - 180) / 160));
    const n = Math.min(MAXP, Math.max(160, Math.ceil(N * 16) + 2)); const xe = X0 + L * reach;
    for (let i = 0; i < n; i++) { const u = i / (n - 1); const x = X0 + (xe - X0) * u; const uu = (x - X0) / L; const env = smooth(clamp01(uu / 0.025));
      px[i] = x; py[i] = Y0 + A * env * Math.sin(2 * Math.PI * (N * (uu - 1) - ph)); }
    const ws = Math.max(0.28, Math.min(1, 32 / Math.max(1, N))); core.set(px, py, n, ws); halo.set(px, py, n, Math.max(0.5, ws));
    const bright = 0.85 + 0.3 * kick + 0.12 * win;              // the landing flash goes to the room light, not the trace (cycles stay countable)
    const dense = Math.min(1, Math.pow(45 / Math.max(45, N), 0.75));             // packed cycles overlap (additive): keep them from blowing out
    core.m.opacity = vis * Math.min(1, bright) * (0.12 + 0.88 * dense); halo.m.opacity = vis * 0.5 * bright * dense * dense;
    band.material.opacity = smooth(clamp01((N - 140) / 160)) * 0.42 * bright;
    wallGlow.material.opacity = (0.11 + 0.07 * kick + 0.08 * win) * reach * (N > 0.05 ? 1 : 0.6);
    plugGlow.material.opacity = 0.3 + 0.5 * kick + 0.2 * win;
    wl.forEach((p, i) => { p.intensity = reach * (120 + 70 * kick + 70 * win) * (i === 0 ? 0.8 : 1) * (N > 0.05 ? 1 : 0.5); });
    plug.position.x = OX + 0.04 * kick * Math.sin(t * 90);
    // a pulse rides the service drop into the house on every beat
    const du = clamp01((t - lb) / 0.35); const dp = drop[Math.min(drop.length - 1, Math.floor(du * (drop.length - 1)))]; dropGlow.position.copy(dp); dropGlow.material.opacity = lb > 0 && du < 1 ? 0.8 : 0;
    // sparks off the plug on beats, a burst along the wave when the count lands
    for (let k = 0; k < NSP; k++) { const a = hash3(k, 1, 7), b = hash3(k, 2, 7), c = hash3(k, 3, 7);
      if (k < NSP / 2) { const s = t - lb; const life = s / (0.35 + 0.25 * a); if (lb < 0 || life > 1) { spP.setXYZ(k, 0, -999, 0); continue; }
        spP.setXYZ(k, X0 + (a - 0.3) * 9 * life, Y0 + (b - 0.4) * 10 * life - 6 * life * life, Z0 + 2); }
      else { const life = ts / (0.5 + 0.3 * a); if (ts < 0 || life > 1) { spP.setXYZ(k, 0, -999, 0); continue; } const u = c; const x = X0 + L * u;
        spP.setXYZ(k, x + (a - 0.5) * 6 * life, Y0 + A * Math.sin(2 * Math.PI * (N * (u - 1) - ph)) + (b - 0.3) * 12 * life - 8 * life * life, Z0 + 2); } }
    spP.needsUpdate = true; sparks.material.opacity = 1;
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.22), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}
