import type { TabInfo } from './shared/tab-info';
export {};

declare global {
  type ArcaneTabInfo = import('./shared/tab-info').TabInfo;

  interface Window {
    arcaneWindow: {
      close: () => void;
      minimize: () => void;
      toggleFullscreen: () => void;
      reportViewportBounds: (bounds: {
        x: number;
        y: number;
        width: number;
        height: number;
      }) => void;
      createTab: () => Promise<number | null>;
      switchTab: (id: number) => Promise<boolean>;
      closeTab: (id: number) => Promise<boolean>;
      getTabList: () => Promise<ArcaneTabInfo[] | null>;
      navigate: (url: string) => Promise<boolean>;
      onUpdateTabs: (callback: (tabs: ArcaneTabInfo[]) => void) => () => void;
    };
  }
}
