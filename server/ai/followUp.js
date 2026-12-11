const { getAI, getFirstName, stripNamePlaceholders, extractResponseText, getLangInstruction, generateContentWithFallback } = require("./llm");
const { interviewerProfile } = require("./interviewer");

async function generateFollowUp(role, previousQuestion, userAnswer, evaluationScore, difficulty, userApiKey = null, isCodingRound = false, resumeContext = null, candidateName = null) {
  const firstName = getFirstName(resumeContext, candidateName);
  const prompt = isCodingRound ? `
You are a technical interviewer conducting a coding interview for a ${role} position.

Previous Problem: "${previousQuestion}"
Candidate's Code: "${userAnswer.substring(0, 500)}"
Score: ${evaluationScore}/10
Target Difficulty: ${difficulty}

Generate the NEXT coding problem at ${difficulty} level.
- If they scored well (7+): introduce a harder variation or new concept
- If they scored okay (4-6): try a related but slightly different problem
- If they struggled (<4): simplify and give a more approachable problem

Output ONLY the next coding problem with its examples. No extra text.
` : `
You are a human interviewer having a real conversation with a candidate for a ${role} role.

What just happened:
- You asked: "${previousQuestion}"
- They answered: "${userAnswer}"
- Their score internally: ${evaluationScore}/10
- Next difficulty target: ${difficulty}

Now respond like a real interviewer would — naturally react to what they said, then ask the next question.

How to sound human:
- If they did well (score 7+): briefly acknowledge it ("Nice, that's right." / "Good." / "Yeah exactly.") then go deeper
- If they were okay (score 4-6): neutral transition ("Okay, let's move on." / "Got it, let's try another one.")
- If they struggled (score below 4): be encouraging ("No worries, let's try a different angle." / "Let's simplify a bit.")
- Keep reactions SHORT — 1 sentence max, then ask the question
- ONE question only, concise, match the ${difficulty} level
- Sound like a person on a video call, not a formal document
- Output ONLY what the interviewer says next (reaction + question), nothing else
${firstName ? `- You may use the candidate's first name (${firstName}) naturally — never [Candidate Name]` : "- Do not use name placeholders like [Candidate Name]"}
`;

  try {
    const client = getAI(userApiKey);
    const response = await generateContentWithFallback(client, prompt);
    
    const text = extractResponseText(response);
    if (!text) throw new Error("AI returned an empty response");
    return stripNamePlaceholders(text, firstName);
  } catch (error) {
    console.error("Follow-Up Error:", error);
    throw error;
  }
}

function buildFollowUpPrompt(role, previousQuestion, userAnswer, evaluationScore, difficulty, isCodingRound, firstName, language = "English") {
  const langLine = getLangInstruction(language);

  if (isCodingRound) {
    return `You are a technical interviewer conducting a coding interview for a ${role} position.${langLine}

Previous Problem: "${previousQuestion}"
Candidate's Code: "${userAnswer.substring(0, 500)}"
Score: ${evaluationScore}/10
Target Difficulty: ${difficulty}

Generate the NEXT coding problem at ${difficulty} level.
- Score 7+: introduce a harder variation or new concept
- Score 4-6: related but slightly different problem
- Score <4: simpler, more approachable problem

Output ONLY the problem statement with examples. No extra text.`;
  }

  return `You are a human interviewer on a Zoom call for a ${role} role.${interviewerProfile(role, language)}${langLine}

What just happened:
- You asked: "${previousQuestion}"
- They said: "${userAnswer.substring(0, 600)}"
- Internal score: ${evaluationScore}/10
- Next difficulty: ${difficulty}

Reply in under 45 words: a short reaction to what they actually said, then ONE question that follows from it.

Stay connected to them:
- Listen like a person. Your reaction must mention something from THEIR answer, in their own words
- Your next question should grow out of that same thing, not jump to an unrelated topic
- If they share a feeling ("I'm nervous", "sorry, I'm blanking"), respond to that first

If they're struggling (they say they don't know, they're nervous or stuck, the answer is only a few words, or it's "Time up."):
- Calm them down first, kindly, like "Hey, that's completely okay. Take a breath, there's no rush."
- Then ask a much easier question about the same topic, and you may give a small hint
- Never make them feel judged, even if your interview style is strict

Difficulty levels (these are for a fresher):
- Easy: a basic definition or an example from their own experience
- Medium: how or why they'd use a common concept
- Hard: one step deeper, such as a simple trade-off. Never expert-level or trick questions

How you talk:
- Pick up one specific detail from their answer, e.g. "Oh, so you went with MongoDB there. What made you pick it over SQL?"
- Never claim they said something they didn't
- You've already introduced yourself, so don't say your name again
- Use contractions and everyday words, the way people speak out loud
- Vary how you begin ("Hmm, okay.", "Oh, interesting.", "Right, so...", "Fair enough."). Don't always start the same way

HARD RULES:
- NEVER say: "Great answer!", "Excellent!", "That's impressive!", "Perfect!", "Absolutely!", "Of course!", "Certainly!"
- The score is private and may be from an earlier answer, so judge mainly from what they just said. Good answer: go one step deeper. Partial answer: ask for an example. Weak answer: reassure them and ask something simpler
- Match ${difficulty} difficulty
- The candidate can see ONLY this conversation. Never refer to a problem, doc, or message that is not already written above.
- This is a spoken interview, NOT a coding round. Never give a coding problem or ask them to write code. Ask about concepts, experience, or how they would approach something.
- Plain text only, because it is read aloud: no markdown, headings, lists, code, or examples with input/output.
- Output ONLY the spoken line — nothing else
- Ask one simple thing, never a two-part question
${firstName ? `- Use "${firstName}" only if it fits — never [Candidate Name]` : "- Skip the name — no placeholders"}${langLine}`;
}

async function* streamFollowUpChunks(role, previousQuestion, userAnswer, evaluationScore, difficulty, userApiKey = null, isCodingRound = false, resumeContext = null, candidateName = null, language = "English", jobDescription = "") {
  const firstName = getFirstName(resumeContext, candidateName);
  let prompt = buildFollowUpPrompt(role, previousQuestion, userAnswer, evaluationScore, difficulty, isCodingRound, firstName, language);
  const posting = String(jobDescription || "").trim().slice(0, 1200);
  if (posting) prompt += `\n\nKeep the follow-up relevant to this job posting:\n${posting}`;
  const client = getAI(userApiKey);
  const stream = await generateContentWithFallback(client, prompt, { stream: true });
  for await (const chunk of stream) {
    const raw = typeof chunk.text === "function" ? chunk.text() : (chunk.text || "");
    if (raw) yield stripNamePlaceholders(raw, firstName);
  }
}

module.exports = { generateFollowUp, streamFollowUpChunks };
