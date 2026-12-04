"use client";

import { useEffect, useRef } from "react";
import { Brain, Rocket, Loader2, ShieldAlert } from "lucide-react";
import { SignInButton, UserButton } from "@clerk/nextjs";
import { ALL_COMPANIES } from "@/lib/companies";
import { TONES } from "@/lib/persona";
import { unlockSpeech, primeInterviewerVoice, warmupAcks } from "@/lib/tts";
import "@/app/setup.css";

const TYPES = ["Technical", "HR & Culture", "System Design", "Coding Round"];
const TIMERS = [
  ["Practice Mode", "No timer"],
  ["Pressure Mode", "2 min / Q"],
  ["Rapid Fire", "30 sec / Q"],
];

function ShapeGrid() {
  const ref = useRef(null);
  const mouse = useRef({ x: -999, y: -999 });
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    const resize = () => { c.width = window.innerWidth; c.height = window.innerHeight; };
    resize();
    window.addEventListener("resize", resize);
    const onMouse = (e) => { mouse.current = { x: e.clientX, y: e.clientY }; };
    window.addEventListener("mousemove", onMouse);
    let raf;
    const draw = () => {
      ctx.clearRect(0, 0, c.width, c.height);
      const cell = 58, gap = 2;
      const cols = Math.ceil(c.width / (cell + gap));
      const rows = Math.ceil(c.height / (cell + gap));
      for (let r = 0; r < rows; r++) {
        for (let cl = 0; cl < cols; cl++) {
          const cx = cl * (cell + gap) + cell / 2;
          const cy = r * (cell + gap) + cell / 2;
          const dx = mouse.current.x - cx, dy = mouse.current.y - cy;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const inf = Math.max(0, 1 - dist / 140);
          const a = 0.045 + inf * 0.22;
          const s = (cell * 0.3) * (1 + inf * 0.5);
          ctx.save(); ctx.translate(cx, cy);
          ctx.globalAlpha = a;
          ctx.fillStyle = "#4A3DF0";
          const t = (r + cl) % 3;
          if (t === 0) ctx.fillRect(-s / 2, -s / 2, s, s);
          else if (t === 1) { ctx.beginPath(); ctx.arc(0, 0, s / 2, 0, Math.PI * 2); ctx.fill(); }
          else {
            ctx.beginPath();
            ctx.moveTo(0, -s / 2); ctx.lineTo(s / 2, 0); ctx.lineTo(0, s / 2); ctx.lineTo(-s / 2, 0);
            ctx.closePath(); ctx.fill();
          }
          ctx.restore();
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouse);
    };
  }, []);
  return <canvas ref={ref} style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none", display: "block" }} />;
}

export default function SetupEngine({
  stage,
  onBack,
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
    if (isTyping) return;
    if (!userId) return;
    if (freeUsedUp) return;
    if (!role.trim()) return;
    unlockSpeech();
    primeInterviewerVoice(language);
    warmupAcks(language);
    onStart();
  };

  return (
    <div className="nx-setup">
      <div className="nx-grain" aria-hidden="true" />
      <ShapeGrid />
      <header className="nx-setup-nav">
        <button type="button" className="nx-setup-logo" onClick={onBack} aria-label="Back to home">
          <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
            <rect x="1" y="1" width="28" height="28" rx="9" fill="#0E1A3A" />
            <path d="M10 20.5V9.5l10 11V9.5" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="20" cy="9.5" r="2.6" fill="#4A3DF0" stroke="#fff" strokeWidth="1.2" />
          </svg>
          <span>NEXUS<b>.AI</b></span>
        </button>
        <div>
          {isLoaded && !userId && (
            <SignInButton mode="redirect">
              <button type="button" className="nx-setup-signin">Log in</button>
            </SignInButton>
          )}
          {isLoaded && userId && <UserButton />}
        </div>
      </header>

      <main className="nx-setup-main">
        <div className="nx-pipe" aria-label="Setup steps">
          <div className="on"><span>1</span>Configure</div>
          <i aria-hidden="true" />
          <div><span>2</span>Simulate</div>
          <i aria-hidden="true" />
          <div><span>3</span>Debrief</div>
        </div>
          <div className="nx-engine">
            <div className="nx-engine-icon"><Brain size={22} strokeWidth={1.7} /></div>
            <h1>Agentic Engine</h1>
            <p className="sub">Pick the round, company, and role — then start the simulation.</p>

            {drillMode && (
              <div className="nx-drill">
                <div>
                  <p className="k">Drill mode</p>
                  <p className="v">{drillMode.weakness}</p>
                </div>
                <button type="button" onClick={() => setDrillMode(null)} aria-label="Clear drill">✕</button>
              </div>
            )}

            <div className="nx-langs" role="tablist" aria-label="Interview language">
              {["English", "Hindi", "Hinglish"].map((lang) => (
                <button
                  key={lang}
                  type="button"
                  role="tab"
                  className={language === lang ? "on" : ""}
                  aria-selected={language === lang}
                  onClick={() => setLanguage(lang)}
                >
                  {lang}
                </button>
              ))}
            </div>

            <div className="nx-types" role="tablist" aria-label="Interview type">
              {TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  className={interviewType === t ? "on" : ""}
                  aria-selected={interviewType === t}
                  onClick={() => setInterviewType(t)}
                >
                  {t === "Coding Round" ? "Coding" : t}
                </button>
              ))}
            </div>

            <div className="nx-row">
              <select className="nx-select" value={company} onChange={(e) => setCompany(e.target.value)} aria-label="Company">
                {ALL_COMPANIES.map((c) => (
                  <option key={c.id} value={c.id}>{c.id === "Agnostic" ? "Company" : c.name}</option>
                ))}
              </select>
              <select className="nx-select" value={persona} onChange={(e) => setPersona(e.target.value)} aria-label="Tone">
                {TONES.map((t) => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </select>
              <select className="nx-select" value={timerMode} onChange={(e) => setTimerMode(e.target.value)} aria-label="Timer">
                {TIMERS.map(([v]) => (
                  <option key={v} value={v}>{v === "Pressure Mode" ? "Timer" : v === "Practice Mode" ? "Practice" : "Rapid Fire"}</option>
                ))}
              </select>
            </div>

            <div className="nx-resume">
              <label className={resumeContext ? "nx-resume-pick on" : "nx-resume-pick"}>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  hidden
                  onChange={(e) => { onResumeUpload?.(e.target.files?.[0]); e.target.value = ""; }}
                />
                {isParsingResume ? <Loader2 size={15} style={{ animation: "spin 1s linear infinite" }} />
                  : <b aria-hidden="true">{resumeContext ? "✓" : "+"}</b>}
                <span>
                  {isParsingResume ? "Reading your resume..."
                    : resumeContext ? `Resume loaded${resumeContext.recent_role ? ` - ${resumeContext.recent_role}` : ""}`
                    : resumeFile ? resumeFile.name
                    : "Upload resume PDF - questions tailored to you"}
                </span>
              </label>
              {(resumeFile || resumeContext) && !isParsingResume && (
                <button type="button" className="nx-resume-x" onClick={onResumeClear} aria-label="Remove resume">
                  ✕
                </button>
              )}
            </div>

            <input
              className="nx-input"
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleStart()}
              placeholder="Enter job target e.g. Senior Frontend Dev"
            />

            <textarea
              className="nx-input"
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the job description. Questions follow this posting."
              rows={4}
              style={{ resize: "vertical", minHeight: 88, textAlign: "left", lineHeight: 1.45 }}
            />

            {userId && (
              <div style={{ width: "100%", textAlign: "left", marginBottom: 10 }}>
                <button type="button" onClick={onSaveGoal} style={{ border: "1px solid #E3E5F1", background: "#fff", borderRadius: 10, padding: "7px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer", color: "#0E1A3A" }}>
                  Save this application
                </button>
                {goals?.length > 0 && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 8 }}>
                    {goals.map((g) => (
                      <div key={g._id} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <button type="button" onClick={() => onUseGoal(g)} style={{ flex: 1, textAlign: "left", border: "1px solid #E6E1D6", background: "#F7F4EE", borderRadius: 10, padding: "8px 10px", cursor: "pointer", color: "#171612" }}>
                          <b style={{ fontSize: 12 }}>{g.role}</b>
                          <span style={{ display: "block", fontSize: 11, color: "#596079" }}>{g.company === "Agnostic" ? "Any company" : g.company}{g.jobDescription ? " · posting saved" : ""}</span>
                        </button>
                        <button type="button" aria-label="Delete application" onClick={() => onDeleteGoal(g._id)} style={{ border: "none", background: "transparent", color: "#9AA0B8", cursor: "pointer" }}>✕</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {startError && <p className="nx-engine-error" role="alert">{startError}</p>}

            {!isLoaded ? (
              <button type="button" className="nx-start" disabled>Start Simulation</button>
            ) : !userId ? (
              <SignInButton mode="redirect">
                <button type="button" className="nx-start"><ShieldAlert size={14} /> Sign in to start</button>
              </SignInButton>
            ) : (
              <button
                type="button"
                className="nx-start"
                onClick={handleStart}
                disabled={isTyping || freeUsedUp || !role.trim()}
              >
                {isTyping ? <Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> :
                  freeUsedUp ? <>Free interviews used</> :
                  drillMode ? <>Start drill <Rocket size={14} /></> :
                  <>Start Simulation <Rocket size={14} /></>}
              </button>
            )}

            {isLoaded && userId && freeLeft > 0 && (
              <p className="nx-engine-note">
                {freeLeft} of {freeQuota.limit} free interviews left.
              </p>
            )}
          </div>
      </main>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
