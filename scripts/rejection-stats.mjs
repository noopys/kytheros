// Reject rate per review batch (a batch = the votes cast on one America/Denver calendar day).
// Sources: review-batches/*.json (written by reflow-bank.mjs --apply or --record) plus the live /api/review (current votes).
// Usage: node scripts/rejection-stats.mjs [--no-live] [--votes file.json] [--record] [--base https://kytheros.app]
//   --record  also saves the live votes into review-batches/ and logs new rejections/ratings in taste-log.md (no bank change).
import { loadReview, allVotes, recordBatch } from './review-lib.mjs';
const a = process.argv.slice(2);
const opt = (n) => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : undefined; };
let live = null;
if (!a.includes('--no-live')) {
  try { live = await loadReview({ votesFile: opt('--votes'), base: opt('--base') }); }
  catch (e) { console.error('(live votes unavailable: ' + e.message + ')'); }
}
if (a.includes('--record') && live) await recordBatch(live.items);
const rows = await allVotes(live);
const by = new Map();
for (const r of rows) { const b = by.get(r.batch) || { y: 0, n: 0, u: 0, st: 0, sn: 0 }; if (r.vote === 'unvoted') b.u++; else if (r.vote === 'no') b.n++; else { b.y++; if (r.stars) { b.st += r.stars; b.sn++; } } by.set(r.batch, b); }
if (!by.size) { console.log('No votes yet.'); process.exit(0); }
const pad = (s, n) => String(s).padStart(n);
console.log('batch (vote day, MT)  reviewed  approved  rejected  reject rate  unvoted  rate incl. unvoted  avg stars');
let Y = 0, N = 0, U = 0, ST = 0, SN = 0, prev = null;
const avg = (t, n) => n ? (t / n).toFixed(1) + ' (' + n + ')' : '-';
const pct = (x, t) => t ? (100 * x / t).toFixed(1) + '%' : '-';
for (const [d, b] of [...by].sort()) {
  const t = b.y + b.n; Y += b.y; N += b.n; U += b.u; ST += b.st; SN += b.sn;
  const trend = prev == null ? '' : (b.n / t < prev ? '  (down)' : b.n / t > prev ? '  (up)' : '  (flat)');
  console.log(`${d}${pad(t, 18)}${pad(b.y, 10)}${pad(b.n, 10)}${pad(pct(b.n, t), 13)}${pad(b.u || '-', 9)}${pad(b.u ? pct(b.n + b.u, t + b.u) : '-', 20)}${pad(avg(b.st, b.sn), 12)}${trend}`);
  prev = b.n / t;
}
console.log(`ALL${pad(Y + N, 25)}${pad(Y, 10)}${pad(N, 10)}${pad(pct(N, Y + N), 13)}${pad(U || '-', 9)}${pad(U ? pct(N + U, Y + N + U) : '-', 20)}${pad(avg(ST, SN), 12)}`);
console.log('(unvoted = on the page when Logan closed the batch, counted as rejected by default; "reject rate" excludes them, "rate incl. unvoted" counts them.)');
