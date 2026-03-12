import { useEffect, useState, useMemo, useRef } from "react";
import { useReactToPrint } from "react-to-print";
import api from "../api/axios";
import Receipt from "../components/Receipt";
import { usePrivacy } from "../context/PrivacyContext";
import {
  Search,
  Filter,
  ChevronDown,
  ChevronUp,
  X,
  Clock,
  ShoppingBag,
  CreditCard,
  Banknote,
  Smartphone,
  Printer,
  Share2,
  Copy,
  Check,
} from "lucide-react";

/* ── helpers ── */
const fmtDate = (d) =>
  new Date(d).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
const fmtTime = (d) =>
  new Date(d).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
const fmtAmt = (n) =>
  `₹${Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const PAY_ICON = { cash: Banknote, card: CreditCard, upi: Smartphone };
const PAY_COLOR = { cash: "#10b981", card: "#6366f1", upi: "#f59e0b" };

const DATE_PRESETS = [
  { label: "All time", value: "all" },
  { label: "Today", value: "today" },
  { label: "This week", value: "week" },
  { label: "This month", value: "month" },
];

function filterByDate(order, preset) {
  if (preset === "all") return true;
  const d = new Date(order.created_at);
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (preset === "today") return d >= todayStart;
  if (preset === "week")
    return d >= new Date(todayStart.getTime() - 6 * 86400000);
  if (preset === "month")
    return d >= new Date(now.getFullYear(), now.getMonth(), 1);
  return true;
}

/* ── Order Row ── */
function OrderRow({ order, mask, maskNum }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const receiptRef = useRef();
  const PayIcon = PAY_ICON[order.payment_mode] || Banknote;
  const payColor = PAY_COLOR[order.payment_mode] || "#10b981";

  const handlePrint = useReactToPrint({ contentRef: receiptRef });

  const buildShareText = () => {
    const lines = [
      `📋 Bill from The Daily Table`,
      `Order: #${order.id?.slice(-8).toUpperCase()}`,
      order.table_no ? `Table: ${order.table_no}` : null,
      `Date: ${fmtDate(order.created_at)} ${fmtTime(order.created_at)}`,
      ``,
      ...(order.items?.map(
        (i) => `  ${i.name} ×${i.quantity}  ₹${i.subtotal?.toFixed(2)}`,
      ) || []),
      ``,
      `Subtotal: ₹${order.subtotal?.toFixed(2)}`,
      `Tax (${order.tax_rate}%): ₹${order.tax?.toFixed(2)}`,
      order.discount > 0 ? `Discount: -₹${order.discount?.toFixed(2)}` : null,
      `Total: ₹${order.total?.toFixed(2)}`,
      `Payment: ${order.payment_mode?.toUpperCase()}`,
    ].filter(Boolean);
    return lines.join("\n");
  };

  const handleShare = async () => {
    const text = buildShareText();
    if (navigator.share) {
      try {
        await navigator.share({ title: "Bill – The Daily Table", text });
        return;
      } catch {}
    }
    // Fallback: copy to clipboard
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div
      style={{
        background: "var(--bg-card)",
        border: "1.5px solid var(--border)",
        borderRadius: 14,
        overflow: "hidden",
        transition: "border-color 0.15s, box-shadow 0.15s",
        boxShadow: "var(--shadow-sm)",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = "rgba(255,107,53,0.35)";
        e.currentTarget.style.boxShadow = "var(--shadow-md)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = "var(--border)";
        e.currentTarget.style.boxShadow = "var(--shadow-sm)";
      }}
    >
      {/* Row summary */}
      <button
        onClick={() => setOpen((p) => !p)}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          gap: 16,
          padding: "16px 20px",
          background: "none",
          border: "none",
          cursor: "pointer",
          fontFamily: "inherit",
          textAlign: "left",
        }}
      >
        {/* Order ID badge */}
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            flexShrink: 0,
            background: "rgba(255,107,53,0.1)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ShoppingBag size={16} color="#ff6b35" />
        </div>

        {/* ID + date */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <p
            style={{
              fontWeight: 700,
              color: "var(--text)",
              fontSize: "0.875rem",
            }}
          >
            #{order.id?.slice(-8).toUpperCase()}
          </p>
          <p
            style={{
              color: "var(--text-muted)",
              fontSize: "0.72rem",
              marginTop: 2,
            }}
          >
            {fmtDate(order.created_at)} · {fmtTime(order.created_at)}
            {order.table_no && (
              <span style={{ marginLeft: 6 }}>· Table {order.table_no}</span>
            )}
          </p>
        </div>

        {/* Items count */}
        <div style={{ textAlign: "center", flexShrink: 0 }}>
          <p
            style={{
              fontWeight: 600,
              color: "var(--text)",
              fontSize: "0.85rem",
            }}
          >
            {order.items?.length ?? 0}
          </p>
          <p style={{ color: "var(--text-muted)", fontSize: "0.68rem" }}>
            items
          </p>
        </div>

        {/* Payment mode */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            flexShrink: 0,
            width: 90,
          }}
        >
          <div
            style={{
              width: 26,
              height: 26,
              borderRadius: 7,
              background: `${payColor}15`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <PayIcon size={13} color={payColor} />
          </div>
          <span
            style={{
              fontSize: "0.78rem",
              fontWeight: 600,
              color: payColor,
              textTransform: "capitalize",
            }}
          >
            {order.payment_mode}
          </span>
        </div>

        {/* Total */}
        <div style={{ textAlign: "right", flexShrink: 0, width: 100 }}>
          <p style={{ fontWeight: 800, color: "#ff6b35", fontSize: "0.95rem" }}>
            {fmtAmt(order.total)}
          </p>
          {order.discount > 0 && (
            <p
              style={{
                color: "var(--text-muted)",
                fontSize: "0.68rem",
                marginTop: 2,
              }}
            >
              -₹{order.discount?.toFixed(2)} off
            </p>
          )}
        </div>

        {/* Expand */}
        <div style={{ color: "var(--text-muted)", flexShrink: 0 }}>
          {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </div>
      </button>

      {/* Expanded items */}
      {open && (
        <div
          style={{
            borderTop: "1px solid var(--border-soft)",
            padding: "14px 20px 16px",
          }}
        >
          <p
            style={{
              color: "var(--text-muted)",
              fontSize: "0.7rem",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.07em",
              marginBottom: 10,
            }}
          >
            Order Items
          </p>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 8,
              marginBottom: 14,
            }}
          >
            {order.items?.map((item, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 6,
                      background: "var(--bg-hover)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "0.72rem",
                      fontWeight: 700,
                      color: "var(--text-sub)",
                    }}
                  >
                    {item.quantity}
                  </span>
                  <span
                    style={{
                      fontSize: "0.85rem",
                      color: "var(--text)",
                      fontWeight: 500,
                    }}
                  >
                    {item.name}
                  </span>
                </div>
                <div style={{ display: "flex", gap: 20, fontSize: "0.8rem" }}>
                  <span style={{ color: "var(--text-muted)" }}>
                    ₹{item.price?.toFixed(2)} × {item.quantity}
                  </span>
                  <span
                    style={{
                      fontWeight: 700,
                      color: "var(--text)",
                      width: 72,
                      textAlign: "right",
                    }}
                  >
                    {mask(fmtAmt(item.subtotal))}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Bill breakdown */}
          <div
            style={{
              background: "var(--bg-hover)",
              borderRadius: 10,
              padding: "12px 16px",
              display: "grid",
              gridTemplateColumns: "repeat(4,1fr)",
              gap: 12,
            }}
          >
            {[
              { label: "Subtotal", val: mask(fmtAmt(order.subtotal)) },
              {
                label: `Tax (${order.tax_rate}%)`,
                val: mask(fmtAmt(order.tax)),
              },
              {
                label: "Discount",
                val: mask(`-₹${(order.discount ?? 0).toFixed(2)}`),
              },
              {
                label: "Total Paid",
                val: mask(fmtAmt(order.total)),
                accent: true,
              },
            ].map(({ label, val, accent }) => (
              <div key={label} style={{ textAlign: "center" }}>
                <p
                  style={{
                    fontSize: "0.68rem",
                    color: "var(--text-muted)",
                    marginBottom: 3,
                  }}
                >
                  {label}
                </p>
                <p
                  style={{
                    fontSize: "0.88rem",
                    fontWeight: 700,
                    color: accent ? "#ff6b35" : "var(--text)",
                  }}
                >
                  {val}
                </p>
              </div>
            ))}
          </div>

          {/* Print + Share actions */}
          <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
            <button
              onClick={handlePrint}
              className="btn-ghost"
              style={{ flex: 1, fontSize: "0.82rem", gap: 6 }}
            >
              <Printer size={14} /> Print Receipt
            </button>
            <button
              onClick={handleShare}
              className="btn-ghost"
              style={{
                flex: 1,
                fontSize: "0.82rem",
                gap: 6,
                color: copied ? "#10b981" : undefined,
                borderColor: copied ? "rgba(16,185,129,0.3)" : undefined,
              }}
            >
              {copied ? <Check size={14} /> : <Share2 size={14} />}
              {copied ? "Copied!" : "Share Bill"}
            </button>
          </div>

          {/* Hidden receipt for printing */}
          <div style={{ display: "none" }}>
            <Receipt ref={receiptRef} order={order} />
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Main Page ── */
export default function OrderHistory() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [datePreset, setDatePreset] = useState("all");
  const [payFilter, setPayFilter] = useState("all");
  const [minAmt, setMinAmt] = useState("");
  const [maxAmt, setMaxAmt] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const { mask, maskNum } = usePrivacy();

  useEffect(() => {
    api
      .get("/orders")
      .then((r) => setOrders(r.data))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      const q = search.toLowerCase();
      const matchSearch =
        !q ||
        o.id?.toLowerCase().includes(q) ||
        (o.table_no || "").toLowerCase().includes(q) ||
        o.items?.some((i) => i.name.toLowerCase().includes(q));
      const matchDate = filterByDate(o, datePreset);
      const matchPay = payFilter === "all" || o.payment_mode === payFilter;
      const matchMin = !minAmt || o.total >= parseFloat(minAmt);
      const matchMax = !maxAmt || o.total <= parseFloat(maxAmt);
      return matchSearch && matchDate && matchPay && matchMin && matchMax;
    });
  }, [orders, search, datePreset, payFilter, minAmt, maxAmt]);

  const totalRevenue = filtered.reduce((s, o) => s + (o.total || 0), 0);
  const activeFilters = [
    datePreset !== "all",
    payFilter !== "all",
    !!minAmt,
    !!maxAmt,
  ].filter(Boolean).length;

  const clearFilters = () => {
    setDatePreset("all");
    setPayFilter("all");
    setMinAmt("");
    setMaxAmt("");
  };

  return (
    <div style={{ maxWidth: 1000 }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          marginBottom: 28,
        }}
      >
        <div>
          <h1
            style={{
              fontSize: "1.75rem",
              fontWeight: 800,
              color: "var(--text)",
              letterSpacing: "-0.03em",
            }}
          >
            Order History
          </h1>
          <p
            style={{
              color: "var(--text-muted)",
              fontSize: "0.875rem",
              marginTop: 6,
            }}
          >
            {filteredSummary(filtered, totalRevenue)}
          </p>
        </div>
      </div>

      {/* Search + Filter Bar */}
      <div
        style={{
          display: "flex",
          gap: 10,
          marginBottom: 16,
          alignItems: "center",
        }}
      >
        <div style={{ flex: 1, position: "relative" }}>
          <Search
            size={15}
            style={{
              position: "absolute",
              left: 13,
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--text-muted)",
              pointerEvents: "none",
            }}
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-base"
            style={{ paddingLeft: 38 }}
            placeholder="Search by order ID, table number, or item name…"
          />
        </div>
        <button
          onClick={() => setShowFilters((p) => !p)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "10px 16px",
            borderRadius: 10,
            border: "1.5px solid",
            borderColor:
              activeFilters > 0 ? "rgba(255,107,53,0.5)" : "var(--border)",
            background:
              activeFilters > 0 ? "rgba(255,107,53,0.08)" : "var(--bg-card)",
            color: activeFilters > 0 ? "#ff6b35" : "var(--text-sub)",
            cursor: "pointer",
            fontFamily: "inherit",
            fontWeight: 600,
            fontSize: "0.85rem",
            transition: "all 0.15s",
            boxShadow: "var(--shadow-sm)",
          }}
        >
          <Filter size={15} />
          Filters
          {activeFilters > 0 && (
            <span
              style={{
                background: "#ff6b35",
                color: "#fff",
                borderRadius: 99,
                width: 18,
                height: 18,
                fontSize: "0.68rem",
                fontWeight: 800,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {activeFilters}
            </span>
          )}
        </button>
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <div
          className="card animate-in"
          style={{ padding: "20px 24px", marginBottom: 20 }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 16,
            }}
          >
            <p
              style={{
                fontWeight: 700,
                color: "var(--text)",
                fontSize: "0.875rem",
              }}
            >
              Filter Orders
            </p>
            {activeFilters > 0 && (
              <button
                onClick={clearFilters}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  fontFamily: "inherit",
                  color: "#ff6b35",
                  fontSize: "0.78rem",
                  fontWeight: 600,
                }}
              >
                <X size={13} /> Clear all
              </button>
            )}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4,1fr)",
              gap: 20,
            }}
          >
            {/* Date preset */}
            <div>
              <label className="label">Date Range</label>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {DATE_PRESETS.map((p) => (
                  <button
                    key={p.value}
                    onClick={() => setDatePreset(p.value)}
                    style={{
                      padding: "7px 12px",
                      borderRadius: 8,
                      border: "1.5px solid",
                      fontFamily: "inherit",
                      textAlign: "left",
                      cursor: "pointer",
                      fontSize: "0.82rem",
                      fontWeight: 500,
                      background:
                        datePreset === p.value
                          ? "rgba(255,107,53,0.1)"
                          : "var(--bg-input)",
                      borderColor:
                        datePreset === p.value
                          ? "rgba(255,107,53,0.4)"
                          : "var(--border)",
                      color:
                        datePreset === p.value ? "#ff6b35" : "var(--text-sub)",
                      transition: "all 0.12s",
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Payment Mode */}
            <div>
              <label className="label">Payment Mode</label>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {["all", "cash", "card", "upi"].map((m) => (
                  <button
                    key={m}
                    onClick={() => setPayFilter(m)}
                    style={{
                      padding: "7px 12px",
                      borderRadius: 8,
                      border: "1.5px solid",
                      fontFamily: "inherit",
                      textAlign: "left",
                      cursor: "pointer",
                      fontSize: "0.82rem",
                      fontWeight: 500,
                      background:
                        payFilter === m
                          ? "rgba(255,107,53,0.1)"
                          : "var(--bg-input)",
                      borderColor:
                        payFilter === m
                          ? "rgba(255,107,53,0.4)"
                          : "var(--border)",
                      color: payFilter === m ? "#ff6b35" : "var(--text-sub)",
                      transition: "all 0.12s",
                      textTransform: "capitalize",
                    }}
                  >
                    {m === "all" ? "All modes" : m}
                  </button>
                ))}
              </div>
            </div>

            {/* Amount Range */}
            <div style={{ gridColumn: "span 2" }}>
              <label className="label">Amount Range (₹)</label>
              <div
                style={{ display: "flex", flexDirection: "column", gap: 10 }}
              >
                <div>
                  <p
                    style={{
                      fontSize: "0.72rem",
                      color: "var(--text-muted)",
                      marginBottom: 5,
                    }}
                  >
                    Minimum amount
                  </p>
                  <input
                    type="number"
                    min="0"
                    value={minAmt}
                    onChange={(e) => setMinAmt(e.target.value)}
                    className="input-base"
                    placeholder="₹ 0"
                  />
                </div>
                <div>
                  <p
                    style={{
                      fontSize: "0.72rem",
                      color: "var(--text-muted)",
                      marginBottom: 5,
                    }}
                  >
                    Maximum amount
                  </p>
                  <input
                    type="number"
                    min="0"
                    value={maxAmt}
                    onChange={(e) => setMaxAmt(e.target.value)}
                    className="input-base"
                    placeholder="No limit"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Summary strip */}
      {filtered.length > 0 && (
        <div
          style={{
            display: "flex",
            gap: 20,
            marginBottom: 16,
            padding: "12px 18px",
            background: "var(--bg-card)",
            border: "1px solid var(--border)",
            borderRadius: 12,
            boxShadow: "var(--shadow-sm)",
          }}
        >
          {[
            {
              label: "Showing",
              val: `${filtered.length} of ${orders.length} orders`,
            },
            {
              label: "Total Revenue",
              val: mask(fmtAmt(totalRevenue)),
              accent: true,
            },
            {
              label: "Avg. Order",
              val: mask(fmtAmt(totalRevenue / filtered.length)),
            },
          ].map(({ label, val, accent }) => (
            <div
              key={label}
              style={{ display: "flex", alignItems: "center", gap: 8 }}
            >
              <span style={{ color: "var(--text-muted)", fontSize: "0.78rem" }}>
                {label}:
              </span>
              <span
                style={{
                  fontWeight: 700,
                  fontSize: "0.85rem",
                  color: accent ? "#ff6b35" : "var(--text)",
                }}
              >
                {val}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Orders list */}
      {loading ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            height: 200,
            color: "var(--text-muted)",
            gap: 10,
          }}
        >
          <span
            className="spin"
            style={{
              width: 20,
              height: 20,
              border: "2px solid var(--border)",
              borderTopColor: "#ff6b35",
              borderRadius: "50%",
              display: "inline-block",
            }}
          />
          Loading orders…
        </div>
      ) : filtered.length === 0 ? (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            height: 220,
            color: "var(--text-muted)",
            gap: 12,
            background: "var(--bg-card)",
            borderRadius: 16,
            border: "1.5px dashed var(--border)",
          }}
        >
          <Clock size={36} style={{ opacity: 0.3 }} />
          <p style={{ fontSize: "0.9rem", fontWeight: 600 }}>No orders found</p>
          <p style={{ fontSize: "0.78rem" }}>
            {activeFilters > 0 || search
              ? "Try adjusting your search or filters"
              : "Orders will appear here once billed"}
          </p>
          {activeFilters > 0 && (
            <button
              onClick={clearFilters}
              className="btn-ghost"
              style={{ marginTop: 4 }}
            >
              <X size={13} /> Clear filters
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {filtered.map((order) => (
            <OrderRow
              key={order.id}
              order={order}
              mask={mask}
              maskNum={maskNum}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function filteredSummary(filtered, total) {
  if (!filtered.length) return "No orders to display";
  return `${filtered.length} order${filtered.length !== 1 ? "s" : ""} · Total: ₹${total.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
