import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import api from "../api/axios";
import { ChefHat, Eye, EyeOff, Sun, Moon } from "lucide-react";

export default function Login() {
  const [email, setEmail] = useState("admin@dailytable.com");
  const [password, setPassword] = useState("admin123");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { login } = useAuth();
  const { isDark, toggle } = useTheme();
  const navigate = useNavigate();

  const handleSeed = async () => {
    try {
      const res = await api.get("/seed");
      setError(res.data.message);
    } catch {
      setError("Seed failed");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await api.post("/auth/login", { email, password });
      login(res.data.token, res.data.user);
      navigate("/");
    } catch (err) {
      setError(
        err.response?.data?.error || "Login failed. Check your credentials.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
        position: "relative",
      }}
    >
      {/* Theme toggle top-right */}
      <button
        onClick={toggle}
        style={{
          position: "fixed",
          top: 20,
          right: 20,
          background: "var(--bg-card)",
          border: "1.5px solid var(--border)",
          borderRadius: 10,
          padding: "8px 14px",
          cursor: "pointer",
          color: "var(--text-sub)",
          fontSize: "0.8rem",
          fontWeight: 600,
          display: "flex",
          alignItems: "center",
          gap: 6,
          fontFamily: "inherit",
          boxShadow: "var(--shadow-sm)",
          transition: "all 0.18s",
        }}
      >
        {isDark ? <Sun size={14} /> : <Moon size={14} />}
        {isDark ? "Light" : "Dark"}
      </button>

      {/* Decorative blobs */}
      <div
        style={{
          position: "fixed",
          top: "-10%",
          right: "-5%",
          width: 480,
          height: 480,
          background:
            "radial-gradient(circle, rgba(255,107,53,0.12) 0%, transparent 70%)",
          borderRadius: "50%",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "fixed",
          bottom: "-5%",
          left: "-5%",
          width: 360,
          height: 360,
          background:
            "radial-gradient(circle, rgba(99,102,241,0.08) 0%, transparent 70%)",
          borderRadius: "50%",
          pointerEvents: "none",
        }}
      />

      <div style={{ width: "100%", maxWidth: 420, position: "relative" }}>
        {/* Card */}
        <div className="card animate-in" style={{ padding: "40px 36px" }}>
          {/* Logo */}
          <div style={{ textAlign: "center", marginBottom: 32 }}>
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: 16,
                background: "linear-gradient(135deg,#ff6b35,#e63946)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 16px",
                boxShadow: "0 8px 24px rgba(255,107,53,0.3)",
              }}
            >
              <ChefHat size={26} color="#fff" />
            </div>
            <h1
              style={{
                fontSize: "1.5rem",
                fontWeight: 800,
                color: "var(--text)",
                letterSpacing: "-0.02em",
              }}
            >
              The Daily Table
            </h1>
            <p
              style={{
                color: "var(--text-muted)",
                fontSize: "0.85rem",
                marginTop: 6,
              }}
            >
              Sign in to your POS account
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            style={{ display: "flex", flexDirection: "column", gap: 18 }}
          >
            <div>
              <label className="label">Email address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-base"
                placeholder="admin@dailytable.com"
                required
              />
            </div>

            <div>
              <label className="label">Password</label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-base"
                  style={{ paddingRight: 44 }}
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  style={{
                    position: "absolute",
                    right: 12,
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "var(--text-muted)",
                    display: "flex",
                    padding: 2,
                    transition: "color 0.15s",
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.color = "var(--text)")
                  }
                  onMouseLeave={(e) => (e.currentTarget.style.color = "")}
                >
                  {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {error && (
              <div
                style={{
                  background: error.includes("seeded")
                    ? "rgba(16,185,129,0.08)"
                    : "rgba(239,68,68,0.08)",
                  border: `1px solid ${error.includes("seeded") ? "rgba(16,185,129,0.2)" : "rgba(239,68,68,0.2)"}`,
                  borderRadius: 10,
                  padding: "10px 14px",
                  color: error.includes("seeded") ? "#10b981" : "#ef4444",
                  fontSize: "0.82rem",
                  lineHeight: 1.5,
                }}
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary"
              style={{ marginTop: 4, padding: "13px 22px" }}
            >
              {loading ? (
                <span
                  className="spin"
                  style={{
                    width: 16,
                    height: 16,
                    border: "2px solid rgba(255,255,255,0.3)",
                    borderTopColor: "#fff",
                    borderRadius: "50%",
                    display: "inline-block",
                  }}
                />
              ) : null}
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <div
            style={{
              marginTop: 24,
              paddingTop: 20,
              borderTop: "1px solid var(--border-soft)",
              textAlign: "center",
            }}
          >
            <button
              onClick={handleSeed}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                fontFamily: "inherit",
                color: "var(--text-muted)",
                fontSize: "0.8rem",
                textDecoration: "underline",
                textDecorationColor: "var(--border)",
                textUnderlineOffset: 3,
                transition: "color 0.15s",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "#ff6b35")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "")}
            >
              First time? Create admin account
            </button>
          </div>
        </div>

        <p
          style={{
            textAlign: "center",
            marginTop: 16,
            color: "var(--text-muted)",
            fontSize: "0.75rem",
          }}
        >
          The Daily Table POS &mdash; v1.0
        </p>
      </div>
    </div>
  );
}
