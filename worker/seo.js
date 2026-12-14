// Server-rendered SEO routes: /about, /how-to-play, /robots.txt, /sitemap.xml.
// About is folded into How to play; both URLs serve the same page (canonical /how-to-play).
import { CANONICAL as ORIGIN } from './domain.js';
import { RANGE_POINTS as P } from '../src/range-core.js';
const page = (title, desc, path, body, ld) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<meta name="description" content="${desc}"><link rel="canonical" href="${ORIGIN}${path}">
<meta property="og:title" content="${title}"><meta property="og:description" content="${desc}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Kytheros"><meta property="og:image" content="${ORIGIN}/og-v2.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:url" content="${ORIGIN}${path}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${ORIGIN}/og-v2.png">
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/site.webmanifest"><script src="/kmig.js"></script><script type="application/ld+json">${JSON.stringify(ld)}</script>
<style>body{margin:0;background:#0b1030;color:#e9ecff;font:17px/1.6 system-ui,-apple-system,Segoe UI,sans-serif}
main{max-width:680px;margin:0 auto;padding:32px 20px 60px}h1{color:#f7c531;font-size:30px;letter-spacing:2px}h2{color:#ffd95e;margin-top:32px}
a{color:#8fd3ff}.play{display:inline-block;margin:16px 0;padding:14px 24px;background:#4cc23a;color:#0b1a05;font-weight:800;border-radius:8px;text-decoration:none;box-shadow:0 4px 0 #2a7a1d}
li{margin:6px 0}.card{background:#151b46;border:2px solid #2a3270;border-radius:12px;padding:16px 18px;margin-top:28px}.muted{color:#9aa3d6}</style></head>
<body><main>${body}</main></body></html>`;
const HOW_DESC = 'Kytheros is a free daily number trivia game by Annapurna Games. Six questions a day, each answer a whole number from 1 to 10,000. Pick a range that catches the answer: the tighter it is, the more points.';
const PTS_LINE = `Diamond for one exact number (${P.diamond} points). Otherwise it depends on how wide your range is: Platinum if Max is up to 1.25 times Min (${P.platinum}), Gold up to 2 times (${P.gold}), Silver up to 5 times (${P.silver}), Bronze for anything wider (${P.bronze}). Miss the answer and it is a Bust (${P.bust}). The best possible day is 600.`;
const FAQ = () => [
  ['How does Kytheros scoring work?', `Each of the six daily questions earns a rank if your range catches the answer. ${PTS_LINE}`],
  ['When does a new puzzle come out?', 'A new set of six questions unlocks every day at midnight Pacific Time. Everyone plays the same questions on the same day.'],
  ['Do I need an account?', 'No. Kytheros is free, needs no sign-up, and works in any modern browser on phone or desktop.'],
  ['Where do the answers come from?', 'Every answer is checked against a published source, which is linked after you answer.'],
];
function howToPlay() {
  const faq = FAQ();
  const body = `<h1>How to play Kytheros</h1><p><strong>Kytheros is a daily number trivia game: pick the tightest range that catches the answer.</strong> It's a free game by Annapurna Games.</p>
<p>Every day you get six fun, niche questions whose answers are whole numbers from 1 to 10,000. How many people fit in a Boeing 787-10? How many colors of classic M&amp;M's are there? Drag Min and Max to catch the answer, or go for diamond with one exact number.</p>
<a class="play" href="/">Play today's Kytheros</a>
<h2 id="how-to-play">The rules</h2><ul>
<li>Read the question and set a range with Min and Max. Both ends count.</li>
<li>If the range catches the answer, it earns a rank, out of 100 points:
<ul><li>💎 <strong>Diamond</strong>: one exact number, ${P.diamond}</li><li>💠 <strong>Platinum</strong>: Max up to 1.25 × Min, ${P.platinum}</li><li>🥇 <strong>Gold</strong>: Max up to 2 × Min, ${P.gold}</li><li>🥈 <strong>Silver</strong>: Max up to 5 × Min, ${P.silver}</li><li>🥉 <strong>Bronze</strong>: any wider range, ${P.bronze}</li><li>💥 <strong>Bust</strong>: the answer is outside your range, ${P.bust}</li></ul></li>
<li>Two numbers in a row, like 7 to 8, also count as Platinum.</li>
<li>After six questions, see your total out of 600 and where you place among today's players.</li></ul>
<h2>FAQ</h2>${faq.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join('')}
<div class="card">Also try <a href="https://paxle.kytheros.app/?utm_source=kytheros"><strong>Paxle</strong></a><br>Daily geography game: drop a pin on the globe</div>
<div class="card">Also try <a href="https://standard.kytheros.app/?utm_source=kytheros"><strong>Standard</strong></a><br>Daily averages game</div>
<div class="card">Also try <a href="https://speedometer.kytheros.app/?utm_source=kytheros"><strong>Speedometer</strong></a><br>Daily percent game</div>
<p class="muted" style="margin-top:36px"><a href="/">Play Kytheros</a> · <a href="/#feedback">Leave feedback</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></p>`;
  const ld = [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }];
  return html(page('How to play Kytheros: the daily number range trivia game', HOW_DESC, '/how-to-play', body, ld));
}
const html = (s) => new Response(s, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
const text = (s, type) => new Response(s, { headers: { 'content-type': type, 'cache-control': 'public, max-age=3600' } });
export function handleSeo(url) {
  const p = url.pathname;
  if (p === '/about' || p === '/about/' || p === '/how-to-play' || p === '/how-to-play/') return howToPlay();
  if (p === '/robots.txt') return text(`User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /r/\nDisallow: /players\nSitemap: ${ORIGIN}/sitemap.xml\n`, 'text/plain; charset=utf-8');
  if (p === '/google005493f7c8060400.html') return new Response('google-site-verification: google005493f7c8060400.html', { headers: { 'content-type': 'text/html', 'cache-control': 'public, max-age=3600' } });
  if (p === '/googlec9a5383b681ae95e.html') return new Response('google-site-verification: googlec9a5383b681ae95e.html', { headers: { 'content-type': 'text/html', 'cache-control': 'public, max-age=3600' } });
  if (p === '/sitemap.xml') {
    const today = new Date().toISOString().slice(0, 10);
    return text(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>${ORIGIN}/</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>\n<url><loc>${ORIGIN}/how-to-play</loc><changefreq>monthly</changefreq><priority>0.6</priority></url>\n<url><loc>${ORIGIN}/privacy</loc><changefreq>yearly</changefreq><priority>0.2</priority></url>\n<url><loc>${ORIGIN}/terms</loc><changefreq>yearly</changefreq><priority>0.2</priority></url>\n</urlset>\n`, 'application/xml; charset=utf-8');
  }
  return null;
}
