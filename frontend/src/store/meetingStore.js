import { create } from 'zustand';
import api from '../config/api';

export const useMeetingStore = create((set, get) => ({
  meetings: [],
  activeMeeting: null,
  participants: [],
  localStream: null,
  screenStream: null,
  isAudioMuted: false,
  isVideoOff: false,
  isScreenSharing: false,
  isRecording: false,
  isChatOpen: false,
  isWhiteboardOpen: false,
  chatMessages: [],
  loading: false,

  createMeeting: async (meetingData) => {
    set({ loading: true });
    try {
      const { data } = await api.post('/meetings', meetingData);
      set({ loading: false });
      return data;
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  joinMeeting: async (meetingCode, password, displayName, requestId) => {
    set({ loading: true });
    try {
      const { data } = await api.post('/meetings/join', { meetingCode, password, displayName, requestId });
      set({ activeMeeting: { ...data, joinedCode: meetingCode }, loading: false });
      return data;
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  endMeeting: async () => {
    const meeting = get().activeMeeting;
    if (!meeting) return;

    try {
      await api.post(`/meetings/${meeting.meetingId}/end`);
    } catch {
      // continue cleanup
    }

    // Cleanup media streams
    get().localStream?.getTracks().forEach((t) => t.stop());
    get().screenStream?.getTracks().forEach((t) => t.stop());

    set({
      activeMeeting: null,
      participants: [],
      localStream: null,
      screenStream: null,
      isScreenSharing: false,
      isRecording: false,
      chatMessages: [],
    });
  },

  leaveMeeting: () => {
    get().localStream?.getTracks().forEach((t) => t.stop());
    get().screenStream?.getTracks().forEach((t) => t.stop());
    set({
      activeMeeting: null,
      participants: [],
      localStream: null,
      screenStream: null,
      isScreenSharing: false, isAudioMuted: false, isVideoOff: false,
      isRecording: false, isChatOpen: false, isWhiteboardOpen: false, chatMessages: [],
    });
  },

  toggleAudio: () => {
    const stream = get().localStream;
    if (stream) {
      stream.getAudioTracks().forEach((t) => { t.enabled = !t.enabled; });
      set({ isAudioMuted: !get().isAudioMuted });
    }
  },

  toggleVideo: () => {
    const stream = get().localStream;
    if (stream) {
      stream.getVideoTracks().forEach((t) => { t.enabled = !t.enabled; });
      set({ isVideoOff: !get().isVideoOff });
    }
  },

  setLocalStream: (stream) => set({ localStream: stream }),
  setScreenStream: (stream) => set({ screenStream: stream, isScreenSharing: !!stream }),
  setParticipants: (participants) => set({ participants }),
  addParticipant: (p) => set((s) => ({ participants: [...s.participants, p] })),
  removeParticipant: (socketId) => set((s) => ({ participants: s.participants.filter((p) => p.socketId !== socketId) })),
  addChatMessage: (msg) => set((s) => ({ chatMessages: [...s.chatMessages, msg] })),
  toggleChat: () => set((s) => ({ isChatOpen: !s.isChatOpen })),
  toggleWhiteboard: () => set((s) => ({ isWhiteboardOpen: !s.isWhiteboardOpen })),
  setRecording: (v) => set({ isRecording: v }),

  fetchMeetings: async (status) => {
    try {
      const { data } = await api.get('/meetings', { params: { status } });
      set({ meetings: data.meetings });
    } catch (err) {
      console.error('Failed to fetch meetings:', err);
    }
  },
}));
