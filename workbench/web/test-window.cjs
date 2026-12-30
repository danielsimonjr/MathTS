// Exercise the HTTP application in CI's Chromium with no preload or desktop host.
const { app, BrowserWindow } = require('electron');
const address = new URL(process.argv.find((value) => value.startsWith('http://127.0.0.1:')));
if (address.hostname !== '127.0.0.1' || address.protocol !== 'http:')
  throw new Error('Expected the local test server');
app.whenReady().then(() => {
  const win = new BrowserWindow({
    width: 1460,
    height: 930,
    useContentSize: true,
    minWidth: 280,
    minHeight: 320,
    webPreferences: { sandbox: true, nodeIntegration: false, contextIsolation: true },
  });
  win.setMenu(null);
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-prevent-unload', (e) => e.preventDefault());
  win.loadURL(address.href);
});
app.on('window-all-closed', () => app.quit());
