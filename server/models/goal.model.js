const mongoose = require("mongoose");

const GoalSchema = new mongoose.Schema({
  clerkId: { type: String, required: true, index: true },
  role: { type: String, required: true, maxlength: 80 },
  company: { type: String, default: "Agnostic", maxlength: 80 },
  jobDescription: { type: String, default: "", maxlength: 4000 },
  resumeLabel: { type: String, default: "", maxlength: 120 },
}, { timestamps: true });

module.exports = mongoose.model("Goal", GoalSchema);
