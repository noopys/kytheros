// The "Gloat" button left on the results screen after a gloat pop-up is closed, so the player can reopen it.
// Shown only while the results card is up and no gloat pop-up is open. Survives a results re-render.
import './gloat.css';

const $ = (s, r = document) => r.querySelector(s);

let onClick = null, pendingAfterLoss = null;

export function armGloatReopen(handler) {
  onClick = typeof handler === 'function' ? handler : null;
  syncGloatReopen();
}

export function hideGloatReopen() {
  $('#gloat-reopen')?.remove();
}

/** Re-insert the button if it should be visible (call after renderResults, and after a pop-up closes). */
export function syncGloatReopen() {
  const existing = $('#gloat-reopen');
  const blocked = !onClick || !$('.res') || $('#share-nudge') || $('#gloat-loss');
  if (blocked) { existing?.remove(); return; }
  if (existing && $('.res').contains(existing)) return;
  existing?.remove();
  const btn = document.createElement('button');
  btn.id = 'gloat-reopen';
  btn.type = 'button';
  btn.className = 'gloat-reopen';
  btn.textContent = 'Gloat';
  btn.setAttribute('aria-label', 'Reopen gloat');
  btn.addEventListener('click', () => {
    const fn = onClick;
    hideGloatReopen();
    if (fn) fn();
  });
  const share = $('#share');
  if (share) share.insertAdjacentElement('afterend', btn);
  else $('.res').appendChild(btn);
}

/** Run `fn` as soon as the friend-loss screen closes (used so the creator pop-up isn't skipped if it comes due while a replay is open). */
export function deferUntilLossClosed(fn) { pendingAfterLoss = fn; }

export function onGloatLossClosed() {
  if (!pendingAfterLoss) { syncGloatReopen(); return; }
  const fn = pendingAfterLoss; pendingAfterLoss = null; fn();
}
