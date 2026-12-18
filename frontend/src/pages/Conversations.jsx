import React, { useEffect, useState } from 'react';
import api from '../config/api';
import { useSocket } from '../hooks/useSocket';
import { saveFile } from '../services/calendar';

const field = 'rounded-lg bg-dark-700 px-3 py-2 text-sm text-white max-w-full';
const action = 'rounded-lg bg-primary-600 px-3 py-2 text-sm text-white disabled:opacity-50';
const base = '/conversations';
const reactions = { like: 'Like', heart: 'Love', celebrate: 'Celebrate' };

export default function Conversations() {
  const socket = useSocket();
  const [{rooms,people,me}, setIndex] = useState({rooms:[],people:[]});
  const [room, select] = useState('');
  const [thread, setThread] = useState(null);
  const [kind, setKind] = useState('direct');
  const [error, setError] = useState('');
  const [files,setFiles] = useState([]);
  const [revision, refresh] = useState(0);
  const current = rooms.find(r => r.id === room);
  const name = id => people.find(p => p.id === id)?.name || 'Former member';
  const title = r => r.peer ? name(r.peer) : (r.kind === 'channel' ? '# ' : '') + r.title;
  const update = () => refresh(n => n+1);

  useEffect(() => {
    const events = ['connect','conversations:update'];
    events.forEach(event => socket?.on(event,update));
    document.addEventListener('visibilitychange',update);
    return () => {
      events.forEach(event => socket?.off(event,update));
      document.removeEventListener('visibilitychange',update);
    };
  },[socket]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const {data} = await api.get(base);
        if (!active) return;
        setIndex(data);
        if (!room) return;
        if (!data.rooms.some(r => r.id === room)) { select(''); return; }
        const response = await api.get(base+'/'+room);
        if (active) setThread({...response.data,room});
      } catch (e) {
        if (active) setError(e.response?.data?.error || 'Could not load chat. Try refreshing.');
      }
    }
    load();
    return () => { active=false; };
  },[room,revision]);

  async function perform(fn) {
    setError('');
    try { await fn(); update(); }
    catch (e) { setError(e.response?.data?.error || 'Could not complete that action. Please try again.'); }
  }

  function create(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    perform(async () => {
      const response = await api.post(base,{kind,title:form.get('title') || '',people:form.getAll('person')});
      select(response.data.id);
    });
  }

  return <div className="p-4 text-dark-200">
    <div className="flex justify-between mb-4"><h1 className="text-xl text-white font-semibold">Team chat</h1>
      <button onClick={update}>Refresh</button></div>
    {error && <p role="alert" className="text-red-400">{error}</p>}
    <div className="grid gap-4 md:grid-cols-3">
      <aside className="space-y-2">
        <button className={action} onClick={() => {select('');setThread(null);}}>New conversation</button>
        {rooms.map(r => <button key={r.id} onClick={() => select(r.id)}
          className={'block w-full text-left break-words p-2 rounded-lg '+(r.id===room?'bg-primary-700 text-white':'bg-dark-800')}>
          {title(r)} {r.unread>0 && <strong>({r.unread} unread)</strong>} {r.mentions>0 && <strong>@ You</strong>}
        </button>)}
      </aside>
      <section className="md:col-span-2 min-w-0 rounded-xl bg-dark-800 p-4">
        {!room ? <form onSubmit={create} className="space-y-3">
          <h2>Start a conversation</h2>
          <select aria-label="Conversation type" className={field} value={kind} onChange={e=>setKind(e.target.value)}>
            <option value="direct">Private message</option><option value="group">Private group</option>
            <option value="channel">Organization channel</option>
          </select>
          {kind!=='direct' && <input required className={field+' block'} maxLength={80} name="title" placeholder="Conversation name" />}
          {kind==='channel' ? <p>Everyone in your organization can read this channel and download its attachments.</p> :
            <fieldset key={kind}><legend>{kind==='group'?'Choose at least two colleagues':'Choose a colleague'}</legend>
              {people.filter(p=>p.id!==me).map(p=><label key={p.id} className="block p-1">
                <input type={kind==='group'?'checkbox':'radio'} name="person" value={p.id} /> {p.name}
              </label>)}
              {people.length<2 && <p>You need another member in your organization to start a private conversation.</p>}
            </fieldset>}
          <button className={action}>Open conversation</button>
        </form> : current && thread?.room===room ?
          <Thread key={room} {...{thread,me,name,perform,files,setFiles,revision}} title={title(current)} /> : 'Loading conversation...'}
      </section>
    </div>
  </div>;
}

function Thread({thread,me,name,perform,files,setFiles,title,revision}) {
  const {members,posts,room,reactions: votes} = thread;
  const url = base+'/'+room;
  const [busy,setBusy] = useState(false);
  const [body,setBody] = useState('');
  const [attachment,attach] = useState('');
  const [mention,setMention] = useState('');
  const latest = posts[posts.length-1]?.seq;
  const seen = members.find(m=>m.id===me)?.seen;
  const [failure,fail] = useState(false);
  useEffect(()=>{
    if (!latest || seen>=latest || document.hidden) return;
    api.post(url+'/'+latest+'/read',{}).then(()=>fail(false)).catch(()=>fail(true));
  },[url,latest,seen,revision]);

  function send(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    perform(async ()=>{
      await api.post(url,{body,mention:mention||null,attachment:attachment||null});
      setBody(''); attach(''); setMention('');
    }).finally(()=>setBusy(false));
  }
  return <>
    <h2 className="font-semibold text-white break-words">{title}</h2>
    <p className="text-xs">Latest 100 messages. Opening this conversation shares your read status.</p>
    {failure && <p>Read status could not be updated.</p>}
    <div className="max-h-96 overflow-y-auto my-3 space-y-3" ref={node=>{if(node && node.dataset.latest!==String(latest)){node.scrollTop=node.scrollHeight;node.dataset.latest=String(latest);}}}>
      {!posts.length && <p>No messages yet.</p>}
      {posts.map(p=>{
        const path=url+'/'+p.seq;
        const readers=members.filter(m=>m.id!==me && m.seen>=p.seq);
        return <article key={p.seq} className={'p-2 rounded-lg break-words '+(p.mention===me?'bg-primary-800':'bg-dark-700')}>
          <strong>{name(p.sender)}</strong> <small>{new Date(p.sent_at).toLocaleString()}</small>
          <p className="whitespace-pre-wrap">{p.mention && <strong>@{p.mention===me?'You':name(p.mention)} </strong>}{p.body}</p>
          {p.attachment && (p.filename ? <button className="underline" onClick={()=>perform(async()=>{
            const response=await api.get(path+'/file',{responseType:'blob'});
            saveFile(response.data,p.filename);
          })}>Download {p.filename}</button> : <small>Attachment unavailable</small>)}
          <div className="flex gap-3 text-xs mt-1">{Object.entries(reactions).map(([emoji,label])=>{
            const matching=votes.filter(v=>v.post===p.seq && v.emoji===emoji);
            const mine=matching.some(v=>v.person===me);
            return <button key={emoji} aria-pressed={mine} className={mine?'text-primary-300 underline':''}
              onClick={()=>perform(()=>api.post(path+'/react',{emoji:mine?'':emoji}))}>{label} {matching.length}</button>;
          })}</div>
          {p.sender===me && <small>{readers.length?'Read by '+readers.map(m=>name(m.id)).join(', '):'Sent'}</small>}
        </article>;
      })}
    </div>
    <form onSubmit={send}>
      <fieldset disabled={busy} className="flex flex-wrap gap-2 min-w-0">
        <select aria-label="Mention a colleague" className={field} value={mention} onChange={e=>setMention(e.target.value)}>
          <option value="">Mention someone</option>{members.filter(m=>m.id!==me).map(m=><option key={m.id} value={m.id}>{name(m.id)}</option>)}
        </select>
        <button type="button" onClick={()=>perform(async()=>setFiles((await api.get('/files')).data.files))}>Load my files</button>
        {files.length>0 && <select aria-label="Attach a file" className={field} value={attachment} onChange={e=>attach(e.target.value)}>
          <option value="">No attachment</option>{files.map(f=><option key={f.id} value={f.id}>{f.original_name}</option>)}
        </select>}
        {attachment && <p>Everyone in this conversation can download this file until you remove it from Files.</p>}
        <textarea className={field+' w-full'} placeholder="Write a message" maxLength={4000} value={body} onChange={e=>setBody(e.target.value)} />
        <button disabled={!body.trim() && !attachment} className={action}>Send</button>
      </fieldset>
    </form>
  </>;
}
