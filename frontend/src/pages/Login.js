import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Localhost pe local backend, deployed site pe Render backend
const API =
  process.env.REACT_APP_API_URL ||
  (window.location.hostname === "localhost"
    ? "http://localhost:5000/api"
    : "https://heattreat-backend.onrender.com/api");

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

function Login() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [mode, setMode] = useState("login");

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null); // { type: "error" | "success", text }

  const [fpEmail, setFpEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPw, setConfirmPw] = useState("");

  const showNotice = (type, text, ms = 5000) => {
    setNotice({ type, text });
    if (ms) setTimeout(() => setNotice(null), ms);
  };

  const switchMode = (m) => { setMode(m); setNotice(null); };

  // ── Login ──
  const handleLogin = async () => {
    if (!username.trim() || !password) return showNotice("error", "Username aur password dono daalo");
    setLoading(true);
    const { ok, data } = await post("/auth/login", { username: username.trim(), password });
    setLoading(false);
    if (!ok) return showNotice("error", data.message || "Login failed");

    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    setUser(data.user); // context sync
    navigate(data.user?.role === "admin" ? "/admin-dashboard" : "/home");
  };

  // ── Register ──
  const handleRegister = async () => {
    if (!username.trim() || !email.trim() || !password)
      return showNotice("error", "Saari fields fill karo");
    if (password.length < 6)
      return showNotice("error", "Password kam se kam 6 characters ka hona chahiye");
    setLoading(true);
    const { ok, data } = await post("/auth/register", {
      username: username.trim(),
      email: email.trim(),
      password,
    });
    setLoading(false);
    if (!ok) return showNotice("error", data.message || "Registration failed");

    setPassword("");
    setEmail("");
    setMode("login");
    showNotice("success", "✅ Registration ho gaya! Ab login karo.");
  };

  // ── Forgot password flow ──
  const handleSendOtp = async () => {
    if (!fpEmail.trim()) return showNotice("error", "Email daalo");
    setLoading(true);
    const { ok, data } = await post("/auth/forgot-password", { email: fpEmail.trim() });
    setLoading(false);
    if (!ok) return showNotice("error", data.message || "Email nahi mila");
    setMode("verify");
    showNotice("success", "OTP email pe bhej diya gaya hai");
  };

  const handleVerifyOtp = async () => {
    if (!otp.trim()) return showNotice("error", "OTP daalo");
    setLoading(true);
    const { ok, data } = await post("/auth/verify-otp", { email: fpEmail.trim(), otp: otp.trim() });
    setLoading(false);
    if (!ok) return showNotice("error", data.message || "Galat OTP");
    setMode("reset");
    setNotice(null);
  };

  const handleResetPassword = async () => {
    if (!newPassword || !confirmPw) return showNotice("error", "Dono password fields fill karo");
    if (newPassword !== confirmPw) return showNotice("error", "Passwords match nahi kar rahe");
    if (newPassword.length < 6) return showNotice("error", "Password kam se kam 6 characters ka hona chahiye");
    setLoading(true);
    const { ok, data } = await post("/auth/reset-password", {
      email: fpEmail.trim(),
      otp: otp.trim(),
      newPassword,
    });
    setLoading(false);
    if (!ok) return showNotice("error", data.message || "Reset failed");

    setFpEmail(""); setOtp(""); setNewPassword(""); setConfirmPw("");
    setMode("login");
    showNotice("success", "✅ Password reset ho gaya! Ab login karo.");
  };

  const titles = {
    login: "Login",
    register: "Register",
    forgot: "🔑 Forgot Password",
    verify: "✉️ Verify OTP",
    reset: "🔒 New Password",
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

  return (
    <div
      className="login-bg"
      style={{ backgroundImage: `url(${process.env.PUBLIC_URL}/background/background2.jpg)` }}
    >
      <div className="login-container">
        <h2>{titles[mode]}</h2>

        {notice && <div style={noticeStyle}>{notice.text}</div>}

        <div className="form-container">
          {/* LOGIN */}
          {mode === "login" && (
            <>
              <input type="text" placeholder="Username" value={username}
                onChange={(e) => setUsername(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleLogin()} disabled={loading} />
              <input type="password" placeholder="Password" value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleLogin()} disabled={loading} />
              <button onClick={handleLogin} disabled={loading}>
                {loading ? "⏳ Logging in..." : "Login"}
              </button>
              {loading && (
                <p style={{ color: "#888", fontSize: "12px", textAlign: "center" }}>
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
              <input type="text" placeholder="Username" value={username}
                onChange={(e) => setUsername(e.target.value)} disabled={loading} />
              <input type="email" placeholder="Email" value={email}
                onChange={(e) => setEmail(e.target.value)} disabled={loading} />
              <input type="password" placeholder="Password (min 6 characters)" value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleRegister()} disabled={loading} />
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
              <p style={{ color: "#888", fontSize: "13px", textAlign: "center" }}>
                Registered email daalo — OTP bhejenge!
              </p>
              <input type="email" placeholder="Registered Email" value={fpEmail}
                onChange={(e) => setFpEmail(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSendOtp()} disabled={loading} />
              <button onClick={handleSendOtp} disabled={loading}>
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
              <p style={{ color: "#888", fontSize: "13px", textAlign: "center" }}>
                OTP sent to: <strong style={{ color: "#ff6600" }}>{fpEmail}</strong>
              </p>
              <input type="text" placeholder="6-digit OTP" value={otp} maxLength={6}
                onChange={(e) => setOtp(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleVerifyOtp()} disabled={loading}
                style={{ letterSpacing: "8px", textAlign: "center", fontSize: "20px" }} />
              <button onClick={handleVerifyOtp} disabled={loading}>
                {loading ? "⏳ Verifying..." : "✅ Verify OTP"}
              </button>
              <p className="toggle-form">
                <span className="toggle-link" onClick={() => { setOtp(""); switchMode("forgot"); }}>Resend OTP</span>
              </p>
            </>
          )}

          {/* RESET */}
          {mode === "reset" && (
            <>
              <input type="password" placeholder="New Password" value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)} disabled={loading} />
              <input type="password" placeholder="Confirm Password" value={confirmPw}
                onChange={(e) => setConfirmPw(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleResetPassword()} disabled={loading} />
              {newPassword && (
                <div style={{
                  padding: "8px 12px", borderRadius: "8px", fontSize: "12px",
                  background: newPassword.length >= 8 ? "rgba(16,185,129,0.1)" : newPassword.length >= 6 ? "rgba(255,102,0,0.1)" : "rgba(239,68,68,0.1)",
                  color: newPassword.length >= 8 ? "#10b981" : newPassword.length >= 6 ? "#ff6600" : "#ef4444",
                }}>
                  Strength: {newPassword.length >= 8 ? "Strong 💪" : newPassword.length >= 6 ? "Medium 👍" : "Weak ⚠️"}
                </div>
              )}
              <button onClick={handleResetPassword} disabled={loading}>
                {loading ? "⏳ Resetting..." : "🔒 Reset Password"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default Login;