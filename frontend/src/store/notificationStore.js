import { create } from 'zustand';
import { persist } from 'zustand/middleware';

let nextId = Date.now();

const DEFAULT_NOTIFICATIONS = [
  { id: 1, title: 'Welcome to RemoteConnect', message: 'Your account is set up and ready to go.', time: new Date().toISOString(), unread: true },
  { id: 2, title: 'System Update', message: 'RemoteConnect has been updated to the latest version.', time: new Date(Date.now() - 3600000).toISOString(), unread: true },
  { id: 3, title: 'Security Alert', message: 'New login detected from your device.', time: new Date(Date.now() - 7200000).toISOString(), unread: false },
];

export const useNotificationStore = create(
  persist(
    (set, get) => ({
      notifications: DEFAULT_NOTIFICATIONS,

      unreadCount: () => get().notifications.filter((n) => n.unread).length,

      markAsRead: (id) =>
        set((s) => ({
          notifications: s.notifications.map((n) =>
            n.id === id ? { ...n, unread: false } : n
          ),
        })),

      markAllAsRead: () =>
        set((s) => ({
          notifications: s.notifications.map((n) => ({ ...n, unread: false })),
        })),

      dismiss: (id) =>
        set((s) => ({
          notifications: s.notifications.filter((n) => n.id !== id),
        })),

      addNotification: (title, message) =>
        set((s) => ({
          notifications: [
            { id: ++nextId, title, message, time: new Date().toISOString(), unread: true },
            ...s.notifications,
          ],
        })),
    }),
    {
      name: 'remoteconnect-notifications',
    }
  )
);
