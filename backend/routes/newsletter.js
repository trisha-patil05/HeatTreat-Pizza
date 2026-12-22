const express    = require("express");
const Subscriber = require("../models/Subscriber");
const { protect, isAdmin } = require("../middleware/authMiddleware");

const router   = express.Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /api/newsletter/subscribe  { email }
router.post("/subscribe", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    if (!EMAIL_RE.test(email) || email.length > 120)
      return res.status(400).json({ message: "Valid email address daalo" });

    // Pehle se subscribed ho to bhi success (kisi ka email leak na ho)
    await Subscriber.updateOne({ email }, { $setOnInsert: { email } }, { upsert: true });
    return res.status(201).json({ message: "Subscribed successfully!" });
  } catch (err) {
    console.error("NEWSLETTER ERROR:", err);
    return res.status(500).json({ message: "Subscribe nahi ho paya. Thodi der baad try karo." });
  }
});

// ───────── Admin only ─────────

// GET /api/newsletter/admin — subscribers ki list (latest 1000) + total
router.get("/admin", protect, isAdmin, async (req, res) => {
  try {
    const [subscribers, total] = await Promise.all([
      Subscriber.find().sort({ createdAt: -1 }).limit(1000).select("email createdAt"),
      Subscriber.countDocuments(),
    ]);
    return res.status(200).json({ subscribers, total });
  } catch (err) {
    return res.status(500).json({ message: "Subscribers load nahi ho paye" });
  }
});

// DELETE /api/newsletter/admin/:id
router.delete("/admin/:id", protect, isAdmin, async (req, res) => {
  try {
    const deleted = await Subscriber.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Subscriber nahi mila" });
    return res.status(200).json({ success: true });
  } catch (err) {
    if (err.name === "CastError") return res.status(404).json({ message: "Subscriber nahi mila" });
    return res.status(500).json({ message: "Delete nahi ho paya" });
  }
});

module.exports = router;