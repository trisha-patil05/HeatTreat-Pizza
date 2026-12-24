const express = require("express");
const Order   = require("../models/Order");
const User    = require("../models/User");
const { protect, isAdmin } = require("../middleware/authMiddleware");
const { sendOrderConfirmationEmail, sendStatusUpdateEmail } = require("../services/emailService");
const { calculateBill, MENU, pizzaIdOf } = require("../data/menu");
const UnavailablePizza = require("../models/UnavailablePizza");

const router = express.Router();

const PAYMENTS = ["cash", "card", "upi"];
const STATUSES = ["Placed", "Preparing", "Out for Delivery", "Delivered", "Cancelled"];

// Indian mobile: +91 / 0 prefix hata ke 10 digit (6-9 se shuru) — frontend ke same rule
const normalizePhone = (value) => {
  let d = String(value || "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0"))  d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
};

// Email fail hone par server crash na ho (unhandled rejection se bachav)
const safeSend = (fn, ...args) => {
  try { Promise.resolve(fn(...args)).catch((e) => console.error("EMAIL ERROR:", e.message)); }
  catch (e) { console.error("EMAIL ERROR:", e.message); }
};

// POST /api/orders — Order place + Email
// ⚠️ Client ka price / totalAmount ab IGNORE hota hai — server khud menu se calculate karta hai
router.post("/", protect, async (req, res) => {
  try {
    const { cartItems, address, payment, promoCode, phone, instructions } = req.body;

    if (typeof address !== "string" || address.trim().length < 10)
      return res.status(400).json({ message: "Poora delivery address daalo (kam se kam 10 characters)." });
    if (address.length > 300)
      return res.status(400).json({ message: "Address bahut lamba hai." });

    const cleanPhone = normalizePhone(phone);
    if (!cleanPhone)
      return res.status(400).json({ message: "Valid 10 digit mobile number daalo." });

    const note = String(instructions || "").trim();
    if (note.length > 200)
      return res.status(400).json({ message: "Delivery instructions max 200 characters ki ho sakti hain." });

    const payMethod = payment || "cash";
    if (!PAYMENTS.includes(payMethod))
      return res.status(400).json({ message: "Invalid payment method" });

    let bill;
    try {
      bill = calculateBill(cartItems, promoCode);
    } catch (e) {
      if (e.status) return res.status(e.status).json({ message: e.message });
      throw e;
    }

    // Out-of-stock pizza cart me ho to order mat banao
    const pizzaIds = [...new Set(bill.items.map(pizzaIdOf).filter(Boolean))];
    if (pizzaIds.length) {
      const blocked = await UnavailablePizza.find({ pizzaId: { $in: pizzaIds } }).lean();
      if (blocked.length) {
        const names = blocked.map((b) => MENU[b.pizzaId]?.name).filter(Boolean).join(", ");
        return res.status(400).json({ message: `${names} abhi available nahi hai. Cart se hata ke dobara try karo.` });
      }
    }

    const savedOrder = await Order.create({
      user: req.user.id,
      cartItems: bill.items,
      subtotal: bill.subtotal,
      discount: bill.discount,
      promoCode: bill.promoCode,
      gst: bill.gst,
      deliveryFee: bill.deliveryFee,
      totalAmount: bill.grand,
      address: address.trim(),
      phone: cleanPhone,
      instructions: note,
      payment: payMethod,
      status: "Placed",
    });

    // Email (fire & forget)
    const dbUser = await User.findById(req.user.id).select("email");
    const email  = dbUser?.email || req.user.email;
    if (email) {
      safeSend(sendOrderConfirmationEmail, email, {
        orderId: savedOrder._id,
        cartItems: bill.items,
        totalAmount: bill.grand,
        address: address.trim(),
        payment: payMethod,
      });
    }

    return res.status(201).json({ message: "Order placed!", order: savedOrder });
  } catch (error) {
    console.error("ORDER ERROR:", error);
    return res.status(500).json({ message: "Order place nahi hua, dobara try karo." });
  }
});

// GET /api/orders/my — User ke apne orders
router.get("/my", protect, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });
    return res.status(200).json({ orders });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// GET /api/orders/all — ✅ Admin only
router.get("/all", protect, isAdmin, async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("user", "username email")
      .sort({ createdAt: -1 });
    return res.status(200).json({ orders });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// GET /api/orders/analytics — ✅ Admin only
router.get("/analytics", protect, isAdmin, async (req, res) => {
  try {
    const orders = await Order.find().populate("user", "username email");
    const users  = await User.find();

    const totalRevenue = orders
      .filter(o => o.status === "Delivered")
      .reduce((s, o) => s + o.totalAmount, 0);

    const statusBreakdown = { Placed: 0, Preparing: 0, "Out for Delivery": 0, Delivered: 0, Cancelled: 0 };
    orders.forEach(o => { if (statusBreakdown[o.status] !== undefined) statusBreakdown[o.status]++; });

    const paymentBreakdown = { cash: 0, card: 0, upi: 0 };
    orders.forEach(o => { if (paymentBreakdown[o.payment] !== undefined) paymentBreakdown[o.payment]++; });

    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const s = new Date(d.setHours(0, 0, 0, 0));
      const e = new Date(d.setHours(23, 59, 59, 999));
      const day = orders.filter(o => { const c = new Date(o.createdAt); return c >= s && c <= e; });
      last7Days.push({
        date: s.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' }),
        orders: day.length,
        revenue: day.filter(o => o.status === "Delivered").reduce((s, o) => s + o.totalAmount, 0),
      });
    }

    const pizzaCount = {};
    orders.forEach(o => o.cartItems.forEach(i => {
      pizzaCount[i.name] = (pizzaCount[i.name] || 0) + (i.quantity || 1);
    }));
    const topPizzas = Object.entries(pizzaCount)
      .sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([name, count]) => ({ name, count }));

    return res.status(200).json({
      totalRevenue,
      totalOrders: orders.length,
      totalUsers: users.length,
      pendingOrders: orders.filter(o => !["Delivered", "Cancelled"].includes(o.status)).length,
      statusBreakdown, paymentBreakdown, last7Days, topPizzas,
      recentOrders: orders.slice(0, 5).map(o => ({
        id: o._id.toString().slice(-6).toUpperCase(),
        user: o.user?.username || "Unknown",
        total: o.totalAmount,
        status: o.status,
        time: new Date(o.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      })),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// GET /api/orders/:id — Receipt ke liye (sirf order ka malik dekh sakta hai)
// ⚠️ Ye route /my, /all, /analytics ke BAAD rehna chahiye
router.get("/:id", protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    // Doosre user ka order ho to bhi "nahi mila" — existence leak nahi hota
    if (!order || String(order.user) !== String(req.user.id))
      return res.status(404).json({ message: "Order nahi mila" });
    return res.status(200).json({ order });
  } catch (error) {
    if (error.name === "CastError") return res.status(404).json({ message: "Order nahi mila" });
    return res.status(500).json({ message: "Order load nahi ho paya" });
  }
});

// PATCH /api/orders/:id/cancel — Customer apna order cancel kar sakta hai (sirf "Placed" status me)
router.patch("/:id/cancel", protect, async (req, res) => {
  try {
    // Atomic update: check + change ek saath, taaki admin ke "Preparing" karne ke baad cancel na ho sake
    const cancelled = await Order.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id, status: "Placed" },
      { status: "Cancelled" },
      { new: true }
    );

    if (!cancelled) {
      const existing = await Order.findOne({ _id: req.params.id, user: req.user.id }).select("status");
      if (!existing) return res.status(404).json({ message: "Order nahi mila" });
      return res.status(400).json({
        message: `Ye order ab cancel nahi ho sakta (status: ${existing.status}). Madad ke liye Contact page use karo.`,
      });
    }

    const dbUser = await User.findById(req.user.id).select("email");
    if (dbUser?.email) {
      safeSend(sendStatusUpdateEmail, dbUser.email, { orderId: cancelled._id, status: "Cancelled" });
    }
    return res.status(200).json({ order: cancelled });
  } catch (error) {
    if (error.name === "CastError") return res.status(404).json({ message: "Order nahi mila" });
    return res.status(500).json({ message: "Order cancel nahi ho paya" });
  }
});

// PATCH /api/orders/:id/status — ✅ Admin only
router.patch("/:id/status", protect, isAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    if (!STATUSES.includes(status))
      return res.status(400).json({ message: `Status in me se ek hona chahiye: ${STATUSES.join(", ")}` });

    const updated = await Order.findByIdAndUpdate(
      req.params.id, { status }, { new: true, runValidators: true }
    ).populate("user", "username email");

    if (!updated) return res.status(404).json({ message: "Order nahi mila" });

    if (updated.user?.email) {
      safeSend(sendStatusUpdateEmail, updated.user.email, { orderId: updated._id, status });
    }
    return res.status(200).json({ order: updated });
  } catch (error) {
    if (error.name === "CastError") return res.status(400).json({ message: "Invalid order id" });
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;