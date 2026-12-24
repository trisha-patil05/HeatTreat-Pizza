const express = require("express");
const Review = require("../models/Review");
const UnavailablePizza = require("../models/UnavailablePizza");
const { MENU } = require("../data/menu");
const { protect, isAdmin } = require("../middleware/authMiddleware");

const router = express.Router();

// GET /api/menu/info — public: out-of-stock pizzas + har pizza ki average rating
router.get("/info", async (req, res) => {
  try {
    const [unavailable, grouped] = await Promise.all([
      UnavailablePizza.find().select("pizzaId -_id").lean(),
      Review.aggregate([{ $group: { _id: "$pizzaId", avg: { $avg: "$rating" }, count: { $sum: 1 } } }]),
    ]);

    const ratings = {};
    grouped.forEach((g) => { ratings[g._id] = { avg: Math.round(g.avg * 10) / 10, count: g.count }; });

    res.set("Cache-Control", "no-store");
    return res.status(200).json({ unavailable: unavailable.map((u) => u.pizzaId), ratings });
  } catch (err) {
    return res.status(500).json({ message: "Menu info load nahi ho paya" });
  }
});

// PATCH /api/menu/availability/:pizzaId  { available: true|false } — ✅ Admin only
router.patch("/availability/:pizzaId", protect, isAdmin, async (req, res) => {
  try {
    const pizzaId = Number(req.params.pizzaId);
    if (!Number.isInteger(pizzaId) || !MENU[pizzaId])
      return res.status(404).json({ message: "Pizza nahi mila" });

    const { available } = req.body;
    if (typeof available !== "boolean")
      return res.status(400).json({ message: "available true ya false hona chahiye" });

    if (available) await UnavailablePizza.deleteOne({ pizzaId });
    else await UnavailablePizza.updateOne({ pizzaId }, { $setOnInsert: { pizzaId } }, { upsert: true });

    return res.status(200).json({ pizzaId, available });
  } catch (err) {
    return res.status(500).json({ message: "Availability update nahi ho payi" });
  }
});

module.exports = router;