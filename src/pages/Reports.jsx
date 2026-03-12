import { useEffect, useState, useCallback } from "react";
import api from "../api/axios";
import { usePrivacy } from "../context/PrivacyContext";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
} from "recharts";
import {
  TrendingUp,
  Package,
  IndianRupee,
  ShoppingBag,
  Clock,
  CreditCard,
  Filter,
  Calendar,
} from "lucide-react";

/* ─── Tooltip ─── */
function CustomTooltip({ active, payload, label, prefix = "₹", suffix = "" }) {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border)",
        borderRadius: 10,
        padding: "10px 14px",
        fontSize: "0.8rem",
        boxShadow: "var(--shadow-md)",
      }}
    >
      <p style={{ color: "var(--text-muted)", marginBottom: 5 }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color || "#ff6b35", fontWeight: 700 }}>
          {p.name}:{" "}
          {p.name === "orders" || p.name === "Orders"
            ? `${p.value}`
            : `₹${Number(p.value).toFixed(2)}`}
          {suffix}
        </p>
      ))}
    </div>
  );
}

const PIE_COLORS = { cash: "#ff6b35", card: "#6366f1", upi: "#10b981" };
const getPieColor = (mode) => PIE_COLORS[mode?.toLowerCase()] || "#94a3b8";

/* ─── Filter bar ─── */
function FilterBar({ filters, onChange }) {
  // Quick range presets
  const presets = [
    { label: "Today", days: 0 },
    { label: "7 days", days: 7 },
    { label: "30 days", days: 30 },
    { label: "All", days: null },
  ];

  const applyPreset = (days) => {
    if (days === null) {
      onChange({ ...filters, from: "", to: "" });
      return;
    }
    const to = new Date();
    const from = new Date();
    from.setDate(from.getDate() - days);
    const fmt = (d) => d.toISOString().slice(0, 10);
    onChange({ ...filters, from: fmt(from), to: fmt(to) });
  };

  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 10,
        marginBottom: 24,
        padding: "14px 18px",
        background: "var(--bg-card)",
        borderRadius: 14,
        border: "1px solid var(--border)",
      }}
    >
      <Filter size={14} color="var(--text-muted)" />
      <span
        style={{
          fontSize: "0.78rem",
          fontWeight: 600,
          color: "var(--text-muted)",
          marginRight: 4,
        }}
      >
        Filters
      </span>

      {/* Quick presets */}
      <div style={{ display: "flex", gap: 6 }}>
        {presets.map((p) => (
          <button
            key={p.label}
            onClick={() => applyPreset(p.days)}
            style={{
              padding: "4px 11px",
              borderRadius: 8,
              fontSize: "0.75rem",
              fontWeight: 600,
              border: "1.5px solid var(--border)",
              cursor: "pointer",
              fontFamily: "inherit",
              background: "var(--bg-input)",
              color: "var(--text-sub)",
              transition: "all 0.12s",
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
            {p.label}
          </button>
        ))}
      </div>

      {/* Date range */}
      <div
        style={{ display: "flex", alignItems: "center", gap: 6, marginLeft: 4 }}
      >
        <Calendar size={13} color="var(--text-muted)" />
        <input
          type="date"
          value={filters.from}
          onChange={(e) => onChange({ ...filters, from: e.target.value })}
          className="input-base"
          style={{ padding: "4px 8px", fontSize: "0.78rem", width: 136 }}
        />
        <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
          to
        </span>
        <input
          type="date"
          value={filters.to}
          onChange={(e) => onChange({ ...filters, to: e.target.value })}
          className="input-base"
          style={{ padding: "4px 8px", fontSize: "0.78rem", width: 136 }}
        />
      </div>

      {/* Payment mode */}
      <div
        style={{ display: "flex", alignItems: "center", gap: 6, marginLeft: 4 }}
      >
        <CreditCard size={13} color="var(--text-muted)" />
        <select
          value={filters.payment_mode}
          onChange={(e) =>
            onChange({ ...filters, payment_mode: e.target.value })
          }
          className="input-base"
          style={{ padding: "4px 8px", fontSize: "0.78rem" }}
        >
          <option value="">All Payments</option>
          <option value="cash">Cash</option>
          <option value="card">Card</option>
          <option value="upi">UPI</option>
        </select>
      </div>

      {/* Clear */}
      {(filters.from || filters.to || filters.payment_mode) && (
        <button
          onClick={() => onChange({ from: "", to: "", payment_mode: "" })}
          style={{
            fontSize: "0.72rem",
            color: "#ef4444",
            background: "none",
            border: "none",
            cursor: "pointer",
            fontWeight: 600,
            marginLeft: "auto",
          }}
        >
          Clear filters
        </button>
      )}
    </div>
  );
}

/* ─── Empty state ─── */
function Empty({ h = 200 }) {
  return (
    <div
      style={{
        height: h,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "var(--text-muted)",
        fontSize: "0.82rem",
      }}
    >
      No data for selected range
    </div>
  );
}

/* ─── Main Page ─── */
export default function Reports() {
  const [daily, setDaily] = useState([]);
  const [topItems, setTopItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [payBreakdown, setPayBreakdown] = useState([]);
  const [hourly, setHourly] = useState([]);
  const [avgOrder, setAvgOrder] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    from: "",
    to: "",
    payment_mode: "",
  });
  const { mask, maskNum, isPrivate } = usePrivacy();

  const buildParams = useCallback((f) => {
    const p = new URLSearchParams();
    if (f.from) p.set("from", f.from);
    if (f.to) p.set("to", f.to);
    if (f.payment_mode) p.set("payment_mode", f.payment_mode);
    return p.toString() ? `?${p}` : "";
  }, []);

  const load = useCallback(
    async (f) => {
      setLoading(true);
      const q = buildParams(f);
      try {
        const [d, t, s, pb, h, ao] = await Promise.all([
          api.get(`/reports/daily${q}`),
          api.get(`/reports/top-items${q}`),
          api.get(`/reports/summary`),
          api.get(`/reports/payment-breakdown${q}`),
          api.get(`/reports/hourly${q}`),
          api.get(`/reports/avg-order${q}`),
        ]);
        setDaily(d.data);
        setTopItems(t.data);
        setSummary(s.data);
        setPayBreakdown(pb.data);
        setHourly(h.data);
        setAvgOrder(ao.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    },
    [buildParams],
  );

  useEffect(() => {
    load(filters);
  }, [filters, load]);

  const fmt = (n) =>
    `₹${(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const d = (n) => mask(fmt(n)); // masked currency
  const o = (n) => maskNum(n ?? 0); // masked order count

  const summaryCards = [
    {
      label: "Today",
      value: d(summary?.today?.revenue),
      orders: o(summary?.today?.orders),
      icon: IndianRupee,
      accent: "#ff6b35",
    },
    {
      label: "This Week",
      value: d(summary?.week?.revenue),
      orders: o(summary?.week?.orders),
      icon: TrendingUp,
      accent: "#6366f1",
    },
    {
      label: "This Month",
      value: d(summary?.month?.revenue),
      orders: o(summary?.month?.orders),
      icon: ShoppingBag,
      accent: "#10b981",
    },
  ];

  const totalPayRev = payBreakdown.reduce((s, p) => s + p.revenue, 0);

  return (
    <div style={{ maxWidth: 1100 }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h1
          style={{
            fontSize: "1.75rem",
            fontWeight: 800,
            color: "var(--text)",
            letterSpacing: "-0.03em",
          }}
        >
          Reports & Analytics
        </h1>
        <p
          style={{
            color: "var(--text-muted)",
            fontSize: "0.875rem",
            marginTop: 6,
          }}
        >
          Revenue, trends and performance insights
        </p>
      </div>

      {/* Filters */}
      <FilterBar filters={filters} onChange={setFilters} />

      {/* Summary cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 20,
          marginBottom: 28,
        }}
      >
        {summaryCards.map(({ label, value, orders, icon: Icon, accent }) => (
          <div
            key={label}
            className="card animate-in"
            style={{
              padding: "22px 24px",
              display: "flex",
              alignItems: "flex-start",
              gap: 16,
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                flexShrink: 0,
                background: `${accent}18`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon size={20} color={accent} />
            </div>
            <div>
              <p
                style={{
                  color: "var(--text-muted)",
                  fontSize: "0.78rem",
                  fontWeight: 500,
                }}
              >
                {label}
              </p>
              <p
                style={{
                  fontSize: "1.45rem",
                  fontWeight: 800,
                  color: "var(--text)",
                  letterSpacing: "-0.03em",
                  lineHeight: 1.2,
                  marginTop: 4,
                }}
              >
                {value}
              </p>
              <p
                style={{
                  color: "var(--text-muted)",
                  fontSize: "0.72rem",
                  marginTop: 4,
                }}
              >
                {orders} orders
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Row 1: Daily Revenue + Order Volume */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.6fr 1fr",
          gap: 24,
          marginBottom: 24,
        }}
      >
        {/* Daily Revenue */}
        <div className="card" style={{ padding: "24px 28px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginBottom: 20,
            }}
          >
            <TrendingUp size={17} color="#ff6b35" />
            <h2
              style={{
                fontWeight: 700,
                color: "var(--text)",
                fontSize: "0.95rem",
              }}
            >
              Daily Revenue
            </h2>
          </div>
          {daily.length === 0 ? (
            <Empty />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart
                data={daily}
                margin={{ top: 4, right: 4, left: -10, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border)"
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  tick={{ fill: "var(--text-muted)", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "var(--text-muted)", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${v}`}
                />
                <Tooltip
                  content={<CustomTooltip />}
                  cursor={{ fill: "var(--bg-hover)" }}
                />
                <defs>
                  <linearGradient id="revBar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ff6b35" />
                    <stop
                      offset="100%"
                      stopColor="#e63946"
                      stopOpacity={0.75}
                    />
                  </linearGradient>
                </defs>
                <Bar
                  dataKey="revenue"
                  fill="url(#revBar)"
                  radius={[6, 6, 0, 0]}
                  name="revenue"
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Order Volume */}
        <div className="card" style={{ padding: "24px 28px" }}>
          <h2
            style={{
              fontWeight: 700,
              color: "var(--text)",
              fontSize: "0.95rem",
              marginBottom: 20,
            }}
          >
            Order Volume
          </h2>
          {daily.length === 0 ? (
            <Empty />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart
                data={daily}
                margin={{ top: 4, right: 4, left: -16, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border)"
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  tick={{ fill: "var(--text-muted)", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "var(--text-muted)", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<CustomTooltip />} />
                <Line
                  type="monotone"
                  dataKey="orders"
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  dot={{ fill: "#6366f1", r: 4, strokeWidth: 0 }}
                  name="orders"
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Row 2: Avg Order Value + Payment Breakdown */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.6fr 1fr",
          gap: 24,
          marginBottom: 24,
        }}
      >
        {/* Avg Order Value */}
        <div className="card" style={{ padding: "24px 28px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginBottom: 20,
            }}
          >
            <IndianRupee size={17} color="#10b981" />
            <h2
              style={{
                fontWeight: 700,
                color: "var(--text)",
                fontSize: "0.95rem",
              }}
            >
              Avg Order Value
            </h2>
          </div>
          {avgOrder.length === 0 ? (
            <Empty />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart
                data={avgOrder}
                margin={{ top: 4, right: 4, left: -10, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="avgGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border)"
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  tick={{ fill: "var(--text-muted)", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "var(--text-muted)", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${v}`}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="avg_order"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fill="url(#avgGrad)"
                  name="avg_order"
                  dot={{ fill: "#10b981", r: 3, strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Payment Breakdown Pie */}
        <div className="card" style={{ padding: "24px 28px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginBottom: 20,
            }}
          >
            <CreditCard size={17} color="#6366f1" />
            <h2
              style={{
                fontWeight: 700,
                color: "var(--text)",
                fontSize: "0.95rem",
              }}
            >
              Payment Modes
            </h2>
          </div>
          {payBreakdown.length === 0 ? (
            <Empty />
          ) : (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie
                    data={payBreakdown}
                    dataKey="revenue"
                    nameKey="mode"
                    cx="50%"
                    cy="50%"
                    outerRadius={70}
                    innerRadius={38}
                    paddingAngle={3}
                  >
                    {payBreakdown.map((entry, i) => (
                      <Cell key={i} fill={getPieColor(entry.mode)} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => `₹${val.toFixed(2)}`} />
                </PieChart>
              </ResponsiveContainer>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  marginTop: 8,
                }}
              >
                {payBreakdown.map((p) => (
                  <div
                    key={p.mode}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      fontSize: "0.78rem",
                    }}
                  >
                    <div
                      style={{ display: "flex", alignItems: "center", gap: 7 }}
                    >
                      <span
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: 3,
                          background: getPieColor(p.mode),
                          display: "inline-block",
                        }}
                      />
                      <span
                        style={{
                          fontWeight: 600,
                          color: "var(--text)",
                          textTransform: "capitalize",
                        }}
                      >
                        {p.mode}
                      </span>
                    </div>
                    <div style={{ display: "flex", gap: 12 }}>
                      <span style={{ color: "var(--text-muted)" }}>
                        {p.orders} orders
                      </span>
                      <span
                        style={{ fontWeight: 700, color: getPieColor(p.mode) }}
                      >
                        {totalPayRev > 0
                          ? `${((p.revenue / totalPayRev) * 100).toFixed(0)}%`
                          : "—"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Row 3: Hourly Heatmap */}
      <div className="card" style={{ padding: "24px 28px", marginBottom: 24 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 20,
          }}
        >
          <Clock size={17} color="#f59e0b" />
          <h2
            style={{
              fontWeight: 700,
              color: "var(--text)",
              fontSize: "0.95rem",
            }}
          >
            Busiest Hours
          </h2>
          <span
            style={{
              fontSize: "0.72rem",
              color: "var(--text-muted)",
              marginLeft: "auto",
            }}
          >
            Orders by hour of day
          </span>
        </div>
        {hourly.every((h) => h.orders === 0) ? (
          <Empty h={120} />
        ) : (
          <ResponsiveContainer width="100%" height={160}>
            <BarChart
              data={hourly}
              margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--border)"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fill: "var(--text-muted)", fontSize: 9 }}
                axisLine={false}
                tickLine={false}
                interval={1}
              />
              <YAxis
                tick={{ fill: "var(--text-muted)", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                content={<CustomTooltip />}
                cursor={{ fill: "var(--bg-hover)" }}
              />
              <defs>
                <linearGradient id="hourBar" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f59e0b" />
                  <stop offset="100%" stopColor="#f59e0b" stopOpacity={0.4} />
                </linearGradient>
              </defs>
              <Bar
                dataKey="orders"
                fill="url(#hourBar)"
                radius={[4, 4, 0, 0]}
                name="orders"
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Top Items */}
      <div className="card" style={{ padding: "24px 28px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 20,
          }}
        >
          <Package size={17} color="#ff6b35" />
          <h2
            style={{
              fontWeight: 700,
              color: "var(--text)",
              fontSize: "0.95rem",
            }}
          >
            Top Selling Items
          </h2>
        </div>
        {topItems.length === 0 ? (
          <div
            style={{
              color: "var(--text-muted)",
              fontSize: "0.82rem",
              padding: "20px 0",
              textAlign: "center",
            }}
          >
            No sales data — generate some bills first!
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {topItems.slice(0, 8).map((item, i) => {
              const medal =
                i === 0
                  ? "#f59e0b"
                  : i === 1
                    ? "#94a3b8"
                    : i === 2
                      ? "#cd7f32"
                      : null;
              const pct = Math.min(
                100,
                (item.quantity / topItems[0].quantity) * 100,
              );
              return (
                <div
                  key={i}
                  style={{ display: "flex", alignItems: "center", gap: 14 }}
                >
                  <span
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 8,
                      flexShrink: 0,
                      background: medal ? `${medal}18` : "var(--bg-hover)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "0.72rem",
                      fontWeight: 800,
                      color: medal || "var(--text-muted)",
                    }}
                  >
                    {i + 1}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        marginBottom: 5,
                      }}
                    >
                      <p
                        style={{
                          fontWeight: 600,
                          color: "var(--text)",
                          fontSize: "0.85rem",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          maxWidth: "65%",
                        }}
                      >
                        {item.name}
                      </p>
                      <div style={{ display: "flex", gap: 16, flexShrink: 0 }}>
                        <span
                          style={{
                            fontSize: "0.78rem",
                            fontWeight: 700,
                            color: "var(--text-sub)",
                          }}
                        >
                          {item.quantity} sold
                        </span>
                        <span
                          style={{
                            fontSize: "0.78rem",
                            fontWeight: 700,
                            color: "#ff6b35",
                          }}
                        >
                          ₹{item.revenue.toFixed(0)}
                        </span>
                      </div>
                    </div>
                    <div
                      style={{
                        height: 5,
                        background: "var(--bg-hover)",
                        borderRadius: 99,
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          height: "100%",
                          width: `${pct}%`,
                          borderRadius: 99,
                          background: "linear-gradient(90deg,#ff6b35,#e63946)",
                          transition: "width 0.6s ease",
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
