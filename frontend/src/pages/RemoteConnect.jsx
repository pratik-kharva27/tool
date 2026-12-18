import { useMeetingStore } from '../store/meetingStore';
import SupportChat from '../components/Remote/SupportChat';
import SupportDesk from '../components/Remote/SupportDesk';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSessionStore } from '../store/sessionStore';
import { Monitor, Copy, Check, ArrowRight, Wifi, Shield } from 'lucide-react';

export default function RemoteConnect() {
  const navigate = useNavigate();
  const { createSession, joinSession, loading } = useSessionStore();

  // Host state
  const [hostSession, setHostSession] = useState(null);
  const [copied, setCopied] = useState(false);
  const [hostDeviceName, setHostDeviceName] = useState('');

  // Join state
  const [accessCode, setAccessCode] = useState('');
  const [joinError, setJoinError] = useState('');

  // Host: create a session and show the access code
  const handleHostSession = async () => {
    try {
      const deviceId = hostDeviceName.trim() || `device-${Date.now()}`;
      const data = await createSession(deviceId, hostDeviceName || 'My Computer');
      setHostSession(data);
    } catch (err) {
      console.error('Failed to create session:', err);
    }
  };

  const handleCopyCode = () => {
    if (!hostSession) return;
    navigator.clipboard.writeText(hostSession.accessCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyLink = () => {
    if (!hostSession) return;
    const link = `${window.location.origin}/remote/${hostSession.sessionId}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Join: enter access code and connect
  const handleJoinSession = async (e) => {
    e.preventDefault();
    setJoinError('');
    const code = accessCode.trim().toUpperCase();
    if (!code) return;

    try {
      const data = await joinSession(code);
      navigate(`/remote/${data.sessionId}`);
    } catch (err) {
      setJoinError(err.response?.data?.error || 'Failed to join session. Check the access code and try again.');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Remote Control</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* HOST — Share your screen */}
        <div className="bg-dark-800 rounded-xl border border-dark-700 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-blue-500/10 rounded-lg">
              <Monitor className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Share Your Screen</h2>
              <p className="text-xs text-dark-400">Session setup only. Live control is not verified.</p>
            </div>
          </div>

          {!hostSession ? (
            <div className="space-y-3">
              <input
                type="text"
                value={hostDeviceName}
                onChange={(e) => setHostDeviceName(e.target.value)}
                placeholder="Device name (optional)"
                className="w-full px-4 py-2.5 bg-dark-700 border border-dark-600 rounded-lg text-white placeholder-dark-400 focus:outline-none focus:border-primary-500"
              />
              <button
                onClick={handleHostSession}
                disabled={loading}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-lg transition-colors"
              >
                {loading ? 'Creating...' : 'Generate Access Code'}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Access Code Display */}
              <div className="bg-dark-900 rounded-lg p-4 text-center border border-dark-600">
                <p className="text-xs text-dark-400 mb-1">Your Access Code</p>
                <p className="text-3xl font-mono font-bold text-white tracking-widest">{hostSession.accessCode}</p>
                <p className="text-xs text-dark-500 mt-2">Share this code with the person who needs to connect</p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleCopyCode}
                  className="flex-1 py-2 bg-dark-700 hover:bg-dark-600 text-dark-200 text-sm rounded-lg flex items-center justify-center gap-2 transition-colors border border-dark-600"
                >
                  {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Copied!' : 'Copy Code'}
                </button>
                <button
                  onClick={handleCopyLink}
                  className="flex-1 py-2 bg-dark-700 hover:bg-dark-600 text-dark-200 text-sm rounded-lg flex items-center justify-center gap-2 transition-colors border border-dark-600"
                >
                  <Wifi className="w-4 h-4" />
                  Copy Link
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs text-dark-500">
                <Shield className="w-3 h-3" />
                <span>Connection is encrypted end-to-end</span>
              </div>

              <button
                onClick={() => navigate(`/remote/${hostSession.sessionId}`)}
                className="w-full py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-medium rounded-lg transition-colors"
              >
                Enter Session
              </button>
            </div>
          )}
        </div>

        {/* JOIN — Connect to another computer */}
        <div className="bg-dark-800 rounded-xl border border-dark-700 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-green-500/10 rounded-lg">
              <ArrowRight className="w-5 h-5 text-green-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Connect to a Computer</h2>
              <p className="text-xs text-dark-400">Enter an access code to take control</p>
            </div>
          </div>

          <form onSubmit={handleJoinSession} className="space-y-3">
            {joinError && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
                {joinError}
              </div>
            )}

            <input
              type="text"
              value={accessCode}
              onChange={(e) => setAccessCode(e.target.value.toUpperCase())}
              placeholder="Enter Access Code (e.g. A1B2C3)"
              maxLength={6}
              className="w-full px-4 py-2.5 bg-dark-700 border border-dark-600 rounded-lg text-white text-center text-lg font-mono tracking-widest placeholder-dark-400 focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 uppercase"
            />
            <button
              type="submit"
              disabled={loading || accessCode.trim().length === 0}
              className="w-full py-2.5 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-medium rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              {loading ? 'Connecting...' : <>Connect <ArrowRight className="w-4 h-4" /></>}
            </button>
          </form>

          <div className="mt-6 p-4 bg-dark-700/50 rounded-lg">
            <h3 className="text-sm font-medium text-dark-300 mb-2">How it works</h3>
            <ol className="text-xs text-dark-400 space-y-1.5 list-decimal list-inside">
              <li>Ask the other person to click "Generate Access Code"</li>
              <li>They share their 6-character code with you</li>
              <li>Enter the code above and click Connect</li>
              <li>Live desktop support is still in testing.</li>
            </ol>
          </div>
        </div>
      </div>
      {hostSession && <SupportChat key={hostSession.sessionId} session={hostSession.sessionId} />}
      <section className="rounded-xl bg-dark-800 p-4 space-y-2">
        <h2 className="font-semibold text-white">Show a screen to a phone or browser</h2>
        <p className="text-sm">Start on the computer. Allow camera and microphone access, then choose Share Screen. Send the meeting code to the viewer and admit them from the waiting room. Viewers cannot control the computer.</p>
        <button className="text-primary-400" onClick={async()=>{
          try{
            const data=await useMeetingStore.getState().createMeeting({title:'Screen demonstration',webinar:true,waitingRoom:true,enableRecording:false});
            navigate('/meeting/'+data.meetingCode);
          }catch{setJoinError('Could not start a screen demonstration.');}
        }}>Start a view-only meeting</button>
        <button className="ml-4 text-primary-400" onClick={()=>navigate('/meeting/join')}>Join as viewer</button>
      </section>
      <SupportDesk />
    </div>
  );
}
