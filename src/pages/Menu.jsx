import { useEffect, useState } from "react";
import api from "../api/axios";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Search,
  UtensilsCrossed,
  ChefHat,
  Tag,
} from "lucide-react";

// Generate a consistent hue from a string so custom categories always get the same colour.
function strColor(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++)
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  const hue = Math.abs(hash) % 360;
  return {
    bg: `hsla(${hue},70%,55%,0.12)`,
    color: `hsl(${hue},60%,45%)`,
    border: `hsla(${hue},70%,55%,0.25)`,
  };
}

/* ─────────────────── Modal ─────────────────── */
function MenuModal({ item, allItems, categories, onClose, onSave }) {
  const DEFAULT_CAT = categories[0] || "Starters";

  // When editing, detect if the item's category is a custom one not yet in the list
  const itemCatIsCustom = !!item && !categories.includes(item.category);

  const [form, setForm] = useState(
    item
      ? {
          name: item.name,
          category: item.category,
          price: item.price,
          available: item.available,
          is_meal: item.is_meal === true, // always boolean, never undefined
          combo_items: item.combo_items || [],
        }
      : {
          name: "",
          category: DEFAULT_CAT,
          price: "",
          available: true,
          is_meal: false,
          combo_items: [],
        },
  );
  const [saving, setSaving] = useState(false);
  const [newCat, setNewCat] = useState(itemCatIsCustom ? item.category : "");
  const [showNewCat, setShowNewCat] = useState(itemCatIsCustom);
  const [comboSearch, setComboSearch] = useState("");

  // Candidates for combo (exclude the item itself)
  const candidates = allItems.filter((i) => i.id !== item?.id && !i.is_meal);
  const filteredCandidates = candidates.filter((i) =>
    i.name.toLowerCase().includes(comboSearch.toLowerCase()),
  );

  const toggleCombo = (id) => {
    setForm((f) => ({
      ...f,
      combo_items: f.combo_items.includes(id)
        ? f.combo_items.filter((x) => x !== id)
        : [...f.combo_items, id],
    }));
  };

  const handleCategoryChange = (val) => {
    if (val === "__new__") {
      setShowNewCat(true);
    } else {
      setShowNewCat(false);
      setForm({ ...form, category: val });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cat = showNewCat ? newCat.trim() : form.category;
    if (!cat) return;
    setSaving(true);
    await onSave({
      ...form,
      category: cat,
      price: parseFloat(form.price),
      combo_items: form.is_meal ? form.combo_items : [],
    });
    setSaving(false);
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.55)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 100,
        padding: 16,
      }}
    >
      <div
        className="card animate-in"
        style={{
          width: "100%",
          maxWidth: 500,
          padding: 0,
          overflow: "hidden",
          maxHeight: "90vh",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "20px 24px",
            borderBottom: "1px solid var(--border)",
            flexShrink: 0,
          }}
        >
          <h2
            style={{ fontSize: "1rem", fontWeight: 700, color: "var(--text)" }}
          >
            {item ? "Edit Menu Item" : "Add New Item"}
          </h2>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "var(--text-muted)",
              display: "flex",
              padding: 4,
              borderRadius: 8,
              transition: "color 0.15s, background 0.15s",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "var(--bg-hover)";
              e.currentTarget.style.color = "var(--text)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "";
              e.currentTarget.style.color = "";
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          style={{
            padding: "24px",
            display: "flex",
            flexDirection: "column",
            gap: 18,
            overflowY: "auto",
          }}
        >
          {/* Name */}
          <div>
            <label className="label">Item Name</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input-base"
              placeholder="e.g. Butter Chicken"
            />
          </div>

          {/* Category + Price */}
          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}
          >
            <div>
              <label className="label">Category</label>
              <select
                value={showNewCat ? "__new__" : form.category}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="input-base"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="__new__">+ New Category…</option>
              </select>
              {showNewCat && (
                <input
                  autoFocus
                  required
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value)}
                  className="input-base"
                  placeholder="Type category name"
                  style={{ marginTop: 8 }}
                />
              )}
            </div>
            <div>
              <label className="label">Price (₹)</label>
              <input
                required
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="input-base"
                placeholder="0.00"
              />
            </div>
          </div>

          {/* Meal toggle */}
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                marginBottom: form.is_meal ? 14 : 0,
              }}
            >
              <button
                type="button"
                onClick={() =>
                  setForm({ ...form, is_meal: !form.is_meal, combo_items: [] })
                }
                style={{
                  width: 44,
                  height: 24,
                  borderRadius: 99,
                  border: "none",
                  cursor: "pointer",
                  background: form.is_meal ? "#7c3aed" : "var(--border)",
                  position: "relative",
                  transition: "background 0.2s",
                  flexShrink: 0,
                }}
              >
                <span
                  style={{
                    position: "absolute",
                    top: 3,
                    width: 18,
                    height: 18,
                    background: "#fff",
                    borderRadius: "50%",
                    transition: "left 0.2s",
                    left: form.is_meal ? 23 : 3,
                    boxShadow: "0 1px 4px rgba(0,0,0,0.2)",
                  }}
                />
              </button>
              <span
                style={{
                  fontSize: "0.875rem",
                  color: "var(--text-sub)",
                  fontWeight: 500,
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <ChefHat
                  size={15}
                  style={{
                    color: form.is_meal ? "#7c3aed" : "var(--text-muted)",
                  }}
                />
                {form.is_meal
                  ? "Meal Combo (includes multiple items)"
                  : "Mark as Meal Combo"}
              </span>
            </div>

            {/* Combo item picker */}
            {form.is_meal && (
              <div
                style={{
                  border: "1.5px solid var(--border)",
                  borderRadius: 12,
                  overflow: "hidden",
                  background: "var(--bg-input)",
                }}
              >
                <div
                  style={{
                    padding: "10px 12px",
                    borderBottom: "1px solid var(--border)",
                  }}
                >
                  <div style={{ position: "relative" }}>
                    <Search
                      size={13}
                      style={{
                        position: "absolute",
                        left: 9,
                        top: "50%",
                        transform: "translateY(-50%)",
                        color: "var(--text-muted)",
                        pointerEvents: "none",
                      }}
                    />
                    <input
                      value={comboSearch}
                      onChange={(e) => setComboSearch(e.target.value)}
                      className="input-base"
                      style={{
                        paddingLeft: 28,
                        fontSize: "0.8rem",
                        padding: "6px 8px 6px 28px",
                      }}
                      placeholder="Search items to include…"
                    />
                  </div>
                </div>
                <div
                  style={{
                    maxHeight: 180,
                    overflowY: "auto",
                    padding: "6px 0",
                  }}
                >
                  {filteredCandidates.length === 0 ? (
                    <p
                      style={{
                        padding: "12px 14px",
                        fontSize: "0.8rem",
                        color: "var(--text-muted)",
                      }}
                    >
                      No items found
                    </p>
                  ) : (
                    filteredCandidates.map((ci) => {
                      const checked = form.combo_items.includes(ci.id);
                      return (
                        <label
                          key={ci.id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                            padding: "7px 14px",
                            cursor: "pointer",
                            background: checked
                              ? "rgba(124,58,237,0.06)"
                              : "transparent",
                            transition: "background 0.1s",
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleCombo(ci.id)}
                            style={{
                              accentColor: "#7c3aed",
                              width: 15,
                              height: 15,
                              flexShrink: 0,
                            }}
                          />
                          <span
                            style={{
                              flex: 1,
                              fontSize: "0.82rem",
                              fontWeight: 500,
                              color: "var(--text)",
                            }}
                          >
                            {ci.name}
                          </span>
                          <span
                            style={{
                              fontSize: "0.78rem",
                              color: "var(--text-muted)",
                            }}
                          >
                            ₹{ci.price.toFixed(2)}
                          </span>
                        </label>
                      );
                    })
                  )}
                </div>
                {form.combo_items.length > 0 && (
                  <div
                    style={{
                      padding: "8px 14px",
                      borderTop: "1px solid var(--border)",
                      fontSize: "0.75rem",
                      color: "#7c3aed",
                      fontWeight: 600,
                    }}
                  >
                    {form.combo_items.length} item
                    {form.combo_items.length !== 1 ? "s" : ""} selected
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Available toggle */}
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button
              type="button"
              onClick={() => setForm({ ...form, available: !form.available })}
              style={{
                width: 44,
                height: 24,
                borderRadius: 99,
                border: "none",
                cursor: "pointer",
                background: form.available ? "#ff6b35" : "var(--border)",
                position: "relative",
                transition: "background 0.2s",
                flexShrink: 0,
              }}
            >
              <span
                style={{
                  position: "absolute",
                  top: 3,
                  width: 18,
                  height: 18,
                  background: "#fff",
                  borderRadius: "50%",
                  transition: "left 0.2s",
                  left: form.available ? 23 : 3,
                  boxShadow: "0 1px 4px rgba(0,0,0,0.2)",
                }}
              />
            </button>
            <span
              style={{
                fontSize: "0.875rem",
                color: "var(--text-sub)",
                fontWeight: 500,
              }}
            >
              {form.available ? "Available on menu" : "Hidden from menu"}
            </span>
          </div>

          {/* Actions */}
          <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
            <button
              type="button"
              onClick={onClose}
              className="btn-ghost"
              style={{ flex: 1 }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-primary"
              style={{ flex: 2 }}
            >
              {saving ? (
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
              {saving ? "Saving…" : item ? "Save Changes" : "Add Item"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ─────────────────── Page ─────────────────── */
export default function Menu() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [search, setSearch] = useState("");

  const loadCategories = async () => {
    try {
      const res = await api.get("/categories");
      // Merge API categories with any that exist locally from current items
      setCategories(
        res.data.length
          ? res.data
          : [
              "Starters",
              "Main Course",
              "Breads",
              "Beverages",
              "Desserts",
              "Others",
            ],
      );
    } catch {
      setCategories([
        "Starters",
        "Main Course",
        "Breads",
        "Beverages",
        "Desserts",
        "Others",
      ]);
    }
  };

  const load = async () => {
    setLoading(true);
    const res = await api.get("/menu");
    setItems(res.data);
    setLoading(false);
  };

  useEffect(() => {
    load();
    loadCategories();
  }, []);

  const handleSave = async (form) => {
    if (editItem) await api.put(`/menu/${editItem.id}`, form);
    else await api.post("/menu", form);
    setModalOpen(false);
    setEditItem(null);
    await load();
    await loadCategories(); // refresh in case a new category was added
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this item?")) return;
    await api.delete(`/menu/${id}`);
    load();
    loadCategories();
  };

  const filtered = items.filter(
    (i) =>
      i.name.toLowerCase().includes(search.toLowerCase()) ||
      i.category.toLowerCase().includes(search.toLowerCase()),
  );

  // Name lookup for combo display
  const nameById = Object.fromEntries(items.map((i) => [i.id, i.name]));

  return (
    <div style={{ maxWidth: 1100 }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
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
            Menu
          </h1>
          <p
            style={{
              color: "var(--text-muted)",
              fontSize: "0.875rem",
              marginTop: 6,
            }}
          >
            {items.length} items ·{" "}
            {[...new Set(items.map((i) => i.category))].length} categories
          </p>
        </div>
        <button
          className="btn-primary"
          onClick={() => {
            setEditItem(null);
            setModalOpen(true);
          }}
        >
          <Plus size={16} /> Add Item
        </button>
      </div>

      {/* Search */}
      <div style={{ position: "relative", maxWidth: 340, marginBottom: 20 }}>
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
          placeholder="Search items or categories…"
        />
      </div>

      {/* Table */}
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
          Loading menu…
        </div>
      ) : filtered.length === 0 ? (
        <div
          className="card"
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            height: 200,
            color: "var(--text-muted)",
            gap: 10,
          }}
        >
          <UtensilsCrossed size={36} style={{ opacity: 0.35 }} />
          <p style={{ fontSize: "0.875rem" }}>
            {search ? "No items match your search" : "No menu items yet"}
          </p>
        </div>
      ) : (
        <div className="card" style={{ overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)" }}>
                {["Item", "Category", "Price", "Status", "Actions"].map(
                  (h, i) => (
                    <th
                      key={h}
                      style={{
                        padding: "14px 20px",
                        textAlign: i === 4 ? "right" : "left",
                        color: "var(--text-muted)",
                        fontSize: "0.72rem",
                        fontWeight: 700,
                        letterSpacing: "0.07em",
                        textTransform: "uppercase",
                      }}
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => {
                const cat = strColor(item.category);
                return (
                  <tr
                    key={item.id}
                    style={{
                      borderBottom: "1px solid var(--border-soft)",
                      transition: "background 0.12s",
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background = "var(--bg-hover)")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.background = "")
                    }
                  >
                    {/* Name */}
                    <td style={{ padding: "14px 20px" }}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        {item.is_meal && (
                          <span
                            title="Meal Combo"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 3,
                              background: "rgba(124,58,237,0.1)",
                              color: "#7c3aed",
                              border: "1px solid rgba(124,58,237,0.2)",
                              borderRadius: 6,
                              padding: "2px 7px",
                              fontSize: "0.68rem",
                              fontWeight: 700,
                              flexShrink: 0,
                            }}
                          >
                            <ChefHat size={11} /> Meal
                          </span>
                        )}
                        <div>
                          <span
                            style={{
                              fontWeight: 600,
                              color: "var(--text)",
                              fontSize: "0.875rem",
                            }}
                          >
                            {item.name}
                          </span>
                          {item.is_meal && item.combo_items?.length > 0 && (
                            <p
                              style={{
                                fontSize: "0.7rem",
                                color: "var(--text-muted)",
                                marginTop: 2,
                              }}
                            >
                              Includes:{" "}
                              {item.combo_items
                                .map((id) => nameById[id] || id)
                                .join(", ")}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td style={{ padding: "14px 20px" }}>
                      <span
                        className="badge"
                        style={{
                          background: cat.bg,
                          color: cat.color,
                          borderColor: cat.border,
                        }}
                      >
                        <Tag size={10} style={{ marginRight: 4 }} />
                        {item.category}
                      </span>
                    </td>

                    {/* Price */}
                    <td
                      style={{
                        padding: "14px 20px",
                        fontWeight: 700,
                        color: "var(--text)",
                        fontSize: "0.9rem",
                      }}
                    >
                      ₹{item.price.toFixed(2)}
                    </td>

                    {/* Status */}
                    <td style={{ padding: "14px 20px" }}>
                      <span
                        className={`badge ${item.available ? "badge-green" : "badge-red"}`}
                      >
                        {item.available ? "Available" : "Hidden"}
                      </span>
                    </td>

                    {/* Actions */}
                    <td style={{ padding: "14px 20px" }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "flex-end",
                          gap: 6,
                        }}
                      >
                        <button
                          onClick={() => {
                            setEditItem(item);
                            setModalOpen(true);
                          }}
                          className="btn-ghost"
                          style={{ padding: "6px 10px", gap: 0 }}
                          title="Edit"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="btn-ghost"
                          style={{
                            padding: "6px 10px",
                            gap: 0,
                            color: "#ef4444",
                            borderColor: "rgba(239,68,68,0.2)",
                          }}
                          title="Delete"
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background =
                              "rgba(239,68,68,0.08)";
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = "";
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <MenuModal
          item={editItem}
          allItems={items}
          categories={categories}
          onClose={() => {
            setModalOpen(false);
            setEditItem(null);
          }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
