// node scripts/probe.mjs <wiki title or url> <regex> [n]
const [, , src, re, n = 3] = process.argv;
const UA = { 'user-agent': 'KytherosFactCheck/1.0 (e3szdsjy@mail.grokbot.com)' };
const url = src.startsWith('http') ? src : `https://en.wikipedia.org/w/index.php?title=${src}&action=raw`;
let t = await fetch(url, { headers: UA, redirect: 'follow' }).then(r => r.text());
const red = t.match(/^#REDIRECT\s*\[\[([^\]]+)\]\]/i);
if (red) t = await fetch(`https://en.wikipedia.org/w/index.php?title=${encodeURIComponent(red[1].replace(/ /g, '_'))}&action=raw`, { headers: UA }).then(r => r.text());
if (src.startsWith('http')) t = t.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ');
t = t.replace(/\s+/g, ' ');
const m = [...t.matchAll(new RegExp(`.{0,150}(?:${re}).{0,150}`, 'gi'))].slice(0, n);
console.log(`=== ${src} /${re}/ ${m.length ? '' : 'NO MATCH (len ' + t.length + ')'}`); m.forEach(x => console.log('  ' + x[0]));
