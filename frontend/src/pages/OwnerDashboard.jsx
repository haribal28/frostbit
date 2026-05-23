import { useState, useEffect, useRef } from "react";
import { useApp } from "../context/AppContext";
import API from "../api";

const STATUS_FLOW = ["pending", "confirmed", "preparing", "out_for_delivery", "delivered"];
const STATUS_LABELS = {
  pending: "⏳ Pending",
  confirmed: "✅ Confirmed",
  preparing: "👨‍🍳 Preparing",
  out_for_delivery: "🚚 Out for Delivery",
  delivered: "📬 Delivered",
  rejected: "❌ Rejected"
};
const STATUS_COLORS = {
  pending: "#ff9f43",
  confirmed: "#48dbfb",
  preparing: "#feca57",
  out_for_delivery: "#6366f1",
  delivered: "#2ed573",
  rejected: "#ff4757"
};

const CATEGORIES = ["classic", "premium", "fruity", "special"];
const EMOJI_OPTIONS = ["🍦", "🍫", "🍓", "🥭", "🍯", "🌰", "🫐", "🍪", "🧂", "🥥", "🌹", "🍃", "🍨", "🎂", "🧁"];

const BACKEND = import.meta.env.VITE_API_URL || "http://localhost:5000";

function OwnerDashboard() {
  const { showToast, userName } = useApp();
  const [tab, setTab] = useState("dashboard");
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [productForm, setProductForm] = useState({
    name: "", description: "", price: "", category: "classic",
    emoji: "🍦", badge: "", image: ""
  });
  const [imagePreview, setImagePreview] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      // Fetch individually so one failure doesn't break everything
      const s = await API.get("/api/owner/stats").catch(() => ({ data: { totalOrders: 0, pendingOrders: 0, activeOrders: 0, deliveredOrders: 0, totalProducts: 0, totalRevenue: 0 } }));
      const o = await API.get("/api/owner/orders").catch(() => ({ data: [] }));
      const p = await API.get("/api/owner/products").catch(() => ({ data: [] }));
      
      setStats(s.data);
      setOrders(o.data);
      setProducts(p.data);
    } catch (err) {
      showToast("Failed to load dashboard data", "error");
    }
    setLoading(false);
  };

  const updateOrderStatus = async (orderId, status) => {
    try {
      await API.put(`/api/owner/orders/${orderId}/status`, { status });
      setOrders(prev => prev.map(o => o._id === orderId ? { ...o, status } : o));
      showToast(`Order updated to ${STATUS_LABELS[status]}`, "success");
    } catch { showToast("Failed to update order", "error"); }
  };

  const getNextStatus = (current) => {
    const idx = STATUS_FLOW.indexOf(current);
    return idx < STATUS_FLOW.length - 1 ? STATUS_FLOW[idx + 1] : null;
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { showToast("Max 5MB", "error"); return; }
    const reader = new FileReader();
    reader.onload = (ev) => {
      setProductForm(f => ({ ...f, image: ev.target.result }));
      setImagePreview(ev.target.result);
    };
    reader.readAsDataURL(file);
  };

  const resetProductForm = () => {
    setProductForm({ name: "", description: "", price: "", category: "classic", emoji: "🍦", badge: "", image: "" });
    setImagePreview(null);
    setEditProduct(null);
    setShowAddProduct(false);
  };

  const handleSaveProduct = async () => {
    if (!productForm.name || !productForm.price) {
      showToast("Name and price are required", "error"); return;
    }
    try {
      if (editProduct) {
        await API.put(`/api/owner/products/${editProduct._id}`, productForm);
        showToast("Product updated! 🎉", "success");
      } else {
        await API.post("/api/owner/products", productForm);
        showToast("Product added! 🎉", "success");
      }
      resetProductForm();
      fetchAll();
    } catch { showToast("Failed to save product", "error"); }
  };

  const handleDeleteProduct = async (id) => {
    if (!confirm("Delete this product?")) return;
    try {
      await API.delete(`/api/owner/products/${id}`);
      setProducts(prev => prev.filter(p => p._id !== id));
      showToast("Product deleted", "success");
    } catch { showToast("Failed to delete", "error"); }
  };

  const startEdit = (p) => {
    setEditProduct(p);
    setProductForm({
      name: p.name, description: p.description || "", price: p.price,
      category: p.category, emoji: p.emoji || "🍦", badge: p.badge || "", image: ""
    });
    setImagePreview(p.image ? `${BACKEND}${p.image}` : null);
    setShowAddProduct(true);
  };

  const formatDate = (d) => new Date(d).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
  });

  if (loading) return <div className="section"><div className="spinner"></div></div>;

  return (
    <div className="owner-dashboard">
      {/* Header */}
      <div className="owner-header">
        <div>
          <h1 className="owner-title">👑 Owner Dashboard</h1>
          <p className="owner-subtitle">Welcome back, {userName || "Owner"}! Manage your ice cream empire.</p>
        </div>
        <div className="owner-tabs">
          {[
            { id: "dashboard", icon: "📊", label: "Dashboard" },
            { id: "orders", icon: "📋", label: "Orders" },
            { id: "products", icon: "🍨", label: "Products" }
          ].map(t => (
            <button key={t.id} className={`owner-tab ${tab === t.id ? "active" : ""}`}
              onClick={() => setTab(t.id)}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Dashboard Tab */}
      {tab === "dashboard" && stats && (
        <div className="owner-stats-grid">
          {[
            { label: "Total Orders", value: stats.totalOrders, icon: "📦", color: "#6366f1" },
            { label: "Pending", value: stats.pendingOrders, icon: "⏳", color: "#ff9f43" },
            { label: "Active", value: stats.activeOrders, icon: "🔥", color: "#48dbfb" },
            { label: "Delivered", value: stats.deliveredOrders, icon: "✅", color: "#2ed573" },
            { label: "Products", value: stats.totalProducts, icon: "🍨", color: "#c44bc4" },
            { label: "Revenue", value: `₹${stats.totalRevenue}`, icon: "💰", color: "#feca57" }
          ].map((s, i) => (
            <div className="owner-stat-card" key={i} style={{ animationDelay: `${i * 0.08}s`, "--stat-color": s.color }}>
              <div className="owner-stat-icon">{s.icon}</div>
              <div className="owner-stat-value">{s.value}</div>
              <div className="owner-stat-label">{s.label}</div>
              <div className="owner-stat-glow" style={{ background: s.color }}></div>
            </div>
          ))}
        </div>
      )}

      {tab === "dashboard" && (
        <div className="owner-recent">
          <h2>📋 Recent Orders</h2>
          {orders.slice(0, 5).map(order => (
            <div className="owner-order-mini" key={order._id}>
              <div className="owner-order-mini-left">
                <span className="owner-order-id">#{order._id.slice(-6)}</span>
                <span className="owner-order-name">{order.userName || "Customer"}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span className="owner-status-chip" style={{ background: `${STATUS_COLORS[order.status]}20`, color: STATUS_COLORS[order.status], borderColor: `${STATUS_COLORS[order.status]}40` }}>
                  {STATUS_LABELS[order.status]}
                </span>
                <span style={{ fontWeight: 700, color: "var(--accent-pink)" }}>₹{order.total}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Orders Tab */}
      {tab === "orders" && (
        <div className="owner-orders-section">
          <h2 style={{ marginBottom: 20 }}>📋 All Orders ({orders.length})</h2>
          {orders.length === 0 ? (
            <div className="empty-state"><div className="empty-state-icon">📦</div><h2>No orders yet</h2><p>Orders will appear here when customers place them.</p></div>
          ) : orders.map((order, i) => (
            <div className="owner-order-card" key={order._id} style={{ animationDelay: `${i * 0.05}s` }}>
              <div className="owner-order-top">
                <div>
                  <div className="owner-order-id-lg">Order #{order._id.slice(-8)}</div>
                  <div className="owner-order-customer">
                    <span>👤 {order.userName || "Customer"}</span>
                    <span>📧 {order.userEmail || "N/A"}</span>
                    <span>📅 {formatDate(order.date)}</span>
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span className="owner-status-chip-lg" style={{ background: `${STATUS_COLORS[order.status]}15`, color: STATUS_COLORS[order.status], border: `1px solid ${STATUS_COLORS[order.status]}40` }}>
                    {STATUS_LABELS[order.status]}
                  </span>
                  <div className="owner-order-total">₹{order.total}</div>
                </div>
              </div>

              <div className="owner-order-items">
                {order.items.map((item, j) => (
                  <span className="owner-order-item-chip" key={j}>
                    {item.emoji || "🍦"} {item.name} × {item.quantity}
                  </span>
                ))}
              </div>

              {order.address && <div className="owner-order-address">📍 {order.address}</div>}

              {/* Status Progress */}
              <div className="owner-status-track">
                {STATUS_FLOW.map((s, idx) => {
                  const currentIdx = STATUS_FLOW.indexOf(order.status);
                  const isActive = idx <= currentIdx;
                  const isCurrent = idx === currentIdx;
                  return (
                    <div key={s} className={`owner-status-step ${isActive ? "active" : ""} ${isCurrent ? "current" : ""}`}>
                      <div className="owner-status-dot" style={{ background: isActive ? STATUS_COLORS[s] : "var(--glass-bg)" }}></div>
                      <span className="owner-status-step-label">{s.replace(/_/g, " ")}</span>
                      {idx < STATUS_FLOW.length - 1 && <div className={`owner-status-line ${isActive && idx < currentIdx ? "filled" : ""}`}></div>}
                    </div>
                  );
                })}
              </div>

              {/* Action Buttons */}
              <div className="owner-order-actions">
                {getNextStatus(order.status) && (
                  <button className="btn btn-primary btn-sm" onClick={() => updateOrderStatus(order._id, getNextStatus(order.status))}>
                    ➡️ Move to {STATUS_LABELS[getNextStatus(order.status)]}
                  </button>
                )}
                {order.status !== "rejected" && order.status !== "delivered" && (
                  <button className="btn btn-danger btn-sm" onClick={() => updateOrderStatus(order._id, "rejected")}>
                    ❌ Reject
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Products Tab */}
      {tab === "products" && (
        <div className="owner-products-section">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
            <h2>🍨 Your Products ({products.length})</h2>
            <button className="btn btn-primary" onClick={() => { resetProductForm(); setShowAddProduct(true); }}>
              ➕ Add Ice Cream
            </button>
          </div>

          {/* Add/Edit Product Modal */}
          {showAddProduct && (
            <div className="owner-product-form glass" style={{ marginBottom: 24 }}>
              <h3>{editProduct ? "✏️ Edit Product" : "➕ Add New Ice Cream"}</h3>
              <div className="owner-form-grid">
                <div className="form-group">
                  <label>Name *</label>
                  <input className="form-input" placeholder="Chocolate Bliss" value={productForm.name}
                    onChange={e => setProductForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Price (₹) *</label>
                  <input className="form-input" type="number" placeholder="199" value={productForm.price}
                    onChange={e => setProductForm(f => ({ ...f, price: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Category</label>
                  <select className="form-input" value={productForm.category}
                    onChange={e => setProductForm(f => ({ ...f, category: e.target.value }))}>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Badge (optional)</label>
                  <input className="form-input" placeholder="Bestseller, New, etc." value={productForm.badge}
                    onChange={e => setProductForm(f => ({ ...f, badge: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea className="form-input" rows={2} placeholder="Rich creamy chocolate..." value={productForm.description}
                  onChange={e => setProductForm(f => ({ ...f, description: e.target.value }))} />
              </div>

              <div className="owner-emoji-picker">
                <label>Emoji</label>
                <div className="owner-emoji-grid">
                  {EMOJI_OPTIONS.map(e => (
                    <button key={e} className={`owner-emoji-btn ${productForm.emoji === e ? "active" : ""}`}
                      onClick={() => setProductForm(f => ({ ...f, emoji: e }))}>{e}</button>
                  ))}
                </div>
              </div>

              <div className="owner-image-upload">
                <label>Product Image</label>
                <div className="owner-image-zone" onClick={() => fileRef.current?.click()}>
                  {imagePreview ? (
                    <img src={imagePreview} alt="Preview" className="owner-image-preview" />
                  ) : (
                    <div className="owner-image-placeholder">📸 Click to upload image</div>
                  )}
                </div>
                <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleImageUpload} />
              </div>

              <div style={{ display: "flex", gap: 12, marginTop: 16 }}>
                <button className="btn btn-primary" onClick={handleSaveProduct}>
                  {editProduct ? "💾 Update Product" : "➕ Add Product"}
                </button>
                <button className="btn btn-secondary" onClick={resetProductForm}>Cancel</button>
              </div>
            </div>
          )}

          {/* Products List */}
          {products.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">🍨</div>
              <h2>No products yet</h2>
              <p>Click "Add Ice Cream" to add your first product!</p>
            </div>
          ) : (
            <div className="owner-products-grid">
              {products.map((p, i) => (
                <div className="owner-product-card" key={p._id} style={{ animationDelay: `${i * 0.06}s` }}>
                  <div className="owner-product-img-wrap">
                    {p.image ? (
                      <img src={`${BACKEND}${p.image}`} alt={p.name} className="owner-product-img" />
                    ) : (
                      <div className="owner-product-emoji">{p.emoji || "🍦"}</div>
                    )}
                    {p.badge && <span className="product-card-badge">{p.badge}</span>}
                  </div>
                  <div className="owner-product-info">
                    <h3>{p.name}</h3>
                    <p>{p.description}</p>
                    <div className="owner-product-meta">
                      <span className="owner-product-price">₹{p.price}</span>
                      <span className="owner-product-cat">{p.category}</span>
                    </div>
                    <div className="owner-product-actions">
                      <button className="btn btn-sm btn-secondary" onClick={() => startEdit(p)}>✏️ Edit</button>
                      <button className="btn btn-sm btn-danger" onClick={() => handleDeleteProduct(p._id)}>🗑️ Delete</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default OwnerDashboard;
