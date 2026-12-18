import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuthStore } from '../store/authStore';

const WS_URL = process.env.REACT_APP_WS_URL || 'ws://localhost:3001';

/**
 * Custom hook for managing Socket.IO connection
 * Auto-connects with auth token and reconnects on token refresh
 */
export function useSocket() {
  const [current, setCurrent] = useState(null);
  const accessToken = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    if (!accessToken) return;

    const socket = io(WS_URL, {
      auth: { token: accessToken },
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    socket.on('connect', () => {
      console.log('Socket connected:', socket.id);
    });

    socket.on('connect_error', (err) => {
      console.error('Socket connection error:', err.message);
    });

    socket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
    });

    setCurrent(socket);

    return () => {
      socket.disconnect();
      setCurrent(null);
    };
  }, [accessToken]);

  return current;
}
