import { contextBridge, ipcRenderer } from 'electron';
import type { TabInfo } from './shared/tab-info';

console.log('[preload] Loaded');

contextBridge.exposeInMainWorld('arcaneWindow', {
  close: () => {
    console.log('[preload] Close requested');
    ipcRenderer.send('window:close');
  },

  minimize: () => {
    console.log('[preload] Minimize requested');
    ipcRenderer.send('window:minimize');
  },

  toggleFullscreen: () => {
    console.log('[preload] Fullscreen requested');
    ipcRenderer.send('window:toggle-fullscreen');
  },

  reportViewportBounds: (bounds: {
    x: number;
    y: number;
    width: number;
    height: number;
  }) => {
    ipcRenderer.send('window:report-viewport-bounds', bounds);
  },

  createTab: (): Promise<number | null> => {
    return ipcRenderer.invoke('browser:create-tab');
  },

  switchTab: (id: number): Promise<boolean> => {
    return ipcRenderer.invoke('browser:switch-tab', id);
  },

  closeTab: (id: number): Promise<boolean> => {
    return ipcRenderer.invoke('browser:close-tab', id);
  },

  getTabList: (): Promise<TabInfo[] | null> => {
    return ipcRenderer.invoke('browser:get-tab-list');
  },
  
  navigate: (url: string): Promise<boolean> => {
    return ipcRenderer.invoke('browser:navigate', url);
  },
  
  onUpdateTabs: (callback: (tabs: TabInfo[]) => void): (() => void) => {
    const listener = (_event: Electron.IpcRendererEvent, tabs: TabInfo[]) => { callback(tabs); }
    ipcRenderer.on('browser:update-tabs', listener);
    return () => {
      ipcRenderer.removeListener('browser:update-tabs', listener);
    };
  }
});
