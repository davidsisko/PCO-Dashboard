import { useState } from "react";

// ─── CREDENTIALS ─────────────────────────────────────────────────────────────
// Change these to your team's credentials before deploying.
// For multiple users, add more entries to this array.
const USERS = [
  { username: "dsisko",    password: "fnb2025", displayName: "D. Sisko" },
  { username: "jmartinez", password: "fnb2025", displayName: "J. Martinez" },
  { username: "twilliams", password: "fnb2025", displayName: "T. Williams" },
  { username: "admin",     password: "fnb2025", displayName: "Admin" },
];

export default function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);

  const handleSubmit = () => {
    setError("");
    setLoading(true);
    setTimeout(() => {
      const user = USERS.find(
        u => u.username.toLowerCase() === username.trim().toLowerCase() &&
             u.password === password
      );
      if (user) {
        sessionStorage.setItem("acr_user", JSON.stringify(user));
        onLogin(user);
      } else {
        setError("Invalid username or password.");
        setLoading(false);
      }
    }, 600);
  };

  const handleKey = (e) => { if (e.key === "Enter") handleSubmit(); };

  return (
    <div style={{
      minHeight: "100vh", background: "#0a0f1a",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: "'Sora', sans-serif",
    }}>
      {/* Background grid */}
      <div style={{
        position: "fixed", inset: 0, zIndex: 0,
        backgroundImage: "linear-gradient(rgba(59,130,246,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(59,130,246,0.04) 1px, transparent 1px)",
        backgroundSize: "40px 40px",
      }} />

      <div style={{
        position: "relative", zIndex: 1,
        width: "100%", maxWidth: 400,
        padding: "0 24px",
      }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          <div style={{
            width: 56, height: 56, margin: "0 auto 16px",
            background: "linear-gradient(135deg, #1d4ed8, #3b82f6)",
            borderRadius: 14, display: "flex", alignItems: "center",
            justifyContent: "center", fontSize: 22, fontWeight: 800, color: "#fff",
            boxShadow: "0 0 40px rgba(59,130,246,0.3)",
          }}>FN</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: "#f1f5f9", letterSpacing: "0.02em" }}>
            First National Bank
          </div>
          <div style={{ fontSize: 11, color: "#475569", fontFamily: "'DM Mono', monospace", letterSpacing: "0.1em", marginTop: 4 }}>
            MERCHANT ACQUIRING · CREDIT RISK
          </div>
        </div>

        {/* Card */}
        <div style={{
          background: "rgba(255,255,255,0.03)",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 16, padding: "36px 32px",
          boxShadow: "0 24px 80px rgba(0,0,0,0.4)",
        }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: "#94a3b8", marginBottom: 28, textAlign: "center" }}>
            Annual Credit Review Dashboard
          </div>

          {/* Username */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", fontSize: 10, color: "#475569", fontFamily: "'DM Mono', monospace", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 6 }}>
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              onKeyDown={handleKey}
              autoFocus
              style={{
                width: "100%", padding: "10px 14px",
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 8, color: "#f1f5f9", fontSize: 13,
                fontFamily: "'DM Mono', monospace", outline: "none",
                transition: "border-color 0.2s",
              }}
              onFocus={e => e.target.style.borderColor = "rgba(59,130,246,0.5)"}
              onBlur={e => e.target.style.borderColor = "rgba(255,255,255,0.1)"}
              placeholder="e.g. dsisko"
            />
          </div>

          {/* Password */}
          <div style={{ marginBottom: 24 }}>
            <label style={{ display: "block", fontSize: 10, color: "#475569", fontFamily: "'DM Mono', monospace", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 6 }}>
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              onKeyDown={handleKey}
              style={{
                width: "100%", padding: "10px 14px",
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 8, color: "#f1f5f9", fontSize: 13,
                fontFamily: "'DM Mono', monospace", outline: "none",
                transition: "border-color 0.2s",
              }}
              onFocus={e => e.target.style.borderColor = "rgba(59,130,246,0.5)"}
              onBlur={e => e.target.style.borderColor = "rgba(255,255,255,0.1)"}
              placeholder="••••••••"
            />
          </div>

          {/* Error */}
          {error && (
            <div style={{
              background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)",
              borderRadius: 6, padding: "8px 12px", marginBottom: 16,
              fontSize: 11, color: "#f87171", fontFamily: "'DM Mono', monospace", textAlign: "center",
            }}>{error}</div>
          )}

          {/* Submit */}
          <button
            onClick={handleSubmit}
            disabled={loading || !username || !password}
            style={{
              width: "100%", padding: "11px",
              background: loading || !username || !password
                ? "rgba(59,130,246,0.3)"
                : "linear-gradient(135deg, #1d4ed8, #3b82f6)",
              border: "none", borderRadius: 8,
              color: "#fff", fontSize: 13, fontWeight: 600,
              cursor: loading || !username || !password ? "not-allowed" : "pointer",
              transition: "opacity 0.2s",
              letterSpacing: "0.03em",
            }}
          >
            {loading ? "Signing in…" : "Sign In →"}
          </button>
        </div>

        <div style={{ textAlign: "center", marginTop: 24, fontSize: 10, color: "#1e3a5f", fontFamily: "'DM Mono', monospace" }}>
          CONFIDENTIAL · INTERNAL USE ONLY · FNB CREDIT RISK
        </div>
      </div>
    </div>
  );
}
