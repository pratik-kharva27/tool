import React, { useEffect, useState } from 'react';
import api from '../config/api';
import { saveFile } from '../services/calendar';

const root='/files/library';
const field='rounded bg-dark-700 p-2 max-w-full';
const button='rounded bg-primary-600 px-3 py-2 text-white disabled:opacity-50';

function useLibrary(path) {
  const [data,setData]=useState(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [revision,reload]=useState(0);
  useEffect(()=>{
    let current=true;
    api.get(path).then(r=>{ if(current) setData(r.data); })
      .catch(()=>{if(current) setError('Could not load this list. Try again.');});
    return ()=>{current=false;};
  },[path,revision]);
  async function change(task) {
    if(busy) return;
    setError('');
    setBusy(true);
    try { await task(); reload(n=>n+1); }
    catch(e){setError(e.response?.data?.error || 'Could not complete this action. Refresh and try again.');}
    finally {setBusy(false);}
  }
  return {data,busy,change,notice:error && <p role="alert" className="text-red-400">{error}</p>};
}

export function SharedFolders() {
  const {data,notice,change}=useLibrary(root+'/shared');
  const [folder,setFolder]=useState('');
  return <section className="space-y-2 text-sm">
    <button className={field} onClick={()=>change(async()=>setFolder(''))}>Refresh shared folders</button>
    {notice}
    {data?.length===0 && <p>No folders have been shared with you.</p>}
    {data?.map(d=><div key={d.id}>
      <button className="text-primary-400" onClick={()=>setFolder(folder===d.id?'':d.id)}>{d.name} &middot; {d.email}</button>
      {folder===d.id && <Downloads id={d.id} />}
    </div>)}
  </section>;
}

function Downloads({id}) {
  const path=root+'/shared/'+id;
  const {data,change,notice}=useLibrary(path);
  return <div className="p-3">{notice}
    {data?.length===0 && <p>This folder is empty.</p>}
    {data?.map(file=><button key={file.id} className="block py-2 underline" onClick={()=>change(async()=>{
      const result=await api.get(path+'/'+file.id,{responseType:'blob'});
      saveFile(result.data,file.original_name);
    })}>Download {file.original_name}</button>)}
  </div>;
}

export function FolderReaders({id}) {
  const path=root+'/folders/'+id+'/readers';
  const {data,change,busy,notice}=useLibrary(path);
  const [email,setEmail]=useState('');
  return <section className="space-y-2 rounded-lg bg-dark-800 p-4 text-sm">
    <h2 className="font-semibold">Share this folder</h2>
    <p>Colleagues can download current and future files in this folder. They cannot edit them.</p>
    <form className="flex flex-wrap gap-2" onSubmit={e=>{
      e.preventDefault();
      change(async()=>{await api.post(path,{email}); setEmail('');});
    }}>
      <input required className={field} type="email" placeholder="Colleague email" value={email} onChange={e=>setEmail(e.target.value)} />
      <button disabled={busy} className={button}>Give read access</button>
    </form>{notice}
    {data?.map(p=><p key={p.id}>{p.email} <button className="underline" onClick={()=>change(()=>api.delete(path+'/'+p.id))}>Remove access</button></p>)}
  </section>;
}

export function ManageFile({file,refresh,close}) {
  const path=root+'/manage/'+file.id;
  const {data,busy,notice,change}=useLibrary(path);
  const [hours,setHours]=useState(24);
  const [created,setCreated]=useState(null);
  const [copied,setCopied]=useState(false);
  const link=created && new URL(api.defaults.baseURL+'/shared/'+created.code,window.location.href).href;
  function replace(task) {
    if(!window.confirm('Change the current version? This revokes existing public links. Folder readers and chat recipients will see the updated file.')) return;
    change(async()=>{await task(); setCreated(null); await refresh();});
  }
  return <section className="space-y-3 bg-dark-800 rounded-lg p-4 text-sm break-words">
    <button className="float-right underline" onClick={close}>Close file settings</button>
    <h2 className="font-semibold">{file.original_name}</h2>
    {notice}
    <fieldset disabled={busy} className="space-y-3 min-w-0">
      <h3 className="font-semibold">Expiring download link</h3>
      <p>Anyone with the link can download this file. Copy it now. You can revoke it below.</p>
      <select className={field} aria-label="Link lifetime" value={hours} onChange={e=>setHours(Number(e.target.value))}>
        <option value={1}>1 hour</option><option value={24}>1 day</option><option value={168}>7 days</option>
      </select>{' '}
      <button className={button} onClick={()=>change(async()=>{
        setCreated((await api.post(path+'/links',{hours})).data);setCopied(false);
      })}>Create link</button>
      {link && <div><input className={field+' w-full'} aria-label="Download link" readOnly value={link} onFocus={e=>e.target.select()} />
        <button onClick={async()=>{try{await navigator.clipboard.writeText(link);setCopied(true);}catch{window.alert('Select the link and copy it manually.');}}}>{copied?'Copied':'Copy link'}</button></div>}
      {data?.links.map(item=><p key={item.id}>Link {item.id.slice(0,6)} expires {new Date(item.expires_at).toLocaleString()}{' '}
        <button className="underline" onClick={()=>change(async()=>{await api.delete(path+'/links/'+item.id);if(created?.id===item.id)setCreated(null);})}>Revoke link</button></p>)}
      <h3 className="font-semibold">Version history</h3>
      <p>Choose a replacement with the same filename. Previous versions use storage until the file is permanently deleted.</p>
      <input aria-label="Upload new version" type="file" className="max-w-full" onChange={e=>{
        const next=e.target.files[0];e.target.value='';
        if(!next)return;
        const body=new FormData();body.append('file',next);
        replace(()=>api.post(path+'/versions',body,{headers:{'Content-Type':'multipart/form-data'}}));
      }} />
      {data?.versions.length===0 && <p>No earlier versions.</p>}
      {data?.versions.map(item=><p key={item.id}>Archived {new Date(item.saved_at).toLocaleString()} &middot; {item.size_bytes} bytes{' '}
        <button className="underline" onClick={()=>replace(()=>api.post(path+'/versions/'+item.id,{}))}>Restore version</button></p>)}
    </fieldset>
  </section>;
}
