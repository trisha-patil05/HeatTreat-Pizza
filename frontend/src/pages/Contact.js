import { useState } from "react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_MESSAGE = 1000;

const INFO_CARDS = [
  { icon: "📍", title: "Our Location",   text: "123 Pizza Street, Surat, Gujarat 395001" },
  { icon: "📞", title: "Phone Number",   text: "+91 9876543210" },
  { icon: "📧", title: "Email Address",  text: "support@heattreat.com" },
  { icon: "🕐", title: "Working Hours",  text: "Mon-Sun: 10:00 AM – 11:00 PM" },
  { icon: "🛵", title: "Delivery Hours", text: "11:00 AM – 10:30 PM Daily" },
];

export default function Contact() {
  const { user } = useAuth();

  // Logged-in user ka naam/email pehle se bhar do
  const [form, setForm] = useState({
    name: user?.name || user?.username || "",
    email: user?.email || "",
    subject: "",
    message: "",
    website: "", // 🍯 honeypot — insaan ko dikhta nahi, bots bhar dete hain
  });
  const [errors, setErrors]       = useState({});
  const [apiError, setApiError]   = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading]     = useState(false);

  const setField = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
    setApiError("");
  };

  const validate = () => {
    const e = {};
    if (form.name.trim().length < 2)         e.name = "Apna naam daalo (kam se kam 2 letters).";
    if (!EMAIL_RE.test(form.email.trim()))   e.email = "Valid email address daalo.";
    if (form.message.trim().length < 10)     e.message = "Message kam se kam 10 characters ka likho.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    if (loading || !validate()) return;
    setLoading(true);
    setApiError("");
    try {
      await api.post("/contact", {
        name: form.name.trim(),
        email: form.email.trim(),
        subject: form.subject.trim(),
        message: form.message.trim(),
        website: form.website,
      });
      setSubmitted(true);
    } catch (err) {
      setApiError(err.response?.data?.message || "Message bhej nahi paye. Thodi der baad try karo.");
    } finally {
      setLoading(false);
    }
  };

  const sendAnother = () => {
    setForm((f) => ({ ...f, subject: "", message: "", website: "" }));
    setSubmitted(false);
  };

  return (
    <div className="contact-page">
      <div className="contact-container">

        {/* Header */}
        <div className="contact-header">
          <h2>📞 Contact Us</h2>
          <p>Have a question or feedback? We'd love to hear from you!</p>
        </div>

        <div className="contact-grid">

          {/* Form */}
          <div className="contact-form">
            <h3>Send us a Message</h3>

            {submitted ? (
              <div className="cf-success" role="status">
                <div className="cf-success-icon">✅</div>
                <h4>Message Sent!</h4>
                <p>Shukriya, {form.name.trim().split(" ")[0]}! Hum aapko <strong>{form.email.trim()}</strong> par reply karenge.</p>
                <button className="btn-outline" onClick={sendAnother}>Ek aur message bhejo</button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate>
                <div className="form-group">
                  <label htmlFor="cf-name">Your Name *</label>
                  <input id="cf-name" type="text" placeholder="Your full name" autoComplete="name"
                    value={form.name} maxLength={60} disabled={loading}
                    onChange={(e) => setField("name", e.target.value)} />
                  {errors.name && <p className="cf-error">{errors.name}</p>}
                </div>

                <div className="form-group">
                  <label htmlFor="cf-email">Email Address *</label>
                  <input id="cf-email" type="email" placeholder="you@example.com" autoComplete="email"
                    value={form.email} maxLength={120} disabled={loading}
                    onChange={(e) => setField("email", e.target.value)} />
                  {errors.email && <p className="cf-error">{errors.email}</p>}
                </div>

                <div className="form-group">
                  <label htmlFor="cf-subject">Subject</label>
                  <input id="cf-subject" type="text" placeholder="Order issue / Feedback / Other"
                    value={form.subject} maxLength={100} disabled={loading}
                    onChange={(e) => setField("subject", e.target.value)} />
                </div>

                <div className="form-group">
                  <label htmlFor="cf-message">Message *</label>
                  <textarea id="cf-message" rows={5} placeholder="Write your message here..."
                    value={form.message} maxLength={MAX_MESSAGE} disabled={loading}
                    onChange={(e) => setField("message", e.target.value)} />
                  <div className="cf-meta">
                    {errors.message ? <p className="cf-error">{errors.message}</p> : <span />}
                    <span className="cf-count">{form.message.length}/{MAX_MESSAGE}</span>
                  </div>
                </div>

                {/* Honeypot (screen-reader/keyboard se bhi skip) */}
                <div className="cf-hp" aria-hidden="true">
                  <label>Website</label>
                  <input type="text" tabIndex={-1} autoComplete="off"
                    value={form.website} onChange={(e) => setField("website", e.target.value)} />
                </div>

                {apiError && <div className="cf-alert" role="alert">❌ {apiError}</div>}

                <button type="submit" className="btn-primary" style={{ width: "100%", padding: "13px" }} disabled={loading}>
                  {loading ? "⏳ Sending..." : "📨 Send Message"}
                </button>
              </form>
            )}
          </div>

          {/* Info */}
          <div className="contact-info">
            {INFO_CARDS.map((info) => (
              <div className="contact-info-card" key={info.title}>
                <div className="contact-icon">{info.icon}</div>
                <div>
                  <h4>{info.title}</h4>
                  <p>{info.text}</p>
                </div>
              </div>
            ))}
          </div>

        </div>
      </div>
    </div>
  );
}