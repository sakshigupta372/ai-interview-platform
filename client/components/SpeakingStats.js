"use client";

import { useEffect, useRef, useState } from "react";

const FILLERS = /\b(um+|uh+|erm|hmm+|like|basically|actually|literally|you know|i mean|kind of|sort of|matlab)\b/gi;
const countWords = (text) => (text.trim() ? text.trim().split(/\s+/).length : 0);

/** Filler words in the answer, and speaking speed while the mic is on. */
export default function SpeakingStats({ answer, isRecording }) {
  const [pace, setPace] = useState(0);
  const answerRef = useRef(answer);
  useEffect(() => { answerRef.current = answer; }, [answer]);

  useEffect(() => {
    if (!isRecording) return;
    const start = Date.now();
    const before = countWords(answerRef.current);
    const timer = setInterval(() => {
      const seconds = (Date.now() - start) / 1000;
      const spoken = countWords(answerRef.current) - before;
      if (seconds >= 5 && spoken > 0) setPace(Math.round(spoken / (seconds / 60)));
    }, 1000);
    return () => clearInterval(timer);
  }, [isRecording]);

  const fillers = (answer.match(FILLERS) || []).length;
  const paceNote = !pace ? "Words per minute" : pace < 100 ? "A bit slow" : pace > 170 ? "Slow down" : "Good pace";

  return (
    <div className="rm-stats">
      <div>
        <b>{fillers}</b>
        <span>Filler words</span>
      </div>
      <div>
        <b>{pace || "–"}</b>
        <span>{paceNote}</span>
      </div>
    </div>
  );
}
