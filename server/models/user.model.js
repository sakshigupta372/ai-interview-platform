const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({
  clerkId: { type: String, required: true, unique: true },
  role: { type: String, enum: ["student", "faculty", "admin"], default: "student" },
  freeInterviewsUsed: { type: Number, default: 0, min: 0 },
  lastActiveAt: { type: Date, default: Date.now },
}, { timestamps: true });

module.exports = mongoose.model("User", UserSchema);
