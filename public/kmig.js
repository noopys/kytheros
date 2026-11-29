// One-time progress import from the old origin (kytheros.madeofgame.workers.dev -> kytheros.app, 2026-11-18). Classic script, loaded in <head> before the game module and on server-rendered pages.
// The old origin's tiny redirect page puts its saved game in the URL fragment as #kmig=<base64url JSON {v, r, s}>.
// Runs before main.js reads localStorage. Never overwrites existing progress here; merges only days this origin lacks.
const KEY = 'kytheros:v1';
(function importOldProgress() {
  if (window.__KY_PREVIEW) return;
  let m;
  try { m = location.hash.match(/^#kmig=([A-Za-z0-9_-]*)$/); } catch { return; }
  if (!m) return;
  try { history.replaceState(null, '', location.pathname + location.search); } catch {}
  let p;
  try {
    const b = m[1].replace(/-/g, '+').replace(/_/g, '/');
    p = JSON.parse(decodeURIComponent(escape(atob(b + '==='.slice((b.length + 3) % 4)))));
  } catch { return; }
  if (!p || typeof p !== 'object') return;
  // Keep first-touch referrer honest: report the page that sent them to the old origin, not the old origin itself.
  try { const r = typeof p.r === 'string' ? p.r : ''; Object.defineProperty(document, 'referrer', { configurable: true, get: () => r }); } catch {}
  if (typeof p.s !== 'string' || !p.s) return;
  try {
    const old = JSON.parse(p.s);
    if (!old || typeof old !== 'object' || Array.isArray(old)) return;
    let cur = null;
    try { cur = JSON.parse(localStorage.getItem(KEY)); } catch {}
    const n = (d) => (d && Array.isArray(d.results) ? d.results.length : 0);
    const curDays = cur && cur.days && typeof cur.days === 'object' ? cur.days : {};
    const hasProgress = Object.values(curDays).some((d) => n(d) > 0);
    if (!cur || !hasProgress) {
      localStorage.setItem(KEY, JSON.stringify({ ...(cur || {}), ...old, migratedAt: Date.now() }));
    } else if (old.days && typeof old.days === 'object') {
      const days = { ...curDays };
      for (const [k, d] of Object.entries(old.days)) if (n(d) > n(days[k])) days[k] = d;
      localStorage.setItem(KEY, JSON.stringify({ ...cur, days, migratedAt: Date.now() }));
    }
  } catch {}
})();
