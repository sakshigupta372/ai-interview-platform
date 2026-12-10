"use client";

import { useEffect, useState } from "react";

export const TOKENS = {
  ink: "var(--u-ink)",
  ink2: "var(--u-ink2)",
  muted: "var(--u-muted)",
  line: "var(--u-line)",
  bg: "var(--u-bg)",
  paper: "var(--u-paper)",
  accent: "var(--u-blue)",
  accentBg: "var(--u-soft)",
  accentLine: "var(--u-line2)",
  warn: "var(--u-amber)",
  bad: "var(--u-red)",
};

export function readDark() {
  if (typeof document === "undefined") return false;
  return document.documentElement.dataset.theme === "dark";
}

export function applyTheme(dark) {
  if (dark) document.documentElement.dataset.theme = "dark";
  else delete document.documentElement.dataset.theme;
  try {
    localStorage.setItem("nexus_theme", dark ? "dark" : "light");
  } catch {}
  window.dispatchEvent(new Event("nexus-theme"));
}

export function toggleTheme() {
  applyTheme(!readDark());
}

// Colors are CSS variables, so light and dark switch without a re-render.
export function useTheme() {
  return TOKENS;
}

export function useDark() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const read = () => setDark(readDark());
    read();
    window.addEventListener("nexus-theme", read);
    return () => window.removeEventListener("nexus-theme", read);
  }, []);
  return dark;
}
