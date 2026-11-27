// Share-to-unlock archive: client glue (route detection, status check, tabs, unlock toast). Markup lives in archive-ui.js.
import './archive.css';
import { tabsHtml, unlockLineHtml, archiveListHtml, UNLOCKED_TOAST } from './archive-ui.js';
export { tabsHtml, unlockLineHtml, archiveListHtml, archiveResultsHtml } from './archive-ui.js';

/** /archive -> { mode: 'list' }, /archive/12 -> { mode: 'play', day: 12 }, anything else -> null. */
export function archiveRoute(pathname = location.pathname) {
  if (/^\/archive\/?$/.test(pathname)) return { mode: 'list' };
  const m = /^\/archive\/(\d{1,4})\/?$/.exec(pathname);
  return m ? { mode: 'play', day: Number(m[1]) } : null;
}

/** { unlocked, pending, toast } from the server (cookie-keyed). Never throws. */
export async function archiveStatus() {
  try {
    const r = await fetch('/api/archive/status', { headers: { accept: 'application/json' } });
    if (!r.ok) return null;
    return await r.json();
  } catch { return null; }
}

export function insertTabs(active) {
  if (document.querySelector('.tabs')) return;
  const sub = document.querySelector('#sub'); if (!sub) return;
  sub.insertAdjacentHTML('afterend', tabsHtml(active));
}

/** "Archive unlocked 🎉", shown once (the server remembers it was shown). */
export function showUnlockToast() {
  const t = document.createElement('div'); t.className = 'toast unlock'; t.setAttribute('role', 'status');
  t.innerHTML = `${UNLOCKED_TOAST}<small>Find it in the new Archive tab</small>`;
  document.body.appendChild(t);
  setTimeout(() => t.classList.add('out'), 4200); setTimeout(() => t.remove(), 4800);
  fetch('/api/archive/seen', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}', keepalive: true }).catch(() => {});
}
