require("dotenv").config();
const express   = require("express");
const mongoose  = require("mongoose");
const cors      = require("cors");
const rateLimit = require("express-rate-limit");
const authRoutes    = require("./routes/auth");
const orderRoutes   = require("./routes/orderRoutes");
const profileRoutes = require("./routes/profileRoutes");
const wheelRoutes   = require("./routes/wheel");
const newsletterRoutes = require("./routes/newsletter");
const contactRoutes    = require("./routes/contact");
const menuRoutes       = require("./routes/menu");
const reviewRoutes     = require("./routes/reviews");
const favoriteRoutes   = require("./routes/favorites");

const app = express();

// ✅ Render/Vercel proxy ke peeche real client IP milne ke liye.
// Iske bina saare users ek hi IP dikhte hain aur rate-limit sab par ek saath lag jaata hai.
app.set("trust proxy", 1);

if (!process.env.JWT_SECRET) {
  console.warn("⚠️  JWT_SECRET .env / Render me set nahi hai — default secret use ho raha hai. Production me zaroor set karo!");
}

// ✅ Allow both local dev and deployed frontend
const allowedOrigins = [
  "http://localhost:3000",
  "https://heat-treat-pizza.vercel.app",
  // Custom domain / extra URL baad me chahiye to Render me ALLOWED_ORIGINS=https://a.com,https://b.com set karo
  ...(process.env.ALLOWED_ORIGINS || "").split(",").map((o) => o.trim()).filter(Boolean),
];

// Vercel har deploy par naya URL deta hai (preview / branch deployments), jaise:
//   heat-treat-pizza-ku8i3k990-trisha-patil05s-projects.vercel.app
// Sirf isi project aur isi Vercel team (trisha-patil05s-projects) ke URLs allowed hain.
const vercelPreviewRe = /^https:\/\/heat-treat-pizza(-[a-z0-9-]+)?-trisha-patil05s-projects\.vercel\.app$/;
const isAllowedOrigin = (origin) => allowedOrigins.includes(origin) || vercelPreviewRe.test(origin);

// ✅ CORS sabse pehle — taaki 429 (rate-limit) jaise errors me bhi CORS headers aayein
app.use(cors({
  origin: function (origin, callback) {
    // Postman / mobile apps (no origin) allowed
    if (!origin) return callback(null, true);
    if (isAllowedOrigin(origin)) return callback(null, true);
    return callback(new Error("CORS: Origin not allowed - " + origin), false);
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true
}));

app.use(express.json({ limit: "100kb" }));

const limiter = (windowMin, max, message, extra = {}) =>
  rateLimit({
    windowMs: windowMin * 60 * 1000,
    max,
    message: { message },
    standardHeaders: true,
    legacyHeaders: false,
    ...extra,
  });

// ✅ Global — 300 requests / 15 min (ek page kai API calls karta hai, 100 kam padta tha)
app.use(limiter(15, 300, "Too many requests! Thodi der baad try karo."));

// ✅ Login/Register — 10 *galat* attempts / 15 min (successful login count nahi hota)
const authLimiter = limiter(15, 10, "Too many attempts! 15 minutes baad try karo.", { skipSuccessfulRequests: true });

// ✅ OTP bhejna — 3 / 10 min
const otpSendLimiter = limiter(10, 3, "Too many OTP requests! 10 minutes baad try karo.");

// ✅ OTP verify / reset — brute-force rokne ke liye (pehle ye khule the)
const otpCheckLimiter = limiter(10, 10, "Too many OTP attempts! 10 minutes baad try karo.");

app.use((req, res, next) => {
  console.log(req.method, req.url);
  next();
});

app.get("/", (req, res) => {
  res.json({ message: "HeatTreat Pizza Backend 🍕 Running!" });
});

// ✅ Health check — browser me kholo: https://heattreat-backend.onrender.com/api/health
// "db": "connected" aana chahiye. Kuch aur aaye to problem database connection ki hai (MONGO_URI / Atlas).
app.get("/api/health", (req, res) => {
  const states = ["disconnected", "connected", "connecting", "disconnecting"];
  const state = mongoose.connection.readyState;
  res.status(state === 1 ? 200 : 503).json({
    status: state === 1 ? "ok" : "degraded",
    db: states[state] || "unknown",
    uptimeSeconds: Math.round(process.uptime()),
  });
});

// ✅ Database ready na ho (cold start / connection problem) to rahasyamayi 500 ki jagah saaf message
app.use("/api", (req, res, next) => {
  if (req.path === "/health" || mongoose.connection.readyState === 1) return next();
  return res.status(503).json({ message: "Server abhi database se connect ho raha hai. 30 second baad dobara try karo." });
});

app.use("/api/auth/login",           authLimiter);
app.use("/api/auth/register",        authLimiter);
app.use("/api/auth/forgot-password", otpSendLimiter);
app.use("/api/auth/verify-otp",      otpCheckLimiter);
app.use("/api/auth/reset-password",  otpCheckLimiter);

app.use("/api/auth",    authRoutes);
app.use("/api/orders",  orderRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/wheel",   wheelRoutes);
// Public forms: sirf POST par tight limit (admin ke GET/PATCH/DELETE par nahi)
const postOnly = (mw) => (req, res, next) => (req.method === "POST" ? mw(req, res, next) : next());
app.use("/api/newsletter", postOnly(limiter(60, 10, "Too many requests! Thodi der baad try karo.")), newsletterRoutes);
app.use("/api/contact",    postOnly(limiter(60, 5,  "Bahut zyada messages! Ek ghante baad try karo.")), contactRoutes);
app.use("/api/menu",       menuRoutes);
app.use("/api/reviews",    postOnly(limiter(60, 20, "Bahut zyada reviews! Thodi der baad try karo.")), reviewRoutes);
app.use("/api/favorites",  favoriteRoutes);

// ✅ Unknown API route → JSON 404
app.use("/api", (req, res) => res.status(404).json({ message: "Route not found" }));

// ✅ Central error handler (CORS error, bad JSON etc. HTML ki jagah JSON denge)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.message?.startsWith("CORS")) return res.status(403).json({ message: err.message });
  if (err.type === "entity.parse.failed") return res.status(400).json({ message: "Invalid JSON" });
  console.error("UNHANDLED ERROR:", err);
  res.status(500).json({ message: "Server error" });
});

const MONGO_URI = process.env.MONGO_URI;
const PORT      = process.env.PORT || 5000;

if (!MONGO_URI) {
  console.error("❌ MONGO_URI is not set in .env file!");
  process.exit(1);
}

// ✅ Connect fail ho (jaise Atlas IP whitelist / network issue) to har 10 second me dobara try karo —
// Atlas theek karne ke baad Render restart karne ki zaroorat nahi padegi.
const connectWithRetry = async () => {
  try {
    await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 10000 });
    console.log("✅ MongoDB Connected");
  } catch (err) {
    console.error("❌ MongoDB Error:", String(err.message).split("\n")[0]);
    console.log("🔁 10 second baad dobara connect try karenge...");
    setTimeout(connectWithRetry, 10000);
  }
};
connectWithRetry();

app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
});