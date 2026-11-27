// Unit check: the Dash SMS shows the question in Unicode sans-serif bold; header, link and invite line stay plain.
// Usage: node tests/sms-bold.mjs
import { smsText, smsBold, SMS_INVITE_LINE, DASH_LINK, personalLink } from '../worker/dash.js';
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const link = 'https://kytheros.app/d/AbC_123-xyzXYZ0987654321';
const t = smsText('How tall is Mt. Ab9? (in meters, é)', link);
ok(smsBold('Az09') === '\u{1D5D4}\u{1D607}\u{1D7EC}\u{1D7F5}', 'A z 0 9 -> sans-serif bold code points');
ok(t.includes('\u{1D5DB}\u{1D5FC}\u{1D604} \u{1D601}\u{1D5EE}\u{1D5F9}\u{1D5F9}'), 'question letters are bold ("How tall")');
ok(t.includes('\u{1D7F5}? (') && t.includes(', é)'), 'punctuation, spaces and accented letters unchanged');
ok(!/How tall/.test(t), 'no plain question text left');
ok(t.startsWith('Kytheros daily dash. Drop everything'), 'header line plain');
ok(t.includes('\n\n' + link + '\n\n'), 'link plain');
ok(t.endsWith(SMS_INVITE_LINE), 'invite line plain');
ok(DASH_LINK === 'https://kytheros.app/dash' && !DASH_LINK.includes('https://https://'), 'DASH_LINK is a full https URL');
ok(personalLink('AbC_123-xyzXYZ0987654321') === link && !personalLink('AbC_123-xyzXYZ0987654321').includes('https://https://'), 'personalLink is a full https URL, not doubled');
console.log(fails ? `${fails} FAILED` : 'all ok'); process.exit(fails ? 1 : 0);
