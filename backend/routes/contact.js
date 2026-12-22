const express        = require("express");
const ContactMessage = require("../models/ContactMessage");
const { validateContact } = require("../utils/validateContact");
const { protect, isAdmin } = require("../middleware/authMiddleware");

const router = express.Router();
const STATUSES = ["new", "read", "resolved"];

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Admin ko email (best-effort). Reply-To = customer ka email, to "Reply" dabate hi customer ko jaata hai.
// ⚠️ Customer ko auto-reply jaan-boojh ke nahi bheja — warna koi bhi kisi ka bhi email daal ke spam karwa sakta hai.
function notifyAdmin(msg) {
  const { EMAIL_USER, EMAIL_PASS, ADMIN_EMAIL } = process.env;
  if (!EMAIL_USER || !EMAIL_PASS) return Promise.resolve();
  const nodemailer  = require("nodemailer");
  const transporter = nodemailer.createTransport({ service: "gmail", auth: { user: EMAIL_USER, pass: EMAIL_PASS } });
  const oneLine = (msg.subject || "Contact form").replace(/[\r\n]+/g, " ").slice(0, 80);

  return transporter.sendMail({
    from: `"HeatTreat Contact" <${EMAIL_USER}>`,
    to: ADMIN_EMAIL || EMAIL_USER,
    replyTo: msg.email,
    subject: `📩 New message: ${oneLine}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:520px">
        <h2 style="color:#f97316">🍕 New Contact Message</h2>
        <p><b>Name:</b> ${escapeHtml(msg.name)}<br>
           <b>Email:</b> ${escapeHtml(msg.email)}<br>
           <b>Subject:</b> ${escapeHtml(msg.subject || "—")}</p>
        <div style="background:#f5f5f5;border-radius:8px;padding:14px;white-space:pre-wrap">${escapeHtml(msg.message)}</div>
        <p style="color:#888;font-size:12px">Reply dabane par jawab seedha customer ko jaayega.</p>
      </div>`,
  });
}

// POST /api/contact — public (rate-limit server.js me)
router.post("/", async (req, res) => {
  try {
    // Honeypot: bots hidden "website" field bhar dete hain — success dikha do, par save mat karo
    if (req.body && req.body.website) return res.status(201).json({ message: "Message bhej diya gaya!" });

    const { error, value } = validateContact(req.body);
    if (error) return res.status(400).json({ message: error });

    const saved = await ContactMessage.create(value);

    Promise.resolve(notifyAdmin(saved)).catch((e) => console.error("CONTACT EMAIL ERROR:", e.message));

    return res.status(201).json({ message: "Message bhej diya gaya! Hum jald hi aapse sampark karenge." });
  } catch (err) {
    console.error("CONTACT ERROR:", err);
    return res.status(500).json({ message: "Message bhej nahi paye. Thodi der baad try karo." });
  }
});

// ───────── Admin only ─────────

// GET /api/contact/admin?status=new&page=1&limit=20
router.get("/admin", protect, isAdmin, async (req, res) => {
  try {
    const page  = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const filter = STATUSES.includes(req.query.status) ? { status: req.query.status } : {};

    const [messages, total, grouped] = await Promise.all([
      ContactMessage.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      ContactMessage.countDocuments(filter),
      ContactMessage.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
    ]);

    const counts = { new: 0, read: 0, resolved: 0 };
    grouped.forEach((g) => { counts[g._id] = g.n; });

    return res.status(200).json({ messages, total, page, hasMore: page * limit < total, counts });
  } catch (err) {
    return res.status(500).json({ message: "Messages load nahi ho paye" });
  }
});

// PATCH /api/contact/admin/:id  { status }
router.patch("/admin/:id", protect, isAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    if (!STATUSES.includes(status))
      return res.status(400).json({ message: `Status in me se ek ho: ${STATUSES.join(", ")}` });

    const updated = await ContactMessage.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!updated) return res.status(404).json({ message: "Message nahi mila" });
    return res.status(200).json({ message: updated });
  } catch (err) {
    if (err.name === "CastError") return res.status(404).json({ message: "Message nahi mila" });
    return res.status(500).json({ message: "Update nahi ho paya" });
  }
});

// DELETE /api/contact/admin/:id
router.delete("/admin/:id", protect, isAdmin, async (req, res) => {
  try {
    const deleted = await ContactMessage.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Message nahi mila" });
    return res.status(200).json({ success: true });
  } catch (err) {
    if (err.name === "CastError") return res.status(404).json({ message: "Message nahi mila" });
    return res.status(500).json({ message: "Delete nahi ho paya" });
  }
});

module.exports = router;