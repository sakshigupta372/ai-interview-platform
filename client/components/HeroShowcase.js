"use client";

import Image from "next/image";
import { Mic } from "lucide-react";
import { Caveat } from "next/font/google";
import { INTERVIEWER_NAME } from "@/lib/persona";
import "@/app/showcase.css";

const caveat = Caveat({ subsets: ["latin"], weight: ["600"] });

// Illustrative scores for the landing page, labelled "Sample" on the card.
const SCORES = [
  ["Correctness", 8.4],
  ["Clarity", 7.8],
  ["Confidence", 9.0],
  ["Structure", 7.4],
];

function Arrow({ className, d, head }) {
  return (
    <svg className={`hs-arrow ${className}`} viewBox="0 0 100 70" aria-hidden="true">
      <path d={d} />
      <path d={head} />
    </svg>
  );
}

/** Interviewer video-call mock with a floating feedback card and hand-written notes. */
export default function HeroShowcase() {
  return (
    <figure className="hs" aria-label={`Preview: ${INTERVIEWER_NAME}, the AI interviewer, with sample feedback`}>
      <p className={`hs-note hs-note-top ${caveat.className}`}>Instant, professional<br />feedback</p>
      <Arrow className="hs-arrow-top" d="M96 12C70 4 44 14 40 30s20 18 20 4C58 22 34 28 10 52" head="M10 38v15h16" />

      <div className="hs-stage">
        <div className="hs-photo">
          <Image src="/landing/jojo.png" alt={`${INTERVIEWER_NAME}, an AI-generated interviewer`} fill preload sizes="(max-width: 720px) 92vw, 520px" />
          <span className="hs-name"><i /> {INTERVIEWER_NAME} · AI interviewer</span>
        </div>

        <div className="hs-card">
          <div className="hs-card-head">
            <span>Result: <b>Good</b></span>
            <em>Sample</em>
          </div>
          <div className="hs-card-body">
            <div className="hs-overall">
              <span>Overall</span>
              <strong>8.2</strong>
              <span>out of 10</span>
            </div>
            <ul>
              {SCORES.map(([label, value], i) => (
                <li key={label}>
                  <span>{label}</span>
                  <div><i style={{ width: `${value * 10}%`, animationDelay: `${0.4 + i * 0.12}s` }} /></div>
                  <b>{value.toFixed(1)}</b>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="hs-you">
          <span className="hs-you-mic"><Mic size={18} /></span>
          <div className="hs-wave" aria-hidden="true">
            {[40, 75, 55, 95, 60, 80, 45].map((h, i) => (
              <i key={i} style={{ height: `${h}%`, animationDelay: `${i * 0.1}s` }} />
            ))}
          </div>
          <span className="hs-you-label">You</span>
        </div>
      </div>

      <Arrow className="hs-arrow-bottom" d="M86 6C70 34 46 46 14 52" head="M26 40L13 52l16 7" />
      <p className={`hs-note hs-note-bottom ${caveat.className}`}>Meet {INTERVIEWER_NAME},<br />your AI interviewer</p>
    </figure>
  );
}
