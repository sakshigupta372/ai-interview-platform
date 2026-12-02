# NEXUS.AI — Landing / UI refresh plan

Goal: close the gaps competitors lead with (voice, free/zero-paywall, honest trust
signals) without a visual-theme change and without the rejected 3D/hologram route.
Keep the current light indigo/periwinkle system and existing CSS tokens.

Scope of THIS pass (landing only — `client/components/LandingPage.js` + `client/app/landing.css`):

- [x] **1. Hero voice signal.** Add a voice badge above the H1 ("Speak your answers —
      the AI listens and asks follow-ups") and label the existing waveform card as a
      live voice answer, so the page sells the spoken interview competitors lead with.
- [x] **2. Free / bring-your-own-key reframe.** Add a chip row under the hero CTAs:
      "Free forever · Your own Gemini key · No card, no credits". Turn the pricing
      contrast (rivals charge $8–$150/mo) into our headline advantage.
- [x] **3. Honest trust strip.** A thin strip of *true* value points (4 real round
      types, scored every answer, remembers past sessions, free). No fabricated user
      counts or testimonials — placeholders only, clearly marked, for real quotes later.
- [x] **4. Sharpen the compare table.** Add rows that reflect the real market
      (voice round, free vs paid, no scheduling) vs ChatGPT / peer mock / paid AI tools.
- [x] **5. Verify** build is clean, page renders on `localhost:3000`, responsive at
      mobile/tablet breakpoints, reduced-motion still fine.

## Deferred
- [x] **Resume-aware** — already works in the engine (`/resume/parse`, resume PDF
      upload on setup, `resumeContext` fed into the interview). Now surfaced on the
      landing: a comparison-table row + an FAQ entry (also feeds SEO JSON-LD).
- [~] **No-login taster — SAFE VERSION BUILT.** Added a "Watch a 30-second sample — no
      login" button in the hero that opens a scripted `DemoModal`: question → voice answer
      → scored feedback → "Start your own — free". Pure frontend, no Clerk, no API key, no
      server call, zero cost/abuse risk. Clearly labelled "Sample · scripted, not a live
      call". Replay + Esc/click-outside close; reduced-motion shows it fully expanded.
      The REAL logged-out BYO-key flow (option b) is still NOT built — it needs server
      auth-middleware changes on `/interview/*` and must never touch the platform key.
      Left for an explicit go-ahead.
- [ ] **Real screenshots/GIF** of a live session to replace SVG mockups — need assets.
- [ ] **Real testimonials / college names / numbers** — won't fabricate; need real ones.

## Next: visual UI redesign
Reference: gethiredwith.ai hero (warm cream + blooms, huge black headline, warm outline
badge, dark outcomes card with toggle + stat tiles).

- [x] **Hero restyled to match the reference** — warm peach/mint blooms, larger heavier
      headline, amber outline mono badge, and a dark "Outcomes" dashboard card (toggle +
      3 stat tiles + note) replacing the two light mock cards. NEXUS indigo kept as brand;
      "placements." stays indigo-gradient (not fully black) — toggle on request.
- [x] **Aesthetic carried into the page** — closing CTA converted to a dark card
      bookend (navy + mint glow, amber mono eyebrow) echoing the hero; comparison table's
      NEXUS column highlighted with an indigo tint. CTA copy unified to "Start free — no
      card needed".
- [x] **Dark card is now an interactive two-tab card** (ref image from user). Toggle
      really switches: **Simulation** (default) = amber "LIVE VOICE INTERVIEW" label,
      "Backend technical round", scenario line, four gradient skill bars (amber→green→cyan)
      with green % deltas, next-session note; **Outcomes** = the readiness/questions/weak-
      area stat tiles with count-up. Toggle buttons are real `role="tab"` controls.
- [x] **Dark-card stats animate** — `useCountUp`/`CountUp` ticks Readiness→81,
      Questions→5, Weak area→1 ~0.3s after the hero card appears; tabular numerals stop
      jitter; reduced-motion shows final values instantly.
- [ ] Optional next: warm up section eyebrows/round-card art to the new palette, or apply
      a grotesk display font if the user supplies it. **No-login taster still awaits the
      gating choice (see Deferred) — not built, it changes auth + shared-key cost.**

## ScrollTide-style animations (adapted, not cloned)
User shared a ScrollTide "tarn" template (Vite/React/TS + Lenis + WebGL) and asked to
reuse its animations. That template can't drop into this Next.js app (different stack),
its assets come from the library's own storage, and its moss-on-boulders mechanic needs
rock textures, so it isn't cloned. Instead the *techniques* are rebuilt as original code
for NEXUS using the already-installed Framer Motion + CSS:
- [x] **Blur-to-sharp word-by-word hero headline** (`BlurWords` + `.bw/.w` CSS, pure-CSS
      staggered reveal on load, reduced-motion safe). "placements." keeps the indigo grad.
- [x] **Scroll parallax** on the hero dark card (Framer Motion `useScroll`/`useTransform`).
- [ ] Candidates to port next: pinned scrollytelling card that turns + builds its insight;
      original WebGL pointer-reveal (needs a texture surface, not a student photo);
      scroll-stagger reveals on the round/how-it-works cards.
- Student image: can wire one into the hero if the user supplies a licensed photo;
      can't generate or pull one.

## Competitor context (scraped, for reference)
Closest rivals (India / placements, voice, free): gethiredwith.ai, confidash.com,
interviewsam.com, aiinterviewmock.com, cloudvyn, hireedge.in.
Code-running AI: thita.ai, sakshaat-ai.in.
Global paid: Final Round AI (~$25/mo, 10M+ users), Yoodli (~$8/mo), InterviewLab (free).
Peer/human: Aced/Pramp (free peer), interviewing.io ($179/session).
Our edge: structured rounds + coding editor + memory/mentor + genuinely free (BYO key).

## Run / verify
Root `npm run dev` (concurrently runs client:3000 + server:5000). Started in a separate
minimized window since a backgrounded dev doesn't stay up; backend needs ~20s to listen.
