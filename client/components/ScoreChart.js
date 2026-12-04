"use client";

import { useState } from "react";
import { useDark } from "@/lib/theme";

const W = 1040;
const H = 292;
const PAD = 36;
const BASE = H - 28;
const TOP = 28;
const CORAL = "#FF5B37";

/** 0 sits on the foothills, 10 near the sky, so a low score is still a mountain. */
function yOf(score) {
  const s = Math.min(10, Math.max(0, score));
  const lift = 0.34 + (s / 10) * 0.62;
  return BASE - lift * (BASE - TOP);
}

function farY(t) {
  const m = 6.2 + Math.sin(t * 6.2 + 1.1) * 1.4 + Math.sin(t * 13 + 0.4) * 0.7;
  return yOf(m);
}

function profile(scores) {
  const n = scores.length;
  const steps = Math.max(48, n * 28);
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = PAD + t * (W - PAD * 2);
    let score;
    let env;
    if (n === 1) {
      env = Math.sin(Math.PI * t);
      score = scores[0] * (0.72 + 0.28 * env);
    } else {
      const f = t * (n - 1);
      const a = Math.min(n - 2, Math.floor(f));
      const u = f - a;
      const smooth = u * u * (3 - 2 * u);
      score = scores[a] * (1 - smooth) + scores[a + 1] * smooth;
      env = Math.sin(Math.PI * u);
    }
    const rock = (Math.sin(t * 17.2 + 0.7) * 0.22 + Math.sin(t * 41 + 2) * 0.1) * env;
    pts.push({ x, y: yOf(Math.max(0, score + rock)) });
  }
  return pts;
}

function line(pts) {
  return pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("");
}

export default function ScoreChart({ scores = [] }) {
  const dark = useDark();
  const pts = scores.filter((n) => typeof n === "number").slice(-12);
  const [hover, setHover] = useState(null);
  if (pts.length === 0) return null;

  const ridge = profile(pts);
  const crest = line(ridge);
  const fill = `${crest} L${W - PAD} ${H + 2} L${PAD} ${H + 2} Z`;
  const far = Array.from({ length: 49 }, (_, i) => {
    const t = i / 48;
    const x = PAD + t * (W - PAD * 2);
    return `${i ? "L" : "M"}${x.toFixed(1)} ${farY(t).toFixed(1)}`;
  }).join("");
  const avg = pts.reduce((a, b) => a + b, 0) / pts.length;
  const ink = dark ? "#F3E9DC" : "#171612";
  const paper = dark ? "#241E19" : "#FAF9F6";
  const rockTop = dark ? "#3A342C" : "#F6F8F9";
  const rockMid = dark ? "#2C2823" : "#E2DFD7";
  const rockLow = dark ? "#221E1A" : "#ECEAE3";

  const marks = pts.map((score, i) => {
    const t = pts.length === 1 ? 0.5 : i / (pts.length - 1);
    return { score, x: PAD + t * (W - PAD * 2), y: yOf(score), i };
  });

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    let best = marks[0];
    for (const m of marks) if (Math.abs(m.x - x) < Math.abs(best.x - x)) best = m;
    setHover(best);
  };

  return (
    <div
      style={{
        position: "relative",
        borderRadius: 28,
        overflow: "hidden",
        background: paper,
        boxShadow: dark
          ? "inset 0 1px 0 rgba(255,255,255,.06), 0 24px 50px -28px rgba(0,0,0,.7)"
          : "inset 0 1px 0 #fff, 0 0 0 1px rgba(23,22,18,0.05), 0 24px 50px -28px rgba(40,34,24,0.35)",
      }}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        height="292"
        role="img"
        aria-label={`Score ridge, average ${avg.toFixed(1)} out of 10`}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
        style={{ display: "block", cursor: "crosshair" }}
      >
        <defs>
          <linearGradient id="nx-rock" x1="0" x2="0" y1={TOP} y2={BASE}>
            <stop offset="0" stopColor={rockTop} />
            <stop offset="0.45" stopColor={rockMid} />
            <stop offset="1" stopColor={rockLow} />
          </linearGradient>
          <linearGradient id="nx-far" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={dark ? "#3C4650" : "#DCE2E8"} />
            <stop offset="0.7" stopColor={dark ? "#2A3138" : "#EEF0F1"} />
          </linearGradient>
          <clipPath id="nx-rock-clip">
            <path d={fill} />
          </clipPath>
        </defs>

        <path d={`${far} L${W - PAD} ${H} L${PAD} ${H} Z`} fill="url(#nx-far)" opacity={dark ? 0.9 : 0.85} />
        <path d={fill} fill="url(#nx-rock)" />

        <g clipPath="url(#nx-rock-clip)" stroke={dark ? "rgba(243,233,220,0.08)" : "rgba(23,22,18,0.08)"} strokeWidth="1">
          {[2, 4, 6, 8, 10].map((mark) => (
            <line key={mark} x1={PAD} x2={W - PAD} y1={yOf(mark)} y2={yOf(mark)} />
          ))}
        </g>

        <path d={crest} fill="none" stroke={dark ? "rgba(243,233,220,0.35)" : "rgba(23,22,18,0.38)"} strokeWidth="1.3" strokeDasharray="1.5 3.5" strokeLinecap="round" />
        <path d={crest} fill="none" stroke={CORAL} strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" />

        {marks.map((m) => (
          <g key={m.i}>
            <circle cx={m.x} cy={m.y} r="4.2" fill={paper} stroke={m.score >= 6 ? CORAL : ink} strokeWidth="1.7" />
            <text x={m.x} y={H - 10} textAnchor="middle" fill={dark ? "rgba(243,233,220,0.55)" : "rgba(23,22,18,0.5)"} fontSize="11" fontFamily="ui-monospace, monospace">
              {pts.length === 1 ? `${m.score.toFixed(1)} / 10` : `Q${m.i + 1}  ${m.score.toFixed(1)}`}
            </text>
          </g>
        ))}

        {hover && (
          <g>
            <line x1={hover.x} x2={hover.x} y1={18} y2={hover.y - 8} stroke={dark ? "rgba(243,233,220,0.35)" : "rgba(23,22,18,0.28)"} />
            <rect x={hover.x - 36} y={hover.y - 36} width="72" height="22" rx="11" fill={ink} />
            <text x={hover.x} y={hover.y - 21} textAnchor="middle" fill={paper} fontSize="11" fontFamily="ui-monospace, monospace">
              {hover.score.toFixed(1)} / 10
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
