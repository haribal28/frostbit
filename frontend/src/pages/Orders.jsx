import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import API from "../api";

// Delivery pipeline steps (matches backend statuses)
const STEPS = [
  { key: "pending",          icon: "⏳", label: "Order Placed" },
  { key: "confirmed",        icon: "✅", label: "Confirmed" },
  { key: "preparing",        icon: "👨‍🍳", label: "Preparing" },
  { key: "out_for_delivery", icon: "🚚", label: "On the Way" },
  { key: "delivered",        icon: "📬", label: "Delivered" },
];

function DeliveryTracker({ status }) {
  if (status === "rejected") {
    return (
      <div className="tracker-rejected">
        <span>❌</span> Order Rejected
      </div>
    );
  }

  const currentIdx = STEPS.findIndex(s => s.key === status);

  return (
    <div className="delivery-tracker">
      {STEPS.map((step, i) => {
        const isDone    = i < currentIdx;
        const isActive  = i === currentIdx;
        const isFuture  = i > currentIdx;
        return (
          <div key={step.key} className="tracker-step-wrap">
            <div className={`tracker-step ${isDone ? "done" : ""} ${isActive ? "active" : ""} ${isFuture ? "future" : ""}`}>
              <div className={`tracker-bubble ${isDone ? "done" : ""} ${isActive ? "active pulse-ring" : ""}`}>
                {step.icon}
              </div>
              <span className="tracker-label">{step.label}</span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`tracker-line ${isDone ? "done" : ""} ${isActive ? "half" : ""}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function Orders() {
  const { token, showToast, t } = useApp();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState({});

  const fetchOrders = useCallback(() => {
    API.get("/orders")
      .then(res => { setOrders(res.data); setLoading(false); })
      .catch(() => { showToast("Failed to load orders", "error"); setLoading(false); });
  }, []);

  useEffect(() => {
    if (!token) { navigate("/login"); return; }
    fetchOrders();
    // Auto-refresh every 30s to show status updates
    const interval = setInterval(fetchOrders, 30000);
    return () => clearInterval(interval);
  }, [token, fetchOrders]);

  const toggleExpand = (id) => setExpanded(prev => ({ ...prev, [id]: !prev[id] }));

  const getStatusClass = (status) => {
    if (status === "confirmed")        return "status-confirmed";
    if (status === "preparing")        return "status-preparing";
    if (status === "out_for_delivery") return "status-out-delivery";
    if (status === "delivered")        return "status-delivered";
    if (status === "rejected")         return "status-rejected";
    return "status-pending";
  };

  const getStatusIcon = (status) => {
    if (status === "confirmed")        return "✅";
    if (status === "preparing")        return "👨‍🍳";
    if (status === "out_for_delivery") return "🚚";
    if (status === "delivered")        return "📬";
    if (status === "rejected")         return "❌";
    return "⏳";
  };

  const formatDate = (d) => new Date(d).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
  });

  const downloadReceipt = (order) => {
    const subtotal = order.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const delivery = subtotal >= 200 ? 0 : 10;
    const tax = Math.round(subtotal * 0.05);

    const lines = [
      "═══════════════════════════════════════════",
      "          🍦 FROSTBITE ICE CREAM           ",
      "              ORDER RECEIPT                 ",
      "═══════════════════════════════════════════",
      "",
      `Order ID    : #${order._id?.slice(-8) || "N/A"}`,
      `Date        : ${formatDate(order.date)}`,
      `Status      : ${order.status?.toUpperCase()}`,
      `Payment     : ${order.paymentMethod?.toUpperCase()}`,
      `Pay Status  : ${order.paymentStatus === "paid" ? "PAID ✅" : "PENDING ⏳"}`,
      `Address     : ${order.address || "N/A"}`,
      "",
      "───────────────────────────────────────────",
      "  ITEMS                                    ",
      "───────────────────────────────────────────",
      "",
    ];

    order.items.forEach((item) => {
      lines.push(`  ${item.emoji || "🍦"} ${item.name}`);
      lines.push(`     Qty: ${item.quantity}  ×  ₹${item.price}  =  ₹${item.price * item.quantity}`);
      lines.push("");
    });

    lines.push("───────────────────────────────────────────");
    lines.push(`  Subtotal          :  ₹${subtotal}`);
    lines.push(`  Delivery          :  ${delivery === 0 ? "FREE" : "₹" + delivery}`);
    lines.push(`  Tax (5% GST)      :  ₹${tax}`);
    lines.push("───────────────────────────────────────────");
    lines.push(`  TOTAL             :  ₹${order.total}`);
    lines.push("═══════════════════════════════════════════");
    lines.push("");
    lines.push("  Thank you for choosing FrostBite! 🍨");
    lines.push("  Enjoy your ice cream!");
    lines.push("");
    lines.push("═══════════════════════════════════════════");

    const text = lines.join("\n");
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `FrostBite_Receipt_${order._id?.slice(-8) || "order"}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("Receipt downloaded! 📄", "success");
  };

  if (loading) return <div className="section"><div className="spinner"></div></div>;

  if (orders.length === 0) {
    return (
      <div className="section">
        <div className="empty-state">
          <div className="empty-state-icon">📦</div>
          <h2>{t("noOrders")}</h2>
          <p>{t("orderHistoryAppear")}</p>
          <Link to="/products"><button className="btn btn-primary">{t("startOrdering")}</button></Link>
        </div>
      </div>
    );
  }

  return (
    <div className="section">
      <h1 className="section-title">{t("orderHistory")}</h1>
      <p className="section-subtitle">
        {t("ordersPlaced", { count: orders.length })}
        <span style={{ marginLeft: 8, fontSize: "0.8rem", color: "var(--text-secondary)" }}>
          (auto-refreshes every 30s)
        </span>
      </p>

      {orders.map((order, i) => (
        <div className="order-card" key={order._id} style={{ animationDelay: `${i * 0.1}s` }}>
          {/* Header */}
          <div className="order-header">
            <div>
              <span className="order-id">Order #{order._id.slice(-8)}</span>
              <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginTop: 4 }}>
                {formatDate(order.date)}
              </p>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <span className={`order-status ${getStatusClass(order.status)}`}>
                {getStatusIcon(order.status)} {order.status?.replace(/_/g, " ")}
              </span>
              <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                {order.paymentMethod?.toUpperCase()} • {order.paymentStatus === "paid" ? `✅ ${t("paid")}` : `⏳ ${t("pending")}`}
              </span>
            </div>
          </div>

          {/* Items */}
          <div className="order-items">
            {order.items.map((item, j) => (
              <span className="order-item-chip" key={j}>
                {item.emoji || "🍦"} {item.name} × {item.quantity}
              </span>
            ))}
          </div>

          {/* Delivery Tracker — always visible */}
          <div style={{ marginTop: 16 }}>
            <div
              style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10, cursor: "pointer", userSelect: "none" }}
              onClick={() => toggleExpand(order._id)}
            >
              <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--accent-cyan)" }}>
                🚚 Track Delivery
              </span>
              <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                {expanded[order._id] ? "▲ Hide" : "▼ Show"}
              </span>
            </div>

            {expanded[order._id] && (
              <div className="tracker-container animate-in">
                <DeliveryTracker status={order.status} />
                {order.address && (
                  <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: 10 }}>
                    📍 Delivery to: {order.address}
                  </p>
                )}
                {order.status === "out_for_delivery" && (
                  <div className="tracker-eta">
                    🕐 Estimated arrival: <strong>15–30 minutes</strong>
                  </div>
                )}
                {order.status === "delivered" && (
                  <div className="tracker-eta" style={{ background: "rgba(0,184,148,0.15)", color: "var(--accent-green, #00b894)" }}>
                    🎉 Your order has been delivered! Enjoy your ice cream!
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="order-footer">
            <div className="order-total">{t("total")}: ₹{order.total}</div>
            <button className="btn btn-sm btn-secondary order-receipt-btn" onClick={() => downloadReceipt(order)}>
              📄 Download Receipt
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export default Orders;
