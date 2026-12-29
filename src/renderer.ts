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

const renderTabs = (tabs: ArcaneTabInfo[]): void => {
  console.log("[RENDERER] Tabs:", tabs);
};

const unsubscribeTabUpdates = window.arcaneWindow.onUpdateTabs(renderTabs);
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
