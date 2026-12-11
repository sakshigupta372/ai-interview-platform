"use client"

import { useState, useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import axios from "axios";
import { getApiBase } from "@/lib/api";
import { APP_NAME, loadResumeContext, saveResumeContext, saveActiveInterview, loadActiveInterview, clearActiveInterview } from "@/lib/brand";
import { messagesFromSession } from "@/lib/resumeInterview";
import { toast } from "@/lib/toast";
import { speak as ttsSpeak, cancelSpeech, loadElevenLabsKey, saveElevenLabsKey, unlockSpeech, primeInterviewerVoice, setVoiceSpeed, loadVoiceSpeed } from "@/lib/tts";
import { interviewerPromptRole } from "@/lib/persona";
import { DeepgramSTT, loadDeepgramKey, saveDeepgramKey } from "@/lib/deepgramSTT";
import LandingPage from "@/components/LandingPage";
import SetupEngine from "@/components/SetupEngine";
import InterviewRoom from "@/components/InterviewRoom";
import { addCameraSample, cameraResult } from "@/lib/cameraCoach";
import ReportView from "@/components/ReportView";
import { getCompany } from "@/lib/companies";
import { useAuth, useUser } from "@clerk/nextjs";

const SETUP_DRAFT_KEY = "nexus_setup_draft";
const REPORT_KEY = "nexus_last_report";

function pathForStage(stage) {
  if (stage === "setup" || stage === "interview") return "/interview";
  if (stage === "debrief" || stage === "dashboard") return "/report";
  return "/";
}

function stageFromPath(path) {
  if (path === "/interview") return "setup";
  if (path === "/report") return "debrief";
  return "landing";
}

function readSetupDraft() {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(SETUP_DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function writeSetupDraft(draft) {
  try { sessionStorage.setItem(SETUP_DRAFT_KEY, JSON.stringify(draft)); } catch {}
}
function clearSetupDraft() {
  try { sessionStorage.removeItem(SETUP_DRAFT_KEY); } catch {}
}

// ─── SSE streaming helper ─────────────────────────────────────────────────────
async function readSSEStream(url, body, onChunk, onSession, onDone, onError, getToken) {
  let response;
  try {
    const token = getToken ? await getToken() : null;
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    });
  } catch (e) {
    onError?.("Could not reach the server. Wait a moment and try again.");
    return;
  }
  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: "Stream failed" }));
    onError?.(err.error || "Stream failed");
    return;
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop();
    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      try {
        const data = JSON.parse(line.slice(6));
        if (data.type === "session") onSession?.(data.sessionId);
        else if (data.type === "notice" && data.text) toast.info(data.text, 6000);
        else if (data.type === "chunk") onChunk?.(data.text);
        else if (data.type === "done") onDone?.(data.fullQuestion);
        else if (data.type === "error") onError?.(data.error);
      } catch {}
    }
  }
}

// ─── Main ─────────────────────────────────────────────────────────────────────
/** What the interviewer says when the candidate goes quiet: first gently, then with more help. */
function encouragement(language, step) {
  const lines = {
    English: [
      "Take your time, there's no rush. Just take a breath and start with whatever comes to mind.",
      "Hey, relax, you're doing fine. Even a rough idea is okay. What's the first thing you'd try?",
    ],
    Hindi: [
      "आराम से, कोई जल्दी नहीं है। एक गहरी साँस लीजिए और जो भी मन में आए, वहीं से शुरू कीजिए।",
      "घबराइए मत, आप अच्छा कर रहे हैं। थोड़ा-सा आइडिया भी चलेगा। आप सबसे पहले क्या करेंगे?",
    ],
    Hinglish: [
      "Aaram se, koi jaldi nahi hai. Ek deep breath lo aur jo bhi mind mein aaye, wahin se start karo.",
      "Relax, tum accha kar rahe ho. Rough idea bhi chalega. Sabse pehle tum kya try karoge?",
    ],
  };
  return (lines[language] || lines.English)[step];
}

/** What the interviewer says after the last answer. */
function closingLine(language, name) {
  const first = String(name || "").trim().split(/\s+/)[0];
  const who = first ? `, ${first}` : "";
  if (language === "Hindi") return `बस, मेरी तरफ़ से इतना ही। धन्यवाद${who}, आपसे बात करके अच्छा लगा। आपका फ़ीडबैक स्क्रीन पर है।`;
  if (language === "Hinglish") return `Okay, meri side se bas itna hi. Thanks${who}, aapse baat karke accha laga. Aapka feedback screen pe hai.`;
  return `Okay, that's everything from my side. Thanks${who}, it was really nice talking with you. Your feedback's up on the screen.`;
}

export default function Home() {
  const { userId, isLoaded, getToken } = useAuth();
  const { user } = useUser();
  const pathname = usePathname();
  const router = useRouter();

  const [stage, setStageState] = useState(() => stageFromPath(pathname));
  const setStage = (next) => {
    setStageState(next);
    const path = pathForStage(next);
    if (pathname !== path) router.push(path);
  };
  const [startError, setStartError] = useState("");
  const [streamingText, setStreamingText] = useState("");
  const [role, setRole] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [goals, setGoals] = useState([]);
  const [persona, setPersona] = useState("Harsh Tech Lead");
  const [company, setCompany] = useState("Agnostic");
  const [interviewType, setInterviewType] = useState("Technical");
  const [timerMode, setTimerMode] = useState("Pressure Mode");
  const [language, setLanguage] = useState("English");
  const [voiceSpeed, setVoiceSpeedState] = useState(1);

  const [sessionId, setSessionId] = useState("");
  const [freeQuota, setFreeQuota] = useState(null); // { limit, used, remaining, platformKeyAvailable }
  const [resumeOffer, setResumeOffer] = useState(null);
  const [showMobileStats, setShowMobileStats] = useState(false);
  const [resumeContext, setResumeContext] = useState(null);
  const [resumeFile, setResumeFile] = useState(null);
  const [isParsingResume, setIsParsingResume] = useState(false);

  const getCandidateName = () =>
    resumeContext?.name ||
    user?.firstName ||
    user?.fullName?.split(" ")[0] ||
    null;

  const [codeLanguage, setCodeLanguage] = useState("javascript");

  // Declared before the init effect below so the effect reads already-initialized setters.
  const [drillMode, setDrillMode] = useState(null); // { weakness, drillQuestion }
  const [elevenLabsKey, setElevenLabsKey] = useState("");
  const [deepgramKey, setDeepgramKey] = useState("");

  // After Clerk loads, restore a saved setup draft.
  useEffect(() => {
    if (!isLoaded) return;
    if (userId) {
      const savedResume = loadResumeContext();
      if (savedResume) setResumeContext(savedResume);
      const el = loadElevenLabsKey(); if (el) setElevenLabsKey(el);
      const dg = loadDeepgramKey();   if (dg) setDeepgramKey(dg);
      const drillRaw = sessionStorage.getItem("nexus_drill_context");
      if (drillRaw) {
        try { setDrillMode(JSON.parse(drillRaw)); setStage("setup"); } catch {}
        sessionStorage.removeItem("nexus_drill_context");
      }
    }
    setVoiceSpeedState(loadVoiceSpeed());
    const draft = readSetupDraft();
    if (draft?.open) {
      if (draft.interviewType) setInterviewType(draft.interviewType);
      if (typeof draft.role === "string") setRole(draft.role);
      if (draft.company) setCompany(draft.company);
      if (draft.persona) setPersona(draft.persona);
      if (draft.timerMode) setTimerMode(draft.timerMode);
      if (draft.language) setLanguage(draft.language);
      if (typeof draft.jobDescription === "string") setJobDescription(draft.jobDescription);
      setStage("setup");
    }
  }, [isLoaded, userId]);

  useEffect(() => {
    if (stage !== "setup") return;
    writeSetupDraft({ open: true, stage, interviewType, role, company, persona, timerMode, language, jobDescription });
  }, [stage, interviewType, role, company, persona, timerMode, language, jobDescription]);

  const playTone = (freq = 880, dur = 0.08) => {
    try {
      if (!audioCtxRef.current) audioCtxRef.current = new AudioContext();
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + dur);
    } catch {}
  };
  const [currentDifficulty, setCurrentDifficulty] = useState("Medium");
  const [strengths, setStrengths] = useState([]);
  const [weaknesses, setWeaknesses] = useState([]);
  const [chatHistory, setChatHistory] = useState([]);
  const [answer, setAnswer] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isAdjusting, setIsAdjusting] = useState(false);
  const [finalSummary, setFinalSummary] = useState(null);

  useEffect(() => {
    if (!finalSummary) return;
    try { sessionStorage.setItem(REPORT_KEY, JSON.stringify(finalSummary)); } catch {}
  }, [finalSummary]);

  useEffect(() => {
    if (finalSummary || pathname !== "/report") return;
    try {
      const raw = sessionStorage.getItem(REPORT_KEY);
      if (raw) setFinalSummary(JSON.parse(raw));
    } catch {}
  }, [pathname, finalSummary]);

  const [isRecording, setIsRecording] = useState(false);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [handsFree, setHandsFree] = useState(true);
  const [micCue, setMicCue] = useState(0); // bumps when the interviewer finishes talking
  const [helping, setHelping] = useState("");
  const [timeLeft, setTimeLeft] = useState(120);

  const recognitionRef = useRef(null);
  const synthRef = useRef(null);
  const chatEndRef = useRef(null);
  const deepgramRef = useRef(null);
  const audioCtxRef = useRef(null);
  const dgInterimRef = useRef("");
  const timerRef = useRef(null);
  const submitLock = useRef(false);
  const busyRef = useRef(false);
  const submitAnswerRef = useRef(null);
  const lastScoreRef = useRef(5);
  const wantMicRef = useRef(false);   // true until the candidate presses Stop
  const heardBeforeRef = useRef("");  // text from earlier mic sessions
  const heardRef = useRef("");        // everything in the answer box so far
  const [voicePending, setVoicePending] = useState(false);
  const [nudge, setNudge] = useState({ turn: 0, text: "" });
  const nudgeCountRef = useRef({ turn: 0, count: 0 });
  const encourageRef = useRef(null);
  const startListeningRef = useRef(null);
  const userStoppedRef = useRef(false); // they turned the mic off for this question
  const turnRef = useRef(0);
  const cameraStatsRef = useRef({ sessionId: null, stats: null });

  useEffect(() => {
    try { setHandsFree(localStorage.getItem("nexus_hands_free") !== "off"); } catch {}
  }, []);

  // Voice setup — browser SR as fallback
  useEffect(() => {
    if (typeof window === "undefined") return;
    synthRef.current = window.speechSynthesis;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    const r = new SR(); r.continuous = true; r.interimResults = true; r.lang = "en-IN";
    r.onresult = (e) => {
      if (!wantMicRef.current) return;
      let t = "";
      for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
      heardRef.current = [heardBeforeRef.current, t.trim()].filter(Boolean).join(" ");
      setAnswer(heardRef.current);
    };
    r.onerror = (ev) => {
      const err = ev?.error;
      // A pause is not a failure: onend restarts the mic.
      if (err === "no-speech" || err === "aborted") return;
      wantMicRef.current = false;
      setIsRecording(false);
      if (err === "not-allowed" || err === "service-not-allowed") toast.error("Allow microphone access to answer by voice.");
      else if (err === "network") toast.error("Voice typing needs internet and works best in Chrome or Edge.");
      else if (err === "audio-capture") toast.error("No microphone found. Check that one is connected.");
      else toast.error("Microphone error. Check permissions and try again.");
    };
    // The browser stops listening after a short silence, so start it again.
    r.onend = () => {
      if (!wantMicRef.current) { setIsRecording(false); return; }
      heardBeforeRef.current = heardRef.current;
      try { r.start(); } catch { wantMicRef.current = false; setIsRecording(false); }
    };
    recognitionRef.current = r;
    return () => { wantMicRef.current = false; try { r.abort(); } catch {} };
  }, []);

  const stopListening = () => {
    wantMicRef.current = false;
    if (deepgramRef.current) {
      deepgramRef.current.stop();
      deepgramRef.current = null;
      setAnswer(prev => prev + (dgInterimRef.current ? " " + dgInterimRef.current : ""));
      dgInterimRef.current = "";
    } else if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
    }
    setIsRecording(false);
  };

  const startListening = async () => {
    if (isRecording || isCodingRound) return;
    cancelSpeech();
    setIsAiSpeaking(false);
    setVoicePending(false);
    unlockSpeech();
    try {
      // Only asks for permission; release the device so speech recognition can use it.
      const probe = await navigator.mediaDevices.getUserMedia({ audio: true });
      probe.getTracks().forEach((t) => t.stop());
    } catch {
      toast.error("Allow microphone access in the browser popup, then click the mic.");
      return;
    }
    dgInterimRef.current = "";
    if (deepgramKey?.trim().length > 10) {
      const dg = new DeepgramSTT(deepgramKey.trim());
      deepgramRef.current = dg;
      dg.start({
        onInterim: (t) => { dgInterimRef.current = t; setAnswer(dgInterimRef.current); },
        onFinal: (t) => { dgInterimRef.current = ""; setAnswer(prev => (prev + " " + t).trim()); },
        onError: (e) => { console.warn("Deepgram:", e); deepgramRef.current = null; setIsRecording(false); },
      });
      setIsRecording(true);
      return;
    }
    if (!recognitionRef.current) {
      toast.error("Use Chrome or Edge to answer by voice.");
      return;
    }
    // Keep whatever is already typed or spoken and add to it.
    heardBeforeRef.current = answer.trim();
    heardRef.current = answer.trim();
    recognitionRef.current.lang = language === "Hindi" ? "hi-IN" : "en-IN";
    wantMicRef.current = true;
    try {
      recognitionRef.current.start();
      setIsRecording(true);
    } catch (e) {
      wantMicRef.current = false;
      toast.error("Could not start the microphone. Click the mic and try again.");
    }
  };

  const toggleRecording = () => {
    userStoppedRef.current = isRecording;
    if (isRecording) stopListening();
    else startListening();
  };

  // Typing takes over from the mic, so speech doesn't overwrite what they type.
  const typeAnswer = (text) => {
    if (isRecording) {
      userStoppedRef.current = true;
      stopListening();
    }
    setAnswer(text);
  };

  const changeHandsFree = (on) => {
    setHandsFree(on);
    userStoppedRef.current = false;
    try { localStorage.setItem("nexus_hands_free", on ? "on" : "off"); } catch {}
  };

  const speechHooks = {
    onStart: () => setIsAiSpeaking(true),
    onEnd: () => setIsAiSpeaking(false),
  };

  const speak = (text) => {
    if (!text?.trim()) return;
    ttsSpeak(text, persona, elevenLabsKey, speechHooks, language).then((ok) => {
      if (ok === false) toast.error("Could not play interviewer voice. Unmute the Chrome tab and click Listen.");
    }).catch(() => setIsAiSpeaking(false));
  };

  /** Shows the question at the moment the interviewer starts saying it. */
  const askAloud = (text) => {
    userStoppedRef.current = false;
    setVoicePending(true);
    const giveUp = setTimeout(() => setVoicePending(false), 5000);
    const reveal = () => { clearTimeout(giveUp); setVoicePending(false); };
    ttsSpeak(text, persona, elevenLabsKey, {
      onStart: () => { reveal(); setIsAiSpeaking(true); },
      onEnd: () => { reveal(); setIsAiSpeaking(false); setMicCue((n) => n + 1); },
    }, language).catch(() => { reveal(); setIsAiSpeaking(false); });
  };

  // Timer with audio cues
  useEffect(() => {
    if (stage !== "interview" || isTyping || timerMode === "Practice Mode") return;
    const start = timerMode === "Rapid Fire" ? 30 : 120; setTimeLeft(start);
    timerRef.current = setInterval(() => {
      setTimeLeft(p => {
        if (p <= 1) {
          clearInterval(timerRef.current);
          if (!busyRef.current) submitAnswerRef.current?.("Time up.");
          return 0;
        }
        if (p === 30) playTone(440, 0.18);          // 30s warning — low tick
        else if (p <= 10) playTone(660, 0.07);      // last 10s — faster ticking
        return p - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [stage, isTyping, chatHistory.length, timerMode]);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [chatHistory, isTyping, streamingText]);

  const apiBase = getApiBase();
  const isCodingRound = interviewType === "Coding Round";
  // Say something, pausing the mic so it doesn't type the interviewer's words.
  const sayWithMicPaused = (text) => {
    const micWasOn = wantMicRef.current;
    if (micWasOn) {
      wantMicRef.current = false;
      try { recognitionRef.current.abort(); } catch {}
    }
    const done = () => {
      setIsAiSpeaking(false);
      if (!micWasOn) { setMicCue((n) => n + 1); return; }
      heardBeforeRef.current = heardRef.current;
      wantMicRef.current = true;
      setIsRecording(true);
      // If the mic hasn't finished stopping, its onend handler restarts it.
      try { recognitionRef.current.start(); } catch {}
    };
    ttsSpeak(text, persona, elevenLabsKey, { onStart: () => setIsAiSpeaking(true), onEnd: done }, language).catch(done);
  };
  const encourage = (turn, step) => {
    const text = encouragement(language, step);
    nudgeCountRef.current = { turn, count: step + 1 };
    setNudge({ turn, text });
    sayWithMicPaused(text);
  };
  useEffect(() => { encourageRef.current = encourage; });

  // Hands-free: open the mic once the interviewer has finished talking.
  useEffect(() => {
    startListeningRef.current = startListening;
    turnRef.current = chatHistory.length;
  });
  useEffect(() => {
    if (!micCue || !handsFree || userStoppedRef.current) return;
    if (stage !== "interview" || isCodingRound || busyRef.current) return;
    startListeningRef.current?.();
  }, [micCue]);

  // Tally what the camera saw during this interview, for the report.
  const recordCameraSample = (sample) => {
    const saved = cameraStatsRef.current;
    const stats = saved.sessionId === sessionId && saved.stats ? saved.stats : { total: 0, eye: 0, posture: 0, others: 0 };
    cameraStatsRef.current = { sessionId, stats: addCameraSample(stats, sample) };
  };

  // "Make it simpler" and "Give me a hint"
  const askForHelp = async (kind) => {
    if (helping || busyRef.current) return;
    const turn = chatHistory.length;
    const question = [...chatHistory].reverse().find((m) => m.role === "ai")?.text;
    unlockSpeech();
    setHelping(kind);
    try {
      const token = await getToken();
      const res = await axios.post(
        `${apiBase}/interview/help`,
        { sessionId, kind, question, language, isCodingRound },
        { timeout: 60000, headers: { Authorization: `Bearer ${token}` } }
      );
      if (turnRef.current !== turn || busyRef.current) return; // they already moved on
      setNudge({ turn, text: res.data.text });
      if (!isCodingRound) sayWithMicPaused(res.data.text);
    } catch (err) {
      toast.error(err?.response?.data?.error || "Could not get help just now. Try again.");
    } finally {
      setHelping("");
    }
  };

  // If the candidate stays quiet with little or no answer, help them (twice per question at most).
  useEffect(() => {
    if (stage !== "interview" || isCodingRound || timerMode === "Rapid Fire") return;
    if (isTyping || voicePending || isAiSpeaking) return;
    const turn = chatHistory.length;
    if (chatHistory[turn - 1]?.role !== "ai") return;
    const used = nudgeCountRef.current.turn === turn ? nudgeCountRef.current.count : 0;
    if (used >= 2 || answer.trim().split(/\s+/).length >= 15) return;
    const wait = setTimeout(() => encourageRef.current?.(turn, used), used ? 25000 : 15000);
    return () => clearTimeout(wait);
  }, [stage, isCodingRound, timerMode, isTyping, voicePending, isAiSpeaking, chatHistory, answer]);

  const freeInterviewAvailable = Boolean(freeQuota?.platformKeyAvailable && freeQuota.remaining > 0);
  const canUseAi = freeQuota == null || freeInterviewAvailable;

  // ─── Free interviews on the platform key ─────────────────────────────────
  const refreshQuota = async () => {
    try {
      const token = await getToken();
      const res = await axios.get(`${apiBase}/interview/quota`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        timeout: 70000,
      });
      setFreeQuota(res.data);
    } catch {
      setFreeQuota(null);
    }
  };

  useEffect(() => {
    if (!isLoaded || !userId) return;
    refreshQuota();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, userId]);

  const loadGoals = async () => {
    try {
      const token = await getToken();
      const res = await axios.get(`${apiBase}/goals`, { headers: { Authorization: `Bearer ${token}` } });
      setGoals(Array.isArray(res.data.goals) ? res.data.goals : []);
    } catch {
      setGoals([]);
    }
  };

  useEffect(() => {
    if (!isLoaded || !userId) return;
    loadGoals();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, userId]);

  const saveGoal = async () => {
    if (!role.trim()) { toast.error("Enter a target role before saving."); return; }
    try {
      const token = await getToken();
      const res = await axios.post(`${apiBase}/goals`, {
        role: role.trim(),
        company,
        jobDescription: jobDescription.trim(),
        resumeLabel: resumeFile?.name || resumeContext?.recent_role || "",
      }, { headers: { Authorization: `Bearer ${token}` } });
      setGoals((list) => [res.data.goal, ...list].slice(0, 12));
      toast.success("Application saved.");
    } catch (e) {
      toast.error(e.response?.data?.error || "Could not save this application.");
    }
  };

  const useGoal = (goal) => {
    setRole(goal.role || "");
    if (goal.company) setCompany(goal.company);
    setJobDescription(goal.jobDescription || "");
  };

  const deleteGoal = async (id) => {
    setGoals((list) => list.filter((g) => g._id !== id));
    try {
      const token = await getToken();
      await axios.delete(`${apiBase}/goals/${id}`, { headers: { Authorization: `Bearer ${token}` } });
    } catch {
      loadGoals();
      toast.error("Could not delete that application.");
    }
  };

  const stageRef = useRef(stage);
  useEffect(() => { stageRef.current = stage; }, [stage]);

  useEffect(() => {
    const current = stageRef.current;
    if (pathname === "/" && current !== "landing") setStageState("landing");
    else if (pathname === "/interview" && current !== "setup" && current !== "interview") setStageState("setup");
    else if (pathname === "/report" && current !== "debrief" && current !== "dashboard") setStageState("debrief");
  }, [pathname]);

  const restoreInterview = (session, meta = {}) => {
    setSessionId(session.sessionId);
    setChatHistory(messagesFromSession(session));
    setCurrentDifficulty(session.currentDifficulty || "Medium");
    setStrengths(session.globalStrengths || []);
    setWeaknesses(session.globalWeaknesses || []);
    if (meta.role) setRole(meta.role);
    if (meta.company) setCompany(meta.company);
    if (meta.persona) setPersona(meta.persona);
    if (meta.interviewType) setInterviewType(meta.interviewType);
    if (meta.timerMode) setTimerMode(meta.timerMode);
    if (meta.language) setLanguage(meta.language);
    setAnswer("");
    setStreamingText("");
    setResumeOffer(null);
    setStage("interview");
  };

  useEffect(() => {
    if (stage !== "landing" || !isLoaded || !userId) return;
    const meta = loadActiveInterview();
    if (!meta) { setResumeOffer(null); return; }
    let cancelled = false;
    (async () => {
      try {
        const token = await getToken();
        const res = await axios.get(`${apiBase}/interview/session/${meta.sessionId}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          timeout: 20000,
        });
        if (cancelled || stageRef.current !== "landing") return;
        const session = res.data;
        if (!session || session.status !== "active" || !session.currentQuestion) {
          clearActiveInterview();
          setResumeOffer(null);
          return;
        }
        setResumeOffer({ session, meta });
      } catch {
        if (!cancelled) { clearActiveInterview(); setResumeOffer(null); }
      }
    })();
    return () => { cancelled = true; };
  }, [stage, isLoaded, userId, getToken, apiBase]);

  // ─── Resume upload (setup screen) ────────────────────────────────────────
  const parseResume = async (file) => {
    setIsParsingResume(true);
    try {
      const form = new FormData();
      form.append("resume", file);
      const token = await getToken();
      const res = await axios.post(`${apiBase}/resume/parse`, form, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        timeout: 60000,
      });
      if (res.data.context) {
        setResumeContext(res.data.context);
        saveResumeContext(res.data.context);
      } else {
        setResumeFile(null);
        toast.error("Couldn't read details from that resume. Try another PDF.");
      }
    } catch (e) {
      setResumeFile(null);
      toast.error(e.response?.data?.error || "Could not read that resume. Try again.");
    } finally {
      setIsParsingResume(false);
    }
  };

  const handleResumeUpload = (file) => {
    if (!file) return;
    if (file.type !== "application/pdf") { toast.error("Please choose a PDF file."); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error("Resume must be 5 MB or smaller."); return; }
    setResumeFile(file);
    setResumeContext(null);
    saveResumeContext(null);
    if (canUseAi) parseResume(file);
  };

  const handleResumeClear = () => {
    setResumeFile(null);
    setResumeContext(null);
    saveResumeContext(null);
  };

  // A file picked before AI access existed gets read as soon as a key or free quota arrives.
  useEffect(() => {
    if (resumeFile && canUseAi && !resumeContext && !isParsingResume) parseResume(resumeFile);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canUseAi, resumeFile]);

  // ─── Config modal open/close ─────────────────────────────────────────────
  const openConfig = (type) => {
    if (typeof type === "string") setInterviewType(type);
    setStage("setup");
  };
  const closeConfig = () => {
    clearSetupDraft();
    setStartError("");
    setStage("landing");
    if (typeof window !== "undefined" && window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname || "/");
    }
  };

  const downloadReport = async () => {
    if (!finalSummary) return;
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF();
    const W = doc.internal.pageSize.getWidth();
    let y = 20;

    doc.setFontSize(20); doc.setFont("helvetica", "bold");
    doc.text(`${APP_NAME} — Interview Report`, W / 2, y, { align: "center" }); y += 10;

    doc.setFontSize(10); doc.setFont("helvetica", "normal");
    doc.setTextColor(120);
    doc.text(`${company} · ${interviewType} · ${new Date().toLocaleDateString()}`, W / 2, y, { align: "center" });
    y += 8;
    doc.text(`Role: ${role}`, W / 2, y, { align: "center" });
    y += 14;

    doc.setTextColor(0);
    doc.setFontSize(11); doc.setFont("helvetica", "bold");
    doc.text(`Peak Difficulty: ${finalSummary.currentDifficulty}   Avg Score: ${
      finalSummary.history.length
        ? (finalSummary.history.reduce((a, h) => a + (h?.evaluation?.score || 0), 0) / finalSummary.history.length).toFixed(1)
        : "—"
    }/10   Questions: ${finalSummary.history.length}`, 14, y);
    y += 12;

    doc.setDrawColor(220); doc.line(14, y, W - 14, y); y += 10;

    finalSummary.history.forEach((item, idx) => {
      if (y > 250) { doc.addPage(); y = 20; }
      doc.setFontSize(11); doc.setFont("helvetica", "bold"); doc.setTextColor(0);
      doc.text(`Q${idx + 1} [${item.difficulty || "Medium"}] — Score: ${item?.evaluation?.score ?? "—"}/10`, 14, y); y += 7;

      doc.setFontSize(9); doc.setFont("helvetica", "normal"); doc.setTextColor(40);
      const qLines = doc.splitTextToSize(`Question: ${item.question}`, W - 28);
      doc.text(qLines, 14, y); y += qLines.length * 5 + 3;

      const aLines = doc.splitTextToSize(`Answer: ${item.answer}`, W - 28);
      doc.text(aLines, 14, y); y += aLines.length * 5 + 3;

      if (item?.evaluation?.suggestions) {
        doc.setTextColor(80);
        const sLines = doc.splitTextToSize(`Tip: ${item.evaluation.suggestions}`, W - 28);
        doc.text(sLines, 14, y); y += sLines.length * 5 + 3;
      }
      if (item?.evaluation?.ideal_answer) {
        doc.setTextColor(60);
        const iLines = doc.splitTextToSize(`Ideal: ${item.evaluation.ideal_answer}`, W - 28);
        doc.text(iLines, 14, y); y += iLines.length * 5 + 3;
      }
      if (item?.evaluation?.time_complexity) {
        doc.setTextColor(80);
        doc.text(`Time: ${item.evaluation.time_complexity}  Space: ${item.evaluation.space_complexity}`, 14, y); y += 6;
      }
      doc.setDrawColor(230); doc.line(14, y, W - 14, y); y += 8;
    });

    if (finalSummary.globalStrengths?.length || finalSummary.globalWeaknesses?.length) {
      if (y > 240) { doc.addPage(); y = 20; }
      doc.setFontSize(11); doc.setFont("helvetica", "bold"); doc.setTextColor(0);
      doc.text("Overall Profile", 14, y); y += 8;
      doc.setFontSize(9); doc.setFont("helvetica", "normal");
      (finalSummary.globalStrengths || []).forEach(s => { doc.setTextColor(40); doc.text(`+ ${s}`, 18, y); y += 5; });
      (finalSummary.globalWeaknesses || []).forEach(w => { doc.setTextColor(100); doc.text(`— ${w}`, 18, y); y += 5; });
    }

    doc.save(`nexus-ai-report-${Date.now()}.pdf`);
  };

  const startInterview = async () => {
    if (!role || !userId) return;
    setIsTyping(true);
    setStreamingText("");
    setChatHistory([]);
    setStartError("");
    unlockSpeech();
    const co = getCompany(company);
    const companyLabel = company === "Agnostic" ? "a tech company" : company;
    const ctx = interviewerPromptRole(persona, interviewType, companyLabel, co.tagline, role);
    let accum = "";
    let gotSession = false;
    let failMsg = "";
    let appended = false;
    busyRef.current = true;
    try {
      await readSSEStream(
        `${apiBase}/interview/stream-start`,
        { role: ctx, resumeContext: resumeContext || undefined, isCodingRound, candidateName: getCandidateName() || undefined, drillFocus: drillMode?.weakness || undefined, language, jobDescription: jobDescription.trim() },
        (chunk) => {
          accum += chunk;
          setStreamingText(accum);
        },
        (sid) => {
          gotSession = true;
          setSessionId(sid);
          setCurrentDifficulty("Medium");
          clearSetupDraft();
          saveActiveInterview({
            sessionId: sid,
            role,
            company,
            persona,
            interviewType,
            timerMode,
            language,
          });
          setStage("interview");
        },
        (fullQuestion) => {
          if (appended) return;
          appended = true;
          setStreamingText("");
          setChatHistory([{ role: "ai", text: fullQuestion, isInitial: true }]);
          if (!gotSession) {
            gotSession = true;
            clearSetupDraft();
            setStage("interview");
          }
          if (!isCodingRound) askAloud(fullQuestion);
        },
        (err) => {
          const onLiveSite = typeof window !== "undefined" && window.location.hostname.includes("vercel.app");
          const missingApiUrl = onLiveSite && apiBase.includes("localhost");
          failMsg = missingApiUrl
            ? "Backend not configured. Set NEXT_PUBLIC_API_URL on Vercel to your Render URL, then redeploy."
            : err || "Could not reach the server. Render may be waking up (~60s on free tier). Wait a moment and try again.";
          toast.error(failMsg);
          setStartError(failMsg);
          setStage("setup");
        },
        getToken
      );
      if (!gotSession && !failMsg) {
        failMsg = "Could not start the interview. Make sure the backend is running, then try again.";
        toast.error(failMsg);
        setStartError(failMsg);
        setStage("setup");
      }
    } catch (err) {
      toast.error("Could not reach the server. Wait a moment and try again.");
      setStartError("Could not reach the server. Wait a moment and try again.");
      setStage("setup");
    } finally {
      setIsTyping(false);
      busyRef.current = false;
      refreshQuota();
    }
  };

  const submitAnswer = async (forced = null) => {
    if (submitLock.current || busyRef.current) return;
    const userAns = forced || answer;
    if (!userAns.trim()) return;
    submitLock.current = true;
    busyRef.current = true;
    if (isRecording) stopListening();
    cancelSpeech();
    unlockSpeech();
    setIsAiSpeaking(false);
    clearInterval(timerRef.current);
    const hist = [...chatHistory, { role: "user", text: userAns }];
    setChatHistory(hist);
    setAnswer("");
    setIsTyping(true);
    setStreamingText("");
    setIsAdjusting(false);

    const applyEval = (data) => {
      if (!data) return;
      const { evaluation, sessionSummary } = data;
      if (evaluation) {
        lastScoreRef.current = evaluation.score ?? lastScoreRef.current;
        setChatHistory((prev) => {
          const next = [...prev];
          for (let i = next.length - 1; i >= 0; i--) {
            if (next[i].role === "user" && !next[i].evaluation) {
              next[i] = { ...next[i], evaluation };
              break;
            }
          }
          return next;
        });
      }
      if (sessionSummary) {
        setStrengths(sessionSummary.globalStrengths || []);
        setWeaknesses(sessionSummary.globalWeaknesses || []);
        setCurrentDifficulty(sessionSummary.currentDifficulty || "Medium");
      }
    };

    const answeredCount = hist.filter((m) => m.role === "user").length;
    const isLastTurn = answeredCount >= 5;

    const askedQuestion = [...chatHistory].reverse().find((m) => m.role === "ai")?.text;

    const runEval = async () => {
      try {
        const token = await getToken();
        const res = await axios.post(
          `${apiBase}/interview/evaluate`,
          { sessionId, answer: userAns, question: askedQuestion, isCodingRound, language },
          { timeout: 90000, headers: { Authorization: `Bearer ${token}` } }
        );
        applyEval(res.data);
        return res.data;
      } catch (err) {
        console.warn("evaluate:", err?.response?.data?.error || err.message);
        return null;
      }
    };

    try {
      if (isLastTurn) {
        const data = await runEval();
        setIsTyping(false);
        if (data?.isComplete || data?.sessionSummary) {
          clearActiveInterview();
          setResumeOffer(null);
          const seen = cameraStatsRef.current;
          const camera = seen.sessionId === sessionId ? cameraResult(seen.stats) : null;
          setFinalSummary({ ...(data.sessionSummary || data), camera });
          setStage("debrief");
          if (!isCodingRound) speak(closingLine(language, getCandidateName()));
        } else {
          toast.error("Could not finish evaluation. Try submit again.");
          setChatHistory(hist.slice(0, -1));
          setAnswer(userAns);
        }
        return;
      }

      let evalStarted = false;
      const startEval = () => {
        if (evalStarted) return;
        evalStarted = true;
        runEval();
      };

      let accum = "";
      let appended = false;
      await readSSEStream(
        `${apiBase}/interview/stream-next`,
        {
          sessionId,
          answer: userAns,
          resumeContext: resumeContext || undefined,
          isCodingRound,
          candidateName: getCandidateName() || undefined,
          evaluationScore: lastScoreRef.current,
          nextDifficulty: currentDifficulty,
          language,
        },
        (chunk) => {
          accum += chunk;
          setStreamingText(accum);
          startEval();
        },
        null,
        (fullQuestion) => {
          if (appended) return;
          appended = true;
          startEval();
          setStreamingText("");
          setChatHistory((prev) => [...prev, { role: "ai", text: fullQuestion, isFollowUp: true }]);
          if (!isCodingRound) askAloud(fullQuestion);
        },
        (err) => { toast.error(err || "Could not get next question. Try again."); },
        getToken
      );
    } catch (err) {
      const isNetwork = !err.response;
      const msg = isNetwork
        ? "Could not reach the server. Render may be waking up — wait ~60s and try again."
        : err.response?.data?.error || `Server error ${err.response?.status || ""}`.trim();
      toast.error(msg);
      setChatHistory(hist.slice(0, -1));
      setAnswer(userAns);
    } finally {
      setIsTyping(false);
      setIsAdjusting(false);
      busyRef.current = false;
      submitLock.current = false;
    }
  };

  // Keep the timer effect pointed at the latest submitAnswer (avoids stale closures).
  useEffect(() => { submitAnswerRef.current = submitAnswer; });

  useEffect(() => {
    if (stage !== "interview") return;
    const onKey = (e) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !e.repeat) {
        e.preventDefault();
        submitAnswerRef.current?.();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stage]);

  // ─── Render ────────────────────────────────────────────────────────────────
  if (stage === "landing") {
    return (
      <LandingPage
        onStart={openConfig}
        userId={userId}
        isLoaded={isLoaded}
        resumeOffer={resumeOffer}
        onResume={() => resumeOffer && restoreInterview(resumeOffer.session, resumeOffer.meta)}
        onDiscardResume={() => { clearActiveInterview(); setResumeOffer(null); }}
      />
    );
  }

  if (stage === "setup") {
    return (
      <SetupEngine
        onStart={startInterview}
        isLoaded={isLoaded}
        userId={userId}
        freeQuota={freeQuota}
        role={role}
        setRole={setRole}
        company={company}
        setCompany={setCompany}
        persona={persona}
        setPersona={setPersona}
        timerMode={timerMode}
        setTimerMode={setTimerMode}
        interviewType={interviewType}
        setInterviewType={setInterviewType}
        isTyping={isTyping}
        drillMode={drillMode}
        setDrillMode={setDrillMode}
        startError={startError}
        language={language}
        setLanguage={setLanguage}
        resumeFile={resumeFile}
        resumeContext={resumeContext}
        isParsingResume={isParsingResume}
        onResumeUpload={handleResumeUpload}
        onResumeClear={handleResumeClear}
        jobDescription={jobDescription}
        setJobDescription={setJobDescription}
        goals={goals}
        onSaveGoal={saveGoal}
        onUseGoal={useGoal}
        onDeleteGoal={deleteGoal}
      />
    );
  }

  if (stage === "interview") {
    return (
      <InterviewRoom
        company={company}
        interviewType={interviewType}
        persona={persona}
        chatHistory={chatHistory}
        streamingText={streamingText}
        voicePending={voicePending}
        helping={helping}
        onHelp={askForHelp}
        onRepeat={(text) => { unlockSpeech(); primeInterviewerVoice(); sayWithMicPaused(text); }}
        handsFree={handsFree}
        onHandsFree={changeHandsFree}
        onType={typeAnswer}
        encouragement={nudge.turn === chatHistory.length ? nudge.text : ""}
        isTyping={isTyping}
        currentDifficulty={currentDifficulty}
        timerMode={timerMode}
        timeLeft={timeLeft}
        answer={answer}
        setAnswer={setAnswer}
        onSubmit={submitAnswer}
        isCodingRound={isCodingRound}
        codeLanguage={codeLanguage}
        setCodeLanguage={setCodeLanguage}
        isRecording={isRecording}
        isAiSpeaking={isAiSpeaking}
        onToggleRecording={toggleRecording}
        candidateName={getCandidateName()}
        onCameraSample={recordCameraSample}
        voiceSpeed={voiceSpeed}
        onVoiceSpeed={(rate) => { setVoiceSpeed(rate); setVoiceSpeedState(rate); }}
        onExit={() => { cancelSpeech(); stopListening(); clearSetupDraft(); setStage("landing"); }}
      />
    );
  }

  return (
    <ReportView
      summary={finalSummary}
      company={company}
      interviewType={interviewType}
      role={role}
      onDownload={downloadReport}
      onNew={() => { setFinalSummary(null); try { sessionStorage.removeItem(REPORT_KEY); } catch {} setStage("setup"); }}
    />
  );
}
