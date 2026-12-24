const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    user:    { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    pizzaId: { type: Number, required: true, index: true },
    rating:  { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: "", trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

// Ek user ek pizza par ek hi review (dobara dene par update hota hai)
reviewSchema.index({ user: 1, pizzaId: 1 }, { unique: true });

module.exports = mongoose.model("Review", reviewSchema);