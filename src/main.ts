import {
  app,
  BaseWindow,
  WebContentsView,
  ipcMain,
  type IpcMainEvent,
  type IpcMainInvokeEvent,
  type Rectangle
} from 'electron';

import { join } from 'node:path';
import BrowserController from './browser-controller';
import type { TabInfo } from './shared/tab-info';

function isRectangle(value: unknown): value is Rectangle {
  if (typeof value !== 'object' || value === null) return false;

  const bounds = value as Record<string, unknown>;

  return (
    typeof bounds.x === 'number' &&
    Number.isFinite(bounds.x) &&
    typeof bounds.y === 'number' &&
    Number.isFinite(bounds.y) &&
    typeof bounds.width === 'number' &&
    Number.isFinite(bounds.width) &&
    bounds.width > 0 &&
    typeof bounds.height === 'number' &&
    Number.isFinite(bounds.height) &&
    bounds.height > 0
  );
}

// This function normalizes a valid url text. If invalid it rejects it
function normalizeHttpURL(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const input = value.trim();
  if (!input || /\s/.test(input)) return null;
  
  let candidate: string;
  if (/^https?:\/\//i.test(input)) {
    candidate = input;
  } else {
    const looksLikeHostPort = /^[^/?#\s]+:\d+(?:[/?#]|$)/.test(input); // allows localhost
    const hasExplicitScheme = /^[a-zA-Z][a-zA-Z\d+.-]*:/.test(input);   // to reject file: or data:
    if (hasExplicitScheme && !looksLikeHostPort) return null;
    candidate = `https://${input}`;
  }

  try {
    const url = new URL(candidate);
    if ( (url.protocol !== 'http:' && url.protocol !== 'https:') || !url.hostname ) return null;
    return url.href;
  } catch {
    return null;
  }
}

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

  let initialTabCreated = false;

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

  const sendTabList = (tabs: TabInfo[]): void => {
    if (sidebar.webContents.isDestroyed()) return;
    sidebar.webContents.send('browser:update-tabs', tabs);
  }
  const browserController = new BrowserController(window, sendTabList);

  const publishTabList = (): void => {
    if (sidebar.webContents.isDestroyed()) return;
    sidebar.webContents.send('browser:update-tabs', browserController.getTabList());
  }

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

  const isTrustedUI = (event: IpcMainEvent | IpcMainInvokeEvent): boolean => {
    return (
      event.sender === sidebar.webContents &&
      event.senderFrame === event.sender.mainFrame
    );
  };
  const isTabId = (value: unknown): value is number => {
    return (
      typeof value === 'number' &&
      Number.isSafeInteger(value) &&
      value >= 0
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
  const handleReportViewportBounds = (event: IpcMainEvent, bounds: unknown): void => {
    if (!isTrustedUI(event)) return;
    if (!isRectangle(bounds)) {
      console.warn('Invalid viewport bounds received');
      return;
    }

    browserController.updateViewportBounds(bounds);
    if (!initialTabCreated) {
      const id = browserController.createTab('https://google.com');
      // Testing
      // browserController.createTab('https://this-definitely-doesnotexist-for-skdjh.com');
      // browserController.createTab('https://example.com');
      if (id !== null) {
        initialTabCreated = true;
        publishTabList();
      }
    }
  };
  const handleCreateTab = (event: IpcMainInvokeEvent): number | null => {
    if (!isTrustedUI(event)) return null;
    const id = browserController.createTab('https://github.com');
    if (id !== null) { publishTabList(); }
    return id;
  }
  const handleSwitchTab = (event: IpcMainInvokeEvent, id: unknown): boolean => {
    if (!isTrustedUI(event) || !isTabId(id)) return false;
    const switched = browserController.switchTab(id);
    if (switched) { publishTabList(); }
    return switched;
  }
  const handleCloseTab = (event: IpcMainInvokeEvent, id: unknown): boolean => {
    if (!isTrustedUI(event) || !isTabId(id)) return false;
    const closed = browserController.closeTab(id);
    if (closed) { publishTabList(); }
    return closed;
  }
  const handleGetTabList = (event: IpcMainInvokeEvent): TabInfo[] | null => {
    if (!isTrustedUI(event)) return null;
    return browserController.getTabList();
  }
  const handleNavigate = (event: IpcMainInvokeEvent, input: unknown): boolean => {
    if (!isTrustedUI(event)) return false;
    const url = normalizeHttpURL(input);
    if (url === null) {
      console.warn('Invalid navigation input:', input);
      return false;
    }
    return browserController.navigateActiveTab(url);
  }

  ipcMain.on('window:close', handleClose);
  ipcMain.on('window:minimize', handleMinimize);
  ipcMain.on('window:toggle-fullscreen', handleToggleFullscreen);
  ipcMain.on('window:report-viewport-bounds', handleReportViewportBounds);
  ipcMain.handle('browser:create-tab', handleCreateTab);
  ipcMain.handle('browser:switch-tab', handleSwitchTab);
  ipcMain.handle('browser:close-tab', handleCloseTab);
  ipcMain.handle('browser:get-tab-list', handleGetTabList);
  ipcMain.handle('browser:navigate', handleNavigate);

  window.on('closed', () => {
    ipcMain.removeListener('window:close', handleClose);
    ipcMain.removeListener('window:minimize', handleMinimize);
    ipcMain.removeListener('window:toggle-fullscreen', handleToggleFullscreen);
    ipcMain.removeListener('window:report-viewport-bounds', handleReportViewportBounds);
    ipcMain.removeHandler('browser:create-tab');
    ipcMain.removeHandler('browser:switch-tab');
    ipcMain.removeHandler('browser:close-tab');
    ipcMain.removeHandler('browser:get-tab-list');
    ipcMain.removeHandler('browser:navigate');
    browserController.destroy();
    sidebar.webContents.close();
  })

  void sidebar.webContents
    .loadFile(join(__dirname, '..', 'ui', 'index.html'))
    .then(() => {
      sidebar.webContents.openDevTools({ mode: 'detach' });
    })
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
