"use client";

import NexusApp from "@/components/NexusApp";

// One app instance for /, /interview, and /report so moving between those
// URLs does not wipe the interview that is in progress.
export default function AppShell({ children }) {
  return (
    <>
      <NexusApp />
      {children}
    </>
  );
}
