const express = require("express");
const bcrypt  = require("bcryptjs");
const User    = require("../models/User");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

const EMAIL_RE    = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;
const PHONE_RE    = /^\+?[\d\s-]{7,16}$/;
const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d)/;   // auth.js register jaisa hi rule

// GET /api/profile — Apna profile fetch karo
router.get("/", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.status(200).json({ user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/profile — Profile update karo
router.put("/", protect, async (req, res) => {
  try {
    const { username, email, phone, address } = req.body;
    const update = {};

    if (username !== undefined) {
      const u = String(username).trim();
      if (!USERNAME_RE.test(u))
        return res.status(400).json({ message: "Username 3-20 characters ka ho (letters, numbers, underscore)" });
      if (await User.findOne({ username: u, _id: { $ne: req.user.id } }))
        return res.status(400).json({ message: "Username already taken!" });
      update.username = u;
    }

    if (email !== undefined) {
      const e = String(email).trim();
      if (!EMAIL_RE.test(e))
        return res.status(400).json({ message: "Valid email address daalo" });
      if (await User.findOne({ email: e, _id: { $ne: req.user.id } }))
        return res.status(400).json({ message: "Ye email kisi aur account me use ho raha hai!" });
      update.email = e;
    }

    if (phone !== undefined) {
      const p = String(phone).trim();
      if (p && !PHONE_RE.test(p))
        return res.status(400).json({ message: "Valid phone number daalo" });
      update.phone = p;
    }

    if (address !== undefined) {
      const a = String(address).trim();
      if (a.length > 300) return res.status(400).json({ message: "Address bahut lamba hai (max 300 characters)" });
      update.address = a;
    }

    if (Object.keys(update).length === 0)
      return res.status(400).json({ message: "Update karne ke liye kuch bhejo" });

    const updated = await User.findByIdAndUpdate(req.user.id, update, { new: true, runValidators: true })
      .select("-password");
    if (!updated) return res.status(404).json({ message: "User not found" });

    res.status(200).json({ message: "Profile updated!", user: updated });
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ message: "Username ya email pehle se use me hai" });
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/profile/password — Password change karo
router.put("/password", protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (typeof currentPassword !== "string" || typeof newPassword !== "string" || !currentPassword || !newPassword)
      return res.status(400).json({ message: "Current aur new password dono daalo!" });

    if (newPassword.length < 6 || !PASSWORD_RE.test(newPassword))
      return res.status(400).json({ message: "Password kam se kam 6 characters ka ho, ek letter aur ek number ke saath!" });

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) return res.status(400).json({ message: "Current password galat hai!" });

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.status(200).json({ message: "Password successfully changed!" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;