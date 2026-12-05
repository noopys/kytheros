// Share-to-unlock archive: pure markup builders (no DOM access), shared by the game and the mockup renderer.
import { MAX_TOTAL } from './core.js';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => Number(n).toLocaleString('en-US');

export const UNLOCK_LINE = 'Unlock the archive when a friend plays';
export const PENDING_LINE = 'Waiting for a friend to play to unlock the archive';
export const UNLOCKED_TOAST = 'Archive unlocked 🎉';

/** Small line under the Share button on the daily results card. state: 'locked' | 'pending'. */
export function unlockLineHtml(state) {
  if (state === 'pending') {
    const pending = PENDING_LINE.replace(/(\S+)$/, '<span class="unlockdots">$1</span>');
    return `<div class="unlockline pending" id="unlockline">${pending}</div>`;
  }
  return `<div class="unlockline" id="unlockline">${UNLOCK_LINE}</div>`;
}

/** Tab row under the "Daily #N" line. Only rendered for players who unlocked the archive. */
export function tabsHtml(active) {
  return `<nav class="tabs" aria-label="Daily or archive">
    <a class="tab${active === 'today' ? ' on' : ''}" href="/"${active === 'today' ? ' aria-current="page"' : ''}>TODAY</a>
    <a class="tab${active === 'archive' ? ' on' : ''}" href="/archive"${active === 'archive' ? ' aria-current="page"' : ''}>ARCHIVE</a>
  </nav>`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function shortDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? `${MONTHS[+m[2] - 1]} ${+m[3]}` : '';
}

/** days: [{ day, date, score|null }] newest first. */
export function archiveListHtml(days, max = MAX_TOTAL) {
  const rows = days.map((d) => {
    const played = Number.isInteger(d.score);
    return `<a class="arow${played ? ' played' : ''}" href="/archive/${d.day}">
      <span class="apill">#${d.day}</span>
      <span class="adate">${esc(shortDate(d.date))}</span>
      ${played ? `<span class="ascore"><b>${fmt(d.score)}</b><i>/ ${max}</i></span>` : '<span class="aplay">PLAY ▸</span>'}
    </a>`;
  }).join('');
  const done = days.filter((d) => Number.isInteger(d.score)).length;
  return `<div class="res arc">
    <div class="restitle">ARCHIVE</div>
    <p class="muted small arcsub">${done} of ${days.length} played · archive games don't count in the daily rankings</p>
    <div class="alist">${rows || '<p class="muted">No past days yet.</p>'}</div>
  </div>`;
}

/** "You'd be in the top X%" against the day's frozen stats. s = { total, betterThan, lower, enough, place }. */
export function topPercentText(s) {
  if (!s || !s.total) return '<span class="muted">Nobody played that day, so there are no stats to compare with.</span>';
  if (!s.enough) return `You'd have been one of the first players that day<small>${fmt(s.total)} played</small>`;
  const top = s.betterThan > 0 ? Math.max(1, 100 - s.betterThan) : 0;
  const line = top ? `You'd be in the <b>top ${top}%</b>` : `You'd place <b>#${fmt(s.place)}</b> of ${fmt(s.total + 1)}`;
  return `${line}<small>against the <b>${fmt(s.total)}</b> players who finished that day · stats frozen when the day ended</small>`;
}

/** Archive results card. curve = pre-built curve html (the game's own curveHtml). */
export function archiveResultsHtml({ day, date, total, max = MAX_TOTAL, stats, curve = '' }) {
  return `<div class="res arcres">
    <div class="restitle">ARCHIVE · DAILY #${day}</div>
    <div class="arcdate muted small">${esc(shortDate(date))}</div>
    <div class="big"><b id="bigt">${total}</b><span>/ ${max}</span></div>
    <div class="place cmp">${stats ? topPercentText(stats) : '<span class="muted">Loading that day\'s stats…</span>'}</div>
    ${curve}
    <a class="go" id="backarc" href="/archive">BACK TO ARCHIVE</a>
    <div class="muted small arcnote">Archive games don't change that day's rankings.</div>
  </div>`;
}
