# NEXUS.AI — AI Interview Simulation Platform

> **Live Demo → [ai-interview-platform-one-wine.vercel.app](https://ai-interview-platform-one-wine.vercel.app)**
> **GitHub → [sakshigupta372/ai-interview-platform](https://github.com/sakshigupta372/ai-interview-platform)**

![NEXUS.AI Screenshot](./assets/screenshot.png)

---

## What is this?

NEXUS.AI is a mock interview platform. You talk to **Jojo**, an AI interviewer who greets you, asks questions, reacts to what you actually said, and scores each answer. After 5 questions you get a report with your strengths, weaknesses and better answers.

It runs on open models through [Groq](https://groq.com). Sign in and start: there is no API key for users to paste.

---

## Key Features

### 🙋 Jojo, the AI interviewer
- Introduces herself and opens with a warm greeting
- Follows up on details from your answer instead of reading a fixed list
- Reassures you and asks something easier if you get stuck
- Says goodbye at the end of the interview
- Senior Engineer in technical rounds, HR Manager in HR rounds, always labelled as AI on screen

### 🎤 Voice interview
- Questions are spoken aloud. In **Microsoft Edge** Jojo uses the natural voices (Neerja for English, Swara for Hindi); other browsers use a fallback voice
- Answer by microphone or by typing
- Languages: **English, Hindi, Hinglish**
- The mic turns on by itself when Jojo finishes asking (you can switch this off)
- **Repeat**, **Make it simpler** and **Give me a hint** buttons when you're stuck
- Filler word count and speaking speed while you answer
- Webcam starts with the interview (you can turn it off): live eye contact and posture warnings, and a result in the report. Video stays in your browser

### 🎯 Targeted practice
- Interview types: **Technical, HR & Culture, System Design, Coding Round**
- Target a company (Google, Amazon, Meta, Microsoft and more) or practise generally
- Interviewer style: strict, warm or casual
- Paste a job description, or upload a PDF resume, to get questions about your own background
- Save job applications and come back to them

### 📈 Adaptive difficulty and timer
- Difficulty goes up or down based on your score
- Timer modes: **Practice** (no timer), **Pressure** (2 minutes), **Rapid Fire** (30 seconds)

### 💻 Coding Round
- Monaco editor (the VS Code engine) with JavaScript, Python, Java, C++, TypeScript, Go, Rust and C#
- The AI reviews correctness, code quality and complexity. It does not run your code
- Voice is off in this mode

### 📊 Reports and progress
- Score, feedback and a stronger answer for every question
- Download the report as a PDF
- Interview history, score trend and recurring weaknesses on your profile

### 🧭 Mentor
- Weakness analysis and a 4-week learning roadmap with project ideas
- A coach that picks your biggest gap and gives you a drill question
- Interview prep: likely questions with talking points, full answers and STAR format

### 🏫 Faculty desk
- Faculty and admins can see students' practice activity and average scores
- Admins can change account roles

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16, React 19 |
| Auth | Clerk |
| Backend | Node.js, Express 5 |
| Database | MongoDB (Mongoose) |
| AI | Groq: `openai/gpt-oss-120b`, falling back to `openai/gpt-oss-20b` and `qwen/qwen3.8-27b` |
| Voice | Browser speech synthesis, with Google Translate audio as fallback |
| Code editor | Monaco |
| Charts and PDF | Recharts, jsPDF |
| Deployment | Vercel (frontend), Render (backend), MongoDB Atlas |

The project was first built on Google Gemini and later moved to Groq. All AI calls go through [`server/ai/llm.js`](server/ai/llm.js), so changing provider mostly means changing that file.

---

## Architecture

```
Browser (Next.js)
   │  Clerk session token
   ▼
Express API ──► MongoDB
   │
   ├── ai/llm.js           opening question
   ├── ai/evaluate.js      scores each answer
   ├── ai/followUp.js      follow-up question
   ├── ai/resumeParser.js  resume → profile
   └── ai/mentor.js, coach.js, prep.js
         │
         ▼
       Groq API
```

An interview goes like this: start → Jojo asks → you answer → the answer is scored and the difficulty adjusts → follow-up. After 5 answers you get your report.

---

## Pages

| Route | What it does |
|---|---|
| `/` | Home |
| `/interview` | Set up and run an interview |
| `/report` | Results of the interview |
| `/profile` | History and progress |
| `/mentor` | Roadmap, coach and interview prep |
| `/settings` | Theme, voice speed, account |
| `/admin` | Faculty desk |

---

## Running Locally

### You need
- Node.js 18 or newer
- A free [Groq API key](https://console.groq.com/keys)
- A free [Clerk](https://clerk.com) app
- MongoDB, either local or [Atlas](https://cloud.mongodb.com)

### 1. Install

```bash
npm install
npm install --prefix server
npm install --prefix client
```

### 2. Configure

`server/.env`:
```env
MONGO_URI=mongodb://127.0.0.1:27017/ai-interview-platform
PORT=5000
FRONTEND_URL=http://localhost:3000
CLERK_SECRET_KEY=sk_test_...
GROQ_API_KEY=gsk_...
```

`client/.env.local`:
```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
NEXT_PUBLIC_API_URL=http://localhost:5000
```

### 3. Run

```bash
npm run dev
```

This starts both the backend and the frontend. Open [http://localhost:3000](http://localhost:3000).

---

## Optional Settings (backend)

| Variable | What it does |
|---|---|
| `FREE_INTERVIEW_LIMIT` | Interviews each user can run (default 3) |
| `ADMIN_CLERK_IDS` | Comma-separated emails or Clerk user ids that can open `/admin` |
| `ALLOWED_ORIGINS` | Extra browser origins allowed to call the API |

---

## Deployment

### Backend on Render
1. New Web Service → connect the repo → set **Root Directory** to `server`
2. Build command `npm install`, start command `npm start`, health check `/healthz`
3. Set `NODE_ENV=production`, `MONGO_URI`, `CLERK_SECRET_KEY`, `GROQ_API_KEY` and `FRONTEND_URL` (your Vercel URL)

### Frontend on Vercel
1. Import the repo → set **Root Directory** to `client`
2. Set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` and `NEXT_PUBLIC_API_URL` (your Render URL)
3. Deploy

### Clerk
Add your Vercel domain under **Domains** in the Clerk dashboard.

---

## Project Structure

```
client/                 Next.js frontend
├── app/                pages
├── components/         interview room, setup, report, video panel
└── lib/                voice, interviewer persona, API helpers

server/                 Express backend
├── index.js            entry point, CORS, rate limits
├── db.js               MongoDB connection
├── routes/             API endpoints
├── services/           sessions, quotas, mentor stats, PDF text
├── models/             Session, User, Goal, PrepSet, Roadmap
├── middleware/         auth, rate limiting
└── ai/                 prompts and the Groq client
```

---

## License

MIT — built with ❤️ by [@sakshigupta372](https://github.com/sakshigupta372)
