import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
const source = await readFile(new URL('../frontend/src/services/calendar.js', import.meta.url));
const { invitation } = await import('data:text/javascript;base64,' + source.toString('base64'));
const meeting = { meetingId: 'qa', meetingCode: 'abc-def-ghi', duration: 45,
  scheduledAt: '2031-05-02T05:15:00+05:30', title: 'Planning, design; notes\n' + 'Meet '.repeat(32) };
const file = invitation(meeting, 'https://staging.invalid');
test('time zone conversion and next-day finish', () => {
  assert(file.includes('DTSTART:20310501T234500Z\r\nDTEND:20310502T003000Z'));
});
test('calendar alarm and URL', () => {
  assert(file.includes('TRIGGER:-PT10M'));
  assert(file.includes('URL:https://staging.invalid/meeting/abc-def-ghi'));
});
test('escaped calendar text and line folding', () => {
  assert(file.includes('SUMMARY:Planning\\, design\\; notes\\nMeet'));
  for (const line of file.split('\r\n')) assert(Buffer.byteLength(line) <= 75);
});
