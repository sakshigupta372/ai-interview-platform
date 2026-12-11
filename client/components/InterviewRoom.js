"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Mic, Square, Volume2, Lightbulb, MessageCircleQuestion, Check, ArrowUpRight } from "lucide-react";
import { Logo } from "@/components/AppShell";
import VideoCallPanel from "@/components/VideoCallPanel";
import SpeakingStats from "@/components/SpeakingStats";
import { QUESTIONS_PER_INTERVIEW, questionNumberFromChat } from "@/lib/resumeInterview";
import { INTERVIEWER_NAME, interviewerJobTitle, interviewerTitle, toneLabel } from "@/lib/persona";
import "@/app/interview.css";

const CodeEditor = dynamic(() => import("@/components/CodeEditor"), { ssr: false });

const HINTS = {
  "Technical": "Try: concept, then how you would build it, then edge cases.",
  "System Design": "Try: requirements, then architecture, then bottlenecks.",
  "HR & Culture": "Try: situation, task, action, result.",
  "Coding Round": "The AI reviews your code but does not run it. Ctrl+Enter submits.",
};

const plain = (text) => String(text || "").replace(/\*\*/g, "");

function ScoreCard({ evaluation }) {
  const [showIdeal, setShowIdeal] = useState(false);
  const score = Number(evaluation.score) || 0;
  const level = score >= 8 ? "high" : score >= 5 ? "mid" : "low";
  const verdict = { high: "Strong answer", mid: "Good start", low: "Let's build on this" }[level];
  const strengths = (evaluation.detected_strengths || []).filter(Boolean).slice(0, 2);
  const didWell = strengths.length ? strengths : [evaluation.correctness].filter(Boolean);

  return (
    <div className="ui-stack" style={{ gap: 14 }}>
      <div className={`rm-score ${level}`}>
        <div className="rm-ring" style={{ "--p": `${score * 10}%` }}>
          <span><b>{score}</b>/10</span>
        </div>
        <div>
          <p className="ui-small ui-muted">Last answer</p>
          <h2>{verdict}</h2>
        </div>
      </div>
      {didWell.length > 0 && (
        <div className="rm-note good">
          <h3><Check size={15} /> What you did well</h3>
          <ul>{didWell.map((s) => <li key={s}>{s}</li>)}</ul>
        </div>
      )}
      {evaluation.suggestions && (
        <div className="rm-note fix">
          <h3><ArrowUpRight size={15} /> Fix this next</h3>
          <p>{evaluation.suggestions}</p>
        </div>
      )}
      {evaluation.time_complexity && (
        <p className="ui-small ui-muted">Estimated time {evaluation.time_complexity} · space {evaluation.space_complexity}</p>
      )}
      {evaluation.ideal_answer && (
        <>
          <button type="button" className="ui-btn ghost" aria-expanded={showIdeal} onClick={() => setShowIdeal((v) => !v)}>
            {showIdeal ? "Hide" : "Show"} a stronger answer
          </button>
          {showIdeal && <p className="ui-small" style={{ whiteSpace: "pre-wrap" }}>{evaluation.ideal_answer}</p>}
        </>
      )}
    </div>
  );
}

export default function InterviewRoom({
  company, interviewType, persona,
  chatHistory, streamingText, voicePending, encouragement, isTyping,
  currentDifficulty, timerMode, timeLeft,
  answer, setAnswer, onType, onSubmit,
  isCodingRound, codeLanguage, setCodeLanguage,
  isRecording, isAiSpeaking, onToggleRecording, onRepeat, onHelp, helping,
  handsFree, onHandsFree,
  candidateName, voiceSpeed, onVoiceSpeed, onCameraSample,
  onExit,
}) {
  const number = questionNumberFromChat(chatHistory);
  const lastAi = [...chatHistory].reverse().find((m) => m.role === "ai");
  const question = streamingText || lastAi?.text || "";
  const answered = [...chatHistory].reverse().find((m) => m.evaluation);
  const evaluation = answered?.evaluation;
  const lastUser = [...chatHistory].reverse().find((m) => m.role === "user");
  const scoring = Boolean(lastUser && !lastUser.evaluation);
  // In voice rounds the text stays hidden until the voice is ready to say it.
  const preparing = isCodingRound ? isTyping && !streamingText : isTyping || voicePending;
  const canHelp = Boolean(lastAi && !preparing && !streamingText);
  const urgent = timeLeft <= 15;
  const clock = `${Math.floor(timeLeft / 60)}:${String(timeLeft % 60).padStart(2, "0")}`;

  return (
    <div className={isCodingRound ? "ui rm code" : "ui rm"}>
      <header className="ui-top">
        <div className="ui-row" style={{ gap: 16 }}>
          <Logo onClick={onExit} />
          <span className="ui-muted ui-small rm-title">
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
          {!isCodingRound && (
            <label className="rm-speed ui-small">
              Voice
              <select value={voiceSpeed} onChange={(e) => onVoiceSpeed(Number(e.target.value))} aria-label="Voice speed">
                {[1, 1.15, 1.3].map((rate) => <option key={rate} value={rate}>{rate}x</option>)}
              </select>
            </label>
          )}
          <button type="button" className="ui-btn danger" onClick={onExit}>Save and exit</button>
        </div>
      </header>

      <main className="rm-body">
        <div className="rm-call">
          <VideoCallPanel interviewer={`${INTERVIEWER_NAME}, ${interviewerJobTitle(interviewType)}`} isSpeaking={isAiSpeaking} isListening={isRecording} thinking={preparing} label={candidateName || "You"} onCameraSample={onCameraSample} />

          <section className="rm-caption" aria-live="polite">
            <div className="rm-caption-text">
              <span className="ui-tag">Question {number} · {currentDifficulty}</span>
              <p className="ui-question">
                {preparing ? `${INTERVIEWER_NAME} is thinking…` : plain(question)}
              </p>
              {encouragement && !preparing && (
                <p className="rm-says" role="status"><b>{INTERVIEWER_NAME}:</b> {encouragement}</p>
              )}
            </div>
            <div className="rm-help">
              {!isCodingRound && (
                <button type="button" onClick={() => onRepeat(lastAi.text)} disabled={!canHelp}><Volume2 size={14} /> Repeat</button>
              )}
              <button type="button" onClick={() => onHelp("simpler")} disabled={!canHelp || Boolean(helping)}>
                <MessageCircleQuestion size={14} /> {helping === "simpler" ? "One moment…" : "Make it simpler"}
              </button>
              <button type="button" onClick={() => onHelp("hint")} disabled={!canHelp || Boolean(helping)}>
                <Lightbulb size={14} /> {helping === "hint" ? "One moment…" : "Give me a hint"}
              </button>
            </div>
          </section>

          <section className="rm-answer">
            {isCodingRound ? (
              <>
                <CodeEditor value={answer} onChange={setAnswer} language={codeLanguage} onLanguageChange={setCodeLanguage} />
                <div className="ui-between">
                  <span className="ui-small ui-muted">{HINTS[interviewType]}</span>
                  <button type="button" className="ui-btn" onClick={() => onSubmit()} disabled={!answer.trim() || isTyping}>Submit answer</button>
                </div>
              </>
            ) : (
              <>
                <div className="rm-answer-row">
                  <button type="button" className={isRecording ? "rm-mic on" : "rm-mic"} onClick={onToggleRecording} aria-pressed={isRecording} aria-label={isRecording ? "Stop the microphone" : "Speak your answer"}>
                    {isRecording ? <Square size={22} fill="currentColor" /> : <Mic size={26} />}
                  </button>
                  <textarea className="ui-input" rows={2} value={answer} onChange={(e) => onType(e.target.value)} aria-label="Your answer"
                    placeholder={isRecording ? "Listening… just speak" : "Tap the mic to speak, or type here. Ctrl+Enter submits."} />
                  <button type="button" className="ui-btn rm-submit" onClick={() => onSubmit()} disabled={!answer.trim() || isTyping}>Submit answer</button>
                </div>
                <div className="ui-between ui-small ui-muted">
                  <span>{HINTS[interviewType]}</span>
                  <label className="rm-check">
                    <input type="checkbox" checked={handsFree} onChange={(e) => onHandsFree(e.target.checked)} />
                    Turn mic on automatically
                  </label>
                </div>
              </>
            )}
          </section>
        </div>

        <aside className="rm-side ui-card ui-stack" style={{ gap: 18 }}>
          {scoring && <p className="ui-muted" role="status">Scoring your answer…</p>}
          {evaluation && !scoring && <ScoreCard key={answered.text} evaluation={evaluation} />}
          {!evaluation && !scoring && (
            <div>
              <h2>Your score</h2>
              <p className="ui-muted ui-small">It appears here after your first answer, with what you did well and what to fix.</p>
            </div>
          )}
          {!isCodingRound && <SpeakingStats key={number} answer={answer} isRecording={isRecording} />}
          {chatHistory.length > 1 && (
            <details>
              <summary style={{ cursor: "pointer", fontWeight: 600 }}>Conversation so far</summary>
              <div className="ui-stack" style={{ marginTop: 12 }}>
                {chatHistory.map((m, i) => (
                  <div key={i} className={m.role === "ai" ? "ui-bubble ui-small" : "ui-bubble me ui-small"}>
                    {plain(m.text)}
                    {m.evaluation && <div className="ui-muted" style={{ marginTop: 6 }}>Scored {m.evaluation.score}/10</div>}
                  </div>
                ))}
              </div>
            </details>
          )}
        </aside>
      </main>
    </div>
  );
}
