import { useEffect, useRef, useState } from "react";
import api from "../api/axios";
import { useReactToPrint } from "react-to-print";
import { Minus, Plus, Printer, ShoppingCart, Search, X } from "lucide-react";
import Receipt from "../components/Receipt";

const PAYMENT_MODES = ["Cash", "Card", "UPI"];

export default function Billing() {
  const [menuItems, setMenuItems] = useState([]);
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState("");
  const [tableNo, setTableNo] = useState("");
  const [discount, setDiscount] = useState(0);
  const [taxRate, setTaxRate] = useState(5);
  const [payMode, setPayMode] = useState("Cash");
  const [lastOrder, setLastOrder] = useState(null);
  const [placing, setPlacing] = useState(false);
  const receiptRef = useRef();

  useEffect(() => {
    api
      .get("/menu")
      .then((r) => setMenuItems(r.data.filter((i) => i.available)));
  }, []);

  const addToCart = (item) =>
    setCart((prev) => {
      const ex = prev.find((c) => c.id === item.id);
      if (ex)
        return prev.map((c) =>
          c.id === item.id ? { ...c, qty: c.qty + 1 } : c,
        );
      return [...prev, { ...item, qty: 1 }];
    });

  const updateQty = (id, d) =>
    setCart((prev) =>
      prev
        .map((c) => (c.id === id ? { ...c, qty: Math.max(0, c.qty + d) } : c))
        .filter((c) => c.qty > 0),
    );

  const subtotal = cart.reduce((s, c) => s + c.price * c.qty, 0);
  const tax = (subtotal * taxRate) / 100;
  const total = subtotal + tax - (parseFloat(discount) || 0);

  const handlePlaceOrder = async () => {
    if (!cart.length) return;
    setPlacing(true);
    try {
      const res = await api.post("/orders", {
        items: cart.map((c) => ({ menu_item_id: c.id, quantity: c.qty })),
        discount: parseFloat(discount) || 0,
        tax_rate: parseFloat(taxRate) || 5,
        payment_mode: payMode.toLowerCase(),
        table_no: tableNo,
      });
      setLastOrder(res.data);
      setCart([]);
      setDiscount(0);
      setTableNo("");
    } catch (e) {
      alert(e.response?.data?.error || "Failed to place order");
    } finally {
      setPlacing(false);
    }
  };

  const handlePrint = useReactToPrint({ contentRef: receiptRef });

  const grouped = menuItems
    .filter(
      (i) =>
        i.name.toLowerCase().includes(search.toLowerCase()) ||
        i.category.toLowerCase().includes(search.toLowerCase()),
    )
    .reduce((acc, i) => {
      (acc[i.category] = acc[i.category] || []).push(i);
      return acc;
    }, {});

  return (
    <div
      style={{
        display: "flex",
        gap: 28,
        height: "calc(100vh - 128px)",
        maxWidth: 1200,
      }}
    >
      {/* ── Left: Menu picker ── */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          minWidth: 0,
        }}
      >
        <div style={{ marginBottom: 24 }}>
          <h1
            style={{
              fontSize: "1.75rem",
              fontWeight: 800,
              color: "var(--text)",
              letterSpacing: "-0.03em",
            }}
          >
            New Bill
          </h1>
          <p
            style={{
              color: "var(--text-muted)",
              fontSize: "0.875rem",
              marginTop: 6,
            }}
          >
            Tap items to add to the order
          </p>
        </div>

        <div style={{ position: "relative", marginBottom: 16 }}>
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
            style={{ paddingLeft: 38, maxWidth: 320 }}
            placeholder="Search menu…"
          />
        </div>

        <div style={{ flex: 1, overflowY: "auto", paddingRight: 4 }}>
          {Object.entries(grouped).map(([cat, items]) => (
            <div key={cat} style={{ marginBottom: 24 }}>
              <p
                style={{
                  color: "var(--text-muted)",
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  letterSpacing: "0.07em",
                  textTransform: "uppercase",
                  marginBottom: 10,
                }}
              >
                {cat}
              </p>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))",
                  gap: 12,
                }}
              >
                {items.map((item) => {
                  const inCart = cart.find((c) => c.id === item.id);
                  return (
                    <button
                      key={item.id}
                      onClick={() => addToCart(item)}
                      style={{
                        textAlign: "left",
                        padding: "16px 18px",
                        borderRadius: 14,
                        cursor: "pointer",
                        background: inCart
                          ? "rgba(255,107,53,0.08)"
                          : "var(--bg-card)",
                        border: `1.5px solid ${inCart ? "rgba(255,107,53,0.4)" : "var(--border)"}`,
                        transition: "all 0.15s",
                        fontFamily: "inherit",
                        boxShadow: inCart
                          ? "0 0 0 3px rgba(255,107,53,0.08)"
                          : "var(--shadow-sm)",
                      }}
                      onMouseEnter={(e) => {
                        if (!inCart) {
                          e.currentTarget.style.borderColor =
                            "var(--text-muted)";
                          e.currentTarget.style.transform = "translateY(-1px)";
                        }
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = "";
                        e.currentTarget.style.transform = "";
                      }}
                    >
                      <p
                        style={{
                          fontWeight: 600,
                          color: "var(--text)",
                          fontSize: "0.85rem",
                          lineHeight: 1.3,
                        }}
                      >
                        {item.name}
                      </p>
                      <p
                        style={{
                          color: "#ff6b35",
                          fontWeight: 700,
                          fontSize: "0.9rem",
                          marginTop: 6,
                        }}
                      >
                        ₹{item.price.toFixed(2)}
                      </p>
                      {inCart && (
                        <p
                          style={{
                            color: "#ff6b35",
                            fontSize: "0.72rem",
                            marginTop: 4,
                            fontWeight: 600,
                          }}
                        >
                          × {inCart.qty} in cart
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Right: Bill panel ── */}
      <div
        style={{
          width: 320,
          flexShrink: 0,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          className="card"
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            padding: 0,
          }}
        >
          {/* Panel header */}
          <div
            style={{
              padding: "18px 20px",
              borderBottom: "1px solid var(--border)",
              display: "flex",
              alignItems: "center",
              gap: 10,
            }}
          >
            <ShoppingCart size={17} color="#ff6b35" />
            <span
              style={{
                fontWeight: 700,
                color: "var(--text)",
                fontSize: "0.9rem",
              }}
            >
              Current Order
            </span>
            {cart.length > 0 && (
              <span
                style={{
                  marginLeft: "auto",
                  minWidth: 22,
                  height: 22,
                  background: "#ff6b35",
                  color: "#fff",
                  borderRadius: 99,
                  fontSize: "0.72rem",
                  fontWeight: 800,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "0 6px",
                }}
              >
                {cart.length}
              </span>
            )}
          </div>

          {/* Table no */}
          <div
            style={{
              padding: "12px 16px",
              borderBottom: "1px solid var(--border-soft)",
            }}
          >
            <input
              value={tableNo}
              onChange={(e) => setTableNo(e.target.value)}
              className="input-base"
              placeholder="Table number (optional)"
              style={{ fontSize: "0.8rem" }}
            />
          </div>

          {/* Cart items */}
          <div style={{ flex: 1, overflowY: "auto", padding: "12px 16px" }}>
            {!cart.length ? (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  height: "100%",
                  color: "var(--text-muted)",
                  gap: 10,
                }}
              >
                <ShoppingCart size={30} style={{ opacity: 0.3 }} />
                <p style={{ fontSize: "0.82rem" }}>No items yet</p>
              </div>
            ) : (
              cart.map((c) => (
                <div
                  key={c.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    marginBottom: 12,
                    padding: "10px 12px",
                    background: "var(--bg-hover)",
                    borderRadius: 10,
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p
                      style={{
                        fontWeight: 600,
                        color: "var(--text)",
                        fontSize: "0.82rem",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {c.name}
                    </p>
                    <p
                      style={{
                        color: "var(--text-muted)",
                        fontSize: "0.72rem",
                        marginTop: 2,
                      }}
                    >
                      ₹{c.price.toFixed(2)} each
                    </p>
                  </div>
                  <p
                    style={{
                      color: "#ff6b35",
                      fontWeight: 700,
                      fontSize: "0.85rem",
                      flexShrink: 0,
                    }}
                  >
                    ₹{(c.price * c.qty).toFixed(2)}
                  </p>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                      flexShrink: 0,
                    }}
                  >
                    <button
                      onClick={() => updateQty(c.id, -1)}
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 6,
                        border: "1.5px solid var(--border)",
                        background: "var(--bg-card)",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "var(--text-sub)",
                        transition: "all 0.12s",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = "#ef4444";
                        e.currentTarget.style.color = "#ef4444";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = "";
                        e.currentTarget.style.color = "";
                      }}
                    >
                      <Minus size={12} />
                    </button>
                    <span
                      style={{
                        width: 22,
                        textAlign: "center",
                        fontWeight: 700,
                        color: "var(--text)",
                        fontSize: "0.85rem",
                      }}
                    >
                      {c.qty}
                    </span>
                    <button
                      onClick={() => updateQty(c.id, 1)}
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 6,
                        border: "1.5px solid var(--border)",
                        background: "var(--bg-card)",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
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
                      <Plus size={12} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Bill summary */}
          <div
            style={{
              padding: "16px 20px",
              borderTop: "1px solid var(--border)",
            }}
          >
            {[{ label: "Subtotal", val: `₹${subtotal.toFixed(2)}` }].map(
              ({ label, val }) => (
                <div
                  key={label}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: 8,
                    fontSize: "0.82rem",
                    color: "var(--text-sub)",
                  }}
                >
                  <span>{label}</span>
                  <span style={{ color: "var(--text)", fontWeight: 600 }}>
                    {val}
                  </span>
                </div>
              ),
            )}

            {/* Tax */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 8,
                fontSize: "0.82rem",
                color: "var(--text-sub)",
              }}
            >
              <span>Tax</span>
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <input
                  type="number"
                  min="0"
                  max="30"
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value)}
                  style={{
                    width: 38,
                    background: "var(--bg-input)",
                    border: "1.5px solid var(--border)",
                    borderRadius: 6,
                    padding: "2px 5px",
                    textAlign: "center",
                    color: "var(--text)",
                    fontSize: "0.78rem",
                    fontFamily: "inherit",
                    outline: "none",
                  }}
                />
                <span style={{ fontSize: "0.78rem" }}>%</span>
                <span
                  style={{
                    color: "var(--text)",
                    fontWeight: 600,
                    marginLeft: 6,
                  }}
                >
                  ₹{tax.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Discount */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 14,
                fontSize: "0.82rem",
                color: "var(--text-sub)",
              }}
            >
              <span>Discount</span>
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ fontSize: "0.78rem" }}>₹</span>
                <input
                  type="number"
                  min="0"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  style={{
                    width: 52,
                    background: "var(--bg-input)",
                    border: "1.5px solid var(--border)",
                    borderRadius: 6,
                    padding: "2px 5px",
                    textAlign: "right",
                    color: "var(--text)",
                    fontSize: "0.78rem",
                    fontFamily: "inherit",
                    outline: "none",
                  }}
                />
              </div>
            </div>

            {/* Total */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                paddingTop: 12,
                borderTop: "1px solid var(--border)",
                marginBottom: 16,
              }}
            >
              <span
                style={{
                  fontWeight: 800,
                  fontSize: "1rem",
                  color: "var(--text)",
                }}
              >
                Total
              </span>
              <span
                style={{
                  fontWeight: 800,
                  fontSize: "1.1rem",
                  color: "#ff6b35",
                }}
              >
                ₹{total.toFixed(2)}
              </span>
            </div>

            {/* Payment mode */}
            <div style={{ display: "flex", gap: 6, marginBottom: 14 }}>
              {PAYMENT_MODES.map((m) => (
                <button
                  key={m}
                  onClick={() => setPayMode(m)}
                  style={{
                    flex: 1,
                    padding: "7px 4px",
                    borderRadius: 8,
                    fontSize: "0.75rem",
                    fontWeight: 600,
                    border: "1.5px solid",
                    fontFamily: "inherit",
                    cursor: "pointer",
                    transition: "all 0.15s",
                    background:
                      payMode === m
                        ? "rgba(255,107,53,0.1)"
                        : "var(--bg-input)",
                    borderColor:
                      payMode === m ? "rgba(255,107,53,0.5)" : "var(--border)",
                    color: payMode === m ? "#ff6b35" : "var(--text-sub)",
                  }}
                >
                  {m}
                </button>
              ))}
            </div>

            {/* ── Action buttons ── */}
            {!lastOrder ? (
              // Bill not yet saved — show Save button
              <button
                onClick={handlePlaceOrder}
                disabled={!cart.length || placing}
                className="btn-primary"
                style={{ width: "100%" }}
              >
                {placing ? (
                  <span
                    className="spin"
                    style={{
                      width: 15,
                      height: 15,
                      border: "2px solid rgba(255,255,255,0.3)",
                      borderTopColor: "#fff",
                      borderRadius: "50%",
                      display: "inline-block",
                    }}
                  />
                ) : null}
                {placing ? "Saving…" : "Save Bill"}
              </button>
            ) : (
              // Bill saved — show saved indicator + Print + New Order
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {/* Saved indicator */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                    padding: "8px 12px",
                    borderRadius: 10,
                    background: "rgba(34,197,94,0.08)",
                    border: "1.5px solid rgba(34,197,94,0.2)",
                    fontSize: "0.8rem",
                    fontWeight: 700,
                    color: "#22c55e",
                  }}
                >
                  ✅ Bill Saved
                </div>

                {/* Print button — now enabled */}
                <button
                  onClick={handlePrint}
                  className="btn-primary"
                  style={{ width: "100%" }}
                >
                  <Printer size={15} /> Print Receipt
                </button>

                {/* New Order */}
                <button
                  onClick={() => {
                    setLastOrder(null);
                    setCart([]);
                    setDiscount(0);
                    setTableNo("");
                    setTaxRate(5);
                    setPayMode("Cash");
                  }}
                  className="btn-ghost"
                  style={{ width: "100%" }}
                >
                  New Order
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Hidden receipt node for react-to-print — always rendered when lastOrder exists */}
      {lastOrder && (
        <div style={{ display: "none" }}>
          <Receipt ref={receiptRef} order={lastOrder} />
        </div>
      )}
    </div>
  );
}
