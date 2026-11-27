// Gate for new question candidates: flags mechanical problems, then prints taste-rules.md so each candidate can be checked by eye.
//   node scripts/check-candidates.mjs candidates.json [--quiet]      (array of question objects: q, a, unit, icon, src, fact, ...)
// Mechanical checks (FAIL = must fix, WARN = look at it): length (27 words / 146 chars for q and fact), answer is a safe integer >= 1 and
// 1-4 digits (otherwise it needs a scaled unit), vague wording ("about", "roughly", "more than"...), year-guess questions, duplicate
// answer+unit, near-duplicate wording or same source against the bank (scripts/questions.src.mjs) and the other candidates, topic words
// already in current-events-log.md. It cannot judge "fun", "too easy" or "niche": those are the written gate in taste-rules.md.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { root } from './review-lib.mjs';
import { DAYS } from './questions.src.mjs';

const file = process.argv[2];
if (!file) { console.error('usage: node scripts/check-candidates.mjs candidates.json [--quiet]'); process.exit(2); }
const cands = JSON.parse(await readFile(file, 'utf8'));
const log = (await readFile(join(root, 'current-events-log.md'), 'utf8').catch(() => '')).toLowerCase();
const STOP = new Set('the a an of in on at to for and or is are was were how many much what which did does do has have had by from with that this its it as be been into than then their his her per each year years'.split(' '));
const words = (s) => String(s).toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean);
const content = (s) => new Set(words(s).filter(w => !STOP.has(w) && w.length > 2));
const jacc = (a, b) => { let i = 0; for (const x of a) if (b.has(x)) i++; return i / (a.size + b.size - i || 1); };
const bank = []; DAYS.forEach((d, i) => d.forEach((q, j) => { if (!q.blank) bank.push({ id: `${i + 1}.${j + 1}`, q }); }));
const VAGUE = /\b(about|roughly|approximately|around \\d|nearly|almost|more than|at least|over \d|up to|estimated)\b/i;
let fails = 0, warns = 0;
cands.forEach((c, i) => {
  const f = [], w = [];
  const qw = words(c.q).length, fw = words(c.fact || '').length;
  if (qw > 27 || c.q.length > 146) f.push(`question too long (${qw} words, ${c.q.length} chars; max ~27 / 146)`);
  if (fw > 27 || (c.fact || '').length > 146) f.push(`fact too long (${fw} words, ${(c.fact || '').length} chars)`);
  if (!Number.isSafeInteger(c.a) || c.a < 1) f.push('answer must be a whole number >= 1');
  else if (String(c.a).length > 4) f.push(`answer has ${String(c.a).length} digits: use a scaled unit (thousand/million/billion) and "to the nearest …"`);
  if (/\bnearest (thousand|million|billion|hundred)/i.test(c.q) && !/(thousand|million|billion|hundred)/i.test(c.unit || '')) f.push('question says "to the nearest …" but the unit is not scaled');
  if (VAGUE.test(c.q)) f.push(`vague wording in question: "${c.q.match(VAGUE)[0]}"`);
  if (/\b(what|which) year\b|\bin what year\b|\bwhen was\b/i.test(c.q)) w.push('year-guess question (rules: only a famous anchor year, prefer years-between)');
  if (!/^https:\/\//.test(c.src || '')) f.push('src must be an https URL');
  if (!c.src2) w.push('no src2 (second source) recorded');
  if (!c.fact) f.push('missing fact');
  const cs = content(c.q);
  for (const b of bank) {
    if (b.q.q === c.q) continue; // candidate already applied to the bank
    if (b.q.a === c.a && (b.q.unit || '') === (c.unit || '') && c.a > 20) w.push(`same answer+unit as bank ${b.id} ("${b.q.q.slice(0, 50)}")`);
    const j = jacc(cs, content(b.q.q));
    if (j >= 0.4) f.push(`near-duplicate wording of bank ${b.id} (${Math.round(j * 100)}%): "${b.q.q.slice(0, 60)}"`);
    if (c.src && b.q.src === c.src) w.push(`same source URL as bank ${b.id}`);
  }
  cands.forEach((o, k) => { if (k < i && jacc(cs, content(o.q)) >= 0.4) f.push(`near-duplicate of candidate #${k + 1}`); if (k < i && o.a === c.a && o.unit === c.unit && c.a > 20) w.push(`same answer+unit as candidate #${k + 1}`); });
  // proper nouns (capitalised words that are not the first word) already in current-events-log.md = possible repeat of a past story
  const proper = [...new Set((c.q.match(/(?<![.?!]\s)(?<!^)\b[A-Z][a-z]{3,}/g) || []))].filter(x => log.includes(x.toLowerCase()));
  if (proper.length >= 2) w.push(`names already in current-events-log.md: ${proper.slice(0, 5).join(', ')}`);
  fails += f.length; warns += w.length;
  console.log(`#${i + 1} ${f.length ? 'FAIL' : w.length ? 'WARN' : 'PASS'}  ${c.q.slice(0, 90)} → ${c.a} ${c.unit || ''}`);
  f.forEach(x => console.log('     FAIL: ' + x)); w.forEach(x => console.log('     warn: ' + x));
});
console.log(`\n${cands.length} candidate(s): ${fails} failure(s), ${warns} warning(s).`);
if (!process.argv.includes('--quiet')) {
  const rules = await readFile(join(root, 'taste-rules.md'), 'utf8');
  console.log('\n=== taste-rules.md (written gate: for each candidate list the rules it might violate; reject or rewrite any that fail) ===\n');
  console.log(rules.split('\n').filter(l => /^\d+\. |^## /.test(l)).join('\n'));
}
process.exit(fails ? 1 : 0);
