// Q4 test registry (local only; swapped in for ./anim/index.js by vite.q4.config.js). Only the hot dog question animates.
const match = (q) => /hot dog/i.test(q.q) && /Nathan/i.test(q.q);
export function hasAnim(q) { return match(q); }
export async function playAnswerAnim(q, result, { index = 0 } = {}) {
  if (!match(q)) return; const v = (new URLSearchParams(location.search).get('anim') || 'OFF').toUpperCase(); if (v !== 'S') return;
  try { const m = await import('./q4-inline.js'); await m.playInline(q, result, { index }); } catch (e) { console.warn('q4 anim failed', e); }
}
