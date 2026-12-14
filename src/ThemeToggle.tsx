import { useEffect, useState } from "react";

const storageKey = "ui-demos-theme";
const systemDark = matchMedia("(prefers-color-scheme: dark)");

const themes = {
  system: { label: "跟随系统", next: "dark", icon: "M4 4h16v11H4zM8 20h8m-4-5v5" },
  dark: {
    label: "深色",
    next: "light",
    icon: "M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z",
  },
  light: {
    label: "浅色",
    next: "system",
    icon: "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0-5v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19",
  },
} as const;

type Theme = keyof typeof themes;

function readPreference(): Theme {
  try {
    const saved = localStorage.getItem(storageKey);
    return saved === "light" || saved === "dark" ? saved : "system";
  } catch {
    return "system";
  }
}

let preference = readPreference();

function applyTheme() {
  document.documentElement.dataset.theme =
    preference === "system" ? (systemDark.matches ? "dark" : "light") : preference;
}

applyTheme();

export function ThemeToggle() {
  const [selected, setSelected] = useState(preference);
  const { label, next, icon } = themes[selected];
  const actionLabel = `当前主题：${label}，切换至${themes[next].label}`;

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key === storageKey || event.key === null) {
        preference = readPreference();
        applyTheme();
        setSelected(preference);
      }
    }

    systemDark.addEventListener("change", applyTheme);
    window.addEventListener("storage", onStorage);
    return () => {
      systemDark.removeEventListener("change", applyTheme);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  function select(theme: Theme) {
    preference = theme;
    applyTheme();
    setSelected(theme);

    try {
      if (theme === "system") {
        localStorage.removeItem(storageKey);
      } else {
        localStorage.setItem(storageKey, theme);
      }
    } catch {
      return;
    }
  }

  return (
    <button
      type="button"
      className="demo-button demo-theme-toggle"
      aria-label={actionLabel}
      title={actionLabel}
      onClick={() => select(next)}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={icon} />
      </svg>
    </button>
  );
}
