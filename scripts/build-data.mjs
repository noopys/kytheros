// Validates the question bank and writes worker/questions.json (answers live only in the Worker bundle).
import { DAYS } from './questions.src.mjs';
import { writeFileSync } from 'node:fs';
const ICONS = new Set(['plane','flag','candy','trophy','moon','castle','ball','bone','music','globe','bolt','medal','fish','film','rocket','mountain','food','atom','game','clock','wave','chess','paw','scroll','star','crown','letter','planet','building','brick','ship','book','dice','bee','bridge','card','target','leaf','cup',
  // Added Nov 2026 (category expansion)
  'tree','forest','flower','bird','cat','horse','whale','butterfly','dinosaur','egg','snake','turtle','penguin','spider','mushroom','cactus','sun','cloud','snow','fire','volcano','rainbow','island','pizza','apple','bread','cheese','cake','chili','corn','train','car','bike','helicopter','balloon','guitar','violin','drum','trumpet','camera','paint','theater','microphone','computer','phone','robot','satellite','battery','radio','telescope','microscope','flask','dna','key','lamp','umbrella','hat','shoe','candle','bell','gift','ring','coin','map','pyramid','compass','anchor','hourglass','thermometer','gem','magnet','shell','mailbox','ice']);
let n = 0;
DAYS.forEach((d, i) => {
  if (d.length !== 6) throw new Error(`day ${i + 1} has ${d.length} questions`);
  d.forEach((q, j) => {
    if (q.blank) throw new Error(`D${i + 1}Q${j + 1} is a blank placeholder from scripts/reflow-bank.mjs: fill it with a verified question before building/deploying`);
    if (!Number.isSafeInteger(q.a) || q.a < 1) throw new Error(`D${i + 1}Q${j + 1} bad answer`);
    if (!ICONS.has(q.icon)) throw new Error(`D${i + 1}Q${j + 1} unknown icon ${q.icon}`);
    if (!/^https:\/\//.test(q.src) || !q.fact || !q.q) throw new Error(`D${i + 1}Q${j + 1} missing fields`);
    n++;
  });
});
const out = DAYS.map(d => d.map(({ q, a, unit, icon, src, fact }) => ({ q, a, unit, icon, src, fact })));
writeFileSync(new URL('../worker/questions.json', import.meta.url), JSON.stringify(out));
console.log(`questions.json: ${DAYS.length} days, ${n} questions`);

// Games carousel embed: https://kytheros.app/carousel.js = the shared row + the <games-carousel> tag (served from public/).
{
  const { readFileSync } = await import('node:fs');
  const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
  writeFileSync(new URL('../public/carousel.js', import.meta.url), '/* Games carousel: https://kytheros.app/carousel */\n' + read('../src/game-carousel.js') + '\n' + read('../src/carousel-embed.js'));
  console.log('public/carousel.js: written');
  // Standard (standard.kytheros.app) imports its own copy of the row from public/standard/.
  writeFileSync(new URL('../public/standard/game-carousel.js', import.meta.url), read('../src/game-carousel.js'));
  console.log('public/standard/game-carousel.js: written');
}
