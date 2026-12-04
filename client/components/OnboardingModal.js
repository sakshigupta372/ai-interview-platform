"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, X } from "lucide-react";

const KEY = "nexus_onboarded";

const STEPS = [
  { n: "1", title: "Sign in", body: "Your interviews, scores, and mentor plan stay on your account." },
  { n: "2", title: "Pick a role", body: "Start a mock interview. The first three are free. You do not paste an API key." },
  { n: "3", title: "Read the report", body: "Each answer is scored. Mentor turns the weak spots into a practice plan." },
];

export default function OnboardingModal() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (pathname !== "/") return;
    try {
      if (!localStorage.getItem(KEY)) setOpen(true);
    } catch {}
  }, [pathname]);

  const close = () => {
    try { localStorage.setItem(KEY, "1"); } catch {}
    setOpen(false);
  };

  const start = () => {
    close();
    router.push("/interview");
  };

  if (pathname !== "/") return null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={close}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 70,
            display: "grid",
            placeItems: "center",
            padding: 20,
            background: "rgba(28,23,19,0.45)",
          }}
        >
          <motion.div
            role="dialog"
            aria-labelledby="onboard-title"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "min(440px, 100%)",
              background: "#FBFAF7",
              color: "#0E1A3A",
              borderRadius: 22,
              padding: "22px 22px 18px",
              boxShadow: "0 30px 70px -28px rgba(28,23,19,0.55)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
              <div>
                <p style={{ margin: 0, fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "#596079" }}>NEXUS.AI</p>
                <h2 id="onboard-title" style={{ margin: "6px 0 0", fontSize: 24, letterSpacing: "-0.03em" }}>Practice, then see what to fix</h2>
              </div>
              <button type="button" aria-label="Close" onClick={close} style={{ border: "1px solid #E3E5F1", background: "#fff", borderRadius: 10, width: 32, height: 32, cursor: "pointer", color: "#36405F" }}>
                <X size={15} />
              </button>
            </div>
            <div style={{ display: "grid", gap: 10, marginTop: 18 }}>
              {STEPS.map((step) => (
                <div key={step.n} style={{ display: "grid", gridTemplateColumns: "28px 1fr", gap: 10, alignItems: "start" }}>
                  <span style={{ width: 28, height: 28, borderRadius: 99, background: "#ECEBFE", color: "#4A3DF0", display: "grid", placeItems: "center", fontWeight: 700, fontSize: 13 }}>{step.n}</span>
                  <div>
                    <p style={{ margin: 0, fontWeight: 700, fontSize: 14 }}>{step.title}</p>
                    <p style={{ margin: "2px 0 0", fontSize: 13, lineHeight: 1.45, color: "#36405F" }}>{step.body}</p>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 18 }}>
              <button type="button" onClick={close} style={{ border: "none", background: "transparent", color: "#596079", fontWeight: 600, padding: "10px 12px", cursor: "pointer" }}>Skip</button>
              <button type="button" onClick={start} style={{ border: "none", background: "#4A3DF0", color: "#fff", fontWeight: 700, borderRadius: 12, padding: "10px 16px", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 8 }}>
                Start interview <ArrowRight size={15} />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
