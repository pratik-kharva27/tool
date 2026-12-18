import { useRef, useCallback, useEffect } from 'react';

const DEFAULT_ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

/**
 * Custom hook for managing a WebRTC peer connection
 *
 * @param {Object} options
 * @param {Function} options.onRemoteStream - Called when remote stream is received
 * @param {Function} options.onConnectionStateChange - Called on connection state changes
 * @param {Function} options.onStats - Called with connection statistics
 * @param {Array} options.iceServers - ICE server configuration
 */
export function useWebRTC({
  onRemoteStream,
  onConnectionStateChange,
  onStats,
  iceServers = DEFAULT_ICE_SERVERS,
} = {}) {
  const peerConnection = useRef(null);
  const statsInterval = useRef(null);

  // Initialize peer connection
  const initConnection = useCallback(() => {
    if (peerConnection.current) {
      peerConnection.current.close();
    }

    const pc = new RTCPeerConnection({ iceServers });

    pc.ontrack = (event) => {
      if (event.streams[0] && onRemoteStream) {
        onRemoteStream(event.streams[0]);
      }
    };

    pc.oniceconnectionstatechange = () => {
      onConnectionStateChange?.(pc.iceConnectionState);
    };

    pc.onconnectionstatechange = () => {
      onConnectionStateChange?.(pc.connectionState);
    };

    peerConnection.current = pc;
    return pc;
  }, [iceServers, onRemoteStream, onConnectionStateChange]);

  // Create an offer
  const createOffer = useCallback(async (stream) => {
    const pc = initConnection();

    if (stream) {
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));
    }

    const offer = await pc.createOffer({
      offerToReceiveVideo: true,
      offerToReceiveAudio: true,
    });
    await pc.setLocalDescription(offer);

    return { offer, pc };
  }, [initConnection]);

  // Handle incoming offer
  const handleOffer = useCallback(async (offer, stream) => {
    const pc = initConnection();

    if (stream) {
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));
    }

    await pc.setRemoteDescription(offer);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    return { answer, pc };
  }, [initConnection]);

  // Handle incoming answer
  const handleAnswer = useCallback(async (answer) => {
    if (peerConnection.current) {
      await peerConnection.current.setRemoteDescription(answer);
    }
  }, []);

  // Add ICE candidate
  const addIceCandidate = useCallback(async (candidate) => {
    if (peerConnection.current) {
      await peerConnection.current.addIceCandidate(candidate);
    }
  }, []);

  // Get connection statistics
  const getStats = useCallback(async () => {
    if (!peerConnection.current) return null;

    const stats = await peerConnection.current.getStats();
    let result = { bytesReceived: 0, bytesSent: 0, packetsLost: 0, jitter: 0, roundTripTime: 0 };

    stats.forEach((report) => {
      if (report.type === 'inbound-rtp' && report.kind === 'video') {
        result.bytesReceived = report.bytesReceived || 0;
        result.packetsLost = report.packetsLost || 0;
        result.jitter = report.jitter || 0;
        result.framesPerSecond = report.framesPerSecond || 0;
      }
      if (report.type === 'candidate-pair' && report.state === 'succeeded') {
        result.roundTripTime = report.currentRoundTripTime || 0;
      }
    });

    return result;
  }, []);

  // Stats polling
  useEffect(() => {
    if (onStats) {
      statsInterval.current = setInterval(async () => {
        const stats = await getStats();
        if (stats) onStats(stats);
      }, 2000);
    }

    return () => {
      if (statsInterval.current) clearInterval(statsInterval.current);
    };
  }, [onStats, getStats]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (peerConnection.current) {
        peerConnection.current.close();
        peerConnection.current = null;
      }
    };
  }, []);

  return {
    peerConnection,
    initConnection,
    createOffer,
    handleOffer,
    handleAnswer,
    addIceCandidate,
    getStats,
  };
}
