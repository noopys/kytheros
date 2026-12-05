// /privacy and /terms (added 2026-11-20 for the Daily Dash SMS opt-in and Twilio toll-free verification).
import { CANONICAL as ORIGIN } from './domain.js';
const OPERATOR = 'Annapurna Games';
const CONTACT = 'e3szdsjy@mail.grokbot.com';
const UPDATED = 'November 21, 2026';
const PRIVACY_UPDATED = 'November 30, 2026'; // PostHog session recording added
const page = (title, desc, path, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<meta name="description" content="${desc}"><link rel="canonical" href="${ORIGIN}${path}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Kytheros"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${ORIGIN}${path}"><meta property="og:image" content="${ORIGIN}/og-v2.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${ORIGIN}/og-v2.png">
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<style>body{margin:0;background:#0b1030;color:#e9ecff;font:17px/1.6 system-ui,-apple-system,Segoe UI,sans-serif}
main{max-width:720px;margin:0 auto;padding:32px 20px 60px}h1{color:#f7c531;font-size:28px;letter-spacing:1px}h2{color:#ffd95e;margin-top:30px;font-size:20px}
a{color:#8fd3ff}li{margin:6px 0}.muted{color:#9aa3d6}.box{background:#151b46;border:2px solid #2a3270;border-radius:12px;padding:14px 16px}</style></head>
<body><main>${body}<p class="muted" style="margin-top:36px"><a href="/">Play Kytheros</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></p></main></body></html>`;

const privacy = () => page('Privacy Policy · Kytheros', 'Privacy policy for Kytheros, a daily number trivia game by Annapurna Games.', '/privacy', `<h1>Privacy Policy</h1>
<p class="muted">Kytheros (kytheros.app) is operated by ${OPERATOR}. Last updated ${PRIVACY_UPDATED}.</p>
<h2>What we collect</h2><ul>
<li><b>Game play:</b> your guesses and score for each daily puzzle, linked to a random ID stored in your browser. No account, name, or email is needed to play.</li>
<li>We set a first-party cookie with a random ID to count returning players.</li>
<li><b>Basic analytics:</b> how you arrived (for example a referral link) and a one-way hashed visitor fingerprint. We do not store raw IP addresses.</li>
<li><b>Product analytics:</b> we use PostHog to understand how the game is played (pages viewed, questions answered, scores, shares, and Daily Dash steps), linked to the random cookie ID. PostHog uses your IP address only to estimate your approximate location (country and city) and does not keep it. We also record sessions (page activity, taps, and what you type into the game, but never phone number or email fields) so we can watch how the game is played and fix problems. We never send PostHog your phone number or email. PostHog processes this data on our behalf.</li>
<li><b>Daily Dash (optional):</b> if you enroll, we store your mobile phone number, the display name you choose, the time you opted in, the consent text you agreed to, and your Dash answers.</li>
<li><b>Feedback (optional):</b> if you send feedback, we store your message, the optional email you give if you want a reply, and a one-way hashed visitor fingerprint. We use this only to read and respond to your feedback.</li></ul>
<h2>How we use your phone number</h2>
<p>Only to send you the Kytheros Daily Dash text (at most one recurring question message per day, sent between 9 AM and 9 PM Pacific Time), to reply to HELP or STOP requests, and to confirm a Dash answer came from an enrolled number. We will never use it for marketing of anything else.</p>
<div class="box"><b>We do not sell, rent, or share your phone number or SMS opt-in consent with third parties or affiliates for their marketing or any other purposes.</b> Text messaging originator opt-in data and consent are never shared with any third parties, except the SMS provider that delivers our messages on our behalf (for example Twilio) and only for that purpose.</div>
<h2>What other players see</h2>
<p>Your phone number is never shown publicly. If you win a Daily Dash, your display name and how fast you answered are shown on kytheros.app/dash.</p>
<h2>Opting out and deletion</h2>
<p>Reply <b>STOP</b> to any Daily Dash text to stop all messages immediately. Reply <b>HELP</b> for help. To have your phone number and display name deleted, email <a href="mailto:${CONTACT}">${CONTACT}</a>.</p>
<h2>Retention and security</h2>
<p>Enrollment data is kept while you are enrolled and for a short period after you opt out so we honor your STOP request. Data is stored with our hosting provider (Cloudflare) and access is limited to the operator.</p>
<h2>Children</h2><p>The Daily Dash is not intended for children under 13, and we do not knowingly collect their phone numbers.</p>
<h2>Contact</h2><p>${OPERATOR} · <a href="mailto:${CONTACT}">${CONTACT}</a></p>`);

const terms = () => page('Terms of Service · Kytheros', 'Terms of service for Kytheros, a daily number trivia game by Annapurna Games.', '/terms', `<h1>Terms of Service</h1>
<p class="muted">Kytheros (kytheros.app) is operated by ${OPERATOR}. Last updated ${UPDATED}.</p>
<h2>The game</h2><p>Kytheros is a free daily number trivia game. Play is for fun; scores and rankings have no cash value.</p>
<h2>Daily Dash SMS program</h2><ul>
<li><b>Program:</b> Kytheros Daily Dash. Once a day at a random time between 9 AM and 9 PM Pacific Time we text enrolled players a hard question and a link to kytheros.app/dash. The first enrolled player to answer correctly wins "Kytheros gold," a bragging-rights title shown with their display name. There is no cash or physical prize.</li>
<li><b>How you opt in:</b> by entering your mobile number and display name in the Daily Dash form on kytheros.app and tapping Enroll. Consent is not a condition of any purchase; the game is free.</li>
<li><b>Message frequency:</b> recurring, about 1 message per day.</li>
<li><b>Msg &amp; data rates may apply.</b></li>
<li><b>Opt out:</b> reply <b>STOP</b> to any message to cancel. You will get one confirmation message and no further texts. Reply <b>START</b> to rejoin.</li>
<li><b>Help:</b> reply <b>HELP</b> or email <a href="mailto:${CONTACT}">${CONTACT}</a>.</li>
<li>Carriers are not liable for delayed or undelivered messages. US mobile numbers only.</li></ul>
<h2>Fair play</h2><p>One answer per player per Dash. Searching the web is allowed. We may remove display names that are offensive or impersonate someone, and we may void a win obtained by abusing the system (for example enrolling numbers you don't own).</p>
<h2>Privacy</h2><p>See our <a href="/privacy">Privacy Policy</a>. We never sell or share your phone number.</p>
<h2>Changes and contact</h2><p>We may update these terms; the date above shows the latest version. Questions: ${OPERATOR}, <a href="mailto:${CONTACT}">${CONTACT}</a>.</p>`);

const html = (s) => new Response(s, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
export function handleLegal(url) {
  const p = url.pathname.replace(/\/$/, '');
  if (p === '/privacy') return html(privacy());
  if (p === '/terms') return html(terms());
  return null;
}
