const { interviewerProfile } = require("./interviewer");

// All text generation goes through Groq's OpenAI-compatible API.
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

// Returns a client using the user's own key if provided, else the platform key
function getAI(userApiKey) {
  return { apiKey: getUserKey(userApiKey) || process.env.GROQ_API_KEY?.trim() };
}

function getFirstName(resumeContext, candidateName) {
  const raw = (candidateName || resumeContext?.name || "").trim();
  if (!raw || /^unknown$/i.test(raw)) return null;
  return raw.split(/\s+/)[0];
}

function stripNamePlaceholders(text, firstName) {
  if (!text) return text;
  const name = firstName || "there";
  return text
    .replace(/\[Candidate Name\]/gi, name)
    .replace(/\[candidate'?s? name\]/gi, name)
    .replace(/\[Name\]/gi, name);
}

function extractResponseText(response) {
  if (!response) return "";
  let text = response.text;
  if (typeof text === "function") text = text();
  return String(text || "").trim();
}

// The caller's own key, or null. Routes decide separately whether a null may
// fall back to the platform key (free-interview quota) — getAI() alone would
// silently bill every request to GROQ_API_KEY.
function getUserKey(userApiKey) {
  const key = typeof userApiKey === "string" ? userApiKey.trim() : "";
  return key.length > 10 ? key : null;
}

function platformKeyAvailable() {
  const key = process.env.GROQ_API_KEY?.trim();
  return Boolean(key && key.length > 10);
}

// Order matters: best quality first, the rest are fallbacks for rate limits and
// outages (each model has its own limit). `params` hides reasoning output.
const GROQ_MODELS = [
  { model: "openai/gpt-oss-120b", params: { reasoning_effort: "low", include_reasoning: false } },
  { model: "openai/gpt-oss-20b", params: { reasoning_effort: "low", include_reasoning: false } },
  { model: "qwen/qwen3.8-27b", params: { reasoning_effort: "none" } },
];

function isAuthError(error) {
  return error?.status === 401 || error?.status === 403;
}

function isNetworkError(error) {
  const msg = `${error?.message || ""} ${error?.cause?.message || ""} ${error?.cause?.code || ""}`;
  return /fetch failed|Connect Timeout|UND_ERR|ECONN|ETIMEDOUT|ENOTFOUND|EAI_AGAIN|aborted due to timeout/i.test(msg);
}

// Worth trying the next model: limits, outages, retired models, bad JSON output.
function isRetryableError(error) {
  const status = error?.status;
  if (status === 404 || status === 413 || status === 429 || status >= 500) return true;
  return status === 400 && /decommissioned|model_not_found|json_validate_failed|failed to (generate|validate) JSON/i.test(error.message);
}

async function requestCompletion(apiKey, { model, params }, prompt, { stream, json }) {
  const response = await fetch(GROQ_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: prompt }],
      stream,
      ...(json && { response_format: { type: "json_object" } }),
      ...params,
    }),
    signal: AbortSignal.timeout(60000),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    const error = new Error(`Groq ${response.status}: ${detail.slice(0, 500)}`);
    error.status = response.status;
    throw error;
  }
  return response;
}

// Turns Groq's server-sent events into { text } chunks.
async function* readStream(body) {
  const decoder = new TextDecoder();
  let buffer = "";
  for await (const bytes of body) {
    buffer += decoder.decode(bytes, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop();
    for (const line of lines) {
      const data = line.startsWith("data:") ? line.slice(5).trim() : "";
      if (!data || data === "[DONE]") continue;
      const event = JSON.parse(data);
      if (event.error) throw new Error(`Groq stream: ${event.error.message}`);
      const text = event.choices?.[0]?.delta?.content;
      if (text) yield { text };
    }
  }
}

// Returns { text, model }, or an async iterable of { text } when streaming.
async function generateContentWithFallback(client, prompt, { stream = false, json = false } = {}) {
  let lastError;
  let networkTries = 0;
  for (const config of GROQ_MODELS) {
    try {
      const response = await requestCompletion(client.apiKey, config, prompt, { stream, json });
      if (stream) return readStream(response.body);
      const data = await response.json();
      return { text: data.choices?.[0]?.message?.content || "", model: config.model };
    } catch (error) {
      lastError = error;
      if (isNetworkError(error)) {
        networkTries += 1;
        console.warn(`Groq ${config.model} unreachable. ${networkTries < 2 ? "Retrying once…" : "Giving up."}`);
        if (networkTries >= 2) throw error;
        continue;
      }
      if (!isRetryableError(error)) throw error;
      console.warn(`Groq ${config.model} unavailable (${error.status}). Trying next model…`);
    }
  }
  throw lastError;
}

function mapAIError(error) {
  const msg = error?.message || String(error);
  if (isAuthError(error)) {
    return { status: 401, error: "The AI key was rejected. Check GROQ_API_KEY (console.groq.com/keys)." };
  }
  if (isNetworkError(error)) {
    return { status: 503, error: "Couldn't reach the AI service. Check your connection and try Start Simulation again." };
  }
  if (error?.status === 429 || error?.status === 413 || /quota|rate limit/i.test(msg)) {
    return { status: 429, error: "AI rate limit hit. Wait a minute and try again." };
  }
  if (error?.status >= 500) {
    return { status: 503, error: "The AI service is busy right now. Wait a few seconds and try Start Simulation again." };
  }
  return { status: 500, error: "AI service error. Please try again." };
}

async function generateQuestion(role, userApiKey, resumeContext = null, isCodingRound = false, candidateName = null) {
  let prompt;

  if (isCodingRound) {
    prompt = `You are a technical interviewer conducting a coding interview for a ${role} position.
Generate ONE coding problem. Include:
1. Clear problem statement
2. Input/Output format
3. Constraints
4. 1-2 examples with expected output

Output ONLY the problem. No extra commentary.`;
  } else {
    const firstName = getFirstName(resumeContext, candidateName);
    const nameLine = firstName
      ? `\n- Name: ${firstName} (use this first name in your greeting — e.g. "Hi ${firstName}," — NEVER use placeholders like [Candidate Name])`
      : `\n- Name: not provided (do NOT use [Candidate Name] or any bracket placeholders — say "thanks for joining us" without a name)`;

    const resumeSection = resumeContext
      ? `\nCandidate Profile:${nameLine}\n- Recent Role: ${resumeContext.recent_role} at ${resumeContext.recent_company}\n- Experience: ${resumeContext.years_experience} years\n- Top Skills: ${(resumeContext.top_skills || []).join(", ")}\n- Background: ${resumeContext.summary}\n\nTailor the question to their specific background and the target role.`
      : `\nCandidate Profile:${nameLine}`;

    prompt = `You are a real human interviewer having a casual but professional conversation with a candidate for a ${role} role.${resumeSection}

Start the interview naturally — like you would in a real Zoom call or in-person interview. Sound warm, human, and direct.

Rules:
- ONE concept, easy-to-medium difficulty
- 1-2 sentences max
- Sound like a person, not a textbook
- Do NOT say "As an AI" or "As your interviewer" — just talk naturally
- NEVER output bracket placeholders like [Candidate Name] — use the real name or skip the name
- Output ONLY what the interviewer says (the question itself)`;
  }

  try {
    const client = getAI(userApiKey);
    const response = await generateContentWithFallback(client, prompt);
    const firstName = getFirstName(resumeContext, candidateName);
    const text = extractResponseText(response);
    if (!text) throw new Error("AI returned an empty response");
    return stripNamePlaceholders(text, firstName);
  } catch (error) {
    console.error("AI Error:", error);
    throw error;
  }
}

function getLangInstruction(language) {
  if (language === "Hindi") return "\n\nLANGUAGE: Respond entirely in Hindi (Devanagari script). Technical terms (like API, recursion, SQL) can stay in English but everything else must be Hindi.";
  if (language === "Hinglish") return "\n\nLANGUAGE: Respond in Hinglish — a natural mix of Hindi and English the way Indian engineers actually talk in interviews. Example: 'Okay so tell me, tumhara last project mein kya kiya tha? Koi specific challenge tha jo interesting laga?'";
  return ""; // English — default
}

function postingLine(jobDescription) {
  const text = String(jobDescription || "").trim().slice(0, 1500);
  if (!text) return "";
  return `\n\nJob posting the candidate applied to. Ask about its actual requirements, not a generic version of the title:\n${text}`;
}

function buildQuestionPrompt(role, resumeContext, isCodingRound, candidateName, drillFocus = null, language = "English", jobDescription = "") {
  const langLine = getLangInstruction(language);

  if (isCodingRound) {
    const drillLine = drillFocus
      ? `\nFocus: This is a targeted drill. Design the problem to specifically test: "${drillFocus}".`
      : "";
    return `You are a technical interviewer conducting a coding interview for a ${role} position.${drillLine}${postingLine(jobDescription)}${langLine}
Generate ONE coding problem of easy-to-medium difficulty, the kind a fresher can solve in 15 minutes. Include:
1. Clear problem statement
2. Input/Output format
3. Constraints
4. 1-2 examples with expected output

Output ONLY the problem. No extra commentary.`;
  }

  const firstName = getFirstName(resumeContext, candidateName);
  const nameLine = firstName
    ? `\n- Name: ${firstName} (use their first name naturally in your greeting — NEVER use placeholders like [Candidate Name])`
    : `\n- Name: not provided (do NOT use [Candidate Name] or any bracket placeholder — just skip the name)`;
  const resumeSection = resumeContext
    ? `\nCandidate:${nameLine}\n- Recent Role: ${resumeContext.recent_role} at ${resumeContext.recent_company}\n- Experience: ${resumeContext.years_experience} years\n- Skills: ${(resumeContext.top_skills || []).join(", ")}\n- Background: ${resumeContext.summary}\n\nTailor your opening question to their specific background.`
    : `\nCandidate:${nameLine}`;
  const drillLine = drillFocus
    ? `\n\nDRILL: Open with a question that directly probes the candidate's weakness in: "${drillFocus}". Be natural — don't mention it's a drill.`
    : "";

  return `You are a real human interviewer on a Zoom call for a ${role} role.${interviewerProfile(role, language)}${resumeSection}${postingLine(jobDescription)}${drillLine}${langLine}

Open the interview like a friendly, real person: greet them, say your first name (for example "I'm Jojo"), thank them for coming in, then ease into your first question.

Difficulty of this first question: MEDIUM, on the gentle side. It's a warm-up.
- Ask about one common concept for this role, or something they've built or enjoyed working on
- A prepared fresher should be able to start answering right away
- No large-scale system design, rare edge cases, trivia, or several requirements packed together, even if your interview style is strict

How you talk:
- Use contractions and everyday words, the way people speak out loud
- Short sentences. No corporate-speak

HARD RULES — breaking any of these is failure:
- NEVER say: "Great question!", "Excellent!", "Certainly!", "Of course!", "Absolutely!", "That's interesting!", "Sure thing!", "As an interviewer", "As an AI"
- Do NOT use exclamation marks for praise
- Introduce yourself in a few words only, no speech about your job
- The candidate can see ONLY this message. There is no earlier chat, doc, link, screen share, or problem statement.
- NEVER say a problem was "sent in the chat", "shared already", "on the screen", or "in the doc". Ask the real question here.
- This is a spoken interview, NOT a coding round. Never give a coding problem or ask them to write code. Ask about concepts, experience, or how they would approach something.
- Greeting plus exactly ONE question, under 45 words in total.
- Plain text only, because it is read aloud: no markdown, headings, lists, code, or examples with input/output.
- Output ONLY what the interviewer says`
}

async function* streamQuestionChunks(role, userApiKey, resumeContext = null, isCodingRound = false, candidateName = null, drillFocus = null, language = "English", jobDescription = "") {
  const prompt = buildQuestionPrompt(role, resumeContext, isCodingRound, candidateName, drillFocus, language, jobDescription);
  const firstName = getFirstName(resumeContext, candidateName);
  const client = getAI(userApiKey);
  const stream = await generateContentWithFallback(client, prompt, { stream: true });
  for await (const chunk of stream) {
    const raw = typeof chunk.text === "function" ? chunk.text() : (chunk.text || "");
    if (raw) yield stripNamePlaceholders(raw, firstName);
  }
}

module.exports = {
  generateQuestion,
  streamQuestionChunks,
  buildQuestionPrompt,
  getLangInstruction,
  getAI,
  getFirstName,
  stripNamePlaceholders,
  extractResponseText,
  getUserKey,
  platformKeyAvailable,
  mapAIError,
  generateContentWithFallback,
};
