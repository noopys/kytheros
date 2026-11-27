// Checks every answer against its source page: the number (in digits or words) must appear
// near the question's keyword. Prints a context snippet for each so a human can eyeball it.
import { DAYS } from './questions.src.mjs';
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
const CACHE = '/tmp/kyth-src'; mkdirSync(CACHE, { recursive: true });
const WORDS = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];
const UA = { 'user-agent': 'KytherosFactCheck/1.0 (daily trivia game; e3szdsjy@mail.grokbot.com)' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function text(url, tries = 4) {
  try { return await text1(url); } catch (e) { if (tries <= 1) throw e; await sleep(3000); return text(url, tries - 1); }
}
async function text1(url) {
  const f = CACHE + '/' + encodeURIComponent(url).slice(0, 200);
  if (existsSync(f)) return readFileSync(f, 'utf8');
  await sleep(700);
  let out = '';
  const m = url.match(/wikipedia\.org\/wiki\/(.+)$/);
  if (m) {
    const t = m[1];
    const raw = await fetch(`https://en.wikipedia.org/w/index.php?title=${t}&action=raw`, { headers: UA, redirect: 'follow' }).then(r => r.text());
    let wt = raw; const red = raw.match(/^#REDIRECT\s*\[\[([^\]]+)\]\]/i);
    if (red) wt = await fetch(`https://en.wikipedia.org/w/index.php?title=${encodeURIComponent(red[1].replace(/ /g,'_'))}&action=raw`, { headers: UA }).then(r => r.text());
    const ex = await fetch(`https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&redirects=1&format=json&titles=${t}`, { headers: UA }).then(r => r.json());
    const pg = Object.values(ex.query.pages)[0];
    out = (pg.extract || '') + '\n\n=====WIKITEXT=====\n' + wt + (red ? '\n[redirect]' : '');
  } else {
    out = (await fetch(url, { headers: UA }).then(r => r.text())).replace(/<[^>]+>/g, ' ');
  }
  writeFileSync(f, out); return out;
}
function numRe(n) {
  const s = String(n); const g = s.replace(/\B(?=(\d{3})+(?!\d))/g, '\u0001');
  const pats = [g.split('\u0001').join('[,\\s\u00a0\u202f.]?')];
  if (n <= 20) pats.push(WORDS[n]);
  return new RegExp(`(?<![\\d.,])(?:${pats.join('|')})(?![\\d])`, 'gi');
}
const only = process.argv[2] ? Number(process.argv[2]) : null;
let ok = 0, bad = [];
for (let d = 0; d < DAYS.length; d++) {
  if (only && only !== d + 1) continue;
  for (let i = 0; i < DAYS[d].length; i++) {
    const Q = DAYS[d][i];
    if (Q.manual) { ok++; console.log(`MAN D${d+1}Q${i+1} ${Q.a}  web search: ${Q.manual}`); continue; }
    let t; try { t = await text(Q.src); } catch (e) { bad.push(`D${d+1}Q${i+1} fetch failed ${e}`); continue; }
    const kw = new RegExp(Q.kw, 'i'); let best = null;
    const re = Q.ev ? new RegExp(Q.ev, 'gi') : numRe(Q.a);
    for (const m of t.replace(/\s+/g, ' ').matchAll(re)) {
      const tt = t.replace(/\s+/g, ' '); const ctx = Q.ev ? tt.slice(Math.max(0, m.index - 160), m.index + m[0].length + 80) : tt.slice(Math.max(0, m.index - 160), m.index + 160).replace(/\s+/g, ' ');
      if (Q.ev || kw.test(ctx)) { best = ctx; break; }
    }
    if (best) { ok++; console.log(`OK  D${d+1}Q${i+1} ${Q.a}  …${best}…`); }
    else { bad.push(`D${d+1}Q${i+1} ${Q.a} not found near /${Q.kw}/ in ${Q.src}`); }
  }
}
console.log(`\n${ok} verified, ${bad.length} need review`); bad.forEach(b => console.log('BAD ' + b));
