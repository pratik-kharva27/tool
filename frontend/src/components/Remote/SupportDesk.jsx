import React, { useEffect, useState } from 'react';
import api from '../../config/api';

export default function SupportDesk() {
  const [entries, setEntries] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [label, setLabel] = useState('');
  const [filter, setFilter] = useState('');
  const [error, setError] = useState('');

  async function refresh() {
    try {
      const [book, history] = await Promise.all([api.get('/sessions/book'), api.get('/sessions')]);
      setEntries(book.data.entries);
      setSessions(history.data.sessions);
    } catch { setError('Could not load the support dashboard. Please refresh.'); }
  }
  useEffect(() => { refresh(); }, []);

  async function update(method, entry) {
    setError('');
    try {
      await api.request({
        method, url: '/sessions/book' + (entry ? '/' + entry.id : ''),
        data: entry ? { favorite: !entry.favorite } : { label: label.trim() },
      });
      if (!entry) setLabel('');
      await refresh();
    } catch (e) { setError(e.response?.data?.error || 'Could not save changes. Please try again.'); }
  }

  return <section className="rounded-xl bg-dark-800 p-5 space-y-3">
    <h2 className="text-lg font-semibold">Support dashboard</h2>
    <p className="text-sm text-dark-300">Your private computer list stores names only. Never enter access codes or passwords.</p>
    <form className="flex gap-2" onSubmit={e => { e.preventDefault(); update('post'); }}>
      <input className="min-w-0 flex-1 rounded-lg bg-dark-700 px-3" maxLength={100} required
        aria-label="Computer name" placeholder="Computer name" value={label} onChange={e => setLabel(e.target.value)} />
      <button className="rounded-lg bg-primary-600 px-3 py-2" disabled={!label.trim()}>Save name</button>
    </form>
    {error && <p role="alert">{error}</p>}
    {entries.map(entry => <div key={entry.id} className="flex items-center gap-3 text-sm">
      <button aria-pressed={Boolean(entry.favorite)} className="text-amber-400" onClick={() => update('patch', entry)}>
        {entry.favorite ? 'Unfavorite' : 'Favorite'}</button>
      <span className="flex-1 break-all">{entry.label}</span>
      <button onClick={() => update('delete', entry)}>Remove</button>
    </div>)}
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3>Your last 20 sessions</h3>
      <select className="bg-dark-700 rounded-lg p-2" aria-label="Filter recent sessions" value={filter} onChange={e => setFilter(e.target.value)}>
        <option value="">All statuses</option>
        {['pending','active','paused','ended'].map(status => <option key={status}>{status}</option>)}
      </select>
    </div>
    {sessions.filter(s => !filter || filter === s.status).map(s =>
      <div className="flex flex-wrap justify-between gap-2 border-t border-dark-700 pt-2 text-sm" key={s.id}>
        <span>{s.display_name || 'Unnamed computer'}</span>
        <span>{new Date(s.created_at).toLocaleString()}</span><span>{s.status}</span>
      </div>)}
  </section>;
}
