import React, { useEffect, useState } from 'react';
import { useSocket } from '../../hooks/useSocket';
import { useAuthStore } from '../../store/authStore';
import api from '../../config/api';

export default function SupportChat({session}) {
  const socket=useSocket();
  const me=useAuthStore(s=>s.user?.id);
  const [messages,update]=useState([]);
  const [draft,write]=useState('');
  const [error,warn]=useState('');
  const [sending,busy]=useState(false);
  useEffect(()=>{
    const receive=m=>{if(m.session===session) update(list=>[...list.slice(-99),m]);};
    socket?.on('support:message',receive);
    return ()=>socket?.off('support:message',receive);
  },[socket,session]);
  async function send(e) {
    e.preventDefault();
    if(!draft.trim()||sending)return;
    if(!socket?.connected)return warn('Reconnecting. Try again in a moment.');
    busy(true);
    try {
      await api.post('/sessions/'+session+'/messages',{text:draft});
      write(''); warn('');
    } catch(e){ warn(e.response?.data?.error || 'Could not send. Try again.'); }
    finally {busy(false);}
  }
  return <details className="relative z-20 bg-dark-800 p-2 text-sm text-white">
    <summary className="cursor-pointer">Support chat ({messages.length})</summary>
    <p>Messages are temporary. Both people need to stay connected.</p>
    <div role="log" className="max-h-40 overflow-y-auto">{messages.map(m=><p className="break-words" key={m.id}><strong>{m.sender===me?'You':'Partner'}</strong> {m.text}</p>)}</div>
    {error && <p role="alert">{error}</p>}
    <form onSubmit={send} className="flex gap-2"><input className="flex-1 min-w-0 bg-dark-700 p-2" aria-label="Support message" value={draft} disabled={sending} maxLength={2000} onChange={e=>write(e.target.value)} /><button disabled={sending||!draft.trim()}>Send</button></form>
  </details>;
}
