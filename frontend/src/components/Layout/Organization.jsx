import React, { useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import api from '../../config/api';

export default function Organization() {
  const user = useAuthStore(s => s.user);
  const [workspace, setWorkspace] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  if (!['org_admin', 'super_admin'].includes(user?.role)) return null;

  async function load(person, role) {
    if (person && !window.confirm('Change ' + person.email + ' to ' + role + '?')) return;
    setBusy(true);
    setMessage('');
    try {
      if (person) await api.patch('/organization/members/' + person.id, { role });
      const { data } = await api.get('/organization');
      setWorkspace(data);
      if (person) setMessage('Role updated.');
    } catch { setMessage('Could not update this view. Refresh and try again.'); }
    finally { setBusy(false); }
  }
  async function requestPlan(target){
    if(!window.confirm('Submit this request for administrator review? No payment or plan change occurs automatically.'))return;
    setBusy(true);
    try {await api.post('/organization/plan',{target});await load();}
    catch {setMessage('Could not update your request.');setBusy(false);}
  }
  return <section className="space-y-3">
    <button disabled={busy} className="text-sm text-primary-400" onClick={() => workspace ? setWorkspace(null) : load()}>
      {workspace ? 'Close organization' : 'Manage organization'}
    </button>
    {message && <p role="status">{message}</p>}
    {workspace && <div className="rounded-xl bg-dark-800 p-4 space-y-3">
      <h2 className="font-semibold">{workspace.org.name}</h2>
      <p>{workspace.org.plan} plan &middot; {workspace.members.length} of {workspace.org.capacity} seats</p>
      <details className="text-sm"><summary className="cursor-pointer">Manage subscription</summary>
        <p>Changes require manual review. No charges or automatic cancellation.</p>
        {workspace.pending?<p>Pending request: {workspace.pending.target} <button disabled={busy} onClick={()=>requestPlan('withdraw')}>Withdraw request</button></p>:
          <div className="flex flex-wrap gap-3">{['free','pro','enterprise','cancel'].filter(t=>t!==workspace.org.plan).map(t=>
            <button key={t} disabled={busy} className="underline" onClick={()=>requestPlan(t)}>{t==='cancel'?'Request cancellation':'Request '+t}</button>)}</div>}
      </details>
      {workspace.members.map(person => <div className="flex flex-wrap items-center justify-between gap-2 text-sm" key={person.id}>
        <span className="break-all">{person.first_name} {person.last_name} ({person.email})</span>
        {['member','manager','viewer'].includes(person.role) ?
          <select disabled={busy} className="rounded-lg bg-dark-700 p-2" aria-label={'Role for ' + person.email}
            value={person.role} onChange={e => load(person, e.target.value)}>
            <option value="viewer">Viewer</option><option value="member">Member</option><option value="manager">Manager</option>
          </select> : <span>Administrator</span>}
      </div>)}
      <h3 className="font-medium">Recent sign-ins and role changes</h3>
      <ul className="max-h-52 overflow-auto space-y-2 text-sm text-dark-300">
        {workspace.activity.map((entry, i) => <li className="break-words" key={i}>
          {new Date(entry.created_at).toLocaleString()} &middot; {entry.email} &middot; {entry.action === 'login_success' ? 'Signed in' : entry.details}
        </li>)}
      </ul>
    </div>}
  </section>;
}
