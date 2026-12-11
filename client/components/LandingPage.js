"use client";

import { Fragment, useEffect, useState } from "react";
import { SignInButton, UserButton } from "@clerk/nextjs";
import { Caveat, Instrument_Sans } from "next/font/google";
import "@/app/landing2.css";

const sans = Instrument_Sans({ subsets: ["latin"], variable: "--lp-font" });
const hand = Caveat({ subsets: ["latin"], weight: ["600"], variable: "--lp-hand" });

const ROUNDS = [["Technical", "Technical round"], ["HR & Culture", "HR round"], ["System Design", "System design"], ["Coding Round", "Coding round"]];

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "NEXUS.AI",
  applicationCategory: "EducationalApplication",
  operatingSystem: "Web",
  offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
  description: "AI mock interview practice for placements: technical, HR, system design and coding rounds with scored feedback.",
};

/** Drives the sample interview and the "how it works" walkthrough. */
function useDemo() {
  const [state, setState] = useState({ t: 20, u: 0 });
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setState((s) => ({ t: (s.t + 1) % 260, u: (s.u + 1) % 330 })), 50);
    return () => clearInterval(timer);
  }, []);
  
    const t = state.t, u = state.u;
    const q = 'Why would you add an index to a database column?';
    const a = 'It works like the index of a book. The database jumps straight to the row.';
    const score = Math.max(0, Math.min(8, Math.floor((t - 160) / 2)));
    const step = Math.floor(u / 110), k = u % 110;
    const fill = (i) => (step === i ? Math.round(k / 1.09) + '%' : '0%');
    const grow = (n) => Math.min(n, k * 2) + '%';
    const type = (text, from) => text.slice(0, Math.max(0, Math.floor((k - from) / 2)));
    return {
      clock: '0:' + String(Math.floor(t / 20) + 12).padStart(2, '0'),
      question: q.slice(0, Math.max(1, t * 1.5)),
      answer: a.slice(0, Math.max(0, (t - 75) * 1.2)),
      showQuestion: t <= 75,
      showAnswer: t > 75 && t <= 155,
      showScore: t > 155,
      score: score,
      ringFill: 'conic-gradient(#0F3D2E ' + score * 36 + 'deg, #DDE3DF 0deg)',
      status: t <= 45 ? 'asking' : t <= 145 ? 'listening' : t <= 155 ? 'thinking' : 'giving feedback',
      youBorder: t > 75 && t <= 145 ? '#6FE0A6' : '#0F3D2E',
      bars: [0, 1, 2, 3, 4, 5, 6].map((i) => ({ delay: i * 0.11 + 's' })),
      on1: step === 0, on2: step === 1, on3: step === 2,
      go1: () => setState((s) => ({ ...s, u: 0 })), go2: () => setState((s) => ({ ...s, u: 110 })), go3: () => setState((s) => ({ ...s, u: 220 })),
      bg1: step === 0 ? '#F2F5F3' : '#FFFFFF', bg2: step === 1 ? '#F2F5F3' : '#FFFFFF', bg3: step === 2 ? '#F2F5F3' : '#FFFFFF',
      p1: fill(0), p2: fill(1), p3: fill(2),
      typedRole: type('Backend Developer', 5),
      typedCompany: type('Infosys', 48),
      startBg: k > 75 ? '#0B0F0D' : '#0F3D2E',
      caption: 'Tell me about a project you are proud of.'.slice(0, Math.max(1, k)),
      total: (Math.min(67, k * 2) / 10).toFixed(1),
      w1: grow(80), w2: grow(70), w3: grow(50)
    };
}

export default function LandingPage({ onStart, userId, isLoaded, resumeOffer, onResume, onDiscardResume }) {
  const v = useDemo();
  const start = (type) => onStart?.(type);

  const account = !isLoaded ? null : userId ? (
    <>
      <a href="/mentor">Mentor</a>
      <a href="/profile">History</a>
      <UserButton />
    </>
  ) : (
    <SignInButton mode="redirect">
      <button type="button" className="lp-link">Log in</button>
    </SignInButton>
  );

  const resumeBanner = resumeOffer && (
    <div className="lp-resume" role="status">
      <span>You left an interview unfinished{resumeOffer.meta?.interviewType ? ` (${resumeOffer.meta.interviewType})` : ""}.</span>
      <button type="button" className="lp-solid" onClick={onResume}>Continue</button>
      <button type="button" className="lp-link" onClick={onDiscardResume}>Start fresh</button>
    </div>
  );

  const footer = (
    <footer className="lp-footer">
      <b>NEXUS.AI</b>
      <nav aria-label="Practice">
        {ROUNDS.map(([type, label]) => (
          <button type="button" className="lp-link" key={type} onClick={() => start(type)}>{label}</button>
        ))}
      </nav>
      <nav aria-label="Your account">
        <a href="/mentor">Mentor</a>
        <a href="/profile">History</a>
        <a href="/admin">Faculty desk</a>
      </nav>
      <span>© 2026 NEXUS.AI</span>
    </footer>
  );

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className={`lp2 ${sans.variable} ${hand.variable}`} style={{ fontFamily: "var(--lp-font), sans-serif", color: "#0B0F0D", background: "#FFFFFF", lineHeight: "1.5", overflowX: "clip" }}>
<div style={{ backgroundColor: "#FBFCFB", backgroundImage: "radial-gradient(rgba(15,61,46,.16) 1.2px, transparent 1.4px), radial-gradient(760px 520px at 88% 40%, #CDEBDB, transparent 70%), radial-gradient(560px 420px at 55% 100%, #E4F1E6, transparent 70%)", backgroundSize: "22px 22px, 100% 100%, 100% 100%", borderBottom: "1px solid #DDE3DF" }}>
<header style={{ maxWidth: "1120px", margin: "0 auto", padding: "20px 24px", display: "flex", flexWrap: "wrap", gap: "20px", alignItems: "center", justifyContent: "space-between" }}>
<div style={{ display: "flex", alignItems: "center", gap: "10px", fontFamily: "var(--lp-font), sans-serif", fontWeight: "800", fontSize: "21px" }}>
<span style={{ width: "34px", height: "34px", borderRadius: "10px", background: "#0F3D2E", color: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center" }}>N</span>{"NEXUS.AI "}</div>
<nav style={{ display: "flex", flexWrap: "wrap", gap: "28px", alignItems: "center" }}>
<a href="#how" className="lp-navlink" style={{ color: "#0B0F0D" }}>How it works</a>
<a href="#rounds" className="lp-navlink" style={{ color: "#0B0F0D" }}>Rounds</a>
<a href="#compare" className="lp-navlink" style={{ color: "#0B0F0D" }}>Compare</a>
<a href="#colleges" className="lp-navlink" style={{ color: "#0B0F0D" }}>For colleges</a>
<a href="#faq" className="lp-navlink" style={{ color: "#0B0F0D" }}>FAQ</a>
{account}<button type="button" onClick={() => start()} className="btn" style={{ background: "#0B0F0D", color: "#FFFFFF", padding: "11px 20px", borderRadius: "99px", fontWeight: "700", border: "none", cursor: "pointer", fontFamily: "inherit" }}>Start practising</button>
</nav>
</header>
{resumeBanner}
<section id="top" style={{ maxWidth: "1120px", margin: "0 auto", padding: "56px 24px 110px", display: "flex", flexWrap: "wrap", gap: "56px", alignItems: "center" }}>
<div style={{ flex: "1 1 440px", minWidth: "0" }}>
<h1 className="rise" style={{ margin: "0", fontFamily: "var(--lp-font), sans-serif", fontWeight: "800", fontSize: "clamp(42px, 6vw, 72px)", lineHeight: "1.04", letterSpacing: "-0.03em" }}>{"Nervous about your interview? "}<span style={{ position: "relative", display: "inline-block", color: "#0F3D2E" }}>Say it out loud.<span style={{ position: "absolute", left: "0", right: "0", bottom: "-6px", height: "5px", borderRadius: "9px", background: "#0F3D2E", transformOrigin: "left", animation: "lp-marker .8s .9s ease both" }}></span></span>
</h1>
<p className="rise" style={{ margin: "28px 0 0", fontSize: "20px", color: "#55605A", maxWidth: "480px", animationDelay: ".15s" }}>Practise with Jojo, an AI interviewer who listens, asks follow-ups and helps you when you get stuck.</p>
<div className="rise" style={{ marginTop: "34px", display: "flex", flexWrap: "wrap", gap: "18px", alignItems: "center", animationDelay: ".3s" }}>
<button type="button" onClick={() => start()} className="btn" style={{ background: "#0F3D2E", color: "#FFFFFF", padding: "17px 30px", borderRadius: "99px", fontWeight: "700", fontSize: "18px", border: "none", cursor: "pointer", fontFamily: "inherit" }}>Start a free interview</button>
<span style={{ color: "#55605A" }}>English · Hindi · Hinglish</span>
</div>
</div>
<div className="rise" style={{ flex: "1 1 520px", minWidth: "0", animationDelay: ".25s" }}>
<div style={{ position: "relative", padding: "74px 40px 92px 36px" }}>
<p style={{ fontFamily: "var(--lp-hand), cursive", fontSize: "26px", lineHeight: "1.05", color: "#0F3D2E", textAlign: "center", margin: "0", position: "absolute", right: "0", top: "0" }}>Instant, professional<br />feedback</p>
<svg viewBox="0 0 100 60" aria-hidden="true" style={{ position: "absolute", right: "168px", top: "16px", width: "70px", height: "42px" }} fill="none" stroke="#0F3D2E" strokeWidth="2.2" strokeLinecap="round"><path d="M96 10C74 2 50 10 48 26s20 16 18 2C62 16 36 24 12 46"></path><path d="M12 31v16h17"></path></svg>
<div style={{ position: "relative", borderRadius: "22px", overflow: "hidden", aspectRatio: "4 / 3", boxShadow: "0 30px 60px rgba(15,61,46,.22)" }}>
<img src="/landing/jojo.jpg" alt="Jojo, the AI interviewer" style={{ width: "100%", height: "100%", objectFit: "cover", animation: "lp-breathe 7s ease-in-out infinite" }} />
<span style={{ position: "absolute", left: "14px", bottom: "14px", display: "flex", alignItems: "center", gap: "8px", background: "rgba(11,15,13,.8)", color: "#FFFFFF", borderRadius: "99px", padding: "8px 14px", fontSize: "14px", fontWeight: "700" }}><span style={{ width: "9px", height: "9px", borderRadius: "50%", background: "#6FE0A6", animation: "lp-blink 1.2s infinite" }}></span>Jojo · AI interviewer</span>
</div>
<div className="lp-result" style={{ position: "absolute", left: "0", top: "34px", width: "min(310px, 80%)", background: "#FFFFFF", borderRadius: "18px", padding: "14px 16px", boxShadow: "0 18px 40px rgba(11,15,13,.18)", animation: "lp-float 5s ease-in-out infinite" }}>
<div style={{ display: "flex", justifyContent: "space-between", fontSize: "14px", marginBottom: "10px" }}><b>{"Result: "}<span style={{ color: "#0F3D2E" }}>Good</span></b><span style={{ fontSize: "11px", fontWeight: "700", color: "#55605A" }}>SAMPLE</span></div>
<div style={{ display: "flex", gap: "14px", alignItems: "center" }}>
<div style={{ textAlign: "center", paddingRight: "14px", borderRight: "1px solid #DDE3DF" }}><div style={{ fontSize: "11px", color: "#55605A" }}>Overall</div><div style={{ fontSize: "32px", fontWeight: "700", color: "#0F3D2E", lineHeight: "1.1" }}>8.2</div><div style={{ fontSize: "11px", color: "#55605A" }}>out of 10</div></div>
<div style={{ flex: "1", minWidth: "0", display: "flex", flexDirection: "column", gap: "6px" }}>
<div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px" }}><span style={{ width: "76px" }}>Correctness</span><span style={{ flex: "1", height: "6px", borderRadius: "6px", background: "#DDE3DF" }}><span style={{ display: "block", width: "84%", height: "6px", borderRadius: "6px", background: "#0F3D2E", transformOrigin: "left", animation: "lp-marker 1s .6s ease both" }}></span></span><b>8.4</b></div>
<div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px" }}><span style={{ width: "76px" }}>Clarity</span><span style={{ flex: "1", height: "6px", borderRadius: "6px", background: "#DDE3DF" }}><span style={{ display: "block", width: "78%", height: "6px", borderRadius: "6px", background: "#0F3D2E", transformOrigin: "left", animation: "lp-marker 1s .75s ease both" }}></span></span><b>7.8</b></div>
<div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px" }}><span style={{ width: "76px" }}>Confidence</span><span style={{ flex: "1", height: "6px", borderRadius: "6px", background: "#DDE3DF" }}><span style={{ display: "block", width: "90%", height: "6px", borderRadius: "6px", background: "#0F3D2E", transformOrigin: "left", animation: "lp-marker 1s .9s ease both" }}></span></span><b>9.0</b></div>
<div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px" }}><span style={{ width: "76px" }}>Structure</span><span style={{ flex: "1", height: "6px", borderRadius: "6px", background: "#DDE3DF" }}><span style={{ display: "block", width: "74%", height: "6px", borderRadius: "6px", background: "#0F3D2E", transformOrigin: "left", animation: "lp-marker 1s 1.05s ease both" }}></span></span><b>7.4</b></div>
</div>
</div>
</div>
<div className="lp-you" style={{ position: "absolute", right: "8px", bottom: "44px", width: "156px", height: "118px", background: "#0F3D2E", color: "#FFFFFF", border: "3px solid #FFFFFF", borderRadius: "18px", boxShadow: "0 18px 36px rgba(11,15,13,.25)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "10px", animation: "lp-float 5s 1.4s ease-in-out infinite" }}>
<span style={{ width: "38px", height: "38px", borderRadius: "50%", background: "#6FE0A6", display: "flex", alignItems: "center", justifyContent: "center", animation: "lp-ring2 1.6s infinite" }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0B0F0D" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"></rect><path d="M5 11a7 7 0 0 0 14 0M12 18v3"></path></svg></span>
<div aria-hidden="true" style={{ display: "flex", alignItems: "center", gap: "3px", height: "18px" }}>
{v.bars.map((bar, i) => (<Fragment key={i}><span style={{ width: "3px", height: "18px", borderRadius: "3px", background: "#6FE0A6", animation: "lp-wave .9s ease-in-out infinite", animationDelay: bar.delay }}></span></Fragment>))}
</div>
<b style={{ position: "absolute", left: "10px", bottom: "6px", fontSize: "12px" }}>You</b>
</div>
<p style={{ fontFamily: "var(--lp-hand), cursive", fontSize: "26px", lineHeight: "1.05", color: "#0F3D2E", textAlign: "center", margin: "0", position: "absolute", left: "30px", bottom: "6px" }}>Meet Jojo,<br />your AI interviewer</p>
<svg viewBox="0 0 80 60" aria-hidden="true" style={{ position: "absolute", left: "214px", bottom: "34px", width: "62px", height: "46px" }} fill="none" stroke="#0F3D2E" strokeWidth="2.2" strokeLinecap="round"><path d="M70 6C60 28 40 40 12 44"></path><path d="M24 33l-13 11 15 8"></path></svg>
</div>
</div>
</section>
</div>
<section aria-label="What you get" style={{ background: "#0B0F0D", color: "#FFFFFF" }}>
<div style={{ maxWidth: "1120px", margin: "0 auto", padding: "36px 24px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "28px" }}>
<div className="reveal"><div style={{ fontSize: "34px", fontWeight: "700" }}>4 rounds</div><div style={{ color: "#C5D6CD" }}>Technical, HR, system design and coding</div></div>
<div className="reveal"><div style={{ fontSize: "34px", fontWeight: "700" }}>5 questions</div><div style={{ color: "#C5D6CD" }}>In every interview, each one scored</div></div>
<div className="reveal"><div style={{ fontSize: "34px", fontWeight: "700" }}>3 languages</div><div style={{ color: "#C5D6CD" }}>English, Hindi and Hinglish</div></div>
<div className="reveal"><div style={{ fontSize: "34px", fontWeight: "700" }}>₹0 to start</div><div style={{ color: "#C5D6CD" }}>Free interviews for a new account, no card</div></div>
</div>
</section>
<section style={{ maxWidth: "1180px", margin: "0 auto", padding: "88px 24px" }}>
<h2 className="reveal" style={{ margin: "0 0 12px", fontSize: "40px", letterSpacing: "-0.02em", lineHeight: "1.15", textAlign: "center" }}>Everything in one practice room</h2>
<p style={{ margin: "0 0 56px", fontSize: "18px", color: "#55605A", textAlign: "center" }}>From your resume to your next attempt, in one loop.</p>
<div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "flex-start", justifyContent: "center" }}>
<div className="reveal" style={{ flex: "1 1 210px", minWidth: "0", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: "14px" }}>
<div style={{ width: "92px", height: "92px", borderRadius: "50%", background: "#0F3D2E", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 0 10px #E3F0E8", animation: "lp-float 5s 0s ease-in-out infinite" }}><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none" }}><path d="M6 3h8l4 4v14H6z"></path><path d="M14 3v4h4M9 12h6M9 16h6"></path></svg></div>
<h3 style={{ margin: "6px 0 0", fontSize: "20px" }}>1. Set up</h3>
<div style={{ width: "100%", display: "flex", flexDirection: "column", gap: "8px" }}>
<div style={{ display: "flex", alignItems: "center", gap: "10px", background: "#F2F5F3", borderRadius: "12px", padding: "12px", textAlign: "left" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0F3D2E" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none" }}><path d="M6 3h8l4 4v14H6z"></path><path d="M14 3v4h4M9 12h6M9 16h6"></path></svg><span><b style={{ display: "block", fontSize: "14px" }}>Your resume</b><span style={{ display: "block", fontSize: "13px", color: "#55605A", lineHeight: "1.35" }}>Questions about your own projects</span></span></div>
<div style={{ display: "flex", alignItems: "center", gap: "10px", background: "#F2F5F3", borderRadius: "12px", padding: "12px", textAlign: "left" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0F3D2E" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none" }}><path d="M5 21V4h9v17M14 9h5v12M3 21h18M8 8h3M8 12h3M8 16h3"></path></svg><span><b style={{ display: "block", fontSize: "14px" }}>Any company</b><span style={{ display: "block", fontSize: "13px", color: "#55605A", lineHeight: "1.35" }}>Search it, or paste the job post</span></span></div>
</div>
</div>
<svg viewBox="0 0 48 20" aria-hidden="true" style={{ flex: "0 0 44px", height: "20px", marginTop: "36px" }} fill="none" stroke="#0F3D2E" strokeWidth="2.4" strokeLinecap="round" className="lp-arrow"><path d="M2 10h38" strokeDasharray="6 6" style={{ animation: "lp-travel .9s linear infinite" }}></path><path d="M34 3l9 7-9 7"></path></svg>
<div className="reveal" style={{ flex: "1 1 210px", minWidth: "0", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: "14px" }}>
<div style={{ width: "92px", height: "92px", borderRadius: "50%", background: "#0F3D2E", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 0 10px #E3F0E8", animation: "lp-float 5s .6s ease-in-out infinite" }}><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none" }}><rect x="9" y="3" width="6" height="11" rx="3"></rect><path d="M5 11a7 7 0 0 0 14 0M12 18v3"></path></svg></div>
<h3 style={{ margin: "6px 0 0", fontSize: "20px" }}>2. Interview</h3>
<div style={{ width: "100%", display: "flex", flexDirection: "column", gap: "8px" }}>
<div style={{ display: "flex", alignItems: "center", gap: "10px", background: "#F2F5F3", borderRadius: "12px", padding: "12px", textAlign: "left" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0F3D2E" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none" }}><rect x="9" y="3" width="6" height="11" rx="3"></rect><path d="M5 11a7 7 0 0 0 14 0M12 18v3"></path></svg><span><b style={{ display: "block", fontSize: "14px" }}>Voice interview</b><span style={{ display: "block", fontSize: "13px", color: "#55605A", lineHeight: "1.35" }}>Speak or type your answers</span></span></div>
<div style={{ display: "flex", alignItems: "center", gap: "10px", background: "#F2F5F3", borderRadius: "12px", padding: "12px", textAlign: "left" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0F3D2E" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none" }}><path d="M4 5h16v11H9l-5 4z"></path><path d="M8 9h8M8 12h5"></path></svg><span><b style={{ display: "block", fontSize: "14px" }}>Follow-ups</b><span style={{ display: "block", fontSize: "13px", color: "#55605A", lineHeight: "1.35" }}>Built on what you just said</span></span></div>
<div style={{ display: "flex", alignItems: "center", gap: "10px", background: "#F2F5F3", borderRadius: "12px", padding: "12px", textAlign: "left" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0F3D2E" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none" }}><rect x="3" y="7" width="13" height="10" rx="2"></rect><path d="M16 11l5-3v8l-5-3"></path></svg><span><b style={{ display: "block", fontSize: "14px" }}>Camera coach</b><span style={{ display: "block", fontSize: "13px", color: "#55605A", lineHeight: "1.35" }}>Eye contact and posture tips</span></span></div>
<div style={{ display: "flex", alignItems: "center", gap: "10px", background: "#F2F5F3", borderRadius: "12px", padding: "12px", textAlign: "left" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0F3D2E" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none" }}><path d="M12 20s-8-4.6-8-10.5A4.5 4.5 0 0 1 12 6.8a4.5 4.5 0 0 1 8 2.7C20 15.4 12 20 12 20z"></path></svg><span><b style={{ display: "block", fontSize: "14px" }}>Help when stuck</b><span style={{ display: "block", fontSize: "13px", color: "#55605A", lineHeight: "1.35" }}>Jojo encourages you</span></span></div>
</div>
</div>
<svg viewBox="0 0 48 20" aria-hidden="true" style={{ flex: "0 0 44px", height: "20px", marginTop: "36px" }} fill="none" stroke="#0F3D2E" strokeWidth="2.4" strokeLinecap="round" className="lp-arrow"><path d="M2 10h38" strokeDasharray="6 6" style={{ animation: "lp-travel .9s linear infinite" }}></path><path d="M34 3l9 7-9 7"></path></svg>
<div className="reveal" style={{ flex: "1 1 210px", minWidth: "0", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: "14px" }}>
<div style={{ width: "92px", height: "92px", borderRadius: "50%", background: "#0F3D2E", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 0 10px #E3F0E8", animation: "lp-float 5s 1.2s ease-in-out infinite" }}><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none" }}><path d="M3 12h2M7 8v8M11 4v16M15 7v10M19 10v4M21 12h0"></path></svg></div>
<h3 style={{ margin: "6px 0 0", fontSize: "20px" }}>3. Feedback</h3>
<div style={{ width: "100%", display: "flex", flexDirection: "column", gap: "8px" }}>
<div style={{ display: "flex", alignItems: "center", gap: "10px", background: "#F2F5F3", borderRadius: "12px", padding: "12px", textAlign: "left" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0F3D2E" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none" }}><path d="M3 12h2M7 8v8M11 4v16M15 7v10M19 10v4M21 12h0"></path></svg><span><b style={{ display: "block", fontSize: "14px" }}>Speaking feedback</b><span style={{ display: "block", fontSize: "13px", color: "#55605A", lineHeight: "1.35" }}>Filler words and speed</span></span></div>
<div style={{ display: "flex", alignItems: "center", gap: "10px", background: "#F2F5F3", borderRadius: "12px", padding: "12px", textAlign: "left" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0F3D2E" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none" }}><path d="M12 4v11M7 11l5 5 5-5M5 20h14"></path></svg><span><b style={{ display: "block", fontSize: "14px" }}>PDF report</b><span style={{ display: "block", fontSize: "13px", color: "#55605A", lineHeight: "1.35" }}>Scores and weak areas</span></span></div>
</div>
</div>
<svg viewBox="0 0 48 20" aria-hidden="true" style={{ flex: "0 0 44px", height: "20px", marginTop: "36px" }} fill="none" stroke="#0F3D2E" strokeWidth="2.4" strokeLinecap="round" className="lp-arrow"><path d="M2 10h38" strokeDasharray="6 6" style={{ animation: "lp-travel .9s linear infinite" }}></path><path d="M34 3l9 7-9 7"></path></svg>
<div className="reveal" style={{ flex: "1 1 210px", minWidth: "0", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: "14px" }}>
<div style={{ width: "92px", height: "92px", borderRadius: "50%", background: "#0F3D2E", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 0 10px #E3F0E8", animation: "lp-float 5s 1.8s ease-in-out infinite" }}><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none" }}><path d="M3 17l6-6 4 4 8-8M15 7h6v6"></path></svg></div>
<h3 style={{ margin: "6px 0 0", fontSize: "20px" }}>4. Improve</h3>
<div style={{ width: "100%", display: "flex", flexDirection: "column", gap: "8px" }}>
<div style={{ display: "flex", alignItems: "center", gap: "10px", background: "#F2F5F3", borderRadius: "12px", padding: "12px", textAlign: "left" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0F3D2E" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none" }}><path d="M9 4l-6 2v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14"></path></svg><span><b style={{ display: "block", fontSize: "14px" }}>Mentor and roadmap</b><span style={{ display: "block", fontSize: "13px", color: "#55605A", lineHeight: "1.35" }}>What to revise next</span></span></div>
</div>
</div>
</div>
<svg viewBox="0 0 1000 70" preserveAspectRatio="none" aria-hidden="true" style={{ display: "block", width: "72%", height: "60px", margin: "18px auto 0" }} fill="none" stroke="#0F3D2E" strokeWidth="2.4" vectorEffect="non-scaling-stroke" className="lp-arrow"><path d="M990 4C940 76 60 76 10 12" strokeDasharray="8 8" style={{ animation: "lp-travel .9s linear infinite" }}></path><path d="M6 30L10 10l20 6"></path></svg>
<p style={{ margin: "6px 0 0", textAlign: "center", fontWeight: "700", color: "#0F3D2E" }}>Then practise again, and watch your score go up.</p>
</section>
<section id="how" style={{ maxWidth: "1120px", margin: "0 auto", padding: "96px 24px" }}>
<h2 className="reveal" style={{ margin: "0 0 12px", fontSize: "40px", letterSpacing: "-0.02em", lineHeight: "1.15" }}>Watch how it works</h2>
<p style={{ margin: "0 0 40px", fontSize: "18px", color: "#55605A" }}>It plays by itself. Click a step to jump to it.</p>
<div style={{ display: "flex", flexWrap: "wrap", gap: "32px", alignItems: "stretch" }}>
<div style={{ flex: "1 1 320px", minWidth: "0", display: "flex", flexDirection: "column", gap: "14px" }}>
<button type="button" onClick={v.go1} style={{ textAlign: "left", fontFamily: "inherit", cursor: "pointer", border: "1px solid #DDE3DF", borderRadius: "16px", padding: "20px 22px", background: v.bg1, color: "#0B0F0D" }}>
<span style={{ display: "block", fontSize: "20px", fontWeight: "700" }}>1. Pick your job</span>
<span style={{ display: "block", marginTop: "6px", fontSize: "16px", color: "#55605A" }}>Choose a role and company, and add your resume.</span>
<span style={{ display: "block", marginTop: "14px", height: "4px", borderRadius: "4px", background: "#DDE3DF" }}><span style={{ display: "block", height: "4px", borderRadius: "4px", background: "#0F3D2E", width: v.p1 }}></span></span>
</button>
<button type="button" onClick={v.go2} style={{ textAlign: "left", fontFamily: "inherit", cursor: "pointer", border: "1px solid #DDE3DF", borderRadius: "16px", padding: "20px 22px", background: v.bg2, color: "#0B0F0D" }}>
<span style={{ display: "block", fontSize: "20px", fontWeight: "700" }}>2. Talk to Jojo</span>
<span style={{ display: "block", marginTop: "6px", fontSize: "16px", color: "#55605A" }}>{"Answer out loud. Jojo asks follow-ups and helps if you're stuck."}</span>
<span style={{ display: "block", marginTop: "14px", height: "4px", borderRadius: "4px", background: "#DDE3DF" }}><span style={{ display: "block", height: "4px", borderRadius: "4px", background: "#0F3D2E", width: v.p2 }}></span></span>
</button>
<button type="button" onClick={v.go3} style={{ textAlign: "left", fontFamily: "inherit", cursor: "pointer", border: "1px solid #DDE3DF", borderRadius: "16px", padding: "20px 22px", background: v.bg3, color: "#0B0F0D" }}>
<span style={{ display: "block", fontSize: "20px", fontWeight: "700" }}>3. Get your report</span>
<span style={{ display: "block", marginTop: "6px", fontSize: "16px", color: "#55605A" }}>See your score and what to practise next.</span>
<span style={{ display: "block", marginTop: "14px", height: "4px", borderRadius: "4px", background: "#DDE3DF" }}><span style={{ display: "block", height: "4px", borderRadius: "4px", background: "#0F3D2E", width: v.p3 }}></span></span>
</button>
</div>
<div style={{ flex: "1 1 520px", minWidth: "0", background: "#0F3D2E", borderRadius: "22px", padding: "24px", minHeight: "440px", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center" }}>
{v.on1 && (<>
<div className="pop" style={{ width: "100%", maxWidth: "440px", background: "#FFFFFF", borderRadius: "16px", padding: "24px", display: "flex", flexDirection: "column", gap: "14px" }}>
<b style={{ fontSize: "20px" }}>New interview</b>
<div><div style={{ fontSize: "13px", color: "#55605A", marginBottom: "4px" }}>Target role</div><div style={{ border: "1px solid #DDE3DF", borderRadius: "10px", padding: "12px 14px", minHeight: "24px", fontWeight: "600" }}>{v.typedRole}</div></div>
<div><div style={{ fontSize: "13px", color: "#55605A", marginBottom: "4px" }}>Company</div><div style={{ border: "1px solid #DDE3DF", borderRadius: "10px", padding: "12px 14px", minHeight: "24px", fontWeight: "600" }}>{v.typedCompany}</div></div>
<div style={{ background: v.startBg, color: "#FFFFFF", textAlign: "center", borderRadius: "10px", padding: "14px", fontWeight: "700" }}>Start interview</div>
</div>
</>)}
{v.on2 && (<>
<div className="pop" style={{ width: "100%", maxWidth: "480px", position: "relative", borderRadius: "16px", overflow: "hidden", aspectRatio: "4 / 3" }}>
<img src="/landing/jojo.jpg" alt="Jojo asking a question" style={{ width: "100%", height: "100%", objectFit: "cover", animation: "lp-breathe 7s ease-in-out infinite" }} />
<div style={{ position: "absolute", left: "12px", right: "12px", bottom: "12px", background: "rgba(11,15,13,.82)", color: "#FFFFFF", borderRadius: "12px", padding: "12px 16px", fontWeight: "600", minHeight: "24px" }}>{v.caption}</div>
</div>
</>)}
{v.on3 && (<>
<div className="pop" style={{ width: "100%", maxWidth: "440px", background: "#FFFFFF", borderRadius: "16px", padding: "24px", display: "flex", flexDirection: "column", gap: "16px" }}>
<div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}><b style={{ fontSize: "20px" }}>Your report</b><span style={{ fontSize: "34px", fontWeight: "700", color: "#0F3D2E" }}>{v.total}</span></div>
<div><div style={{ display: "flex", justifyContent: "space-between", fontSize: "14px", marginBottom: "6px" }}><span>Databases</span><b>8/10</b></div><div style={{ height: "8px", borderRadius: "8px", background: "#DDE3DF" }}><div style={{ height: "8px", borderRadius: "8px", background: "#0F3D2E", width: v.w1 }}></div></div></div>
<div><div style={{ display: "flex", justifyContent: "space-between", fontSize: "14px", marginBottom: "6px" }}><span>APIs</span><b>7/10</b></div><div style={{ height: "8px", borderRadius: "8px", background: "#DDE3DF" }}><div style={{ height: "8px", borderRadius: "8px", background: "#0F3D2E", width: v.w2 }}></div></div></div>
<div><div style={{ display: "flex", justifyContent: "space-between", fontSize: "14px", marginBottom: "6px" }}><span>System design</span><b>5/10</b></div><div style={{ height: "8px", borderRadius: "8px", background: "#DDE3DF" }}><div style={{ height: "8px", borderRadius: "8px", background: "#0F3D2E", width: v.w3 }}></div></div></div>
<div style={{ background: "#F2F5F3", borderRadius: "10px", padding: "12px 14px", fontSize: "14px" }}><b>Practise next:</b>{" system design trade-offs"}</div>
</div>
</>)}
</div>
</div>
</section>
<section id="rounds" style={{ background: "#F2F5F3" }}>
<div style={{ maxWidth: "1120px", margin: "0 auto", padding: "88px 24px" }}>
<h2 className="reveal" style={{ margin: "0 0 12px", fontSize: "40px", letterSpacing: "-0.02em", lineHeight: "1.15" }}>Pick your round</h2>
<p style={{ margin: "0 0 40px", fontSize: "18px", color: "#55605A", maxWidth: "620px" }}>Four kinds of interview, with three interviewer styles and an optional timer.</p>
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
<div className="reveal" style={{ display: "flex" }}><div className="card" style={{ flex: "1", background: "#FFFFFF", border: "1px solid #DDE3DF", borderRadius: "16px", padding: "24px" }}><svg viewBox="0 0 240 130" role="img" aria-label="Code on a screen" style={{ width: "100%", height: "auto", display: "block", marginBottom: "16px", borderRadius: "12px", background: "#0F3D2E" }}><rect x="20" y="18" width="200" height="94" rx="10" fill="#0B0F0D"></rect><circle cx="34" cy="32" r="3" fill="#6FE0A6"></circle><circle cx="45" cy="32" r="3" fill="#C5D6CD"></circle><text x="32" y="56" fill="#6FE0A6" fontFamily="monospace" fontSize="10">{"function find(id) {"}</text><text x="44" y="72" fill="#FFFFFF" fontFamily="monospace" fontSize="10">return index.get(id);</text><text x="32" y="88" fill="#6FE0A6" fontFamily="monospace" fontSize="10">{"}"}</text><rect x="32" y="97" width="90" height="5" rx="2" fill="#6FE0A6"><animate attributeName="width" values="10;150;10" dur="3s" repeatCount="indefinite"></animate></rect></svg><div style={{ fontSize: "13px", fontWeight: "700", color: "#0F3D2E", marginBottom: "10px" }}>For developer roles</div><h3 style={{ margin: "0 0 8px", fontSize: "19px" }}>Technical</h3><p style={{ margin: "0", color: "#55605A" }}>Concepts, debugging and how you would build things.</p></div></div>
<div className="reveal" style={{ display: "flex" }}><div className="card" style={{ flex: "1", background: "#FFFFFF", border: "1px solid #DDE3DF", borderRadius: "16px", padding: "24px" }}><svg viewBox="0 0 240 130" role="img" aria-label="A conversation" style={{ width: "100%", height: "auto", display: "block", marginBottom: "16px", borderRadius: "12px", background: "#0F3D2E" }}><rect x="20" y="22" width="130" height="38" rx="14" fill="#FFFFFF"></rect><text x="34" y="45" fontSize="11" fill="#0B0F0D">Tell me about you</text><rect x="90" y="72" width="130" height="38" rx="14" fill="#6FE0A6"></rect><circle cx="135" cy="91" r="4" fill="#0B0F0D"><animate attributeName="opacity" values="1;.2;1" dur="1.2s" repeatCount="indefinite"></animate></circle><circle cx="155" cy="91" r="4" fill="#0B0F0D"><animate attributeName="opacity" values="1;.2;1" dur="1.2s" begin=".2s" repeatCount="indefinite"></animate></circle><circle cx="175" cy="91" r="4" fill="#0B0F0D"><animate attributeName="opacity" values="1;.2;1" dur="1.2s" begin=".4s" repeatCount="indefinite"></animate></circle></svg><div style={{ fontSize: "13px", fontWeight: "700", color: "#0F3D2E", marginBottom: "10px" }}>For every candidate</div><h3 style={{ margin: "0 0 8px", fontSize: "19px" }}>HR and culture</h3><p style={{ margin: "0", color: "#55605A" }}>Tell-me-about-a-time questions and how you structure your story.</p></div></div>
<div className="reveal" style={{ display: "flex" }}><div className="card" style={{ flex: "1", background: "#FFFFFF", border: "1px solid #DDE3DF", borderRadius: "16px", padding: "24px" }}><svg viewBox="0 0 240 130" role="img" aria-label="A system diagram" style={{ width: "100%", height: "auto", display: "block", marginBottom: "16px", borderRadius: "12px", background: "#0F3D2E" }}><path d="M70 65h30M140 65l30-30M140 65l30 30" stroke="#6FE0A6" strokeWidth="2" fill="none" strokeDasharray="6 4"><animate attributeName="stroke-dashoffset" values="20;0" dur="1s" repeatCount="indefinite"></animate></path><rect x="18" y="48" width="52" height="34" rx="8" fill="#FFFFFF"></rect><text x="44" y="69" textAnchor="middle" fontSize="10" fill="#0B0F0D">App</text><rect x="100" y="48" width="40" height="34" rx="8" fill="#6FE0A6"></rect><text x="120" y="69" textAnchor="middle" fontSize="10" fill="#0B0F0D">API</text><rect x="170" y="18" width="52" height="34" rx="8" fill="#FFFFFF"></rect><text x="196" y="39" textAnchor="middle" fontSize="10" fill="#0B0F0D">Cache</text><rect x="170" y="78" width="52" height="34" rx="8" fill="#FFFFFF"></rect><text x="196" y="99" textAnchor="middle" fontSize="10" fill="#0B0F0D">Database</text></svg><div style={{ fontSize: "13px", fontWeight: "700", color: "#0F3D2E", marginBottom: "10px" }}>For senior rounds</div><h3 style={{ margin: "0 0 8px", fontSize: "19px" }}>System design</h3><p style={{ margin: "0", color: "#55605A" }}>APIs, data stores, scale and trade-offs, explained out loud.</p></div></div>
<div className="reveal" style={{ display: "flex" }}><div className="card" style={{ flex: "1", background: "#FFFFFF", border: "1px solid #DDE3DF", borderRadius: "16px", padding: "24px" }}><svg viewBox="0 0 240 130" role="img" aria-label="Code being reviewed" style={{ width: "100%", height: "auto", display: "block", marginBottom: "16px", borderRadius: "12px", background: "#0F3D2E" }}><rect x="20" y="18" width="200" height="94" rx="10" fill="#FFFFFF"></rect><text x="34" y="42" fill="#0B0F0D" fontFamily="monospace" fontSize="10">twoSum([2,7,11], 9)</text><path d="M34 54h150M34 66h110" stroke="#DDE3DF" strokeWidth="5" strokeLinecap="round"></path><rect x="34" y="78" width="122" height="22" rx="11" fill="#0F3D2E"></rect><text x="95" y="93" textAnchor="middle" fontSize="10" fill="#FFFFFF">AI code review</text><circle cx="190" cy="89" r="11" fill="#6FE0A6"><animate attributeName="r" values="9;12;9" dur="1.6s" repeatCount="indefinite"></animate></circle><path d="M185 89l4 4 7-8" stroke="#0B0F0D" strokeWidth="2" fill="none"></path></svg><div style={{ fontSize: "13px", fontWeight: "700", color: "#0F3D2E", marginBottom: "10px" }}>For coding tests</div><h3 style={{ margin: "0 0 8px", fontSize: "19px" }}>Coding</h3><p style={{ margin: "0", color: "#55605A" }}>Write code in the editor. The AI reviews your logic and edge cases without running it.</p></div></div>
</div>
</div>
</section>
<section style={{ maxWidth: "1120px", margin: "0 auto", padding: "88px 24px" }}>
<h2 className="reveal" style={{ margin: "0 0 12px", fontSize: "40px", letterSpacing: "-0.02em", lineHeight: "1.15" }}>What students use it for</h2>
<p style={{ margin: "0 0 40px", fontSize: "18px", color: "#55605A", maxWidth: "620px" }}>Start from the problem you have this week.</p>
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "16px" }}>
<div className="reveal" style={{ display: "flex" }}><div className="card" style={{ flex: "1", background: "#FFFFFF", border: "1px solid #DDE3DF", borderRadius: "16px", padding: "24px" }}><div style={{ width: "52px", height: "52px", borderRadius: "14px", background: "#0F3D2E", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "16px" }}><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="16" rx="2"></rect><path d="M4 10h16M8 3v4M16 3v4"></path></svg></div><h3 style={{ margin: "0 0 8px", fontSize: "19px" }}>Placement drive next week</h3><p style={{ margin: "0", color: "#55605A" }}>Run a technical and an HR round, then fix the weak answers.</p></div></div>
<div className="reveal" style={{ display: "flex" }}><div className="card" style={{ flex: "1", background: "#FFFFFF", border: "1px solid #DDE3DF", borderRadius: "16px", padding: "24px" }}><div style={{ width: "52px", height: "52px", borderRadius: "14px", background: "#0F3D2E", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "16px" }}><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6-4.5-4.2 6.1-.8z"></path></svg></div><h3 style={{ margin: "0 0 8px", fontSize: "19px" }}>First ever interview</h3><p style={{ margin: "0", color: "#55605A" }}>Practise with no one watching until your answers come out clearly.</p></div></div>
<div className="reveal" style={{ display: "flex" }}><div className="card" style={{ flex: "1", background: "#FFFFFF", border: "1px solid #DDE3DF", borderRadius: "16px", padding: "24px" }}><div style={{ width: "52px", height: "52px", borderRadius: "14px", background: "#0F3D2E", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "16px" }}><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"></path><path d="M14 3v4h4M9 12h6M9 16h6"></path></svg></div><h3 style={{ margin: "0 0 8px", fontSize: "19px" }}>Defending your resume</h3><p style={{ margin: "0", color: "#55605A" }}>Get questioned on your own projects, the way a panel does it.</p></div></div>
<div className="reveal" style={{ display: "flex" }}><div className="card" style={{ flex: "1", background: "#FFFFFF", border: "1px solid #DDE3DF", borderRadius: "16px", padding: "24px" }}><div style={{ width: "52px", height: "52px", borderRadius: "14px", background: "#0F3D2E", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "16px" }}><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8"></circle><path d="M12 9v4l3 2M9 2h6"></path></svg></div><h3 style={{ margin: "0 0 8px", fontSize: "19px" }}>Freezing under pressure</h3><p style={{ margin: "0", color: "#55605A" }}>Use the 2 minute or 30 second timer and learn to answer in time.</p></div></div>
<div className="reveal" style={{ display: "flex" }}><div className="card" style={{ flex: "1", background: "#FFFFFF", border: "1px solid #DDE3DF", borderRadius: "16px", padding: "24px" }}><div style={{ width: "52px", height: "52px", borderRadius: "14px", background: "#0F3D2E", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "16px" }}><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"></path></svg></div><h3 style={{ margin: "0 0 8px", fontSize: "19px" }}>More comfortable in Hindi</h3><p style={{ margin: "0", color: "#55605A" }}>Start in Hindi or Hinglish, then switch to English when ready.</p></div></div>
<div className="reveal" style={{ display: "flex" }}><div className="card" style={{ flex: "1", background: "#FFFFFF", border: "1px solid #DDE3DF", borderRadius: "16px", padding: "24px" }}><div style={{ width: "52px", height: "52px", borderRadius: "14px", background: "#0F3D2E", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "16px" }}><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 17l6-6 4 4 8-8M15 7h6v6"></path></svg></div><h3 style={{ margin: "0 0 8px", fontSize: "19px" }}>Switching to a bigger role</h3><p style={{ margin: "0", color: "#55605A" }}>Rehearse trade-offs and design before a senior round.</p></div></div>
</div>
</section>
<section id="colleges" style={{ background: "#0F3D2E", color: "#FFFFFF" }}>
<div style={{ maxWidth: "1120px", margin: "0 auto", padding: "96px 24px", display: "flex", flexWrap: "wrap", gap: "56px", alignItems: "center" }}>
<div className="reveal" style={{ flex: "1 1 380px", minWidth: "0" }}>
<h2 style={{ margin: "0", fontFamily: "var(--lp-font), sans-serif", fontSize: "46px", lineHeight: "1.1", letterSpacing: "-0.02em" }}>{"Placement cells see who's ready."}</h2>
<p style={{ margin: "18px 0 0", fontSize: "19px", color: "#C5D6CD" }}>Before the companies arrive, not after.</p>
<div style={{ marginTop: "28px", background: "#FFFFFF", color: "#0B0F0D", borderRadius: "18px", padding: "20px", overflowX: "auto" }}><div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}><b>Faculty desk</b><span style={{ fontSize: "12px", color: "#55605A" }}>Sample data</span></div>
<div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 0", borderTop: "1px solid #DDE3DF", fontSize: "14px" }}><b style={{ width: "78px", flex: "none" }}>Student A</b><div style={{ flex: "1", height: "8px", borderRadius: "8px", background: "#DDE3DF" }}><div style={{ width: "84%", height: "8px", borderRadius: "8px", background: "#0F3D2E" }}></div></div><b style={{ width: "28px" }}>8.4</b><span style={{ width: "80px", flex: "none", textAlign: "center", padding: "3px 0", borderRadius: "99px", fontSize: "12px", fontWeight: "700", background: "#E3F4EA", color: "#0F3D2E" }}>Ready</span></div>
<div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 0", borderTop: "1px solid #DDE3DF", fontSize: "14px" }}><b style={{ width: "78px", flex: "none" }}>Student B</b><div style={{ flex: "1", height: "8px", borderRadius: "8px", background: "#DDE3DF" }}><div style={{ width: "71%", height: "8px", borderRadius: "8px", background: "#0F3D2E" }}></div></div><b style={{ width: "28px" }}>7.1</b><span style={{ width: "80px", flex: "none", textAlign: "center", padding: "3px 0", borderRadius: "99px", fontSize: "12px", fontWeight: "700", background: "#E3F4EA", color: "#0F3D2E" }}>Ready</span></div>
<div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 0", borderTop: "1px solid #DDE3DF", fontSize: "14px" }}><b style={{ width: "78px", flex: "none" }}>Student C</b><div style={{ flex: "1", height: "8px", borderRadius: "8px", background: "#DDE3DF" }}><div style={{ width: "58%", height: "8px", borderRadius: "8px", background: "#0F3D2E" }}></div></div><b style={{ width: "28px" }}>5.8</b><span style={{ width: "80px", flex: "none", textAlign: "center", padding: "3px 0", borderRadius: "99px", fontSize: "12px", fontWeight: "700", background: "#F2F5F3", color: "#0B0F0D" }}>Practising</span></div>
<div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 0", borderTop: "1px solid #DDE3DF", fontSize: "14px" }}><b style={{ width: "78px", flex: "none" }}>Student D</b><div style={{ flex: "1", height: "8px", borderRadius: "8px", background: "#DDE3DF" }}><div style={{ width: "39%", height: "8px", borderRadius: "8px", background: "#0F3D2E" }}></div></div><b style={{ width: "28px" }}>3.9</b><span style={{ width: "80px", flex: "none", textAlign: "center", padding: "3px 0", borderRadius: "99px", fontSize: "12px", fontWeight: "700", background: "#0B0F0D", color: "#FFFFFF" }}>Needs help</span></div>
</div>
</div>
<div style={{ flex: "1 1 400px", minWidth: "0", display: "flex", flexDirection: "column", gap: "14px" }}>
<div className="reveal"><div className="card" style={{ background: "#FFFFFF", color: "#0B0F0D", borderRadius: "18px", padding: "20px 24px", borderLeft: "0" }}><b style={{ fontSize: "19px" }}>Placement ready</b><div style={{ color: "#55605A" }}>Students averaging 7 out of 10 or more</div></div></div>
<div className="reveal"><div className="card" style={{ background: "#FFFFFF", color: "#0B0F0D", borderRadius: "18px", padding: "20px 24px" }}><b style={{ fontSize: "19px" }}>Needs help</b><div style={{ color: "#55605A" }}>Low scores, or no recent practice</div></div></div>
<div className="reveal"><div className="card" style={{ background: "#FFFFFF", color: "#0B0F0D", borderRadius: "18px", padding: "20px 24px" }}><b style={{ fontSize: "19px" }}>One-click report</b><div style={{ color: "#55605A" }}>{"Every student's scores, ready for Excel"}</div></div></div>
</div>
</div>
</section>
<section id="scoring" style={{ background: "#F2F5F3" }}>
<div style={{ maxWidth: "1120px", margin: "0 auto", padding: "88px 24px", display: "flex", flexWrap: "wrap", gap: "56px" }}>
<div style={{ flex: "1 1 320px", minWidth: "0" }}>
<h2 className="reveal" style={{ margin: "0 0 12px", fontSize: "40px", letterSpacing: "-0.02em", lineHeight: "1.15" }}>How your answer is scored</h2>
<p style={{ margin: "0 0 40px", fontSize: "18px", color: "#55605A", maxWidth: "620px" }}>{"An AI model checks whether you understood the idea. Grammar and exact wording don't cost you marks."}</p>
</div>
<div style={{ flex: "1 1 460px", minWidth: "0", display: "flex", flexDirection: "column", gap: "10px" }}>
<div className="reveal" style={{ background: "#FFFFFF", borderRadius: "12px", padding: "14px 18px" }}><div style={{ display: "flex", gap: "16px" }}><b style={{ width: "48px", flex: "none" }}>9–10</b><span style={{ color: "#55605A" }}>Right, with a reason or an example</span></div><div style={{ marginTop: "8px", height: "6px", borderRadius: "6px", background: "#DDE3DF" }}><div style={{ width: "100%", height: "6px", borderRadius: "6px", background: "#0F3D2E" }}></div></div></div>
<div className="reveal" style={{ background: "#FFFFFF", borderRadius: "12px", padding: "14px 18px" }}><div style={{ display: "flex", gap: "16px" }}><b style={{ width: "48px", flex: "none" }}>8</b><span style={{ color: "#55605A" }}>Main idea clearly right, even if short</span></div><div style={{ marginTop: "8px", height: "6px", borderRadius: "6px", background: "#DDE3DF" }}><div style={{ width: "80%", height: "6px", borderRadius: "6px", background: "#0F3D2E" }}></div></div></div>
<div className="reveal" style={{ background: "#FFFFFF", borderRadius: "12px", padding: "14px 18px" }}><div style={{ display: "flex", gap: "16px" }}><b style={{ width: "48px", flex: "none" }}>6–7</b><span style={{ color: "#55605A" }}>Mostly right, something important missing</span></div><div style={{ marginTop: "8px", height: "6px", borderRadius: "6px", background: "#DDE3DF" }}><div style={{ width: "68%", height: "6px", borderRadius: "6px", background: "#0F3D2E" }}></div></div></div>
<div className="reveal" style={{ background: "#FFFFFF", borderRadius: "12px", padding: "14px 18px" }}><div style={{ display: "flex", gap: "16px" }}><b style={{ width: "48px", flex: "none" }}>4–5</b><span style={{ color: "#55605A" }}>Only partly there</span></div><div style={{ marginTop: "8px", height: "6px", borderRadius: "6px", background: "#DDE3DF" }}><div style={{ width: "48%", height: "6px", borderRadius: "6px", background: "#0F3D2E" }}></div></div></div>
<div className="reveal" style={{ background: "#FFFFFF", borderRadius: "12px", padding: "14px 18px" }}><div style={{ display: "flex", gap: "16px" }}><b style={{ width: "48px", flex: "none" }}>2–3</b><span style={{ color: "#55605A" }}>Mostly wrong or off topic</span></div><div style={{ marginTop: "8px", height: "6px", borderRadius: "6px", background: "#DDE3DF" }}><div style={{ width: "28%", height: "6px", borderRadius: "6px", background: "#0F3D2E" }}></div></div></div>
<div className="reveal" style={{ background: "#FFFFFF", borderRadius: "12px", padding: "14px 18px" }}><div style={{ display: "flex", gap: "16px" }}><b style={{ width: "48px", flex: "none" }}>0–1</b><span style={{ color: "#55605A" }}>No attempt yet</span></div><div style={{ marginTop: "8px", height: "6px", borderRadius: "6px", background: "#DDE3DF" }}><div style={{ width: "10%", height: "6px", borderRadius: "6px", background: "#0F3D2E" }}></div></div></div>
</div>
</div>
</section>
<section id="compare" style={{ maxWidth: "1120px", margin: "0 auto", padding: "88px 24px" }}>
<h2 className="reveal" style={{ margin: "0 0 12px", fontSize: "40px", letterSpacing: "-0.02em", lineHeight: "1.15" }}>How we compare</h2>
<p style={{ margin: "0 0 40px", fontSize: "18px", color: "#55605A", maxWidth: "620px" }}>Voice interviews, coding practice and a college dashboard in one place.</p>
<div style={{ overflowX: "auto" }}>
<table className="t" style={{ width: "100%", minWidth: "860px", fontSize: "15px", textAlign: "left" }}>
<thead><tr>
<th scope="col" style={{ width: "22%", textAlign: "left", padding: "14px", borderBottom: "2px solid #0B0F0D" }}>What you get</th>
<th scope="col" style={{ width: "13%", textAlign: "left", padding: "14px", borderBottom: "2px solid #0B0F0D", background: "#0F3D2E", color: "#FFFFFF" }}>NEXUS.AI</th>
<th scope="col" style={{ width: "13%", textAlign: "left", padding: "14px", borderBottom: "2px solid #0B0F0D" }}>AMA Interview</th>
<th scope="col" style={{ width: "13%", textAlign: "left", padding: "14px", borderBottom: "2px solid #0B0F0D" }}>Huru</th>
<th scope="col" style={{ width: "13%", textAlign: "left", padding: "14px", borderBottom: "2px solid #0B0F0D" }}>Final Round AI</th>
<th scope="col" style={{ width: "13%", textAlign: "left", padding: "14px", borderBottom: "2px solid #0B0F0D" }}>TalkDrill</th>
<th scope="col" style={{ width: "13%", textAlign: "left", padding: "14px", borderBottom: "2px solid #0B0F0D" }}>Apna</th>
</tr></thead>
<tbody>
<tr><th scope="row" style={{ textAlign: "left", padding: "14px", borderBottom: "1px solid #DDE3DF" }}>AI mock interview</th><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", background: "#EAF1ED", fontWeight: "700" }}>Yes</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>Yes</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>Yes</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>Yes</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>Yes</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>Yes</td></tr>
<tr><th scope="row" style={{ textAlign: "left", padding: "14px", borderBottom: "1px solid #DDE3DF" }}>Score and feedback</th><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", background: "#EAF1ED", fontWeight: "700" }}>Yes</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>Yes</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>Yes</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>Yes</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>Yes</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>Yes</td></tr>
<tr><th scope="row" style={{ textAlign: "left", padding: "14px", borderBottom: "1px solid #DDE3DF" }}>Hindi and Hinglish</th><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", background: "#EAF1ED", fontWeight: "700" }}>Yes</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>—</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>—</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>Not clear</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>Partly</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>Yes</td></tr>
<tr><th scope="row" style={{ textAlign: "left", padding: "14px", borderBottom: "1px solid #DDE3DF" }}>Questions from resume or job post</th><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", background: "#EAF1ED", fontWeight: "700" }}>Yes</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>—</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>Yes</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>Yes</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>Yes</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>Yes</td></tr>
<tr><th scope="row" style={{ textAlign: "left", padding: "14px", borderBottom: "1px solid #DDE3DF" }}>Coding round</th><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", background: "#EAF1ED", fontWeight: "700" }}>Yes</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>—</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>—</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>Yes</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>—</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>—</td></tr>
<tr><th scope="row" style={{ textAlign: "left", padding: "14px", borderBottom: "1px solid #DDE3DF" }}>College faculty dashboard</th><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", background: "#EAF1ED", fontWeight: "700" }}>Yes</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>—</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>Paid</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>—</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>Paid</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>—</td></tr>
<tr><th scope="row" style={{ textAlign: "left", padding: "14px", borderBottom: "1px solid #DDE3DF" }}>Price to practise</th><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", background: "#EAF1ED", fontWeight: "700" }}>Free to start</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>Free to try</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>Free</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>$25+ / month</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>On request</td><td style={{ padding: "14px", borderBottom: "1px solid #DDE3DF", color: "#55605A" }}>—</td></tr>
</tbody>
</table>
</div>
<p style={{ margin: "14px 0 0", fontSize: "13px", color: "#55605A" }}>— means we did not see it mentioned on the page we checked. Based on public web pages, December 2026. Apna is based on a June 2025 news article.</p>
</section>
<section id="faq" style={{ maxWidth: "760px", margin: "0 auto", padding: "96px 24px" }}>
<h2 className="reveal" style={{ margin: "0 0 28px", fontFamily: "var(--lp-font), sans-serif", fontSize: "46px", letterSpacing: "-0.02em" }}>Quick questions</h2>
<div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
<details className="reveal" style={{ background: "#F2F5F3", borderRadius: "12px", padding: "20px 24px" }} open><summary style={{ cursor: "pointer", fontWeight: "700", fontSize: "18px", minHeight: "28px" }}>Who scores my answers?</summary><p style={{ margin: "10px 0 0", color: "#55605A" }}>An AI model, on a fixed 10-point scale. It checks that you understood the idea, not how fancy your English is.</p></details>
<details className="reveal" style={{ background: "#F2F5F3", borderRadius: "12px", padding: "20px 24px" }}><summary style={{ cursor: "pointer", fontWeight: "700", fontSize: "18px", minHeight: "28px" }}>Do I need a microphone?</summary><p style={{ margin: "10px 0 0", color: "#55605A" }}>No, you can type. Voice works best in Chrome or Edge.</p></details>
<details className="reveal" style={{ background: "#F2F5F3", borderRadius: "12px", padding: "20px 24px" }}><summary style={{ cursor: "pointer", fontWeight: "700", fontSize: "18px", minHeight: "28px" }}>Is it free?</summary><p style={{ margin: "10px 0 0", color: "#55605A" }}>A new account gets free interviews, with no card needed.</p></details>
<details className="reveal" style={{ background: "#F2F5F3", borderRadius: "12px", padding: "20px 24px" }}><summary style={{ cursor: "pointer", fontWeight: "700", fontSize: "18px", minHeight: "28px" }}>Which rounds can I practise?</summary><p style={{ margin: "10px 0 0", color: "#55605A" }}>Technical, HR and culture, system design, and coding.</p></details>
<details className="reveal" style={{ background: "#F2F5F3", borderRadius: "12px", padding: "20px 24px" }}><summary style={{ cursor: "pointer", fontWeight: "700", fontSize: "18px", minHeight: "28px" }}>Does it use my resume?</summary><p style={{ margin: "10px 0 0", color: "#55605A" }}>Yes. Upload a PDF and Jojo asks about your actual projects and experience.</p></details>
<details className="reveal" style={{ background: "#F2F5F3", borderRadius: "12px", padding: "20px 24px" }}><summary style={{ cursor: "pointer", fontWeight: "700", fontSize: "18px", minHeight: "28px" }}>Which languages can I use?</summary><p style={{ margin: "10px 0 0", color: "#55605A" }}>English, Hindi and Hinglish.</p></details>
<details className="reveal" style={{ background: "#F2F5F3", borderRadius: "12px", padding: "20px 24px" }}><summary style={{ cursor: "pointer", fontWeight: "700", fontSize: "18px", minHeight: "28px" }}>How is it different from ChatGPT?</summary><p style={{ margin: "10px 0 0", color: "#55605A" }}>ChatGPT answers your questions. Here you get a full interview: a chosen round, a timer, follow-ups and a score.</p></details>
<details className="reveal" style={{ background: "#F2F5F3", borderRadius: "12px", padding: "20px 24px" }}><summary style={{ cursor: "pointer", fontWeight: "700", fontSize: "18px", minHeight: "28px" }}>Is my interview saved?</summary><p style={{ margin: "10px 0 0", color: "#55605A" }}>Yes, to your account. You can review or delete it in History.</p></details>
</div>
</section>
<section style={{ background: "#0B0F0D", color: "#FFFFFF", textAlign: "center", padding: "84px 24px" }}>
<h2 className="reveal" style={{ margin: "0 0 30px", fontFamily: "var(--lp-font), sans-serif", fontSize: "clamp(36px, 5vw, 58px)", lineHeight: "1.1", letterSpacing: "-0.02em" }}>Your next interview can go better.</h2>
<button type="button" onClick={() => start()} className="btn" style={{ display: "inline-block", background: "#FFFFFF", color: "#0B0F0D", padding: "18px 34px", borderRadius: "99px", fontWeight: "700", fontSize: "18px", border: "none", cursor: "pointer", fontFamily: "inherit" }}>Start a free interview</button>
</section>
{footer}
</div>
    </>
  );
}
