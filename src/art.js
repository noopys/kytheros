// Hand-drawn pixel illustrations for every category block except the plane (see drawPlane in pixel.js).
// Each icon paints at the real canvas size: shapes are described in fractions of an object box
// that sits on a small slab, so the same drawing scales cleanly from a 0-point block to a 150-point one.
const K = '#17122b';
export const G = {
  gold: ['#ffe680', '#f5b819', '#a66a00'], silver: ['#f2f5fa', '#b8c0cc', '#6f7a89'], white: ['#ffffff', '#e2e7f0', '#a3adbd'],
  cream: ['#fff8e6', '#f2e6c4', '#c2ad7a'], red: ['#ff7d70', '#e8403a', '#9c1e1a'], orange: ['#ffb863', '#ff8a1f', '#b8560a'],
  yellow: ['#fff28c', '#ffd23f', '#c4920c'], green: ['#8be38f', '#3fbf4a', '#22752b'], dgreen: ['#5fb05f', '#2f8a3a', '#165026'],
  blue: ['#8fc1ff', '#3b82f6', '#1d4fa8'], navy: ['#6a86d8', '#34509e', '#1c2c66'], cyan: ['#b4f0ff', '#5fd4f4', '#2a8aa8'],
  purple: ['#c9a8ff', '#9b6cf0', '#5b3aa8'], pink: ['#ffb8d8', '#f472b0', '#b03a74'], brown: ['#c48a58', '#8a5a30', '#4e2e14'],
  wood: ['#eab070', '#c07a3c', '#74441a'], tan: ['#fff0cc', '#f0d8a8', '#c09a5c'], stone: ['#cdd3e0', '#939ab0', '#5c6278'],
  dark: ['#8a8aa6', '#5a5a76', '#36364c'], glass: ['#e6fbff', '#b8ecf8', '#6cb8d0'], teal: ['#8ff0d8', '#2fc4a8', '#16786a'],
  terra: ['#f0a070', '#d0683a', '#8a3a18'], gray: ['#9aa0b4', '#6a7088', '#3e4258'], sand: ['#ffe8b0', '#f0c878', '#b88a3a'],
};
const GLASS = '#2b3a5c';

function painter(W, H, b) {
  const N = W * H, buf = new Array(N).fill(null);
  const X = f => b.x + f * b.w, Y = f => b.y + f * b.h;
  const M = test => { const m = new Uint8Array(N); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (test((x + 0.5 - b.x) / b.w, (y + 0.5 - b.y) / b.h, x + 0.5, y + 0.5)) m[y * W + x] = 1; return m; };
  const E = (cx, cy, rx, ry) => M((u, v) => ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2 <= 1);
  // true circle; r is a fraction of box height
  const O = (cx, cy, r) => { const R2 = Math.max(0.6, r * b.h) ** 2, X0 = X(cx), Y0 = Y(cy); return M((u, v, x, y) => (x - X0) ** 2 + (y - Y0) ** 2 <= R2); };
  // rotated ellipse, radii as fractions of box height, angle in degrees
  const ER = (cx, cy, rx, ry, deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), X0 = X(cx), Y0 = Y(cy), A = rx * b.h, B = ry * b.h;
    return M((u, v, x, y) => { const dx = x - X0, dy = y - Y0, p = dx * c + dy * s, q = -dx * s + dy * c; return (p / A) ** 2 + (q / B) ** 2 <= 1; }); };
  const R = (x0, y0, x1, y1) => { const xa = Math.round(X(x0)), ya = Math.round(Y(y0)), xb = Math.max(xa + 1, Math.round(X(x1))), yb = Math.max(ya + 1, Math.round(Y(y1)));
    return M((u, v, x, y) => x > xa && x < xb && y > ya && y < yb); };
  const RR = (x0, y0, x1, y1, r = 1) => { const xa = Math.round(X(x0)), ya = Math.round(Y(y0)), xb = Math.max(xa + 1, Math.round(X(x1))), yb = Math.max(ya + 1, Math.round(Y(y1)));
    return M((u, v, x, y) => { if (!(x > xa && x < xb && y > ya && y < yb)) return false; const dx = Math.min(x - xa, xb - x) - 0.5, dy = Math.min(y - ya, yb - y) - 0.5; return dx + dy >= r; }); };
  const PG = pts => M((u, v) => { let ins = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > v) !== (yj > v) && u < (xj - xi) * (v - yi) / (yj - yi) + xi) ins = !ins; } return ins; });
  // thick segment; t is a fraction of box height (min 1px)
  const LN = (x0, y0, x1, y1, t = 0) => { const ax = X(x0), ay = Y(y0), bx = X(x1), by = Y(y1), r = Math.max(0.55, (t * b.h) / 2), dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
    return M((u, v, x, y) => { const k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L2)); return (x - ax - k * dx) ** 2 + (y - ay - k * dy) ** 2 <= r * r; }); };
  const PL = (pts, t) => U(...pts.slice(1).map((q, i) => LN(pts[i][0], pts[i][1], q[0], q[1], t)));
  const U = (...ms) => { const m = new Uint8Array(N); for (const a of ms) for (let i = 0; i < N; i++) if (a[i]) m[i] = 1; return m; };
  const S = (a, ...bs) => { const m = a.slice(); for (const c of bs) for (let i = 0; i < N; i++) if (c[i]) m[i] = 0; return m; };
  const I = (a, c) => { const m = new Uint8Array(N); for (let i = 0; i < N; i++) if (a[i] && c[i]) m[i] = 1; return m; };
  const at = (m, x, y) => x >= 0 && y >= 0 && x < W && y < H && m[y * W + x];
  const edge = m => { const e = new Uint8Array(N); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y * W + x] && (!at(m, x - 1, y) || !at(m, x + 1, y) || !at(m, x, y - 1) || !at(m, x, y + 1))) e[y * W + x] = 1; return e; };
  // fill a mask: a string = flat colour; [light, mid, dark] = shaded body (lit from top-left). ol = dark outline like the plane.
  const f = (m, pal, ol = true) => {
    let inner = m;
    if (ol) { const e = edge(m); inner = S(m, e); for (let i = 0; i < N; i++) if (e[i]) buf[i] = K; }
    if (typeof pal === 'string') { for (let i = 0; i < N; i++) if (inner[i]) buf[i] = pal; return m; }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!inner[i]) continue;
      const bot = !at(inner, x, y + 1) || !at(inner, x + 1, y), top = !at(inner, x, y - 1) || !at(inner, x - 1, y);
      buf[i] = bot ? pal[2] : top ? pal[0] : pal[1]; }
    return m;
  };
  const F = (m, pal) => f(m, pal, false);
  const ol = m => { const e = edge(m); for (let i = 0; i < N; i++) if (e[i]) buf[i] = K; };
  // absolute-pixel dot at a box fraction (for eyes, shines, rivets)
  const d = (fx, fy, c, w = 1, h = 1) => { const x0 = Math.floor(X(fx)), y0 = Math.floor(Y(fy)); for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (x >= 0 && y >= 0 && x < W && y < H) buf[y * W + x] = c; };
  // point at distance r (fraction of box height) and angle from a centre, returned in box fractions
  const pt = (cx, cy, r, deg) => [cx + r * Math.cos(deg * Math.PI / 180) * b.h / b.w, cy + r * Math.sin(deg * Math.PI / 180)];
  const star = (cx, cy, ro, ri, n = 5, rot = -90) => PG(Array.from({ length: n * 2 }, (_, i) => pt(cx, cy, i % 2 ? ri : ro, rot + i * 180 / n)));
  const px1 = 1 / b.w, py1 = 1 / b.h; // one pixel in box fractions
  const flush = ctx => { for (let i = 0; i < N; i++) if (buf[i]) { ctx.fillStyle = buf[i]; ctx.fillRect(i % W, (i / W) | 0, 1, 1); } };
  return { M, E, O, ER, R, RR, PG, LN, PL, U, S, I, f, F, ol, d, pt, star, px1, py1, b, flush };
}

// a: preferred width/height of the object box. t: main colour ramp (used for crumble fragments too).
export const ART = {
  trophy: { a: 1, t: G.gold, d: ({ E, O, R, RR, S, U, f, d }) => {
    for (const s of [0.17, 0.83]) f(S(O(s, 0.3, 0.17), O(s, 0.3, 0.08)), G.gold);
    f(U(R(0.24, 0.04, 0.76, 0.3), E(0.5, 0.3, 0.26, 0.3)), G.gold); f(R(0.43, 0.56, 0.57, 0.74), G.gold);
    f(RR(0.24, 0.72, 0.76, 1), G.wood); d(0.42, 0.82, G.gold[0], 3, 1); d(0.32, 0.1, '#fff', 1, 3); } },
  medal: { a: 1, t: G.gold, d: ({ PG, O, f, F, star, d }) => {
    f(PG([[0.18, 0], [0.4, 0], [0.62, 0.5], [0.42, 0.5]]), G.red); f(PG([[0.6, 0], [0.82, 0], [0.58, 0.5], [0.38, 0.5]]), G.blue);
    f(O(0.5, 0.67, 0.33), G.gold); F(star(0.5, 0.68, 0.2, 0.09), G.orange[2]); d(0.36, 0.5, '#fff'); } },
  ball: { a: 1, t: G.white, d: ({ O, PG, I, f, F, pt, d }) => {
    const ball = f(O(0.5, 0.5, 0.5), G.white);
    F(I(ball, PG([0, 1, 2, 3, 4].map(i => pt(0.5, 0.5, 0.17, -90 + i * 72)))), G.dark[2]);
    for (let i = 0; i < 5; i++) { const [x, y] = pt(0.5, 0.5, 0.47, -90 + i * 72); F(I(ball, O(x, y, 0.15)), G.dark[1]); }
    d(0.28, 0.2, '#fff', 2, 1); } },
  rocket: { a: 0.7, t: G.white, d: ({ E, R, PG, O, U, I, f, F, d }) => {
    f(PG([[0.28, 0.55], [0, 0.88], [0, 1], [0.3, 0.86]]), G.red); f(PG([[0.72, 0.55], [1, 0.88], [1, 1], [0.7, 0.86]]), G.red);
    f(R(0.34, 0.84, 0.66, 0.97), G.stone);
    const body = f(U(E(0.5, 0.42, 0.25, 0.42), R(0.25, 0.42, 0.75, 0.88)), G.white);
    F(I(body, R(0, 0, 1, 0.17)), G.red[1]); f(O(0.5, 0.44, 0.11), G.cyan); d(0.42, 0.38, '#fff');
    f(R(0.44, 0.62, 0.56, 1), G.red); } },
  moon: { a: 1, t: G.yellow, d: ({ O, S, f, F, I, d }) => {
    const m = f(S(O(0.5, 0.5, 0.5), O(0.78, 0.36, 0.42)), ['#fff6c8', '#f5e08a', '#b89a3a']);
    F(I(m, O(0.25, 0.55, 0.08)), '#d8c066'); F(I(m, O(0.4, 0.82, 0.06)), '#d8c066'); d(0.3, 0.35, K); d(0.43, 0.6, K, 2, 1); } },
  planet: { a: 1.6, t: G.orange, d: ({ E, O, R, S, I, f, F }) => {
    const ring = S(E(0.5, 0.55, 0.5, 0.17), E(0.5, 0.55, 0.36, 0.08));
    f(I(ring, R(0, 0, 1, 0.55)), G.tan); const pl = f(O(0.5, 0.5, 0.4), G.orange);
    F(I(pl, R(0, 0.28, 1, 0.34)), G.red[1]); F(I(pl, R(0, 0.68, 1, 0.74)), G.red[1]);
    f(I(ring, R(0, 0.55, 1, 1)), G.tan); } },
  star: { a: 1.05, t: G.yellow, d: ({ star, f, d }) => {
    f(star(0.5, 0.56, 0.52, 0.24), G.yellow); d(0.42, 0.5, K, 1, 2); d(0.56, 0.5, K, 1, 2); d(0.47, 0.68, K, 2, 1); d(0.36, 0.3, '#fff'); } },
  globe: { a: 0.9, t: G.blue, d: ({ O, R, RR, S, I, E, f, F, d }) => {
    f(S(O(0.5, 0.44, 0.47), O(0.5, 0.44, 0.39), R(0.5, 0, 1, 1)), G.gold);
    f(R(0.44, 0.84, 0.56, 0.93), G.gold); f(RR(0.2, 0.9, 0.8, 1), G.wood);
    const g = f(O(0.5, 0.44, 0.36), G.blue);
    F(I(g, E(0.38, 0.32, 0.18, 0.13)), G.green[1]); F(I(g, E(0.6, 0.58, 0.14, 0.16)), G.green[1]); F(I(g, E(0.68, 0.2, 0.1, 0.06)), G.green[0]);
    d(0.35, 0.18, '#fff', 2, 1); } },
  mountain: { a: 2.2, t: G.stone, d: ({ PG, I, f, F }) => {
    const b = f(PG([[0.45, 1], [0.72, 0.3], [1, 1]]), G.gray); F(I(b, PG([[0.6, 0.6], [0.72, 0.3], [0.84, 0.6], [0.76, 0.52], [0.7, 0.58]])), '#fff');
    const a = f(PG([[0, 1], [0.36, 0], [0.75, 1]]), G.stone); F(I(a, PG([[0.15, 0.45], [0.36, 0], [0.56, 0.48], [0.44, 0.38], [0.36, 0.5], [0.27, 0.38]])), '#fff'); } },
  flag: { a: 1.1, t: G.red, d: ({ M, R, O, f, F, I, LN }) => {
    f(R(0.1, 0.04, 0.2, 1), G.silver); f(O(0.15, 0.05, 0.07), G.gold);
    const fl = f(M((u, v) => u > 0.19 && u < 0.98 && v > 0.08 + 0.06 * Math.sin(u * 7) && v < 0.56 + 0.06 * Math.sin(u * 7)), G.red);
    F(I(fl, M((u, v) => Math.abs(v - (0.32 + 0.06 * Math.sin(u * 7))) < 0.06 && u > 0.22 && u < 0.95)), '#fff'); } },
  crown: { a: 1.6, t: G.gold, d: ({ PG, R, O, f, d }) => {
    for (const x of [0.06, 0.5, 0.94]) f(O(x, x === 0.5 ? 0.1 : 0.2, 0.1), G.gold);
    f(PG([[0.04, 1], [0.04, 0.22], [0.27, 0.6], [0.5, 0.1], [0.73, 0.6], [0.96, 0.22], [0.96, 1]]), G.gold);
    f(R(0.04, 0.7, 0.96, 0.86), G.orange); f(O(0.28, 0.78, 0.07), G.red); f(O(0.5, 0.78, 0.07), G.blue); f(O(0.72, 0.78, 0.07), G.green); } },
  castle: { a: 1.4, t: G.stone, d: ({ R, U, S, E, PG, f, F, d }) => {
    const merl = (x0, x1, y) => { const out = []; const n = 3; for (let i = 0; i < n; i++) { const w = (x1 - x0) / (n * 2 - 1); out.push(R(x0 + i * 2 * w, y, x0 + i * 2 * w + w, y + 0.09)); } return out; };
    f(U(R(0.2, 0.36, 0.8, 1), ...merl(0.2, 0.8, 0.27)), G.stone);
    for (const x of [0, 0.72]) f(U(R(x, 0.18, x + 0.28, 1), ...merl(x, x + 0.28, 0.09)), G.stone);
    f(U(R(0.4, 0.7, 0.6, 1), E(0.5, 0.7, 0.1, 0.12)), G.wood); d(0.12, 0.4, K, 2, 3); d(0.84, 0.4, K, 2, 3);
    f(R(0.13, 0, 0.15, 0.1), K); F(PG([[0.15, 0], [0.3, 0.03], [0.15, 0.07]]), G.red[1]); } },
  film: { a: 1.2, t: G.dark, d: ({ R, PG, M, I, S, f, F, d }) => {
    f(R(0.04, 0.42, 0.96, 1), G.dark); d(0.14, 0.58, '#fff', 4, 1); d(0.14, 0.72, '#fff', 6, 1); d(0.14, 0.84, '#fff', 3, 1);
    const top = f(PG([[0.04, 0.4], [0.86, 0.04], [0.94, 0.2], [0.1, 0.5]]), G.dark);
    F(I(top, M((u, v) => Math.floor((u * 6 + v * 4)) % 2 === 0)), '#fff');
    f(R(0.04, 0.32, 0.12, 0.5), G.silver); } },
  music: { a: 1, t: G.white, d: ({ E, R, PG, f }) => {
    f(PG([[0.34, 0.12], [0.94, 0], [0.94, 0.2], [0.34, 0.32]]), G.white);
    f(R(0.31, 0.12, 0.42, 0.82), G.white); f(R(0.83, 0.02, 0.94, 0.72), G.white);
    f(E(0.24, 0.82, 0.2, 0.15), G.white); f(E(0.76, 0.72, 0.2, 0.15), G.white); } },
  book: { a: 1.9, t: G.red, d: ({ R, f, F, d }) => {
    f(R(0.02, 0.66, 0.92, 1), G.red); F(R(0.86, 0.7, 0.9, 0.96), '#fff');
    f(R(0.1, 0.34, 0.96, 0.67), G.blue); F(R(0.9, 0.38, 0.94, 0.63), '#fff');
    f(R(0, 0.02, 0.84, 0.35), G.green); F(R(0.78, 0.06, 0.82, 0.31), '#fff');
    d(0.18, 0.15, G.gold[1], 6, 1); d(0.26, 0.5, G.gold[1], 6, 1); d(0.12, 0.82, G.gold[1], 6, 1); } },
  game: { a: 1.6, t: G.purple, d: ({ E, RR, U, R, O, f, F, d }) => {
    f(U(RR(0.12, 0.14, 0.88, 0.7, 2), E(0.2, 0.62, 0.18, 0.36), E(0.8, 0.62, 0.18, 0.36)), G.purple);
    F(U(R(0.18, 0.36, 0.36, 0.46), R(0.24, 0.24, 0.3, 0.58)), K);
    f(O(0.7, 0.32, 0.08), G.red); f(O(0.8, 0.5, 0.08), G.blue); f(O(0.6, 0.5, 0.08), G.green); f(O(0.7, 0.66, 0.08), G.yellow);
    d(0.44, 0.44, G.purple[2], 2, 1); d(0.52, 0.44, G.purple[2], 2, 1); } },
  paw: { a: 1.1, t: G.brown, d: ({ E, O, f, F, I }) => {
    for (const [x, y] of [[0.14, 0.42], [0.36, 0.16], [0.64, 0.16], [0.86, 0.42]]) f(E(x, y, 0.13, 0.16), G.brown);
    const p = f(E(0.5, 0.72, 0.32, 0.27), G.brown); F(I(p, E(0.5, 0.75, 0.16, 0.12)), G.pink[0]); } },
  fish: { a: 2.4, t: G.orange, d: ({ E, PG, I, M, f, F, d }) => {
    f(PG([[0.35, 0.18], [0.55, 0], [0.62, 0.22]]), G.orange); f(PG([[0.7, 0.5], [1, 0.1], [0.94, 0.5], [1, 0.9]]), G.orange);
    const b = f(E(0.42, 0.52, 0.36, 0.42), G.orange);
    F(I(b, M((u, v) => (u > 0.4 && u < 0.46) || (u > 0.58 && u < 0.63))), '#fff');
    f(E(0.18, 0.42, 0.05, 0.13), '#fff'); d(0.18, 0.42, K, 1, 2); d(0.08, 0.66, K, 2, 1);
    f(PG([[0.45, 0.68], [0.6, 0.65], [0.5, 0.9]]), G.orange); } },
  bone: { a: 2.8, t: G.cream, d: ({ O, R, U, f, d }) => {
    f(U(R(0.12, 0.34, 0.88, 0.66), O(0.08, 0.3, 0.25), O(0.08, 0.7, 0.25), O(0.92, 0.3, 0.25), O(0.92, 0.7, 0.25)), G.cream); d(0.2, 0.38, '#fff', 8, 1); } },
  atom: { a: 1.25, t: G.cyan, d: ({ ER, S, O, F, f, ol, U, b }) => {
    const t = Math.max(1.6, b.h * 0.09) / b.h;
    const rings = [0, 60, 120].map(a => S(ER(0.5, 0.5, 0.62, 0.22, a), ER(0.5, 0.5, 0.62 - t, 0.22 - t, a)));
    const all = U(...rings); F(all, G.cyan[1]);
    f(O(0.5, 0.5, 0.15), G.red); f(O(0.12, 0.5, 0.07), G.yellow); f(O(0.7, 0.18, 0.07), G.yellow); } },
  bolt: { a: 0.8, t: G.yellow, d: ({ PG, f }) => { f(PG([[0.5, 0], [0.08, 0.58], [0.42, 0.58], [0.25, 1], [0.92, 0.38], [0.56, 0.38], [0.8, 0]]), G.yellow); } },
  clock: { a: 1, t: G.red, d: ({ O, LN, f, F, d, pt }) => {
    f(LN(0.25, 0.8, 0.12, 1, 0.1), G.dark); f(LN(0.75, 0.8, 0.88, 1, 0.1), G.dark);
    f(O(0.2, 0.17, 0.15), G.gold); f(O(0.8, 0.17, 0.15), G.gold);
    f(O(0.5, 0.55, 0.43), G.red); F(O(0.5, 0.55, 0.33), '#fff');
    F(LN(0.5, 0.55, 0.5, 0.33), K); F(LN(0.5, 0.55, 0.66, 0.6), K); d(0.5, 0.3, G.red[1]); d(0.5, 0.78, G.red[1]); } },
  wave: { a: 1.9, t: G.blue, d: ({ M, O, S, U, I, R, f, F }) => {
    const curl = S(O(0.42, 0.5, 0.5), O(0.5, 0.56, 0.26), R(0.5, 0.56, 1, 1));
    const water = U(I(curl, R(0, 0, 1, 1)), M((u, v) => u > 0 && u < 1 && v > 0.66 + 0.06 * Math.sin(u * 16) && v <= 1));
    const w = f(water, G.blue);
    F(I(w, S(O(0.42, 0.5, 0.5), O(0.42, 0.52, 0.42), R(0, 0.5, 0.2, 1))), '#fff');
    F(I(w, M((u, v) => Math.abs(v - (0.84 + 0.04 * Math.sin(u * 22))) < 0.035)), G.blue[0]); } },
  scroll: { a: 1.7, t: G.tan, d: ({ R, RR, f, d }) => {
    f(R(0.1, 0.16, 0.9, 0.84), G.tan);
    for (const y of [0.32, 0.46, 0.6]) d(0.2, y, G.brown[1], Math.max(4, Math.round(0)), 1);
    f(RR(0, 0, 0.14, 1, 1), G.wood); f(RR(0.86, 0, 1, 1, 1), G.wood); } },
  letter: { a: 1, t: G.red, d: ({ PG, S, R, f, F, I }) => {
    const A = S(PG([[0, 1], [0.36, 0], [0.64, 0], [1, 1], [0.7, 1], [0.62, 0.76], [0.38, 0.76], [0.3, 1]]), PG([[0.43, 0.55], [0.5, 0.28], [0.57, 0.55]]));
    f(A, G.red); } },
  building: { a: 0.7, t: G.navy, d: ({ R, f, d, b }, rand) => {
    f(R(0.47, 0, 0.53, 0.14), G.silver); f(R(0.3, 0.1, 0.7, 0.22), G.navy); f(R(0.12, 0.2, 0.88, 1), G.navy);
    const cols = Math.max(2, Math.floor(b.w * 0.76 / 3)), rows = Math.max(2, Math.floor(b.h * 0.66 / 3));
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) d(0.18 + c * (0.66 / cols), 0.27 + r * (0.62 / rows), rand() < 0.4 ? '#ffe9a0' : GLASS, 2, 2); } },
  ship: { a: 2.2, t: G.red, d: ({ PG, R, f, F, d }) => {
    f(R(0.5, 0.06, 0.62, 0.42), G.red); F(R(0.5, 0.06, 0.62, 0.16), K);
    f(R(0.22, 0.34, 0.74, 0.62), G.white); for (let i = 0; i < 5; i++) d(0.27 + i * 0.09, 0.44, GLASS, 2, 2);
    const h = f(PG([[0, 0.58], [1, 0.58], [0.88, 1], [0.1, 1]]), G.navy); F(R(0.02, 0.6, 0.98, 0.68), G.red[1]); } },
  dice: { a: 1.4, t: G.white, d: ({ RR, f, d }) => {
    const pip = (x, y) => d(x, y, K, 2, 2);
    f(RR(0, 0.3, 0.5, 1, 2), G.white); pip(0.1, 0.42); pip(0.22, 0.62); pip(0.34, 0.82);
    f(RR(0.44, 0, 1, 0.78, 2), G.red); for (const [x, y] of [[0.53, 0.12], [0.85, 0.12], [0.53, 0.55], [0.85, 0.55], [0.69, 0.34]]) d(x, y, '#fff', 2, 2); } },
  bee: { a: 1.5, t: G.yellow, d: ({ E, PG, O, I, R, f, F, d }) => {
    f(E(0.38, 0.25, 0.16, 0.24), G.glass); f(E(0.58, 0.22, 0.16, 0.24), G.glass);
    f(PG([[0.9, 0.6], [1, 0.66], [0.9, 0.72]]), G.dark);
    const b = f(E(0.52, 0.62, 0.38, 0.34), G.yellow);
    F(I(b, R(0.4, 0, 0.5, 1)), K); F(I(b, R(0.62, 0, 0.72, 1)), K);
    f(O(0.18, 0.56, 0.24), G.dark); d(0.12, 0.48, '#fff'); d(0.1, 0.7, G.pink[1], 2, 1); } },
  bridge: { a: 3, t: G.orange, d: ({ R, M, f, F, I }) => {
    const cable = M((u, v) => { const y = u < 0.25 ? 0.05 + (0.25 - u) * 2.2 : u > 0.75 ? 0.05 + (u - 0.75) * 2.2 : 0.05 + 2.4 * (u - 0.5) ** 2; return v > y - 0.05 && v < y + 0.05 && v < 0.68; });
    F(cable, G.orange[2]);
    F(M((u, v) => { const y = 0.05 + 2.4 * (u - 0.5) ** 2; return u > 0.27 && u < 0.73 && Math.round(u * 40) % 4 === 0 && v > y && v < 0.68; }), G.orange[2]);
    for (const x of [0.2, 0.74]) f(R(x, 0, x + 0.06, 1), G.orange);
    f(R(0, 0.64, 1, 0.78), G.orange); } },
  card: { a: 1, t: G.white, d: ({ RR, O, PG, U, f, F, d, M, I }) => {
    const back = f(RR(0.02, 0.06, 0.58, 0.94, 2), G.blue); F(I(back, M((u, v) => (Math.floor(u * 18) + Math.floor(v * 12)) % 2 === 0 && u > 0.08 && u < 0.52 && v > 0.14 && v < 0.86)), G.blue[0]);
    f(RR(0.38, 0, 0.98, 1, 2), G.white);
    F(U(O(0.6, 0.42, 0.11), O(0.76, 0.42, 0.11), PG([[0.51, 0.47], [0.85, 0.47], [0.68, 0.78]])), G.red[1]);
    d(0.44, 0.08, G.red[1], 2, 2); d(0.88, 0.86, G.red[1], 2, 2); } },
  target: { a: 1, t: G.red, d: ({ O, LN, PG, f, F }) => {
    f(O(0.45, 0.55, 0.45), G.red); F(O(0.45, 0.55, 0.33), '#fff'); F(O(0.45, 0.55, 0.22), G.red[1]); F(O(0.45, 0.55, 0.1), G.yellow[1]);
    f(LN(0.47, 0.53, 0.92, 0.08, 0.08), G.wood); f(PG([[0.86, 0], [1, 0], [1, 0.14], [0.94, 0.1], [0.9, 0.04]]), G.blue); } },
  leaf: { a: 1.4, t: G.green, d: ({ PG, LN, f, F }) => {
    f(LN(0, 1, 0.14, 0.84, 0.1), G.brown);
    f(PG([[0.08, 0.88], [0.12, 0.5], [0.32, 0.2], [0.62, 0.04], [1, 0], [0.92, 0.38], [0.72, 0.7], [0.42, 0.88]]), G.green);
    F(LN(0.12, 0.86, 0.86, 0.12), G.green[2]); F(LN(0.4, 0.58, 0.4, 0.28), G.green[2]); F(LN(0.58, 0.42, 0.78, 0.5), G.green[2]); } },
  cup: { a: 1.2, t: G.white, d: ({ E, S, RR, LN, f, F, I, R }) => {
    f(S(E(0.78, 0.6, 0.2, 0.22), E(0.78, 0.6, 0.09, 0.1)), G.white);
    f(RR(0.08, 0.28, 0.74, 1, 2), G.white); F(E(0.41, 0.33, 0.29, 0.06), G.brown[1]); F(R(0.1, 0.62, 0.72, 0.72), G.red[1]);
    F(LN(0.3, 0.2, 0.34, 0), 'rgba(255,255,255,.7)'); F(LN(0.48, 0.2, 0.52, 0.02), 'rgba(255,255,255,.7)'); } },
  food: { a: 1.4, t: G.orange, d: ({ E, R, RR, I, PG, f, F, d }) => {
    f(RR(0.06, 0.76, 0.94, 1, 2), G.wood);
    f(RR(0.03, 0.55, 0.97, 0.76, 2), G.brown); f(PG([[0.04, 0.52], [0.96, 0.52], [0.9, 0.62], [0.7, 0.58], [0.5, 0.68], [0.3, 0.58], [0.08, 0.62]]), G.yellow);
    f(R(0.02, 0.46, 0.98, 0.56), G.green);
    f(I(E(0.5, 0.48, 0.48, 0.48), R(0, 0, 1, 0.48)), G.wood);
    for (const [x, y] of [[0.3, 0.18], [0.5, 0.12], [0.7, 0.2], [0.4, 0.3], [0.6, 0.32]]) d(x, y, G.cream[0], 2, 1); } },
  brick: { a: 2, t: G.red, d: ({ RR, f, d }) => {
    for (const [x0, y0, x1, y1] of [[0, 0.52, 0.49, 1], [0.51, 0.52, 1, 1], [0.25, 0.04, 0.75, 0.52]]) { f(RR(x0, y0, x1, y1, 1), ['#ff8a70', '#d6402e', '#8a1c10']); d(x0 + 0.05, y0 + 0.16, '#ffb8a8', 4, 1); } } },
  chess: { a: 0.7, t: G.cream, d: ({ PG, R, RR, f, d }) => {
    f(RR(0.08, 0.86, 0.92, 1, 1), G.cream); f(R(0.2, 0.74, 0.8, 0.88), G.cream);
    f(PG([[0.26, 0.76], [0.2, 0.5], [0.3, 0.24], [0.46, 0.06], [0.52, 0], [0.6, 0.08], [0.9, 0.36], [0.86, 0.5], [0.66, 0.44], [0.74, 0.76]]), G.cream);
    d(0.52, 0.2, K, 2, 2); d(0.84, 0.44, K); } },
  candy: { a: 1.7, t: G.pink, d: ({ O, PG, I, M, f, F, d , ol }) => {
    f(PG([[0, 0.15], [0.32, 0.45], [0.32, 0.55], [0, 0.85], [0.08, 0.5]]), G.purple); f(PG([[1, 0.15], [0.68, 0.45], [0.68, 0.55], [1, 0.85], [0.92, 0.5]]), G.purple);
    const c = f(O(0.5, 0.5, 0.36), G.pink); F(I(c, M((u, v) => Math.floor((u * 1.7 + v) * 6) % 2 === 0)), '#fff'); ol(c); d(0.42, 0.26, '#fff', 2, 1); } },
  // --- Nov 2026 expansion ---
  tree: { a: 0.95, t: G.green, d: ({ O, R, U, f, d }) => {
    f(R(0.4, 0.6, 0.6, 1), G.brown); f(U(O(0.5, 0.32, 0.32), O(0.26, 0.52, 0.24), O(0.74, 0.52, 0.24), O(0.5, 0.6, 0.22)), G.green);
    d(0.32, 0.22, G.green[0], 2, 1); d(0.66, 0.42, G.red[1], 2, 2); d(0.32, 0.56, G.red[1], 2, 2); } },
  forest: { a: 2, t: G.dgreen, d: ({ PG, R, U, f }) => {
    const pine = (cx, top, s) => { f(R(cx - 0.03, 0.85, cx + 0.03, 1), G.brown); f(U(PG([[cx - 0.17 * s, 0.88], [cx, top + 0.35], [cx + 0.17 * s, 0.88]]), PG([[cx - 0.13 * s, top + 0.55], [cx, top], [cx + 0.13 * s, top + 0.55]])), G.dgreen); };
    pine(0.2, 0.2, 1); pine(0.78, 0.16, 1); pine(0.5, 0, 1.3); } },
  flower: { a: 0.8, t: G.pink, d: ({ O, R, PG, E, f, pt }) => {
    f(R(0.46, 0.4, 0.54, 0.76), G.green); f(E(0.66, 0.6, 0.14, 0.07), G.green);
    f(PG([[0.2, 0.74], [0.8, 0.74], [0.7, 1], [0.3, 1]]), G.terra);
    for (let i = 0; i < 5; i++) { const [x, y] = pt(0.5, 0.3, 0.17, -90 + i * 72); f(O(x, y, 0.14), G.pink); }
    f(O(0.5, 0.3, 0.1), G.yellow); } },
  bird: { a: 1.4, t: G.blue, d: ({ E, O, PG, LN, f, F, I, d }) => {
    f(PG([[0.14, 0.5], [0, 0.32], [0.04, 0.66]]), G.blue);
    F(LN(0.45, 0.86, 0.42, 1), G.orange[1]); F(LN(0.58, 0.86, 0.6, 1), G.orange[1]);
    const b = f(E(0.45, 0.58, 0.36, 0.32), G.blue); F(I(b, E(0.55, 0.72, 0.22, 0.16)), G.cream[1]);
    f(O(0.7, 0.34, 0.26), G.blue); f(PG([[0.84, 0.32], [1, 0.4], [0.84, 0.46]]), G.yellow);
    f(E(0.38, 0.56, 0.17, 0.13), G.navy); d(0.74, 0.28, '#fff', 2, 2); d(0.75, 0.29, K); } },
  cat: { a: 1.3, t: G.dark, d: ({ E, O, PG, PL, f, d, U }) => {
    f(PL([[0.18, 0.92], [0.06, 0.7], [0.1, 0.45]], 0.1), G.dark);
    f(E(0.38, 0.72, 0.28, 0.28), G.dark);
    f(U(O(0.62, 0.42, 0.28), PG([[0.38, 0.32], [0.4, 0.04], [0.56, 0.18]]), PG([[0.86, 0.32], [0.84, 0.04], [0.68, 0.18]])), G.dark);
    d(0.52, 0.36, G.yellow[1], 2, 2); d(0.68, 0.36, G.yellow[1], 2, 2); d(0.6, 0.5, G.pink[1], 2, 1); } },
  horse: { a: 1.35, t: G.wood, d: ({ E, PG, R, LN, f, F, d }) => {
    f(PG([[0.16, 0.34], [0.04, 0.5], [0.02, 0.78], [0.12, 0.56], [0.2, 0.42]]), G.brown);
    for (const x of [0.2, 0.6]) f(R(x, 0.5, x + 0.1, 1), G.wood);
    f(E(0.42, 0.45, 0.32, 0.2), G.wood);
    for (const x of [0.3, 0.68]) f(R(x, 0.52, x + 0.1, 1), G.wood);
    f(PG([[0.6, 0.4], [0.72, 0.04], [0.82, 0.02], [1, 0.3], [0.96, 0.4], [0.84, 0.34], [0.76, 0.5]]), G.wood);
    F(PG([[0.66, 0.32], [0.72, 0.04], [0.76, 0.06], [0.72, 0.36]]), G.brown[1]); d(0.84, 0.14, K); d(0.97, 0.3, K);
    F(R(0.2, 0.92, 0.3, 1), G.dark[2]); F(R(0.6, 0.92, 0.7, 1), G.dark[2]); F(R(0.3, 0.94, 0.4, 1), G.dark[2]); F(R(0.68, 0.94, 0.78, 1), G.dark[2]); } },
  whale: { a: 2.2, t: G.blue, d: ({ E, PG, LN, I, R, f, F, d , ol }) => {
    F(LN(0.3, 0.2, 0.24, 0), G.cyan[0]); F(LN(0.3, 0.2, 0.36, 0), G.cyan[0]);
    f(PG([[0.78, 0.55], [0.98, 0.15], [1, 0.3], [0.9, 0.5], [1, 0.62], [0.86, 0.66]]), G.blue);
    const b = f(E(0.42, 0.62, 0.42, 0.38), G.blue); F(I(b, R(0, 0.74, 1, 1)), G.cream[1]); ol(b);
    d(0.16, 0.56, K, 2, 1); d(0.24, 0.74, G.blue[2], 6, 1); } },
  butterfly: { a: 1.3, t: G.purple, d: ({ E, R, LN, f, F, O }) => {
    F(LN(0.48, 0.2, 0.38, 0), K); F(LN(0.52, 0.2, 0.62, 0), K);
    for (const s of [-1, 1]) { f(E(0.5 + s * 0.24, 0.36, 0.24, 0.32), G.purple); f(E(0.5 + s * 0.18, 0.76, 0.15, 0.22), G.orange); f(O(0.5 + s * 0.26, 0.34, 0.08), G.yellow); }
    f(R(0.45, 0.18, 0.55, 0.96), G.dark); } },
  dinosaur: { a: 1.8, t: G.green, d: ({ E, PG, R, f, d, U }) => {
    for (const x of [0.3, 0.58]) f(R(x, 0.62, x + 0.1, 1), G.green);
    f(U(E(0.45, 0.58, 0.28, 0.25), PG([[0.22, 0.5], [0, 0.86], [0.28, 0.72]]), PG([[0.62, 0.5], [0.76, 0.12], [0.86, 0.12], [0.74, 0.62]]), E(0.86, 0.14, 0.1, 0.12)), G.green);
    for (const x of [0.32, 0.44, 0.56]) d(x, 0.34, G.yellow[1], 2, 1); d(0.88, 0.1, K); } },
  egg: { a: 0.85, t: G.cream, d: ({ E, PG, R, f, d }) => {
    f(E(0.5, 0.42, 0.38, 0.42), G.cream); d(0.38, 0.4, G.cream[2]); d(0.6, 0.26, G.cream[2]); d(0.32, 0.2, '#fff', 2, 2);
    f(PG([[0.12, 0.6], [0.88, 0.6], [0.7, 0.84], [0.3, 0.84]]), G.blue); f(R(0.3, 0.84, 0.7, 1), G.blue); } },
  snake: { a: 2.6, t: G.green, d: ({ M, O, f, F, I, d, LN }) => {
    F(LN(0.06, 0.5, 0, 0.5), G.red[1]);
    const body = f(M((u, v) => u > 0.08 && u < 0.98 && Math.abs(v - (0.55 + 0.22 * Math.sin((u - 0.08) * 9))) < 0.16 + 0.08 * (1 - u)), G.green);
    F(I(body, M((u, v) => Math.round(u * 26) % 3 === 0 && Math.abs(v - (0.55 + 0.22 * Math.sin((u - 0.08) * 9))) < 0.07)), G.yellow[1]);
    f(O(0.1, 0.5, 0.24), G.green); d(0.1, 0.42, '#fff', 2, 2); d(0.11, 0.43, K); } },
  turtle: { a: 1.8, t: G.green, d: ({ E, I, R, O, M, f, F, ol, PG }) => {
    for (const x of [0.24, 0.66]) f(E(x, 0.86, 0.09, 0.14), G.teal);
    f(PG([[0.1, 0.7], [0, 0.76], [0.12, 0.8]]), G.teal); f(O(0.9, 0.58, 0.2), G.teal);
    const s = f(I(E(0.45, 0.8, 0.38, 0.72), R(0, 0, 1, 0.82)), G.green);
    F(I(s, M((u, v) => (Math.abs(((u * 7) % 2) - 1) < 0.15 && v > 0.3) || Math.abs(v - 0.5) < 0.04)), G.green[2]); f(R(0.06, 0.78, 0.84, 0.86), G.yellow); } },
  penguin: { a: 0.8, t: G.dark, d: ({ E, PG, f, F, d }) => {
    for (const x of [0.32, 0.68]) f(E(x, 0.95, 0.17, 0.06), G.orange);
    f(PG([[0.14, 0.4], [0, 0.72], [0.16, 0.66]]), G.navy); f(PG([[0.86, 0.4], [1, 0.72], [0.84, 0.66]]), G.navy);
    f(E(0.5, 0.52, 0.38, 0.46), G.navy); F(E(0.5, 0.66, 0.25, 0.28), '#fff');
    F(E(0.38, 0.3, 0.1, 0.09), '#fff'); F(E(0.62, 0.3, 0.1, 0.09), '#fff'); d(0.39, 0.29, K, 1, 2); d(0.6, 0.29, K, 1, 2);
    f(PG([[0.42, 0.38], [0.58, 0.38], [0.5, 0.5]]), G.orange); } },
  spider: { a: 1.6, t: G.purple, d: ({ PL, O, f, F, d }) => {
    for (const s of [-1, 1]) for (const [ky, fy, kx] of [[0.2, 0.62, 0.2], [0.3, 0.9, 0.28], [0.42, 1, 0.24], [0.56, 1, 0.14]]) F(PL([[0.5, 0.55], [0.5 + s * kx * 1.3, ky], [0.5 + s * (kx + 0.2), fy]], 0.08), G.purple[2]);
    f(O(0.5, 0.58, 0.3), G.purple); f(O(0.5, 0.28, 0.17), G.purple);
    d(0.44, 0.24, G.red[0], 2, 1); d(0.53, 0.24, G.red[0], 2, 1); d(0.47, 0.52, G.red[1], 3, 3); } },
  mushroom: { a: 1.1, t: G.red, d: ({ E, I, R, RR, O, f, F }) => {
    f(RR(0.3, 0.42, 0.7, 1, 2), G.cream);
    const c = f(I(E(0.5, 0.52, 0.5, 0.52), R(0, 0, 1, 0.56)), G.red);
    for (const [x, y, r] of [[0.28, 0.32, 0.08], [0.55, 0.18, 0.09], [0.76, 0.38, 0.07], [0.48, 0.42, 0.05]]) F(I(c, O(x, y, r)), '#fff'); } },
  cactus: { a: 0.9, t: G.green, d: ({ RR, R, PG, f, d }) => {
    f(RR(0.08, 0.26, 0.26, 0.58, 2), G.green); f(R(0.16, 0.48, 0.4, 0.58), G.green);
    f(RR(0.74, 0.14, 0.92, 0.5, 2), G.green); f(R(0.6, 0.4, 0.84, 0.5), G.green);
    f(RR(0.36, 0, 0.64, 0.8, 3), G.green); f(PG([[0.2, 0.78], [0.8, 0.78], [0.72, 1], [0.28, 1]]), G.terra);
    for (const [x, y] of [[0.44, 0.2], [0.54, 0.4], [0.44, 0.58], [0.16, 0.36], [0.8, 0.26]]) d(x, y, G.green[0]); d(0.48, 0.02, G.pink[1], 2, 1); } },
  sun: { a: 1, t: G.yellow, d: ({ O, PG, f, pt, d }) => {
    for (let i = 0; i < 8; i++) { const a = i * 45; f(PG([pt(0.5, 0.5, 0.5, a), pt(0.5, 0.5, 0.28, a - 16), pt(0.5, 0.5, 0.28, a + 16)]), G.orange); }
    f(O(0.5, 0.5, 0.32), G.yellow); d(0.42, 0.44, K, 1, 2); d(0.56, 0.44, K, 1, 2); d(0.44, 0.62, K, 4, 1); } },
  cloud: { a: 1.7, t: G.white, d: ({ O, RR, U, f, d }) => {
    f(U(O(0.28, 0.62, 0.3), O(0.55, 0.45, 0.42), O(0.8, 0.64, 0.28), RR(0.12, 0.6, 0.9, 0.94, 2)), G.white); d(0.44, 0.2, '#fff', 4, 1); } },
  snow: { a: 0.8, t: G.white, d: ({ O, R, LN, PG, f, F, d }) => {
    f(O(0.5, 0.72, 0.28), G.white); f(O(0.5, 0.32, 0.2), G.white); f(R(0.24, 0.44, 0.76, 0.52), G.red);
    f(R(0.28, 0.08, 0.72, 0.14), G.dark); f(R(0.36, 0, 0.64, 0.12), G.dark);
    d(0.42, 0.26, K); d(0.56, 0.26, K); F(PG([[0.5, 0.33], [0.72, 0.36], [0.5, 0.39]]), G.orange[1]); d(0.5, 0.64, K); d(0.5, 0.78, K);
    F(LN(0.25, 0.6, 0.02, 0.48), G.brown[1]); F(LN(0.75, 0.6, 0.98, 0.48), G.brown[1]); } },
  fire: { a: 0.95, t: G.orange, d: ({ PG, E, LN, U, f, F }) => {
    f(U(PG([[0.18, 0.78], [0.14, 0.46], [0.28, 0.24], [0.34, 0.42], [0.46, 0], [0.62, 0.3], [0.68, 0.14], [0.86, 0.46], [0.82, 0.78]]), E(0.5, 0.72, 0.33, 0.14)), G.red);
    F(U(PG([[0.32, 0.74], [0.3, 0.52], [0.42, 0.3], [0.5, 0.46], [0.6, 0.36], [0.7, 0.56], [0.68, 0.74]])), G.orange[1]);
    F(E(0.5, 0.68, 0.12, 0.12), G.yellow[1]);
    f(LN(0.08, 0.96, 0.92, 0.8, 0.14), G.brown); f(LN(0.08, 0.8, 0.92, 0.96, 0.14), G.wood); } },
  volcano: { a: 1.6, t: G.brown, d: ({ PG, O, I, M, f, F, U }) => {
    f(U(O(0.4, 0.12, 0.12), O(0.58, 0.08, 0.14), O(0.5, 0.18, 0.1)), G.gray);
    const v = f(PG([[0, 1], [0.34, 0.3], [0.66, 0.3], [1, 1]]), G.brown);
    F(I(v, U(PG([[0.35, 0.3], [0.65, 0.3], [0.6, 0.4], [0.54, 0.36], [0.5, 0.6], [0.44, 0.38], [0.4, 0.42]]), M((u, v) => Math.abs(u - (0.6 + (v - 0.3) * 0.3)) < 0.025 && v < 0.75))), G.orange[1]);
    F(PG([[0.38, 0.32], [0.62, 0.32], [0.56, 0.26], [0.44, 0.26]]), G.yellow[1]); } },
  rainbow: { a: 1.8, t: G.red, d: ({ E, S, I, R, O, U, F, f, ol }) => {
    const cols = ['#e8403a', '#ff8a1f', '#ffd23f', '#3fbf4a', '#3b82f6', '#9b6cf0'];
    const all = I(S(E(0.5, 0.95, 0.48, 0.95), E(0.5, 0.95, 0.2, 0.42)), R(0, 0, 1, 0.95));
    cols.forEach((c, i) => { const k = i / 6, k2 = (i + 1) / 6; F(I(all, S(E(0.5, 0.95, 0.48 - k * 0.28, 0.95 - k * 0.53), E(0.5, 0.95, 0.48 - k2 * 0.28, 0.95 - k2 * 0.53))), c); });
    ol(all); f(U(O(0.12, 0.84, 0.16), O(0.24, 0.88, 0.12), R(0, 0.86, 0.34, 1)), G.white); f(U(O(0.88, 0.84, 0.16), O(0.76, 0.88, 0.12), R(0.66, 0.86, 1, 1)), G.white); } },
  island: { a: 2, t: G.sand, d: ({ E, I, R, PL, O, f, U }) => {
    f(PL([[0.48, 0.8], [0.5, 0.5], [0.58, 0.22]], 0.13), G.brown);
    f(U(PL([[0.58, 0.2], [0.42, 0.08], [0.26, 0.3]], 0.14), PL([[0.58, 0.2], [0.74, 0.06], [0.9, 0.3]], 0.14), PL([[0.58, 0.2], [0.5, 0.02], [0.38, 0.0]], 0.12), PL([[0.58, 0.2], [0.68, 0.0], [0.8, 0.02]], 0.12)), G.green);
    f(O(0.55, 0.3, 0.07), G.brown); f(O(0.63, 0.3, 0.07), G.brown);
    f(I(E(0.5, 1.02, 0.46, 0.32), R(0, 0, 1, 1)), G.sand); } },
  pizza: { a: 1.25, t: G.yellow, d: ({ PG, RR, O, I, f, F }) => {
    const p = f(PG([[0.06, 0.14], [0.94, 0.14], [0.5, 1]]), G.yellow);
    for (const [x, y] of [[0.3, 0.32], [0.62, 0.3], [0.48, 0.58]]) F(I(p, O(x, y, 0.08)), G.red[1]);
    F(I(p, O(0.4, 0.46, 0.03)), G.green[1]); f(RR(0, 0, 1, 0.2, 2), G.wood); } },
  apple: { a: 1, t: G.red, d: ({ O, U, LN, E, f, d }) => {
    f(LN(0.5, 0.3, 0.54, 0.02, 0.08), G.brown); f(E(0.68, 0.1, 0.14, 0.08), G.green);
    f(U(O(0.34, 0.58, 0.32), O(0.66, 0.58, 0.32), O(0.5, 0.7, 0.3)), G.red); d(0.24, 0.42, '#fff', 2, 3); } },
  bread: { a: 1.6, t: G.wood, d: ({ E, R, U, LN, f, F }) => {
    f(U(E(0.5, 0.42, 0.48, 0.4), R(0.02, 0.42, 0.98, 1)), G.wood);
    for (const x of [0.3, 0.5, 0.7]) F(LN(x - 0.06, 0.38, x + 0.06, 0.18, 0.06), G.tan[1]); } },
  cheese: { a: 1.6, t: G.yellow, d: ({ PG, O, I, f, F }) => {
    const side = f(PG([[0.76, 0.46], [1, 0.22], [1, 0.8], [0.76, 1]]), G.orange);
    const front = f(PG([[0, 0.46], [0.76, 0.46], [0.76, 1], [0, 1]]), G.yellow);
    f(PG([[0, 0.46], [0.62, 0.04], [1, 0.22], [0.76, 0.46]]), ['#fff7b0', '#fff28c', '#ffd23f']);
    for (const [x, y, r] of [[0.18, 0.66, 0.1], [0.5, 0.78, 0.08], [0.6, 0.58, 0.05], [0.32, 0.88, 0.05]]) F(I(front, O(x, y, r)), G.yellow[2]); } },
  cake: { a: 1.1, t: G.pink, d: ({ RR, R, M, I, f, F, d, PG }) => {
    f(RR(0.04, 0.56, 0.96, 1, 2), G.pink); f(RR(0.16, 0.28, 0.84, 0.58, 2), G.cream);
    F(M((u, v) => u > 0.06 && u < 0.94 && v > 0.58 && v < 0.64 + (Math.floor(u * 10) % 2) * 0.08), '#fff');
    for (const x of [0.32, 0.5, 0.68]) { f(R(x - 0.03, 0.06, x + 0.03, 0.3), G.blue); F(PG([[x - 0.03, 0.06], [x, -0.04], [x + 0.03, 0.06], [x, 0.1]]), G.yellow[1]); } } },
  chili: { a: 1.9, t: G.red, d: ({ M, PG, f, d }) => {
    f(PG([[0, 0.2], [0.12, 0.04], [0.22, 0.2], [0.14, 0.34]]), G.green);
    f(M((u, v) => { const y = 0.36 + 0.55 * u * u; return u > 0.1 && u < 1 && Math.abs(v - y) < 0.04 + 0.26 * (1 - u) ** 0.8; }), G.red); d(0.2, 0.26, '#fff', 3, 1); } },
  corn: { a: 0.6, t: G.yellow, d: ({ E, PG, I, M, f, F }) => {
    const c = f(E(0.5, 0.42, 0.3, 0.42), G.yellow); F(I(c, M((u, v, x, y) => (Math.floor(x) + Math.floor(y)) % 3 === 0)), G.yellow[2]);
    f(PG([[0.5, 1], [0.04, 0.36], [0.2, 0.3], [0.5, 0.74]]), G.green); f(PG([[0.5, 1], [0.96, 0.36], [0.8, 0.3], [0.5, 0.74]]), G.green); } },
  train: { a: 2.8, t: G.red, d: ({ R, RR, O, PG, f, F, d }) => {
    f(R(0.66, 0.36, 1, 0.8), G.green); F(R(0.68, 0.38, 0.98, 0.46), G.green[0]);
    f(R(0.14, 0.04, 0.22, 0.4), G.dark); f(RR(0.06, 0.3, 0.46, 0.76, 1), G.red); f(R(0.42, 0.08, 0.62, 0.76), G.red); F(R(0.46, 0.16, 0.58, 0.38), G.cyan[0]);
    f(PG([[0.06, 0.6], [0, 0.82], [0.08, 0.82]]), G.silver);
    for (const x of [0.14, 0.34, 0.52, 0.76, 0.92]) { f(O(x, 0.84, x === 0.34 || x === 0.52 ? 0.16 : 0.13), G.dark); d(x, 0.84, G.silver[1]); }
    F(R(0.64, 0.62, 0.68, 0.66), K); d(0.09, 0.44, G.yellow[0], 2, 2); } },
  car: { a: 2.1, t: G.red, d: ({ R, RR, PG, O, f, F, d, I }) => {
    const top = f(PG([[0.2, 0.44], [0.32, 0.06], [0.68, 0.06], [0.82, 0.44]]), G.red);
    F(PG([[0.28, 0.4], [0.36, 0.14], [0.48, 0.14], [0.48, 0.4]]), G.cyan[0]); F(PG([[0.54, 0.4], [0.54, 0.14], [0.64, 0.14], [0.74, 0.4]]), G.cyan[0]);
    f(RR(0, 0.38, 1, 0.82, 2), G.red); d(0.94, 0.5, G.yellow[0], 2, 2); d(0.02, 0.5, G.red[2], 1, 2); F(R(0.02, 0.6, 0.98, 0.64), G.red[0]);
    for (const x of [0.22, 0.78]) { f(O(x, 0.82, 0.18), G.dark); F(O(x, 0.82, 0.07), G.silver[1]); } } },
  bike: { a: 1.8, t: G.red, d: ({ O, S, PL, LN, R, f, F }) => {
    for (const x of [0.2, 0.8]) { f(S(O(x, 0.66, 0.34), O(x, 0.66, 0.22)), G.dark); F(O(x, 0.66, 0.05), G.silver[1]); }
    F(PL([[0.2, 0.66], [0.42, 0.66], [0.62, 0.3], [0.36, 0.3], [0.2, 0.66]], 0.09), G.red[1]); F(PL([[0.42, 0.66], [0.33, 0.18]], 0.09), G.red[1]);
    F(PL([[0.62, 0.3], [0.8, 0.66]], 0.09), G.red[1]); F(PL([[0.64, 0.3], [0.6, 0.08], [0.72, 0.06]], 0.09), G.dark[1]);
    f(R(0.24, 0.1, 0.42, 0.18), G.dark); } },
  helicopter: { a: 1.9, t: G.yellow, d: ({ E, R, I, LN, f, F, O, U }) => {
    f(R(0.04, 0.06, 0.82, 0.13), G.dark); f(R(0.41, 0.1, 0.47, 0.26), G.dark);
    f(U(R(0.58, 0.44, 0.94, 0.56), O(0.94, 0.42, 0.12)), G.yellow);
    f(LN(0.18, 0.96, 0.72, 0.96, 0.08), G.dark); f(LN(0.3, 0.8, 0.28, 0.96, 0.06), G.dark); f(LN(0.6, 0.8, 0.62, 0.96, 0.06), G.dark);
    const b = f(E(0.42, 0.54, 0.3, 0.3), G.yellow); F(I(b, E(0.28, 0.48, 0.13, 0.16)), G.cyan[0]); F(I(b, R(0, 0.64, 1, 0.7)), G.red[1]); } },
  balloon: { a: 0.7, t: G.red, d: ({ E, PG, PL, f, F, d }) => {
    F(PL([[0.5, 0.74], [0.42, 0.84], [0.56, 0.92], [0.48, 1]]), G.white[2]);
    f(E(0.5, 0.38, 0.44, 0.38), G.red); f(PG([[0.42, 0.8], [0.5, 0.72], [0.58, 0.8]]), G.red); d(0.28, 0.16, '#fff', 2, 4); } },
  guitar: { a: 2.1, t: G.red, d: ({ O, U, R, f, F, LN, d }) => {
    f(R(0.88, 0.32, 1, 0.68), G.dark); for (const y of [0.36, 0.6]) d(0.92, y, G.silver[0]);
    f(R(0.5, 0.42, 0.9, 0.58), G.brown);
    f(U(O(0.18, 0.56, 0.42), O(0.4, 0.5, 0.32)), G.red); f(O(0.37, 0.5, 0.12), G.dark);
    F(R(0.14, 0.44, 0.17, 0.66), K);
    F(LN(0.15, 0.47, 0.9, 0.47), G.silver[0]); F(LN(0.15, 0.53, 0.9, 0.53), G.silver[0]); } },
  violin: { a: 2.1, t: G.wood, d: ({ O, U, R, E, LN, f, F, d }) => {
    f(U(R(0.84, 0.4, 0.94, 0.6), O(0.95, 0.42, 0.1)), G.brown); f(R(0.5, 0.44, 0.86, 0.56), G.dark);
    f(U(E(0.16, 0.5, 0.16, 0.42), E(0.4, 0.5, 0.14, 0.36), E(0.28, 0.5, 0.12, 0.26)), G.wood);
    F(LN(0.26, 0.32, 0.26, 0.4), K); F(LN(0.26, 0.6, 0.26, 0.68), K);
    for (const y of [0.46, 0.54]) F(LN(0.3, y, 0.9, y), G.cream[1]); } },
  drum: { a: 1.25, t: G.red, d: ({ E, R, U, M, I, f, F, LN }) => {
    const b = f(U(R(0.06, 0.38, 0.94, 0.9), E(0.5, 0.9, 0.44, 0.1)), G.red);
    F(I(b, M((u, v) => Math.abs(v - (0.44 + 0.4 * Math.abs(((u * 6) % 2) - 1))) < 0.06 && v > 0.42 && v < 0.88)), '#fff');
    f(E(0.5, 0.38, 0.44, 0.13), G.white);
    f(LN(0.12, 0.04, 0.52, 0.3, 0.07), G.wood); f(LN(0.88, 0.04, 0.48, 0.3, 0.07), G.wood); } },
  trumpet: { a: 2.4, t: G.gold, d: ({ R, M, RR, S, f }) => {
    f(S(RR(0.24, 0.48, 0.66, 0.86, 2), RR(0.3, 0.56, 0.6, 0.78)), G.gold);
    for (const x of [0.36, 0.46, 0.56]) { f(R(x, 0.14, x + 0.06, 0.46), G.gold); f(R(x - 0.01, 0.06, x + 0.07, 0.16), G.silver); }
    f(R(0, 0.34, 0.06, 0.64), G.silver); f(R(0.04, 0.38, 0.74, 0.6), G.gold);
    f(M((u, v) => u > 0.7 && u < 1 && Math.abs(v - 0.49) < 0.07 + ((u - 0.7) / 0.3) ** 2 * 0.43), G.gold); } },
  camera: { a: 1.4, t: G.dark, d: ({ RR, R, O, f, F, d }) => {
    f(R(0.3, 0.06, 0.62, 0.28), G.dark); f(R(0.72, 0.12, 0.88, 0.28), G.red);
    f(RR(0, 0.24, 1, 1, 2), G.dark); F(R(0.02, 0.44, 0.98, 0.52), G.brown[1]);
    f(O(0.5, 0.62, 0.32), G.silver); f(O(0.5, 0.62, 0.21), G.navy); d(0.42, 0.52, '#fff', 2, 2); d(0.84, 0.36, G.yellow[0], 3, 2); } },
  paint: { a: 1.5, t: G.tan, d: ({ E, O, S, LN, f, PG }) => {
    f(S(E(0.46, 0.55, 0.46, 0.44), E(0.62, 0.78, 0.09, 0.1)), G.wood);
    for (const [x, y, c] of [[0.2, 0.42, G.red], [0.34, 0.24, G.yellow], [0.56, 0.24, G.blue], [0.72, 0.44, G.green], [0.3, 0.68, G.purple]]) f(O(x, y, 0.1), c);
    f(LN(0.6, 0.66, 0.96, 0.02, 0.08), G.brown); f(PG([[0.52, 0.8], [0.56, 0.6], [0.64, 0.66]]), G.red); } },
  theater: { a: 1.6, t: G.yellow, d: ({ E, O, M, I, f, F, d, U, S }) => {
    const m1 = f(E(0.62, 0.48, 0.3, 0.46), G.blue);
    F(I(m1, M((u, v) => Math.abs(v - (0.72 + 0.6 * (u - 0.62) ** 2)) < 0.05 && Math.abs(u - 0.62) < 0.16)), K);
    d(0.52, 0.32, K, 3, 2); d(0.68, 0.32, K, 3, 2);
    const m2 = f(E(0.32, 0.5, 0.3, 0.46), G.yellow);
    F(I(m2, M((u, v) => Math.abs(v - (0.78 - 0.8 * (u - 0.32) ** 2)) < 0.05 && Math.abs(u - 0.32) < 0.17)), K);
    d(0.2, 0.34, K, 3, 2); d(0.36, 0.34, K, 3, 2); } },
  microphone: { a: 0.6, t: G.silver, d: ({ O, PG, R, E, M, I, f, F }) => {
    f(E(0.5, 0.94, 0.4, 0.06), G.dark); f(R(0.44, 0.66, 0.56, 0.92), G.dark);
    f(PG([[0.32, 0.4], [0.68, 0.4], [0.58, 0.72], [0.42, 0.72]]), G.dark);
    const h = f(O(0.5, 0.24, 0.24), G.silver); F(I(h, M((u, v, x, y) => (Math.floor(x) + Math.floor(y)) % 2 === 0 && v > 0.06 && v < 0.42)), G.silver[2]); } },
  computer: { a: 1.6, t: G.silver, d: ({ R, RR, PG, f, F, d }) => {
    f(RR(0.12, 0, 0.88, 0.74, 2), G.silver); F(R(0.18, 0.08, 0.82, 0.66), G.navy[1]);
    d(0.24, 0.18, G.cyan[0], 4, 1); d(0.24, 0.32, G.green[0], 7, 1); d(0.24, 0.46, G.cyan[0], 5, 1);
    f(PG([[0.1, 0.74], [0.9, 0.74], [1, 1], [0, 1]]), G.silver); F(R(0.4, 0.86, 0.6, 0.92), G.silver[2]); } },
  phone: { a: 0.55, t: G.dark, d: ({ RR, R, f, F, d }) => {
    f(RR(0.1, 0, 0.9, 1, 2), G.dark); F(R(0.2, 0.1, 0.8, 0.84), G.blue[1]);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) d(0.28 + c * 0.28, 0.18 + r * 0.2, [G.red[1], G.yellow[1], G.green[1], G.pink[1], '#fff', G.orange[1]][r * 2 + c], 2, 2);
    d(0.44, 0.9, G.silver[1], 2, 1); } },
  robot: { a: 0.95, t: G.silver, d: ({ RR, R, O, LN, f, F, d }) => {
    f(LN(0.5, 0.0, 0.5, 0.12), G.dark); f(O(0.5, 0.04, 0.06), G.red);
    f(R(0.04, 0.5, 0.16, 0.78), G.silver); f(R(0.84, 0.5, 0.96, 0.78), G.silver);
    f(R(0.24, 0.86, 0.42, 1), G.dark); f(R(0.58, 0.86, 0.76, 1), G.dark);
    f(RR(0.16, 0.46, 0.84, 0.9, 2), G.silver); F(R(0.3, 0.56, 0.7, 0.76), G.navy[1]); d(0.36, 0.62, G.red[0], 2, 1); d(0.5, 0.66, G.green[0], 2, 1);
    f(RR(0.22, 0.1, 0.78, 0.46, 2), G.silver); f(R(0.3, 0.2, 0.44, 0.34), G.cyan); f(R(0.56, 0.2, 0.7, 0.34), G.cyan); } },
  satellite: { a: 2.4, t: G.blue, d: ({ R, M, I, LN, E, f, F }) => {
    for (const [x0, x1] of [[0, 0.36], [0.64, 1]]) { const p = f(R(x0, 0.3, x1, 0.7), G.blue); F(I(p, M((u, v, x, y) => Math.floor(x) % 4 === 0 || Math.floor(y) % 4 === 0)), G.blue[2]); }
    f(R(0.34, 0.46, 0.66, 0.54), G.silver); f(R(0.4, 0.2, 0.6, 0.8), G.gold);
    f(LN(0.5, 0.2, 0.5, 0.04), G.silver); f(E(0.5, 0.06, 0.1, 0.08), G.silver); } },
  battery: { a: 2, t: G.green, d: ({ RR, R, f, F, PG }) => {
    f(R(0.9, 0.34, 1, 0.66), G.silver); f(RR(0, 0.12, 0.92, 0.88, 2), G.dark);
    F(R(0.06, 0.24, 0.62, 0.76), G.green[1]); F(R(0.06, 0.24, 0.62, 0.34), G.green[0]);
    F(PG([[0.5, 0.18], [0.3, 0.54], [0.44, 0.54], [0.36, 0.84], [0.6, 0.44], [0.46, 0.44], [0.56, 0.18]]), G.yellow[0]); } },
  radio: { a: 1.6, t: G.red, d: ({ RR, R, O, M, I, LN, f, F, d }) => {
    f(LN(0.7, 0.3, 0.92, 0, 0.05), G.silver); f(R(0.24, 0.14, 0.76, 0.22), G.dark);
    f(RR(0, 0.2, 1, 1, 2), G.red); const sp = f(O(0.3, 0.62, 0.26), G.dark);
    F(I(sp, M((u, v, x, y) => (Math.floor(x) + Math.floor(y)) % 2 === 0)), G.gray[1]);
    f(R(0.58, 0.36, 0.92, 0.54), G.yellow); d(0.7, 0.4, G.red[2], 1, 3);
    f(O(0.66, 0.76, 0.09), G.silver); f(O(0.84, 0.76, 0.09), G.silver); } },
  telescope: { a: 1.6, t: G.navy, d: ({ PG, LN, f, F, pt }) => {
    f(LN(0.5, 0.6, 0.26, 1, 0.07), G.wood); f(LN(0.5, 0.6, 0.74, 1, 0.07), G.wood); f(LN(0.5, 0.6, 0.5, 1, 0.07), G.wood);
    f(PG([[0.06, 0.66], [0.8, 0.12], [0.88, 0.3], [0.12, 0.8]]), G.navy); f(PG([[0.78, 0.04], [0.94, 0], [1, 0.32], [0.86, 0.4]]), G.gold);
    f(PG([[0, 0.66], [0.08, 0.6], [0.14, 0.78], [0.06, 0.84]]), G.gold); } },
  microscope: { a: 0.85, t: G.silver, d: ({ RR, R, PL, LN, f }) => {
    f(RR(0.06, 0.86, 0.94, 1, 1), G.dark);
    f(PL([[0.74, 0.88], [0.74, 0.5], [0.56, 0.24]], 0.18), G.dark);
    f(R(0.12, 0.58, 0.66, 0.68), G.silver);
    f(LN(0.22, 0.08, 0.46, 0.5, 0.2), G.silver); f(LN(0.18, 0.02, 0.26, 0.12, 0.22), G.dark); f(R(0.4, 0.44, 0.52, 0.56), G.gold); } },
  flask: { a: 0.8, t: G.glass, d: ({ PG, R, I, f, F, d, O }) => {
    f(R(0.36, 0, 0.64, 0.1), G.wood);
    const g = f(PG([[0.38, 0.08], [0.62, 0.08], [0.62, 0.36], [0.98, 1], [0.02, 1], [0.38, 0.36]]), G.glass);
    F(I(g, R(0, 0.6, 1, 0.97)), G.green[1]); F(I(g, R(0, 0.6, 1, 0.66)), G.green[0]); d(0.44, 0.76, '#fff'); d(0.56, 0.84, '#fff', 2, 2); d(0.44, 0.2, '#fff', 1, 3); } },
  dna: { a: 2.6, t: G.cyan, d: ({ M, f, F }) => {
    const y1 = u => 0.5 + 0.36 * Math.sin(u * Math.PI * 3), y2 = u => 0.5 - 0.36 * Math.sin(u * Math.PI * 3);
    F(M((u, v, x) => u > 0.02 && u < 0.98 && Math.floor(x) % 3 === 0 && v > Math.min(y1(u), y2(u)) && v < Math.max(y1(u), y2(u))), G.yellow[1]);
    const back = M((u, v) => Math.cos(u * Math.PI * 3) < 0 ? Math.abs(v - y1(u)) < 0.12 : Math.abs(v - y2(u)) < 0.12);
    f(M((u, v) => u > 0.01 && u < 0.99 && Math.abs(v - (Math.cos(u * Math.PI * 3) < 0 ? y2(u) : y1(u))) < 0.12), G.pink);
    f(M((u, v) => u > 0.01 && u < 0.99 && Math.abs(v - (Math.cos(u * Math.PI * 3) < 0 ? y1(u) : y2(u))) < 0.12), G.blue); } },
  key: { a: 2.6, t: G.gold, d: ({ O, S, R, U, f, d }) => {
    f(U(R(0.26, 0.38, 0.98, 0.58), R(0.74, 0.56, 0.8, 0.82), R(0.86, 0.56, 0.94, 0.9)), G.gold);
    f(S(O(0.17, 0.48, 0.44), O(0.17, 0.48, 0.18)), G.gold); d(0.1, 0.18, '#fff', 2, 1); } },
  lamp: { a: 0.8, t: G.yellow, d: ({ O, R, PG, U, f, F, d, PL }) => {
    f(U(O(0.5, 0.36, 0.36), PG([[0.28, 0.5], [0.72, 0.5], [0.64, 0.72], [0.36, 0.72]])), G.yellow);
    F(PL([[0.4, 0.66], [0.4, 0.42], [0.46, 0.34], [0.54, 0.42], [0.6, 0.34], [0.6, 0.66]]), G.orange[1]);
    f(R(0.34, 0.7, 0.66, 0.9), G.silver); F(R(0.36, 0.76, 0.64, 0.78), G.silver[2]); F(R(0.36, 0.83, 0.64, 0.85), G.silver[2]); f(R(0.42, 0.88, 0.58, 1), G.dark); d(0.28, 0.2, '#fff', 2, 3); } },
  umbrella: { a: 1.1, t: G.purple, d: ({ E, I, R, O, S, M, PL, f, F , ol }) => {
    f(PL([[0.5, 0.5], [0.5, 0.9], [0.42, 0.98], [0.34, 0.9]], 0.07), G.dark);
    const c = S(I(E(0.5, 0.58, 0.5, 0.56), R(0, 0, 1, 0.58)), ...[0.125, 0.375, 0.625, 0.875].map(x => E(x, 0.62, 0.125, 0.1)));
    const m = f(c, G.purple); F(I(m, M((u) => Math.floor(u * 4) % 2 === 1)), G.pink[1]); ol(m); f(R(0.47, 0, 0.53, 0.06), G.dark); } },
  hat: { a: 1.4, t: G.dark, d: ({ E, R, f, F }) => {
    f(E(0.5, 0.88, 0.5, 0.12), G.dark); f(R(0.24, 0.02, 0.76, 0.86), G.dark); F(R(0.26, 0.62, 0.74, 0.76), G.red[1]); F(R(0.3, 0.08, 0.34, 0.6), G.dark[0]); } },
  shoe: { a: 2.1, t: G.white, d: ({ PG, R, RR, M, f, F, d, I }) => {
    const up = f(PG([[0.02, 0.82], [0.04, 0.22], [0.38, 0.16], [0.5, 0.46], [0.9, 0.56], [1, 0.82]]), G.white);
    F(I(up, M((u, v) => Math.abs(v - (0.72 - u * 0.4)) < 0.06 && u > 0.12 && u < 0.7)), G.red[1]);
    for (let i = 0; i < 3; i++) d(0.26 + i * 0.06, 0.26 + i * 0.08, K, 2, 1);
    f(RR(0, 0.8, 1, 1, 1), G.red); F(R(0.02, 0.88, 0.98, 0.92), '#fff'); } },
  candle: { a: 0.6, t: G.cream, d: ({ R, E, PG, f, F, d, U }) => {
    f(E(0.5, 0.94, 0.48, 0.06), G.gold);
    f(U(R(0.26, 0.36, 0.74, 0.92), E(0.5, 0.36, 0.24, 0.04)), G.cream); F(R(0.6, 0.38, 0.66, 0.56), G.cream[1]);
    F(R(0.48, 0.28, 0.52, 0.36), K);
    f(PG([[0.5, 0], [0.66, 0.2], [0.5, 0.3], [0.34, 0.2]]), G.orange); F(PG([[0.5, 0.1], [0.56, 0.2], [0.5, 0.26], [0.44, 0.2]]), G.yellow[0]); } },
  bell: { a: 1, t: G.gold, d: ({ PG, O, E, U, S, f, F, d }) => {
    f(S(O(0.5, 0.08, 0.1), O(0.5, 0.08, 0.04)), G.gold); f(O(0.5, 0.92, 0.1), G.dark);
    f(U(E(0.5, 0.36, 0.26, 0.22), PG([[0.24, 0.36], [0.76, 0.36], [0.84, 0.7], [0.98, 0.88], [0.02, 0.88], [0.16, 0.7]])), G.gold); d(0.36, 0.3, '#fff', 1, 4); } },
  gift: { a: 1, t: G.blue, d: ({ R, E, f, F }) => {
    for (const s of [-1, 1]) f(E(0.5 + s * 0.16, 0.14, 0.16, 0.12), G.red);
    f(R(0.08, 0.42, 0.92, 1), G.blue); F(R(0.44, 0.42, 0.56, 1), G.red[1]);
    f(R(0, 0.26, 1, 0.44), G.blue); F(R(0.44, 0.28, 0.56, 0.42), G.red[1]); f(R(0.42, 0.06, 0.58, 0.24), G.red); } },
  ring: { a: 1, t: G.gold, d: ({ E, S, PG, f, d }) => {
    f(S(E(0.5, 0.66, 0.42, 0.32), E(0.5, 0.66, 0.24, 0.16)), G.gold);
    f(PG([[0.32, 0.18], [0.42, 0.04], [0.58, 0.04], [0.68, 0.18], [0.5, 0.44]]), G.cyan); d(0.42, 0.1, '#fff', 2, 1); } },
  coin: { a: 1.3, t: G.gold, d: ({ E, R, O, U, f, F, d }) => {
    for (let i = 0; i < 4; i++) f(U(E(0.3, 0.9 - i * 0.14, 0.28, 0.1), R(0.02, 0.9 - i * 0.14 - 0.0, 0.58, 0.9 - i * 0.14 + 0.0)), G.gold);
    f(O(0.72, 0.5, 0.42), G.gold); F(O(0.72, 0.5, 0.3), G.gold[1]); d(0.69, 0.34, G.gold[2], 2, 7); d(0.6, 0.3, '#fff', 1, 3); } },
  map: { a: 1.5, t: G.tan, d: ({ PG, f, F, d, PL }) => {
    const xs = [0, 0.25, 0.5, 0.75, 1];
    for (let i = 0; i < 4; i++) f(PG([[xs[i], i % 2 ? 0.1 : 0], [xs[i + 1], i % 2 ? 0 : 0.1], [xs[i + 1], i % 2 ? 0.9 : 1], [xs[i], i % 2 ? 1 : 0.9]]), i % 2 ? G.tan : G.sand);
    F(PL([[0.12, 0.76], [0.3, 0.5], [0.52, 0.62], [0.7, 0.36]]), G.red[1]); d(0.72, 0.22, G.red[1], 3, 1); d(0.73, 0.18, G.red[1], 1, 3);
    d(0.18, 0.24, G.green[1], 3, 2); d(0.56, 0.78, G.blue[1], 4, 2); } },
  pyramid: { a: 1.6, t: G.sand, d: ({ PG, M, I, f, F , ol }) => {
    const p = f(PG([[0, 1], [0.5, 0], [1, 1]]), G.sand); F(I(p, PG([[0.5, 0], [1, 1], [0.62, 1]])), G.sand[2]);
    F(I(p, M((u, v, x, y) => Math.floor(y) % 4 === 3)), G.sand[2]); ol(p); } },
  compass: { a: 1, t: G.silver, d: ({ O, S, PG, f, F, d }) => {
    f(S(O(0.5, 0.08, 0.09), O(0.5, 0.08, 0.04)), G.gold); f(O(0.5, 0.56, 0.44), G.gold); F(O(0.5, 0.56, 0.34), '#fff');
    F(PG([[0.5, 0.26], [0.58, 0.56], [0.42, 0.56]]), G.red[1]); F(PG([[0.5, 0.86], [0.58, 0.56], [0.42, 0.56]]), G.navy[1]); d(0.5, 0.56, K); } },
  anchor: { a: 0.95, t: G.silver, d: ({ O, S, R, E, I, PG, f, U }) => {
    f(U(S(O(0.5, 0.12, 0.12), O(0.5, 0.12, 0.05)), R(0.4, 0.22, 0.6, 0.94), R(0.18, 0.28, 0.82, 0.4),
      I(S(E(0.5, 0.5, 0.46, 0.46), E(0.5, 0.5, 0.28, 0.3)), R(0, 0.58, 1, 1)),
      PG([[0, 0.56], [0.2, 0.48], [0.2, 0.7]]), PG([[1, 0.56], [0.8, 0.48], [0.8, 0.7]])), G.silver); } },
  hourglass: { a: 0.62, t: G.sand, d: ({ R, PG, I, f, F, U }) => {
    f(R(0.12, 0.08, 0.2, 0.92), G.wood); f(R(0.8, 0.08, 0.88, 0.92), G.wood);
    const g = f(U(PG([[0.2, 0.1], [0.8, 0.1], [0.54, 0.5], [0.8, 0.9], [0.2, 0.9], [0.46, 0.5]])), G.glass);
    F(I(g, R(0, 0.3, 1, 0.5)), G.yellow[1]); F(I(g, PG([[0.2, 0.9], [0.5, 0.66], [0.8, 0.9]])), G.yellow[1]); F(R(0.48, 0.5, 0.52, 0.8), G.yellow[1]);
    f(R(0, 0, 1, 0.1), G.wood); f(R(0, 0.9, 1, 1), G.wood); } },
  thermometer: { a: 0.5, t: G.red, d: ({ RR, O, R, f, F, d }) => {
    f(RR(0.3, 0, 0.7, 0.82, 2), G.white); f(O(0.5, 0.82, 0.18), G.red); F(R(0.42, 0.3, 0.58, 0.82), G.red[1]);
    for (let i = 0; i < 4; i++) d(0.62, 0.12 + i * 0.15, K, 2, 1); } },
  gem: { a: 1.3, t: G.cyan, d: ({ PG, I, R, f, F, LN, d }) => {
    const g = f(PG([[0.2, 0.04], [0.8, 0.04], [1, 0.34], [0.5, 1], [0, 0.34]]), G.cyan);
    F(I(g, PG([[0.2, 0.04], [0.8, 0.04], [0.7, 0.34], [0.3, 0.34]])), G.cyan[0]);
    F(LN(0.3, 0.34, 0.5, 0.96), G.cyan[2]); F(LN(0.7, 0.34, 0.5, 0.96), G.cyan[2]); F(LN(0.02, 0.34, 0.98, 0.34), G.cyan[2]); d(0.34, 0.12, '#fff', 2, 1); } },
  magnet: { a: 1, t: G.red, d: ({ E, S, I, R, U, f }) => {
    f(U(I(S(E(0.5, 0.48, 0.46, 0.48), E(0.5, 0.48, 0.2, 0.22)), R(0, 0, 1, 0.5)), R(0.04, 0.46, 0.3, 0.8), R(0.7, 0.46, 0.96, 0.8)), G.red);
    f(R(0.04, 0.78, 0.3, 1), G.silver); f(R(0.7, 0.78, 0.96, 1), G.silver); } },
  shell: { a: 1.3, t: G.pink, d: ({ E, I, R, PG, LN, f, F, U , ol }) => {
    f(PG([[0.38, 0.8], [0.62, 0.8], [0.58, 1], [0.42, 1]]), ['#ffd8c8', '#f5b0a0', '#b8705a']);
    const s = f(I(E(0.5, 0.86, 0.5, 0.86), R(0, 0, 1, 0.86)), ['#ffd8c8', '#f5b0a0', '#b8705a']);
    for (const x of [0.08, 0.26, 0.5, 0.74, 0.92]) F(I(s, LN(0.5, 0.86, x, 0.06)), '#b8705a'); ol(s); } },
  mailbox: { a: 1.2, t: G.blue, d: ({ R, E, U, f, F, LN }) => {
    f(R(0.4, 0.58, 0.54, 1), G.wood);
    f(LN(0.86, 0.5, 0.86, 0.12, 0.08), G.red); f(R(0.86, 0.1, 1, 0.22), G.red);
    f(U(R(0.02, 0.28, 0.82, 0.62), E(0.42, 0.28, 0.4, 0.22)), G.blue); F(R(0.06, 0.44, 0.2, 0.6), G.cream[0]); } },
  ice: { a: 1.4, t: G.cyan, d: ({ PG, f, d }) => {
    const cube = (x, y, s) => { f(PG([[x, y + s * 0.3], [x + s * 0.3, y], [x + s, y], [x + s * 0.7, y + s * 0.3]]), G.glass);
      f(PG([[x, y + s * 0.3], [x + s * 0.7, y + s * 0.3], [x + s * 0.7, y + s], [x, y + s]]), G.cyan);
      f(PG([[x + s * 0.7, y + s * 0.3], [x + s, y], [x + s, y + s * 0.7], [x + s * 0.7, y + s]]), ['#5fd4f4', '#2a8aa8', '#1a5a70']); d(x + s * 0.12, y + s * 0.45, '#fff', 1, 2); };
    cube(0.02, 0.28, 0.52); cube(0.46, 0.06, 0.52); } },
};


/** Paint a hand-drawn icon on a small slab at the canvas's real resolution. */
export function drawIcon(ctx, icon, W, H, seed = 1) {
  const art = ART[icon] || ART.castle;
  const slabH = 3, maxH = H - slabH, maxW = W - 2;
  let bh = maxH, bw = Math.round(bh * art.a);
  if (bw > maxW) bw = maxW; // squash a little rather than float off the slab
  const b = { x: Math.round((W - bw) / 2), y: 0, w: bw, h: bh };
  const sw = Math.max(Math.round(W * 0.35), Math.min(W - 2, bw + 8)), sx = Math.round((W - sw) / 2);
  ctx.fillStyle = '#3a3f52'; ctx.fillRect(sx, H - slabH, sw, slabH); ctx.fillStyle = '#565c74'; ctx.fillRect(sx, H - slabH, sw, 1);
  const p = painter(W, H, b); let s = seed >>> 0 || 1; const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  art.d(p, rand); p.flush(ctx);
  return b;
}
