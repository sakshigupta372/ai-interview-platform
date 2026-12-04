// Rebuild the chat from a saved session. History holds answered turns;
// currentQuestion is the one still waiting for an answer.
function messagesFromSession(session) {
  const msgs = [];
  const history = Array.isArray(session?.history) ? session.history : [];
  for (const item of history) {
    if (item?.question) msgs.push({ role: "ai", text: item.question });
    if (item?.answer) msgs.push({ role: "user", text: item.answer, evaluation: item.evaluation });
  }
  const lastAnswered = history.length ? history[history.length - 1]?.question : null;
  if (session?.currentQuestion && session.currentQuestion !== lastAnswered) {
    msgs.push({ role: "ai", text: session.currentQuestion, isInitial: history.length === 0 });
  }
  return msgs;
}

const QUESTIONS_PER_INTERVIEW = 5;

function questionNumberFromChat(chatHistory) {
  const asked = (chatHistory || []).filter((m) => m.role === "ai").length;
  return Math.min(QUESTIONS_PER_INTERVIEW, Math.max(1, asked));
}

module.exports = { messagesFromSession, questionNumberFromChat, QUESTIONS_PER_INTERVIEW };
