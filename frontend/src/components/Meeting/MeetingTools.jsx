import React, { useEffect, useRef, useState } from 'react';
import api from '../../config/api';
import { saveFile } from '../../services/calendar';

const field = 'w-full rounded-lg bg-dark-700 px-3 py-2 text-white';
const action = 'rounded-lg bg-primary-600 px-3 py-2 text-white disabled:opacity-50';

export default function MeetingTools({ meeting, socket }) {
  const host = meeting?.role === 'host';
  const lobby = host && meeting?.settings?.waitingRoom;
  const id = meeting?.meetingId;
  const base = '/meetings/' + id;
  const [tab, setTab] = useState('');
  const [waiting, setWaiting] = useState([]);
  const [data, setData] = useState({ notes: '', revision: 0, poll: null });
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [answers, setAnswers] = useState(['', '']);
  const [correct, setCorrect] = useState('');
  const [question, setQuestion] = useState('');
  const generation = useRef(0);
  const poll = data.poll;

  async function load() {
    const n = ++generation.current;
    try {
      const response = await api.get(base + '/tools');
      if (n === generation.current) setData(response.data);
    } catch(e) { setError(e.response?.data?.retryAfter ? e.response.data.error : 'Could not refresh meeting tools. Try again.'); }
  }

  async function loadLobby() {
    if (!lobby) return;
    try {
      const response = await api.get(base + '/lobby');
      setWaiting(response.data.guests);
    } catch { setError('Could not load the waiting room.'); }
  }

  useEffect(() => {
    if (!id) return;
    const refresh = () => { load(); loadLobby(); };
    const waitingChanged = meetingId => { if (id === meetingId) loadLobby(); };
    refresh();
    socket?.on('lobby:update', waitingChanged);
    socket?.on('tools:update', load);
    socket?.on('connect', refresh);
    return () => {
      socket?.off('lobby:update', waitingChanged);
      socket?.off('tools:update', load);
      socket?.off('connect', refresh);
    };
  }, [socket, id, lobby]);

  async function decide(request, decision) {
    setBusy(true);
    try {
      await api.post(base + '/lobby/' + request, { decision });
      setWaiting(rows => rows.filter(row => row.id !== request));
      setError('');
    } catch { setError('That request may have expired.'); await loadLobby(); }
    finally { setBusy(false); }
  }

  async function submit(payload) {
    setBusy(true);
    setError('');
    try {
      const response = await api.post(base + '/tools', payload);
      generation.current++;
      setData(response.data);
      if (payload.action === 'notes') setDraft(null);
      if (payload.action === 'start') {
        setQuestion('');
        setAnswers(['', '']);
        setCorrect('');
      }
    } catch (e) {
      setError(e.response?.data?.error || 'Could not save. Please try again.');
      if (e.response?.status !== 429) await load();
    } finally { setBusy(false); }
  }

  const show = next => {
    setTab(tab === next ? '' : next);
    setError('');
    if (next === 'lobby') loadLobby();
    else if (next === 'poll') load();
  };
  return <>
    <nav aria-label="Meeting tools" className="flex flex-wrap justify-center gap-4 py-2 text-sm text-primary-400">
      {lobby && <button onClick={() => show('lobby')}>Waiting room ({waiting.length})</button>}
      <button onClick={() => show('poll')}>{poll && !poll.closed ? 'Vote now' : 'Polls and quizzes'}</button>
      <button onClick={() => show('notes')}>Shared notes</button>
    </nav>
    {tab && <aside className="absolute right-0 top-10 z-30 max-h-[80vh] w-full max-w-sm overflow-auto rounded-xl border border-dark-600 bg-dark-800 p-4 shadow-xl text-sm space-y-3">
      <button className="float-right text-primary-400" onClick={() => setTab('')}>Close panel</button>
      {error && <p role="alert" className="text-red-400">{error}</p>}
      {tab === 'lobby' && <><h2 className="font-semibold">Waiting room</h2>
        {!waiting.length && <p>No one is waiting.</p>}
        {waiting.map(guest => <div key={guest.id} className="flex flex-wrap items-center gap-2">
          <span className="flex-1">{guest.first_name} {guest.last_name}</span>
          <button className={action} disabled={busy} onClick={() => decide(guest.id, 'admit')}>Admit</button>
          <button disabled={busy} onClick={() => decide(guest.id, 'decline')}>Decline</button>
        </div>)}
      </>}
      {tab === 'notes' && <>
        <h2 className="font-semibold">Shared notes</h2>
        <p>Everyone in this meeting can read and edit these notes.</p>
        <textarea rows={8} maxLength={10000} aria-label="Meeting notes" className={field}
          disabled={busy} value={draft?.notes ?? data.notes}
          onChange={e => setDraft({ notes: e.target.value, revision: draft?.revision ?? data.revision })} />
        {draft && draft.revision !== data.revision && <p>Notes changed. Copy your draft before reloading.</p>}
        <div className="flex gap-3">
          <button disabled={!draft || busy || draft.revision !== data.revision} className={action}
            onClick={() => submit({ action: 'notes', ...draft })}>Save notes</button>
          {draft && <button onClick={() => setDraft(null)}>Reload saved notes</button>}
          <button disabled={!data.notes} onClick={() => saveFile(new Blob([data.notes], { type: 'text/plain' }), 'meeting-notes.txt')}>Download notes</button>
        </div>
      </>}
      {tab === 'poll' && <>
        <h2 className="font-semibold">Polls and quizzes</h2>
        {poll && <section className="space-y-2">
          <p className="break-words">{poll.question}</p>
          {poll.options.map((option, i) => <button className={field + ' text-left break-words'} key={i}
            disabled={busy || poll.closed || poll.selection !== null} onClick={() => submit({ action: 'vote', selection: i, id: poll.id })}>
            {option}{poll.counts && ' (' + poll.counts[i] + ')'}{poll.selection === i && ' - Your vote'}{poll.correct === i && ' - Correct'}
          </button>)}
          {poll.closed ? <p>Voting closed</p> : host && <div className="flex gap-3">
            <button className={action} disabled={busy} onClick={() => submit({ action: 'close', id: poll.id })}>Close voting</button>
            <button onClick={load}>Refresh tally</button>
          </div>}
        </section>}
        {!host && !poll && <p>No poll yet.</p>}
        {host && (!poll || poll.closed) && <form className="space-y-2" onSubmit={e => {
          e.preventDefault();
          submit({ action: 'start', question, options: answers, correct: correct === '' ? null : Number(correct) });
        }}>
          <p>Starting a new poll replaces the previous results.</p>
          <input className={field} placeholder="Question" required maxLength={200} value={question} onChange={e => setQuestion(e.target.value)} />
          {answers.map((value, i) => <input className={field} key={i} placeholder={'Answer ' + (i + 1)} value={value} maxLength={100} required
            onChange={e => setAnswers(answers.map((v, n) => n === i ? e.target.value : v))} />)}
          {answers.length < 6 && <button type="button" onClick={() => setAnswers([...answers, ''])}>Add answer</button>}
          <select className={field} aria-label="Correct answer" value={correct} onChange={e => setCorrect(e.target.value)}>
            <option value="">Poll without a correct answer</option>
            {answers.map((_, i) => <option value={i} key={i}>Quiz - answer {i + 1} is correct</option>)}
          </select>
          <button className={action} disabled={busy}>Start voting</button>
        </form>}
      </>}
    </aside>}
  </>;
}
