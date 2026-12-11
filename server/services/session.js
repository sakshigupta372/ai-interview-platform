const { v4: uuidv4 } = require("uuid");
const SessionModel = require("../models/session.model");

async function createSession(role, clerkId = null, { usesPlatformKey = false, jobDescription = "" } = {}) {
  const sessionId = uuidv4();
  const session = new SessionModel({
    sessionId,
    clerkId,
    role,
    jobDescription: String(jobDescription || "").slice(0, 4000),
    usesPlatformKey,
    history: [],
    status: "active",
    currentDifficulty: "Medium",
    globalStrengths: [],
    globalWeaknesses: []
  });
  await session.save();
  return session;
}

async function getSession(sessionId) {
  return await SessionModel.findOne({ sessionId });
}

async function updateSessionData(sessionId, historyItem, evaluation) {
  const session = await SessionModel.findOne({ sessionId });
  if (!session) return null;

  const newStrengths = [...new Set([...session.globalStrengths, ...(evaluation.detected_strengths || [])])];
  const newWeaknesses = [...new Set([...session.globalWeaknesses, ...(evaluation.detected_weaknesses || [])])];
  const nextDifficulty = evaluation.suggested_next_difficulty || session.currentDifficulty;

  return await SessionModel.findOneAndUpdate(
    { sessionId },
    { 
      $push: { history: historyItem },
      $set: { 
        currentDifficulty: nextDifficulty,
        globalStrengths: newStrengths,
        globalWeaknesses: newWeaknesses
      }
    },
    { returnDocument: 'after' }
  );
}

async function markUsesPlatformKey(sessionId) {
  return await SessionModel.updateOne({ sessionId }, { usesPlatformKey: true });
}

async function updateCurrentQuestion(sessionId, currentQuestion) {
  const session = await SessionModel.findOne({ sessionId });
  if (!session) return null;
  session.previousQuestion = session.currentQuestion;
  session.currentQuestion = currentQuestion;
  return await session.save();
}

// The next question is generated while the last answer is still being scored, so
// "current" may have moved on. Trust the client's choice only if we really asked it.
function answeredQuestion(session, claimed) {
  if (claimed && claimed === session.previousQuestion) return session.previousQuestion;
  return session.currentQuestion;
}

async function endSession(sessionId) {
  return await SessionModel.findOneAndUpdate(
    { sessionId },
    { status: "completed" },
    { returnDocument: 'after' }
  );
}

async function getSessionsByUser(clerkId) {
  return await SessionModel.find({ clerkId }).sort({ createdAt: -1 });
}

async function deleteSession(sessionId) {
  return await SessionModel.findOneAndDelete({ sessionId });
}

module.exports = { answeredQuestion, createSession, getSession, updateSessionData, updateCurrentQuestion, markUsesPlatformKey, endSession, getSessionsByUser, deleteSession };
