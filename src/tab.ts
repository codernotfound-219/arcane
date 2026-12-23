import { BaseWindow, WebContentsView, type Rectangle, type WebContents} from 'electron'

export default class Tab {
  private readonly id: number
  url: string
  title: string
  favicon: string | null = null
  private readonly window: BaseWindow
  private readonly tabView: WebContentsView
  private readonly contents: WebContents

  constructor(id: number, url: string, window: BaseWindow, bounds: Rectangle) {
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
  }
}
