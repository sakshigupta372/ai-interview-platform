const express = require("express");
const router = express.Router();

const { streamQuestionChunks, platformKeyAvailable, mapAIError } = require("../ai/llm");
const { evaluateAnswer } = require("../ai/evaluate");
const { generateFollowUp, streamFollowUpChunks } = require("../ai/followUp");
const { synthesizeSpeech } = require("../ai/tts");
const { helpWithQuestion, HELP_KINDS } = require("../ai/help");
const sessionService = require("../services/session");
const userService = require("../services/user");
const { requireAuth, loadOwnedSession } = require("../middleware/auth");
const { rateLimit } = require("../middleware/rateLimit");

// Stops one account from burning the platform AI key by restarting all day.
const startLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 12,
  key: (req) => req.auth?.userId || req.ip,
});

const helpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 30,
  key: (req) => req.auth?.userId || req.ip,
});

const MAX_QUESTIONS = 5;
const KEY_REQUIRED = "AI is not configured on the server.";

// Returns the key to pass to the AI helpers (null = platform key), or undefined
// when this session is not allowed to use the platform key.
function sessionApiKey(session) {
  if (session.usesPlatformKey && platformKeyAvailable()) return null;
  return undefined;
}

function sseSetup(res) {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();
}

function sseWrite(res, data) {
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

router.post("/speak", async (req, res) => {
  const { text, language } = req.body || {};
  const raw = String(text || "").replace(/\s+/g, " ").trim();
  if (!raw) return res.status(400).json({ error: "text required" });
  try {
    const buf = await synthesizeSpeech(raw, language || "English");
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "no-store");
    res.send(buf);
  } catch (error) {
    console.error("speak error:", error.message);
    res.status(502).json({ error: "Voice synthesis failed" });
  }
});

// FREE QUOTA — how many interviews this user can still run on the platform key
router.get("/quota", requireAuth, async (req, res) => {
  try {
    const quota = await userService.getQuota(req.auth.userId);
    res.json({ ...quota, platformKeyAvailable: platformKeyAvailable() });
  } catch (error) {
    console.error("quota error:", error);
    res.status(500).json({ error: "Could not load your free interviews." });
  }
});

// 1. START — streaming version (creates session + streams opening question)
router.post("/stream-start", requireAuth, startLimiter, async (req, res) => {
  const clerkId = req.auth.userId;
  const { role, resumeContext, isCodingRound, candidateName, drillFocus, language, jobDescription } = req.body;
  const posting = String(jobDescription || "").slice(0, 4000);
  if (!role) return res.status(400).json({ error: "Role is required" });
  if (!platformKeyAvailable()) return res.status(400).json({ error: KEY_REQUIRED });

  let grant;
  try {
    grant = await userService.consumeFreeInterview(clerkId);
  } catch (error) {
    console.error("free quota error:", error);
    return res.status(500).json({ error: "Could not check your free interviews. Try again." });
  }
  if (!grant.granted) {
    return res.status(402).json({
      code: "FREE_LIMIT_REACHED",
      error: `You've used your ${grant.limit} free interviews.`,
    });
  }

  console.log("stream-start", { role: String(role).slice(0, 80), coding: !!isCodingRound });
  sseSetup(res);

  let fullQuestion = "";
  let session = null;
  try {
    session = await sessionService.createSession(role, clerkId, { usesPlatformKey: true, jobDescription: posting });
    sseWrite(res, { type: "session", sessionId: session.sessionId });

    const stream = streamQuestionChunks(role, null, resumeContext || null, !!isCodingRound, candidateName || null, drillFocus || null, language || "English", posting);
    for await (const chunk of stream) {
      fullQuestion += chunk;
      sseWrite(res, { type: "chunk", text: chunk });
    }

    await sessionService.updateCurrentQuestion(session.sessionId, fullQuestion);
    sseWrite(res, { type: "done", fullQuestion });
    res.end();
  } catch (error) {
    console.error("stream-start error:", error);
    if (!fullQuestion) {
      await userService.refundFreeInterview(clerkId).catch((e) => console.error("free quota refund error:", e));
    }
    if (session && !fullQuestion) {
      await sessionService.deleteSession(session.sessionId).catch(() => {});
    }
    const mapped = mapAIError(error);
    sseWrite(res, { type: "error", error: mapped.error });
    res.end();
  }
});

// 2a. EVALUATE — scores the answer and saves to DB, returns evaluation + isComplete
router.post("/evaluate", requireAuth, async (req, res) => {
  try {
    const { sessionId, answer, question, userApiKey, isCodingRound, language } = req.body;
    if (!sessionId || !answer) return res.status(400).json({ error: "sessionId and answer are required" });

    const session = await loadOwnedSession(sessionService, req, res, sessionId);
    if (!session) return;
    if (session.status === "completed") return res.status(400).json({ error: "Session already completed." });
    const apiKey = sessionApiKey(session);
    if (apiKey === undefined) return res.status(400).json({ error: KEY_REQUIRED });

    const questionTheyAreAnswering = sessionService.answeredQuestion(session, question);
    const currentDifficulty = session.currentDifficulty || "Medium";

    const evaluation = await evaluateAnswer(questionTheyAreAnswering, answer, currentDifficulty, apiKey, !!isCodingRound, language || "English");

    await sessionService.updateSessionData(
      sessionId,
      { question: questionTheyAreAnswering, answer, difficulty: currentDifficulty, evaluation },
      evaluation
    );

    const updatedSession = await sessionService.getSession(sessionId);
    const isComplete = updatedSession.history.length >= MAX_QUESTIONS;

    if (isComplete) await sessionService.endSession(sessionId);

    res.json({
      evaluation,
      isComplete,
      sessionSummary: updatedSession,
      nextDifficulty: updatedSession.currentDifficulty,
    });
  } catch (error) {
    console.error("evaluate error:", error);
    const mapped = mapAIError(error);
    res.status(mapped.status).json({ error: mapped.error });
  }
});

// 2b. STREAM-NEXT — streams the follow-up question after evaluate
router.post("/stream-next", requireAuth, async (req, res) => {
  const { sessionId, answer, userApiKey, resumeContext, isCodingRound, candidateName, evaluationScore, nextDifficulty, language } = req.body;
  if (!sessionId) return res.status(400).json({ error: "sessionId required" });

  let session;
  try {
    session = await loadOwnedSession(sessionService, req, res, sessionId);
  } catch (error) {
    console.error("stream-next lookup error:", error);
    return res.status(500).json({ error: "Database fetch failed" });
  }
  if (!session) return;
  const apiKey = sessionApiKey(session);
  if (apiKey === undefined) return res.status(400).json({ error: KEY_REQUIRED });

  sseSetup(res);

  try {
    let fullQuestion = "";
    const stream = streamFollowUpChunks(
      session.role,
      session.currentQuestion,
      answer || "",
      evaluationScore ?? 5,
      nextDifficulty || session.currentDifficulty || "Medium",
      apiKey,
      !!isCodingRound,
      resumeContext || null,
      candidateName || null,
      language || "English",
      session.jobDescription || ""
    );

    for await (const chunk of stream) {
      fullQuestion += chunk;
      sseWrite(res, { type: "chunk", text: chunk });
    }

    await sessionService.updateCurrentQuestion(sessionId, fullQuestion);
    sseWrite(res, { type: "done", fullQuestion });
    res.end();
  } catch (error) {
    console.error("stream-next error:", error);
    const mapped = mapAIError(error);
    sseWrite(res, { type: "error", error: mapped.error });
    res.end();
  }
});

// 2. LEGACY — SUBMIT ANSWER, EVALUATE & NEXT (kept for backward compat)
router.post("/answer", requireAuth, async (req, res) => {
  try {
    const { sessionId, answer, userApiKey, resumeContext, isCodingRound, candidateName } = req.body;
    if (!sessionId || !answer) return res.status(400).json({ error: "sessionId and answer are required" });

    const session = await loadOwnedSession(sessionService, req, res, sessionId);
    if (!session) return;
    if (session.status === "completed") return res.status(400).json({ error: "This interview session is already completed." });
    const apiKey = sessionApiKey(session);
    if (apiKey === undefined) return res.status(400).json({ error: KEY_REQUIRED });

    const questionTheyAreAnswering = session.currentQuestion;
    const currentDifficulty = session.currentDifficulty || "Medium";
    const evaluation = await evaluateAnswer(questionTheyAreAnswering, answer, currentDifficulty, apiKey, !!isCodingRound);

    await sessionService.updateSessionData(
      sessionId,
      { question: questionTheyAreAnswering, answer, difficulty: currentDifficulty, evaluation },
      evaluation
    );

    const updatedSession = await sessionService.getSession(sessionId);
    if (updatedSession.history.length >= MAX_QUESTIONS) {
      await sessionService.endSession(sessionId);
      return res.json({ evaluation, isComplete: true, message: "Interview complete!", sessionSummary: updatedSession });
    }

    const nextQuestion = await generateFollowUp(
      updatedSession.role, questionTheyAreAnswering, answer,
      evaluation.score, updatedSession.currentDifficulty, apiKey,
      !!isCodingRound, resumeContext || null, candidateName || null
    );
    await sessionService.updateCurrentQuestion(sessionId, nextQuestion);

    res.json({
      evaluation, isComplete: false, nextQuestion,
      currentQuestionNumber: updatedSession.history.length + 1,
      totalQuestions: MAX_QUESTIONS,
      sessionSummary: updatedSession,
    });
  } catch (error) {
    console.error("Error processing answer:", error);
    const mapped = mapAIError(error);
    res.status(mapped.status).json({ error: mapped.error });
  }
});

// HELP — rephrases the current question more simply, or gives a small hint
router.post("/help", requireAuth, helpLimiter, async (req, res) => {
  try {
    const { sessionId, kind, question, language, isCodingRound } = req.body || {};
    if (!sessionId || !HELP_KINDS.includes(kind)) return res.status(400).json({ error: "sessionId and a valid kind are required" });

    const session = await loadOwnedSession(sessionService, req, res, sessionId);
    if (!session) return;
    if (session.status === "completed") return res.status(400).json({ error: "Session already completed." });
    const apiKey = sessionApiKey(session);
    if (apiKey === undefined) return res.status(400).json({ error: KEY_REQUIRED });

    const asked = sessionService.answeredQuestion(session, question);
    const text = await helpWithQuestion(kind, session.role, asked, language || "English", !!isCodingRound, apiKey);
    res.json({ text });
  } catch (error) {
    console.error("help error:", error);
    const mapped = mapAIError(error);
    res.status(mapped.status).json({ error: mapped.error });
  }
});

// 3. GET SESSION
router.get("/session/:id", requireAuth, async (req, res) => {
  try {
    const session = await loadOwnedSession(sessionService, req, res, req.params.id);
    if (!session) return;
    res.json(session);
  } catch (error) {
    res.status(500).json({ error: "Database fetch failed" });
  }
});

// 4. GET ALL SESSIONS BY USER
router.get("/user/:clerkId", requireAuth, async (req, res) => {
  if (req.params.clerkId !== req.auth.userId) {
    return res.status(403).json({ error: "Forbidden" });
  }
  try {
    const sessions = await sessionService.getSessionsByUser(req.auth.userId);
    res.json(sessions);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch user profiles" });
  }
});

// 5. DELETE SESSION
router.delete("/session/:id", requireAuth, async (req, res) => {
  try {
    const owned = await loadOwnedSession(sessionService, req, res, req.params.id);
    if (!owned) return;
    const deleted = await sessionService.deleteSession(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Session not found" });
    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to delete session" });
  }
});

module.exports = router;
