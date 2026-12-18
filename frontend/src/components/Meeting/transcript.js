function timestamp(ms) {
  const pad = n => String(n).padStart(2, '0');
  return [Math.floor(ms / 3600000), Math.floor(ms / 60000) % 60, Math.floor(ms / 1000) % 60]
    .map(pad).join(':') + '.' + String(ms % 1000).padStart(3, '0');
}

export function webVtt(lines) {
  const ordered = [...lines].sort((a,b) => a.time - b.time);
  return 'WEBVTT\n\n' + ordered.map((line,i) => {
    const start = line.time - ordered[0].time;
    const gap = ordered[i+1]?.time - line.time;
    const end = start + (gap > 0 ? Math.min(5000,gap) : 5000);
    const text = (line.speaker + ': ' + line.text).replace(/\s+/g,' ')
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    return timestamp(start) + ' --> ' + timestamp(end) + '\n' + text + '\n\n';
  }).join('');
}

export function searchTranscript(lines, query) {
  const term = query.trim().toLocaleLowerCase();
  return lines.filter(line => (line.speaker + ' ' + line.text).toLocaleLowerCase().includes(term));
}
