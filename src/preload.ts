import { contextBridge, ipcRenderer } from 'electron';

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
});
