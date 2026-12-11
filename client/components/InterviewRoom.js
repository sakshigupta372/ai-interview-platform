"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Mic, Square, Volume2 } from "lucide-react";
import { Logo } from "@/components/AppShell";
import VideoCallPanel from "@/components/VideoCallPanel";
import SpeakingStats from "@/components/SpeakingStats";
import { QUESTIONS_PER_INTERVIEW, questionNumberFromChat } from "@/lib/resumeInterview";
import { INTERVIEWER_NAME, interviewerJobTitle, interviewerTitle, toneLabel } from "@/lib/persona";

const CodeEditor = dynamic(() => import("@/components/CodeEditor"), { ssr: false });

const HINTS = {
  "Technical": "Try: concept, then how you would build it, then edge cases.",
  "System Design": "Try: requirements, then architecture, then bottlenecks.",
  "HR & Culture": "Try: situation, task, action, result.",
  "Coding Round": "The AI reviews your code but does not run it. Ctrl+Enter submits.",
};

const plain = (text) => String(text || "").replace(/\*\*/g, "");

function Bar({ label, value }) {
  return (
    <div>
      <div className="ui-between ui-small" style={{ marginBottom: 6 }}><span>{label}</span><b>{Math.floor(value)}%</b></div>
      <div className="ui-bar"><span style={{ width: `${value}%` }} /></div>
    </div>
  );
}

function Feedback({ evaluation }) {
  const [showIdeal, setShowIdeal] = useState(false);
  return (
    <section className="ui-card ui-stack" style={{ gap: 8 }}>
      <h2>Last answer</h2>
      <b style={{ fontSize: 30 }}>{evaluation.score}/10</b>
      {evaluation.time_complexity && (
        <p className="ui-small ui-muted">Estimated time {evaluation.time_complexity} · space {evaluation.space_complexity}</p>
      )}
      <p className="ui-muted">{evaluation.suggestions}</p>
      {evaluation.ideal_answer && (
        <>
          <button type="button" className="ui-btn ghost" onClick={() => setShowIdeal((v) => !v)}>
            {showIdeal ? "Hide" : "Show"} a stronger answer
          </button>
          {showIdeal && <p className="ui-small" style={{ whiteSpace: "pre-wrap" }}>{evaluation.ideal_answer}</p>}
        </>
      )}
    </section>
  );
}

export default function InterviewRoom({
  company, interviewType, persona,
  chatHistory, streamingText, voicePending, encouragement, isTyping, chatEndRef,
  currentDifficulty, timerMode, timeLeft,
  answer, setAnswer, onSubmit,
  isCodingRound, codeLanguage, setCodeLanguage,
  isRecording, isAiSpeaking, onToggleRecording, onPlay,
  candidateName, voiceSpeed, onVoiceSpeed,
  liveClarity, liveConfidence, strengths, weaknesses,
  onExit,
}) {
  const number = questionNumberFromChat(chatHistory);
  const lastAi = [...chatHistory].reverse().find((m) => m.role === "ai");
  const question = streamingText || lastAi?.text || "";
  const evaluation = [...chatHistory].reverse().find((m) => m.evaluation)?.evaluation;
  // In voice rounds the text stays hidden until the voice is ready to say it.
  const preparing = isCodingRound ? isTyping && !streamingText : isTyping || voicePending;
  const urgent = timeLeft <= 15;
  const clock = `${Math.floor(timeLeft / 60)}:${String(timeLeft % 60).padStart(2, "0")}`;

  return (
    <div className="ui">
      <header className="ui-top">
        <div className="ui-row" style={{ gap: 16 }}>
          <Logo onClick={onExit} />
          <span className="ui-muted ui-small">
            {interviewerTitle(company, interviewType)} · {toneLabel(persona)}
          </span>
        </div>
        <div className="ui-dots">
          {Array.from({ length: QUESTIONS_PER_INTERVIEW }, (_, i) => <i key={i} className={i < number ? "on" : ""} />)}
          <span className="ui-small ui-muted" style={{ marginLeft: 8 }}>Question {number} of {QUESTIONS_PER_INTERVIEW}</span>
        </div>
        <div className="ui-row">
          {timerMode !== "Practice Mode" && (
            <span className={urgent ? "ui-tag red" : "ui-tag amber"} role="timer">{clock} left</span>
          )}
          <button type="button" className="ui-btn danger" onClick={onExit}>Save and exit</button>
        </div>
      </header>

      <main className="ui-room">
        <div className="ui-stack" style={{ gap: 16, minWidth: 0 }}>
          <VideoCallPanel persona={persona} interviewer={`${INTERVIEWER_NAME}, ${interviewerJobTitle(interviewType)}`} isSpeaking={isAiSpeaking} isListening={isRecording} label={candidateName || "You"} />

          <section className="ui-card ui-stack" aria-live="polite">
            <div className="ui-row">
              <span className="ui-tag">Question {number} · {currentDifficulty}</span>
            </div>
            <p className="ui-question">
              {preparing ? `${INTERVIEWER_NAME} is thinking…` : plain(question)}
            </p>
            {encouragement && !preparing && (
              <p className="ui-bubble" role="status"><b>{INTERVIEWER_NAME}:</b> {encouragement}</p>
            )}
            {lastAi && !preparing && !streamingText && (
              <div className="ui-row">
                <button type="button" className="ui-btn ghost" onClick={() => onPlay(lastAi.text)}><Volume2 size={16} /> Hear it</button>
              </div>
            )}
          </section>

          <section className="ui-card ui-stack">
            <label className="ui-label" htmlFor="nx-answer">Your answer</label>
            {isCodingRound ? (
              <CodeEditor value={answer} onChange={setAnswer} language={codeLanguage} onLanguageChange={setCodeLanguage} />
            ) : (
              <textarea id="nx-answer" className="ui-input" rows={4} value={answer} onChange={(e) => setAnswer(e.target.value)}
                placeholder={isRecording ? "Listening… speak now" : "Speak or type your answer. Ctrl+Enter submits."} />
            )}
            <p className="ui-small ui-muted">{HINTS[interviewType]}</p>
            <div className="ui-between">
              {isCodingRound ? <span /> : (
                <button type="button" className="ui-btn ghost" onClick={onToggleRecording} aria-pressed={isRecording}>
                  {isRecording ? <><Square size={15} /> Stop</> : <><Mic size={16} /> Speak</>}
                </button>
              )}
              <button type="button" className="ui-btn" onClick={() => onSubmit()} disabled={!answer.trim() || isTyping}>Submit answer</button>
            </div>
          </section>

          {chatHistory.length > 1 && (
            <details className="ui-card">
              <summary style={{ cursor: "pointer", fontWeight: 600 }}>Conversation so far</summary>
              <div className="ui-stack" style={{ marginTop: 14, maxHeight: 360, overflowY: "auto" }}>
                {chatHistory.map((m, i) => (
                  <div key={i} className={m.role === "ai" ? "ui-bubble" : "ui-bubble me"}>
                    {plain(m.text)}
                    {m.evaluation && <div className="ui-small ui-muted" style={{ marginTop: 6 }}>Scored {m.evaluation.score}/10</div>}
                  </div>
                ))}

              </div>
            </details>
          )}
        </div>

        <aside className="ui-stack" style={{ gap: 16 }}>
          {evaluation && <Feedback evaluation={evaluation} />}
          {!isCodingRound && <SpeakingStats key={number} answer={answer} isRecording={isRecording} />}
          <section className="ui-card ui-stack">
            <h2>While you answer</h2>
            <Bar label="Detail" value={liveClarity} />
            <Bar label="Confidence" value={liveConfidence} />
          </section>
          <section className="ui-card ui-stack">
            <h2>So far</h2>
            {strengths.length === 0 && weaknesses.length === 0 && <p className="ui-muted">Feedback appears after your first answer.</p>}
            <div className="ui-row">
              {strengths.map((s) => <span key={s} className="ui-tag green">{s}</span>)}
              {weaknesses.map((w) => <span key={w} className="ui-tag amber">{w}</span>)}
            </div>
          </section>
          <section className="ui-card ui-stack">
            <h2>Voice speed</h2>
            <div className="ui-seg" role="group" aria-label="Voice speed">
              {[1, 1.15, 1.3].map((rate) => (
                <button key={rate} type="button" className={voiceSpeed === rate ? "on" : ""} onClick={() => onVoiceSpeed(rate)}>{rate}x</button>
              ))}
            </div>
          </section>
        </aside>
      </main>
    </div>
  );
}
