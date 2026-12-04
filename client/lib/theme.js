"use client";

import { useEffect, useState } from "react";

export const LIGHT = {
  ink: "#0E1A3A",
  ink2: "#36405F",
  muted: "#596079",
  line: "#E3E5F1",
  bg: "#FBFAF7",
  paper: "#FFFFFF",
  accent: "#4A3DF0",
  accentBg: "#ECEBFE",
  accentLine: "#DCE0FA",
  warn: "#B4690E",
  bad: "#C62A2F",
  nav: "rgba(251,250,247,0.88)",
};

export const DARK = {
  ink: "#F3E9DC",
  ink2: "#D9CBB7",
  muted: "#B7A898",
  line: "rgba(243,233,220,0.14)",
  bg: "#1C1713",
  paper: "#2A231C",
  accent: "#A8B0FF",
  accentBg: "rgba(142,155,255,0.14)",
  accentLine: "rgba(142,155,255,0.32)",
  warn: "#E39A3B",
  bad: "#FF8A80",
  nav: "rgba(28,23,19,0.92)",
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

export function useTheme() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const read = () => setDark(readDark());
    read();
    window.addEventListener("nexus-theme", read);
    return () => window.removeEventListener("nexus-theme", read);
  }, []);
  return dark ? DARK : LIGHT;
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
