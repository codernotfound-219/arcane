import { BaseWindow, WebContentsView, type Rectangle, type WebContents } from 'electron'
import type { TabLoadingState } from './shared/tab-info'

const FAVICON_GRACE_PERIOD_MS = 750;

export default class Tab {
  private readonly id: number
  url: string
  title: string
  favicon: string | null = null
  loadingState: TabLoadingState = 'loading'
  private mainFrameLoadFailed = false
  private mainFrameLoadFinished = false
  private faviconResolved = false
  private faviconWaitExpired = false
  private faviconWaitTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly window: BaseWindow
  private readonly tabView: WebContentsView
  private readonly contents: WebContents

  constructor(
    id: number,
    url: string,
    window: BaseWindow,
    bounds: Rectangle,
    onTabUpdated: () => void
  ) {
    this.id = id
    this.url = url
    this.title = url
    this.window = window

    this.tabView = new WebContentsView({
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true
      }
    })
    this.contents = this.tabView.webContents

    this.tabView.setBounds(bounds)
    this.tabView.setVisible(false)
    this.window.contentView.addChildView(this.tabView)

    const clearFaviconWaitTimer = (): void => {
      if (this.faviconWaitTimer === null) return;
      clearTimeout(this.faviconWaitTimer);
      this.faviconWaitTimer = null;
    }

    const markTabReady = (): void => {
      if (
        this.mainFrameLoadFailed ||
        !this.mainFrameLoadFinished ||
        !this.faviconResolved ||
        this.loadingState === "loaded"
      ) return;
      this.loadingState = 'loaded'
      clearFaviconWaitTimer();
      onTabUpdated();
      console.log(`TAB ${id}: READY`);
    };

    const startFaviconFallback = (): void => {
      if (this.faviconResolved || this.faviconWaitTimer !== null) return;
      this.faviconWaitTimer = setTimeout(() => {
        this.faviconWaitTimer = null;
        this.faviconWaitExpired = true;
        if (this.mainFrameLoadFailed || !this.mainFrameLoadFinished) return;

        this.faviconResolved = true;
        console.log(`TAB ${id}: Favicon unavailable or Timed out`);
        markTabReady();
      }, FAVICON_GRACE_PERIOD_MS);
    }

    const updateURL = (url: string): void => {
      if (this.url === url) return;
      this.url = url;
      if (this.loadingState === 'loaded') onTabUpdated();
      console.log(`TAB_URL_UPDATED ${id}: ${url}`);
    }

    this.contents.on('page-title-updated', (_event, title) => {
      if (this.title === title) return;
      this.title = title;
      if (this.loadingState === 'loaded') onTabUpdated();
      console.log(`TAB_TITLE_UPDATED ${id}: ${title}`);
    })
    this.contents.on('page-favicon-updated', (_event, favicons) => {
      if (this.faviconWaitExpired) return;
      const wasLoaded = this.loadingState === 'loaded';
      const favicon = favicons[0] ?? null;
      const changed = this.favicon !== favicon;
      this.favicon = favicon;
      this.faviconResolved = true;
      clearFaviconWaitTimer();
      
      if (this.mainFrameLoadFinished) markTabReady();
      if (wasLoaded && changed) onTabUpdated();
    })
    this.contents.on('did-navigate', (_event, url) => {
      updateURL(url);
    })
    this.contents.on('did-navigate-in-page', (_event, url, isMainFrame) => {
      if (!isMainFrame) return;
      updateURL(url);
    })
    this.contents.on('did-start-navigation', (details) => {
      if (!details.isMainFrame || details.isSameDocument) return;
      clearFaviconWaitTimer();
      this.mainFrameLoadFailed = false;
      this.mainFrameLoadFinished = false;
      this.faviconResolved = false;
      this.faviconWaitExpired = false;
      this.favicon = null;

      if (this.loadingState !== 'loading') {
        this.loadingState = 'loading';
        onTabUpdated();
      }
      console.log(
        `[TAB ${id}] Main-Frame navigation started: ${details.url}`
      );
    })
    this.contents.on('did-finish-load', () => {
      if (this.mainFrameLoadFailed) return;
      this.mainFrameLoadFinished = true;
      this.url = this.contents.getURL() || this.url;
      this.title = this.contents.getTitle() || this.title;
      console.log(`[TAB ${id}] Document Finished Loading`);
      startFaviconFallback();
      markTabReady();
    })
    this.contents.on('did-fail-load', (
      _event,
      errorCode,
      errorDescription,
      validatedURL,
      isMainFrame) => {
      if (!isMainFrame) return;
      this.mainFrameLoadFailed = true;
      this.mainFrameLoadFinished = false;
      clearFaviconWaitTimer();

      if (this.loadingState === 'failed') return;
      this.loadingState = 'failed';
      onTabUpdated();
      console.log(`TAB_FAILED ${id}: ${errorDescription} (${errorCode}) - ${validatedURL}`);
    })

    this.contents.loadURL(url)
      .then(() => {
        console.log(`TAB_LOADED ${id}`)
      })
      .catch((err: unknown) => {
        console.error(`TAB_FAILED ${id}`, err)
      })

  }

  resize(bounds: Rectangle): void {
    this.tabView.setBounds(bounds)
  }

  hide(): void {
    this.tabView.setVisible(false)
  }
  
  navigate(url: string): void {
    void this.contents.loadURL(url).catch((error: unknown) => {
      console.error(`[TAB ${this.id}] Naviation Failed:`, error);
    });
  }

  activate(): void {
    this.tabView.setVisible(true)
  }

  getId(): number {
    return this.id
  }

  destroy(): void {
    if (!this.window.isDestroyed()) {
      this.window.contentView.removeChildView(this.tabView);
    }

    if (!this.contents.isDestroyed()) {
      this.contents.close();
    }

    if (this.faviconWaitTimer !== null) {
      clearTimeout(this.faviconWaitTimer);
      this.faviconWaitTimer = null;
    }
  }
}
