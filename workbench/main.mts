import { fileURLToPath } from 'node:url';
import { app, BrowserWindow, dialog, Menu, screen, type IpcMainInvokeEvent } from 'electron';
import { DesktopHost } from './host.mjs';

const page = new URL('./index.html', import.meta.url).href;

function createWindow(): void {
  const area = screen.getPrimaryDisplay().workAreaSize;
  const win = new BrowserWindow({
    title: 'MathTS Workbench',
    width: Math.min(1360, area.width),
    height: Math.min(940, area.height),
    minWidth: 820,
    minHeight: 620,
    useContentSize: true,
    autoHideMenuBar: true,
    webPreferences: {
      preload: fileURLToPath(new URL('./preload.cjs', import.meta.url)),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  });
  const contents = win.webContents;
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
  contents.on('will-navigate', (event) => event.preventDefault());
  contents.on('will-frame-navigate', (event) => event.preventDefault());
  contents.on('will-attach-webview', (event) => event.preventDefault());
  contents.session.setPermissionCheckHandler(
    (source, permission) =>
      source === contents && source.getURL() === page && permission === 'clipboard-sanitized-write'
  );
  contents.session.setPermissionRequestHandler((source, permission, callback) =>
    callback(
      source === contents && source.getURL() === page && permission === 'clipboard-sanitized-write'
    )
  );

  const host = new DesktopHost({
    confirmRun(name) {
      if (win.isDestroyed()) return false;
      return (
        dialog.showMessageBoxSync(win, {
          type: 'warning',
          message: 'Run cells in ' + name + '?',
          detail:
            'Review the source first. The archive checks verify its contents, but cannot identify its author. Only run code you trust.',
          buttons: ['Cancel', 'Run once'],
          defaultId: 0,
          cancelId: 0,
        }) === 1
      );
    },
    async confirmNormalize(name) {
      if (win.isDestroyed()) return false;
      const choice = await dialog.showMessageBox(win, {
        type: 'warning',
        message: 'Rewrite ' + name + ' as normalized YAML?',
        detail:
          'Comments, custom fields and formatting may be lost. Choose Cancel and use Save as to keep the original.',
        buttons: ['Cancel', 'Overwrite original'],
        defaultId: 0,
        cancelId: 0,
      });
      return choice.response === 1;
    },
    async open() {
      if (win.isDestroyed()) return undefined;
      const result = await dialog.showOpenDialog(win, {
        title: 'Open workbook',
        properties: ['openFile'],
        filters: [{ name: 'MathTS workbook', extensions: ['mtsw', 'mdz'] }],
      });
      return result.canceled ? undefined : result.filePaths[0];
    },
    async save(name, extension) {
      if (win.isDestroyed()) return undefined;
      const html = extension === 'html';
      const result = await dialog.showSaveDialog(win, {
        title: html ? 'Export HTML' : 'Save workbook',
        defaultPath: name.toLowerCase().endsWith('.' + extension) ? name : name + '.' + extension,
        properties: ['showOverwriteConfirmation'],
        filters: [{ name: html ? 'HTML' : 'MathTS workbook', extensions: [extension] }],
      });
      return result.canceled ? undefined : result.filePath;
    },
  });

  // Scope every channel to this window's own local top-level document.
  function trusted(event: Pick<IpcMainInvokeEvent, 'sender' | 'senderFrame'>): boolean {
    return (
      event.sender === contents &&
      event.senderFrame !== null &&
      event.senderFrame === contents.mainFrame &&
      event.senderFrame.url === page
    );
  }
  const { ipc } = contents;
  function handle<Args extends unknown[]>(
    channel: string,
    call: (...args: Args) => Promise<unknown>
  ) {
    ipc.handle('workbench:' + channel, async (event, ...args: Args) => {
      if (!trusted(event)) throw new Error('Untrusted Workbench frame.');
      try {
        return await call(...args);
      } catch (error) {
        // Native filesystem and child process errors include absolute paths.
        if (error instanceof Error && 'code' in error) {
          throw new Error('The operation failed. Check the selected file and permissions.');
        }
        throw error;
      }
    });
  }
  handle('open', host.open.bind(host));
  handle('preview', host.preview.bind(host));
  handle('save', host.save.bind(host));
  handle('exportHtml', host.exportHtml.bind(host));
  handle('run', host.run.bind(host));
  handle('cancel', host.cancel.bind(host));
  handle('release', host.release.bind(host));
  handle('convert', host.convert.bind(host));
  ipc.on('workbench:dirty', (event, count) => {
    if (trusted(event)) host.dirty(count);
  });
  win.on('close', (event) => {
    if (!host.hasChanges) return;
    const choice = dialog.showMessageBoxSync(win, {
      type: 'warning',
      message: 'Discard unsaved changes in this window?',
      detail: 'Choose Cancel to return to your workbooks and save your changes.',
      buttons: ['Cancel', 'Discard changes'],
      defaultId: 0,
      cancelId: 0,
    });
    if (choice !== 1) event.preventDefault();
  });
  win.on('closed', () => host.dispose());
  void win.loadURL(page);
}

app.whenReady().then(() => {
  // Keep native editing shortcuts, without a Reload command that bypasses the dirty prompt.
  Menu.setApplicationMenu(
    Menu.buildFromTemplate(
      process.platform === 'darwin'
        ? [{ role: 'appMenu' }, { role: 'editMenu' }]
        : [{ role: 'editMenu' }]
    )
  );
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
