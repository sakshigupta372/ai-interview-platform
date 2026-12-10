"use client";

import { SignInButton, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { Logo } from "@/components/AppShell";
import "@/app/landing.css";

const STEPS = [
  ["Pick the job", "Type the role you want. Add the company, the job posting, or your resume."],
  ["Answer out loud", "The interviewer asks five questions and follows up on what you say. You can type too."],
  ["Read your report", "Every answer gets a score, what to fix, and a stronger version."],
];

const ROUNDS = [
  ["Technical", "Technical", "Concepts, debugging, and how you would build it."],
  ["HR & Culture", "HR and culture", "Behaviour questions about teamwork, conflict, and why you."],
  ["System Design", "System design", "Scale, APIs, and trade-offs, explained out loud."],
  ["Coding Round", "Coding", "Write your solution in the editor and get it reviewed."],
];

const SKILLS = [["Clarity", 80], ["Technical depth", 60], ["Examples", 45]];

const FAQS = [
  ["Is it free?", "New accounts get free interviews. There is no card to add and no key to paste."],
  ["Do I need a microphone?", "No. You can speak your answers or type them."],
  ["Does it run my code?", "No. The AI reads your code and reviews it, but does not execute it."],
  ["Which languages can I practise in?", "English, Hindi, and Hinglish."],
  ["Does it use my resume?", "Yes, if you upload it. The questions are then based on your own projects and experience."],
  ["Is my interview saved?", "Yes. Your answers and scores are saved to your account, and you can delete any interview from History."],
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
      description: "AI mock interview practice for placements: technical, HR, system design, and coding rounds with scored feedback.",
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQS.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
    },
  ],
};

export default function LandingPage({ onStart, userId, isLoaded, resumeOffer, onResume, onDiscardResume }) {
  const start = (type) => onStart?.(typeof type === "string" ? type : undefined);

  return (
    <div className="ui lp">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <header className="lp-head">
        <div className="lp-wrap">
          <Logo />
          <nav className="lp-links" aria-label="Primary">
            <a href="#how">How it works</a>
            <a href="#rounds">Rounds</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className="ui-row" style={{ flexWrap: "nowrap" }}>
            {isLoaded && !userId && (
              <SignInButton mode="redirect"><button type="button" className="ui-btn ghost">Log in</button></SignInButton>
            )}
            {isLoaded && userId && (
              <>
                <Link href="/profile">History</Link>
                <UserButton />
              </>
            )}
            <button type="button" className="ui-btn" onClick={() => start()}>Start free</button>
          </div>
        </div>
      </header>

      <main>
        {resumeOffer && (
          <div className="lp-wrap" style={{ paddingTop: 20 }}>
            <div className="ui-card ui-between">
              <p><b>You have an unfinished interview.</b> Pick up where you stopped.</p>
              <div className="ui-row">
                <button type="button" className="ui-btn ghost" onClick={onDiscardResume}>Discard</button>
                <button type="button" className="ui-btn" onClick={onResume}>Resume</button>
              </div>
            </div>
          </div>
        )}

        <section className="lp-wrap lp-hero">
          <div>
            <span className="ui-tag">For campus placements and first jobs</span>
            <h1>Practise your interview out loud. Know what to fix.</h1>
            <p className="lp-lead">An AI interviewer asks real questions, follows up, and scores every answer.</p>
            <button type="button" className="ui-btn" onClick={() => start()}>Start a free interview</button>
            <p className="ui-small ui-muted" style={{ marginTop: 10 }}>Free to start. No card needed.</p>
          </div>
          <div className="ui-card ui-stack" aria-label="Sample interview">
            <span className="ui-small ui-muted">Sample · Backend Developer · Question 2 of 5</span>
            <div className="ui-bubble">How would you speed up a slow database query?</div>
            <div className="ui-bubble me">I would check the query plan first, then add an index on the column we filter by.</div>
            <div className="ui-between">
              <b style={{ fontSize: 28 }}>7/10</b>
              <span className="ui-tag amber">Mention the cost of extra indexes</span>
            </div>
          </div>
        </section>

        <section className="lp-wrap lp-section" id="how">
          <h2>How it works</h2>
          <div className="ui-grid">
            {STEPS.map(([title, body], i) => (
              <div key={title} className="ui-card ui-stack" style={{ gap: 8 }}>
                <span className="lp-num">{i + 1}</span>
                <h3>{title}</h3>
                <p className="ui-muted">{body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="lp-wrap lp-section" id="rounds">
          <h2>Four kinds of rounds</h2>
          <div className="ui-grid">
            {ROUNDS.map(([id, title, body]) => (
              <button key={id} type="button" className="ui-card lp-round" onClick={() => start(id)}>
                <b>{title}</b>
                <span className="ui-muted">{body}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="lp-wrap lp-section">
          <h2>A report you can act on</h2>
          <div className="ui-card ui-stack">
            <span className="ui-small ui-muted">Sample report</span>
            {SKILLS.map(([label, value]) => (
              <div key={label}>
                <div className="ui-between ui-small" style={{ marginBottom: 6 }}><span>{label}</span><b>{value}%</b></div>
                <div className="ui-bar"><span style={{ width: `${value}%` }} /></div>
              </div>
            ))}
            <p className="ui-muted">Next time: give one example from a project you built, with a number in it.</p>
          </div>
        </section>

        <section className="lp-wrap lp-section" id="faq">
          <h2>Questions</h2>
          <div className="ui-stack">
            {FAQS.map(([q, a]) => (
              <details key={q} className="ui-card lp-faq">
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="lp-wrap lp-section">
          <div className="lp-final">
            <h2>Your next interview starts here</h2>
            <button type="button" className="ui-btn" onClick={() => start()}>Start a free interview</button>
          </div>
        </section>
      </main>

      <footer className="lp-foot">
        <div className="lp-wrap ui-between ui-small ui-muted">
          <span>NEXUS.AI · Mock interview practice</span>
          <div className="ui-row" style={{ gap: 18 }}>
            <Link href="/profile">History</Link>
            <Link href="/mentor">Mentor</Link>
            <Link href="/admin">Faculty desk</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
