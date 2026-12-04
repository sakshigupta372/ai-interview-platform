"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import { useAuth } from "@clerk/nextjs";
import { getApiBase } from "@/lib/api";

const TABS = [
  ["students", "Students"],
  ["interviews", "Interviews"],
  ["staff", "Faculty & admins"],
];

function when(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export default function AdminPage() {
  const { userId, isLoaded, getToken } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [yourId, setYourId] = useState("");
  const [tab, setTab] = useState("students");
  const [saving, setSaving] = useState("");

  const load = useCallback(async () => {
    const token = await getToken();
    const res = await axios.get(`${getApiBase()}/admin/summary`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    setData(res.data);
    setError("");
  }, [getToken]);

  useEffect(() => {
    if (!isLoaded || !userId) return;
    let stop = false;
    load().catch((e) => {
      if (stop) return;
      setYourId(e.response?.data?.yourId || userId);
      setError(e.response?.data?.error || "Could not open the faculty desk.");
    });
    return () => { stop = true; };
  }, [isLoaded, userId, load]);

  const setRole = async (clerkId, role) => {
    setSaving(clerkId);
    try {
      const token = await getToken();
      await axios.patch(`${getApiBase()}/admin/users/${clerkId}/role`, { role }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      await load();
    } catch (e) {
      setError(e.response?.data?.error || "Could not change that role.");
    } finally {
      setSaving("");
    }
  };

  const shell = {
    minHeight: "100vh",
    background: "radial-gradient(110% 80% at 50% 0%, #F4F1EA 0%, #E6E3DC 55%, #DDD9D1 100%)",
    color: "#171612",
    fontFamily: "var(--font-dm-sans), Inter, sans-serif",
    padding: "32px 20px 80px",
  };

  if (!isLoaded) return <main style={shell} />;
  if (!userId) {
    return (
      <main style={{ ...shell, display: "grid", placeItems: "center" }}>
        <p>Sign in first. <Link href="/sign-in">Sign in</Link></p>
      </main>
    );
  }

  const admin = data?.viewerRole === "admin";
  const people = data?.people || [];
  const students = people.filter((p) => p.role === "student");
  const staff = people.filter((p) => p.role !== "student");
  const rows = tab === "students" ? students : staff;

  return (
    <main style={shell}>
      <div style={{ maxWidth: 1080, margin: "0 auto" }}>
        <header style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "flex-end", marginBottom: 22 }}>
          <div>
            <p style={{ margin: 0, fontSize: 11, letterSpacing: "0.16em", textTransform: "uppercase", color: "#8A8175" }}>NEXUS · Placement</p>
            <h1 style={{ margin: "6px 0 0", fontSize: 34, letterSpacing: "-0.04em" }}>Faculty desk</h1>
            <p style={{ margin: "6px 0 0", color: "#5C564E", fontSize: 14 }}>
              {admin ? "You can see every account and set who is a student, faculty, or admin." : "Students in this placement lab, and how their interviews are going."}
            </p>
          </div>
          <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
            {data && <span style={pill(data.viewerRole)}>{data.viewerRole}</span>}
            <Link href="/" style={{ color: "#4A3DF0", fontWeight: 700, fontSize: 13 }}>Back home</Link>
          </div>
        </header>

        {error && (
          <section style={card}>
            <p style={{ margin: "0 0 8px", fontWeight: 700 }}>{error}</p>
            <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: "#5C564E" }}>
              Students practice interviews. Faculty can open this desk. An admin can promote someone to faculty.
              {yourId ? <> Your id is <code>{yourId}</code>.</> : null}
            </p>
          </section>
        )}

        {data && (
          <>
            <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, margin: "18px 0" }}>
              {[
                ["Students", data.counts.students],
                ["Faculty", data.counts.faculty],
                ["Interviews", data.counts.interviews],
                ["Avg score", data.counts.avg == null ? "—" : data.counts.avg],
                ["Started today", data.counts.startedToday],
              ].map(([label, value]) => (
                <div key={label} style={card}>
                  <p style={{ margin: 0, fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase", color: "#8A8175" }}>{label}</p>
                  <p style={{ margin: "8px 0 0", fontSize: 28, fontWeight: 700, letterSpacing: "-0.04em" }}>{value}</p>
                </div>
              ))}
            </section>

            <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
              {TABS.filter(([id]) => id !== "staff" || admin).map(([id, label]) => (
                <button key={id} type="button" onClick={() => setTab(id)} style={tabBtn(tab === id)}>{label}</button>
              ))}
            </div>

            <section style={{ ...card, padding: 0, overflow: "hidden" }}>
              {tab === "interviews" ? (
                <table style={table}>
                  <thead>
                    <tr>{["Student", "Target role", "Status", "Answers", "Avg", "When"].map((h) => <th key={h} style={th}>{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {(data.interviews || []).map((row) => (
                      <tr key={row.sessionId}>
                        <td style={td}><b>{row.name}</b><span style={sub}>{row.email}</span></td>
                        <td style={td}>{row.target}</td>
                        <td style={td}><Status value={row.status} /></td>
                        <td style={td}>{row.questions}</td>
                        <td style={td}>{row.avg == null ? "—" : row.avg}</td>
                        <td style={td}>{when(row.createdAt)}</td>
                      </tr>
                    ))}
                    {!data.interviews?.length && <tr><td style={td} colSpan={6}>No interviews yet.</td></tr>}
                  </tbody>
                </table>
              ) : (
                <table style={table}>
                  <thead>
                    <tr>{["Name", "Role", "Interviews", "Avg", "Free used", "Last active", admin ? "Set role" : ""].filter(Boolean).map((h) => <th key={h} style={th}>{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {rows.map((person) => (
                      <tr key={person.clerkId}>
                        <td style={td}><b>{person.name}</b><span style={sub}>{person.email || person.clerkId}</span></td>
                        <td style={td}><span style={pill(person.role)}>{person.role}</span></td>
                        <td style={td}>{person.interviews}</td>
                        <td style={td}>{person.avg == null ? "—" : person.avg}</td>
                        <td style={td}>{person.freeInterviewsUsed}</td>
                        <td style={td}>{when(person.lastActiveAt)}</td>
                        {admin && (
                          <td style={td}>
                            <select
                              value={person.role}
                              disabled={saving === person.clerkId || person.clerkId === userId}
                              onChange={(e) => setRole(person.clerkId, e.target.value)}
                              style={{ border: "1px solid #E4DDD2", borderRadius: 8, padding: "6px 8px", background: "#fff", font: "inherit" }}
                            >
                              <option value="student">Student</option>
                              <option value="faculty">Faculty</option>
                              <option value="admin">Admin</option>
                            </select>
                          </td>
                        )}
                      </tr>
                    ))}
                    {!rows.length && <tr><td style={td} colSpan={7}>No one in this group yet.</td></tr>}
                  </tbody>
                </table>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}

function Status({ value }) {
  const done = value === "completed";
  return <span style={{ ...pill(done ? "faculty" : "student"), textTransform: "none", letterSpacing: 0 }}>{value}</span>;
}

function pill(role) {
  const tones = {
    admin: { background: "#171612", color: "#F4F1EA" },
    faculty: { background: "#E7F0EA", color: "#0B6B60" },
    student: { background: "#F3E6DC", color: "#8A4B12" },
  };
  return { display: "inline-flex", alignItems: "center", borderRadius: 99, padding: "4px 10px", fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", ...(tones[role] || tones.student) };
}

const card = { background: "#FAF9F6", borderRadius: 18, padding: "16px 18px", boxShadow: "0 18px 40px -30px rgba(40,34,24,.45)" };
const table = { width: "100%", borderCollapse: "collapse" };
const th = { textAlign: "left", fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "#8A8175", padding: "14px 14px 10px", fontWeight: 700 };
const td = { padding: "12px 14px", borderTop: "1px solid #EFEAE3", fontSize: 14, verticalAlign: "middle" };
const sub = { display: "block", marginTop: 2, color: "#8A8175", fontSize: 12, fontWeight: 500 };

function tabBtn(on) {
  return {
    border: "none",
    borderRadius: 999,
    padding: "8px 14px",
    cursor: "pointer",
    fontWeight: 700,
    fontSize: 13,
    background: on ? "#171612" : "transparent",
    color: on ? "#F4F1EA" : "#5C564E",
  };
}
