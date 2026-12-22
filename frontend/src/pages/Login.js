import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Localhost pe local backend, deployed site pe Render backend
const API =
  process.env.REACT_APP_API_URL ||
  (window.location.hostname === "localhost"
    ? "http://localhost:5000/api"
    : "https://heattreat-backend.onrender.com/api");

// Backend (routes/auth.js) ke same rules
const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;
const EMAIL_RE    = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d).{6,}$/;
const PASSWORD_HINT = "Kam se kam 6 characters, ek letter aur ek number";
const RESEND_SECONDS = 30;

// Ek hi helper se saari API calls — proper error messages ke saath
async function post(path, body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000); // Render wake-up ke liye 60s
  try {
    const res = await fetch(`${API}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    let data = {};
    try { data = await res.json(); } catch { /* non-JSON response */ }
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    const message =
      err.name === "AbortError"
        ? "Server response nahi de raha. 1 minute baad try karo."
        : "Server tak pahunch nahi paye. Backend so raha ho sakta hai — 1 minute wait karke dobara try karo.";
    return { ok: false, status: 0, data: { message } };
  } finally {
    clearTimeout(timer);
  }
}

const strengthOf = (pw) => {
  if (!PASSWORD_RE.test(pw)) return { label: "Weak ⚠️", level: "weak" };
  const extras = [/[A-Z]/.test(pw), /[^A-Za-z0-9]/.test(pw), pw.length >= 10].filter(Boolean).length;
  return extras >= 2
    ? { label: "Strong 💪", level: "strong" }
    : { label: "Medium 👍", level: "medium" };
};

// Password input + 👁️ show/hide (component bahar rakha hai taaki typing me focus na jaye)
function PasswordInput({ value, onChange, placeholder, onKeyDown, disabled, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <div className="pw-field">
      <input
        type={show ? "text" : "password"}
        placeholder={placeholder}
        aria-label={placeholder}
        value={value}
        onChange={onChange}
        onKeyDown={onKeyDown}
        disabled={disabled}
        autoComplete={autoComplete}
      />
      <button
        type="button"
        className="pw-toggle"
        aria-label={show ? "Hide password" : "Show password"}
        onClick={() => setShow((s) => !s)}
        tabIndex={-1}
      >
        {show ? "🙈" : "👁️"}
      </button>
    </div>
  );
}

function Login() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const { setUser } = useAuth();
  const from = location.state?.from; // protected page jahan se login par aaya tha

  const [mode, setMode] = useState("login");

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmRegPw, setConfirmRegPw] = useState("");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null); // { type: "error" | "success", text }

  const [fpEmail, setFpEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [cooldown, setCooldown] = useState(0);

  // Resend OTP countdown
  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  // Notice auto-hide (timer cleanup ke saath)
  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(t);
  }, [notice]);

  const showNotice = (type, text) => setNotice({ type, text });
  const switchMode = (m) => { setMode(m); setNotice(null); };

  // ── Login ──
  const handleLogin = async () => {
    if (loading) return;
    if (!username.trim() || !password) return showNotice("error", "Username aur password dono daalo");
    setLoading(true);
    const { ok, data } = await post("/auth/login", { username: username.trim(), password });
    setLoading(false);
    if (!ok) return showNotice("error", data.message || "Login failed");

    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    setUser(data.user); // context sync (Profile / Navbar ke liye)

    const defaultDest = data.user?.role === "admin" ? "/admin-dashboard" : "/home";
    navigate(from && from !== "/login" ? from : defaultDest, { replace: true });
  };

  // ── Register ──
  const handleRegister = async () => {
    if (loading) return;
    if (!username.trim() || !email.trim() || !password || !confirmRegPw)
      return showNotice("error", "Saari fields fill karo");
    if (!USERNAME_RE.test(username.trim()))
      return showNotice("error", "Username 3-20 characters ka ho (sirf letters, numbers, underscore)");
    if (!EMAIL_RE.test(email.trim()))
      return showNotice("error", "Valid email address daalo");
    if (!PASSWORD_RE.test(password))
      return showNotice("error", `Password: ${PASSWORD_HINT}`);
    if (password !== confirmRegPw)
      return showNotice("error", "Passwords match nahi kar rahe");

    setLoading(true);
    const { ok, data } = await post("/auth/register", {
      username: username.trim(),
      email: email.trim(),
      password,
    });
    setLoading(false);
    if (!ok) return showNotice("error", data.message || "Registration failed");

    setPassword(""); setConfirmRegPw(""); setEmail("");
    setMode("login");
    showNotice("success", "✅ Registration ho gaya! Ab login karo.");
  };

  // ── Forgot password flow ──
  const sendOtp = async ({ resend = false } = {}) => {
    if (loading) return;
    if (!EMAIL_RE.test(fpEmail.trim())) return showNotice("error", "Valid registered email daalo");
    setLoading(true);
    const { ok, data } = await post("/auth/forgot-password", { email: fpEmail.trim() });
    setLoading(false);
    if (!ok) return showNotice("error", data.message || "Email nahi mila");
    setOtp("");
    setCooldown(RESEND_SECONDS);
    setMode("verify");
    showNotice("success", resend ? "Naya OTP bhej diya gaya hai" : "OTP email pe bhej diya gaya hai");
  };

  const handleVerifyOtp = async () => {
    if (loading) return;
    if (otp.length !== 6) return showNotice("error", "6-digit OTP daalo");
    setLoading(true);
    const { ok, data } = await post("/auth/verify-otp", { email: fpEmail.trim(), otp });
    setLoading(false);
    if (!ok) return showNotice("error", data.message || "Galat OTP");
    setMode("reset");
    setNotice(null);
  };

  const handleResetPassword = async () => {
    if (loading) return;
    if (!newPassword || !confirmPw) return showNotice("error", "Dono password fields fill karo");
    if (newPassword !== confirmPw) return showNotice("error", "Passwords match nahi kar rahe");
    if (!PASSWORD_RE.test(newPassword)) return showNotice("error", `Password: ${PASSWORD_HINT}`);
    setLoading(true);
    const { ok, data } = await post("/auth/reset-password", {
      email: fpEmail.trim(),
      otp,
      newPassword,
    });
    setLoading(false);
    if (!ok) return showNotice("error", data.message || "Reset failed");

    setFpEmail(""); setOtp(""); setNewPassword(""); setConfirmPw(""); setPassword("");
    setMode("login");
    showNotice("success", "✅ Password reset ho gaya! Ab naye password se login karo.");
  };

  const titles = {
    login: "Welcome Back 🍕",
    register: "Create Account",
    forgot: "🔑 Forgot Password",
    verify: "✉️ Verify OTP",
    reset: "🔒 New Password",
  };

  const subtitles = {
    login: from ? "Aage badhne ke liye login karo" : "Apne account me login karo",
    register: "Kuch hi seconds me account banao",
    forgot: "Registered email daalo — OTP bhejenge!",
    verify: null,
    reset: PASSWORD_HINT,
  };

  const noticeStyle = notice && {
    background: notice.type === "success" ? "rgba(16,185,129,0.12)" : "rgba(239,68,68,0.12)",
    border: `1px solid ${notice.type === "success" ? "rgba(16,185,129,0.3)" : "rgba(239,68,68,0.3)"}`,
    color: notice.type === "success" ? "#10b981" : "#ef4444",
    borderRadius: "8px",
    padding: "10px 14px",
    fontSize: "13px",
    marginBottom: "14px",
    textAlign: "center",
  };

  const activePw = mode === "reset" ? newPassword : password;
  const strength = activePw ? strengthOf(activePw) : null;
  const enter = (fn) => (e) => { if (e.key === "Enter") fn(); };

  return (
    <div
      className="login-bg"
      style={{ backgroundImage: `url(${process.env.PUBLIC_URL}/background/background2.jpg)` }}
    >
      <div className="login-container">
        <h2>{titles[mode]}</h2>
        {subtitles[mode] && <p className="login-subtitle">{subtitles[mode]}</p>}

        {notice && <div style={noticeStyle} role="alert">{notice.text}</div>}

        <div className="form-container">
          {/* LOGIN */}
          {mode === "login" && (
            <>
              <input type="text" placeholder="Username" aria-label="Username" value={username}
                autoComplete="username"
                onChange={(e) => setUsername(e.target.value)}
                onKeyDown={enter(handleLogin)} disabled={loading} />
              <PasswordInput placeholder="Password" value={password} autoComplete="current-password"
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={enter(handleLogin)} disabled={loading} />
              <button onClick={handleLogin} disabled={loading}>
                {loading ? "⏳ Logging in..." : "Login"}
              </button>
              {loading && (
                <p className="login-hint center">
                  Pehli baar thoda time lag sakta hai (server wake ho raha hai)
                </p>
              )}
              <p style={{ textAlign: "center", marginTop: "6px" }}>
                <span className="toggle-link" onClick={() => switchMode("forgot")}>🔑 Forgot Password?</span>
              </p>
              <p className="toggle-form">
                <span className="toggle-link" onClick={() => switchMode("register")}>New user? Register here</span>
              </p>
            </>
          )}

          {/* REGISTER */}
          {mode === "register" && (
            <>
              <input type="text" placeholder="Username (3-20, letters/numbers/_)" aria-label="Username" value={username}
                autoComplete="username"
                onChange={(e) => setUsername(e.target.value)} disabled={loading} />
              <input type="email" placeholder="Email" aria-label="Email" value={email}
                autoComplete="email"
                onChange={(e) => setEmail(e.target.value)} disabled={loading} />
              <PasswordInput placeholder="Password" value={password} autoComplete="new-password"
                onChange={(e) => setPassword(e.target.value)} disabled={loading} />
              {password && strength && (
                <div className={`pw-strength ${strength.level}`}>Strength: {strength.label}</div>
              )}
              <p className="login-hint">{PASSWORD_HINT}</p>
              <PasswordInput placeholder="Confirm Password" value={confirmRegPw} autoComplete="new-password"
                onChange={(e) => setConfirmRegPw(e.target.value)}
                onKeyDown={enter(handleRegister)} disabled={loading} />
              <button onClick={handleRegister} disabled={loading}>
                {loading ? "⏳ Registering..." : "Register"}
              </button>
              <p className="toggle-form">
                <span className="toggle-link" onClick={() => switchMode("login")}>Already registered? Login</span>
              </p>
            </>
          )}

          {/* FORGOT */}
          {mode === "forgot" && (
            <>
              <input type="email" placeholder="Registered Email" aria-label="Registered email" value={fpEmail}
                autoComplete="email"
                onChange={(e) => setFpEmail(e.target.value)}
                onKeyDown={enter(() => sendOtp())} disabled={loading} />
              <button onClick={() => sendOtp()} disabled={loading}>
                {loading ? "⏳ Sending OTP..." : "📧 Send OTP"}
              </button>
              <p className="toggle-form">
                <span className="toggle-link" onClick={() => switchMode("login")}>← Back to Login</span>
              </p>
            </>
          )}

          {/* VERIFY OTP */}
          {mode === "verify" && (
            <>
              <p className="login-hint center">
                OTP sent to: <strong style={{ color: "#ff6600" }}>{fpEmail}</strong>
              </p>
              <input type="text" inputMode="numeric" autoComplete="one-time-code"
                placeholder="6-digit OTP" aria-label="6-digit OTP" value={otp} maxLength={6}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                onKeyDown={enter(handleVerifyOtp)} disabled={loading}
                style={{ letterSpacing: "8px", textAlign: "center", fontSize: "20px" }} />
              <button onClick={handleVerifyOtp} disabled={loading}>
                {loading ? "⏳ Verifying..." : "✅ Verify OTP"}
              </button>
              <p className="toggle-form">
                {cooldown > 0 ? (
                  <span style={{ color: "#888" }}>Resend OTP in {cooldown}s</span>
                ) : (
                  <span className="toggle-link" onClick={() => sendOtp({ resend: true })}>Resend OTP</span>
                )}
                {" · "}
                <span className="toggle-link" onClick={() => { setOtp(""); switchMode("forgot"); }}>Change email</span>
              </p>
            </>
          )}

          {/* RESET */}
          {mode === "reset" && (
            <>
              <PasswordInput placeholder="New Password" value={newPassword} autoComplete="new-password"
                onChange={(e) => setNewPassword(e.target.value)} disabled={loading} />
              <PasswordInput placeholder="Confirm Password" value={confirmPw} autoComplete="new-password"
                onChange={(e) => setConfirmPw(e.target.value)}
                onKeyDown={enter(handleResetPassword)} disabled={loading} />
              {newPassword && strength && (
                <div className={`pw-strength ${strength.level}`}>Strength: {strength.label}</div>
              )}
              <button onClick={handleResetPassword} disabled={loading}>
                {loading ? "⏳ Resetting..." : "🔒 Reset Password"}
              </button>
            </>
          )}
        </div>

        <Link to="/" className="login-back">← Back to Home</Link>
      </div>
    </div>
  );
}

export default Login;