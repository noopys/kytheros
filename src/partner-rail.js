// relaydle partner rail (API mode): we draw the cards ourselves so they match Kytheros.
// Rules from relaydle: link to game.href exactly, rel="sponsored nofollow". Loaded only once the results are on screen.
// Impression: one beacon per page view, sent only when the partner cards are actually on screen, and only on kytheros.app.
const RAIL_API = 'https://relaydle.com/v1/games?site=kytheros&placement=win_card&mode=api&n=6&path=/results';
const RAIL_IMPRESSION = 'https://relaydle.com/v1/impression';
const LIVE_HOST = location.hostname === 'kytheros.app' || location.hostname === 'www.kytheros.app';
let loaded = false, impressed = false;

export function loadPartnerRail() {
  const rail = document.getElementById('prail');
  if (!rail || loaded) return;
  loaded = true;
  fetch(RAIL_API, { credentials: 'omit', cache: 'no-store' }) // fresh slate each page view
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      const games = (data && Array.isArray(data.games) ? data.games : []).filter((g) => g && g.href && g.name);
      if (!games.length) return hide();
      rail.innerHTML = games.map(cardHtml).join('');
      const sec = document.getElementById('partners');
      if (sec) sec.hidden = false;
      const credit = document.getElementById('rdcredit'); if (credit) credit.hidden = false;
      watchImpression(rail, games, data.offset);
    })
    .catch(hide);
}

function hide() {
  for (const id of ['partners', 'rdcredit']) { const el = document.getElementById(id); if (el) el.hidden = true; }
}

function watchImpression(rail, games, offset) {
  if (!LIVE_HOST || impressed) return; // never from localhost or dev builds
  const send = () => {
    if (impressed) return;
    impressed = true;
    const body = { site: 'kytheros', placement: 'win_card', path: '/results', mode: 'api', slots: games.map((g) => g.id) };
    if (offset != null) body.offset = offset;
    try {
      const json = JSON.stringify(body);
      if (typeof navigator.sendBeacon === 'function' && navigator.sendBeacon(RAIL_IMPRESSION, new Blob([json], { type: 'text/plain' }))) return;
      fetch(RAIL_IMPRESSION, { method: 'POST', body: json, headers: { 'content-type': 'text/plain' }, keepalive: true, credentials: 'omit' }).catch(() => {});
    } catch {}
  };
  if (typeof IntersectionObserver !== 'function') { send(); return; }
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting && e.intersectionRatio >= 0.5)) return;
    io.disconnect();
    send();
  }, { threshold: 0.5 });
  io.observe(rail);
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function cardHtml(g) {
  // Games without art get a quiet tile in their own relaydle background color, with a small pixel "play" mark.
  const art = g.artUrl ? `<img class="pcard-art" src="${esc(g.artUrl)}" alt="" loading="lazy" decoding="async">`
    : `<span class="pcard-art pcard-noart" aria-hidden="true"${g.background ? ` style="background:${esc(g.background)}"` : ''}><svg viewBox="0 0 16 16" width="34" height="34" shape-rendering="crispEdges"><path d="M4 2h2v2h2v2h2v1h2v2h-2v1H8v2H6v2H4z" fill="#ffd23f"/></svg></span>`;
  return `<a class="pcard" role="listitem" title="${esc(g.tagline || g.name)}" href="${esc(g.href)}" target="_blank" rel="sponsored nofollow noopener" data-relaydle-id="${esc(g.id)}">
    ${art}
    <span class="pcard-txt"><b>${esc(g.name)}</b></span>
  </a>`;
}
