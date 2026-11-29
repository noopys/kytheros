// PostHog product analytics (added 2026-11-29). See worker/analytics.js for the server half.
//
// The player's id is the shared first-party `uid` cookie (Domain=kytheros.app, same across Kytheros, Paxle, Nudge).
// It is HttpOnly, so /api/whoami hands it to us; PostHog keeps nothing of its own (persistence: 'memory'), which also
// sidesteps Safari's 7-day cap on script-set storage. The Worker decides whether analytics is on: no key, no load.
// posthog-js is a lazy chunk, fetched only when on. Events sent before it is ready are queued.
const GAME = 'kytheros';
let ph = null;
let queue = [];
let off = false;

/** Record an event. Safe to call any time; dropped if analytics is off. */
export function track(event, props = {}) {
  if (off) return;
  if (ph) { try { ph.capture(event, props); } catch {} return; }
  if (queue.length < 50) queue.push([event, props]);
}

/** Start analytics once per page. `context` becomes properties on every event. */
export async function initAnalytics(context = {}) {
  try {
    const r = await fetch('/api/whoami?path=' + encodeURIComponent(location.pathname), { credentials: 'same-origin' });
    const who = r.ok ? await r.json() : null;
    if (!who || !who.uid || !who.posthog || !who.posthog.key) { off = true; queue = []; return; }
    const { default: posthog } = await import('posthog-js');
    posthog.init(who.posthog.key, {
      api_host: location.origin + '/ingest', // relayed by the Worker (fewer ad-block drops)
      ui_host: who.posthog.ui,
      persistence: 'memory',
      bootstrap: { distinctID: who.uid, isIdentifiedID: true },
      person_profiles: 'always',
      capture_pageview: false, // sent below, after the game properties are registered
      capture_pageleave: false,
      autocapture: false,
      rageclick: false,
      capture_dead_clicks: false,
      capture_heatmaps: false,
      capture_performance: false,
      capture_exceptions: false,
      disable_session_recording: true,
      disable_surveys: true,
      advanced_disable_flags: true,
      disable_external_dependency_loading: true,
    });
    const props = { game: GAME };
    for (const [k, v] of Object.entries(context)) if (v !== '' && v != null) props[k] = v;
    posthog.register(props);
    ph = posthog;
    ph.capture('$pageview');
    for (const [e, p] of queue) ph.capture(e, p);
    queue = [];
  } catch { off = true; queue = []; }
}
