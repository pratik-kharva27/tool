import SupportChat from '../components/Remote/SupportChat';
import React, { useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSessionStore } from '../store/sessionStore';
import { useSocket } from '../hooks/useSocket';
import { useWebRTC } from '../hooks/useWebRTC';
import RemoteCanvas from '../components/Remote/RemoteCanvas';
import Toolbar from '../components/Remote/Toolbar';

export default function RemoteSession() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { activeSession, connectionStatus, setConnectionStatus, quality, stats, setStats } = useSessionStore();
  const remoteVideoRef = useRef(null);

  const socket = useSocket();

  const onRemoteStream = useCallback((stream) => {
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = stream;
    }
    setConnectionStatus('connected');
  }, [setConnectionStatus]);

  const { peerConnection, createOffer, handleAnswer, addIceCandidate } = useWebRTC({
    onRemoteStream,
    onConnectionStateChange: (state) => {
      if (state === 'connected') setConnectionStatus('connected');
      if (state === 'disconnected' || state === 'failed') setConnectionStatus('error');
    },
    onStats: setStats,
  });

  // Socket event handlers
  useEffect(() => {
    if (!socket) return;

    socket.emit('session:join', { sessionId });
    setConnectionStatus('connecting');

    socket.on('session:offer', async ({ offer, fromSocketId }) => {
      if (peerConnection.current) {
        await peerConnection.current.setRemoteDescription(offer);
        const answer = await peerConnection.current.createAnswer();
        await peerConnection.current.setLocalDescription(answer);
        socket.emit('session:answer', { sessionId, answer, targetSocketId: fromSocketId });
      }
    });

    socket.on('session:answer', async ({ answer }) => {
      await handleAnswer(answer);
    });

    socket.on('session:ice-candidate', async ({ candidate }) => {
      await addIceCandidate(candidate);
    });

    socket.on('session:ended', () => {
      setConnectionStatus('disconnected');
      navigate('/dashboard');
    });

    socket.on('session:peer-disconnected', () => {
      setConnectionStatus('error');
    });

    return () => {
      socket.emit('session:end', { sessionId });
      socket.off('session:offer');
      socket.off('session:answer');
      socket.off('session:ice-candidate');
      socket.off('session:ended');
      socket.off('session:peer-disconnected');
    };
  }, [socket, sessionId, peerConnection, handleAnswer, addIceCandidate, setConnectionStatus, navigate]);

  // Send input events to remote host
  const handleInput = useCallback((inputEvent) => {
    if (socket && connectionStatus === 'connected') {
      socket.emit('session:input', { sessionId, inputEvent });
    }
  }, [socket, sessionId, connectionStatus]);

  const handleDisconnect = () => {
    if (socket) socket.emit('session:end', { sessionId });
    navigate('/dashboard');
  };

  return (
    <div className="h-screen flex flex-col bg-black">
      <SupportChat key={sessionId} session={sessionId} />
      {/* Toolbar */}
      <Toolbar
        sessionId={sessionId}
        connectionStatus={connectionStatus}
        quality={quality}
        stats={stats}
        onDisconnect={handleDisconnect}
        onQualityChange={(q) => {
          useSessionStore.getState().setQuality(q);
          socket?.emit('session:quality', { sessionId, quality: q });
        }}
      />

      {/* Remote Desktop Canvas */}
      <div className="flex-1 relative overflow-hidden">
        {connectionStatus === 'connecting' && (
          <div className="absolute inset-0 flex items-center justify-center bg-dark-900">
            <div className="text-center">
              <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-dark-300">Connecting to remote session...</p>
              <p className="text-dark-500 text-sm mt-1">Session: {sessionId}</p>
            </div>
          </div>
        )}

        {connectionStatus === 'error' && (
          <div className="absolute inset-0 flex items-center justify-center bg-dark-900">
            <div className="text-center">
              <p className="text-red-400 text-lg mb-2">Connection Lost</p>
              <p className="text-dark-400 text-sm mb-4">The remote session was disconnected</p>
              <button onClick={() => navigate('/dashboard')} className="px-4 py-2 bg-primary-600 text-white rounded-lg">
                Back to Dashboard
              </button>
            </div>
          </div>
        )}

        <RemoteCanvas
          videoRef={remoteVideoRef}
          onInput={handleInput}
          isConnected={connectionStatus === 'connected'}
        />
      </div>
    </div>
  );
}
