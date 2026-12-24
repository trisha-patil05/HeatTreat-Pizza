const mongoose = require("mongoose");

// Jo pizza yahan hai wo "Out of stock" hai. Collection khaali = sab available.
const unavailablePizzaSchema = new mongoose.Schema(
  { pizzaId: { type: Number, required: true, unique: true } },
  { timestamps: true }
);

module.exports = mongoose.model("UnavailablePizza", unavailablePizzaSchema);