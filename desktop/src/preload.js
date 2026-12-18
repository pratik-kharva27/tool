const { contextBridge, ipcRenderer } = require('electron');

/**
 * Preload script - exposes a safe API to the renderer process
 * via contextBridge. No direct Node.js access in the renderer.
 */
contextBridge.exposeInMainWorld('electronAPI', {
  // ─── Device & Server ───────────────────────────────────────
  getDeviceId: () => ipcRenderer.invoke('get-device-id'),
  getServerUrl: () => ipcRenderer.invoke('get-server-url'),
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),

  // ─── Screen Capture ────────────────────────────────────────
  getSources: (options) => ipcRenderer.invoke('get-sources', options),
  getDisplays: () => ipcRenderer.invoke('get-displays'),

  // ─── Input Injection (Host Side) ───────────────────────────
  injectInput: (inputEvent) => ipcRenderer.invoke('inject-input', inputEvent),

  // ─── Clipboard ─────────────────────────────────────────────
  clipboardRead: () => ipcRenderer.invoke('clipboard-read'),
  clipboardWrite: (data) => ipcRenderer.invoke('clipboard-write', data),

  // ─── Remote Session Window ─────────────────────────────────
  openRemoteWindow: (sessionId) => ipcRenderer.invoke('open-remote-window', sessionId),

  // ─── Settings ──────────────────────────────────────────────
  getSettings: () => ipcRenderer.invoke('get-settings'),
  setSettings: (settings) => ipcRenderer.invoke('set-settings', settings),

  // ─── App Control ───────────────────────────────────────────
  minimizeToTray: () => ipcRenderer.invoke('minimize-to-tray'),
  checkForUpdates: () => ipcRenderer.invoke('check-for-updates'),

  // ─── Event Listeners ───────────────────────────────────────
  onNavigate: (callback) => {
    ipcRenderer.on('navigate', (event, route) => callback(route));
  },
  onQuickConnect: (callback) => {
    ipcRenderer.on('quick-connect', () => callback());
  },
  onDisconnectSession: (callback) => {
    ipcRenderer.on('disconnect-session', () => callback());
  },
  onUpdateAvailable: (callback) => {
    ipcRenderer.on('update-available', (event, info) => callback(info));
  },
  onUpdateDownloaded: (callback) => {
    ipcRenderer.on('update-downloaded', (event, info) => callback(info));
  },
  onUpdateError: (callback) => {
    ipcRenderer.on('update-error', (event, message) => callback(message));
  },

  // ─── Cleanup ───────────────────────────────────────────────
  removeAllListeners: (channel) => {
    ipcRenderer.removeAllListeners(channel);
  },
});

// ─── Platform Info ─────────────────────────────────────────────
contextBridge.exposeInMainWorld('platform', {
  os: process.platform,
  arch: process.arch,
  isElectron: true,
});
