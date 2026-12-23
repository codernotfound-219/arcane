export {};

declare global {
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
    };
  }
}
