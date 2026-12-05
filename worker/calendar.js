// Calendar subscription feed for Kytheros daily reminders.
// /daily.ics            floating 9:00–9:05, no TZID, no X-WR-TIMEZONE
// /daily.ics?tz=<IANA>  9:00–9:05 in that zone (TZID + VTIMEZONE + X-WR-TIMEZONE)
import { puzzleNumber, dateForPuzzle } from '../src/core.js';

const SITE = 'https://kytheros.app';
const DAYS = 14;
const TZ_RE = /^[A-Za-z0-9_+-]{1,32}(?:\/[A-Za-z0-9_+-]{1,32}){0,2}$/;

/** Which calendar app fetched the feed. Chrome and Safari both contain "AppleWebKit", so Apple is only the calendar agents. */
export function calendarUaFamily(ua) {
  const s = String(ua || '');
  if (/outlook|microsoft/i.test(s)) return 'Microsoft';
  if (/google/i.test(s)) return 'Google';
  if (/calendaragent|dataaccessd|cfnetwork/i.test(s)) return 'Apple';
  return 'other';
}

/** IANA zone the runtime actually accepts, or null. */
export function validTimeZone(tz) {
  if (typeof tz !== 'string' || !TZ_RE.test(tz) || tz === 'local') return null;
  try {
    Intl.DateTimeFormat('en-US', { timeZone: tz }).format(0);
    return tz;
  } catch {
    return null;
  }
}

function pad(n) { return String(n).padStart(2, '0'); }

function partsIn(timeZone, ms) {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const o = {};
  for (const { type, value } of dtf.formatToParts(new Date(ms))) {
    if (type !== 'literal') o[type] = value;
  }
  let h = +o.hour;
  if (h === 24) h = 0;
  return { y: +o.year, m: +o.month, d: +o.day, h, min: +o.minute, s: +o.second };
}

/** UTC ms for a wall-clock time in an IANA zone. */
function wallToMs(timeZone, y, mo, d, h = 0, min = 0, s = 0) {
  let guess = Date.UTC(y, mo - 1, d, h, min, s);
  for (let i = 0; i < 6; i++) {
    const p = partsIn(timeZone, guess);
    const want = Date.UTC(y, mo - 1, d, h, min, s);
    const got = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s);
    if (want === got) return guess;
    guess += want - got;
  }
  return guess;
}

/** Local minus UTC, in minutes (America/Denver in winter is -420). */
function offsetMinutes(timeZone, ms) {
  const p = partsIn(timeZone, ms);
  const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s);
  return Math.round((asUtc - ms) / 60000);
}

function formatOffset(mins) {
  const sign = mins >= 0 ? '+' : '-';
  const a = Math.abs(mins);
  return `${sign}${pad(Math.floor(a / 60))}${pad(a % 60)}`;
}

function tzAbbrev(timeZone, ms) {
  const dtf = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'short' });
  const name = dtf.formatToParts(new Date(ms)).find((p) => p.type === 'timeZoneName')?.value || 'LMT';
  const clean = name.replace(/[^A-Za-z0-9+-]/g, '');
  return clean || 'LMT';
}

function formatStamp(ms = Date.now()) {
  return new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function formatWall(y, m, d, h, min, s) {
  return `${y}${pad(m)}${pad(d)}T${pad(h)}${pad(min)}${pad(s)}`;
}

function addCalendarDays(y, m, d, n) {
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}

function icsText(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
}

function eventBody(day, dtstart, dtend) {
  const uid = `kytheros-daily-${day}@kytheros.app`;
  const url = `${SITE}/?utm_source=calendar`;
  const title = `Kytheros #${day}: today's puzzle`;
  const description = `Play today's Kytheros puzzle: six number trivia questions!\\n\\n${url}`;
  return [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${formatStamp()}`,
    dtstart,
    dtend,
    `SUMMARY:${icsText(title)}`,
    `DESCRIPTION:${description}`,
    `URL:${url}`,
    'TRANSP:TRANSPARENT',
    'STATUS:CONFIRMED',
    'SEQUENCE:0',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsText(title)}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
  ].join('\r\n');
}

/** One observance per distinct offset in the window. One-time (no RRULE): the feed is only 14 days and refreshes daily. */
function vtimezone(timeZone, instants) {
  const samples = instants.map((ms) => ({ ms, off: offsetMinutes(timeZone, ms), name: tzAbbrev(timeZone, ms) }));
  const blocks = [];
  for (const s of samples) {
    const last = blocks[blocks.length - 1];
    if (!last || last.off !== s.off) blocks.push({ ...s });
  }
  const lines = ['BEGIN:VTIMEZONE', `TZID:${timeZone}`, `X-LIC-LOCATION:${timeZone}`];
  blocks.forEach((b, i) => {
    const higher = blocks.some((o) => o.off > b.off);
    const lower = blocks.some((o) => o.off < b.off);
    const kind = lower && !higher ? 'DAYLIGHT' : 'STANDARD';
    let start = '19700101T000000';
    let from = b.off;
    if (i > 0) {
      const prev = blocks[i - 1];
      let lo = prev.ms, hi = b.ms;
      while (hi - lo > 60 * 1000) {
        const mid = Math.floor((lo + hi) / 2);
        if (offsetMinutes(timeZone, mid) === prev.off) lo = mid;
        else hi = mid;
      }
      const p = partsIn(timeZone, hi);
      start = formatWall(p.y, p.m, p.d, p.h, p.min, p.s);
      from = prev.off;
    }
    lines.push(
      `BEGIN:${kind}`,
      `DTSTART:${start}`,
      `TZOFFSETFROM:${formatOffset(from)}`,
      `TZOFFSETTO:${formatOffset(b.off)}`,
      `TZNAME:${b.name}`,
      `END:${kind}`,
    );
  });
  lines.push('END:VTIMEZONE');
  return lines.join('\r\n');
}

function floatingFeed(now = Date.now()) {
  const today = puzzleNumber(new Date(now));
  const events = [];
  for (let i = 0; i < DAYS; i++) {
    const day = today + i;
    // dateForPuzzle is the Pacific date that puzzle goes live. Floating events use that date at 09:00 with no zone.
    const iso = dateForPuzzle(day);
    const [y, m, d] = iso.split('-');
    const stamp = `${y}${m}${d}`;
    events.push(eventBody(day, `DTSTART:${stamp}T090000`, `DTEND:${stamp}T090500`));
  }
  return wrap(events, null);
}

function zonedFeed(timeZone, now = Date.now()) {
  const today = partsIn(timeZone, now);
  const events = [];
  const instants = [];
  for (let i = 0; i < DAYS; i++) {
    const { y, m, d } = addCalendarDays(today.y, today.m, today.d, i);
    const startMs = wallToMs(timeZone, y, m, d, 9, 0, 0);
    const day = puzzleNumber(new Date(startMs));
    const wall = formatWall(y, m, d, 9, 0, 0);
    const end = formatWall(y, m, d, 9, 5, 0);
    instants.push(startMs);
    events.push(eventBody(
      day,
      `DTSTART;TZID=${timeZone}:${wall}`,
      `DTEND;TZID=${timeZone}:${end}`,
    ));
  }
  return wrap(events, vtimezone(timeZone, instants), timeZone);
}

/** Fold at 75 octets (RFC 5545). Content here is ASCII. */
function fold(ics) {
  return ics.split('\r\n').map((line) => {
    if (line.length <= 75) return line;
    let out = line.slice(0, 75);
    for (let i = 75; i < line.length; i += 74) out += '\r\n ' + line.slice(i, i + 74);
    return out;
  }).join('\r\n');
}

function wrap(events, vtz, timeZone) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kytheros//Daily Puzzle Reminder//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Kytheros Daily Puzzles',
    'X-WR-CALDESC:Daily reminders for the Kytheros number trivia game',
  ];
  if (timeZone) lines.push(`X-WR-TIMEZONE:${timeZone}`);
  lines.push('REFRESH-INTERVAL;VALUE=DURATION:P1D', 'X-PUBLISHED-TTL:PT1H');
  if (vtz) lines.push(vtz);
  lines.push(...events, 'END:VCALENDAR');
  return fold(lines.join('\r\n')) + '\r\n';
}

export function generateCalendarFeed(rawTz, now = Date.now()) {
  const timeZone = validTimeZone(rawTz);
  return timeZone ? zonedFeed(timeZone, now) : floatingFeed(now);
}

export function calendarFeedHeaders(byteLength) {
  return {
    'content-type': 'text/calendar; charset=utf-8',
    'cache-control': 'public, max-age=3600',
    'content-length': String(byteLength),
  };
}

export function handleCalendarFeed(url, method = 'GET') {
  const ics = generateCalendarFeed(url.searchParams.get('tz'));
  const bytes = new TextEncoder().encode(ics);
  const headers = calendarFeedHeaders(bytes.byteLength);
  // HEAD must use the same headers and no body. Skip Content-Disposition: attachment;
  // Google's fetcher (and other subscribers) treat that as a file download, not a feed.
  if (method === 'HEAD') return new Response(null, { status: 200, headers });
  return new Response(ics, { status: 200, headers });
}
