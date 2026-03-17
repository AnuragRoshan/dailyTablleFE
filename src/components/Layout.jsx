import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { usePrivacy } from "../context/PrivacyContext";
import {
  LayoutDashboard,
  UtensilsCrossed,
  Receipt,
  BarChart3,
  LogOut,
  ChefHat,
  Sun,
  Moon,
  Clock,
  Eye,
  EyeOff,
  ListChecks,
} from "lucide-react";
import { useEffect, useState } from 'react'

const navItems = [
  { to: "/",              label: "Dashboard",     icon: LayoutDashboard },
  { to: "/menu",          label: "Menu",          icon: UtensilsCrossed },
  { to: "/billing",       label: "New Order",      icon: Receipt },
  { to: "/active-orders", label: "Active Orders",  icon: ListChecks,  badge: true },
  { to: "/history",       label: "Order History",  icon: Clock },
  { to: "/reports",       label: "Reports",        icon: BarChart3 },
];

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const { isDark, toggle } = useTheme();
  const { isPrivate, toggle: togglePrivacy } = usePrivacy();
  const navigate = useNavigate();
  const [activeCount, setActiveCount] = useState(0);

  // Poll active orders count every 30s for the badge
  useEffect(() => {
    const fetchCount = () =>
      import('../api/axios').then(m => m.default.get('/orders/active'))
        .then(r => setActiveCount(r.data?.length ?? 0)).catch(() => {});
    fetchCount();
    const t = setInterval(fetchCount, 30000);
    return () => clearInterval(t);
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div
      style={{ display: "flex", minHeight: "100vh", background: "var(--bg)" }}
    >
      {/* ── Sidebar ── */}
      <aside
        style={{
          width: 240,
          background: "var(--sidebar-bg)",
          borderRight: "1px solid var(--sidebar-border)",
          display: "flex",
          flexDirection: "column",
          flexShrink: 0,
          position: "sticky",
          top: 0,
          height: "100vh",
        }}
      >
        {/* Logo */}
        <div
          style={{
            padding: "28px 20px 24px",
            borderBottom: "1px solid var(--sidebar-border)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: "linear-gradient(135deg,#ff6b35,#e63946)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 4px 14px rgba(255,107,53,0.35)",
                flexShrink: 0,
              }}
            >
              <ChefHat size={20} color="#fff" />
            </div>
            <div>
              <p
                style={{
                  color: "#fff",
                  fontWeight: 700,
                  fontSize: "0.875rem",
                  lineHeight: 1.3,
                }}
              >
                The Daily Table
              </p>
              <p
                style={{
                  color: "var(--sidebar-text)",
                  fontSize: "0.72rem",
                  marginTop: 1,
                }}
              >
                Restaurant POS
              </p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav
          style={{
            flex: 1,
            padding: "16px 12px",
            display: "flex",
            flexDirection: "column",
            gap: 4,
          }}
        >
          <p
            style={{
              color: "var(--sidebar-text)",
              fontSize: "0.68rem",
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              padding: "4px 10px 10px",
            }}
          >
            Main Menu
          </p>
          {navItems.map(({ to, label, icon: Icon, badge }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              style={({ isActive }) => ({
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "10px 12px",
                borderRadius: 10,
                textDecoration: "none",
                fontSize: "0.875rem",
                fontWeight: isActive ? 600 : 500,
                color: isActive ? "#ff6b35" : "var(--sidebar-text)",
                background: isActive ? "rgba(255,107,53,0.12)" : "transparent",
                transition: "all 0.15s ease",
              })}
              onMouseEnter={(e) => {
                if (!e.currentTarget.classList.contains("active")) {
                  e.currentTarget.style.background = "rgba(255,255,255,0.05)";
                  e.currentTarget.style.color = "#fff";
                }
              }}
              onMouseLeave={(e) => {
                if (!e.currentTarget.getAttribute("aria-current")) {
                  e.currentTarget.style.background = "";
                  e.currentTarget.style.color = "#94a3b8";
                }
              }}
            >
              {({ isActive }) => (
                <>
                  <Icon size={16} color={isActive ? "#ff6b35" : undefined} />
                  <span style={{ flex: 1 }}>{label}</span>
                  {badge && activeCount > 0 && (
                    <span style={{
                      minWidth: 18, height: 18, background: '#ff6b35', color: '#fff',
                      borderRadius: 99, fontSize: '0.65rem', fontWeight: 800,
                      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 5px',
                    }}>{activeCount}</span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div
          style={{
            padding: "16px 12px",
            borderTop: "1px solid var(--sidebar-border)",
          }}
        >
          <div
            style={{
              background: "rgba(255,255,255,0.04)",
              borderRadius: 12,
              padding: "12px 14px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div>
              <p
                style={{
                  color: "#f1f5f9",
                  fontSize: "0.8rem",
                  fontWeight: 600,
                }}
              >
                {user?.name}
              </p>
              <p
                style={{
                  color: "var(--sidebar-text)",
                  fontSize: "0.7rem",
                  marginTop: 2,
                  textTransform: "capitalize",
                }}
              >
                {user?.role}
              </p>
            </div>
            <button
              onClick={handleLogout}
              title="Logout"
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "var(--sidebar-text)",
                padding: 6,
                borderRadius: 8,
                display: "flex",
                alignItems: "center",
                transition: "color 0.15s, background 0.15s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = "#ef4444";
                e.currentTarget.style.background = "rgba(239,68,68,0.1)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = "";
                e.currentTarget.style.background = "";
              }}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main ── */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* Topbar */}
        <header
          style={{
            height: 64,
            background: "var(--bg-card)",
            borderBottom: "1px solid var(--border)",
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            padding: "0 32px",
            position: "sticky",
            top: 0,
            zIndex: 10,
            boxShadow: "var(--shadow-sm)",
            flexShrink: 0,
          }}
        >
          {/* Privacy Toggle */}
          <button
            onClick={togglePrivacy}
            title={isPrivate ? "Show numbers" : "Hide numbers"}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: isPrivate
                ? "rgba(239,68,68,0.08)"
                : "var(--bg-hover)",
              border: "1.5px solid",
              borderColor: isPrivate ? "rgba(239,68,68,0.35)" : "var(--border)",
              borderRadius: 10,
              padding: "8px 14px",
              cursor: "pointer",
              color: isPrivate ? "#ef4444" : "var(--text-sub)",
              fontSize: "0.8rem",
              fontWeight: 600,
              transition: "all 0.18s",
              fontFamily: "inherit",
              marginRight: 10,
            }}
            onMouseEnter={(e) => {
              if (!isPrivate) {
                e.currentTarget.style.borderColor = "#ef4444";
                e.currentTarget.style.color = "#ef4444";
              }
            }}
            onMouseLeave={(e) => {
              if (!isPrivate) {
                e.currentTarget.style.borderColor = "";
                e.currentTarget.style.color = "";
              }
            }}
          >
            {isPrivate ? <EyeOff size={15} /> : <Eye size={15} />}
            {isPrivate ? "Hidden" : "Hide"}
          </button>

          {/* Theme Toggle */}
          <button
            onClick={toggle}
            title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "var(--bg-hover)",
              border: "1.5px solid var(--border)",
              borderRadius: 10,
              padding: "8px 14px",
              cursor: "pointer",
              color: "var(--text-sub)",
              fontSize: "0.8rem",
              fontWeight: 600,
              transition: "all 0.18s",
              fontFamily: "inherit",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = "#ff6b35";
              e.currentTarget.style.color = "#ff6b35";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = "";
              e.currentTarget.style.color = "";
            }}
          >
            {isDark ? <Sun size={15} /> : <Moon size={15} />}
            {isDark ? "Light" : "Dark"}
          </button>
        </header>

        {/* Page content */}
        <main style={{ flex: 1, overflow: "auto", padding: "32px 36px" }}>
          {children}
        </main>
      </div>
    </div>
  );
}
