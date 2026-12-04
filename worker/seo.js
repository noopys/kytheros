// Server-rendered SEO routes: /about, /how-to-play, /robots.txt, /sitemap.xml.
// About is folded into How to play; both URLs serve the same page (canonical /how-to-play).
import { CANONICAL as ORIGIN } from './domain.js';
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
const HOW_DESC = 'Kytheros is a free daily number trivia game by Annapurna Games. Six questions a day, each answer a whole number. Get as close as you can without going over and stack the tallest tower.';
const FAQ = [
  ['How does Kytheros scoring work?', 'Each of the six daily questions is scored as your guess divided by the answer, times 100, rounded. Get it exact and you get 150. Go over the real answer and that question scores 0. The best possible day is 900.'],
  ['When does a new puzzle come out?', 'A new set of six questions unlocks every day at midnight Pacific Time. Everyone plays the same questions on the same day.'],
  ['Do I need an account?', 'No. Kytheros is free, needs no sign-up, and works in any modern browser on phone or desktop.'],
  ['Where do the answers come from?', 'Every answer is checked against a published source, which is linked after you guess, along with a fun fact.'],
];
function howToPlay() {
  const body = `<h1>How to play Kytheros</h1><p><strong>Kytheros is a daily number trivia game: closest without going over.</strong> It's a free game by Annapurna Games.</p>
<p>Every day you get six fun, niche questions whose answers are whole numbers. How many people fit in a Boeing 787-10? How many colors of classic M&amp;M's are there? Guess as close as you can without going over, like The Price Is Right.</p>
<a class="play" href="/">Play today's Kytheros</a>
<h2 id="how-to-play">The rules</h2><ul>
<li>Read the question and type a whole number.</li>
<li>Your score is <em>guess ÷ answer × 100</em>.</li>
<li>Go over the answer and that block crumbles for 0.</li>
<li>Get it exact and you get 150.</li>
<li>Each answer drops a block on your tower. Bigger scores make bigger blocks.</li>
<li>After six questions, see your total out of 900 and where you place among today's players.</li></ul>
<h2>FAQ</h2>${FAQ.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join('')}
<div class="card">Also try <a href="https://paxle.kytheros.app/?utm_source=kytheros"><strong>Paxle</strong></a><br>Region guessing game</div>
<div class="card">Also try <a href="https://nudge.kytheros.app/?utm_source=kytheros"><strong>Nudge</strong></a><br>Daily word game</div>
<p class="muted" style="margin-top:36px"><a href="/">Play Kytheros</a> · <a href="/#feedback">Leave feedback</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></p>`;
  const ld = [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }];
  return html(page('How to play Kytheros: the daily closest-without-going-over number game', HOW_DESC, '/how-to-play', body, ld));
}
const html = (s) => new Response(s, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
const text = (s, type) => new Response(s, { headers: { 'content-type': type, 'cache-control': 'public, max-age=3600' } });
export function handleSeo(url) {
  const p = url.pathname;
  if (p === '/about' || p === '/about/' || p === '/how-to-play' || p === '/how-to-play/') return howToPlay();
  if (p === '/robots.txt') return text(`User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /r/\nDisallow: /players\nSitemap: ${ORIGIN}/sitemap.xml\n`, 'text/plain; charset=utf-8');
  if (p === '/google005493f7c8060400.html') return new Response('google-site-verification: google005493f7c8060400.html', { headers: { 'content-type': 'text/html', 'cache-control': 'public, max-age=3600' } });
  if (p === '/sitemap.xml') {
    const today = new Date().toISOString().slice(0, 10);
    return text(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>${ORIGIN}/</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>\n<url><loc>${ORIGIN}/how-to-play</loc><changefreq>monthly</changefreq><priority>0.6</priority></url>\n<url><loc>${ORIGIN}/privacy</loc><changefreq>yearly</changefreq><priority>0.2</priority></url>\n<url><loc>${ORIGIN}/terms</loc><changefreq>yearly</changefreq><priority>0.2</priority></url>\n</urlset>\n`, 'application/xml; charset=utf-8');
  }
  return null;
}
