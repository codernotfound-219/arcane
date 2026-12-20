import { app, BaseWindow, WebContentsView, ipcMain, IpcMainEvent } from 'electron';
import { join } from 'node:path';

function createMainWindow(): void {
  const window = new BaseWindow({
    width: 1000,
    height: 800,
    minWidth: 500,
    minHeight: 400,
    title: 'Arcane',
    backgroundColor: '#090b0f',
    ...(process.platform === 'darwin' ? { titleBarStyle: 'hidden' as const } : {}),
  });

  if (process.platform === 'darwin') {
    window.setWindowButtonVisibility(false);
  }

  const sidebar = new WebContentsView({
    webPreferences: {
      preload: join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true
    },
  });

  window.contentView.addChildView(sidebar);

  const updateBounds = () => {
    const [width, height] = window.getContentSize();
    sidebar.setBounds({
      x: 0,
      y: 0,
      width,
      height,
    });
  }

  updateBounds();
  window.on('resize', updateBounds);

  const isTrustedUI = (event: IpcMainEvent): boolean => {
    return (
      event.sender === sidebar.webContents &&
      event.senderFrame === event.sender.mainFrame
    );
  };

  const handleClose = (event: IpcMainEvent): void => {
    if (!isTrustedUI(event)) return;
    window.close();
  };
  const handleMinimize = (event: IpcMainEvent): void => {
    if (!isTrustedUI(event)) return;
    window.minimize();
  };
  const handleToggleFullscreen = (event: IpcMainEvent): void => {
    if (!isTrustedUI(event)) return;
    window.setFullScreen(!window.isFullScreen());
  };

  ipcMain.on('window:close', handleClose);
  ipcMain.on('window:minimize', handleMinimize);
  ipcMain.on('window:toggle-fullscreen', handleToggleFullscreen);

  window.on('closed', () => {
    ipcMain.removeListener('window:close', handleClose);
    ipcMain.removeListener('window:minimize', handleMinimize);
    ipcMain.removeListener('window:toggle-fullscreen', handleToggleFullscreen);
    sidebar.webContents.close();
  })

  void sidebar.webContents
    .loadFile(join(__dirname, '..', 'ui', 'index.html'))
    .catch((error: unknown) => {
      console.error('Failed to load Sidebar: ', error);
    })
}


app.whenReady().then(() => {
  createMainWindow();
  app.on('activate', () => {
    if (BaseWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
