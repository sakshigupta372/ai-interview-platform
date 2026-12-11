const { getAI, extractResponseText, getLangInstruction, generateContentWithFallback } = require("./llm");
const { interviewerProfile } = require("./interviewer");

const TASKS = {
  simpler: "Ask the same thing again in much easier words, with an everyday example if it helps. Ask only one simple question.",
  hint: "Give ONE small hint that gets them started. Do not give the answer away, and do not ask a new question.",
};

function buildHelpPrompt(kind, role, question, language = "English", isCodingRound = false) {
  const langLine = getLangInstruction(language);
  const profile = isCodingRound ? "" : interviewerProfile(role, language);
  return `You are a kind interviewer helping a fresher who is stuck in a mock interview for a ${role} role.${profile}${langLine}

The question you asked: "${String(question).slice(0, 1500)}"

${TASKS[kind]}

Rules:
- Under 35 words, warm and natural, the way a person speaks
- Plain text only, because it is read aloud: no markdown, lists or code
- Do not greet them or say your name
- Output ONLY what you say to them${langLine}`;
}

async function helpWithQuestion(kind, role, question, language, isCodingRound, userApiKey = null) {
  const client = getAI(userApiKey);
  const response = await generateContentWithFallback(client, buildHelpPrompt(kind, role, question, language, isCodingRound));
  const text = extractResponseText(response).trim();
  if (!text) throw new Error("AI returned an empty response");
  return text;
}

module.exports = { helpWithQuestion, buildHelpPrompt, HELP_KINDS: Object.keys(TASKS) };
