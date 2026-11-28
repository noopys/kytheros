import fs from 'fs';
export const Q1 = { q: 'GTA VI, a game about committing crimes in Florida, made more in one day than this year\'s biggest movie grossed in its entire $2.5 billion theatrical run. How many dollars did it make on day one?', unit: '$', icon: 'game', a: 3790000000, src: 'https://www.take2games.com/' };
const bank = JSON.parse(fs.readFileSync('/tmp/kyt-n23q1/worker/questions.json', 'utf8')); const last = bank[bank.length - 1];
export const QS = [Q1, ...last.slice(1, 6)];
