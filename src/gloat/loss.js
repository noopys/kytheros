// The friend's loss screen: "You lost to your friend". Shown ONLY when /api/gloat/for says so (the gloat is built, same
// puzzle, and this player's saved score is below the sender's). Anything else, including any error here, shows nothing.
// The sender's words are set with textContent (never as HTML). The scene is validated again before it is drawn.
import './gloat.css';
import { validateScene } from './scene.js';
import { hideGloatReopen, onGloatLossClosed } from './reopen.js';
import { MAX_TOTAL } from '../core.js';

const $ = (s, r = document) => r.querySelector(s);
const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function webglOk() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }

/** Pull the renderer chunk (and three.js) early so showGloatLoss can paint on the first frame of the results screen. */
export function prefetchGloatLoss() {
  return import('./player.js').catch(() => null);
}

/** Resolves when the screen is closed (true) or was never shown (false). */
export async function showGloatLoss({ text, scene, theirs, yours }) {
  const v = validateScene(scene);
  if (!v.ok || typeof text !== 'string' || !webglOk() || $('#gloat-loss')) return false;
  let mod; try { mod = await import('./player.js'); } catch { return false; }
  hideGloatReopen();
  const root = document.createElement('div'); root.id = 'gloat-loss';
  root.innerHTML = `
    <div class="gl-backdrop"></div>
    <div class="gl-card" role="dialog" aria-modal="true" aria-labelledby="gl-title">
      <button class="sn-x gl-x" type="button" aria-label="Close">×</button>
      <h2 id="gl-title">You lost to your friend</h2>
      <div class="gl-stage"><canvas class="gl-canvas" aria-hidden="true"></canvas></div>
      <p class="gl-quote"></p>
      <p class="gl-score"></p>
      <button class="go gl-ok" type="button">Back to results</button>
    </div>`;
  const quote = root.querySelector('.gl-quote');
  quote.append(document.createTextNode('They gloated on you with '));
  const prompt = document.createElement('span');
  prompt.className = 'gl-prompt';
  prompt.textContent = `\u201c${text}\u201d`;
  quote.append(prompt);
  if (Number.isInteger(theirs) && Number.isInteger(yours)) root.querySelector('.gl-score').textContent = `Their score ${theirs}/${MAX_TOTAL} \u00b7 Yours ${yours}/${MAX_TOTAL}`;
  document.body.appendChild(root);
  const canvas = root.querySelector('canvas'); const stageEl = root.querySelector('.gl-stage');
  const size = () => { const r = stageEl.getBoundingClientRect(); const dpr = Math.min(2, devicePixelRatio || 1); return [Math.max(2, Math.round(r.width * dpr)), Math.max(2, Math.round(r.height * dpr))]; };
  const lite = matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4;
  let s;
  try { const [W, H] = size(); canvas.width = W; canvas.height = H; s = mod.createGloatScene({ canvas, W, H, scene: v.scene, lite }); }
  catch { root.remove(); return false; }
  let raf = 0, t0 = 0, closed = false;
  const frame = (now) => { if (closed) return; if (!t0) t0 = now; try { s.update((now - t0) / 1000); s.render(); } catch { close(); return; } raf = requestAnimationFrame(frame); };
  if (RM()) { s.update(2.6); s.render(); } else raf = requestAnimationFrame(frame);
  const onResize = () => { const [W, H] = size(); canvas.width = W; canvas.height = H; s.resize(W, H); if (RM()) { s.update(2.6); s.render(); } };
  addEventListener('resize', onResize, { passive: true });
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('on')));
  let done; const closedP = new Promise((r) => { done = r; });
  function close() {
    if (closed) return; closed = true; cancelAnimationFrame(raf); removeEventListener('resize', onResize); document.removeEventListener('keydown', onKey);
    root.classList.remove('on'); root.classList.add('off');
    setTimeout(() => {
      try { s.dispose(); } catch {} root.remove();
      try { onGloatLossClosed(); } catch {}
      done(true);
    }, RM() ? 0 : 260);
  }
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  root.querySelector('.gl-x').addEventListener('click', close);
  root.querySelector('.gl-ok').addEventListener('click', close);
  root.querySelector('.gl-backdrop').addEventListener('click', close);
  return closedP;
}
