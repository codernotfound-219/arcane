export {};

declare global {
  interface Window {
    arcaneWindow: {
      close: () => void;
      minimize: () => void;
      toggleFullscreen: () => void;
    };
  }
}
