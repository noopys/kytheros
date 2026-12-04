// "Beat your friends with a custom gloat animation" pop-up on the daily results screen.
// Appears ~2 s after the results screen opens, only while the server says gloats are open (global cap of 20 not reached,
// kill switch on) and this player hasn't made one. The X (or tapping outside) closes it and leaves a "Gloat" button on
// the results screen to reopen it (typed text is kept). Share always says "Share": empty box -> the normal share link;
// text -> the same link, with the gloat saved for the builder.
import './gloat.css';
import { GLOAT_MAX_CHARS } from './scene.js';
import { shareFx } from '../share-fx.js';
import { armGloatReopen, hideGloatReopen, deferUntilLossClosed } from './reopen.js';

const $ = (s, r = document) => r.querySelector(s);
const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let armed = false, timer = null, onShareFn = null, onClosedFn = null, draft = '', dismissed = false;

export function setNudgeDraft(text) { draft = typeof text === 'string' ? text : ''; }

function footerClearance() {
  const foot = $('.foot');
  if (!foot) return 16;
  const promos = foot.querySelector('.promos') || foot;
  const top = promos.getBoundingClientRect().top;
  if (top < innerHeight - 24 && top > 80) return Math.round(innerHeight - top + 8);
  return 16;
}
function placeSheet() { const root = $('#share-nudge'); if (root) root.style.setProperty('--sn-footer', footerClearance() + 'px'); }

export function closeShareNudge() {
  const root = $('#share-nudge'); if (!root) return;
  const field = $('#sn-desc');
  if (field) draft = field.value;
  root.classList.remove('on'); root.classList.add('off');
  removeEventListener('resize', placeSheet); document.removeEventListener('scroll', placeSheet);
  document.removeEventListener('keydown', onKey);
  dismissed = true;
  setTimeout(() => {
    root.remove();
    if (onClosedFn) { try { onClosedFn(draft); } catch {} }
    armGloatReopen(() => { showShareNudge(); });
  }, RM() ? 0 : 280);
}
function onKey(e) { if (e.key === 'Escape') closeShareNudge(); }

export function showShareNudge() {
  if ($('#share-nudge') || !$('.res') || $('#gloat-loss')) return false;
  hideGloatReopen();
  const root = document.createElement('div');
  root.id = 'share-nudge';
  root.innerHTML = `
    <div class="sn-backdrop"></div>
    <div class="sn-sheet" role="dialog" aria-modal="true" aria-labelledby="sn-title">
      <button class="sn-x" type="button" aria-label="Close">×</button>
      <h2 id="sn-title">Beat your friends with a custom gloat animation</h2>
      <p class="sn-body">Create a share link. When your friend loses to you, they&rsquo;ll get your custom voxel gloat animation.</p>
      <label class="visually-hidden" for="sn-desc">Describe your gloat animation</label>
      <textarea id="sn-desc" name="gloat" rows="2" maxlength="${GLOAT_MAX_CHARS}" placeholder="Describe your gloat animation" autocomplete="off" spellcheck="true"></textarea>
      <button class="go sn-share" type="button" id="sn-share">Share</button>
    </div>`;
  document.body.appendChild(root);
  if (draft) root.querySelector('#sn-desc').value = draft;
  placeSheet();
  const reveal = () => { placeSheet(); root.classList.add('on'); };
  if (RM()) reveal(); else requestAnimationFrame(() => requestAnimationFrame(reveal));
  root.querySelector('.sn-x').addEventListener('click', closeShareNudge);
  root.querySelector('.sn-backdrop').addEventListener('click', closeShareNudge);
  document.addEventListener('keydown', onKey);
  const btn = $('#sn-share');
  const sfx = shareFx(btn, { theme: 'kytheros', copiedLabel: 'COPIED!', sharedLabel: 'SHARED!' });
  let busy = false;
  // No await before onShare: the clipboard write has to start inside the tap (iOS Safari user activation).
  btn.addEventListener('click', () => {
    if (busy || !onShareFn) return; busy = true;
    const text = $('#sn-desc').value.trim();
    Promise.resolve(onShareFn(text)).then((kind) => {
      busy = false;
      if (kind === 'copied' || kind === 'shared') { sfx.done(kind); setTimeout(closeShareNudge, RM() ? 600 : 1300); }
    }, () => { busy = false; });
  });
  addEventListener('resize', placeSheet, { passive: true });
  document.addEventListener('scroll', placeSheet, { passive: true });
  return true;
}

/**
 * Arm the pop-up once per page: waits `delay` ms (default 2000) and for `ready` (a promise of the server status), then shows it
 * if gloats are open for this player. onShare(text) must run the share flow synchronously and return its promise of the outcome.
 * If the friend-loss screen is open when the wait ends, the pop-up is shown as soon as that screen closes (no extra delay).
 */
/** Set Share callbacks early so a friend can open this pop-up from the loss screen before the ~2 s auto-show is armed. */
export function prepareShareNudge({ onShare, onClosed } = {}) {
  if (onShare) onShareFn = onShare;
  if (onClosed !== undefined) onClosedFn = onClosed || null;
}

export function scheduleShareNudge({ ready, onShare, onShown, onClosed, delay = 2000 }) {
  if (armed) return; armed = true;
  onShareFn = onShare; onClosedFn = onClosed || null;
  const wait = new Promise((r) => { timer = setTimeout(r, Math.max(0, Number.isFinite(window.__KY_NUDGE_DELAY) ? window.__KY_NUDGE_DELAY : delay)); });
  Promise.all([Promise.resolve(ready).catch(() => false), wait]).then(([ok]) => {
    const attempt = () => {
      if (!ok || dismissed || $('#share-nudge')) return;
      if ($('#gloat-loss')) { deferUntilLossClosed(attempt); return; }
      if (showShareNudge() && onShown) onShown();
    };
    attempt();
  });
}
export function cancelShareNudge() { clearTimeout(timer); armed = false; }
export function armNudgeReopen() { armGloatReopen(() => { showShareNudge(); }); }
