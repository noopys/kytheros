import { generateCalendarFeed, validTimeZone, calendarUaFamily, handleCalendarFeed, calendarFeedHeaders } from '../worker/calendar.js';
import { puzzleNumber } from '../src/core.js';

const assert = (cond, msg) => { if (!cond) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('OK', msg); };

assert(validTimeZone('America/Los_Angeles') === 'America/Los_Angeles', 'valid IANA accepted');
assert(validTimeZone('America/Los_Angeles;X-EVIL=1') === null, 'ics-injection tz rejected');
assert(validTimeZone('America/Los_Angeles\nBEGIN:VEVENT') === null, 'CRLF tz rejected');
assert(validTimeZone('Not/A_Real_Zone') === null, 'unknown IANA rejected');
assert(calendarUaFamily('Google-Calendar-Importer') === 'Google', 'ua Google');
assert(calendarUaFamily('CalendarAgent/1.0 CFNetwork') === 'Apple', 'ua Apple calendar agent');
assert(calendarUaFamily('Mozilla/5.0 (Macintosh) AppleWebKit/605') === 'other', 'Safari is not Apple calendar');

const now = Date.parse('2026-12-05T20:00:00.000Z');
const zoned = generateCalendarFeed('America/Los_Angeles', now);
const floating = generateCalendarFeed(null, now);
const unfold = (s) => s.replace(/\r\n /g, '');

assert(zoned.startsWith('BEGIN:VCALENDAR') && zoned.trim().endsWith('END:VCALENDAR'), 'zoned is VCALENDAR');
assert(zoned.includes('\r\n') && !zoned.replace(/\r\n/g, '').includes('\n'), 'CRLF only');
assert((zoned.match(/BEGIN:VEVENT/g) || []).length === 14, '14 events');
assert(zoned.includes('PRODID:-//Kytheros//Daily Puzzle Reminder//EN'), 'PRODID');
assert(zoned.includes('VERSION:2.0'), 'VERSION');
assert(zoned.includes('METHOD:PUBLISH'), 'METHOD:PUBLISH');
assert(zoned.includes('X-WR-CALNAME:Kytheros Daily Puzzles'), 'X-WR-CALNAME');
assert(zoned.includes('X-WR-TIMEZONE:America/Los_Angeles'), 'X-WR-TIMEZONE');
assert(zoned.includes('BEGIN:VTIMEZONE') && zoned.includes('TZID:America/Los_Angeles'), 'VTIMEZONE');
assert(/DTSTAMP:\d{8}T\d{6}Z/.test(zoned), 'DTSTAMP UTC');
assert(/DTSTART;TZID=America\/Los_Angeles:20261205T090000/.test(unfold(zoned)), '9:00 PT');
assert(/DTEND;TZID=America\/Los_Angeles:20261205T090500/.test(unfold(zoned)), '9:05 PT');
assert(zoned.includes('BEGIN:VALARM') && zoned.includes('TRIGGER:PT0M'), 'VALARM at start');
assert(!floating.includes('X-WR-TIMEZONE') && !floating.includes('BEGIN:VTIMEZONE'), 'floating has no zone');
assert(unfold(zoned).includes("six number trivia questions!\\n\\nhttps://kytheros.app/?utm_source=calendar"), 'escaped description');
assert(zoned.split('\r\n').every((l) => l.length <= 75), 'folded at 75');

const day0 = puzzleNumber(new Date('2026-12-05T17:00:00.000Z'));
assert(zoned.includes(`UID:kytheros-daily-${day0}@kytheros.app`), `stable UID day ${day0}`);

const get = handleCalendarFeed(new URL('https://kytheros.app/daily.ics?tz=America/Los_Angeles'), 'GET');
const head = handleCalendarFeed(new URL('https://kytheros.app/daily.ics?tz=America/Los_Angeles'), 'HEAD');
const getBody = await get.text();
const headBody = await head.text();
assert(get.status === 200 && head.status === 200, 'GET and HEAD are 200');
assert(get.headers.get('content-type') === 'text/calendar; charset=utf-8', 'GET content-type');
assert(head.headers.get('content-type') === 'text/calendar; charset=utf-8', 'HEAD content-type');
assert(get.headers.get('content-disposition') === null && head.headers.get('content-disposition') === null, 'no content-disposition');
assert(headBody === '', 'HEAD has no body');
assert(getBody.startsWith('BEGIN:VCALENDAR') && getBody.includes('METHOD:PUBLISH'), 'GET body is the feed');
assert(get.headers.get('content-length') === String(new TextEncoder().encode(getBody).byteLength), 'GET content-length matches body');
assert(head.headers.get('content-length') === get.headers.get('content-length'), 'HEAD content-length matches GET');
assert(get.headers.get('cache-control') === 'public, max-age=3600', 'cache-control');

const bareBody = await handleCalendarFeed(new URL('https://kytheros.app/daily.ics'), 'GET').text();
assert(bareBody.startsWith('BEGIN:VCALENDAR') && !bareBody.includes('X-WR-TIMEZONE'), 'bare feed is floating');

// Subscribe-link shapes (kept here so a typo in the undocumented paths cannot ship unnoticed).
function links(host, origin, tz) {
  const q = tz ? `?tz=${encodeURIComponent(tz)}` : '';
  const httpsUrl = `${origin}/daily.ics${q}`;
  const webcalUrl = `webcal://${host}/daily.ics${q}`;
  return {
    google: `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcalUrl)}`,
    outlook: `https://outlook.live.com/calendar/0/addfromweb/?url=${encodeURIComponent(httpsUrl)}&name=${encodeURIComponent('Kytheros')}`,
    apple: webcalUrl,
  };
}
const L = links('kytheros.app', 'https://kytheros.app', 'America/Los_Angeles');
assert(L.google === 'https://calendar.google.com/calendar/render?cid=webcal%3A%2F%2Fkytheros.app%2Fdaily.ics%3Ftz%3DAmerica%252FLos_Angeles', 'Google render?cid= webcal form');
assert(!L.google.includes('cid=https') && !L.google.includes('cid=http%3A'), 'Google cid is not https');
assert(L.outlook === 'https://outlook.live.com/calendar/0/addfromweb/?url=https%3A%2F%2Fkytheros.app%2Fdaily.ics%3Ftz%3DAmerica%252FLos_Angeles&name=Kytheros', 'Outlook addfromweb with name');
assert(!L.outlook.includes('addcalendar'), 'Outlook is not the dead addcalendar path');
assert(L.apple === 'webcal://kytheros.app/daily.ics?tz=America%2FLos_Angeles', 'Apple webcal');
assert(calendarFeedHeaders(12)['content-type'] === 'text/calendar; charset=utf-8', 'shared headers');
