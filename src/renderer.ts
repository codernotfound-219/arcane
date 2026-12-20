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
