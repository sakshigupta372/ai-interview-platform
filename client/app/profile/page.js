"use client"

import { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import { useAuth } from "@clerk/nextjs";
import AppShell from "@/components/AppShell";
import { Rocket, Target, BarChart3, BrainCircuit, Activity, Database, ChevronDown, ChevronUp, MessageSquare, Trash2 } from "lucide-react";
import { getApiBase } from "@/lib/api";
import { toast } from "@/lib/toast";
import { motion, AnimatePresence } from "framer-motion";
import ScoreChart from "@/components/ScoreChart";

const INK = "var(--u-ink)";
const INK2 = "var(--u-ink2)";
const MUTED = "var(--u-muted)";
const LINE = "var(--u-line)";
const BG = "var(--u-bg)";
const PAPER = "var(--u-paper)";
const ACCENT = "var(--u-blue)";
const ACCENT_BG = "var(--u-soft)";
const ACCENT_LINE = "var(--u-line2)";
const GOOD = "var(--u-green)";
const WARN = "var(--u-amber)";
const BAD = "var(--u-red)";

const panel = { background: PAPER, border: `1px solid ${LINE}`, borderRadius: 14 };

function scoreColor(score) {
  return score >= 7 ? GOOD : score >= 5 ? WARN : BAD;
}

function ScoreChip({ score }) {
  return (
    <span style={{ fontFamily: "monospace", fontWeight: 900, fontSize: 13, color: scoreColor(score), minWidth: 32, display: "inline-block" }}>
      {score}/10
    </span>
  );
}

function ChatTranscript({ session }) {
  return (
    <div style={{ marginTop: 20, borderTop: `1px solid ${LINE}`, paddingTop: 20 }}>
      <p style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: MUTED, marginBottom: 16 }}>
        Full Conversation
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {(session.history || []).map((entry, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {/* Question number */}
            <p style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", color: MUTED, letterSpacing: "0.1em", margin: 0 }}>
              Q{i + 1} · {entry.difficulty || "Medium"}
            </p>

            {/* AI question bubble */}
            <div style={{ display: "flex", justifyContent: "flex-start" }}>
              <div style={{ maxWidth: "85%", background: ACCENT_BG, border: `1px solid ${ACCENT_LINE}`, borderRadius: "4px 16px 16px 16px", padding: "12px 16px", fontSize: 13, lineHeight: 1.6, color: INK }}>
                {entry.question}
              </div>
            </div>

            {/* User answer bubble */}
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <div style={{ maxWidth: "85%", background: PAPER, border: `1px solid ${LINE}`, borderRadius: "16px 4px 16px 16px", padding: "12px 16px", fontSize: 13, lineHeight: 1.6, color: INK2 }}>
                {entry.answer}
              </div>
            </div>

            {/* Evaluation row */}
            {entry.evaluation && (
              <div style={{ background: BG, border: `1px solid ${LINE}`, borderRadius: 12, padding: "12px 14px", fontSize: 12 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                  <span style={{ fontSize: 10, color: MUTED, textTransform: "uppercase", letterSpacing: "0.08em" }}>Evaluation</span>
                  <ScoreChip score={entry.evaluation.score} />
                </div>
                {/* Score bar */}
                <div style={{ width: "100%", height: 2, background: LINE, borderRadius: 99, marginBottom: 10 }}>
                  <div style={{ width: `${entry.evaluation.score * 10}%`, height: "100%", background: scoreColor(entry.evaluation.score), borderRadius: 99 }} />
                </div>
                {entry.evaluation.suggestions && (
                  <p style={{ margin: 0, color: MUTED, lineHeight: 1.5, fontStyle: "italic" }}>
                    💡 {entry.evaluation.suggestions}
                  </p>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function SessionCard({ session, index, onDelete }) {
  const { getToken } = useAuth();
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const sessionScores = (session.history || []).map(h => h?.evaluation?.score ?? 0);
  const sessionAvg = sessionScores.length ? (sessionScores.reduce((a, b) => a + b, 0) / sessionScores.length).toFixed(1) : "—";

  const handleDelete = async (e) => {
    e.stopPropagation();
    if (!confirm("Delete this session? This can't be undone.")) return;
    setDeleting(true);
    try {
      const token = await getToken();
      await axios.delete(`${getApiBase()}/interview/session/${session.sessionId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      onDelete(session.sessionId);
      toast.success("Session deleted.");
    } catch {
      toast.error("Failed to delete. Try again.");
      setDeleting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ delay: index * 0.06 }}
      style={{ ...panel, padding: "22px 24px", position: "relative", opacity: deleting ? 0.5 : 1 }}
    >
      {/* Difficulty badge + delete */}
      <div style={{ position: "absolute", top: 14, right: 14, display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 9, fontWeight: 700, padding: "3px 10px", borderRadius: 99, border: `1px solid ${ACCENT_LINE}`, background: ACCENT_BG, color: ACCENT, textTransform: "uppercase", letterSpacing: "0.08em" }}>
          {session.currentDifficulty || "—"}
        </span>
        <button onClick={handleDelete} disabled={deleting} title="Delete session"
          style={{ background: "none", border: "none", cursor: "pointer", color: MUTED, padding: 2, display: "flex", alignItems: "center" }}
          onMouseEnter={e => e.currentTarget.style.color = BAD}
          onMouseLeave={e => e.currentTarget.style.color = MUTED}>
          <Trash2 size={13} />
        </button>
      </div>

      <h4 style={{ fontSize: 13, fontWeight: 700, margin: "0 0 4px", color: INK, maxWidth: "78%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{session.role}</h4>
      <p style={{ fontSize: 10, color: MUTED, fontFamily: "monospace", margin: "0 0 16px" }}>
        {session.createdAt ? new Date(session.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—"} · {(session.history || []).length} questions
      </p>

      {/* Strengths / Weaknesses */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
        <div>
          <p style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: MUTED, marginBottom: 6 }}>Weaknesses</p>
          {(session.globalWeaknesses || []).length === 0
            ? <p style={{ fontSize: 11, color: MUTED, fontStyle: "italic" }}>None</p>
            : (session.globalWeaknesses || []).slice(0, 2).map((w, idx) => (
              <p key={idx} style={{ fontSize: 11, color: INK2, margin: "0 0 3px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>— {w}</p>
            ))}
        </div>
        <div>
          <p style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: MUTED, marginBottom: 6 }}>Strengths</p>
          {(session.globalStrengths || []).length === 0
            ? <p style={{ fontSize: 11, color: MUTED, fontStyle: "italic" }}>None</p>
            : (session.globalStrengths || []).slice(0, 2).map((s, idx) => (
              <p key={idx} style={{ fontSize: 11, color: INK2, margin: "0 0 3px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>+ {s}</p>
            ))}
        </div>
      </div>

      {/* Score dots + avg */}
      <div style={{ borderTop: `1px solid ${LINE}`, paddingTop: 14, display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <div style={{ display: "flex", gap: 4 }}>
          {(session.history || []).map((h, idx) => (
            <div key={idx} style={{ width: 10, height: 10, borderRadius: "50%", background: scoreColor(h?.evaluation?.score ?? 0) }} />
          ))}
        </div>
        <span style={{ fontSize: 10, fontFamily: "monospace", color: MUTED, textTransform: "uppercase", letterSpacing: "0.06em" }}>
          avg {sessionAvg}/10
        </span>
      </div>

      {/* Toggle transcript */}
      {(session.history || []).length > 0 && (
        <button
          onClick={() => setOpen(!open)}
          style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: ACCENT, background: ACCENT_BG, border: `1px solid ${ACCENT_LINE}`, borderRadius: 8, padding: "7px 12px", cursor: "pointer", width: "100%", justifyContent: "center", fontWeight: 600 }}
        >
          <MessageSquare size={12} />
          {open ? "Hide" : "View"} Chat Transcript
          {open ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        </button>
      )}

      {/* Transcript */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="transcript"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            style={{ overflow: "hidden" }}
          >
            <ChatTranscript session={session} />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function Profile() {
  const { userId, isLoaded, getToken } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!isLoaded || !userId) return;
    setLoadError("");
    getToken()
      .then(token => axios.get(`${getApiBase()}/interview/user/${userId}`, {
        headers: { Authorization: `Bearer ${token}` },
      }))
      .then(res => setSessions(Array.isArray(res.data) ? res.data : []))
      .catch(err => {
        console.error(err);
        setLoadError("Could not load your history. The API may be waking up — refresh in a moment.");
      })
      .finally(() => setLoading(false));
  }, [userId, isLoaded, getToken]);

  const handleDelete = (sessionId) => {
    setSessions(prev => prev.filter(s => s.sessionId !== sessionId));
  };

  if (!isLoaded || loading) {
    return (
      <div style={{ minHeight: "100vh", background: BG, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 16, color: INK, fontFamily: "Inter, sans-serif" }}>
        <Activity size={28} style={{ color: ACCENT, opacity: 0.6, animation: "pulse 1.5s ease-in-out infinite" }} />
        <span style={{ fontFamily: "monospace", fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase", color: MUTED }}>Fetching your records...</span>
        <style>{`@keyframes pulse { 0%,100%{opacity:.4} 50%{opacity:.9} }`}</style>
      </div>
    );
  }

  if (!userId) {
    return (
      <div style={{ minHeight: "100vh", background: BG, display: "flex", alignItems: "center", justifyContent: "center", color: INK, fontFamily: "Inter, sans-serif" }}>
        <p>Sign in required. <Link href="/" style={{ color: ACCENT }}>Go back</Link></p>
      </div>
    );
  }

  const totalInterviews = sessions.length;
  const allScores = sessions.flatMap(s => (s.history || []).map(h => h?.evaluation?.score ?? 0));
  const avgScore = allScores.length ? (allScores.reduce((a, b) => a + b, 0) / allScores.length).toFixed(1) : "—";
  let highestDiff = "Easy";
  if (sessions.some(s => s.currentDifficulty === "Hard")) highestDiff = "Hard";
  else if (sessions.some(s => s.currentDifficulty === "Medium")) highestDiff = "Medium";

  const weaknessMap = {};
  sessions.forEach(s => (s.globalWeaknesses || []).forEach(w => { weaknessMap[w] = (weaknessMap[w] || 0) + 1; }));
  const weaknessChartData = Object.entries(weaknessMap)
    .sort((a, b) => b[1] - a[1]).slice(0, 6)
    .map(([text, count]) => ({ text: text.length > 22 ? text.slice(0, 22) + "…" : text, count }));

  return (
    <AppShell active="history">
        <div className="ui-between">
          <div>
            <h1>Your history</h1>
            <p className="ui-muted">Every interview you have taken. Open one to read the full conversation.</p>
          </div>
          <Link href="/interview" className="ui-btn">New interview</Link>
        </div>

        {loadError && (
          <div style={{ ...panel, padding: "14px 18px", marginBottom: 24, borderColor: BAD, background: "var(--u-red-bg)" }}>
            <span style={{ fontSize: 13, color: BAD }}>{loadError}</span>
          </div>
        )}

        {/* Stats */}
        <div className="profile-stats-grid" style={{ gap: 16, marginBottom: 0 }}>
          {[
            { icon: <Target size={20} />, label: "Total Simulations", value: totalInterviews },
            { icon: <BarChart3 size={20} />, label: "Avg Score", value: avgScore },
            { icon: <BrainCircuit size={20} />, label: "Peak Difficulty", value: highestDiff },
          ].map(({ icon, label, value }, i) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 * i, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -4 }}
              style={{ ...panel, padding: "24px 28px", display: "flex", alignItems: "center", gap: 20 }}
            >
              <div style={{ width: 48, height: 48, borderRadius: 14, background: ACCENT_BG, border: `1px solid ${ACCENT_LINE}`, display: "flex", alignItems: "center", justifyContent: "center", color: ACCENT }}>{icon}</div>
              <div>
                <p style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: MUTED, marginBottom: 4 }}>{label}</p>
                <p style={{ fontSize: 28, fontWeight: 900, margin: 0, color: INK }}>{value}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Charts */}
        {allScores.length > 0 && (
          <div style={{ marginBottom: 28 }}>
            <ScoreChart scores={allScores} />
          </div>
        )}

        {sessions.length > 0 && weaknessChartData.length > 0 && (
          <div style={{ ...panel, padding: "22px 24px", marginBottom: 40 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 20 }}>
                <BarChart3 size={14} color={ACCENT} />
                <span style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: MUTED }}>Top Weaknesses</span>
              </div>
              {weaknessChartData.map((w, i) => (
                <div key={w.text} style={{ padding: "10px 0" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ fontSize: 13, color: INK, fontWeight: 600 }}>{w.text}</span>
                    <span style={{ fontSize: 11, color: MUTED, fontFamily: "ui-monospace, monospace" }}>{w.count}×</span>
                  </div>
                  <div style={{ height: 7, borderRadius: 99, background: LINE, overflow: "hidden" }}>
                    <div className="nx-fill" style={{ width: `${Math.max(8, (w.count / weaknessChartData[0].count) * 100)}%`, height: "100%", borderRadius: 99, background: i === 0 ? BAD : ACCENT, animationDelay: `${i * 0.07}s` }} />
                  </div>
                </div>
              ))}
            </div>
        )}

        <h3 style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: MUTED, borderBottom: `1px solid ${LINE}`, paddingBottom: 12, marginBottom: 24 }}>
          Simulation History
        </h3>

        {sessions.length === 0 ? (
          <div style={{ ...panel, padding: 64, textAlign: "center" }}>
            <Rocket size={36} style={{ color: ACCENT, opacity: 0.4, margin: "0 auto 16px" }} />
            <p style={{ fontSize: 13, color: MUTED, fontFamily: "monospace" }}>No simulations yet. Complete an interview to see your history here.</p>
            <button onClick={() => window.location.href = "/"} style={{ marginTop: 20, padding: "10px 24px", borderRadius: 10, background: ACCENT, color: "#fff", border: "none", fontWeight: 700, fontSize: 12, cursor: "pointer" }}>Start an interview</button>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(340px, 100%), 1fr))", gap: 16 }}>
            {sessions.map((session, i) => (
              <SessionCard key={session.sessionId || i} session={session} index={i} onDelete={handleDelete} />
            ))}
          </div>
        )}
      <style>{`
        .profile-stats-grid { display: grid; grid-template-columns: repeat(3, 1fr); }
        @media (max-width: 700px) { .profile-stats-grid { grid-template-columns: 1fr; } }
      `}</style>
    </AppShell>
  );
}
