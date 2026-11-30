(() => {
  const root = document.documentElement;
  const scheme = document.querySelector('meta[name="color-scheme"]');
  const storageKey = "integerai-site-theme";
  const defaultTheme = "dark";

  function applyTheme(theme) {
    const resolved = theme === "light" ? "light" : "dark";
    root.dataset.sdTheme = resolved;
    scheme.content = resolved;

    const label = resolved === "dark" ? "切换到浅色主题" : "切换到深色主题";
    document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
      button.setAttribute("aria-label", label);
      button.title = label;
    });
  }

  let preference = defaultTheme;
  try {
    preference = localStorage.getItem(storageKey) || defaultTheme;
  } catch {
    // Theme switching still works when browser storage is unavailable.
  }
  applyTheme(preference);

  document.addEventListener("DOMContentLoaded", () => {
    applyTheme(root.dataset.sdTheme);
    document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
      button.addEventListener("click", () => {
        const next = root.dataset.sdTheme === "dark" ? "light" : "dark";
        applyTheme(next);
        try {
          localStorage.setItem(storageKey, next);
        } catch {
          // Keep the selected theme for the current page.
        }
      });
    });
  });

  window.addEventListener("storage", (event) => {
    if (event.key === storageKey || event.key === null) {
      applyTheme(event.newValue || defaultTheme);
    }
  });
})();
