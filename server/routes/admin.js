const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const { createClerkClient } = require("@clerk/backend");
const { requireAuth } = require("../middleware/auth");
const User = require("../models/user.model");
const Session = require("../models/session.model");
const { shortRole } = require("../services/mentor");

const ROLES = ["student", "faculty", "admin"];

function allowList() {
  return (process.env.ADMIN_CLERK_IDS || "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
}

function clerkClient() {
  return createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });
}

async function envAdmin(userId) {
  const allowed = allowList();
  if (!allowed.length) return "empty";
  if (allowed.includes(userId)) return "yes";
  const emails = allowed.filter((v) => v.includes("@")).map((v) => v.toLowerCase());
  if (!emails.length) return "no";
  const user = await clerkClient().users.getUser(userId);
  const owned = (user.emailAddresses || []).map((e) => String(e.emailAddress || "").toLowerCase());
  return owned.some((email) => emails.includes(email)) ? "yes" : "no";
}

async function viewerRole(userId) {
  const fromEnv = await envAdmin(userId);
  if (fromEnv === "yes") {
    await User.updateOne({ clerkId: userId }, { $set: { role: "admin", lastActiveAt: new Date() } }, { upsert: true });
    return "admin";
  }
  const user = await User.findOne({ clerkId: userId }).select("role").lean();
  if (user?.role === "faculty" || user?.role === "admin") return user.role;
  return "student";
}

async function requireStaff(req, res, next) {
  try {
    const role = await viewerRole(req.auth.userId);
    if (role === "student") {
      return res.status(403).json({
        error: "This desk is for faculty and admins.",
        yourId: req.auth.userId,
      });
    }
    req.staffRole = role;
    next();
  } catch (error) {
    console.error("staff check error:", error);
    res.status(500).json({ error: "Could not verify this account.", yourId: req.auth.userId });
  }
}

function accountName(profile, clerkId) {
  if (profile?.name) return profile.name;
  if (profile?.email) return profile.email;
  return clerkId.slice(0, 14);
}

async function profilesFor(ids) {
  const map = {};
  const unique = [...new Set(ids.filter(Boolean))].slice(0, 100);
  if (!unique.length) return map;
  const clerk = clerkClient();
  try {
    const list = await clerk.users.getUserList({ userId: unique, limit: 100 });
    const rows = list.data || list;
    for (const user of rows) {
      const email = user.emailAddresses?.find((e) => e.id === user.primaryEmailAddressId)?.emailAddress
        || user.emailAddresses?.[0]?.emailAddress
        || "";
      const name = [user.firstName, user.lastName].filter(Boolean).join(" ");
      map[user.id] = { name, email };
    }
  } catch (error) {
    console.error("clerk list error:", error.message);
  }
  for (const id of unique) {
    if (map[id]) continue;
    try {
      const user = await clerk.users.getUser(id);
      const email = user.emailAddresses?.[0]?.emailAddress || "";
      map[id] = { name: [user.firstName, user.lastName].filter(Boolean).join(" "), email };
    } catch {
      map[id] = { name: "", email: "" };
    }
  }
  return map;
}

function scoreOf(session) {
  const scores = (session.history || []).map((h) => h?.evaluation?.score).filter((n) => typeof n === "number");
  if (!scores.length) return null;
  return Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1));
}

router.get("/summary", requireAuth, requireStaff, async (req, res) => {
  try {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [users, sessions] = await Promise.all([
      User.find().sort({ lastActiveAt: -1 }).limit(100).lean(),
      Session.find().sort({ createdAt: -1 }).limit(80).select("sessionId clerkId role status createdAt history").lean(),
    ]);
    const profiles = await profilesFor(users.map((u) => u.clerkId));
    const byUser = {};
    for (const session of sessions) {
      if (!session.clerkId) continue;
      const bucket = byUser[session.clerkId] || { interviews: 0, scores: [] };
      bucket.interviews += 1;
      const avg = scoreOf(session);
      if (avg != null) bucket.scores.push(avg);
      byUser[session.clerkId] = bucket;
    }

    const people = users.map((user) => {
      const profile = profiles[user.clerkId] || {};
      const stats = byUser[user.clerkId] || { interviews: 0, scores: [] };
      const avg = stats.scores.length
        ? Number((stats.scores.reduce((a, b) => a + b, 0) / stats.scores.length).toFixed(1))
        : null;
      return {
        clerkId: user.clerkId,
        name: accountName(profile, user.clerkId),
        email: profile.email || "",
        role: user.role || "student",
        freeInterviewsUsed: user.freeInterviewsUsed || 0,
        lastActiveAt: user.lastActiveAt,
        interviews: stats.interviews,
        avg,
      };
    });

    const visible = req.staffRole === "admin" ? people : people.filter((p) => p.role === "student");
    const visibleIds = new Set(visible.map((p) => p.clerkId));
    const interviews = sessions
      .filter((s) => req.staffRole === "admin" || visibleIds.has(s.clerkId))
      .slice(0, 40)
      .map((s) => {
        const person = people.find((p) => p.clerkId === s.clerkId);
        return {
          sessionId: s.sessionId,
          name: person?.name || "Unknown",
          email: person?.email || "",
          accountRole: person?.role || "student",
          target: shortRole(s.role) || "Interview",
          status: (s.history || []).length ? s.status : "not started",
          createdAt: s.createdAt,
          questions: (s.history || []).length,
          avg: scoreOf(s),
        };
      });

    const students = people.filter((p) => p.role === "student");
    const scored = interviews.map((s) => s.avg).filter((n) => n != null);
    const todayCount = interviews.filter((s) => new Date(s.createdAt) >= since).length;
    res.json({
      viewerRole: req.staffRole,
      db: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
      counts: {
        students: students.length,
        faculty: people.filter((p) => p.role === "faculty").length,
        admins: people.filter((p) => p.role === "admin").length,
        interviews: interviews.length,
        startedToday: todayCount,
        avg: scored.length ? Number((scored.reduce((a, b) => a + b, 0) / scored.length).toFixed(1)) : null,
      },
      people: visible,
      interviews,
    });
  } catch (error) {
    console.error("admin summary error:", error);
    res.status(500).json({ error: "Could not load the faculty desk." });
  }
});

router.patch("/users/:clerkId/role", requireAuth, async (req, res, next) => {
  const role = await viewerRole(req.auth.userId).catch(() => "student");
  if (role !== "admin") return res.status(403).json({ error: "Only an admin can change roles." });
  req.staffRole = role;
  next();
}, async (req, res) => {
  const role = String(req.body.role || "");
  if (!ROLES.includes(role)) return res.status(400).json({ error: "Role must be student, faculty, or admin." });
  if (req.params.clerkId === req.auth.userId && role !== "admin") {
    return res.status(400).json({ error: "You can't remove your own admin access." });
  }
  try {
    const user = await User.findOneAndUpdate(
      { clerkId: req.params.clerkId },
      { $set: { role } },
      { returnDocument: "after" }
    );
    if (!user) return res.status(404).json({ error: "Account not found." });
    res.json({ ok: true, role: user.role });
  } catch (error) {
    console.error("role update error:", error);
    res.status(500).json({ error: "Could not update that role." });
  }
});

module.exports = router;
