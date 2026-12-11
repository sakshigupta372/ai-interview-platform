const { getAI, extractResponseText, getLangInstruction, generateContentWithFallback } = require("./llm");

// Helper: sleep for ms milliseconds
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function evaluateAnswer(question, answer, currentDifficulty = "Medium", userApiKey = null, isCodingRound = false, language = "English") {
  const langLine = getLangInstruction(language);

  const prompt = isCodingRound ? `
You are a senior engineer doing a code review on a candidate's solution.${langLine}

Problem: ${question}
Their code:
${answer}

Be specific and encouraging. This is a fresher, so judge whether the solution works, not whether it matches one exact answer:
- Any correct approach scores at least 7, even if it isn't the fastest
- A right idea with small bugs or syntax slips scores 5-7
- No real attempt scores 0-2

Return ONLY valid JSON. No markdown, no extra text.

{
  "score": <0-10>,
  "correctness": "<one sentence: does it work? any bugs or edge cases missed?>",
  "clarity": "<one sentence on readability — naming, structure, comments>",
  "confidence": "<one sentence inference from their approach and code style>",
  "suggestions": "<the single most useful thing they should fix or improve, phrased like a code review comment>",
  "ideal_answer": "<a clean, optimal solution with a one-line explanation of the key insight>",
  "detected_strengths": ["<specific thing they did well>"],
  "detected_weaknesses": ["<specific gap or mistake>"],
  "suggested_next_difficulty": "<'Easy' | 'Medium' | 'Hard'>",
  "time_complexity": "<Big-O of their solution>",
  "space_complexity": "<Big-O of their solution>"
}
` : `
You are a kind, experienced interviewer scoring a fresher's spoken answer in a ${currentDifficulty}-level mock interview. Your job is to find out whether they understand, and to help them improve.${langLine}

Question: ${question}
Their answer: ${answer}

The question may start with a short greeting or reaction. Score only what is actually being asked.

How to judge:
1. Work out the main idea a correct answer needs.
2. Check whether the candidate shows that idea in ANY words. There is no single exact answer, so never compare against a textbook definition or expect particular keywords.
3. Give credit for everything that is right, including their own examples, project experience, or a different but sensible approach.
4. Score using this scale.

Scale:
- 9-10: main idea is right and they add a reason, example or detail
- 8: main idea is clearly right, even if short
- 6-7: mostly right, with something important missing or slightly confused
- 4-5: some understanding, but the main idea is only partly there
- 2-3: mostly wrong or off topic
- 0-1: no attempt, such as "I don't know", or nothing related

Be generous about delivery:
- The answer was usually typed by voice recognition. Ignore spelling, grammar, filler words, repetition and misheard words when the meaning is clear
- Simple English, Hindi or Hinglish is fine, and short answers can score high
- Never take marks off for details, edge cases or advanced points the question didn't ask for
- When you're torn between two scores, give the higher one
- Stay honest: a wrong idea is still wrong, even if it sounds confident

For feedback, speak to the candidate as "you", mention what they got right first, and keep it encouraging.

Return ONLY valid JSON. No markdown, no extra text.

{
  "score": <integer 0-10 using the scale above>,
  "correctness": "<one friendly sentence on what you got right and anything that was wrong>",
  "clarity": "<one sentence on how clearly they explained it>",
  "confidence": "<one sentence reading their confidence from tone and structure>",
  "suggestions": "<one specific, encouraging tip that would make the answer even better>",
  "ideal_answer": "<a concise model answer that a strong candidate would give — conversational, not textbook>",
  "detected_strengths": ["<specific thing they did well>", "<another if applicable>"],
  "detected_weaknesses": ["<specific gap>", "<another if applicable>"],
  "suggested_next_difficulty": "<'Easy' | 'Medium' | 'Hard'>"
}
`;

  // These two lists show up on the English dashboard, whatever language the interview is in.
  const fullPrompt = langLine
    ? `${prompt}\nException to the language rule: write every item in "detected_strengths" and "detected_weaknesses" in short, simple English.`
    : prompt;

  // Retry up to 3 times with exponential backoff for 429 rate limits
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const client = getAI(userApiKey);
      const response = await generateContentWithFallback(client, fullPrompt, { json: true });

      let textData = extractResponseText(response);

      const firstBrace = textData.indexOf("{");
      const lastBrace = textData.lastIndexOf("}");

      if (firstBrace === -1 || lastBrace === -1) {
        throw new Error("AI did not return a valid JSON object.");
      }

      const cleanedText = textData.substring(firstBrace, lastBrace + 1);
      return JSON.parse(cleanedText);

    } catch (error) {
      const isRateLimit = error?.status === 429 || error?.message?.includes("429") || error?.message?.includes("quota");
      const badJson = error instanceof SyntaxError;

      if ((isRateLimit || badJson) && attempt < 3) {
        const waitTime = attempt * 8000; // 8s, then 16s
        console.warn(`⚠️  AI call failed. Retrying in ${waitTime / 1000}s... (attempt ${attempt}/3)`);
        await sleep(waitTime);
        continue;
      }

      // If answer is too short/garbage, return a graceful fallback instead of crashing
      if (answer.trim().split(/\s+/).length < 5) {
        console.warn("Answer too short — returning fallback evaluation.");
        return {
          score: 1,
          correctness: "The answer was too brief to evaluate properly.",
          clarity: "Very low clarity — no substantive content provided.",
          confidence: "Cannot assess confidence from this response.",
          suggestions: "Please provide a detailed, structured answer of at least a few sentences.",
          ideal_answer: "A complete answer should address the concept, provide an example, and cover edge cases.",
          detected_strengths: [],
          detected_weaknesses: ["Extremely brief response", "No technical depth shown"],
          suggested_next_difficulty: "Easy",
          ...(isCodingRound && { time_complexity: "N/A", space_complexity: "N/A" })
        };
      }

      console.error("Evaluation Error:", error.message || error);
      throw new Error("Failed to evaluate answer");
    }
  }
}

module.exports = { evaluateAnswer };
