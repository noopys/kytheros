// Calendar subscription feed for Kytheros daily reminders
import { puzzleNumber, dateForPuzzle } from '../src/core.js';

const SITE = 'https://kytheros.app';

/**
 * Generate a stable UID for a daily puzzle event
 * Format: kytheros-daily-{number}@kytheros.app
 */
function generateEventUid(day) {
  return `kytheros-daily-${day}@kytheros.app`;
}

/**
 * Format a date as YYYYMMDD for iCalendar DATE
 */
function formatIcalDate(isoDate) {
  return isoDate.replace(/-/g, '');
}

/**
 * Generate iCalendar VEVENT for one day's reminder
 * - 5 minutes at 9:00 AM floating local time (no TZID)
 * - TRANSP:TRANSPARENT (doesn't block calendar)
 * - Stable UID per day
 * - VALARM for 9:00 AM (many clients ignore for subscribed calendars)
 */
function generateEvent(day) {
  const dateIso = dateForPuzzle(day);
  const dateIcal = formatIcalDate(dateIso);
  const uid = generateEventUid(day);
  const url = `${SITE}/?utm_source=calendar`;
  const title = `Kytheros #${day}: today's puzzle`;
  const description = `Play today's Kytheros puzzle: six number trivia questions!\\n\\n${url}`;
  
  // Floating time: 9:00 AM local time wherever the subscriber is
  const dtstart = `${dateIcal}T090000`;
  const dtend = `${dateIcal}T090500`; // 5 minutes
  const dtstamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  
  return [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtstamp}`,
    `DTSTART:${dtstart}`,
    `DTEND:${dtend}`,
    `SUMMARY:${title}`,
    `DESCRIPTION:${description}`,
    `URL:${url}`,
    'TRANSP:TRANSPARENT',
    'STATUS:CONFIRMED',
    'SEQUENCE:0',
    // VALARM at event time (9:00 AM) - note: many clients ignore alarms on subscribed calendars
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${title}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
  ].join('\r\n');
}

/**
 * Generate full iCalendar feed with next 14 days of events
 */
export function generateCalendarFeed() {
  const today = puzzleNumber(new Date());
  const events = [];
  
  // Generate 14 days starting from today
  for (let i = 0; i < 14; i++) {
    const day = today + i;
    events.push(generateEvent(day));
  }
  
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kytheros//Daily Puzzle Reminder//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Kytheros Daily Puzzles',
    'X-WR-CALDESC:Daily reminders for the Kytheros number trivia game',
    'X-WR-TIMEZONE:America/Los_Angeles',
    'REFRESH-INTERVAL;VALUE=DURATION:P1D',
    'X-PUBLISHED-TTL:PT1H',
    ...events,
    'END:VCALENDAR',
  ];
  
  return lines.join('\r\n') + '\r\n';
}

/**
 * Handle /daily.ics requests
 */
export function handleCalendarFeed(request) {
  const ics = generateCalendarFeed();
  
  return new Response(ics, {
    status: 200,
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="kytheros-daily.ics"',
      'Cache-Control': 'public, max-age=3600', // Cache for 1 hour
    },
  });
}
