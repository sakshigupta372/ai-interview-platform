"use client";

import Link from "next/link";
import { Download } from "lucide-react";
import AppShell from "@/components/AppShell";
import ScoreChart from "@/components/ScoreChart";

const tone = (s) => (s >= 7 ? "green" : s >= 5 ? "amber" : "red");

function cameraTip({ eyeContact, posture, someoneElse }) {
  const tips = [];
  if (eyeContact < 70) tips.push("Look into the camera while you speak, not at the screen.");
  if (posture < 70) tips.push("Sit up straight and keep both shoulders in the picture.");
  if (someoneElse) tips.push("Someone else showed up in the frame. Sit alone for a real interview.");
  return tips.join(" ") || "You looked confident on camera. Keep it up.";
}

export default function ReportView({ summary, company, interviewType, role, onDownload, onNew }) {
  if (!summary) {
    return (
      <AppShell active="history">
        <div className="ui-card ui-stack" style={{ alignItems: "flex-start" }}>
          <h1>No report yet</h1>
          <p className="ui-muted">Finish an interview and your report shows up here.</p>
          <button type="button" className="ui-btn" onClick={onNew}>Start an interview</button>
        </div>
      </AppShell>
    );
  }

  const history = summary.history || [];
  const scores = history.map((h) => h?.evaluation?.score ?? 0);
  const avg = scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : "—";
  const strengths = summary.globalStrengths || [];
  const weaknesses = summary.globalWeaknesses || [];
  const subtitle = [role, company === "Agnostic" ? null : company, interviewType, `${history.length} questions`].filter(Boolean).join(" · ");

  return (
    <AppShell active="history">
      <div className="ui-between">
        <div>
          <h1>Interview report</h1>
          <p className="ui-muted">{subtitle}</p>
        </div>
        <div className="ui-row">
          <button type="button" className="ui-btn ghost" onClick={onDownload}><Download size={16} /> Download PDF</button>
          <button type="button" className="ui-btn" onClick={onNew}>Practise again</button>
        </div>
      </div>

      <div className="ui-grid" style={{ "--min": "170px" }}>
        {[
          ["Overall score", `${avg} / 10`],
          ["Best answer", scores.length ? `${Math.max(...scores)} / 10` : "—"],
          ["Weakest answer", scores.length ? `${Math.min(...scores)} / 10` : "—"],
          ["Level reached", summary.currentDifficulty || "—"],
        ].map(([label, value]) => (
          <div key={label} className="ui-card ui-stat">
            <span className="ui-muted ui-small">{label}</span>
            <b>{value}</b>
          </div>
        ))}
      </div>

      <ScoreChart scores={scores} />

      {summary.camera && (
        <section className="ui-card ui-stack">
          <h2>On camera</h2>
          <div className="ui-grid" style={{ "--min": "170px" }}>
            {[
              ["Eye contact", summary.camera.eyeContact],
              ["Good posture", summary.camera.posture],
            ].map(([label, value]) => (
              <div key={label} className="ui-stat">
                <span className="ui-muted ui-small">{label}</span>
                <b>{value}%</b>
              </div>
            ))}
          </div>
          <p className="ui-muted">{cameraTip(summary.camera)}</p>
        </section>
      )}

      <div className="ui-grid" style={{ "--min": "280px" }}>
        <section className="ui-card ui-stack" style={{ gap: 6 }}>
          <h2>Strengths</h2>
          {strengths.length ? strengths.map((s) => <p key={s}>{s}</p>) : <p className="ui-muted">None noted yet.</p>}
        </section>
        <section className="ui-card ui-stack" style={{ gap: 6 }}>
          <h2>Work on</h2>
          {weaknesses.length ? weaknesses.map((w) => <p key={w}>{w}</p>) : <p className="ui-muted">None noted yet.</p>}
        </section>
      </div>

      {history.map((item, i) => {
        const ev = item?.evaluation || {};
        const score = ev.score ?? 0;
        return (
          <section key={i} className="ui-card ui-stack">
            <div className="ui-between" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}>
              <h2 style={{ whiteSpace: "pre-wrap" }}>{i + 1}. {String(item.question || "").replace(/\*\*/g, "")}</h2>
              <span className={`ui-tag ${tone(score)}`} style={{ whiteSpace: "nowrap" }}>{score} / 10</span>
            </div>
            <p style={{ whiteSpace: "pre-wrap" }}><b>Your answer:</b> <span className="ui-muted">{item.answer || "—"}</span></p>
            {ev.suggestions && <p><b>Fix:</b> <span className="ui-muted">{ev.suggestions}</span></p>}
            {ev.time_complexity && <p className="ui-small ui-muted">Estimated time {ev.time_complexity} · space {ev.space_complexity}</p>}
            {ev.ideal_answer && (
              <details style={{ background: "var(--u-bg)", borderRadius: 10, padding: 14 }}>
                <summary style={{ cursor: "pointer", fontWeight: 600 }}>A stronger answer</summary>
                <p className="ui-muted" style={{ marginTop: 8, whiteSpace: "pre-wrap" }}>{ev.ideal_answer}</p>
              </details>
            )}
          </section>
        );
      })}

      <Link href="/profile">View all your interviews</Link>
    </AppShell>
  );
}
