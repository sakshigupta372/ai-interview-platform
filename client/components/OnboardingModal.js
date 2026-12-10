"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

const KEY = "nexus_onboarded";

const STEPS = [
  ["Pick a role", "Tell us the job you want to practise for."],
  ["Answer questions", "Speak or type. The first interviews are free."],
  ["Read your report", "Each answer is scored, with what to fix."],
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

  if (pathname !== "/" || !open) return null;

  return (
    <div className="ui" onClick={close}
      style={{ position: "fixed", inset: 0, minHeight: 0, zIndex: 70, display: "grid", placeItems: "center", padding: 20, background: "rgba(22,24,29,0.5)" }}>
      <div role="dialog" aria-modal="true" aria-labelledby="onboard-title" className="ui-card ui-stack"
        style={{ width: "min(440px, 100%)" }} onClick={(e) => e.stopPropagation()}>
        <h2 id="onboard-title" style={{ fontSize: 22 }}>Three steps to your first score</h2>
        {STEPS.map(([title, body], i) => (
          <div key={title}>
            <b>{i + 1}. {title}</b>
            <p className="ui-muted">{body}</p>
          </div>
        ))}
        <div className="ui-row" style={{ justifyContent: "flex-end" }}>
          <button type="button" className="ui-btn ghost" onClick={close}>Skip</button>
          <button type="button" className="ui-btn" onClick={() => { close(); router.push("/interview"); }}>Set up my interview</button>
        </div>
      </div>
    </div>
  );
}
