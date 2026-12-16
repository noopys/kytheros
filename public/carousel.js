/* Games carousel: https://kytheros.app/carousel */
/* Game carousel: the "more games" row at the bottom of Kytheros, Paxle, Speedometer and Standard.
 *
 * ONE FILE, FOUR GAMES. The canonical copy is noopys/kytheros src/game-carousel.js. Paxle (site/) and Speedometer (web/) keep a
 * byte-identical copy, and Standard's (public/standard/) is written by scripts/build-data.mjs; edit the list here, then run
 * kytheros scripts/sync-game-carousel.sh.
 *
 * Works as a classic <script> (Paxle) or as a side-effect ES import (Kytheros, Speedometer, Standard). Defines
 * globalThis.GameCarousel = { GAMES, ART, mount }. No auto-scroll: the player swipes (touch) or uses the arrows (mouse).
 *
 *   GameCarousel.mount(el, { self: 'kytheros', heading: 'More daily games', newTab: false, onPick: (id) => {} })
 *
 * Order: our own games first (minus the one you are on), then outside games. Each game styles the row with --gc-* CSS
 * variables (see the CSS below for the list); nothing else needs touching.
 */
(function () {
  if (globalThis.GameCarousel) return;

  // Our games first, then outside games. own: true adds ?utm_source=<self>; outside games always open in a new tab.
  const GAMES = [
    { id: 'kytheros', name: 'Kytheros', kicker: 'Daily number trivia', url: 'https://kytheros.app/', own: true, preview: true },
    { id: 'paxle', name: 'Paxle', kicker: 'Drop a pin on the globe', url: 'https://paxle.kytheros.app/', own: true, preview: true },
    { id: 'speedometer', name: 'Speedometer', kicker: 'Daily percent game', url: 'https://speedometer.kytheros.app/', own: true, preview: true },
    { id: 'standard', name: 'Standard', kicker: 'Daily averages game', url: 'https://standard.kytheros.app/', own: true, preview: true },
    { id: 'ladder', name: 'Ladder', kicker: 'Name them in order', url: 'https://ladder.kytheros.app/', own: true, preview: true },
  ];

  // Drawn cover art: shows at once, and stays if a game's preview picture (from kytheros.app/carousel/img/) can't load. 160x120 viewBox, cropped to the tile.
  const SVG = (body, bg, crisp) => `<svg viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"${crisp ? ' shape-rendering="crispEdges"' : ''}><rect width="160" height="120" fill="${bg}"/>${body}</svg>`;
  const ART = {
    // Kytheros: the tier stack from its favicon on the night sky.
    kytheros: SVG(
      '<g fill="#fff"><rect x="18" y="16" width="2" height="2"/><rect x="132" y="24" width="2" height="2" opacity=".7"/><rect x="140" y="88" width="2" height="2" opacity=".5"/><rect x="24" y="92" width="2" height="2" opacity=".6"/><rect x="110" y="10" width="2" height="2" opacity=".5"/><rect x="44" y="40" width="2" height="2" opacity=".4"/></g>'
      + '<g transform="translate(40 20) scale(5)"><rect x="3" y="11" width="10" height="3" fill="#62687d"/><rect x="4" y="8" width="8" height="3" fill="#e0a92a"/><rect x="5" y="5" width="6" height="3" fill="#3fbf4a"/><rect x="6" y="2" width="4" height="3" fill="#8a63f0"/></g>'
      + '<rect x="34" y="92" width="92" height="3" fill="#4b5bd6"/>', '#0b1030', true),
    // Paxle: a pin and its flag on a brass-rimmed globe.
    paxle: SVG(
      '<circle cx="80" cy="66" r="42" fill="#1d4d57" stroke="#c9962e" stroke-width="4"/>'
      + '<path d="M58 46h14v6h8v10h-6v8h-10v-8h-8v-6h2z M88 58h16v8h6v14h-10v6h-8v-12h-4z M66 86h10v8h-10z" fill="#b8763c"/>'
      + '<rect x="83" y="20" width="3" height="40" fill="#2a2216"/><path d="M86 20h18v4h-4v4h4v4h-18z" fill="#e0a92a"/>'
      + '<rect x="78" y="56" width="10" height="10" rx="5" fill="#5fd38a" stroke="#14301f" stroke-width="2"/>', '#241a10'),
    // Speedometer: the dial with its brick-red needle.
    speedometer: SVG(
      '<path d="M26 92a54 54 0 0 1 108 0" fill="#f4f3ee" stroke="#3a3a37" stroke-width="7"/>'
      + '<g stroke="#3a3a37" stroke-width="2.5" stroke-linecap="round"><path d="M80 44v8"/><path d="M42 58l6 5"/><path d="M118 58l-6 5"/><path d="M33 80l8 2"/><path d="M127 80l-8 2"/><path d="M58 47l3 7"/><path d="M102 47l-3 7"/></g>'
      + '<path d="M80 92L106 58" stroke="#9a3d31" stroke-width="4" stroke-linecap="round"/><circle cx="80" cy="92" r="7" fill="#3a3a37"/>'
      + '<rect x="18" y="96" width="124" height="3" rx="1.5" fill="#d3d2ca"/>', '#e9e8e2'),
    // Standard: the crowd's bell curve on graph paper, with the answer line in tomato.
    standard: SVG(
      '<g stroke="#e4dccb" stroke-width="1"><path d="M0 20h160M0 40h160M0 60h160M0 80h160M0 100h160M20 0v120M40 0v120M60 0v120M80 0v120M100 0v120M120 0v120M140 0v120"/></g>'
      + '<path d="M16 96C46 96 54 34 80 34S114 96 144 96Z" fill="#f2c14e" fill-opacity=".75" stroke="#1d2433" stroke-width="3" stroke-linejoin="round"/>'
      + '<path d="M14 97h132" stroke="#1d2433" stroke-width="3" stroke-linecap="round"/>'
      + '<path d="M94 24v73" stroke="#e0563b" stroke-width="5" stroke-linecap="round"/><path d="M66 30v67" stroke="#2f5bea" stroke-width="3" stroke-dasharray="5 4" stroke-linecap="round"/>', '#f6f1e6'),
    // Ladder: descending clay terraces in a tiny landscape.
    ladder: SVG(
      '<ellipse cx="81" cy="90" rx="60" ry="16" fill="#d9c9a9"/>'
      + '<path d="M22 71V55l30 15v16zM52 86V70l32-16v16z" fill="#a96f55"/><path d="M22 55l32-16 30 15-32 16z" fill="#8f9d6e"/>'
      + '<path d="M55 81V68l24 12v13zM79 93V80l26-13v13z" fill="#b37c5c"/><path d="M55 68l26-13 24 12-26 13z" fill="#a2a978"/>'
      + '<path d="M82 90V80l20 10v10zM102 100V90l21-10v10z" fill="#be8a67"/><path d="M82 80l21-10 20 10-21 10z" fill="#b3b584"/>'
      + '<path d="M39 50h3V36h-3zM53 57h3V44h-3z" fill="#704e3d"/><path d="M33 42l7-15 8 15zM49 50l6-13 6 13z" fill="#59745c"/>'
      + '<path d="M109 50l19-10v10l9-5" fill="none" stroke="#bb6e46" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>', '#f4e9cf'),
    // Contexto: guesses ranked by how close they are (generic bars, not their logo).
    contexto: SVG(
      '<g font-family="ui-sans-serif, -apple-system, Segoe UI, Arial, sans-serif" font-size="11" font-weight="700">'
      + '<rect x="22" y="26" width="116" height="18" rx="5" fill="#2b3a4a"/><rect x="22" y="26" width="116" height="18" rx="5" fill="#26b36b"/><text x="30" y="39" fill="#fff">ocean</text><text x="130" y="39" fill="#fff" text-anchor="end">4</text>'
      + '<rect x="22" y="51" width="116" height="18" rx="5" fill="#2b3a4a"/><rect x="22" y="51" width="70" height="18" rx="5" fill="#e8a93a"/><text x="30" y="64" fill="#fff">river</text><text x="130" y="64" fill="#c9d3de" text-anchor="end">212</text>'
      + '<rect x="22" y="76" width="116" height="18" rx="5" fill="#2b3a4a"/><rect x="22" y="76" width="30" height="18" rx="5" fill="#e0574f"/><text x="30" y="89" fill="#fff">piano</text><text x="130" y="89" fill="#c9d3de" text-anchor="end">3,870</text></g>', '#17212b'),
    // Kabloom: a burst (generic, not their logo).
    kabloom: SVG(
      '<path d="M80 14l10 24 24-12-8 26 28 4-24 16 18 20-28-4-4 28-16-22-16 22-4-28-28 4 18-20-24-16 28-4-8-26 24 12z" fill="#ff8a2b"/>'
      + '<path d="M80 34l7 16 16-8-5 17 18 3-16 10 12 13-18-3-3 18-11-14-11 14-3-18-18 3 12-13-16-10 18-3-5-17 16 8z" fill="#ffd23f"/>'
      + '<text x="80" y="82" text-anchor="middle" font-family="ui-sans-serif, -apple-system, Segoe UI, Arial, sans-serif" font-size="30" font-weight="900" fill="#3b1d5c">?</text>', '#3b1d5c'),
  };

  // Defaults at class level (.gc .x) so a game's element rules (a, button, h2) can't break the row; a game themes it with
  // --gc-* variables, or overrides with a rule of its own of equal or higher specificity (its stylesheet loads after this one).
  // Variables: --gc-w (card width), --gc-gap, --gc-bleed (let the row run to the screen edge), --gc-bg, --gc-border, --gc-radius,
  // --gc-shadow, --gc-shadow-press, --gc-name, --gc-name-font, --gc-muted, --gc-kick-font, --gc-head, --gc-head-font, --gc-focus,
  // --gc-arrow-bg, --gc-arrow-ink, --gc-arrow-border.
  const CSS = `
.gc{position:relative;margin:0 calc(-1 * var(--gc-bleed,0px));text-align:left}
.gc .gc-h{margin:0 0 8px;padding:0 var(--gc-bleed,0px);text-align:center;font:var(--gc-head-font,600 15px/1.25 system-ui,sans-serif);color:var(--gc-head,inherit);letter-spacing:normal;text-transform:none;text-wrap:balance}
.gc .gc-track{display:flex;gap:var(--gc-gap,10px);margin:0;padding:4px var(--gc-bleed,0px) 8px;list-style:none;overflow-x:auto;overflow-y:hidden;
  scroll-snap-type:x mandatory;scroll-padding-inline:var(--gc-bleed,0px);overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch;scrollbar-width:none;
  --gc-fl:0px;--gc-fr:28px;-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 var(--gc-fl),#000 calc(100% - var(--gc-fr)),transparent 100%);mask-image:linear-gradient(90deg,transparent 0,#000 var(--gc-fl),#000 calc(100% - var(--gc-fr)),transparent 100%)}
.gc .gc-track::-webkit-scrollbar{display:none}
.gc.gc-mid .gc-track,.gc.gc-end .gc-track{--gc-fl:22px}
.gc.gc-end .gc-track{--gc-fr:0px}
.gc.gc-fits .gc-track{--gc-fl:0px;--gc-fr:0px}
.gc .gc-item{flex:0 0 var(--gc-w,138px);width:var(--gc-w,138px);min-width:0;max-width:var(--gc-w,138px);display:flex;scroll-snap-align:start;margin:0;padding:0}
.gc .gc-item::before,.gc .gc-item::marker{content:none}
.gc .gc-card{flex:1;display:flex;flex-direction:column;min-width:0;overflow:hidden;text-decoration:none;color:inherit;
  background:var(--gc-bg,#fff);border:var(--gc-border,1px solid rgba(0,0,0,.14));border-radius:var(--gc-radius,12px);box-shadow:var(--gc-shadow,none);
  -webkit-tap-highlight-color:transparent;transition:transform .08s ease}
.gc .gc-card:hover{text-decoration:none}
.gc .gc-card:active{transform:translateY(2px);box-shadow:var(--gc-shadow-press,none)}
.gc .gc-card:focus-visible{outline:2px solid var(--gc-focus,currentColor);outline-offset:-2px}
.gc .gc-art{display:block;height:0;padding-top:75%;overflow:hidden;line-height:0}
.gc .gc-art svg{position:absolute;top:0;left:0;display:block;width:100%;height:100%}
.gc .gc-art{position:relative}
.gc .gc-art img{position:absolute;top:0;left:0;display:block;width:100%;height:100%;object-fit:cover}
.gc .gc-txt{display:flex;flex-direction:column;gap:2px;padding:7px 10px 9px;min-width:0}
.gc .gc-name{font:var(--gc-name-font,700 15px/1.15 system-ui,sans-serif);color:var(--gc-name,#16181d);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gc .gc-kick{font:var(--gc-kick-font,13px/1.2 system-ui,sans-serif);color:var(--gc-muted,#777);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.gc .gc-nav{display:none;position:absolute;top:var(--gc-nav-top,40%);z-index:1;box-sizing:border-box;width:34px;height:34px;min-width:0;min-height:0;padding:0;margin:0;
  border-radius:50%;cursor:pointer;font:inherit;line-height:0;align-items:center;justify-content:center;opacity:1;
  background:var(--gc-arrow-bg,#fff);color:var(--gc-arrow-ink,#222);border:var(--gc-arrow-border,1px solid rgba(0,0,0,.2));
  box-shadow:0 2px 6px rgba(0,0,0,.25);transition:opacity .15s;transform:none}
.gc .gc-nav svg{width:16px;height:16px;display:block}
.gc .gc-prev{left:calc(var(--gc-bleed,0px) - 10px)}
.gc .gc-next{right:calc(var(--gc-bleed,0px) - 10px)}
.gc .gc-nav:focus-visible{outline:2px solid var(--gc-focus,currentColor);outline-offset:2px}
.gc .gc-nav[disabled]{opacity:0;pointer-events:none}
@media (hover:hover) and (pointer:fine){.gc .gc-nav{display:flex}}
@media (prefers-reduced-motion:reduce){.gc .gc-card{transition:none}.gc .gc-card:active{transform:none}}
`;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ARROW = (d) => `<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  // The network's live list: kytheros.app picks the games for each request and counts views and clicks.
  const LIST_URL = 'https://kytheros.app/carousel/games';
  const PREVIEW_URL = 'https://kytheros.app/carousel/img/'; // each game's link-preview picture, served through kytheros.app
  const isLocal = () => typeof location === 'undefined' || location.protocol === 'file:' || /^(localhost|127\.|0\.0\.0\.0|\[::1\]|$)/.test(location.hostname);

  function injectCss(el) {
    if (typeof document === 'undefined') return;
    const root = el && el.getRootNode ? el.getRootNode() : document;
    if (typeof ShadowRoot !== 'undefined' && root instanceof ShadowRoot) { // the embed draws inside its own shadow root
      if (!root.querySelector('#gc-css')) { const st = document.createElement('style'); st.id = 'gc-css'; st.textContent = CSS; root.prepend(st); }
      return;
    }
    if (document.getElementById('gc-css')) return;
    const st = document.createElement('style'); st.id = 'gc-css'; st.textContent = CSS;
    (document.head || document.documentElement).prepend(st); // first in <head>: the game's own stylesheet comes later and wins
  }

  function hrefFor(g, self) {
    if (g.tracked || !g.own || !self) return g.url; // tracked links from kytheros.app already carry everything
    return g.url + (g.url.includes('?') ? '&' : '?') + 'utm_source=' + encodeURIComponent(self);
  }

  function cardsHtml(games, self, newTab) {
    return games.map((g) => {
      const blank = !g.own || newTab;
      const src = g.image || (g.preview && !isLocal() ? PREVIEW_URL + encodeURIComponent(g.id) : '');
      const art = (ART[g.id] || '') + (src ? `<img src="${esc(src)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : '');
      return `<li class="gc-item"><a class="gc-card gc-${esc(g.id)}" data-game="${esc(g.id)}" href="${esc(hrefFor(g, self))}"${blank ? ' target="_blank"' : ''} rel="noopener" aria-label="${esc(g.name)}: ${esc(g.kicker || '')}${blank ? ' (opens in a new tab)' : ''}">`
        + `<span class="gc-art">${art}</span><span class="gc-txt"><b class="gc-name">${esc(g.name)}</b><span class="gc-kick">${esc(g.kicker || '')}</span></span></a></li>`;
    }).join('');
  }

  // Ask kytheros.app which games to show here. Resolves to a list, or null on any failure (the caller keeps what it has).
  // extra: how this game should look in other games' rows ({ image, description }; both optional, the game's link preview is used otherwise).
  function fetchList(gameUrl, api, extra) {
    if (typeof fetch !== 'function' || !gameUrl) return Promise.resolve(null);
    let q = '?game=' + encodeURIComponent(gameUrl);
    if (extra && extra.link) q += '&link=' + encodeURIComponent(extra.link);
    if (extra && extra.image) q += '&image=' + encodeURIComponent(extra.image);
    if (extra && extra.description) q += '&description=' + encodeURIComponent(extra.description);
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    const t = setTimeout(() => ctl && ctl.abort(), 4000);
    return fetch((api || LIST_URL) + q, { credentials: 'omit', cache: 'no-store', signal: ctl && ctl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const list = d && Array.isArray(d.games) ? d.games.filter((g) => g && g.id && g.name && /^https:\/\//.test(g.url || '')) : null;
        return list && list.length ? list.map((g) => ({ id: String(g.id), name: String(g.name), kicker: String(g.kicker || ''), url: g.url, image: g.image, own: !!g.own, tracked: true })) : null;
      })
      .catch(() => null)
      .finally(() => clearTimeout(t));
  }

  // mount(el, { self, heading, newTab, onPick, games, gameUrl, link, image, description, live, api })
  //   self: our game's id (left out of the row; own links get ?utm_source=self until the live list arrives).
  //   live: ask kytheros.app for the list (default: on, except on localhost); gameUrl: who is asking (default: self's url).
  //   link: the asking game's own page (default: its site's home page). image, description: how the asking game should look in other games' rows (optional; its link preview is the fallback).
  //   games: start from this list instead of the built-in one ([] = show nothing until the live list arrives).
  function mount(el, opts) {
    opts = opts || {};
    if (!el || el.querySelector('.gc')) return null; // once per container
    injectCss(el);
    const self = opts.self || '';
    const games = Array.isArray(opts.games) ? opts.games : GAMES.filter((g) => g.id !== self);
    const heading = opts.heading === undefined ? 'More daily games' : opts.heading;
    const hid = 'gc-h-' + (self || 'x') + '-' + Math.random().toString(36).slice(2, 7);
    const cards = cardsHtml(games, self, opts.newTab);
    const box = document.createElement('section');
    box.className = 'gc' + (heading ? ' gc-has-h' : '');
    if (heading) box.setAttribute('aria-labelledby', hid); else box.setAttribute('aria-label', 'More games');
    box.innerHTML = (heading ? `<h2 class="gc-h" id="${hid}">${esc(heading)}</h2>` : '')
      + `<ul class="gc-track" role="list">${cards}</ul>`
      + `<button type="button" class="gc-nav gc-prev" aria-label="Previous games" disabled>${ARROW('M10 3L5 8l5 5')}</button>`
      + `<button type="button" class="gc-nav gc-next" aria-label="More games">${ARROW('M6 3l5 5-5 5')}</button>`;
    const selfGame = GAMES.find((g) => g.id === self);
    const gameUrl = opts.gameUrl || (selfGame && selfGame.url) || '';
    const willFetch = opts.live !== false && !!gameUrl && !(opts.live === undefined && isLocal());
    // Wait for the live list before showing anything, so the row never flashes the built-in list first; the built-in list shows only if the live one fails.
    if (!games.length || willFetch) box.hidden = true;
    el.appendChild(box);

    const track = box.querySelector('.gc-track'), prev = box.querySelector('.gc-prev'), next = box.querySelector('.gc-next');
    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      const x = Math.abs(track.scrollLeft);
      const fits = max <= 2, atStart = x <= 2, atEnd = x >= max - 2;
      box.classList.toggle('gc-fits', fits);
      box.classList.toggle('gc-mid', !fits && !atStart && !atEnd);
      box.classList.toggle('gc-end', !fits && atEnd);
      const art = track.querySelector('.gc-art'); // centre the arrows on the art, wherever the heading leaves it
      if (art && art.offsetHeight) box.style.setProperty('--gc-nav-top', (track.offsetTop + art.offsetTop + art.offsetHeight / 2 - 17) + 'px');
      const had = document.activeElement;
      prev.disabled = fits || atStart; next.disabled = fits || atEnd;
      if (had === prev && prev.disabled && !next.disabled) next.focus(); // keep keyboard focus when an arrow disappears
      else if (had === next && next.disabled && !prev.disabled) prev.focus();
    };
    const step = (dir) => {
      const item = track.querySelector('.gc-item');
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      const w = item ? item.getBoundingClientRect().width + gap : 150;
      const n = Math.max(1, Math.floor(track.clientWidth / w) - 1); // page by what's fully visible, keeping one card of context
      const smooth = !(globalThis.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
      track.scrollBy({ left: dir * n * w, behavior: smooth ? 'smooth' : 'auto' });
    };
    prev.addEventListener('click', () => step(-1));
    next.addEventListener('click', () => step(1));
    track.addEventListener('scroll', update, { passive: true });
    if (typeof ResizeObserver === 'function') new ResizeObserver(update).observe(track); else addEventListener('resize', update);
    update();
    if (willFetch) {
      fetchList(gameUrl, opts.api, { link: opts.link, image: opts.image, description: opts.description }).then((list) => {
        if (!list) { if (!games.length) box.remove(); else { box.hidden = false; update(); } return; }
        track.innerHTML = cardsHtml(list, self, opts.newTab);
        box.hidden = false; track.scrollLeft = 0; update();
        if (typeof opts.onLoad === 'function') { try { opts.onLoad(list); } catch {} }
      });
    }
    if (typeof opts.onPick === 'function') {
      track.addEventListener('click', (e) => {
        const a = e.target.closest && e.target.closest('a.gc-card');
        if (a) { try { opts.onPick(a.dataset.game, a); } catch {} }
      });
    }
    return box;
  }

  globalThis.GameCarousel = { GAMES, ART, mount };
})();

/* Games carousel embed: <games-carousel game="Your Game" link="https://..." image="https://..." description="..."></games-carousel>
 * game: your game's name (required). link: your game's page (optional; your site's home page otherwise). image, description: how your game's card looks in other games' rows (optional;
 * without them your page's link-preview picture and description are used).
 *
 * Shipped as https://kytheros.app/carousel.js = src/game-carousel.js + this file (scripts/build-data.mjs writes public/carousel.js).
 * The tag asks kytheros.app/carousel/games which games to show for that game (it can differ per request), then draws the row
 * inside its own shadow root so the host page's CSS can't break it. Theme it from outside with --gc-* CSS variables on the tag
 * (custom properties pass into the shadow root). Shows nothing if the list can't be loaded.
 */
(() => {
  if (typeof customElements === 'undefined' || customElements.get('games-carousel')) return;
  const me = typeof document !== 'undefined' && document.currentScript;
  const origin = (() => { try { return new URL(me && me.src ? me.src : 'https://kytheros.app/').origin; } catch { return 'https://kytheros.app'; } })();
  const BASE = ':host{display:block;--gc-bleed:0px}:host([hidden]){display:none}';

  class GamesCarousel extends HTMLElement {
    connectedCallback() {
      if (this._done) return;
      this._done = true;
      const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
      const st = document.createElement('style'); st.textContent = BASE; root.appendChild(st);
      const box = document.createElement('div'); root.appendChild(box);
      const game = (this.getAttribute('game') || '').trim() || location.href;
      const attr = (n) => { const v = (this.getAttribute(n) || '').trim(); return /^optional\b/i.test(v) ? '' : v; }; // "optional" = use the link preview
      const link = attr('link'), image = attr('image'), description = attr('description');
      const heading = this.hasAttribute('heading') ? this.getAttribute('heading') : 'More daily games';
      globalThis.GameCarousel.mount(box, { games: [], gameUrl: game, link, image, description, live: true, newTab: true, heading, api: origin + '/carousel/games' });
    }
  }
  customElements.define('games-carousel', GamesCarousel);
})();
