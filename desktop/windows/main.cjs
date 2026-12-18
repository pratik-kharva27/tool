const { app, BrowserWindow, protocol, net, dialog } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const manifest = require('./renderer/asset-manifest.json');
const root = path.join(__dirname, 'renderer');
const local = 'remoteconnect://client';
const files = new Map(['/index.html', '/manifest.json', ...Object.values(manifest.files)]
  .filter(name => /^[/][a-zA-Z0-9._/-]+$/.test(name) && !name.includes('..'))
  .map(name => [name, path.join(root, name.slice(1))]));

protocol.registerSchemesAsPrivileged([{
  scheme: 'remoteconnect', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true },
}]);

let window;
async function open() {
  window = new BrowserWindow({
    width: 1280, height: 800, minWidth: 900, minHeight: 600,
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false },
  });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(local + '/')) event.preventDefault();
  });
  await window.loadURL(local + '/index.html');
}

app.whenReady().then(async () => {
  protocol.handle('remoteconnect', request => {
    const url = new URL(request.url);
    const file = files.get(url.pathname);
    if (url.host !== 'client' || !file) return new Response(null, { status: 404 });
    return net.fetch(pathToFileURL(file).href);
  });
  await open();
}).catch(error => {
  dialog.showErrorBox('RemoteConnect startup failed', error.message);
  app.exit(1);
});
app.on('window-all-closed', () => app.quit());
