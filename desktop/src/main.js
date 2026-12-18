const { app, BrowserWindow, ipcMain, Tray, Menu, desktopCapturer, screen, globalShortcut, nativeImage } = require('electron');
const { autoUpdater } = require('electron-updater');
const Store = require('electron-store');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

// ─── Configuration ───────────────────────────────────────────────
const store = new Store({
  defaults: {
    deviceId: uuidv4(),
    serverUrl: 'https://api.remoteconnect.app',
    autoStart: true,
    minimizeToTray: true,
    quality: 'adaptive', // 'low' | 'medium' | 'high' | 'adaptive'
    maxFps: 30,
    enableHardwareAcceleration: true,
  },
});

const isDev = process.env.NODE_ENV === 'development';
const SERVER_URL = isDev ? 'http://localhost:3001' : store.get('serverUrl');

let mainWindow = null;
let tray = null;
let remoteSessionWindow = null;

// ─── App Lifecycle ───────────────────────────────────────────────

// Prevent multiple instances
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

app.whenReady().then(() => {
  createMainWindow();
  createTray();
  setupIPC();
  setupAutoUpdater();
  setupGlobalShortcuts();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

// ─── Window Management ───────────────────────────────────────────

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: 'RemoteConnect',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
    frame: process.platform !== 'win32',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    show: false,
  });

  // Load the frontend
  if (isDev) {
    mainWindow.loadURL('http://localhost:3000');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('close', (event) => {
    if (store.get('minimizeToTray') && !app.isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
}

function createRemoteSessionWindow(sessionId) {
  remoteSessionWindow = new BrowserWindow({
    width: screen.getPrimaryDisplay().workAreaSize.width,
    height: screen.getPrimaryDisplay().workAreaSize.height,
    title: `Remote Session - ${sessionId}`,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    fullscreenable: true,
  });

  if (isDev) {
    remoteSessionWindow.loadURL(`http://localhost:3000/remote/${sessionId}`);
  } else {
    remoteSessionWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'), {
      hash: `/remote/${sessionId}`,
    });
  }

  remoteSessionWindow.on('closed', () => {
    remoteSessionWindow = null;
  });

  return remoteSessionWindow;
}

// ─── System Tray ─────────────────────────────────────────────────

function createTray() {
  // Use a placeholder icon path - replace with actual icon in production
  const iconPath = path.join(__dirname, '..', 'assets', 'tray-icon.png');

  try {
    tray = new Tray(nativeImage.createEmpty());
  } catch {
    // Tray icon not found, skip tray creation in dev
    return;
  }

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open RemoteConnect',
      click: () => {
        mainWindow?.show();
      },
    },
    {
      label: 'Device ID',
      sublabel: store.get('deviceId'),
      enabled: false,
    },
    { type: 'separator' },
    {
      label: 'Start Remote Session',
      click: () => {
        mainWindow?.show();
        mainWindow?.webContents.send('navigate', '/dashboard');
      },
    },
    {
      label: 'Join Meeting',
      click: () => {
        mainWindow?.show();
        mainWindow?.webContents.send('navigate', '/meeting/join');
      },
    },
    { type: 'separator' },
    {
      label: 'Settings',
      click: () => {
        mainWindow?.show();
        mainWindow?.webContents.send('navigate', '/settings');
      },
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        app.isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setToolTip('RemoteConnect - Ready');
  tray.setContextMenu(contextMenu);

  tray.on('double-click', () => {
    mainWindow?.show();
  });
}

// ─── IPC Handlers ────────────────────────────────────────────────

function setupIPC() {
  // Device info
  ipcMain.handle('get-device-id', () => store.get('deviceId'));
  ipcMain.handle('get-server-url', () => SERVER_URL);

  // Screen capture for remote control (host side)
  ipcMain.handle('get-sources', async (event, options) => {
    const sources = await desktopCapturer.getSources({
      types: options?.types || ['screen', 'window'],
      thumbnailSize: options?.thumbnailSize || { width: 320, height: 180 },
      fetchWindowIcons: true,
    });

    return sources.map((source) => ({
      id: source.id,
      name: source.name,
      thumbnail: source.thumbnail.toDataURL(),
      appIcon: source.appIcon?.toDataURL() || null,
      display_id: source.display_id,
    }));
  });

  // Monitor information
  ipcMain.handle('get-displays', () => {
    return screen.getAllDisplays().map((display) => ({
      id: display.id,
      label: display.label,
      bounds: display.bounds,
      workArea: display.workArea,
      scaleFactor: display.scaleFactor,
      isPrimary: display.id === screen.getPrimaryDisplay().id,
    }));
  });

  // Input injection for remote control (host side - receives input from controller)
  ipcMain.handle('inject-input', async (event, inputEvent) => {
    try {
      const robotjs = require('robotjs');

      switch (inputEvent.type) {
        case 'mousemove':
          robotjs.moveMouse(inputEvent.x, inputEvent.y);
          break;
        case 'mousedown':
          robotjs.mouseToggle('down', inputEvent.button || 'left');
          break;
        case 'mouseup':
          robotjs.mouseToggle('up', inputEvent.button || 'left');
          break;
        case 'click':
          robotjs.mouseClick(inputEvent.button || 'left', inputEvent.double ? true : false);
          break;
        case 'scroll':
          robotjs.scrollMouse(inputEvent.deltaX || 0, inputEvent.deltaY || 0);
          break;
        case 'keydown':
          robotjs.keyToggle(inputEvent.key, 'down', inputEvent.modifiers || []);
          break;
        case 'keyup':
          robotjs.keyToggle(inputEvent.key, 'up', inputEvent.modifiers || []);
          break;
        case 'keypress':
          robotjs.keyTap(inputEvent.key, inputEvent.modifiers || []);
          break;
        case 'typestring':
          robotjs.typeString(inputEvent.text);
          break;
      }

      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  // Clipboard operations
  ipcMain.handle('clipboard-read', () => {
    const { clipboard } = require('electron');
    return {
      text: clipboard.readText(),
      html: clipboard.readHTML(),
      hasImage: !clipboard.readImage().isEmpty(),
    };
  });

  ipcMain.handle('clipboard-write', (event, data) => {
    const { clipboard } = require('electron');
    if (data.text) clipboard.writeText(data.text);
    if (data.html) clipboard.writeHTML(data.html);
    return { success: true };
  });

  // Open remote session in new window
  ipcMain.handle('open-remote-window', (event, sessionId) => {
    const win = createRemoteSessionWindow(sessionId);
    return { windowId: win.id };
  });

  // Settings
  ipcMain.handle('get-settings', () => store.store);
  ipcMain.handle('set-settings', (event, settings) => {
    Object.entries(settings).forEach(([key, value]) => {
      store.set(key, value);
    });
    return store.store;
  });

  // App control
  ipcMain.handle('minimize-to-tray', () => mainWindow?.hide());
  ipcMain.handle('get-app-version', () => app.getVersion());
  ipcMain.handle('check-for-updates', () => autoUpdater.checkForUpdates());
}

// ─── Global Shortcuts ────────────────────────────────────────────

function setupGlobalShortcuts() {
  // Toggle remote session fullscreen
  globalShortcut.register('CommandOrControl+Shift+F', () => {
    if (remoteSessionWindow) {
      remoteSessionWindow.setFullScreen(!remoteSessionWindow.isFullScreen());
    }
  });

  // Disconnect remote session
  globalShortcut.register('CommandOrControl+Shift+D', () => {
    if (remoteSessionWindow) {
      remoteSessionWindow.webContents.send('disconnect-session');
    }
  });

  // Quick connect
  globalShortcut.register('CommandOrControl+Shift+C', () => {
    mainWindow?.show();
    mainWindow?.webContents.send('quick-connect');
  });
}

// ─── Auto Updater ────────────────────────────────────────────────

function setupAutoUpdater() {
  if (isDev) return;

  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('update-available', (info) => {
    mainWindow?.webContents.send('update-available', info);
  });

  autoUpdater.on('update-downloaded', (info) => {
    mainWindow?.webContents.send('update-downloaded', info);
  });

  autoUpdater.on('error', (err) => {
    mainWindow?.webContents.send('update-error', err.message);
  });

  // Check for updates every 4 hours
  setInterval(() => autoUpdater.checkForUpdates(), 4 * 60 * 60 * 1000);
  autoUpdater.checkForUpdates();
}
