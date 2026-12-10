"use client";

const W = 800;
const H = 200;
const TOP = 16;
const BASE = 176;
const LEFT = 28;

const yOf = (score) => BASE - (Math.min(10, Math.max(0, score)) / 10) * (BASE - TOP);

/** Score out of 10 for each of the last 12 answers, oldest first. */
export default function ScoreChart({ scores = [] }) {
  const pts = scores.filter((n) => typeof n === "number").slice(-12);
  if (pts.length === 0) return null;
  const xOf = (i) => (pts.length === 1 ? W / 2 : LEFT + 12 + (i * (W - LEFT - 28)) / (pts.length - 1));

  return (
    <div style={{ background: "var(--u-paper)", border: "1px solid var(--u-line)", borderRadius: 14, padding: 22 }}>
      <h2 style={{ margin: "0 0 12px", fontSize: 17, fontWeight: 700 }}>Score trend</h2>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Scores out of 10: ${pts.join(", ")}`}>
        {[0, 5, 10].map((v) => (
          <g key={v}>
            <line x1={LEFT} x2={W} y1={yOf(v)} y2={yOf(v)} stroke="var(--u-line)" />
            <text x="0" y={yOf(v) + 4} fontSize="12" fill="var(--u-muted)">{v}</text>
          </g>
        ))}
        <polyline points={pts.map((s, i) => `${xOf(i)},${yOf(s)}`).join(" ")} fill="none" stroke="var(--u-blue)" strokeWidth="3" />
        {pts.map((s, i) => (
          <circle key={i} cx={xOf(i)} cy={yOf(s)} r="5" fill="var(--u-blue)"><title>{`${s}/10`}</title></circle>
        ))}
      </svg>
    </div>
  );
}
