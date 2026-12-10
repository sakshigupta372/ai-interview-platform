"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import { useAuth, UserButton, SignInButton } from "@clerk/nextjs";
import { Play, Clock, Map, Users, SlidersHorizontal } from "lucide-react";
import { getApiBase } from "@/lib/api";

const NAV = [
  ["practise", "/interview", "Practise", Play],
  ["history", "/profile", "History", Clock],
  ["mentor", "/mentor", "Mentor", Map],
  ["faculty", "/admin", "Faculty desk", Users],
  ["settings", "/settings", "Settings", SlidersHorizontal],
];

export function Logo({ onClick }) {
  const inner = <><i aria-hidden="true">N</i>NEXUS.AI</>;
  if (onClick) {
    return <button type="button" className="ui-logo" onClick={onClick} aria-label="Back to home">{inner}</button>;
  }
  const leaveSetup = () => { try { sessionStorage.removeItem("nexus_setup_draft"); } catch {} };
  return <Link href="/" className="ui-logo" onClick={leaveSetup}>{inner}</Link>;
}

function QuotaCard() {
  const { userId, getToken } = useAuth();
  const [info, setInfo] = useState(null);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    (async () => {
      try {
        const token = await getToken();
        const res = await axios.get(`${getApiBase()}/interview/quota`, { headers: { Authorization: `Bearer ${token}` } });
        if (!cancelled) setInfo(res.data);
      } catch {}
    })();
    return () => { cancelled = true; };
  }, [userId, getToken]);

  if (!info?.platformKeyAvailable) return null;
  const left = info.remaining;
  return (
    <div className="ui-card" style={{ padding: 14 }}>
      <b className="ui-small">{left} free interview{left === 1 ? "" : "s"} left</b>
      <div className="ui-bar" style={{ marginTop: 8 }}>
        <span style={{ width: `${info.limit ? Math.min(100, (left / info.limit) * 100) : 0}%` }} />
      </div>
    </div>
  );
}

/** Sidebar layout shared by every signed-in page. */
export default function AppShell({ active, children }) {
  const { userId, isLoaded } = useAuth();
  return (
    <div className="ui">
      <div className="ui-shell">
        <aside className="ui-side">
          <Logo />
          <nav className="ui-nav" aria-label="Main">
            {NAV.map(([key, href, text, Icon]) => (
              <Link key={key} href={href} className={key === active ? "on" : ""} aria-current={key === active ? "page" : undefined}>
                <Icon size={18} strokeWidth={1.8} aria-hidden="true" />{text}
              </Link>
            ))}
          </nav>
          <div className="ui-side-foot">
            <QuotaCard />
            {isLoaded && userId && <UserButton showName />}
            {isLoaded && !userId && (
              <SignInButton mode="redirect"><button type="button" className="ui-btn ghost block">Log in</button></SignInButton>
            )}
          </div>
        </aside>
        <main className="ui-main">
          <div className="ui-page">{children}</div>
        </main>
      </div>
    </div>
  );
}
