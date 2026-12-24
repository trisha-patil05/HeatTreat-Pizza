const express = require("express");
const Review = require("../models/Review");
const Order  = require("../models/Order");
const { MENU } = require("../data/menu");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

const parsePizzaId = (value) => {
  const n = Number(value);
  return Number.isInteger(n) && MENU[n] ? n : null;
};

// Review wahi de sakta hai jiska is pizza wala order "Delivered" ho chuka ho (verified purchase)
// Cart item id format: "<pizzaId>-Size-Crust-..." (purane orders me sirf "<pizzaId>")
const hasDeliveredOrder = async (userId, pizzaId) =>
  Boolean(
    await Order.exists({
      user: userId,
      status: "Delivered",
      "cartItems.id": { $regex: new RegExp(`^${pizzaId}(-|$)`) },
    })
  );

const publicReview = (r, userId) => ({
  _id: r._id,
  name: r.user?.username || "Customer",
  rating: r.rating,
  comment: r.comment,
  createdAt: r.createdAt,
  mine: String(r.user?._id || r.user) === String(userId),
});

// GET /api/reviews/pizza/:id
router.get("/pizza/:id", protect, async (req, res) => {
  try {
    const pizzaId = parsePizzaId(req.params.id);
    if (!pizzaId) return res.status(404).json({ message: "Pizza nahi mila" });

    const [reviews, grouped, mine, canReview] = await Promise.all([
      Review.find({ pizzaId }).sort({ createdAt: -1 }).limit(30).populate("user", "username").lean(),
      Review.aggregate([{ $match: { pizzaId } }, { $group: { _id: "$rating", n: { $sum: 1 } } }]),
      Review.findOne({ user: req.user.id, pizzaId }).lean(),
      hasDeliveredOrder(req.user.id, pizzaId),
    ]);

    const breakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    grouped.forEach((g) => { breakdown[g._id] = g.n; });
    const count = Object.values(breakdown).reduce((s, n) => s + n, 0);
    const total = Object.entries(breakdown).reduce((s, [star, n]) => s + Number(star) * n, 0);

    return res.status(200).json({
      summary: { avg: count ? Math.round((total / count) * 10) / 10 : 0, count, breakdown },
      reviews: reviews.map((r) => publicReview(r, req.user.id)),
      myReview: mine ? { _id: mine._id, rating: mine.rating, comment: mine.comment } : null,
      canReview,
    });
  } catch (err) {
    return res.status(500).json({ message: "Reviews load nahi ho paye" });
  }
});

// POST /api/reviews  { pizzaId, rating, comment }  — naya ya update
router.post("/", protect, async (req, res) => {
  try {
    const pizzaId = parsePizzaId(req.body.pizzaId);
    if (!pizzaId) return res.status(404).json({ message: "Pizza nahi mila" });

    const rating = Number(req.body.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5)
      return res.status(400).json({ message: "Rating 1 se 5 ke beech chuno." });

    const comment = String(req.body.comment ?? "").replace(/\r\n/g, "\n").trim();
    if (comment.length > 500)
      return res.status(400).json({ message: "Review max 500 characters ka ho." });

    if (!(await hasDeliveredOrder(req.user.id, pizzaId)))
      return res.status(403).json({ message: "Review dene ke liye is pizza ka order Delivered hona chahiye." });

    const saved = await Review.findOneAndUpdate(
      { user: req.user.id, pizzaId },
      { rating, comment },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    return res.status(201).json({ review: { _id: saved._id, rating: saved.rating, comment: saved.comment } });
  } catch (err) {
    return res.status(500).json({ message: "Review save nahi ho paya" });
  }
});

// DELETE /api/reviews/:id — sirf apna review
router.delete("/:id", protect, async (req, res) => {
  try {
    const deleted = await Review.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!deleted) return res.status(404).json({ message: "Review nahi mila" });
    return res.status(200).json({ success: true });
  } catch (err) {
    if (err.name === "CastError") return res.status(404).json({ message: "Review nahi mila" });
    return res.status(500).json({ message: "Review delete nahi ho paya" });
  }
});

module.exports = router;