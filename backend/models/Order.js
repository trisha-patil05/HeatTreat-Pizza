const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    cartItems: [
      {
        id:       { type: String, required: true },
        name:     { type: String },
        image:    { type: String },
        size:     { type: String },
        crust:    { type: String },     // ✅ pehle save nahi hota tha
        sauce:    { type: String },     // ✅
        toppings: [{ type: String }],   // ✅
        drink:    { type: String },     // ✅
        price:    { type: Number },
        quantity: { type: Number, default: 1 },
      }
    ],

    // Bill breakdown (server calculate karta hai)
    subtotal:    { type: Number, default: 0 },
    discount:    { type: Number, default: 0 },
    promoCode:   { type: String, default: null },
    gst:         { type: Number, default: 0 },
    deliveryFee: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },

    address:     { type: String, required: true },
    phone:        { type: String, default: "" },        // 10 digit mobile
    instructions: { type: String, default: "", maxlength: 200 },
    payment:     { type: String, enum: ["cash", "card", "upi"], default: "cash" },
    status: {
      type: String,
      enum: ["Placed", "Preparing", "Out for Delivery", "Delivered", "Cancelled"],
      default: "Placed"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Order", orderSchema);