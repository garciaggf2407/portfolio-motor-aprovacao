import { useState } from "react";
import { applyTheme, getInitialTheme, Theme } from "../theme";

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme());

  function toggle() {
    const next: Theme = theme === "light" ? "dark" : "light";
    applyTheme(next);
    setTheme(next);
  }

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggle}
      aria-pressed={theme === "light"}
      aria-label="Alternar tema"
    >
      <span className="theme-toggle-dot" />
    </button>
  );
}
