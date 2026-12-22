import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import { pizzas } from "../data/pizzas";
// import SpinWheel from "../components/SpinWheel"; // 👈 SpinWheel.jsx check karne ke baad uncomment karo (neeche bhi 1 line hai)

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Landing ke saare pizzas ab menu (data/pizzas.js) se aate hain — naam, price, photo sab same
const byId = (id) => pizzas.find((p) => p.id === id);

const MOODS = {
  cheesy:  { label: "🧀 Cheesy",  ids: [7, 1, 14, 21] },
  spicy:   { label: "🌶 Spicy",   ids: [5, 8, 11, 15] },
  tangy:   { label: "🍅 Tangy",   ids: [4, 19, 3, 6]  },
  garlicy: { label: "🧄 Garlicy", ids: [18, 12, 10, 24] },
};
const POPULAR_IDS = [7, 5, 1, 4, 15, 18, 10, 11];
const CHEFS_PICK_ID = 5;

const CITIES = {
  Surat:     ["Main Branch", "Central Mall"],
  Ahmedabad: ["Main Branch"],
  Indore:    ["Main Branch"],
  Mumbai:    ["Main Branch"],
};

const TESTIMONIALS = [
  { text: "Best pizza in town! Crust was perfect and delivery was quick!", name: "Riya Shah"   },
  { text: "Love their Peri Peri flavor! Totally recommend HeatTreat!",    name: "Aryan Mehta" },
];

const FEATURES = [
  { icon: "📍", title: "Select Location",    desc: "Choose your city and nearest HeatTreat outlet."      },
  { icon: "🍕", title: "Choose Your Pizza",  desc: "Pick from classic, spicy, or chef's special pizzas." },
  { icon: "🧀", title: "Customize Toppings", desc: "Add cheese, veggies, sauces and make it perfect."    },
  { icon: "💳", title: "Easy Checkout",      desc: "Cash on delivery, card or UPI — your choice."        },
  { icon: "🔥", title: "Freshly Baked",      desc: "Your pizza is prepared hot and fresh by our chefs."  },
  { icon: "🛵", title: "Delivered Fast",     desc: "Cheesy, hot and delicious at your doorstep."         },
];

const loadSavedLocation = () => {
  try { return JSON.parse(localStorage.getItem("ht_location")) || {}; }
  catch { return {}; }
};

export default function LandingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const saved = loadSavedLocation();
  const [city,   setCity]   = useState(CITIES[saved.city] ? saved.city : "");
  const [outlet, setOutlet] = useState(saved.outlet || "");

  const [selectedMood, setSelectedMood] = useState("");
  const [email, setEmail]               = useState("");
  const [subscribing, setSubscribing]   = useState(false);
  const [subscribed, setSubscribed]     = useState(false);
  const [toast, setToast]               = useState(null); // { text, type }
  const [menuOpen, setMenuOpen]         = useState(false);

  const toastTimer = useRef(null);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const showToast = (text, type = "success") => {
    clearTimeout(toastTimer.current);
    setToast({ text, type });
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  };

  // ── Scroll animations ──
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add("visible"); }),
      { threshold: 0.15 }
    );
    document.querySelectorAll(".animate-section").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // ── Navigation helpers (login-aware) ──
  const goMenu = () =>
    user ? navigate("/home") : navigate("/login", { state: { from: "/home" } });

  const goPizza = (id) =>
    user ? navigate(`/pizza/${id}`) : navigate("/login", { state: { from: `/pizza/${id}` } });

  // ── Location picker (ab kaam karta hai — choice save hoti hai) ──
  const handleCity = (e) => {
    const c = e.target.value;
    setCity(c);
    const first = c ? CITIES[c][0] : "";
    setOutlet(first);
    localStorage.setItem("ht_location", JSON.stringify({ city: c, outlet: first }));
  };
  const handleOutlet = (e) => {
    setOutlet(e.target.value);
    localStorage.setItem("ht_location", JSON.stringify({ city, outlet: e.target.value }));
  };

  // ── Pizzas to show ──
  const visibleIds = selectedMood ? MOODS[selectedMood].ids : POPULAR_IDS;
  const visiblePizzas = visibleIds.map(byId).filter(Boolean);
  const chefsPick = byId(CHEFS_PICK_ID);

  // ── Newsletter (backend se save hota hai) ──
  const handleNewsletter = async (e) => {
    e.preventDefault();
    const value = email.trim();
    if (!EMAIL_RE.test(value)) return showToast("Valid email address daalo", "error");
    setSubscribing(true);
    try {
      await api.post("/newsletter/subscribe", { email: value });
      setSubscribed(true);
      setEmail("");
      showToast("🎉 Subscribed successfully!");
    } catch (err) {
      showToast(err.response?.data?.message || "Subscribe nahi ho paya. Thodi der baad try karo.", "error");
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <div className="landing-container">

      {toast && <div className={`landing-toast ${toast.type}`} role="status">{toast.text}</div>}

      {/* ✅ LANDING NAVBAR */}
      <header className="landing-navbar">
        <h1 className="landing-logo" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          🍕 HeatTreat Pizza
        </h1>

        <nav className="landing-nav-links">
          <Link to="/story">Our Story</Link>
          <Link to="/contact">Contact</Link>
          {user ? (
            <button className="landing-login-btn" onClick={() => navigate("/home")}>🍕 Go to Menu</button>
          ) : (
            <button className="landing-login-btn" onClick={() => navigate("/login")}>Login</button>
          )}
        </nav>

        <button
          className="landing-hamburger"
          aria-label="Toggle menu"
          onClick={() => setMenuOpen((o) => !o)}
        >
          {menuOpen ? "✕" : "☰"}
        </button>

        {menuOpen && (
          <div className="landing-mobile-menu">
            <Link to="/story"   onClick={() => setMenuOpen(false)}>Our Story</Link>
            <Link to="/contact" onClick={() => setMenuOpen(false)}>Contact</Link>
            <button
              className="landing-login-btn"
              onClick={() => { navigate(user ? "/home" : "/login"); setMenuOpen(false); }}
            >
              {user ? "🍕 Go to Menu" : "Login"}
            </button>
          </div>
        )}
      </header>

      {/* HERO */}
      <section
        className="hero"
        style={{ backgroundImage: `url(${process.env.PUBLIC_URL}/background/background2.jpg)` }}
      >
        <div className="hero-content animate-hero">
          <h2 className="hero-title">Hot. Fresh. Loaded.</h2>
          <p className="hero-subtitle">
            {user
              ? `Welcome back${user.name || user.username ? `, ${user.name || user.username}` : ""}! Your next pizza is one tap away.`
              : "Build your perfect pizza and get it delivered hot from HeatTreat."}
          </p>

          <div className="search-box">
            <select value={city} onChange={handleCity} aria-label="Select city">
              <option value="">Select City</option>
              {Object.keys(CITIES).map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={outlet} onChange={handleOutlet} disabled={!city} aria-label="Select outlet">
              <option value="">{city ? "Select Outlet" : "Select city first"}</option>
              {(CITIES[city] || []).map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
            <button className="find-food-btn" onClick={goMenu}>
              {user ? "Go to Menu" : "Explore Menu"}
            </button>
          </div>

          {city && outlet && (
            <p className="hero-location-note">📍 Delivering from {outlet}, {city}</p>
          )}
        </div>
      </section>

      {/* FEATURES */}
      <section className="features animate-section">
        <h3>From Oven to Your Door</h3>
        <div className="feature-grid">
          {FEATURES.map((f) => (
            <div className="feature-card" key={f.title}>
              <span>{f.icon}</span>
              <h4>{f.title}</h4>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* MOOD PICKER */}
      <section className="popular-mood animate-section" id="menu">
        <h3>Choose Your Craving 😋</h3>
        <div className="mood-buttons">
          {Object.entries(MOODS).map(([key, m]) => (
            <button
              key={key}
              onClick={() => setSelectedMood(selectedMood === key ? "" : key)}
              className={selectedMood === key ? "active" : ""}
            >
              {m.label}
            </button>
          ))}
          <button onClick={() => setSelectedMood("")} className={selectedMood === "" ? "active" : ""}>
            Popular
          </button>
        </div>

        {chefsPick && (
          <div className="featured-banner">
            <h4>⭐ Chef's Pick</h4>
            <p>
              Try our signature {chefsPick.name} — {chefsPick.desc} Starting at ₹{chefsPick.price}.
            </p>
          </div>
        )}

        <div className="pizza-grid">
          {visiblePizzas.map((pizza, i) => (
            <div
              key={pizza.id}
              className={`pizza-card ${i === 0 ? "featured-card" : ""}`}
              onClick={() => goPizza(pizza.id)}
            >
              <img
                src={pizza.image}
                alt={pizza.name}
                loading="lazy"
                onError={(e) => { e.target.onerror = null; e.target.src = "/pizzas/1.jpeg"; }}
              />
              <h4>{pizza.name}</h4>
              <p>₹{pizza.price}</p>
              <button
                className="order-btn"
                onClick={(e) => { e.stopPropagation(); goPizza(pizza.id); }}
              >
                Order Now
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="testimonials animate-section">
        <h3>Loved by Pizza Fans ❤️</h3>
        <div className="review-grid">
          {TESTIMONIALS.map((review) => (
            <div key={review.name} className="review">
              <p>"{review.text}"</p>
              <h5>– {review.name}</h5>
            </div>
          ))}
        </div>
      </section>

      {/* NEWSLETTER */}
      <section className="newsletter-section animate-section">
        <div className="newsletter-box">
          <h3>🍕 Get Exclusive Deals!</h3>
          <p>Subscribe to our newsletter for offers and new pizza launches.</p>
          {subscribed ? (
            <p className="subscribed-msg">✅ You're subscribed! Thanks for joining.</p>
          ) : (
            <form className="newsletter-form" onSubmit={handleNewsletter} noValidate>
              <input
                type="email"
                placeholder="Enter your email"
                aria-label="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={subscribing}
                required
              />
              <button type="submit" disabled={subscribing}>
                {subscribing ? "Subscribing..." : "Subscribe"}
              </button>
            </form>
          )}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="footer">
        <div className="footer-container">
          <div className="footer-sections">
            <div className="footer-section">
              <h4>HeatTreat Pizza</h4>
              <ul>
                <li><Link to="/story">Our Story</Link></li>
                <li><Link to="/contact">Contact Us</Link></li>
                <li><Link to={user ? "/home" : "/login"}>{user ? "Menu" : "Login / Register"}</Link></li>
              </ul>
            </div>
            <div className="footer-section">
              <h4>Contact</h4>
              <ul>
                <li>support@heattreat.com</li>
                <li>+91 9876543210</li>
              </ul>
            </div>
            <div className="footer-section">
              <h4>Delivery Cities</h4>
              <ul>
                {Object.keys(CITIES).map((c) => <li key={c}>{c}</li>)}
              </ul>
            </div>
          </div>
          <div className="footer-bottom">
            <p>© {new Date().getFullYear()} HeatTreat Pizza — Made with ❤️ & 🍕</p>
          </div>
        </div>
      </footer>

      {/* 🎡 Spin the Wheel popup — SpinWheel.jsx ka import upar uncomment karke ye line bhi uncomment karo */}
      {/* {!user && <SpinWheel />} */}
    </div>
  );
}