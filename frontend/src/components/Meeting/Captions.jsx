import React, { useEffect, useRef, useState } from 'react';
import { saveFile } from '../../services/calendar';
import { webVtt, searchTranscript } from './transcript';

export default function Captions({socket, muted, host, recording}) {
  const [open,show]=useState(false);
  const [active,setActive]=useState(false);
  const [lines,setLines]=useState([]);
  const [query,setQuery]=useState('');
  const matches=searchTranscript(lines,query);
  const [error,warn]=useState('');
  const [summary,setSummary]=useState('');
  const [busy,setBusy]=useState(false);
  const [lang,language]=useState(navigator.language || 'en-US');
  const recognizer=useRef(null);
  const stamp=line=>new Date(line.time).toLocaleTimeString()+' '+line.speaker+' - '+line.text;
  const transcript=lines.map(stamp).join('\n');
  function stop(){
    const rec=recognizer.current;
    recognizer.current=null;
    if(rec){ rec.onresult=null;rec.onend=null;rec.onerror=null;rec.abort(); }
    setActive(false);
  }
  useEffect(()=>{
    const receive=line=>setLines(old=>[...old.slice(-1999),line]);
    socket?.on('meeting:caption',receive);
    socket?.on('disconnect',stop);
    return ()=>{socket?.off('meeting:caption',receive);socket?.off('disconnect',stop);stop();};
  },[socket]);
  useEffect(()=>{ if(muted)stop(); },[muted]);
  function start(){
    const Engine=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!Engine)return warn('Speech recognition is unavailable in this browser. You can still read other speakers.');
    if(!socket?.connected)return warn('Reconnect to start captions.');
    if(!window.confirm('Your browser may send microphone audio to its speech service. Everyone here can save the text. Get consent before starting.'))return;
    warn('');
    try {
      const rec=new Engine();
      recognizer.current=rec;
      rec.lang=lang;
      rec.continuous=true;
      rec.interimResults=false;
      rec.onresult=e=>{
        const text=Array.from(e.results).slice(e.resultIndex).filter(r=>r.isFinal).map(r=>r[0].transcript).join(' ').trim();
        if(text && recognizer.current===rec && socket.connected)socket.emit('meeting:caption',text.slice(0,1500));
      };
      rec.onerror=()=>{stop();warn('Speech recognition stopped. Check your microphone and language.');};
      rec.onend=()=>{recognizer.current=null;setActive(false);};
      rec.start();
      setActive(true);
    } catch {stop();warn('Could not start captions.');}
  }
  async function summarize(){
    if(!window.Summarizer?.create)return warn('This browser has no built-in AI summarizer. Download the transcript instead.');
    if(!window.confirm('Summarize these captions with the browser AI? A model download may be required.'))return;
    let model;
    warn('');setBusy(true);
    try {
      model=await window.Summarizer.create({type:'key-points',format:'plain-text',length:'medium'});
      setSummary(await model.summarize(transcript));
    } catch {warn('Summary unavailable. Check browser support, model availability and transcript length.');}
    finally {model?.destroy?.();setBusy(false);}
  }
  return <div className="bg-dark-800 px-3 py-1 text-sm text-white">
    <div className="flex flex-wrap gap-4">
      <button onClick={()=>show(!open)}>{open?'Close captions':'Captions and transcript'}</button>
      {active && <button className="text-red-300" onClick={stop}>Stop sharing my captions</button>}
      {host && <label><input type="checkbox" disabled={recording.phase!=='idle'} checked={recording.archive} onChange={e=>recording.setArchive(e.target.checked)} /> Save recording to my account</label>}
    </div>
    {open && <div className="space-y-2 max-h-56 overflow-y-auto p-2">
      <p>Each speaker starts their own captions. Only the latest 2,000 lines received here are kept until you leave. Muting stops your captions.</p>
      {!active && <><input className="w-24 bg-dark-700 p-1" aria-label="Speech language code" value={lang} onChange={e=>language(e.target.value)} /> <button disabled={muted} onClick={start}>{muted?'Unmute to speak':'Share my captions'}</button></>}
      {error && <p role="alert">{error}</p>}
      <div className="flex gap-3 flex-wrap">
        <button disabled={!lines.length} onClick={()=>saveFile(new Blob([transcript],{type:'text/plain'}),'transcript.txt')}>Download transcript</button>
        <button disabled={!lines.length||busy} onClick={summarize}>{busy?'Summarizing...':'AI summary'}</button>
        <button disabled={!lines.length} onClick={()=>saveFile(new Blob([webVtt(lines)],{type:'text/vtt'}),'transcript.vtt')}>Download VTT</button>
        <button disabled={busy} onClick={()=>{setLines([]);setSummary('');setQuery('');}}>Clear my copy</button>
      </div>
      <p>Downloads include all retained lines. VTT timing is approximate and starts at the first retained caption.</p>
      <details>
        <summary>Transcript history ({lines.length})</summary>
        <input className="bg-dark-700 p-1" type="search" aria-label="Search transcript" placeholder="Search speaker or words" value={query} onChange={e=>setQuery(e.target.value)} />
        <div className="max-h-40 overflow-auto">
          {matches.length ? matches.map((line,i)=><p key={i}>{stamp(line)}</p>) : 'No captions found'}
        </div>
      </details>
      {summary && <p className="whitespace-pre-wrap">AI draft, check against the transcript. {summary}</p>}
      <div role="log">{lines.slice(-5).map((line,i)=><p key={i}>{stamp(line)}</p>)}</div>
    </div>}
  </div>;
}
