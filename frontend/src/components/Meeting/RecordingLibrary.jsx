import React, { useState, useEffect } from 'react';
import api from '../../config/api';

export default function RecordingLibrary() {
  const [items,list]=useState(null);
  const [url,play]=useState('');
  const [error,warn]=useState('');
  const [busy,setBusy]=useState(false);
  useEffect(()=>()=>{if(url)URL.revokeObjectURL(url);},[url]);
  async function perform(fn) {
    setBusy(true);warn('');
    try {await fn();} catch(e) {warn(e.response?.data?.retryAfter ? e.response.data.error : 'Could not load or update this recording. Check Files and try again.');}
    finally {setBusy(false);}
  }
  async function load(){list((await api.get('/meetings/library/recordings')).data.recordings);}
  return <section className="space-y-2">
    <button disabled={busy} className="text-primary-400" onClick={()=>items?(list(null),play('')):perform(load)}>{items?'Close recordings':'Recording library'}</button>
    {error && <p role="alert">{error}</p>}
    {items && <div className="rounded-xl bg-dark-800 p-4 space-y-3">
      <p>Server copies are stored in Files. Keep the original filename when importing a downloaded meeting recording.</p>
      {!items.length && <p>No server copies yet.</p>}
      {items.map(item=><div key={item.id} className="flex flex-wrap gap-3">
        <span>{item.title} &middot; {new Date(item.started_at).toLocaleString()}</span>
        <button disabled={busy} onClick={()=>perform(async()=>{
          const response=await api.get('/files/'+item.id+'/download',{responseType:'blob'});
          play(URL.createObjectURL(response.data.slice(0,response.data.size,item.original_name.endsWith('.mp4')?'video/mp4':'video/webm')));
        })}>Play recording</button>
        <button disabled={busy} onClick={()=>{if(window.confirm('Move this recording to the Files recycle bin?'))perform(async()=>{
          await api.delete('/files/'+item.id); play(''); await load();
        });}}>Move to bin</button>
      </div>)}
      {busy && <p>Loading...</p>}
      {url && <video controls className="w-full max-h-96" src={url} onError={()=>warn('This browser cannot play this format. Download it from Files.')} />}
    </div>}
  </section>;
}
