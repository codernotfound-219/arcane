import { BaseWindow, type Rectangle} from 'electron'
import Tab from './Tab'
import type { TabInfo } from './shared/tab-info'

export default class BrowserController {
  private tabs: Tab[] = []
  private activeTabId: number | null = null
  private nextTabId = 0
  private viewportBounds: Rectangle | null = null

  constructor(private readonly window: BaseWindow) {}

  updateViewportBounds(bounds: Rectangle): void {
    this.viewportBounds = {...bounds}

    if (this.activeTabId === null) return
    const activeTab = this.tabs.find(
      tab => tab.getId() === this.activeTabId
    )
    activeTab?.resize(this.viewportBounds)
  }

  switchTab(idx: number): void {
    const bounds = this.viewportBounds;
    if (bounds === null) { 
      console.warn('Viewport Bounds not received yet')
      return;
    }

    const switchToTab = this.tabs.find(
      tab => tab.getId() === idx
    )
    if (!switchToTab || this.activeTabId === idx) return
    if (this.activeTabId !== null) {
      const currentTab = this.tabs.find(
        tab => tab.getId() === this.activeTabId
      )
      currentTab?.hide()
    }

    switchToTab.resize(bounds)
    switchToTab.activate()
    this.activeTabId = idx
  }

  createTab(url: string): number | null {
    const bounds = this.viewportBounds;
    if (bounds === null) { 
      console.warn('Viewport Bounds not received yet')
      return null;
    }
    const id = this.nextTabId
    const tab = new Tab(id, url, this.window, bounds)
    this.tabs.push(tab)
    this.nextTabId++
    this.switchTab(id)

    return id
  }

  closeTab(idx: number): void {
    const index = this.tabs.findIndex(
      tab => tab.getId() === idx
    )
    if (index === -1) return
    
    const closingActiveTab = this.activeTabId === idx
    this.tabs[index].destroy()
    this.tabs.splice(index, 1)
    if (!closingActiveTab) return

    this.activeTabId = null
    const nextIndex = Math.min(index, this.tabs.length - 1)
    const nextTab = this.tabs[nextIndex]
    if (nextTab) {
      this.switchTab(nextTab.getId())
    }
  }

  getTabList(): TabInfo[] {
    return this.tabs.map(tab => {
      const id = tab.getId()
      return {
        id,
        title: tab.title,
        url: tab.url,
        active: id === this.activeTabId
      }
    });
  }

  destroy(): void {
    for (const tab of this.tabs) {
      tab.destroy()
    }
    this.tabs.length = 0
    this.activeTabId = null
  }
}
