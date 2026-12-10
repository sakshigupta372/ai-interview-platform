"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform, useReducedMotion } from "framer-motion";
import { SignInButton, UserButton } from "@clerk/nextjs";
import { Mic, Code2, Network, GraduationCap, Briefcase, Building2, RefreshCw, MessageSquare, Sparkles, Play, Volume2, X, Rocket, FileText, Languages, Timer, TrendingUp, Users } from "lucide-react";
import { Manrope, DM_Sans } from "next/font/google";
import "@/app/landing.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", weight: ["500", "600", "700", "800"] });
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans" });

function useLandingMotion() {
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nodes = root.querySelectorAll(".rv");

    if (reduce) {
      nodes.forEach((el) => el.classList.add("is-in"));
      return;
    }

    root.classList.add("js-motion");

    const reveal = (el) => {
      if (el.classList.contains("is-in")) return;
      el.classList.add("is-in");
    };

    const revealPassed = () => {
      const line = window.innerHeight * 0.9;
      nodes.forEach((el) => {
        if (el.getBoundingClientRect().top < line) reveal(el);
      });
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          reveal(entry.target);
          io.unobserve(entry.target);
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -8% 0px" }
    );
    nodes.forEach((el) => io.observe(el));

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY || 0;
        const max = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
        root.style.setProperty("--scroll", `${(y / max) * 100}%`);
        root.style.setProperty("--par", String(Math.min(y, 720)));
        root.classList.toggle("is-scrolled", y > 16);
        revealPassed();
        ticking = false;
      });
    };
    onScroll();
    const kick = window.setTimeout(revealPassed, 80);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("hashchange", revealPassed);

    return () => {
      io.disconnect();
      window.clearTimeout(kick);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("hashchange", revealPassed);
    };
  }, []);

  return rootRef;
}

// Counts from 0 to `end` once on mount; respects reduced-motion.
function useCountUp(end, { duration = 1100, delay = 0 } = {}) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVal(end);
      return;
    }
    let raf = 0;
    let t0 = 0;
    const tick = (now) => {
      if (!t0) t0 = now;
      const p = Math.min((now - t0) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(end * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    const id = window.setTimeout(() => { raf = requestAnimationFrame(tick); }, delay);
    return () => { window.clearTimeout(id); cancelAnimationFrame(raf); };
  }, [end, duration, delay]);
  return val;
}

function CountUp({ end, duration, delay }) {
  return <>{useCountUp(end, { duration, delay })}</>;
}

// Splits a string into words that sharpen from a blur one after another (CSS-driven).
// Spaces are emitted as sibling text nodes so inline-block words don't run together.
function BlurWords({ text, start = 0 }) {
  const words = text.split(" ");
  return words.flatMap((w, i) => [
    <span key={`${w}-${i}`} className="w" style={{ "--i": i + start }}>{w}</span>,
    " ",
  ]);
}

// Scripted, no-login sample interview. Pure frontend — no API key, no server call.
function DemoModal({ onClose, onStart }) {
  const [step, setStep] = useState(0); // 0 question · 1 answering · 2 scored
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStep(2);
      return;
    }
    setStep(0);
    const t1 = window.setTimeout(() => setStep(1), 1500);
    const t2 = window.setTimeout(() => setStep(2), 3900);
    return () => { window.clearTimeout(t1); window.clearTimeout(t2); };
  }, [run]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="demo-overlay" role="dialog" aria-modal="true" aria-label="Sample mock interview" onClick={onClose}>
      <div className="demo-card" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="demo-x" onClick={onClose} aria-label="Close sample"><X size={16} /></button>
        <span className="demo-tag">Sample · scripted, not a live call</span>

        <div className="card">
          <div className="c-head">
            <span className="live"><i></i>Voice · Live</span>
            <span className="mono c-sub">Q1 / 5</span>
          </div>
          <p className="c-title" style={{ marginTop: 8 }}>Technical · Frontend</p>
          <p className="q">“How would you keep a product page fast when the catalog has a million SKUs?”</p>
          <span className="demo-listen"><Volume2 size={13} /> The interviewer asks this out loud</span>
        </div>

        {step >= 1 && (
          <div className="card demo-reveal">
            <div className="c-head">
              <span className="c-title">Your answer</span>
              {step === 1 && <span className="mono c-sub">00:14</span>}
            </div>
            {step === 1 ? (
              <div className="wave" style={{ marginTop: 10 }}>
                <span style={{ height: "40%" }}></span>
                <span style={{ height: "75%", animationDelay: ".1s" }}></span>
                <span style={{ height: "55%", animationDelay: ".2s" }}></span>
                <span style={{ height: "95%", animationDelay: ".3s" }}></span>
                <span style={{ height: "60%", animationDelay: ".4s" }}></span>
                <span style={{ height: "80%", animationDelay: ".5s" }}></span>
              </div>
            ) : (
              <p className="q" style={{ margin: "8px 0 0" }}>“Virtualise the list so only visible rows render, paginate on the server, cache the hot queries, and lazy-load images below the fold.”</p>
            )}
          </div>
        )}

        {step >= 2 && (
          <div className="card demo-reveal">
            <p className="c-title">Scored</p>
            <div className="bars">
              <div className="bar-row"><span>Problem solving</span><div className="track"><span style={{ width: "81%" }}></span></div><b>81</b></div>
              <div className="bar-row"><span>Communication</span><div className="track"><span style={{ width: "76%", animationDelay: ".15s" }}></span></div><b>76</b></div>
              <div className="bar-row warn"><span>System design</span><div className="track"><span style={{ width: "54%", animationDelay: ".3s" }}></span></div><b>54</b></div>
            </div>
            <p className="demo-note">Strong on virtualisation and caching. Next time, mention a CDN and prefetching the next page — that’s the gap your next drill targets.</p>
          </div>
        )}

        <div className="demo-cta">
          <button type="button" className="btn btn-p" onClick={onStart}>
            Start your own — free
            <Arrow />
          </button>
          {step >= 2 && (
            <button type="button" className="btn btn-g" onClick={() => setRun((r) => r + 1)}>Replay</button>
          )}
        </div>
      </div>
    </div>
  );
}

const NAV_LINKS = [
  ["#how", "How it works"],
  ["#practice", "Practice"],
  ["#usecases", "Use cases"],
  ["#audience", "Who it's for"],
  ["#faq", "FAQ"],
];

const STEPS = [
  ["01", "Practice", "Sit a mock interview for the role you want — technical, HR, system design, or coding."],
  ["02", "Understand", "Every answer is scored with notes on what landed and what to fix."],
  ["03", "Improve", "Drill the gaps the session found instead of starting from zero."],
  ["04", "Get ready", "Walk into the real round knowing the bar, not guessing it."],
];

const ROUNDS = [
  ["Technical", "Technical interview practice", "DSA, debugging, and follow-ups that adapt to what you just said — closer to a real interviewer than a question bank."],
  ["HR & Culture", "HR and behavioural interview practice", "Tell-me-about-a-time questions with STAR structure, pacing, and culture-fit follow-ups used in campus and product-company rounds."],
  ["System Design", "System design interview practice", "Capacity, APIs, data stores, and trade-offs. Practice explaining the design out loud, not only drawing boxes."],
  ["Coding Round", "Coding interview practice", "Write your solution in a live editor. The AI reviews your logic, edge cases, and complexity. It does not run the code."],
];

const USE_CASES = [
  [GraduationCap, "Campus placement next week", "Run a technical and an HR round back to back, then fix the weak answers before the company arrives.", "Technical"],
  [Rocket, "First internship or job", "Never sat an interview? Practise with no one watching until your answers come out clearly.", "HR & Culture"],
  [FileText, "Defend your resume", "Upload your PDF and get asked about your own projects, the way a real panel does it.", "Technical"],
  [TrendingUp, "Switching to a bigger role", "Rehearse trade-offs, scale, and API design out loud before a senior round.", "System Design"],
  [Code2, "Coding round practice", "Solve in the editor, explain your approach, and hear which edge cases you missed.", "Coding Round"],
  [Timer, "Freezing under pressure", "Turn on the 2-minute or 30-second timer and learn to answer before the clock ends.", "Technical"],
  [Languages, "More comfortable in Hindi", "Practise in Hindi or Hinglish first, then switch to English when you feel ready.", "HR & Culture"],
  [Briefcase, "Applying to a specific job", "Paste the job description and the questions follow what that posting asks for.", "Technical"],
  [Users, "Running a placement cell", "Students practise on their own and faculty see their scores in one desk.", null],
];

const TICKER = ["Frontend Developer", "Backend Developer", "Data Analyst", "Full Stack Developer", "DevOps Engineer", "Product Manager", "Machine Learning Engineer", "QA Engineer", "Android Developer", "HR round"];

const AUDIENCE = [
  ["Students in placement season", "Use NEXUS.AI as a mock interview lab before company drives. Practise DSA, HR, and coding rounds on your own time, then walk into the real slot with a baseline — not a first attempt."],
  ["Professionals switching roles", "Rehearse senior frontend, backend, or system-design interviews without booking a peer. Company-style tone and scored feedback show whether you are actually interview-ready."],
  ["Colleges and placement cells", "Give a cohort a shared practice loop: same round types, measurable scores, and a mentor that remembers each student’s sessions. Useful as a lab, not only as a website."],
];

const WHYS = [
  ["Company-style questions", "Pick Google, Amazon, a startup, or a general round. The interviewer persona and the bar shift with the company instead of staying generic."],
  ["Feedback you can use", "Each answer is scored with what to keep and what to fix. The next session can drill the weak spot instead of repeating the same mix."],
  ["A mentor that remembers", "Your Mentor page turns past interviews into a roadmap, so you know what to revise before the next one."],
];

const SIM_SKILLS = [
  ["Communication", 68, "+6%"],
  ["Domain knowledge depth", 76, "+5%"],
  ["Clarity", 82, "+8%"],
  ["Structure", 73, "+9%"],
];

const COMPARE = [
  ["Spoken interview, out loud", ["yes", "Voice in & out"], ["mid", "Text only"], ["yes", "With a person"]],
  ["Structured rounds", ["yes", "Yes"], ["mid", "If prompted"], ["mid", "One format"]],
  ["Scored feedback + fixes", ["yes", "Every answer"], ["mid", "No rubric"], ["mid", "Peer opinion"]],
  ["Live coding editor", ["yes", "Yes, AI reviewed"], ["no", "No"], ["mid", "Sometimes"]],
  ["Resume-based questions", ["yes", "Upload a PDF"], ["mid", "Paste it in"], ["mid", "Varies"]],
  ["Free to start", ["yes", "Free interviews"], ["yes", "Yes"], ["mid", "Often limited"]],
];

const FAQS = [
  ["What is an AI mock interview?", "An AI mock interview is a practice session with an interviewer that asks follow-ups, keeps time, and scores your answers. NEXUS.AI runs technical, HR, system design, and coding rounds so you can rehearse before a real placement or job interview."],
  ["How is NEXUS.AI different from ChatGPT?", "ChatGPT will answer if you paste a question. NEXUS.AI runs a structured interview: a chosen round, company tone, a timer, scored feedback, and an optional coding editor. You practise the loop you will face, not a chat."],
  ["Which interview rounds can I practise?", "Technical (DSA and debugging), HR and culture (behavioural / STAR), system design, and a coding round where the AI reviews your code. Pick a round on this page and setup opens with it selected."],
  ["Does it use my resume?", "Yes. Upload your resume as a PDF on the setup screen and the interviewer tailors questions to your actual projects and experience — and can probe the claims on it, the way a real panel does, instead of asking only generic questions."],
  ["Do I need an API key?", "No. Sign in and start. New accounts get free interviews, with nothing to paste."],
  ["Is NEXUS.AI free?", "New accounts get free interviews. No card is needed."],
  ["Do I need a microphone?", "No. You can speak your answers or type them."],
  ["Which languages can I practise in?", "English, Hindi, and Hinglish."],
  ["Can colleges use this for placements?", "Yes. Students practise mock interviews and get scores, and faculty get a desk showing how their students are doing."],
  ["Does it work for DSA and system design?", "Yes. Technical rounds cover data structures, algorithms, and debugging with follow-ups. System design rounds ask you to reason about scale, APIs, and trade-offs out loud."],
  ["Is my interview stored?", "Yes. Your answers are saved to your account so you can review or delete them in History."],
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "NEXUS.AI",
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web",
      offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
      description: "AI mock interview practice for placements — technical, HR, system design, and coding rounds with scored feedback.",
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQS.map(([q, a]) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    },
  ],
};

function LogoMark({ size = 30 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" aria-hidden="true">
      <rect x="1" y="1" width="28" height="28" rx="9" fill="#0E1A3A"></rect>
      <path d="M10 20.5V9.5l10 11V9.5" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round"></path>
      <circle cx="20" cy="9.5" r="2.6" fill="#4A3DF0" stroke="#fff" strokeWidth="1.2"></circle>
    </svg>
  );
}

function Arrow() {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6"></path>
    </svg>
  );
}

function RoundArt({ type }) {
  if (type === "Technical") {
    return (
      <svg className="scene" viewBox="0 0 280 120" aria-hidden="true">
        <rect x="16" y="18" width="248" height="84" rx="14" fill="#ECEBFE" />
        <circle cx="70" cy="60" r="18" fill="#fff" stroke="#4A3DF0" strokeWidth="2" />
        <circle cx="140" cy="38" r="12" fill="#fff" stroke="#4A3DF0" strokeWidth="2" />
        <circle cx="140" cy="82" r="12" fill="#fff" stroke="#4A3DF0" strokeWidth="2" />
        <circle cx="210" cy="60" r="18" fill="#4A3DF0" />
        <path d="M88 60h32M140 50v20M152 38h40M152 82h40" stroke="#4A3DF0" strokeWidth="2" fill="none" />
        <text x="210" y="64" textAnchor="middle" fill="#fff" fontSize="11" fontFamily="ui-monospace,monospace">Q</text>
      </svg>
    );
  }
  if (type === "HR & Culture") {
    return (
      <svg className="scene" viewBox="0 0 280 120" aria-hidden="true">
        <rect x="16" y="18" width="248" height="84" rx="14" fill="#E2F2EE" />
        <rect x="36" y="36" width="110" height="52" rx="16" fill="#fff" stroke="#0B6B60" strokeWidth="1.6" />
        <rect x="134" y="44" width="110" height="48" rx="16" fill="#0B6B60" />
        <text x="91" y="66" textAnchor="middle" fill="#0B6B60" fontSize="11" fontWeight="700">STAR</text>
        <text x="189" y="72" textAnchor="middle" fill="#fff" fontSize="10">Tell me about…</text>
      </svg>
    );
  }
  if (type === "System Design") {
    return (
      <svg className="scene" viewBox="0 0 280 120" aria-hidden="true">
        <rect x="16" y="18" width="248" height="84" rx="14" fill="#FCEEDD" />
        <rect x="32" y="46" width="52" height="28" rx="6" fill="#fff" stroke="#9A4507" strokeWidth="1.5" />
        <rect x="114" y="36" width="52" height="48" rx="6" fill="#fff" stroke="#9A4507" strokeWidth="1.5" />
        <rect x="196" y="30" width="52" height="28" rx="6" fill="#fff" stroke="#9A4507" strokeWidth="1.5" />
        <rect x="196" y="66" width="52" height="28" rx="6" fill="#9A4507" />
        <path d="M84 60h30M166 50h30M222 58v8" stroke="#9A4507" strokeWidth="1.6" fill="none" markerEnd="none" />
        <text x="58" y="64" textAnchor="middle" fill="#9A4507" fontSize="9">Client</text>
        <text x="140" y="64" textAnchor="middle" fill="#9A4507" fontSize="9">API</text>
        <text x="222" y="48" textAnchor="middle" fill="#9A4507" fontSize="9">Cache</text>
        <text x="222" y="84" textAnchor="middle" fill="#fff" fontSize="9">DB</text>
      </svg>
    );
  }
  return (
    <svg className="scene" viewBox="0 0 280 120" aria-hidden="true">
      <rect x="16" y="18" width="248" height="84" rx="14" fill="#EFF0FB" />
      <rect x="36" y="32" width="208" height="56" rx="8" fill="#0E1A3A" />
      <text x="52" y="54" fill="#7CE0C3" fontSize="10" fontFamily="ui-monospace,monospace">AI code review</text>
      <text x="52" y="72" fill="#AEB4FF" fontSize="10" fontFamily="ui-monospace,monospace">check: empty input</text>
      <rect x="168" y="44" width="60" height="8" rx="4" fill="#4A3DF0" />
    </svg>
  );
}

function AudienceArt({ who }) {
  if (who.startsWith("Students")) {
    return (
      <div className="who-art peri">
        <GraduationCap size={28} />
        <svg className="who-bg" viewBox="0 0 160 70" aria-hidden="true">
          <path d="M8 58 L80 18 L152 58" fill="none" stroke="currentColor" strokeWidth="2" />
          <rect x="48" y="40" width="64" height="22" rx="3" fill="currentColor" opacity=".12" />
        </svg>
      </div>
    );
  }
  if (who.startsWith("Professionals")) {
    return (
      <div className="who-art peri">
        <Briefcase size={28} />
        <svg className="who-bg" viewBox="0 0 160 70" aria-hidden="true">
          <rect x="20" y="22" width="120" height="36" rx="6" fill="currentColor" opacity=".1" />
          <path d="M40 40h80" stroke="currentColor" strokeWidth="2" />
        </svg>
      </div>
    );
  }
  return (
    <div className="who-art peri">
      <Building2 size={28} />
      <svg className="who-bg" viewBox="0 0 160 70" aria-hidden="true">
        <rect x="30" y="20" width="28" height="40" rx="2" fill="currentColor" opacity=".12" />
        <rect x="66" y="12" width="28" height="48" rx="2" fill="currentColor" opacity=".18" />
        <rect x="102" y="26" width="28" height="34" rx="2" fill="currentColor" opacity=".12" />
      </svg>
    </div>
  );
}

function RoundIcon({ type }) {
  if (type === "Technical") return <Mic size={16} />;
  if (type === "HR & Culture") return <MessageSquare size={16} />;
  if (type === "System Design") return <Network size={16} />;
  return <Code2 size={16} />;
}

function Mark({ kind, text }) {
  return (
    <span className={`mk mk-${kind}`}>
      <i />
      {text}
    </span>
  );
}

export default function LandingPage({ onStart, userId, isLoaded, resumeOffer, onResume, onDiscardResume }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [dashTab, setDashTab] = useState("simulation");
  const rootRef = useLandingMotion();

  // Scroll-linked parallax for the hero card (ScrollTide-style). Respects reduced-motion.
  const prefersReduced = useReducedMotion();
  const { scrollY } = useScroll();
  const dashY = useTransform(scrollY, [0, 600], [0, -56]);
  const dashStyle = prefersReduced ? undefined : { y: dashY };

  const start = (type) => onStart?.(typeof type === "string" ? type : undefined);

  return (
    <div className={`nx ${manrope.variable} ${dmSans.variable}`} ref={rootRef} style={{ "--indigo": "#4A3DF0" }}>
      <div className="nx-grain" aria-hidden="true" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="scroll-progress" aria-hidden="true" />
      <header className="nav">
        <div className="wrap nav-in">
          <a className="logo" href="#top" aria-label="NEXUS.AI home">
            <LogoMark />
            <span>NEXUS<b>.AI</b></span>
          </a>
          <nav className="nav-links" aria-label="Primary">
            {NAV_LINKS.map(([href, label]) => (
              <a key={href} href={href}>{label}</a>
            ))}
          </nav>
          <div className="nav-cta">
            {isLoaded && !userId && (
              <SignInButton mode="redirect">
                <button type="button" className="login">Log in</button>
              </SignInButton>
            )}
            {isLoaded && userId && (
              <div className="nav-user">
                <button type="button" className="login hide-m" onClick={() => { window.location.href = "/mentor"; }}>Mentor</button>
                <button type="button" className="login hide-m" onClick={() => { window.location.href = "/profile"; }}>History</button>
                <UserButton />
              </div>
            )}
            <button type="button" className="btn btn-p" onClick={() => start()}>
              Start
              <Arrow />
            </button>
            <button className="menu-btn" type="button" aria-label="Open menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)}>
              <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d={menuOpen ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"}></path></svg>
            </button>
          </div>
        </div>
        <div className={menuOpen ? "mobile-drawer open" : "mobile-drawer"}>
          {NAV_LINKS.map(([href, label]) => (
            <a key={href} href={href} onClick={() => setMenuOpen(false)}>{label}</a>
          ))}
          {isLoaded && !userId && (
            <SignInButton mode="redirect">
              <button type="button" onClick={() => setMenuOpen(false)}>Log in</button>
            </SignInButton>
          )}
          {isLoaded && userId && (
            <>
              <button type="button" onClick={() => { setMenuOpen(false); window.location.href = "/mentor"; }}>Mentor</button>
              <button type="button" onClick={() => { setMenuOpen(false); window.location.href = "/profile"; }}>History</button>
            </>
          )}
        </div>
      </header>

      <section className="hero hero-compact" id="top">
        <div className="aurora" aria-hidden="true"><i /><i /><i /><span /></div>
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <p className="hero-badge in d1"><Mic size={13} /> Voice AI mock interviews · Free to start</p>
            <h1 className="disp bw">
              <BlurWords text="AI mock interviews for" />
              <span className="w grad" style={{ "--i": 4 }}>placements.</span>
            </h1>
            <p className="lead in d2">Practice technical, HR, system design, and coding rounds out loud with an AI interviewer. Get scored on every answer — then know what to fix before the real one.</p>
            <div className="ctas in d3">
              <button type="button" className="btn btn-p" onClick={() => start()}>
                Start free — no card needed
                <Arrow />
              </button>
              <a className="btn btn-g" href="#how">How it works</a>
            </div>
            {resumeOffer && (
              <div className="resume-banner in d3">
                <p>You left an interview unfinished{resumeOffer.meta?.interviewType ? ` (${resumeOffer.meta.interviewType})` : ""}.</p>
                <div>
                  <button type="button" className="btn btn-p" onClick={onResume}>Continue</button>
                  <button type="button" className="btn btn-g" onClick={onDiscardResume}>Start fresh</button>
                </div>
              </div>
            )}
            <button type="button" className="demo-link in d3" onClick={() => setDemoOpen(true)}>
              <span className="tri" aria-hidden="true"><Play size={11} fill="currentColor" /></span>
              Watch a 30-second sample — no login
            </button>
            <ul className="hero-trust in d3" aria-label="Why it's free">
              <li><Sparkles size={13} /> Free to start</li>
              <li><Languages size={13} /> English, Hindi, Hinglish</li>
              <li><span className="chk" aria-hidden="true">✓</span> No card needed</li>
            </ul>
            <ol className="hero-loop in d4" aria-label="How NEXUS.AI works">
              {STEPS.map(([n, label], i) => (
                <li key={n}>
                  <span className="orb">{n}</span>
                  <b>{label}</b>
                  {i < STEPS.length - 1 && <i className="join" aria-hidden="true" />}
                </li>
              ))}
            </ol>
          </div>

          <div className="hero-preview in d2">
            <motion.div className="hero-dash" style={dashStyle}>
              <div className="dash-glow" aria-hidden="true" />
              <div className="dash-toggle" role="tablist" aria-label="Preview the interview or the outcomes">
                <button type="button" role="tab" aria-selected={dashTab === "simulation"} className={dashTab === "simulation" ? "on" : ""} onClick={() => setDashTab("simulation")}>Simulation</button>
                <button type="button" role="tab" aria-selected={dashTab === "outcomes"} className={dashTab === "outcomes" ? "on" : ""} onClick={() => setDashTab("outcomes")}>Outcomes</button>
              </div>

              {dashTab === "simulation" ? (
                <div className="dash-pane">
                  <p className="dash-k">Sample voice interview</p>
                  <h3 className="dash-h">Backend technical round</h3>
                  <p className="dash-sub">Scenario: explain your API design choices and defend your trade-offs.</p>
                  <div className="sim-skills">
                    {SIM_SKILLS.map(([skill, width, delta]) => (
                      <div className="sim-row" key={skill}>
                        <div className="sim-row-top">
                          <span>{skill}</span>
                          <em>{delta}</em>
                        </div>
                        <div className="sim-track"><span style={{ width: `${width}%` }} /></div>
                      </div>
                    ))}
                  </div>
                  <div className="dash-note">Next session: focus on domain depth and structure.</div>
                </div>
              ) : (
                <div className="dash-pane">
                  <p className="dash-k">Sample progress</p>
                  <h3 className="dash-h">Your improvement is visible</h3>
                  <p className="dash-sub">Every answer scored — track your readiness, the gap to close, and the next drill.</p>
                  <div className="dash-stats">
                    <div className="dstat">
                      <span>Readiness</span>
                      <b><CountUp end={81} duration={1200} delay={150} /></b>
                      <em className="up">+12</em>
                    </div>
                    <div className="dstat">
                      <span>Questions</span>
                      <b><CountUp end={5} duration={900} delay={150} /></b>
                      <em>this round</em>
                    </div>
                    <div className="dstat">
                      <span>Weak area</span>
                      <b><CountUp end={1} duration={700} delay={150} /></b>
                      <em className="warn">flagged</em>
                    </div>
                  </div>
                  <div className="dash-note">Full report and session history after every interview — free.</div>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </section>

      <div className="ticker" aria-label="Roles you can practise for">
        <div className="ticker-track">
          {[...TICKER, ...TICKER].map((t, i) => (
            <span key={i} aria-hidden={i >= TICKER.length}>{t}</span>
          ))}
        </div>
      </div>

      <section className="proof-strip" aria-label="What you get">
        <div className="wrap">
          <ul className="proof-row">
            <li><b>4</b><span>real rounds — technical, HR, system design, coding</span></li>
            <li><b>Every answer</b><span>scored, with what to keep and what to fix</span></li>
            <li><b>Remembers you</b><span>each session feeds the next drill</span></li>
            <li><b>₹0</b><span>free interviews for a new account — no paywall</span></li>
          </ul>
        </div>
      </section>

      <section className="lean" id="how">
        <div className="wrap">
          <div className="lean-head rv">
            <p className="eyebrow"><i></i>How it works</p>
            <h2 className="disp h2-sm">A mock interview loop, not a chatbot.</h2>
            <p className="lead">NEXUS.AI runs a timed round, scores each answer, and points you at the next drill. You rehearse the same loop you will face in a placement or job interview.</p>
          </div>
          <ol className="loop rv">
            {STEPS.map(([n, title, body], i) => (
              <li key={n} className="loop-node">
                <span className="loop-orb">{n}</span>
                {i < STEPS.length - 1 && <span className="loop-line" aria-hidden="true" />}
                <h3>{title}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ol>
          <p className="loop-return rv">
            <RefreshCw size={16} />
            Then it loops — each session feeds the next drill instead of starting over.
          </p>
        </div>
      </section>

      <section className="lean lean-tint" id="practice">
        <div className="wrap">
          <div className="lean-head rv">
            <p className="eyebrow"><i></i>Interview rounds</p>
            <h2 className="disp h2-sm">Pick a round and start practising.</h2>
            <p className="lead">Each card opens setup with that interview type already selected.</p>
          </div>
          <div className="type-grid rv">
            {ROUNDS.map(([type, title, body]) => (
              <article key={type} className="type-card">
                <div className={`type-art art-${type === "HR & Culture" ? "hr" : type === "System Design" ? "sys" : type === "Coding Round" ? "code" : "tech"}`} aria-hidden="true">
                  <RoundArt type={type} />
                </div>
                <div className="type-body">
                  <p className="type-k"><RoundIcon type={type} /> {type === "Coding Round" ? "Coding" : type}</p>
                  <h3>{title}</h3>
                  <p>{body}</p>
                  <button type="button" className="type-go" onClick={() => start(type)}>
                    Start this round <Arrow />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lean" id="usecases">
        <div className="wrap">
          <div className="lean-head rv">
            <p className="eyebrow"><i></i>Use cases</p>
            <h2 className="disp h2-sm">What people use it for.</h2>
            <p className="lead">Pick the one that sounds like you and start that round.</p>
          </div>
          <ul className="uc-grid rv">
            {USE_CASES.map(([Icon, title, body, type]) => (
              <li key={title} className="uc-card">
                <span className="uc-icon"><Icon size={20} /></span>
                <h3>{title}</h3>
                <p>{body}</p>
                {type ? (
                  <button type="button" className="type-go" onClick={() => start(type)}>Try this <Arrow /></button>
                ) : (
                  <a className="type-go" href="/admin">Open the faculty desk <Arrow /></a>
                )}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="lean lean-tint" id="audience">
        <div className="wrap">
          <div className="lean-head rv">
            <p className="eyebrow"><i></i>Who it&apos;s for</p>
            <h2 className="disp h2-sm">Built for the people who actually sit interviews.</h2>
          </div>
          <ul className="audience-grid rv">
            {AUDIENCE.map(([title, body]) => (
              <li key={title} className="who-card">
                <AudienceArt who={title} />
                <h3>{title}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="lean lean-tint" id="why">
        <div className="wrap">
          <div className="lean-head rv">
            <p className="eyebrow"><i></i>Why NEXUS</p>
            <h2 className="disp h2-sm">Built to make the next attempt better.</h2>
          </div>
          <ul className="why-flow rv">
            {WHYS.map(([title, body], i) => (
              <li key={title} className="why-step">
                <span className="why-orb"><Sparkles size={16} /></span>
                {i < WHYS.length - 1 && <span className="why-line" aria-hidden="true" />}
                <h3>{title}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="lean" id="compare">
        <div className="wrap">
          <div className="lean-head rv">
            <p className="eyebrow"><i></i>Compare</p>
            <h2 className="disp h2-sm">NEXUS.AI vs ChatGPT vs a peer mock.</h2>
            <p className="lead">A chatbot can talk. A peer can listen. An interview simulator has to run the round.</p>
          </div>
          <div className="compare-wrap rv">
            <table className="compare">
              <caption className="sr-only">Feature comparison of NEXUS.AI, ChatGPT, and peer mock interviews</caption>
              <thead>
                <tr>
                  <th scope="col">What you get</th>
                  <th scope="col">NEXUS.AI</th>
                  <th scope="col">ChatGPT</th>
                  <th scope="col">Peer mock</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map(([feat, a, b, c]) => (
                  <tr key={feat}>
                    <th scope="row">{feat}</th>
                    <td><Mark kind={a[0]} text={a[1]} /></td>
                    <td><Mark kind={b[0]} text={b[1]} /></td>
                    <td><Mark kind={c[0]} text={c[1]} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="lean lean-tint" id="faq">
        <div className="wrap">
          <div className="lean-head rv">
            <p className="eyebrow"><i></i>FAQ</p>
            <h2 className="disp h2-sm">Questions people ask before they start.</h2>
          </div>
          <div className="faq-list rv">
            {FAQS.map(([q, a]) => (
              <details key={q} className="faq-item">
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="cta cta-slim" id="start">
        <div className="wrap">
          <div className="cta-box cta-dark rv">
            <div className="dash-glow" aria-hidden="true" />
            <p className="cta-k">Ready when you are</p>
            <h2 className="disp">Sit your first mock interview tonight.</h2>
            <p className="lead" style={{ margin: "14px auto 0" }}>About 15 minutes, out loud, with scored feedback at the end. Free interviews for a new account, no card needed.</p>
            <div className="ctas" style={{ justifyContent: "center" }}>
              <button type="button" className="btn btn-p" onClick={() => start()}>
                Start free — no card needed
                <Arrow />
              </button>
            </div>
          </div>
        </div>
      </section>

      <footer className="foot foot-slim">
        <div className="wrap">
          <div className="ft-slim">
            <a className="logo" href="#top">
              <svg width="28" height="28" viewBox="0 0 30 30" aria-hidden="true">
                <rect x="1" y="1" width="28" height="28" rx="9" fill="#FFFFFF"></rect>
                <path d="M10 20.5V9.5l10 11V9.5" stroke="#0E1A3A" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round"></path>
                <circle cx="20" cy="9.5" r="2.6" fill="#4A3DF0" stroke="#fff" strokeWidth="1.2"></circle>
              </svg>
              <span>NEXUS<b>.AI</b></span>
            </a>
            <nav aria-label="Footer">
              <a href="#how">How it works</a>
              <a href="#practice">Interview rounds</a>
              <a href="#usecases">Use cases</a>
              <a href="#audience">Who it&apos;s for</a>
              <a href="#compare">Compare</a>
              <a href="#faq">FAQ</a>
              {isLoaded && !userId && (
                <SignInButton mode="redirect">
                  <button type="button" className="login">Log in</button>
                </SignInButton>
              )}
              <button type="button" onClick={() => start()}>Start a mock interview</button>
            </nav>
          </div>
          <div className="ft-bot">
            <span>© 2026 NEXUS.AI</span>
          </div>
        </div>
      </footer>

      {demoOpen && (
        <DemoModal
          onClose={() => setDemoOpen(false)}
          onStart={() => { setDemoOpen(false); start(); }}
        />
      )}
    </div>
  );
}
