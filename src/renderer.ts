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

const tabsContainer = document.querySelector<HTMLUListElement>(".tabs");
const renderTabs = (tabs: ArcaneTabInfo[]): void => {
  if (!tabsContainer) return;
  const fragment = document.createDocumentFragment();
  
  for (const tab of tabs) {
    const tabElement = document.createElement("li");
    tabElement.className = tab.active? "tab is-active" : "tab";
    
    const mainButton = document.createElement("button");
    mainButton.type = "button";
    mainButton.className = "tab-main";
    mainButton.dataset.action = "switch";
    mainButton.dataset.tabId = String(tab.id);
    mainButton.title = tab.url;
    const title = document.createElement("span");
    title.className = "tab-title";
    title.textContent = tab.title || tab.url || "Untitled";

    if (tab.favicon){
      const favicon = document.createElement("img");
      favicon.className = "fav";
      favicon.alt = "";
      favicon.referrerPolicy = "no-referrer";
      favicon.src = tab.favicon;
      
      favicon.addEventListener("error", () => {
        favicon.remove();
      }, { once: true });
      
      mainButton.appendChild(favicon);
    }

    mainButton.appendChild(title);

    const actions = document.createElement("div");
    actions.className = "tab-actions";

    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.dataset.action = "close";
    closeButton.dataset.tabId = String(tab.id);
    closeButton.setAttribute(
      "aria-label",
      `Close ${tab.title || "tab"}`
    );
    closeButton.textContent = "×";

    actions.appendChild(closeButton);

    tabElement.append(mainButton, actions);
    fragment.appendChild(tabElement);
  }

  tabsContainer.replaceChildren(fragment);
};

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
