// Unit checks for share-play counting on /players (no network). Usage: node tests/share-touch-unit.mjs
import { isSharePlay, summarizeScores } from '../worker/players.js';
let fails = 0; const check = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const t = (d, h = 12) => Date.UTC(2026, 10, d, h + 8); // noon PT on Nov d
check(isSharePlay({ source: 'share' }), 'first-touch source=share counts');
check(isSharePlay({ source: 'listdle', share_code: 'ABCDEF' }), 'first-touch share_code counts');
check(isSharePlay({ source: 'listdle', click_share_code: 'ABCDEF' }), 'returning player with click_share_code counts');
check(!isSharePlay({ source: 'listdle', share_code: null, click_share_code: '' }), 'plain listdle play does not count');
const rows = [
  { player_id: 'a', created_at: t(20), source: 'listdle' },
  { player_id: 'a', created_at: t(21), source: 'listdle', click_share_code: 'ABCDEF' }, // returning, clicked a link -> share play, not new
  { player_id: 'b', created_at: t(21), source: 'share', share_code: 'ABCDEF', click_share_code: 'ABCDEF' }, // new via share
  { player_id: 'b', created_at: t(22), source: 'share', share_code: 'ABCDEF' }, // repeat play of share-acquired player
  { player_id: 'c', created_at: t(22), source: '', click_share_code: 'QWERTY' }, // new, first-touch untagged but clicked a link
];
const s = summarizeScores(rows);
check(s.sharesByDay.get('2026-11-20') == null, 'Nov 20: 0 share plays');
check(s.sharesByDay.get('2026-11-21') === 2, 'Nov 21: 2 share plays (returning clicker + new via share)');
check(s.sharesByDay.get('2026-11-22') === 2, 'Nov 22: 2 share plays');
check(s.total === 3, 'total players unchanged');
console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED'); process.exit(fails ? 1 : 0);
