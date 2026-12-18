import CameraEffects from '../components/Meeting/CameraEffects';
import Breakouts from '../components/Meeting/Breakouts';
import Captions from '../components/Meeting/Captions';
import MeetingTools from '../components/Meeting/MeetingTools';
import api from '../config/api';
import { useMeetingRecording } from '../hooks/useMeetingRecording';
import React, { useEffect, useCallback, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useMeetingStore } from '../store/meetingStore';
import { useSocket } from '../hooks/useSocket';
import VideoGrid from '../components/Meeting/VideoGrid';
import ChatPanel from '../components/Meeting/ChatPanel';
import Whiteboard from '../components/Meeting/Whiteboard';
import {
  Mic, MicOff, Camera, CameraOff, MonitorUp, PhoneOff,
  MessageSquare, Users, Pencil, Circle, MoreHorizontal,
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';

export default function Meeting() {
  const {meetingId}=useParams();
  return <MeetingRoom key={meetingId}/>;
}
function MeetingRoom() {
  const { meetingId: meetingCode } = useParams();
  const navigate = useNavigate();
  const socket = useSocket();
  const [computerSound,chooseSound]=useState(false);
  const processed=useRef(null);
  const [preview,previewStream]=useState(null);
  const peersRef = useRef({});
  const [raised, setRaised] = useState(false);
  const [notice, setNotice] = useState('');
  const [showParticipants, setShowParticipants] = useState(false);
  const [joinedMeetingId, setJoinedMeetingId] = useState(() => {
    const meeting = useMeetingStore.getState().activeMeeting;
    return meeting?.joinedCode === meetingCode && !meeting.waiting ? meeting.meetingId : null;
  });
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const joining = useRef(false);
  const recording = useMeetingRecording(joinedMeetingId, socket);
  const [joinError, setJoinError] = useState('');
  const user = useAuthStore((s) => s.user);

  const {
    activeMeeting, participants, localStream, isAudioMuted, isVideoOff,
    isScreenSharing, isChatOpen, isWhiteboardOpen, chatMessages,
    setLocalStream, setParticipants, addParticipant, removeParticipant,
    toggleAudio, toggleVideo, toggleChat, toggleWhiteboard, addChatMessage,
    leaveMeeting, joinMeeting,
  } = useMeetingStore();

  const pending = activeMeeting?.joinedCode === meetingCode && activeMeeting.waiting ? activeMeeting : null;
  useEffect(() => {
    if (!pending || joinError) return;
    let busy = false;
    async function check(requestId) {
      if (busy || requestId !== pending.requestId) return;
      busy = true;
      try {
        const result = await joinMeeting(meetingCode, undefined, user?.firstName, requestId);
        if (!result.waiting && mounted.current) setJoinedMeetingId(result.meetingId);
      } catch (error) {
        setJoinError(error.response?.data?.error || 'Could not reach the host. Please try again.');
      } finally { busy = false; }
    }
    const refresh = () => check(pending.requestId);
    socket?.on('lobby:decision', check);
    socket?.on('connect', refresh);
    const timer = setInterval(refresh, 30000);
    return () => {
      socket?.off('lobby:decision', check);
      socket?.off('connect', refresh);
      clearInterval(timer);
    };
  }, [pending?.requestId, joinError, socket, joinMeeting, meetingCode, user?.firstName]);

  // Step 1: Join meeting via API to get the real meetingId (UUID)
  useEffect(() => {
    if (!meetingCode || pending || joinedMeetingId || joining.current) return;
    joining.current = true;

    async function join() {
      try {
        const data = await joinMeeting(meetingCode, undefined, user?.firstName || 'User');
        if (!data.waiting) setJoinedMeetingId(data.meetingId);
      } catch (err) {
        if (err.response?.data?.code === 'MEETING_PASSWORD') {
          navigate('/meeting/join', { replace: true, state: { meetingCode } });
          return;
        }
        setJoinError(err.response?.data?.error || 'Failed to join meeting.');
      }
    }
    join();
  }, [meetingCode, joinedMeetingId, joinMeeting, user, navigate]);

  const audience=Boolean(activeMeeting?.settings?.webinar && activeMeeting?.role!=='host');
  const parentCode=activeMeeting?.settings?.parentCode;
  // Step 2: Initialize local media
  useEffect(() => {
    if (!joinedMeetingId) return;

    let disposed = false;
    function accept(stream) {
      if (disposed) stream.getTracks().forEach(track => track.stop());
      else setLocalStream(stream);
    }
    async function initMedia() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 1280, height: 720, facingMode: 'user' },
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
        accept(stream);
      } catch (err) {
        console.error('Failed to get media:', err);
        // Try audio only
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          accept(stream);
        } catch {
          if (!disposed) {
            setJoinError('Allow microphone or camera access to join.');
            api.post('/meetings/' + joinedMeetingId + '/leave').catch(console.error);
          }
        }
      }
    }
    if(audience)accept(new MediaStream()); else initMedia();
    return () => {
      disposed = true;
      queueMicrotask(() => {
        if (useMeetingStore.getState().activeMeeting?.meetingId === joinedMeetingId && !mounted.current) leaveMeeting();
      });
    };
  }, [joinedMeetingId, setLocalStream, leaveMeeting,audience]);

  // Step 3: Socket signaling using the real meeting UUID
  const meetingId = joinedMeetingId;

  useEffect(() => {
    if (!socket || !localStream || !meetingId) return;

    const enter = () => socket.emit('meeting:join', { meetingId, displayName: user?.firstName || 'User' });
    socket.on('connect', enter);
    socket.on('meeting:expired', (event) => {
      leaveMeeting();
      navigate(event?.returnToMain && parentCode ? '/meeting/'+parentCode : '/meeting/join', { replace: true });
    });
    if (socket.connected) enter();

    let timeout;
    socket.on('meeting:feedback', ({ socketId, name, handRaised, reaction }) => {
      const icons = { like: '\u{1F44D}', clap: '\u{1F44F}', celebrate: '\u{1F389}' };
      if (typeof handRaised === 'boolean') {
        if (socketId === socket.id) setRaised(handRaised);
        else setParticipants(useMeetingStore.getState().participants.map(p =>
          p.socketId === socketId ? { ...p, handRaised } : p));
      }
      const action = reaction ? icons[reaction] : handRaised ? 'raised a hand' : 'lowered a hand';
      setNotice(name + ' ' + action);
      clearTimeout(timeout);
      timeout = setTimeout(() => setNotice(''), 3500);
    });

    socket.on('meeting:participants', ({ participants: existing }) => {
      Object.values(peersRef.current).forEach(pc => pc.close());
      peersRef.current = {};
      setRaised(false);
      setParticipants(existing);
      // Create peer connections with existing participants
      existing.filter(p=>!audience||!p.audience).forEach((p) => createPeerConnection(p.socketId, true));
    });

    socket.on('meeting:peer-joined', (peer) => {
      addParticipant(peer);
      if(!audience||!peer.audience)createPeerConnection(peer.socketId, false);
    });

    socket.on('meeting:peer-left', ({ socketId }) => {
      removeParticipant(socketId);
      if (peersRef.current[socketId]) {
        peersRef.current[socketId].close();
        delete peersRef.current[socketId];
      }
    });

    socket.on('meeting:offer', async ({ offer, fromSocketId }) => {
      try {
        const pc = peersRef.current[fromSocketId] || createPeerConnection(fromSocketId, false);
        await pc.setRemoteDescription(offer);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('meeting:answer', { meetingId, answer, targetSocketId: fromSocketId });
      } catch (err) {
        console.error('Failed to handle offer:', err);
      }
    });

    socket.on('meeting:answer', async ({ answer, fromSocketId }) => {
      try {
        const pc = peersRef.current[fromSocketId];
        if (pc) await pc.setRemoteDescription(answer);
      } catch (err) {
        console.error('Failed to handle answer:', err);
      }
    });

    socket.on('meeting:ice-candidate', async ({ candidate, fromSocketId }) => {
      try {
        const pc = peersRef.current[fromSocketId];
        if (pc) await pc.addIceCandidate(candidate);
      } catch (err) {
        console.error('Failed to add ICE candidate:', err);
      }
    });

    socket.on('chat:history', history => {
      useMeetingStore.setState(state => {
        const ids = new Set(history.map(item => item.id));
        return { chatMessages: [...history, ...state.chatMessages.filter(item => !ids.has(item.id))] };
      });
    });
    socket.on('chat:edited', ({ id, message }) => {
      useMeetingStore.setState(state => ({
        chatMessages: state.chatMessages.map(item => item.id === id ? { ...item, message, edited: true } : item),
      }));
    });
    socket.on('chat:error', setNotice);
    socket.on('chat:message', (msg) => {
      addChatMessage(msg);
    });

    return () => {
      clearTimeout(timeout);
      socket.off('meeting:feedback');
      socket.off('connect', enter);
      for (const event of ['meeting:expired', 'meeting:participants', 'meeting:peer-joined', 'meeting:peer-left',
        'meeting:offer', 'meeting:answer', 'meeting:ice-candidate', 'chat:history', 'chat:error', 'chat:edited', 'chat:message']) socket.off(event);
      if (socket.connected) socket.emit('meeting:leave', { meetingId });
      Object.values(peersRef.current).forEach((pc) => pc.close());
      peersRef.current = {};
    };
  }, [socket, meetingId, localStream, setParticipants, addParticipant, removeParticipant, addChatMessage,audience,parentCode]);

  const createPeerConnection = useCallback((socketId, isInitiator) => {
    const pc = new RTCPeerConnection({
      iceServers: activeMeeting?.iceServers || [],
    });

    if(audience){
      pc.addTransceiver('audio',{direction:'recvonly'});
      pc.addTransceiver('video',{direction:'recvonly'});
    }
    // Add local tracks
    if (localStream) {
      const display = useMeetingStore.getState().screenStream;
      const shared = display?.getVideoTracks()[0];
      localStream.getTracks().forEach(track => pc.addTrack(track.kind === 'video' ? shared || processed.current || track : display?.getAudioTracks?.()[0] || track, localStream));
    }

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        socket.emit('meeting:ice-candidate', { meetingId, candidate: e.candidate, targetSocketId: socketId });
      }
    };

    pc.ontrack = (e) => {
      // Update participant's stream
      const store = useMeetingStore.getState();
      const updated = store.participants.map((p) =>
        p.socketId === socketId ? { ...p, stream: e.streams[0] } : p
      );
      store.setParticipants(updated);
    };

    peersRef.current[socketId] = pc;

    if (isInitiator) {
      pc.createOffer().then((offer) => {
        pc.setLocalDescription(offer);
        socket.emit('meeting:offer', { meetingId, offer, targetSocketId: socketId });
      }).catch((err) => {
        console.error('Failed to create offer:', err);
      });
    }

    return pc;
  }, [socket, meetingId, localStream, activeMeeting,audience]);

  const replaceVideo = async (track,kind='video') => {
    await Promise.all(Object.values(peersRef.current).map(pc => {
      const sender = pc.getSenders().find(s => s.track?.kind === kind);
      return sender?.replaceTrack(track);
    }));
  };

  const stopSharing = async () => {
    const state = useMeetingStore.getState();
    const sound=state.screenStream?.getAudioTracks?.()[0];
    state.screenStream?.getTracks().forEach(track => track.stop());
    if(sound)await replaceVideo(localStream.getAudioTracks()[0],'audio').catch(console.error);
    state.setScreenStream(null);
    socket?.emit('meeting:screen-share', { meetingId, action: 'stop' });
    await replaceVideo(processed.current || localStream.getVideoTracks()[0] || null).catch(console.error);
  };

  const handleScreenShare = async () => {
    if (isScreenSharing) return stopSharing();
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio:computerSound });
      if (!mounted.current) return stream.getTracks().forEach(track => track.stop());
      useMeetingStore.getState().setScreenStream(stream);
      const track = stream.getVideoTracks()[0];
      track.onended = stopSharing;
      const sound=stream.getAudioTracks?.()[0];
      if(sound){
        sound.enabled=!useMeetingStore.getState().isAudioMuted;
        await replaceVideo(sound,'audio');
      }else if(computerSound)setNotice('No computer audio was supplied. Your microphone settings still apply.');
      await replaceVideo(track);
      socket?.emit('meeting:screen-share', { meetingId, action: 'start' });
    } catch (error) {
      await stopSharing();
      console.error('Screen share failed:', error);
    }
  };

  const handleLeave = async (destination) => {
    // Keep the socket alive until the server has processed the explicit departure.
    let confirmed = false;
    if (socket?.connected) {
      try {
        confirmed = await socket.timeout(1500).emitWithAck('meeting:leave', { meetingId });
      } catch {
        // Fall back to HTTP when the connection dropped during the request.
      }
    }
    if (!confirmed) {
      api.post('/meetings/' + meetingId + '/leave').catch(console.error);
    }
    leaveMeeting();
    navigate(typeof destination==='string'?'/meeting/'+destination:'/dashboard');
  };

  const handleSendMessage = (message) => {
    socket?.emit('chat:message', { roomId: `meeting:${meetingId}`, message });
  };

  if (pending && !joinError) {
    return <main className="min-h-screen grid place-items-center p-6 text-center">
      <section className="space-y-4">
        <h1 className="text-xl font-semibold">Waiting for the host</h1>
        <p>Your camera and microphone will stay off until you are admitted.</p>
        <button className="rounded-lg bg-dark-700 px-4 py-2" onClick={async () => {
          try { await api.delete('/meetings/' + pending.meetingId + '/lobby/' + pending.requestId); }
          finally { leaveMeeting(); navigate('/dashboard'); }
        }}>Cancel request</button>
      </section>
    </main>;
  }

  if (joinError) {
    return (
      <div className="h-screen flex items-center justify-center bg-dark-950">
        <div className="text-center max-w-md">
          <p className="text-red-400 text-lg mb-2">Cannot Join Meeting</p>
          <p className="text-dark-400 text-sm mb-4">{joinError}</p>
          <button onClick={() => { leaveMeeting(); navigate('/dashboard'); }} className="px-6 py-2 bg-primary-600 text-white rounded-lg">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (!meetingId || !localStream) {
    return (
      <div className="h-screen flex items-center justify-center bg-dark-950">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-dark-300">Joining meeting...</p>
          <p className="text-dark-500 text-sm mt-1">{meetingCode}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-dark-950">
      {recording.announced && <div role="status" className="fixed top-0 left-0 z-50 bg-red-700 text-white px-4 py-2">Host is recording</div>}
      {recording.notice && <p role="status" className="text-center text-white">{recording.notice}</p>}
      {activeMeeting?.settings?.saveChat && <p className="text-center text-xs text-dark-300">Chat is saved and visible to people who join this meeting.</p>}
      {notice && <div role="status" className="absolute right-3 top-3 z-50 rounded-lg bg-primary-700 px-4 py-2 text-white">{notice}</div>}
      {audience && <p className="text-center text-white">Webinar audience &middot; Your camera and microphone are off.</p>}
      {!audience && <CameraEffects stream={localStream} sharing={isScreenSharing} off={isVideoOff} onEffect={async track=>{
        if(!mounted.current || useMeetingStore.getState().screenStream)throw Error('Stop sharing before changing your camera.');
        const previous=processed.current || localStream.getVideoTracks()[0];
        try{await replaceVideo(track || localStream.getVideoTracks()[0]);}
        catch(e){await replaceVideo(previous);throw e;}
        processed.current=track;
        previewStream(track?new MediaStream([track]):null);
      }}/>}
      {!audience && <div className="text-sm text-center text-white">
        {activeMeeting?.settings?.webinar && <span>Viewer meeting code: {meetingCode} &middot; </span>}
        <label><input type="checkbox" disabled={isScreenSharing} checked={computerSound} onChange={e=>chooseSound(e.target.checked)}/> Share computer audio instead of mic when available</label>
        {isScreenSharing && <strong> &middot; Sharing screen {useMeetingStore.getState().screenStream?.getAudioTracks?.()[0]?'with computer audio':''}</strong>}
      </div>}
      <Breakouts meeting={activeMeeting} participants={participants} socket={socket} move={handleLeave}/>
      <Captions key={joinedMeetingId} socket={socket} muted={audience || isAudioMuted || !localStream} host={activeMeeting?.role==='host' && activeMeeting?.settings?.enableRecording} recording={recording} />
      <MeetingTools meeting={activeMeeting} socket={socket} />
      {/* Main content area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Video area */}
        <div className="flex-1 flex flex-col">
          <VideoGrid
            localStream={audience?null:preview||localStream}
            participants={activeMeeting?.settings?.webinar?participants.filter(p=>!p.audience):participants}
            isVideoOff={isVideoOff}
          />
        </div>

        {/* Whiteboard overlay */}
        {isWhiteboardOpen && (
          <div className="absolute inset-0 z-10 bg-dark-900/95">
            <Whiteboard
              socket={socket}
              roomId={`meeting:${meetingId}`}
              onClose={toggleWhiteboard}
            />
          </div>
        )}

        {/* Side panels */}
        {isChatOpen && (
          <div className="absolute inset-x-0 top-0 bottom-20 z-10 md:static md:w-80 border-l border-dark-700">
            <ChatPanel
              messages={chatMessages}
              saved={activeMeeting?.settings?.saveChat}
              userId={user?.id}
              onEdit={(id, message) => socket?.emit('chat:edit', { id, message })}
              onSend={handleSendMessage}
              onClose={toggleChat}
            />
          </div>
        )}

        {showParticipants && (
          <div className="absolute inset-x-0 top-0 bottom-20 z-10 overflow-auto md:static md:w-72 border-l border-dark-700 bg-dark-800 p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-white font-medium">Participants ({participants.length + 1})</h3>
              <button onClick={() => setShowParticipants(false)} className="text-dark-400 hover:text-white text-sm">Close</button>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-3 p-2 rounded-lg bg-dark-700/50">
                <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center text-xs text-white font-bold">You</div>
                <span className="text-sm text-dark-200">You {raised && '(hand raised)'} {activeMeeting?.role === 'host' && '(Host)'}</span>
              </div>
              {participants.map((p) => (
                <div key={p.socketId} className="flex items-center gap-3 p-2 rounded-lg bg-dark-700/50">
                  <div className="w-8 h-8 bg-dark-600 rounded-full flex items-center justify-center text-xs text-white">
                    {(p.displayName || 'U')[0].toUpperCase()}
                  </div>
                  <span className="text-sm text-dark-200">{p.displayName || 'Participant'} {p.handRaised && '(hand raised)'}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 bg-dark-900 px-2 py-1 text-sm">
        <button className="rounded-lg px-2 py-2 text-primary-400" aria-pressed={raised}
          onClick={() => socket?.emit('meeting:feedback', { handRaised: !raised })}>
          {raised ? 'Lower hand' : 'Raise hand'}
        </button>
        {[['like', 'Like', '1F44D'], ['clap', 'Applaud', '1F44F'], ['celebrate', 'Celebrate', '1F389']].map(([key, label, hex]) =>
          <button key={key} aria-label={label} title={label} className="p-2 text-lg"
            onClick={() => socket?.emit('meeting:feedback', { reaction: key })}>{String.fromCodePoint(parseInt(hex, 16))}</button>)}
      </div>
      {/* Bottom control bar */}
      <div className="h-20 shrink-0 bg-dark-800 border-t border-dark-700 flex items-center overflow-x-auto whitespace-nowrap gap-3 px-3 lg:justify-center">
        {!audience && <>
        {/* Audio */}
        <ControlButton
          icon={isAudioMuted ? MicOff : Mic}
          label={isAudioMuted ? 'Unmute' : 'Mute'}
          active={!isAudioMuted}
          onClick={()=>{
            toggleAudio();
            const state=useMeetingStore.getState();
            const sound=state.screenStream?.getAudioTracks?.()[0];
            if(sound)sound.enabled=!state.isAudioMuted;
          }}
        />

        {/* Video */}
        <ControlButton
          icon={isVideoOff ? CameraOff : Camera}
          label={isVideoOff ? 'Start Video' : 'Stop Video'}
          active={!isVideoOff}
          onClick={toggleVideo}
        />

        {/* Screen Share */}
        <ControlButton
          icon={MonitorUp}
          label={isScreenSharing ? 'Stop Share' : 'Share Screen'}
          active={isScreenSharing}
          variant="blue"
          onClick={handleScreenShare}
        />
        </>}

        <div className="w-px h-10 bg-dark-600 mx-2" />

        {/* Chat */}
        <ControlButton icon={MessageSquare} label="Chat" active={isChatOpen} onClick={toggleChat} />

        {/* Participants */}
        <ControlButton icon={Users} label="People" active={showParticipants} onClick={() => setShowParticipants(!showParticipants)} />

        {/* Whiteboard */}
        <ControlButton icon={Pencil} label="Whiteboard" active={isWhiteboardOpen} onClick={toggleWhiteboard} />

        {/* Record */}
        {activeMeeting?.role === 'host' && Boolean(activeMeeting.settings?.enableRecording) && (
          <ControlButton icon={Circle} label={recording.phase === 'recording' ? 'Stop Rec' : recording.phase === 'saving' ? 'Saving' : recording.phase === 'starting' ? 'Starting' : 'Record'}
            active={recording.phase === 'recording'} variant="red" onClick={recording.toggle} />
        )}

        <div className="w-px h-10 bg-dark-600 mx-2" />

        {/* Leave */}
        <button
          onClick={handleLeave}
          className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white font-medium rounded-full flex items-center gap-2 transition-colors"
        >
          <PhoneOff className="w-5 h-5" />
          Leave
        </button>
      </div>
    </div>
  );
}

function ControlButton({ icon: Icon, label, active, variant, onClick }) {
  const base = 'flex flex-col items-center gap-1';
  const btnBase = 'p-3 rounded-full transition-colors';

  let btnClass;
  if (variant === 'red' && active) btnClass = `${btnBase} bg-red-600 text-white`;
  else if (variant === 'blue' && active) btnClass = `${btnBase} bg-blue-600 text-white`;
  else if (active) btnClass = `${btnBase} bg-dark-600 text-white`;
  else btnClass = `${btnBase} bg-dark-700 text-dark-300 hover:bg-dark-600 hover:text-white`;

  return (
    <div className={base}>
      <button aria-label={label} onClick={onClick} className={btnClass}>
        <Icon className="w-5 h-5" />
      </button>
      <span className="text-xs text-dark-400">{label}</span>
    </div>
  );
}
