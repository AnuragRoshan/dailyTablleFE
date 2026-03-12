import { useEffect, useState } from "react";
import api from "../api/axios";
import { usePrivacy } from "../context/PrivacyContext";
import {
  TrendingUp,
  Layers,
  IndianRupee,
  ArrowRight,
  ShoppingBag,
} from "lucide-react";
import { Link } from "react-router-dom";

function StatCard({ icon: Icon, label, value, orders, iconBg }) {
  return (
    <div
      className="card animate-in"
      style={{
        padding: "24px 28px",
        display: "flex",
        alignItems: "flex-start",
        gap: 18,
      }}
    >
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: 14,
          flexShrink: 0,
          background: iconBg,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon size={22} color="#fff" />
      </div>
      <div style={{ flex: 1 }}>
        <p
          style={{
            color: "var(--text-muted)",
            fontSize: "0.8rem",
            fontWeight: 500,
            marginBottom: 6,
          }}
        >
          {label}
        </p>
        <p
          style={{
            fontSize: "1.65rem",
            fontWeight: 800,
            color: "var(--text)",
            letterSpacing: "-0.03em",
            lineHeight: 1,
          }}
        >
          {value}
        </p>
        <p
          style={{
            color: "var(--text-muted)",
            fontSize: "0.75rem",
            marginTop: 6,
          }}
        >
          {orders} orders today
        </p>
      </div>
    </div>
  );
}

const quickLinks = [
  {
    to: "/billing",
    label: "New Bill",
    sub: "Start a new order",
    accent: "linear-gradient(135deg,#ff6b35,#e63946)",
  },
  {
    to: "/menu",
    label: "Manage Menu",
    sub: "Add or edit items",
    accent: "linear-gradient(135deg,#6366f1,#8b5cf6)",
  },
  {
    to: "/reports",
    label: "View Reports",
    sub: "Revenue & analytics",
    accent: "linear-gradient(135deg,#10b981,#14b8a6)",
  },
];

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const { mask, maskNum } = usePrivacy();

  useEffect(() => {
    api
      .get("/reports/summary")
      .then((r) => setSummary(r.data))
      .catch(() => {});
  }, []);

  const fmt = (n) =>
    `₹${(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const d = (n) => mask(fmt(n));
  const o = (n) => maskNum(n ?? 0);

  return (
    <div style={{ maxWidth: 1100 }}>
      {/* Page header */}
      <div style={{ marginBottom: 32 }}>
        <h1
          style={{
            fontSize: "1.75rem",
            fontWeight: 800,
            color: "var(--text)",
            letterSpacing: "-0.03em",
          }}
        >
          Dashboard
        </h1>
        <p
          style={{
            color: "var(--text-muted)",
            fontSize: "0.875rem",
            marginTop: 6,
          }}
        >
          Welcome back! Here's your restaurant overview.
        </p>
      </div>

      {/* Stats */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 20,
          marginBottom: 28,
        }}
      >
        <StatCard
          icon={IndianRupee}
          label="Today's Revenue"
          value={d(summary?.today?.revenue)}
          orders={o(summary?.today?.orders)}
          iconBg="linear-gradient(135deg,#ff6b35,#e63946)"
        />
        <StatCard
          icon={TrendingUp}
          label="This Week"
          value={d(summary?.week?.revenue)}
          orders={o(summary?.week?.orders)}
          iconBg="linear-gradient(135deg,#6366f1,#8b5cf6)"
        />
        <StatCard
          icon={Layers}
          label="This Month"
          value={d(summary?.month?.revenue)}
          orders={o(summary?.month?.orders)}
          iconBg="linear-gradient(135deg,#10b981,#14b8a6)"
        />
      </div>

      {/* Quick links */}
      <div className="card" style={{ padding: "28px 32px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 20,
          }}
        >
          <div>
            <h2
              style={{
                fontSize: "1rem",
                fontWeight: 700,
                color: "var(--text)",
              }}
            >
              Quick Actions
            </h2>
            <p
              style={{
                color: "var(--text-muted)",
                fontSize: "0.8rem",
                marginTop: 3,
              }}
            >
              Jump straight into your work
            </p>
          </div>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 16,
          }}
        >
          {quickLinks.map(({ to, label, sub, accent }) => (
            <Link
              key={to}
              to={to}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                background: accent,
                borderRadius: 14,
                padding: "20px 22px",
                textDecoration: "none",
                transition: "transform 0.15s, box-shadow 0.15s",
                boxShadow: "0 4px 16px rgba(0,0,0,0.18)",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = "translateY(-2px)";
                e.currentTarget.style.boxShadow = "0 8px 24px rgba(0,0,0,0.25)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "";
                e.currentTarget.style.boxShadow = "0 4px 16px rgba(0,0,0,0.18)";
              }}
            >
              <div>
                <p
                  style={{ color: "#fff", fontWeight: 700, fontSize: "0.9rem" }}
                >
                  {label}
                </p>
                <p
                  style={{
                    color: "rgba(255,255,255,0.7)",
                    fontSize: "0.75rem",
                    marginTop: 3,
                  }}
                >
                  {sub}
                </p>
              </div>
              <ArrowRight size={18} color="rgba(255,255,255,0.85)" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
