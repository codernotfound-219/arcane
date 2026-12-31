const trafficContainer = document.querySelector(".traffic");

const actions = {
  close: () => window.arcaneWindow.close(),
  minimize: () => window.arcaneWindow.minimize(),
  fullscreen: () => window.arcaneWindow.toggleFullscreen(),
};

trafficContainer?.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;

  const btn = target.closest("button[data-action]");
  if (!(btn instanceof HTMLButtonElement)) return;
  if (!trafficContainer.contains(btn)) return;

  const action = btn.dataset.action;
  switch (action) {
    case "close":
      actions.close();
      break;

    case "minimize":
      actions.minimize();
      break;

    case "fullscreen":
      actions.fullscreen();
      break;
  }
});

const viewport = document.querySelector<HTMLElement>('.viewport');

if (viewport) {
  const reportViewportBounds = () => {
    const rect = viewport.getBoundingClientRect();
    window.arcaneWindow.reportViewportBounds({
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height
    });
  };

  const observer = new ResizeObserver(reportViewportBounds);
  observer.observe(viewport);
  reportViewportBounds();
}

let latestTabSnapshot: ArcaneTabInfo[] = [];
let pendingNavigation: {
  tabId: number;
  input: string;
} | null = null;

const omniboxInput = document.querySelector<HTMLInputElement>(".omnibox input");
let isEditingOmnibox = false;

omniboxInput?.addEventListener("focus", () => {
  isEditingOmnibox = true;
});
omniboxInput?.addEventListener("input", () => {
  isEditingOmnibox = true;
});
omniboxInput?.addEventListener("keydown", async (event) => {
  if (event.key !== "Enter" || event.isComposing) return;
  event.preventDefault();

  const input = omniboxInput.value.trim();
  if (!input) return;

  try {
    isEditingOmnibox = false;
    const activeTab = latestTabSnapshot.find(tab => tab.active);
    if (!activeTab) {
      console.warn('No active tab!');
      return;
    }
    pendingNavigation = {
      tabId: activeTab.id,
      input
    };
    const accepted = await window.arcaneWindow.navigate(input);
    if (!accepted) {
      pendingNavigation = null;
      syncOmnibox(latestTabSnapshot);
      console.warn("Navigation request rejected:", input);
    }
  } catch (error) {
    pendingNavigation = null;
    syncOmnibox(latestTabSnapshot);
    console.error("Navigation request failed:", error);
  }
});

const newTabButton = document.querySelector<HTMLButtonElement>('.new-tab');
newTabButton?.addEventListener('click', async () => {
  try {
    const id = await window.arcaneWindow.createTab();
    if (id === null) {
      console.warn('Failed to create tab');
      return;
    }
    console.log(`CREATED_TAB: ${id}`);
  } catch (error) {
    console.error('Failed to create tab: ', error);
  }
});

type FaviconLoadState = 'pending' | 'loaded' | 'failed';
const faviconLoadStates = new Map<string, FaviconLoadState>();

const syncOmnibox = (tabs: ArcaneTabInfo[]): void => {
  if (!omniboxInput || isEditingOmnibox) return;
  const activeTab = tabs.find(tab => tab.active);
  if (!activeTab) {
    omniboxInput.value = "";
    return;
  }
  const pending = pendingNavigation;

  if (pending !== null && pending.tabId === activeTab.id) {
    if (activeTab.loadingState === "loading") {
      omniboxInput.value = pending.input;
      return;
    }

    if (activeTab.loadingState === "failed") {
      omniboxInput.value = pending.input;
      pendingNavigation = null;
      return;
    }

    pendingNavigation = null;
  }
  omniboxInput.value = activeTab.url;
}

omniboxInput?.addEventListener("blur", () => {
  isEditingOmnibox = false;
  syncOmnibox(latestTabSnapshot);
});

const preloadFavicon = (url: string): void => {
  if (faviconLoadStates.has(url)) return;
  faviconLoadStates.set(url, 'pending');
  const image = new Image();
  image.referrerPolicy = 'no-referrer';
  image.onload = () => {
    faviconLoadStates.set(url, 'loaded');
    renderTabs(latestTabSnapshot);
  }
  image.onerror = () => {
    faviconLoadStates.set(url, 'failed');
    renderTabs(latestTabSnapshot);
  }
  image.src = url;
}

const tabsContainer = document.querySelector<HTMLUListElement>(".tabs");
function renderTabs(tabs: ArcaneTabInfo[]): void {
  if (!tabsContainer) return;

  latestTabSnapshot = tabs;
  syncOmnibox(tabs);

  const fragment = document.createDocumentFragment();

  for (const tab of tabs) {
    const tabElement = document.createElement('li');
    tabElement.className = tab.active ? 'tab is-active' : 'tab';

    const mainButton = document.createElement('button');
    mainButton.type = 'button';
    mainButton.className = 'tab-main';
    mainButton.dataset.action = 'switch';
    mainButton.dataset.tabId = String(tab.id);

    // Determine whether the favicon is ready for presentation.
    let waitingForFavicon = false;

    if (tab.loadingState === 'loaded' && tab.favicon) {
      const faviconState = faviconLoadStates.get(tab.favicon);

      if (!faviconState) {
        preloadFavicon(tab.favicon);
        waitingForFavicon = true;
      } else if (faviconState === 'pending') {
        waitingForFavicon = true;
      }
    }

    const shouldShowLoading =
      tab.loadingState === 'loading' || waitingForFavicon;

    if (shouldShowLoading) {
      mainButton.title = 'Loading...';

      const status = document.createElement('span');
      status.className = 'tab-status is-loading';
      status.setAttribute('aria-hidden', 'true');

      const title = document.createElement('span');
      title.className = 'tab-title';
      title.textContent = 'Loading...';

      mainButton.append(status, title);

    } else if (tab.loadingState === 'failed') {
      mainButton.title = `Failed to load: ${tab.url}`;

      const status = document.createElement('span');
      status.className = 'tab-status is-failed';
      status.setAttribute('aria-hidden', 'true');
      status.textContent = '!';

      const title = document.createElement('span');
      title.className = 'tab-title';
      title.textContent = 'Failed to load';

      mainButton.append(status, title);

    } else {
      mainButton.title = tab.url;

      if (
        tab.favicon &&
        faviconLoadStates.get(tab.favicon) === 'loaded'
      ) {
        const favicon = document.createElement('img');
        favicon.className = 'fav';
        favicon.alt = '';
        favicon.referrerPolicy = 'no-referrer';
        favicon.src = tab.favicon;

        mainButton.appendChild(favicon);
      }

      const title = document.createElement('span');
      title.className = 'tab-title';
      title.textContent = tab.title || tab.url || 'Untitled';

      mainButton.appendChild(title);
    }

    const actions = document.createElement('div');
    actions.className = 'tab-actions';

    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.dataset.action = 'close';
    closeButton.dataset.tabId = String(tab.id);

    closeButton.setAttribute(
      'aria-label',
      `Close ${tab.loadingState === 'loaded' ? tab.title : 'tab'}`
    );

    closeButton.textContent = '×';

    actions.appendChild(closeButton);

    tabElement.append(mainButton, actions);
    fragment.appendChild(tabElement);
  }

  tabsContainer.replaceChildren(fragment);
}

tabsContainer?.addEventListener("click", async (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;

  const button = target.closest<HTMLButtonElement>(
    "button[data-action][data-tab-id]"
  );
  if (!button || !tabsContainer.contains(button)) return;

  const id = Number(button.dataset.tabId);
  if (!Number.isSafeInteger(id) || id < 0) return;

  try {
    switch (button.dataset.action) {
      case "switch": {
        await window.arcaneWindow.switchTab(id);
        break;
      }
      case "close": {
        await window.arcaneWindow.closeTab(id);
        break;
      }
    }
  } catch (error) {
    console.error("Tab action failed:", error);
  }
});

window.arcaneWindow.onUpdateTabs(renderTabs);

window.arcaneWindow
  .getTabList()
  .then((tabs) => {
    if (tabs === null) {
      console.warn("Could not retrieve tabs");
      return;
    }
    renderTabs(tabs);
  })
  .catch((error) => {
    console.error("Failed to retrieve tabs:", error);
  });
