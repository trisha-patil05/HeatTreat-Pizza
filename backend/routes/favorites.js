const express = require("express");
const User = require("../models/User");
const { MENU } = require("../data/menu");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

const parsePizzaId = (value) => {
  const n = Number(value);
  return Number.isInteger(n) && MENU[n] ? n : null;
};

// GET /api/favorites
router.get("/", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("favorites");
    return res.status(200).json({ favorites: user?.favorites || [] });
  } catch (err) {
    return res.status(500).json({ message: "Favourites load nahi ho paye" });
  }
});

// PUT /api/favorites/:pizzaId — add
router.put("/:pizzaId", protect, async (req, res) => {
  try {
    const pizzaId = parsePizzaId(req.params.pizzaId);
    if (!pizzaId) return res.status(404).json({ message: "Pizza nahi mila" });
    await User.updateOne({ _id: req.user.id }, { $addToSet: { favorites: pizzaId } });
    return res.status(200).json({ pizzaId, favorite: true });
  } catch (err) {
    return res.status(500).json({ message: "Favourite save nahi ho paya" });
  }
});

// DELETE /api/favorites/:pizzaId — remove
router.delete("/:pizzaId", protect, async (req, res) => {
  try {
    const pizzaId = parsePizzaId(req.params.pizzaId);
    if (!pizzaId) return res.status(404).json({ message: "Pizza nahi mila" });
    await User.updateOne({ _id: req.user.id }, { $pull: { favorites: pizzaId } });
    return res.status(200).json({ pizzaId, favorite: false });
  } catch (err) {
    return res.status(500).json({ message: "Favourite remove nahi ho paya" });
  }
});

module.exports = router;