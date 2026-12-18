import React,{useEffect,useState} from 'react';
import api from '../../config/api';

export default function Breakouts({meeting,participants,socket,move}){
  const [rooms,setRooms]=useState([]);
  const [error,warn]=useState('');
  const [title,name]=useState('');
  const [revision,refresh]=useState(0);
  const parent=meeting?.settings?.parentCode;
  const host=meeting?.role==='host';
  const path=meeting?.meetingId&&!parent&&!meeting?.settings?.webinar?'/meetings/'+meeting.meetingId+'/breakouts':null;
  useEffect(()=>{
    if(!path)return;
    let current=true;
    const load=()=>api.get(path).then(r=>{if(current)setRooms(r.data);}).catch(e=>warn(e.response?.data?.retryAfter ? e.response.data.error : 'Unable to refresh rooms.'));
    load();socket?.on('breakouts:update',load);socket?.on('connect',load);
    return ()=>{current=false;socket?.off('breakouts:update',load);socket?.off('connect',load);};
  },[path,socket,revision]);
  async function change(request){
    try{await request();name('');warn('');refresh(n=>n+1);}
    catch(e){warn(e.response?.data?.error||'Unable to update this room.');}
  }
  if(parent)return <button onClick={()=>move(parent)}>Return to main meeting</button>;
  if(!path||(!host&&!rooms.length))return null;
  return <details className="px-3 text-sm text-white bg-dark-800">
    <summary className="cursor-pointer">Breakout rooms ({rooms.length})</summary>
    <p>Switching leaves the current room. Returning may require a password or host approval.</p>
    {error && <p role="alert">{error}</p>}
    {rooms.map(room=><div className="flex gap-3" key={room.id}>
      <button onClick={()=>move(room.code)}>Join {room.title}</button>
      {host && <button onClick={()=>change(()=>api.post('/meetings/'+room.id+'/end',{}))}>Close {room.title}</button>}
    </div>)}
    {host && <div className="flex flex-wrap gap-3 py-2">
      <input className="bg-dark-700 p-1" placeholder="Breakout name" value={title} onChange={e=>name(e.target.value)} maxLength={80}/>
      <button disabled={!title.trim()||!participants.length} onClick={e=>{
        const people=Array.from(e.currentTarget.parentElement.querySelectorAll('input:checked'),el=>el.value);
        change(()=>api.post(path,{title,people}));
      }}>Invite selected people</button>
      {participants.map(p=><label key={p.socketId}><input type="checkbox" value={p.userId}/> {p.displayName}</label>)}
    </div>}
  </details>;
}
