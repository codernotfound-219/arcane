import { BaseWindow, type Rectangle} from 'electron'
import Tab from './tab'
import type { TabInfo } from './shared/tab-info'

export default class BrowserController {
  private tabs: Tab[] = []
  private activeTabId: number | null = null
  private nextTabId = 0
  private viewportBounds: Rectangle | null = null

  constructor(
    private readonly window: BaseWindow,
    private readonly onTabsChanged: (tabs: TabInfo[]) => void
  ) {}

  private notifyTabsChanged(): void {
    this.onTabsChanged(this.getTabList());
  }

  updateViewportBounds(bounds: Rectangle): void {
    this.viewportBounds = {...bounds}

    if (this.activeTabId === null) return
    const activeTab = this.tabs.find(
      tab => tab.getId() === this.activeTabId
    )
    activeTab?.resize(this.viewportBounds)
  }

  switchTab(id: number): boolean {
    const bounds = this.viewportBounds;
    if (bounds === null) { 
      console.warn('Viewport Bounds not received yet')
      return false
    }

    const switchToTab = this.tabs.find(
      tab => tab.getId() === id
    )
    if (!switchToTab || this.activeTabId === id) return false
    if (this.activeTabId !== null) {
      const currentTab = this.tabs.find(
        tab => tab.getId() === this.activeTabId
      )
      currentTab?.hide()
    }

    switchToTab.resize(bounds)
    switchToTab.activate()
    this.activeTabId = id
    return true
  }

  navigateActiveTab(url: string): boolean {
    if (this.activeTabId === null) {
      console.warn('No active tab to navigate');
      return false;
    }
    const activeTab = this.tabs.find( tab => tab.getId() === this.activeTabId );
    if (!activeTab) {
      console.warn('Active tab not found');
      return false;
    }
    activeTab.navigate(url);
    return true;
  }

  createTab(url: string): number | null {
    const bounds = this.viewportBounds;
    if (bounds === null) { 
      console.warn('Viewport Bounds not received yet')
      return null;
    }
    const id = this.nextTabId
    const tab = new Tab(id, url, this.window, bounds, () => this.notifyTabsChanged())
    this.tabs.push(tab)
    this.nextTabId++
    this.switchTab(id)

    return id
  }

  closeTab(id: number): boolean {
    const index = this.tabs.findIndex(
      tab => tab.getId() === id
    )
    if (index === -1) return false
    
    const closingActiveTab = this.activeTabId === id
    this.tabs[index].destroy()
    this.tabs.splice(index, 1)
    if (!closingActiveTab) return true

    this.activeTabId = null
    const nextIndex = Math.min(index, this.tabs.length - 1)
    const nextTab = this.tabs[nextIndex]
    if (nextTab) {
      this.switchTab(nextTab.getId())
    }
    return true
  }

  getTabList(): TabInfo[] {
    return this.tabs.map(tab => {
      const id = tab.getId()
      return {
        id,
        title: tab.title,
        url: tab.url,
        active: id === this.activeTabId,
        favicon: tab.favicon,
        loadingState: tab.loadingState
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
