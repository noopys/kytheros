// Reflow the question bank after a review round: drop Rejected questions, move the rest up, leave blanks at the back.
//
//   node scripts/reflow-bank.mjs                 dry run (default): prints the plan, writes nothing
//   node scripts/reflow-bank.mjs --apply         back up + rewrite scripts/questions.src.mjs, rebuild worker/questions.json,
//                                                 record the votes (review-batches/, taste-rules.md)
// Options:
//   --votes file.json   votes from a saved GET /api/review response instead of the live API
//   --base URL          API base (default https://kytheros.app); key from env SOURCES_KEY or wrangler.jsonc, never printed
//   --fill file.json    array of new question objects (q,a,unit,icon,src,kw,fact[,ev,manual]) that fill the blank back slots, in order
//   --allow-gaps        let --apply write a bank that still has blank slots (build then refuses until they are filled; see below)
//   --include-q1        also reflow evergreen stand-in Q1s (see "Q1 handling"); default: Q1 slots never move
//   --from-day N        raise the first reflowed day (never lower than today+2)
//   --unvoted-reject    treat every reviewable question with no vote as REJECTED (Logan, Nov 25: "anything without an approve or reject
//                       counts as a reject for this batch"). Unvoted Q1 stand-ins are NOT blanked (Q1 stays pinned): they are listed as flagged.
//                       Logged as UNVOTED (no reason): counted in the reject rate "with unvoted" but not used to learn taste rules.
//   --allow-stale       let --apply run although the live bank text differs from the local source (see WARNING in the output)
//
// Scope: only Days >= max(18, today+2) are touched. Today, tomorrow (animations may exist) and all past days stay byte-identical (checked).
//
// Q1 handling: Q1 of each day is the current-events slot that Game bot's 8 AM routine writes for the next day, so Q1 stays on its
// day. Reflow moves only Q2-Q6 (5 slots per day). The bank's future Q1s (Days 18-30) are evergreen stand-ins that Game bot
// replaces; they are left in place. A *rejected* stand-in Q1 is not removed by shifting (that would break the day); its slot becomes
// a blank to fill (new evergreen, or Game bot's current-events question). With --include-q1, evergreen stand-in Q1s join the
// pool and all 6 slots of that day reflow; a Q1 that current-events-log.md lists as a "Target: Day N" (or --ce-days 18,19)
// is current-events and stays fixed regardless.
//
// Blank slots: --apply refuses to write a short bank unless --fill covers every gap (or --allow-gaps). Blanks are written as
// `{ blank: true, ... }` lines; scripts/build-data.mjs throws on them, so a short day can never be built or deployed.
import { readFile, writeFile, copyFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { root, loadReview, recordBatch, mtDate } from './review-lib.mjs';
import { puzzleNumber } from '../src/core.js';

const a = process.argv.slice(2);
const flag = (n) => a.includes(n);
const opt = (n) => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : undefined; };
const APPLY = flag('--apply');
const UR = flag('--unvoted-reject');
const today = puzzleNumber();
const FIRST = Math.max(18, today + 2, Number(opt('--from-day')) || 0);

const srcPath = join(root, 'scripts', 'questions.src.mjs');
const srcText = await readFile(srcPath, 'utf8');
const lines = srcText.split('\n');
const W = (t) => 'https://en.wikipedia.org/wiki/' + t; // used by eval of entry lines
const evalEntry = (l) => { const body = l.trim().replace(/,$/, ''); return new Function('W', `return (${body});`)(W); };

// --- parse day blocks: "// Day N", "[", six "{ ... }," lines, "],"
const days = []; // {day, idx:[line numbers of entries]}
for (let i = 0; i < lines.length; i++) {
  const m = lines[i].match(/^\/\/ Day (\d+)\b/);
  if (!m) continue;
  const day = +m[1]; const idx = [];
  let j = i + 1;
  if (lines[j].trim() !== '[') throw new Error(`Day ${day}: expected "[" after the day comment`);
  for (j++; !/^\]/.test(lines[j]); j++) { if (lines[j].trim().startsWith('{')) idx.push(j); }
  if (idx.length !== 6) throw new Error(`Day ${day} has ${idx.length} entry lines, expected 6 (one question per line)`);
  days[day - 1] = { day, idx, qs: idx.map(k => evalEntry(lines[k])) };
}
const lastDay = days.length;
if (lastDay < FIRST) { console.log(`Nothing to reflow: bank ends at Day ${lastDay}, first reflow day is ${FIRST}.`); process.exit(0); }

// --- votes
const review = await loadReview({ votesFile: opt('--votes'), base: opt('--base') });
const vote = new Map(); // qid -> item
for (const it of review.items) if (it.day != null) vote.set(it.qid, it);

// --- current-events Q1 days from the log
const log = await readFile(join(root, 'current-events-log.md'), 'utf8').catch(() => '');
const ceDays = new Set((opt('--ce-days') || '').split(',').filter(Boolean).map(Number));
for (const m of log.matchAll(/\*\*Target:\*\*\s*Day (\d+)/g)) ceDays.add(+m[1]);

// --- live text vs local source: a vote only applies to the exact text it was cast on
const stale = [];
for (let d = FIRST; d <= lastDay; d++) days[d - 1].qs.forEach((q, i) => {
  const it = vote.get(`${d}.${i + 1}`);
  if (it && it.question !== q.q) { stale.push(`${d}.${i + 1}`); vote.delete(`${d}.${i + 1}`); }
});
if (stale.length) {
  console.log(`WARNING: the live bank differs from scripts/questions.src.mjs at ${stale.length} slot(s): ${stale.join(', ')}.`);
  console.log('  Local edits not deployed yet (or production ahead of the repo). Votes cast on the live text are ignored for those slots (treated as unreviewed).');
  if (APPLY && !flag('--allow-stale')) { console.log('  Refusing to --apply while the sources differ; deploy/reconcile first or pass --allow-stale.\n'); process.exitCode = 2; }
}

// --- plan
const includeQ1 = flag('--include-q1');
const slots = []; // {day, slot(0-5)} that take part in the pool, in order
const fixedQ1 = [];
for (let d = FIRST; d <= lastDay; d++) {
  const poolQ1 = includeQ1 && !ceDays.has(d);
  for (let s = 0; s < 6; s++) {
    if (s === 0 && !poolQ1) { fixedQ1.push(d); continue; }
    slots.push({ day: d, s });
  }
}
const rejected = [], kept = [], blankQ1 = [], unvotedItems = [], flaggedQ1 = [];
let unreviewed = 0;
for (const sl of slots) {
  const line = lines[days[sl.day - 1].idx[sl.s]];
  const it = vote.get(`${sl.day}.${sl.s + 1}`);
  if (it?.vote === 'no') rejected.push({ ...sl, line, q: days[sl.day - 1].qs[sl.s], reason: it.reason || '' });
  else if (UR && !it?.vote) { rejected.push({ ...sl, line, q: days[sl.day - 1].qs[sl.s], reason: '', unvoted: true }); unvotedItems.push(it || { qid: `${sl.day}.${sl.s + 1}`, day: sl.day, n: sl.s + 1, question: days[sl.day - 1].qs[sl.s].q, answer: String(days[sl.day - 1].qs[sl.s].a), unit: days[sl.day - 1].qs[sl.s].unit }); }
  else { kept.push({ ...sl, line }); if (!it?.vote) unreviewed++; }
}
const rejectedQ1 = [];
for (const d of fixedQ1) {
  const it = vote.get(`${d}.1`);
  if (it?.vote === 'no') { rejectedQ1.push({ day: d, q: days[d - 1].qs[0], reason: it.reason || '' }); blankQ1.push(d); }
  else if (UR && !it?.vote) flaggedQ1.push({ day: d, q: days[d - 1].qs[0] });
}

// --- optional fill
let fills = [];
if (opt('--fill')) {
  fills = JSON.parse(await readFile(opt('--fill'), 'utf8'));
  if (!Array.isArray(fills)) throw new Error('--fill must be a JSON array');
}
const ser = (o) => ' { ' + ['q', 'a', 'unit', 'icon', 'src', 'src2', 'kw', 'ev', 'manual', 'fact'].filter(k => o[k] !== undefined).map(k => `${k}: ${JSON.stringify(o[k])}`).join(', ') + ' },';
const BLANK = ' { blank: true, q: "", a: 0, unit: "", icon: "star", src: "", fact: "" }, // BLANK: fill with a verified question (scripts/reflow-bank.mjs)';
const newLine = new Map(); // `${day}.${s}` -> line
let ki = 0, fi = 0, blanks = 0;
for (const sl of slots) {
  let l;
  if (ki < kept.length) l = kept[ki++].line;
  else if (fi < fills.length) l = ser(fills[fi++]);
  else { l = BLANK; blanks++; }
  newLine.set(`${sl.day}.${sl.s}`, l);
}
for (const d of blankQ1) { // rejected fixed Q1: blank it (or fill)
  if (fi < fills.length) newLine.set(`${d}.0`, ser(fills[fi++])); else { newLine.set(`${d}.0`, BLANK); blanks++; }
}
const spare = fills.length - fi;

// --- report
const short = (s, n = 70) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
console.log(`${APPLY ? 'APPLY' : 'DRY RUN'}  today=Day ${today}, reflow Days ${FIRST}-${lastDay}, ${includeQ1 ? 'evergreen Q1s pooled' : 'Q1 slots fixed'}`);
console.log(`Votes: ${review.items.filter(i => i.day != null && i.day >= FIRST && i.vote).length} cast on ${review.items.filter(i => i.day != null && i.day >= FIRST).length} questions; ${unreviewed} pooled questions unreviewed (kept in place).`);
console.log(`\nREJECTED (${rejected.length + rejectedQ1.length}):`);
for (const r of rejected) console.log(`  ${r.day}.${r.s + 1}  ${short(r.q.q)}${r.unvoted ? '  — (unvoted)' : r.reason ? '  — ' + short(r.reason, 80) : ''}`);
for (const r of rejectedQ1) console.log(`  ${r.day}.1  [Q1 stays in slot, blanked] ${short(r.q.q)}${r.reason ? '  — ' + short(r.reason, 80) : ''}`);
if (flaggedQ1.length) { console.log(`\nUNVOTED Q1 stand-ins (flagged, kept pinned; Game bot replaces Q1 daily; ${flaggedQ1.length}):`); for (const f of flaggedQ1) console.log(`  ${f.day}.1  ${short(f.q.q)}`); }
console.log(`\nNEW LAYOUT (Q1 fixed${includeQ1 ? ' except pooled' : ''}; * = moved, BLANK = needs a question):`);
const old = new Map(); for (const sl of slots) old.set(lines[days[sl.day - 1].idx[sl.s]], `${sl.day}.${sl.s + 1}`);
let moved = 0;
for (let d = FIRST; d <= lastDay; d++) {
  const cells = [];
  for (let s = 0; s < 6; s++) {
    const nl = newLine.get(`${d}.${s}`);
    if (nl === undefined) { cells.push(`Q1 ${short(days[d - 1].qs[0].q, 34)}`); continue; }
    if (nl === BLANK) { cells.push(`Q${s + 1} BLANK`); continue; }
    const from = old.get(nl); const mv = from && from !== `${d}.${s + 1}`; if (mv) moved++;
    const o = nl === lines[days[d - 1].idx[s]] ? days[d - 1].qs[s] : (() => { try { return evalEntry(nl); } catch { return { q: '?' }; } })();
    cells.push(`Q${s + 1}${mv ? '*' : ''} ${short(o.q, 34)}`);
  }
  console.log(`  Day ${d}: ${cells.join(' | ')}`);
}
console.log(`\n${moved} question(s) moved; ${blanks} blank slot(s) at the back${blanks ? ' → replacements needed: ' + blanks : ''}${spare > 0 ? `; ${spare} unused --fill entries` : ''}.`);
if (blanks) {
  const bd = [...new Set([...newLine].filter(([, l]) => l === BLANK).map(([k]) => +k.split('.')[0]))].sort((x, y) => x - y);
  console.log(`Short days (do NOT deploy until filled): ${bd.join(', ')}`);
}

// --- never touch earlier days: prove it
const out = [...lines];
for (const [k, l] of newLine) { const [d, s] = k.split('.').map(Number); out[days[d - 1].idx[s]] = l; }
for (let d = 1; d < FIRST && d <= lastDay; d++) for (const k of days[d - 1].idx) if (out[k] !== lines[k]) throw new Error(`BUG: would change Day ${d}`);

if (process.exitCode === 2) process.exit(2);
if (!APPLY) { console.log('\nDry run only. Re-run with --apply to write (backup is made first).'); process.exit(0); }

if (blanks && !flag('--allow-gaps')) {
  console.log(`\nRefusing to apply: ${blanks} blank slot(s) remain. Provide --fill <file.json> with ${blanks} verified question(s), or pass --allow-gaps to write the blanks (the build will then refuse until they are filled).`);
  process.exit(3);
}
await mkdir(join(root, '.deploy'), { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const bak = join(root, '.deploy', `questions.src.before-reflow-${stamp}.mjs`);
await copyFile(srcPath, bak);
await recordBatch(review.items, { unvoted: unvotedItems });
await writeFile(srcPath, out.join('\n'));
console.log(`\nBacked up to .deploy/${bak.split('/').pop()}; wrote scripts/questions.src.mjs.`);
if (blanks) console.log('Bank has blanks, so `npm run build` will refuse. Fill them (current-events-howto.md format, `node scripts/verify-questions.mjs N`), then build and deploy.');
else {
  execFileSync('node', ['scripts/build-data.mjs'], { cwd: root, stdio: 'inherit' });
  console.log('worker/questions.json rebuilt. Next: verify Days ' + FIRST + '+, `npm run build`, deploy per scripts/deploy-notes.md; then refresh daily-sets for tomorrow-and-later days (node scripts/write-daily-set.mjs).');
}
