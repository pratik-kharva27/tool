import { create } from 'zustand';
import api from '../config/api';

export const useSessionStore = create((set, get) => ({
  sessions: [],
  activeSession: null,
  connectionStatus: 'disconnected', // disconnected | connecting | connected | error
  quality: 'adaptive',
  stats: { fps: 0, latency: 0, bandwidth: 0 },
  loading: false,

  createSession: async (targetDeviceId, displayName) => {
    set({ loading: true });
    try {
      const { data } = await api.post('/sessions', { targetDeviceId, displayName });
      set({ activeSession: data, loading: false });
      return data;
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  joinSession: async (accessCode, deviceId) => {
    set({ loading: true, connectionStatus: 'connecting' });
    try {
      const { data } = await api.post('/sessions/join', { accessCode, deviceId });
      set({ activeSession: data, connectionStatus: 'connected', loading: false });
      return data;
    } catch (err) {
      set({ connectionStatus: 'error', loading: false });
      throw err;
    }
  },

  endSession: async (sessionId) => {
    try {
      await api.post(`/sessions/${sessionId || get().activeSession?.sessionId}/end`);
      set({ activeSession: null, connectionStatus: 'disconnected' });
    } catch (err) {
      throw err;
    }
  },

  fetchSessions: async (status) => {
    try {
      const { data } = await api.get('/sessions', { params: { status } });
      set({ sessions: data.sessions });
    } catch (err) {
      console.error('Failed to fetch sessions:', err);
    }
  },

  setConnectionStatus: (status) => set({ connectionStatus: status }),
  setQuality: (quality) => set({ quality }),
  setStats: (stats) => set((s) => ({ stats: { ...s.stats, ...stats } })),
}));
