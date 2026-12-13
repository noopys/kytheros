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
