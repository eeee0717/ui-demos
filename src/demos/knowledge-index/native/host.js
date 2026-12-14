const storageKey = "ui-demos-theme";

export function createHost(player) {
  const system = window.matchMedia("(prefers-color-scheme: dark)");
  let parentRoot;
  try {
    if (window.parent !== window) {
      parentRoot = window.parent.document.documentElement;
    }
  } catch {
    parentRoot = undefined;
  }

  function sync() {
    let theme = parentRoot?.dataset.theme;
    if (theme !== "light" && theme !== "dark") {
      try {
        theme = window.localStorage.getItem(storageKey);
      } catch {
        theme = undefined;
      }
    }
    const dark = theme === "dark" || (theme !== "light" && system.matches);
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
    player.setDark(dark);
  }

  if (parentRoot) {
    new MutationObserver(sync).observe(parentRoot, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
  }
  window.addEventListener("storage", (event) => {
    if (event.key === storageKey || event.key === null) {
      sync();
    }
  });
  system.addEventListener("change", sync);
  sync();

  return {
    call(name) {
      throw new Error(`Unsupported host call: ${name}`);
    },
  };
}
