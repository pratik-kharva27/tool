const stamp = date => date.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
const escapeText = text => text.replace(/\\/g, '\\\\').replace(/\r\n?|\n/g, '\\n').replace(/[,;]/g, '\\$&');

function fold(line) {
  const encoder = new TextEncoder();
  let output = '', length = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (length + size > 75) {
      output += '\r\n ';
      length = 1;
    }
    output += char;
    length += size;
  }
  return output;
}

export function invitation(meeting, origin) {
  const start = new Date(meeting.scheduledAt);
  const end = new Date(start.getTime() + meeting.duration * 60000);
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//RemoteConnect//Meetings//EN',
    'BEGIN:VEVENT', 'UID:' + meeting.meetingId + '@remoteconnect',
    'DTSTAMP:' + stamp(new Date()), 'DTSTART:' + stamp(start), 'DTEND:' + stamp(end),
    'SUMMARY:' + escapeText(meeting.title), 'URL:' + origin + '/meeting/' + meeting.meetingCode,
    'DESCRIPTION:Meeting code ' + meeting.meetingCode,
    'BEGIN:VALARM', 'TRIGGER:-PT10M', 'ACTION:DISPLAY', 'DESCRIPTION:Meeting starts in 10 minutes',
    'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', '',
  ].map(fold).join('\r\n');
}

export function saveFile(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export function saveInvite(meeting, origin) {
  saveFile(new Blob([invitation(meeting, origin)], { type: 'text/calendar;charset=utf-8' }),
    meeting.meetingCode + '.ics');
}
