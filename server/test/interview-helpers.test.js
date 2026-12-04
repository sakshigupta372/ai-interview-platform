const assert = require("assert");
const { rateLimit } = require("../middleware/rateLimit");
const { messagesFromSession, questionNumberFromChat } = require("../../client/lib/resumeInterview.js");

function runLimiter(limiter, userId) {
  return new Promise((resolve) => {
    const req = { auth: { userId }, ip: "1.1.1.1" };
    const res = {
      statusCode: 200,
      setHeader() {},
      status(code) { this.statusCode = code; return this; },
      json() { resolve(this.statusCode); },
    };
    limiter(req, res, () => resolve(200));
  });
}

(async () => {
  const limiter = rateLimit({ windowMs: 60_000, max: 2, key: (req) => req.auth?.userId });
  assert.strictEqual(await runLimiter(limiter, "a"), 200);
  assert.strictEqual(await runLimiter(limiter, "a"), 200);
  assert.strictEqual(await runLimiter(limiter, "a"), 429);
  assert.strictEqual(await runLimiter(limiter, "b"), 200, "a second user is not blocked by the first");

  const fresh = messagesFromSession({ currentQuestion: "Q1", history: [] });
  assert.strictEqual(fresh.length, 1);
  assert.strictEqual(fresh[0].text, "Q1");

  const mid = messagesFromSession({
    currentQuestion: "Q2",
    history: [{ question: "Q1", answer: "A1", evaluation: { score: 6 } }],
  });
  assert.deepStrictEqual(mid.map((m) => m.role), ["ai", "user", "ai"]);
  assert.strictEqual(mid[1].evaluation.score, 6);
  assert.strictEqual(questionNumberFromChat(mid), 2);

  const five = questionNumberFromChat(Array.from({ length: 6 }, () => ({ role: "ai" })));
  assert.strictEqual(five, 5);

  console.log("interview-helpers.test.js OK");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
