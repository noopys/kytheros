// PostHog product analytics (added 2026-11-29). See worker/analytics.js for the server half.
//
// The player's id is the shared first-party `uid` cookie (Domain=kytheros.app, same across Kytheros, Paxle, Standard).
// It is HttpOnly, so /api/whoami hands it to us; PostHog keeps nothing of its own (persistence: 'memory'), which also
// sidesteps Safari's 7-day cap on script-set storage. The Worker decides whether analytics is on: no key, no load.
// posthog-js is a lazy chunk, fetched only when on. Events sent before it is ready are queued.
const GAME = 'kytheros';
let ph = null;
let queue = [];
let off = false;

/** Record an event. Safe to call any time; dropped if analytics is off.
 *  opts is passed to posthog-js capture (for example { transport: 'sendBeacon' } so the event leaves before a navigation). */
export function track(event, props = {}, opts) {
  if (off) return;
  if (ph) { try { ph.capture(event, props, opts); } catch {} return; }
  if (queue.length < 50) queue.push([event, props, opts]);
}

/** Start analytics once per page. `context` becomes properties on every event. */
export async function initAnalytics(context = {}) {
  try {
    const r = await fetch('/api/whoami?path=' + encodeURIComponent(location.pathname), { credentials: 'same-origin' });
    const who = r.ok ? await r.json() : null;
    if (!who || !who.uid || !who.posthog || !who.posthog.key) { off = true; queue = []; return; }
    const { default: posthog } = await import('posthog-js');
    // Bundle the recorder. The npm build of posthog-js ships unreplaced SRI placeholders, so a CDN
    // fetch of posthog-recorder.js with require_subresource_integrity logs
    // "No integrity hash for posthog-recorder.js", fails the live health check, and never starts replays.
    await import('posthog-js/dist/posthog-recorder');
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
      disable_session_recording: false, // replays on (2026-11-30); also needs Session Replay enabled in the PostHog project
      session_recording: {
        maskAllInputs: false, // record what players type (it never changes what they see)
        maskInputOptions: { password: true, email: true, tel: true }, // ...except phone numbers and emails
      },
      disable_surveys: true,
      advanced_disable_flags: false, // replays need the remote config (/ingest/array/<key>/config)
      advanced_disable_feature_flags: true, // but no /flags call: we use no feature flags
      disable_external_dependency_loading: true, // recorder is bundled above; do not fetch /ingest/static
    });
    const props = { game: GAME };
    for (const [k, v] of Object.entries(context)) if (v !== '' && v != null) props[k] = v;
    posthog.register(props);
    ph = posthog;
    ph.capture('$pageview');
    for (const [e, p, o] of queue) ph.capture(e, p, o);
    queue = [];
  } catch { off = true; queue = []; }
}
