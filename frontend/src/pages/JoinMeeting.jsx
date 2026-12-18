import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { saveInvite } from '../services/calendar';
import { API_URL } from '../config/api';
import { useMeetingStore } from '../store/meetingStore';
import { useAuthStore } from '../store/authStore';
import { Video, Copy, Check, Plus, ArrowRight, Link, Lock } from 'lucide-react';

export default function JoinMeeting() {
  const navigate = useNavigate();
  const { createMeeting, joinMeeting, loading } = useMeetingStore();
  const user = useAuthStore((s) => s.user);

  // Create meeting state
  const [createdMeeting, setCreatedMeeting] = useState(null);
  const [waitingRoom, setWaitingRoom] = useState(false);
  const [webinar,setWebinar]=useState(false);
  const [saveChat, setSaveChat] = useState(false);
  const [schedule, setSchedule] = useState(false);
  const [date, setDate] = useState('');
  const [duration, setDuration] = useState(60);
  const [createError, setCreateError] = useState('');
  const origin = process.env.REACT_APP_DESKTOP === 'true' ? API_URL : window.location.origin;
  const [meetingTitle, setMeetingTitle] = useState('');
  const [meetingPassword, setMeetingPassword] = useState('');
  const [copied, setCopied] = useState('');

  // Join state
  const initialCode = useLocation().state?.meetingCode || '';
  const [joinCode, setJoinCode] = useState(initialCode);
  const [joinPassword, setJoinPassword] = useState('');
  const [joinError, setJoinError] = useState('');
  const [showJoinPassword, setShowJoinPassword] = useState(Boolean(initialCode));

  // Create a new meeting
  const handleCreate = async () => {
    setCreateError('');
    const start = new Date(date);
    if (schedule && !(start.getTime() > Date.now())) {
      setCreateError('Choose a future date and time.');
      return;
    }
    try {
      const data = await createMeeting({
        saveChat, waitingRoom, webinar,
        scheduledAt: schedule ? start.toISOString() : undefined,
        duration: schedule ? duration : 60,
        title: meetingTitle.trim() || 'Quick Meeting',
        password: meetingPassword || undefined,
      });
      setCreatedMeeting(data);
    } catch (err) {
      setCreateError(err.response?.data?.error || 'Could not create the meeting. Please try again.');
    }
  };

  const handleCopy = (text, label) => {
    navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(''), 2000);
  };

  const handleEnterMeeting = () => {
    if (createdMeeting) {
      navigate(`/meeting/${createdMeeting.meetingCode}`);
    }
  };

  // Join an existing meeting
  const handleJoin = async (e) => {
    e.preventDefault();
    setJoinError('');
    const code = joinCode.trim().toLowerCase();
    if (!code) return;

    try {
      await joinMeeting(code, joinPassword || undefined, user?.firstName || 'Guest');
      navigate(`/meeting/${code}`);
    } catch (err) {
      const errorMsg = err.response?.data?.error || 'Failed to join meeting.';
      if (err.response?.data?.code === 'MEETING_PASSWORD') {
        setShowJoinPassword(true);
        setJoinError(errorMsg);
      } else {
        setJoinError(errorMsg);
      }
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Meetings</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* CREATE — New Meeting */}
        <div className="bg-dark-800 rounded-xl border border-dark-700 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-green-500/10 rounded-lg">
              <Plus className="w-5 h-5 text-green-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">New Meeting</h2>
              <p className="text-xs text-dark-400">Create a meeting and invite others</p>
            </div>
          </div>

          {!createdMeeting ? (
            <div className="space-y-3">
              <input
                type="text"
                maxLength={255} aria-label="Meeting title" value={meetingTitle}
                onChange={(e) => setMeetingTitle(e.target.value)}
                placeholder="Meeting title (optional)"
                className="w-full px-4 py-2.5 bg-dark-700 border border-dark-600 rounded-lg text-white placeholder-dark-400 focus:outline-none focus:border-primary-500"
              />
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-500" />
                <input
                  type="password" aria-label="New meeting password"
                  value={meetingPassword}
                  onChange={(e) => setMeetingPassword(e.target.value)}
                  placeholder="Password (optional)"
                  className="w-full pl-10 pr-4 py-2.5 bg-dark-700 border border-dark-600 rounded-lg text-white placeholder-dark-400 focus:outline-none focus:border-primary-500"
                />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={schedule} onChange={e => setSchedule(e.target.checked)} />
                Schedule for later
              </label>
              <label className="flex gap-2 text-sm">
                <input type="checkbox" checked={webinar} onChange={e=>setWebinar(e.target.checked)} />
                Webinar (only the host broadcasts)
              </label>
              <label className="flex gap-2 text-sm">
                <input type="checkbox" checked={saveChat} onChange={e => setSaveChat(e.target.checked)} />
                Save chat for this room. Participants can see the last 100 messages when they join.
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={waitingRoom} onChange={e => setWaitingRoom(e.target.checked)} />
                Use a waiting room. I will admit guests.
              </label>
              {schedule && <div className="space-y-3">
                <label className="block text-sm">Start time ({Intl.DateTimeFormat().resolvedOptions().timeZone})
                  <input type="datetime-local" value={date} onChange={e => setDate(e.target.value)}
                    className="mt-1 w-full min-w-0 rounded-lg bg-dark-700 p-2 text-white" />
                </label>
                <label className="block text-sm">Duration
                  <select value={duration} onChange={e => setDuration(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg bg-dark-700 p-2 text-white">
                    {[15, 30, 45, 60, 90, 120].map(n => <option key={n} value={n}>{n} minutes</option>)}
                  </select>
                </label>
                <p className="text-xs text-dark-300">Guests can join early. Import the calendar file for a 10-minute reminder.</p>
              </div>}
              {createError && <p role="alert" className="text-red-400">{createError}</p>}
              <button
                onClick={handleCreate}
                disabled={loading}
                className="w-full py-2.5 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-medium rounded-lg transition-colors"
              >
                {loading ? 'Creating...' : schedule ? 'Schedule meeting' : 'Create Meeting'}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-dark-900 rounded-lg p-4 text-center border border-dark-600">
                <p className="text-xs text-dark-400 mb-1">{createdMeeting.title}</p>
                <p className="text-2xl font-mono font-bold text-white tracking-wider">{createdMeeting.meetingCode}</p>
                <p className="text-xs text-dark-500 mt-2">Share this code or link to invite participants</p>
              </div>

              {createdMeeting.scheduledAt && <div className="text-sm text-center">
                <p>{new Date(createdMeeting.scheduledAt).toLocaleString()} &middot; {createdMeeting.duration} minutes</p>
                <button className="p-2 text-primary-400" onClick={() => saveInvite(createdMeeting, origin)}>Add to calendar (.ics)</button>
              </div>}
              <div className="flex gap-2">
                <button
                  onClick={() => handleCopy(createdMeeting.meetingCode, 'code')}
                  className="flex-1 py-2 bg-dark-700 hover:bg-dark-600 text-dark-200 text-sm rounded-lg flex items-center justify-center gap-2 transition-colors border border-dark-600"
                >
                  {copied === 'code' ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                  {copied === 'code' ? 'Copied!' : 'Copy Code'}
                </button>
                <button
                  onClick={() => handleCopy(`${origin}/meeting/${createdMeeting.meetingCode}`, 'link')}
                  className="flex-1 py-2 bg-dark-700 hover:bg-dark-600 text-dark-200 text-sm rounded-lg flex items-center justify-center gap-2 transition-colors border border-dark-600"
                >
                  {copied === 'link' ? <Check className="w-4 h-4 text-green-400" /> : <Link className="w-4 h-4" />}
                  {copied === 'link' ? 'Copied!' : 'Copy Link'}
                </button>
              </div>

              <button
                onClick={handleEnterMeeting}
                className="w-full py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <Video className="w-4 h-4" /> Enter Meeting
              </button>
            </div>
          )}
        </div>

        {/* JOIN — Enter a meeting code */}
        <div className="bg-dark-800 rounded-xl border border-dark-700 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-blue-500/10 rounded-lg">
              <ArrowRight className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Join a Meeting</h2>
              <p className="text-xs text-dark-400">Enter a meeting code to join</p>
            </div>
          </div>

          <form onSubmit={handleJoin} className="space-y-3">
            {joinError && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
                {joinError}
              </div>
            )}

            <input
              type="text"
              value={joinCode}
              onChange={(e) => { setJoinCode(e.target.value.toLowerCase()); setJoinPassword(''); setShowJoinPassword(false); setJoinError(''); }}
              placeholder="Enter meeting code (e.g. abc-def-ghi)"
              className="w-full px-4 py-2.5 bg-dark-700 border border-dark-600 rounded-lg text-white text-center text-lg font-mono tracking-wider placeholder-dark-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />

            {showJoinPassword && (
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-500" />
                <input
                  type="password"
                  value={joinPassword}
                  onChange={(e) => setJoinPassword(e.target.value)}
                  placeholder="Meeting password"
                  className="w-full pl-10 pr-4 py-2.5 bg-dark-700 border border-dark-600 rounded-lg text-white placeholder-dark-400 focus:outline-none focus:border-blue-500"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading || joinCode.trim().length === 0}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              {loading ? 'Joining...' : <>Join Meeting <ArrowRight className="w-4 h-4" /></>}
            </button>
          </form>

          <div className="mt-6 p-4 bg-dark-700/50 rounded-lg">
            <h3 className="text-sm font-medium text-dark-300 mb-2">How to join</h3>
            <ol className="text-xs text-dark-400 space-y-1.5 list-decimal list-inside">
              <li>Get the meeting code from the meeting host</li>
              <li>Enter the code above (format: abc-def-ghi)</li>
              <li>Enter the password if required</li>
              <li>Click Join to enter the video meeting</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
