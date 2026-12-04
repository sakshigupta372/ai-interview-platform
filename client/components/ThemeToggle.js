"use client";

import { Moon, Sun } from "lucide-react";
import { motion } from "framer-motion";
import { toggleTheme, useDark } from "@/lib/theme";

/** Compact focus switch: sun on the left, moon on the right. One click flips the whole app. */
export default function ThemeToggle() {
  const dark = useDark();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={dark}
      style={{
        position: "fixed",
        left: 16,
        bottom: 16,
        zIndex: 60,
        width: 92,
        height: 40,
        borderRadius: 999,
        border: "1px solid rgba(90,65,35,0.18)",
        padding: 4,
        cursor: "pointer",
        background: dark
          ? "linear-gradient(180deg,#3A3128 0%,#2A231C 100%)"
          : "linear-gradient(180deg,#F7F1E8 0%,#E6DACA 100%)",
        boxShadow: dark
          ? "inset 0 1px 0 rgba(255,255,255,.08), 0 10px 24px -16px rgba(0,0,0,.7)"
          : "inset 0 1px 0 #fff, 0 10px 24px -16px rgba(70,45,20,.45)",
      }}
    >
      <motion.span
        aria-hidden
        animate={{ x: dark ? 52 : 0 }}
        transition={{ type: "spring", stiffness: 420, damping: 32 }}
        style={{
          display: "grid",
          placeItems: "center",
          width: 32,
          height: 32,
          borderRadius: 999,
          background: dark
            ? "radial-gradient(120% 120% at 30% 18%, #4A5568, #2C3148)"
            : "radial-gradient(120% 120% at 30% 18%, #FFFFFF, #E2D5C3)",
          boxShadow: "0 4px 10px rgba(70,45,20,.28)",
          color: dark ? "#C9D0FF" : "#C9822F",
        }}
      >
        {dark ? <Moon size={15} strokeWidth={1.8} /> : <Sun size={15} strokeWidth={1.8} />}
      </motion.span>
    </button>
  );
}
