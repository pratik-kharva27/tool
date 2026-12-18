import {webVtt, searchTranscript} from './transcript';
const lines = [{speaker:'Ana',text:'<a> & b\n\nnext',time:100},{speaker:'Tom',text:'Hello',time:1100}];
test('search matches speaker and words',()=>{
  expect(searchTranscript(lines,' ANA ')).toEqual([lines[0]]);
  expect(searchTranscript(lines,'hello')).toEqual([lines[1]]);
});
test('cue times and escaped text',()=>{
  expect(webVtt(lines)).toBe('WEBVTT\n\n00:00:00.000 --> 00:00:01.000\nAna: &lt;a&gt; &amp; b next\n\n00:00:01.000 --> 00:00:06.000\nTom: Hello\n\n');
});
