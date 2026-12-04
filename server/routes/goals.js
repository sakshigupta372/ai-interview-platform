const express = require("express");
const router = express.Router();
const Goal = require("../models/goal.model");
const { requireAuth } = require("../middleware/auth");

const MAX_GOALS = 12;

function clean(body) {
  const role = String(body.role || "").replace(/\s+/g, " ").trim().slice(0, 80);
  const company = String(body.company || "Agnostic").replace(/\s+/g, " ").trim().slice(0, 80) || "Agnostic";
  const jobDescription = String(body.jobDescription || "").trim().slice(0, 4000);
  const resumeLabel = String(body.resumeLabel || "").replace(/\s+/g, " ").trim().slice(0, 120);
  return { role, company, jobDescription, resumeLabel };
}

router.get("/", requireAuth, async (req, res) => {
  try {
    const goals = await Goal.find({ clerkId: req.auth.userId }).sort({ updatedAt: -1 }).limit(MAX_GOALS).lean();
    res.json({ goals });
  } catch (error) {
    console.error("goals list error:", error);
    res.status(500).json({ error: "Could not load saved applications." });
  }
});

router.post("/", requireAuth, async (req, res) => {
  const fields = clean(req.body);
  if (!fields.role) return res.status(400).json({ error: "A target role is required." });
  try {
    const count = await Goal.countDocuments({ clerkId: req.auth.userId });
    if (count >= MAX_GOALS) {
      return res.status(400).json({ error: `You can save ${MAX_GOALS} applications. Delete one first.` });
    }
    const goal = await Goal.create({ clerkId: req.auth.userId, ...fields });
    res.json({ goal });
  } catch (error) {
    console.error("goal create error:", error);
    res.status(500).json({ error: "Could not save this application." });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const goal = await Goal.findOneAndDelete({ _id: req.params.id, clerkId: req.auth.userId });
    if (!goal) return res.status(404).json({ error: "Application not found." });
    res.json({ ok: true });
  } catch (error) {
    console.error("goal delete error:", error);
    res.status(500).json({ error: "Could not delete this application." });
  }
});

module.exports = router;
