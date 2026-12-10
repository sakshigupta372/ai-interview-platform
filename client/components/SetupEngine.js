"use client";

import { Loader2, X } from "lucide-react";
import { SignInButton } from "@clerk/nextjs";
import AppShell from "@/components/AppShell";
import { ALL_COMPANIES } from "@/lib/companies";
import { TONES, toneLabel } from "@/lib/persona";
import { unlockSpeech, primeInterviewerVoice, warmupAcks } from "@/lib/tts";

const TYPES = [
  ["Technical", "Technical"],
  ["HR & Culture", "HR and culture"],
  ["System Design", "System design"],
  ["Coding Round", "Coding"],
];
const TIMERS = [
  ["Practice Mode", "No timer"],
  ["Pressure Mode", "2 minutes"],
  ["Rapid Fire", "30 seconds"],
];
const LANGUAGES = ["English", "Hindi", "Hinglish"].map((l) => [l, l]);

function Choice({ label, options, value, onChange }) {
  return (
    <div className="ui-field">
      <span className="ui-label">{label}</span>
      <div className="ui-seg" role="group" aria-label={label}>
        {options.map(([id, text]) => (
          <button key={id} type="button" className={value === id ? "on" : ""} aria-pressed={value === id} onClick={() => onChange(id)}>
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function SetupEngine({
  onStart,
  isLoaded,
  userId,
  freeQuota,
  role, setRole,
  company, setCompany,
  persona, setPersona,
  timerMode, setTimerMode,
  interviewType, setInterviewType,
  isTyping,
  drillMode, setDrillMode,
  startError,
  language, setLanguage,
  resumeFile, resumeContext, isParsingResume, onResumeUpload, onResumeClear,
  jobDescription, setJobDescription, goals, onSaveGoal, onUseGoal, onDeleteGoal,
}) {
  const freeLeft = freeQuota?.platformKeyAvailable ? freeQuota.remaining : null;
  const freeUsedUp = freeLeft === 0;

  const handleStart = () => {
    if (isTyping || !userId || freeUsedUp || !role.trim()) return;
    unlockSpeech();
    primeInterviewerVoice(language);
    warmupAcks(language);
    onStart();
  };

  const typeText = TYPES.find(([id]) => id === interviewType)?.[1] || interviewType;
  const timerText = TIMERS.find(([id]) => id === timerMode)?.[1] || timerMode;

  return (
    <AppShell active="practise">
      <div>
        <h1>New interview</h1>
        <p className="ui-muted">Tell us the job, pick the round, and start.</p>
      </div>

      {drillMode && (
        <div className="ui-card ui-between">
          <div>
            <span className="ui-tag amber">Drill mode</span>
            <p style={{ marginTop: 8 }}>{drillMode.weakness}</p>
          </div>
          <button type="button" className="ui-btn ghost" onClick={() => setDrillMode(null)}>Clear drill</button>
        </div>
      )}

      <div className="ui-split">
        <div className="ui-stack" style={{ gap: 16 }}>
          <section className="ui-card ui-stack">
            <h2>1. The job</h2>
            <div className="ui-grid">
              <div className="ui-field">
                <label htmlFor="nx-role">Target role</label>
                <input id="nx-role" className="ui-input" value={role} onChange={(e) => setRole(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleStart()} placeholder="e.g. Backend Developer" />
              </div>
              <div className="ui-field">
                <label htmlFor="nx-company">Company</label>
                <select id="nx-company" className="ui-input" value={company} onChange={(e) => setCompany(e.target.value)}>
                  {ALL_COMPANIES.map((c) => (
                    <option key={c.id} value={c.id}>{c.id === "Agnostic" ? "Any company" : c.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="ui-field">
              <label htmlFor="nx-jd">Job description (optional)</label>
              <textarea id="nx-jd" className="ui-input" rows={3} value={jobDescription} onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the posting and the questions will follow it" />
            </div>
            <div className="ui-row" style={{ flexWrap: "nowrap" }}>
              <label className="ui-drop" style={{ flex: 1 }}>
                <input type="file" accept="application/pdf,.pdf" hidden
                  onChange={(e) => { onResumeUpload?.(e.target.files?.[0]); e.target.value = ""; }} />
                <b>
                  {isParsingResume ? <><Loader2 size={15} className="ui-spin" style={{ display: "inline", marginRight: 6 }} />Reading your resume…</>
                    : resumeContext ? `Resume loaded${resumeContext.recent_role ? ` · ${resumeContext.recent_role}` : ""}`
                    : resumeFile ? resumeFile.name
                    : "Upload your resume"}
                </b>
                <span className="ui-muted ui-small">PDF, up to 5 MB. Questions are tailored to it.</span>
              </label>
              {(resumeFile || resumeContext) && !isParsingResume && (
                <button type="button" className="ui-btn ghost" onClick={onResumeClear} aria-label="Remove resume"><X size={16} /></button>
              )}
            </div>
          </section>

          <section className="ui-card ui-stack" style={{ gap: 18 }}>
            <h2>2. The round</h2>
            <Choice label="Type" options={TYPES} value={interviewType} onChange={setInterviewType} />
            <Choice label="Interviewer style" options={TONES.map((t) => [t.id, t.label])} value={persona} onChange={setPersona} />
            <Choice label="Time per question" options={TIMERS} value={timerMode} onChange={setTimerMode} />
            <Choice label="Language" options={LANGUAGES} value={language} onChange={setLanguage} />
          </section>
        </div>

        <div className="ui-stack" style={{ gap: 16 }}>
          <section className="ui-card ui-stack">
            <h2>Your round</h2>
            <div className="ui-muted">
              <p>{role.trim() || "Add a target role"}</p>
              <p>{typeText} · {toneLabel(persona)}</p>
              <p>{timerText} · {language}</p>
            </div>

            {startError && <p className="ui-alert" role="alert">{startError}</p>}

            {!isLoaded ? (
              <button type="button" className="ui-btn block" disabled>Start interview</button>
            ) : !userId ? (
              <SignInButton mode="redirect"><button type="button" className="ui-btn block">Log in to start</button></SignInButton>
            ) : (
              <button type="button" className="ui-btn block" onClick={handleStart} disabled={isTyping || freeUsedUp || !role.trim()}>
                {isTyping ? <Loader2 size={18} className="ui-spin" /> : freeUsedUp ? "Free interviews used" : drillMode ? "Start drill" : "Start interview"}
              </button>
            )}

            {userId && <button type="button" className="ui-btn ghost block" onClick={onSaveGoal}>Save this application</button>}
          </section>

          {userId && goals?.length > 0 && (
            <section className="ui-card ui-stack">
              <h2>Saved applications</h2>
              {goals.map((g) => (
                <div key={g._id} className="ui-row" style={{ flexWrap: "nowrap" }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <b style={{ display: "block" }}>{g.role}</b>
                    <span className="ui-muted ui-small">{g.company === "Agnostic" ? "Any company" : g.company}{g.jobDescription ? " · posting saved" : ""}</span>
                  </div>
                  <button type="button" className="ui-btn ghost" onClick={() => onUseGoal(g)}>Use</button>
                  <button type="button" className="ui-btn ghost" style={{ padding: "0 10px" }} aria-label={`Delete ${g.role}`} onClick={() => onDeleteGoal(g._id)}><X size={16} /></button>
                </div>
              ))}
            </section>
          )}
        </div>
      </div>
    </AppShell>
  );
}
