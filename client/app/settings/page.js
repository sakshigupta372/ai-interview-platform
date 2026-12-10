"use client";

import { useEffect, useState } from "react";
import { useClerk, useUser } from "@clerk/nextjs";
import AppShell from "@/components/AppShell";
import { applyTheme, useDark } from "@/lib/theme";
import { loadVoiceSpeed, setVoiceSpeed } from "@/lib/tts";

export default function SettingsPage() {
  const dark = useDark();
  const { user } = useUser();
  const { openUserProfile } = useClerk();
  const [speed, setSpeed] = useState(1);

  useEffect(() => { setSpeed(loadVoiceSpeed()); }, []);

  return (
    <AppShell active="settings">
      <div>
        <h1>Settings</h1>
        <p className="ui-muted">Your preferences, saved in this browser.</p>
      </div>

      <section className="ui-card ui-stack">
        <h2>Theme</h2>
        <div className="ui-seg" role="group" aria-label="Theme">
          <button type="button" className={dark ? "" : "on"} aria-pressed={!dark} onClick={() => applyTheme(false)}>Light</button>
          <button type="button" className={dark ? "on" : ""} aria-pressed={dark} onClick={() => applyTheme(true)}>Dark</button>
        </div>
      </section>

      <section className="ui-card ui-stack">
        <h2>Interviewer voice speed</h2>
        <div className="ui-seg" role="group" aria-label="Voice speed">
          {[1, 1.15, 1.3].map((rate) => (
            <button key={rate} type="button" className={speed === rate ? "on" : ""} aria-pressed={speed === rate}
              onClick={() => { setVoiceSpeed(rate); setSpeed(rate); }}>{rate}x</button>
          ))}
        </div>
      </section>

      {user && (
        <section className="ui-card ui-between">
          <div>
            <h2>Account</h2>
            <p className="ui-muted">{user.primaryEmailAddress?.emailAddress}</p>
          </div>
          <button type="button" className="ui-btn ghost" onClick={() => openUserProfile()}>Manage account</button>
        </section>
      )}
    </AppShell>
  );
}
