import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useSettingsStore = create(
  persist(
    (set) => ({
      videoQuality: 'adaptive',
      audioInput: 'default',
      theme: 'dark',
      notifications: true,
      sounds: true,
      autoConnect: false,

      update: (key, value) => set({ [key]: value }),
    }),
    {
      name: 'remoteconnect-settings',
    }
  )
);
