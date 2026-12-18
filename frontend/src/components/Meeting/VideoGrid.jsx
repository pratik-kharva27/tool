import React, { useRef, useEffect } from 'react';
import { MicOff, CameraOff } from 'lucide-react';

function VideoTile({ stream, name, isMuted, isVideoOff, isLocal }) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream,isVideoOff]);

  return (
    <div className="relative bg-dark-800 rounded-lg overflow-hidden aspect-video">
      {stream && !isVideoOff ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          controls={!isLocal}
          muted={isLocal}
          className="w-full h-full object-contain"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <div className="w-20 h-20 bg-dark-600 rounded-full flex items-center justify-center text-2xl font-bold text-dark-300">
            {(name || 'U')[0].toUpperCase()}
          </div>
        </div>
      )}

      {/* Name label */}
      <div className="absolute bottom-2 left-2 flex items-center gap-1.5 px-2 py-1 bg-black/60 rounded-md">
        {isMuted && <MicOff className="w-3 h-3 text-red-400" />}
        <span className="text-xs text-white">{isLocal ? 'You' : name || 'Participant'}</span>
      </div>

      {isVideoOff && (
        <div className="absolute top-2 right-2">
          <CameraOff className="w-4 h-4 text-dark-400" />
        </div>
      )}
    </div>
  );
}

export default function VideoGrid({ localStream, participants, isVideoOff }) {
  const totalCount = Number(Boolean(localStream)) + participants.length;

  return (
    <div className="flex-1 p-4">
      <div className="video-grid h-full" data-count={Math.min(totalCount, 6)}>
        {/* Local video */}
        {localStream && <VideoTile
          stream={localStream}
          name="You"
          isLocal
          isVideoOff={isVideoOff}
        />}

        {/* Remote participants */}
        {participants.map((p) => (
          <VideoTile
            key={p.socketId}
            stream={p.stream}
            name={p.displayName}
            isMuted={p.audioMuted}
            isVideoOff={p.videoOff}
          />
        ))}
      </div>
    </div>
  );
}
