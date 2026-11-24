"use client";

export function ThemeToggle() {
  function toggleTheme() {
    const current = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    const next = current === "dark" ? "light" : "dark";

    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("storescan-theme", next);
    } catch {
      // Storage can be unavailable in private browsing; the DOM theme still changes for this view.
    }
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="theme-toggle"
      aria-label="Toggle light and dark theme"
      title="Toggle theme"
    >
      <span aria-hidden="true" className="theme-icon-light">
        ☾
      </span>
      <span aria-hidden="true" className="theme-icon-dark">
        ☀
      </span>
    </button>
  );
}
