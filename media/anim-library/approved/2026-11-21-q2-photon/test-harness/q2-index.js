// Q2 LOCAL TEST REGISTRY (only used by vite.q2.config.js on port 5302). Routes the Sun-light question to the photon
// scene via q2-inline.js; everything else falls through to the shared registry untouched.
import { playAnswerAnim as sharedPlay, hasAnim as sharedHas } from './index.js';
const isQ2 = (q) => /light from the Sun/i.test(q.q);
export function hasAnim(q) { return isQ2(q) || sharedHas(q); }
export async function playAnswerAnim(q, result, opts = {}) {
  if (!isQ2(q)) return sharedPlay(q, result, opts);
  if (!new URLSearchParams(location.search).has('anim')) return;
  try { const m = await import('./q2-inline.js'); await m.playInline(q, result, opts); } catch (e) { console.warn('q2 anim failed', e); }
}
