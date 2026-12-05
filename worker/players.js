// Hidden /players page: totals + line charts. Live D1 reads only; no writes.
// Not linked from the site, noindex, not in the sitemap.

import { effectiveMs } from '../src/core.js';
const TZ = 'America/Los_Angeles';
const SCORE_SQL = `SELECT player_id, created_at, source, share_code
  FROM scores
  WHERE player_id NOT LIKE 'test-%'
    AND player_id NOT LIKE 'sharetest-%'
    AND player_id NOT LIKE 'dashtest-%'
    AND player_id NOT LIKE 'kbtest%'
    AND player_id NOT LIKE 'uifix-%'
    AND player_id NOT LIKE 'uid-test-%'
    AND IFNULL(source, '') NOT IN ('e2etest', 'zz-test-ignore')
    AND IFNULL(source, '') NOT LIKE 'zz-test%'`;
// Kytheros and Paxle (both have click_share_code). Paxle replaced Made Of on this page 2026-11-27 (read-only PAXLE_DB binding).
// Nudge (nudge.kytheros.app) is read the same way through an optional read-only NUDGE_DB binding; without it the Nudge numbers show as —.
const KY_SCORE_SQL = SCORE_SQL.replace('SELECT player_id, created_at, source, share_code', 'SELECT player_id, created_at, source, share_code, click_share_code');
const DASH_SQL = `SELECT opted_in_at FROM dash_enrollments
  WHERE phone NOT LIKE '+120255501%'`;

const ptFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
const ptDate = (ms) => ptFmt.format(new Date(effectiveMs(+ms)));

function nextDay(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 20, 0, 0));
  dt.setUTCDate(dt.getUTCDate() + 1);
  return ptDate(dt.getTime());
}

function prevDay(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 20, 0, 0));
  dt.setUTCDate(dt.getUTCDate() - 1);
  return ptDate(dt.getTime());
}

const SHORT_MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function pairLabel(from, to) {
  const [fy, fm, fd] = from.split('-').map(Number);
  const [ty, tm, td] = to.split('-').map(Number);
  const left = `${SHORT_MONTH[fm - 1]} ${fd}`;
  const right = (fy === ty && fm === tm) ? String(td) : `${SHORT_MONTH[tm - 1]} ${td}`;
  return `${left} → ${right}`;
}

function rangeDays(start, end) {
  if (!start || !end || start > end) return [];
  const out = [];
  for (let d = start; d <= end; d = nextDay(d)) out.push(d);
  return out;
}

/** A share-link play: first-touch share (source/share_code), or (Kytheros) clicked a share link within ~24h before finishing. */
export function isSharePlay(row) {
  const has = (v) => v != null && String(v) !== '';
  return row.source === 'share' || has(row.share_code) || has(row.click_share_code);
}

export const COHORT_START = '2026-11-21';   // first Pacific day the uid cookie existed

/** Per Pacific day from COHORT_START, Kytheros finishers split by the uid cookie ONLY (scores.uid; rows without a uid are
 *  ignored, no player_id or visitor_players fallback). New = the uid's first finishing day; returning = it finished on an earlier day. */
export function newVsReturning(rows, days) {
  const firstDate = new Map();
  const byDay = new Map();
  for (const row of rows || []) {
    if (row.uid == null || String(row.uid) === '') continue;
    const date = ptDate(row.created_at), id = String(row.uid);
    if (!firstDate.has(id) || date < firstDate.get(id)) firstDate.set(id, date);
    if (!byDay.has(date)) byDay.set(date, new Set());
    byDay.get(date).add(id);
  }
  const neu = [], ret = [];
  for (const d of days) {
    let n = 0, r = 0;
    for (const id of (byDay.get(d) || [])) { if (firstDate.get(id) === d) n++; else r++; }
    neu.push(n); ret.push(r);
  }
  return { new: neu, returning: ret };
}

/** Day-1 return for the last 3 Pacific day pairs ending on `today` (D = today, yesterday, day before).
 *  first = uids whose first Kytheros finish was on D-1; returned = how many of those also finished on D.
 *  First-timers on a day before COHORT_START are marked noData (uid cookie did not exist yet). */
export function day1Retention(rows, today) {
  const firstDate = new Map();
  const byDay = new Map();
  for (const row of rows || []) {
    if (row.uid == null || String(row.uid) === '') continue;
    const date = ptDate(row.created_at), id = String(row.uid);
    if (!firstDate.has(id) || date < firstDate.get(id)) firstDate.set(id, date);
    if (!byDay.has(date)) byDay.set(date, new Set());
    byDay.get(date).add(id);
  }
  const pairs = [];
  let to = today;
  for (let i = 0; i < 3; i++) {
    const from = prevDay(to);
    const label = pairLabel(from, to);
    if (from < COHORT_START) {
      pairs.push({ from, to, label, first: null, returned: null, pct: null, noData: true });
    } else {
      const cohort = [];
      for (const [id, first] of firstDate) if (first === from) cohort.push(id);
      const first = cohort.length;
      const onTo = byDay.get(to) || new Set();
      const returned = cohort.filter((id) => onTo.has(id)).length;
      const pct = first === 0 ? null : Math.round((returned / first) * 100);
      pairs.push({ from, to, label, first, returned, pct, noData: false });
    }
    to = from;
  }
  return pairs;
}

async function loadCohort(db, allDays) {
  const days = allDays.filter((d) => d >= COHORT_START);
  const empty = { days, new: days.map(() => 0), returning: days.map(() => 0), rows: [] };
  if (!db) return empty;
  try {
    const scores = await db.prepare(SCORE_SQL.replace('SELECT player_id, created_at, source, share_code', 'SELECT created_at, uid') + ' AND uid IS NOT NULL').all();
    const rows = scores.results || [];
    return { days, ...newVsReturning(rows, days), rows };
  } catch {
    return empty;
  }
}

export function summarizeScores(rows) {
  const playersByDay = new Map();
  const sharesByDay = new Map();
  const allPlayers = new Set();
  let first = null;
  const sorted = [...(rows || [])].sort((a, b) => a.created_at - b.created_at);
  for (const row of sorted) {
    const date = ptDate(row.created_at);
    if (!first || date < first) first = date;
    if (!playersByDay.has(date)) playersByDay.set(date, new Set());
    playersByDay.get(date).add(row.player_id);
    allPlayers.add(row.player_id);
    if (isSharePlay(row)) sharesByDay.set(date, (sharesByDay.get(date) || 0) + 1);
  }
  return {
    first,
    total: allPlayers.size,
    playersByDay: new Map([...playersByDay].map(([d, set]) => [d, set.size])),
    sharesByDay,
  };
}

async function loadGame(db, sql = SCORE_SQL) {
  if (!db) return null;
  try {
    const { results } = await db.prepare(sql).all();
    return { ...summarizeScores(results), rows: results };
  } catch {
    return null;
  }
}

async function loadDash(db) {
  try {
    const { results } = await db.prepare(DASH_SQL).all();
    const byDay = new Map();
    let first = null;
    for (const row of results || []) {
      const date = ptDate(row.opted_in_at);
      if (!first || date < first) first = date;
      byDay.set(date, (byDay.get(date) || 0) + 1);
    }
    return { first, total: (results || []).length, byDay };
  } catch {
    return { first: null, total: 0, byDay: new Map() };
  }
}

function seriesFor(days, map) {
  return days.map((d) => map.get(d) || 0);
}

/** First day (YYYY-MM-DD) of the rolling last-7-days window ending on `ymd` (today + previous 6). Same day logic as the page. */
export function last7Start(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  return ptDate(Date.UTC(y, m - 1, d - 6, 20, 0, 0));
}

function sourceLabel(source) {
  if (source == null || String(source) === '') return 'untagged';
  return String(source);
}

function countPlayersBySource(rows, start, end) {
  const map = new Map();
  for (const row of rows || []) {
    const date = ptDate(row.created_at);
    if (date < start || date > end) continue;
    const src = sourceLabel(row.source);
    if (!map.has(src)) map.set(src, new Set());
    map.get(src).add(row.player_id);
  }
  return map;
}

/** Distinct finishers in the last 7 days (today + previous 6), by `source`. Null/empty source stays "untagged".
 *  A game cannot refer itself: kytheros-column on the "kytheros" row and paxle-column on the "paxle" row are null (shown as n/a). */
export function weekSources(kyRows, pxRows, today, nuRows = null) {
  const start = last7Start(today);
  const ky = countPlayersBySource(kyRows, start, today);
  const px = countPlayersBySource(pxRows, start, today);
  const nu = nuRows ? countPlayersBySource(nuRows, start, today) : new Map();
  const names = new Set([...ky.keys(), ...px.keys(), ...nu.keys()]);
  const rows = [...names].map((source) => {
    const kytheros = source === 'kytheros' ? null : (ky.get(source) || new Set()).size;
    const paxle = source === 'paxle' ? null : (px.get(source) || new Set()).size;
    const row = { source, kytheros, paxle, total: (kytheros || 0) + (paxle || 0) };
    if (nuRows) { row.nudge = source === 'nudge' ? null : (nu.get(source) || new Set()).size; row.total += row.nudge || 0; }
    return row;
  });
  rows.sort((a, b) => b.total - a.total || a.source.localeCompare(b.source));
  return { start, end: today, rows };
}

function cumulative(nums) {
  let n = 0;
  return nums.map((v) => (n += v));
}

async function loadStats(env) {
  const today = ptDate(Date.now());
  const [paxle, kytheros, dash, nudge] = await Promise.all([
    loadGame(env.PAXLE_DB, KY_SCORE_SQL.replace('click_share_code', 'click_share_code, uid, area')),
    loadGame(env.DB, KY_SCORE_SQL),
    loadDash(env.DB),
    loadGame(env.NUDGE_DB, KY_SCORE_SQL.replace('click_share_code', 'click_share_code, uid, area')),
  ]);
  const starts = [paxle?.first, kytheros?.first, dash?.first, nudge?.first].filter(Boolean).sort();
  const start = starts[0] || today;
  const days = rangeDays(start, today);
  const cohortLoaded = await loadCohort(env.DB, days);
  const { rows: cohortRows, ...cohort } = cohortLoaded;
  return {
    today,
    paxleAvailable: !!paxle,
    nudgeAvailable: !!nudge,
    totals: {
      nudge: nudge ? nudge.total : null,
      nudgeToday: nudge ? (nudge.playersByDay.get(today) || 0) : null,
      paxle: paxle ? paxle.total : null,
      kytheros: kytheros ? kytheros.total : 0,
      dash: dash.total,
      paxleToday: paxle ? (paxle.playersByDay.get(today) || 0) : null,
      kytherosToday: kytheros ? (kytheros.playersByDay.get(today) || 0) : 0,
    },
    days,
    players: {
      paxle: paxle ? seriesFor(days, paxle.playersByDay) : null,
      kytheros: kytheros ? seriesFor(days, kytheros.playersByDay) : days.map(() => 0),
      nudge: nudge ? seriesFor(days, nudge.playersByDay) : null,
    },
    shares: {
      paxle: paxle ? seriesFor(days, paxle.sharesByDay) : null,
      kytheros: kytheros ? seriesFor(days, kytheros.sharesByDay) : days.map(() => 0),
      nudge: nudge ? seriesFor(days, nudge.sharesByDay) : null,
    },
    dash: cumulative(seriesFor(days, dash.byDay)),
    cohort,
    weekSources: weekSources(kytheros?.rows, paxle?.rows, today, nudge ? nudge.rows : null),
    day1Retention: day1Retention(cohortRows, today),
    paxleDetail: paxle ? await loadPaxleDetail(env.PAXLE_DB, paxle.rows, cohortRows, today) : null,
    nudgeDetail: nudge ? await loadPaxleDetail(env.NUDGE_DB, nudge.rows, cohortRows, today, NUDGE_START) : null,
  };
}

export const PAXLE_START = '2026-11-27';   // Paxle launch (Pacific); its uid/visitor tables start here
export const NUDGE_START = '2026-11-29';   // Nudge's first puzzle day (Pacific). Same tables as Paxle (visitors, visit_days, shares, share_clicks)
const PAXLE_TEST_UID = "uid NOT LIKE '00000000-7e57-%'";

/** Paxle-only numbers, read live from the paxle D1 (same uid cookie as Kytheros, Domain=kytheros.app).
 *  visitors: uids seen by the Paxle worker (any page load). New = the uid's first Paxle day (visitors.first_day);
 *  returning = in visit_days that day with an earlier first day. Finishers split new/returning by uid like Kytheros.
 *  Cross-game = uids that finished both games (Kytheros scores.uid ∩ Paxle scores.uid). */
export async function loadPaxleDetail(db, pxRows, kyUidRows, today, startDay = PAXLE_START) {
  const q = async (sql, ...args) => { try { return (await db.prepare(sql).bind(...args).all()).results || []; } catch { return []; } };
  const one = async (sql, ...args) => (await q(sql, ...args))[0] || {};
  const days = rangeDays(startDay > today ? today : startDay, today);   // never empty (charts need at least one day)
  const [firsts, visitRows, sharesMade, clicks, unlocks, sharesToday, clicksToday, unlocksToday] = await Promise.all([
    q(`SELECT first_day AS day, COUNT(*) AS n FROM visitors WHERE ${PAXLE_TEST_UID} GROUP BY 1`),
    q(`SELECT v.day, COUNT(*) AS visitors, SUM(CASE WHEN u.first_day = v.day OR u.first_day IS NULL THEN 1 ELSE 0 END) AS neu
         FROM visit_days v LEFT JOIN visitors u ON u.uid = v.uid WHERE v.${PAXLE_TEST_UID} GROUP BY v.day`),
    one(`SELECT COUNT(*) AS n FROM shares WHERE player_id NOT LIKE 'test-%'`),
    one(`SELECT COUNT(*) AS n, COUNT(DISTINCT COALESCE(uid, visitor_hash)) AS u FROM share_clicks`),
    one(`SELECT COUNT(*) AS n FROM archive_unlocks WHERE ${PAXLE_TEST_UID}`),
    q(`SELECT created_at FROM shares WHERE player_id NOT LIKE 'test-%'`),
    q(`SELECT ts, COALESCE(uid, visitor_hash) AS who FROM share_clicks`),
    q(`SELECT unlocked_at FROM archive_unlocks WHERE ${PAXLE_TEST_UID}`),
  ]);
  const newByDay = new Map(firsts.map((r) => [r.day, r.n]));
  const lastSeenToday = (await q(`SELECT last_seen FROM visitors WHERE ${PAXLE_TEST_UID} AND last_seen >= ?1`, Date.now() - 26 * 3600 * 1000))
    .filter((r) => ptDate(r.last_seen) === today).length;
  const visitByDay = new Map(visitRows.map((r) => [r.day, r]));
  const visitorsNew = days.map((d) => newByDay.get(d) || 0);
  // visit_days started 2026-11-27 ~12:10 PM MT; for today also count uids the worker saw today (visitors.last_seen), whichever is larger
  const visitorsOn = (d) => { const r = visitByDay.get(d); const v = r ? r.visitors : 0; return d === today ? Math.max(v, lastSeenToday) : v; };
  const visitorsRet = days.map((d) => Math.max(0, visitorsOn(d) - (newByDay.get(d) || 0)));
  const finishers = newVsReturning(pxRows, days);
  const onDay = (rows, key) => rows.filter((r) => ptDate(r[key]) === today);
  const pxToday = (pxRows || []).filter((r) => ptDate(r.created_at) === today);
  const areas = new Map();
  for (const r of pxToday) { const a = r.area || 'unknown'; if (!areas.has(a)) areas.set(a, new Set()); areas.get(a).add(r.player_id); }
  const topAreas = [...areas].map(([area, s]) => ({ area, players: s.size })).sort((a, b) => b.players - a.players || a.area.localeCompare(b.area)).slice(0, 8);
  const pxUids = new Set((pxRows || []).filter((r) => r.uid).map((r) => String(r.uid)));
  const pxUidsToday = new Set(pxToday.filter((r) => r.uid).map((r) => String(r.uid)));
  const kyUids = new Set((kyUidRows || []).map((r) => String(r.uid)));
  const kyUidsToday = new Set((kyUidRows || []).filter((r) => ptDate(r.created_at) === today).map((r) => String(r.uid)));
  return {
    days,
    visitors: { new: visitorsNew, returning: visitorsRet },
    finishers,
    today: {
      visitors: visitorsOn(today),
      newVisitors: newByDay.get(today) || 0,
      finishers: new Set(pxToday.map((r) => r.player_id)).size,
      sharesMade: onDay(sharesToday, 'created_at').length,
      shareClicks: new Set(onDay(clicksToday, 'ts').map((r) => r.who)).size,
      sharePlays: pxToday.filter(isSharePlay).length,
      archiveUnlocks: onDay(unlocksToday, 'unlocked_at').length,
      crossGame: [...pxUidsToday].filter((u) => kyUidsToday.has(u)).length,
    },
    all: {
      visitors: firsts.reduce((n, r) => n + r.n, 0),
      finishers: new Set((pxRows || []).map((r) => r.player_id)).size,
      sharesMade: sharesMade.n || 0,
      shareClicks: clicks.u || 0,
      sharePlays: (pxRows || []).filter(isSharePlay).length,
      archiveUnlocks: unlocks.n || 0,
      crossGame: [...pxUids].filter((u) => kyUids.has(u)).length,
    },
    topAreas,
  };
}

function publicPayload(data) {
  return {
    today: data.today,
    totals: data.totals,
    days: data.days,
    players: data.players,
    shares: data.shares,
    dash: data.dash,
    cohort: data.cohort,
    weekSources: data.weekSources,
    day1Retention: data.day1Retention,
    paxle: data.paxleDetail,
    nudge: data.nudgeDetail,
  };
}

export async function handlePlayers(request, env, url) {
  const p = url.pathname.replace(/\/$/, '') || '/';
  if (p !== '/players' && p !== '/api/players') return null;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('method not allowed', { status: 405, headers: robots() });
  }
  let data;
  try {
    data = await loadStats(env);
  } catch {
    if (p === '/api/players') return json({ error: 'query failed' }, 500);
    return html(renderError(), 500);
  }
  if (p === '/api/players') return json(publicPayload(data));
  return html(renderPage(data));
}

function robots() {
  return { 'x-robots-tag': 'noindex, nofollow', 'cache-control': 'no-store' };
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...robots() },
  });
}

function html(body, status = 200) {
  return new Response(body, {
    status,
    headers: { 'content-type': 'text/html; charset=utf-8', ...robots() },
  });
}

const COLORS = {
  paxle: '#e07a3d',
  nudge: '#7fd1c7',
  kytheros: '#ffc21a',
  dash: '#a99bff',
  neu: '#4cd137',
  returning: '#7d9bff',
};

function renderPage(data) {
  const t = data.totals;
  const n = (v) => (v == null ? '—' : String(v));
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="referrer" content="no-referrer">
<title>Players</title>
<style>
  :root { --navy:#0b1030; --txt:#eef0ff; --muted:#9aa3d6; --gold:#ffc21a; --panel:#1a1f45; --edge:#3a4378; }
  * { box-sizing: border-box; }
  html, body { margin: 0; background: var(--navy); color: var(--txt); }
  body { font: 17px/1.4 system-ui, -apple-system, Segoe UI, sans-serif; padding: 24px 16px 48px; }
  main { max-width: 720px; margin: 0 auto; }
  h1 { font: 14px/1 'Press Start 2P', system-ui, sans-serif; color: var(--gold); letter-spacing: 1px; margin: 0 0 18px; }
  .totals { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; margin: 0 0 28px; }
  .tot { background: var(--panel); border: 2px solid var(--edge); border-radius: 12px; padding: 14px 14px 12px; }
  .tot .name { color: var(--muted); font-size: 14px; margin: 0 0 4px; }
  .tot .n { font: 28px/1.1 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: -0.5px; }
  .tot .today { color: var(--muted); font-size: 13px; margin-top: 6px; }
  h2 { font: 16px/1.2 system-ui, sans-serif; font-weight: 700; color: var(--txt); margin: 0 0 8px; }
  .chart { margin: 0 0 28px; background: var(--panel); border: 2px solid var(--edge); border-radius: 12px; padding: 12px 8px 8px; }
  .chart svg { display: block; width: 100%; height: auto; }
  .legend { display: flex; gap: 14px; flex-wrap: wrap; margin: 0 0 8px; padding: 0 6px; font-size: 13px; color: var(--muted); }
  .legend i { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 6px; vertical-align: -1px; }
  .legend i.sq { border-radius: 2px; }
  table.refs { width: 100%; border-collapse: collapse; font-size: 14px; }
  table.refs th, table.refs td { padding: 8px 8px; border-bottom: 1px solid var(--edge); vertical-align: top; }
  table.refs th { color: var(--muted); font-size: 12px; font-weight: 600; text-align: right; }
  table.refs td { text-align: right; font-variant-numeric: tabular-nums; }
  table.refs th:first-child, table.refs td:first-child { text-align: left; word-break: break-word; }
  table.refs tbody tr:last-child td { border-bottom: 0; }
  table.refs .empty { text-align: left; color: var(--muted); }
  table.refs .na { color: var(--muted); font-variant-numeric: normal; }
  table.retain td:last-child { width: 4.5em; }
  table.retain .nodata, table.retain .dash { color: var(--muted); }
</style>
</head>
<body>
<main>
  <h1>PLAYERS</h1>
  <div class="totals">
    <div class="tot">
      <div class="name">Paxle</div>
      <div class="n">${n(t.paxle)}</div>
      <div class="today">${t.paxleToday == null ? '' : t.paxleToday + ' today'}</div>
    </div>
    <div class="tot">
      <div class="name">Kytheros</div>
      <div class="n">${n(t.kytheros)}</div>
      <div class="today">${t.kytherosToday} today</div>
    </div>
    <div class="tot">
      <div class="name">Nudge</div>
      <div class="n">${n(t.nudge)}</div>
      <div class="today">${t.nudgeToday == null ? '' : t.nudgeToday + ' today'}</div>
    </div>
  </div>
  ${chartBlock('Players per day', data.days, [
    data.players.paxle ? { name: 'Paxle', color: COLORS.paxle, values: data.players.paxle, shape: 'circle' } : null,
    { name: 'Kytheros', color: COLORS.kytheros, values: data.players.kytheros, shape: 'square' },
    data.players.nudge ? { name: 'Nudge', color: COLORS.nudge, values: data.players.nudge, shape: 'circle' } : null,
  ])}
  ${chartBlock('Share-link plays', data.days, [
    data.shares.paxle ? { name: 'Paxle', color: COLORS.paxle, values: data.shares.paxle, shape: 'circle' } : null,
    { name: 'Kytheros', color: COLORS.kytheros, values: data.shares.kytheros, shape: 'square' },
    data.shares.nudge ? { name: 'Nudge', color: COLORS.nudge, values: data.shares.nudge, shape: 'circle' } : null,
  ])}
  ${chartBlock('Dash sign-ups', data.days, [
    { name: 'Total', color: COLORS.dash, values: data.dash, shape: 'circle' },
  ], t.dash)}
  ${chartBlock('Kytheros new vs returning', data.cohort.days, [
    { name: 'New', color: COLORS.neu, values: data.cohort.new, shape: 'circle' },
    { name: 'Returning', color: COLORS.returning, values: data.cohort.returning, shape: 'square' },
  ])}
  ${refsTable(data.weekSources)}
  ${retentionBlock(data.day1Retention)}
  ${paxleBlock(data.paxleDetail)}
  ${paxleBlock(data.nudgeDetail, 'Nudge')}
</main>
</body>
</html>`;
}

function paxleBlock(px, name = 'Paxle') {
  if (!px) return '';
  const isPaxle = name === 'Paxle';
  const row = (label, a, b) => `<tr><td>${esc(label)}</td><td>${a}</td><td>${b}</td></tr>`;
  const t = px.today, all = px.all;
  const areas = px.topAreas.length
    ? px.topAreas.map((r) => `<tr><td>${esc(r.area)}</td><td>${r.players}</td></tr>`).join('')
    : '<tr><td class="empty" colspan="2">No finishes yet today.</td></tr>';
  return `${chartBlock(`${name} visitors, new vs returning`, px.days, [
    { name: 'New', color: COLORS.neu, values: px.visitors.new, shape: 'circle' },
    { name: 'Returning', color: COLORS.returning, values: px.visitors.returning, shape: 'square' },
  ])}
  ${chartBlock(`${name} finishers, new vs returning`, px.days, [
    { name: 'New', color: COLORS.neu, values: px.finishers.new, shape: 'circle' },
    { name: 'Returning', color: COLORS.returning, values: px.finishers.returning, shape: 'square' },
  ])}
  <section class="chart">
  <h2>${name}</h2>
  <table class="refs">
    <thead><tr><th></th><th>Today</th><th>All time</th></tr></thead>
    <tbody>
      ${row('Visitors', t.visitors, all.visitors)}
      ${row('New visitors', t.newVisitors, '—')}
      ${row('Finishers', t.finishers, all.finishers)}
      ${row('Share links made', t.sharesMade, all.sharesMade)}
      ${row('Share link clicks (unique)', t.shareClicks, all.shareClicks)}
      ${row('Share-link plays', t.sharePlays, all.sharePlays)}
      ${isPaxle ? row('Archive unlocks', t.archiveUnlocks, all.archiveUnlocks) : ''}
      ${row('Also finished Kytheros', t.crossGame, all.crossGame)}
    </tbody>
  </table>
</section>
  <section class="chart">
  <h2>${name} finishers by area, today</h2>
  <table class="refs">
    <thead><tr><th>Area</th><th>Players</th></tr></thead>
    <tbody>${areas}</tbody>
  </table>
</section>`;
}

function retentionBlock(pairs) {
  const rows = (pairs || []).map((r) => {
    if (r.noData) {
      return `<tr><td>${esc(r.label)}</td><td class="nodata" colspan="2">no data</td></tr>`;
    }
    const counts = `${r.returned}/${r.first}`;
    const pct = r.pct == null ? '<span class="dash">—</span>' : `${r.pct}%`;
    return `<tr><td>${esc(r.label)}</td><td>${esc(counts)}</td><td>${pct}</td></tr>`;
  }).join('') || '<tr><td class="empty" colspan="3">No days to show.</td></tr>';
  return `<section class="chart">
  <h2>Day-1 return</h2>
  <div class="legend"><span>Target 10%</span></div>
  <table class="refs retain">
    <thead><tr><th>Days</th><th>Players</th><th>Rate</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
</section>`;
}

function refsTable(week) {
  const range = week?.start && week?.end
    ? `<div class="legend"><span>${esc(labelDay(week.start))} – ${esc(labelDay(week.end))}</span></div>`
    : '';
  const withNudge = (week?.rows || []).some((r) => 'nudge' in r);
  const cell = (v) => `<td>${v == null ? '<span class="na">n/a</span>' : v}</td>`;
  const body = (week?.rows || []).length
    ? week.rows.map((r) => `<tr><td>${esc(r.source)}</td>${cell(r.kytheros)}${cell(r.paxle)}${withNudge ? cell(r.nudge) : ''}<td>${r.total}</td></tr>`).join('')
    : `<tr><td class="empty" colspan="${withNudge ? 5 : 4}">No finishes in the last 7 days.</td></tr>`;
  return `<section class="chart">
  <h2>Referrals, last 7 days</h2>
  ${range}
  <table class="refs">
    <thead><tr><th>Source</th><th>Kytheros</th><th>Paxle</th>${withNudge ? '<th>Nudge</th>' : ''}<th>Total</th></tr></thead>
    <tbody>${body}</tbody>
  </table>
</section>`;
}

function chartBlock(title, days, series, total) {
  const lines = series.filter(Boolean);
  const legend = lines.length > 1
    ? `<div class="legend">${lines.map((s) => `<span><i class="${s.shape === 'square' ? 'sq' : ''}" style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>`
    : '';
  const head = total != null
    ? `<h2>${esc(title)}</h2><div class="legend"><span>Total ${total}</span></div>`
    : `<h2>${esc(title)}</h2>${legend}`;
  return `<section class="chart">${head}${lineChart(days, lines)}</section>`;
}

function lineChart(days, series) {
  const W = 640, H = 220, L = 36, R = 12, T = 12, B = 36;
  const iw = W - L - R, ih = H - T - B;
  const max = Math.max(1, ...series.flatMap((s) => s.values));
  const ymax = niceMax(max);
  const n = Math.max(days.length - 1, 1);
  const x = (i) => L + (days.length < 2 ? iw / 2 : (iw * i) / n);
  const y = (v) => T + ih - (ih * v) / ymax;
  const ticks = yTicks(ymax);
  const grid = ticks.map((v) => {
    const yy = y(v).toFixed(1);
    return `<line x1="${L}" y1="${yy}" x2="${W - R}" y2="${yy}" stroke="#2a3270" stroke-width="1"/>
      <text x="${L - 6}" y="${Number(yy) + 4}" fill="#9aa3d6" font-size="11" text-anchor="end">${v}</text>`;
  }).join('');
  const xLabels = xLabelIdx(days.length).map((i) => {
    const xx = x(i).toFixed(1);
    return `<text x="${xx}" y="${H - 10}" fill="#9aa3d6" font-size="11" text-anchor="middle">${esc(labelDay(days[i]))}</text>`;
  }).join('');
  const paths = series.map((s) => {
    const pts = s.values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
    const dots = s.values.map((v, i) => {
      const cx = x(i).toFixed(1), cy = y(v).toFixed(1);
      return s.shape === 'square'
        ? `<rect x="${(Number(cx) - 3).toFixed(1)}" y="${(Number(cy) - 3).toFixed(1)}" width="6" height="6" fill="${s.color}"/>`
        : `<circle cx="${cx}" cy="${cy}" r="3" fill="${s.color}"/>`;
    }).join('');
    return `<polyline fill="none" stroke="${s.color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${pts}"/>${dots}`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(series.map((s) => s.name).join(', '))}">${grid}${xLabels}${paths}</svg>`;
}

function xLabelIdx(n) {
  if (n <= 1) return [0];
  if (n <= 8) return [...Array(n).keys()];
  const want = 5;
  const out = [];
  for (let i = 0; i < want; i++) out.push(Math.round((i * (n - 1)) / (want - 1)));
  return [...new Set(out)];
}

function labelDay(ymd) {
  const [y, m, d] = ymd.split('-');
  return `${Number(m)}/${Number(d)}`;
}

function niceMax(v) {
  if (v <= 5) return 5;
  const pad = v * 1.1;
  const candidates = [5, 10, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200, 250, 300, 400, 500];
  for (const c of candidates) if (c >= pad) return c;
  const mag = Math.pow(10, Math.floor(Math.log10(pad)));
  return Math.ceil(pad / mag) * mag;
}

function yTicks(max) {
  const count = 5;
  const step = max / count;
  const out = [];
  for (let i = 0; i <= count; i++) out.push(Math.round(step * i));
  return out;
}

function renderError() {
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>Players</title>
<style>body{font-family:system-ui,sans-serif;background:#0b1030;color:#eef0ff;padding:48px 24px;}</style>
</head><body><h1>Players</h1><p>Counts could not load just now.</p></body></html>`;
}

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
