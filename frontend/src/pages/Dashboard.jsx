import EmailAction from '../components/EmailAction';
import RecordingLibrary from '../components/Meeting/RecordingLibrary';
import Organization from '../components/Layout/Organization';
import api, { API_URL } from '../config/api';
import { saveFile, saveInvite } from '../services/calendar';
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSessionStore } from '../store/sessionStore';
import { useMeetingStore } from '../store/meetingStore';
import { Monitor, Video, Users, Activity, ArrowRight, Plus, Clock, Copy, Check } from 'lucide-react';

export default function Dashboard() {
  const navigate = useNavigate();
  const { sessions, fetchSessions, joinSession } = useSessionStore();
  const { meetings, fetchMeetings, createMeeting } = useMeetingStore();
  const [upcoming, setUpcoming] = useState([]);
  const [reportError, setReportError] = useState('');
  const [connectId, setConnectId] = useState('');
  const [connectError, setConnectError] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [loading, setLoading] = useState(true);

  // Meeting creation state
  const [createdMeeting, setCreatedMeeting] = useState(null);
  const [copied, setCopied] = useState('');
  const [creatingMeeting, setCreatingMeeting] = useState(false);

  useEffect(() => {
    api.get('/meetings', { params: { upcoming: true } })
      .then(({ data }) => setUpcoming(data.meetings))
      .catch(e => setReportError(e.response?.data?.retryAfter ? e.response.data.error : 'Could not load upcoming meetings. Refresh to try again.'));
    Promise.all([fetchSessions(), fetchMeetings()]).finally(() => setLoading(false));
  }, [fetchSessions, fetchMeetings]);

  async function attendance(meeting) {
    setReportError('');
    try {
      const result = await api.get('/meetings/' + meeting.id + '/attendance', { responseType: 'blob' });
      saveFile(result.data, meeting.meeting_code + '-attendance.csv');
    } catch {
      setReportError('Could not download attendance. Please try again.');
    }
  }

  const handleQuickConnect = async (e) => {
    e.preventDefault();
    const code = connectId.trim().toUpperCase();
    if (!code) return;

    setConnectError('');
    setConnecting(true);
    try {
      const data = await joinSession(code);
      navigate(`/remote/${data.sessionId}`);
    } catch (err) {
      setConnectError(err.response?.data?.error || 'Session not found. Check the code and try again.');
      setConnecting(false);
    }
  };

  const handleNewMeeting = async () => {
    setCreatingMeeting(true);
    try {
      const data = await createMeeting({ title: 'Quick Meeting' });
      setCreatedMeeting(data);
    } catch (err) {
      console.error('Failed to create meeting:', err);
    }
    setCreatingMeeting(false);
  };

  const handleCopy = (text, label) => {
    navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(''), 2000);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Dashboard</h1>

      <EmailAction verify />
          <Organization />
      <RecordingLibrary />
      {/* Stats cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard icon={Monitor} label="Recent sessions" value={sessions.length} color="blue" />
        <StatCard icon={Video} label="Recent meetings" value={meetings.length} color="green" />
        <StatCard icon={Clock} label="Upcoming" value={upcoming.length === 20 ? '20+' : upcoming.length} color="purple" />
        <button onClick={() => navigate('/meeting/new')} className="rounded-xl bg-primary-600 p-3 font-medium text-white">Schedule a meeting</button>
      </div>

      {reportError && <p role="alert" className="text-red-400">{reportError}</p>}
      {upcoming.length > 0 && <section className="rounded-xl bg-dark-800 p-4">
        <h2 className="font-semibold text-white">Upcoming meetings</h2>
        {upcoming.map(m => <div key={m.id} className="flex flex-wrap items-center gap-3 border-b border-dark-700 py-3 text-sm">
          <div className="flex-1 min-w-0 break-words">
            <p>{m.title}</p>
            <p className="text-dark-300">{new Date(m.scheduled_at).toLocaleString()} &middot; {m.duration_minutes} min</p>
          </div>
          <button className="text-primary-400" onClick={() => saveInvite({
            meetingId: m.id, meetingCode: m.meeting_code, scheduledAt: m.scheduled_at,
            duration: m.duration_minutes, title: m.title,
          }, process.env.REACT_APP_DESKTOP === 'true' ? API_URL : window.location.origin)}>Calendar</button>
          <button onClick={() => navigate('/meeting/' + m.meeting_code)}>Join</button>
        </div>)}
      </section>}

      {/* Quick actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Quick Connect */}
        <div className="bg-dark-800 rounded-xl border border-dark-700 p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Quick Connect</h2>
          {connectError && (
            <div className="mb-3 p-2.5 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
              {connectError}
            </div>
          )}
          <form onSubmit={handleQuickConnect} className="flex gap-3">
            <input
              type="text"
              value={connectId}
              onChange={(e) => { setConnectId(e.target.value); setConnectError(''); }}
              placeholder="Enter Access Code (e.g. A1B2C3)"
              className="flex-1 px-4 py-2.5 bg-dark-700 border border-dark-600 rounded-lg text-white font-mono uppercase placeholder-dark-400 focus:outline-none focus:border-primary-500"
            />
            <button
              type="submit"
              disabled={connecting || !connectId.trim()}
              className="px-6 py-2.5 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white font-medium rounded-lg flex items-center gap-2 transition-colors"
            >
              {connecting ? 'Joining...' : <>Connect <ArrowRight className="w-4 h-4" /></>}
            </button>
          </form>
          <p className="text-xs text-dark-500 mt-2">
            Need to share your screen instead? Go to <button onClick={() => navigate('/remote/new')} className="text-primary-400 hover:text-primary-300">Remote Control</button>
          </p>
        </div>

        {/* New Meeting */}
        <div className="bg-dark-800 rounded-xl border border-dark-700 p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Meetings</h2>

          {!createdMeeting ? (
            <div className="flex gap-3">
              <button
                onClick={handleNewMeeting}
                disabled={creatingMeeting}
                className="flex-1 px-6 py-2.5 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-medium rounded-lg flex items-center justify-center gap-2 transition-colors"
              >
                <Plus className="w-4 h-4" /> {creatingMeeting ? 'Creating...' : 'New Meeting'}
              </button>
              <button
                onClick={() => navigate('/meeting/join')}
                className="flex-1 px-6 py-2.5 bg-dark-700 hover:bg-dark-600 text-white font-medium rounded-lg flex items-center justify-center gap-2 transition-colors border border-dark-600"
              >
                <Video className="w-4 h-4" /> Join Meeting
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="bg-dark-900 rounded-lg p-3 text-center border border-dark-600">
                <p className="text-xs text-dark-400">Meeting Code</p>
                <p className="text-xl font-mono font-bold text-white tracking-wider">{createdMeeting.meetingCode}</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleCopy(createdMeeting.meetingCode, 'code')}
                  className="flex-1 py-2 bg-dark-700 hover:bg-dark-600 text-dark-200 text-xs rounded-lg flex items-center justify-center gap-1.5 border border-dark-600"
                >
                  {copied === 'code' ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
                  {copied === 'code' ? 'Copied!' : 'Copy Code'}
                </button>
                <button
                  onClick={() => handleCopy(`${window.location.origin}/meeting/${createdMeeting.meetingCode}`, 'link')}
                  className="flex-1 py-2 bg-dark-700 hover:bg-dark-600 text-dark-200 text-xs rounded-lg flex items-center justify-center gap-1.5 border border-dark-600"
                >
                  {copied === 'link' ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
                  {copied === 'link' ? 'Copied!' : 'Copy Link'}
                </button>
              </div>
              <button
                onClick={() => navigate(`/meeting/${createdMeeting.meetingCode}`)}
                className="w-full py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-medium rounded-lg flex items-center justify-center gap-2 transition-colors"
              >
                <Video className="w-4 h-4" /> Enter Meeting
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Recent activity */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Recent Sessions */}
        <div className="bg-dark-800 rounded-xl border border-dark-700 p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Recent Sessions</h2>
          {sessions.length === 0 ? (
            <p className="text-dark-400 text-sm">No recent sessions</p>
          ) : (
            <div className="space-y-3">
              {sessions.slice(0, 5).map((session) => (
                <div key={session.id} className="flex items-center justify-between p-3 bg-dark-700/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Monitor className="w-4 h-4 text-dark-400" />
                    <div>
                      <p className="text-sm text-dark-200">{session.display_name || session.target_device_id}</p>
                      <p className="text-xs text-dark-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(session.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                    session.status === 'active' ? 'bg-green-500/20 text-green-400' :
                    session.status === 'ended' ? 'bg-dark-600 text-dark-400' :
                    'bg-yellow-500/20 text-yellow-400'
                  }`}>
                    {session.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Meetings */}
        <div className="bg-dark-800 rounded-xl border border-dark-700 p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Recent Meetings</h2>
          {meetings.length === 0 ? (
            <p className="text-dark-400 text-sm">No recent meetings</p>
          ) : (
            <div className="space-y-3">
              {meetings.slice(0, 5).map((meeting) => (
                <div key={meeting.id} className="flex items-center justify-between p-3 bg-dark-700/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Video className="w-4 h-4 text-dark-400" />
                    <div>
                      <p className="text-sm text-dark-200">{meeting.title}</p>
                      <p className="text-xs text-dark-400">{meeting.meeting_code}</p>
                      {meeting.status !== 'scheduled' && <button className="text-xs text-primary-400" onClick={() => attendance(meeting)}>Download attendance (.csv)</button>}
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                    meeting.status === 'active' ? 'bg-green-500/20 text-green-400' :
                    meeting.status === 'scheduled' ? 'bg-blue-500/20 text-blue-400' :
                    'bg-dark-600 text-dark-400'
                  }`}>
                    {meeting.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }) {
  const colors = {
    blue: 'bg-blue-500/10 text-blue-400',
    green: 'bg-green-500/10 text-green-400',
    purple: 'bg-purple-500/10 text-purple-400',
    yellow: 'bg-yellow-500/10 text-yellow-400',
  };

  return (
    <div className="bg-dark-800 rounded-xl border border-dark-700 p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-dark-400 text-sm">{label}</p>
          <p className="text-2xl font-bold text-white mt-1">{value}</p>
        </div>
        <div className={`p-3 rounded-lg ${colors[color]}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
}
