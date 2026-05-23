import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext";
import icecreamImages from "../assets/icecreamImages";

function Cart() {
  const { cart, removeFromCart, updateQuantity, cartTotal, cartCount, t } = useApp();

  if (cart.length === 0) {
    return (
      <div className="section">
        <div className="empty-state">
          <div className="empty-state-icon">🛒</div>
          <h2>{t("emptyCart")}</h2>
          <p>{t("emptyCartDesc")}</p>
          <Link to="/products"><button className="btn btn-primary">{t("browseMenu")}</button></Link>
        </div>
      </div>
    );
  }

  const delivery = cartTotal >= 500 ? 0 : 49;
  const tax = Math.round(cartTotal * 0.05);
  const total = cartTotal + delivery + tax;

  return (
    <div className="section">
      <h1 className="section-title">{t("yourCart")}</h1>
      <p className="section-subtitle">{t("itemsInCart", { count: cartCount })}</p>

      <div className="cart-container">
        <div>
          {cart.map((item, i) => (
            <div className="cart-item" key={item.id} style={{ animationDelay: `${i * 0.08}s` }}>
              {icecreamImages[item.name] ? (
                <img src={icecreamImages[item.name]} alt={item.name} className="cart-item-img" />
              ) : (
                <span className="cart-item-emoji">{item.emoji}</span>
              )}
              <div className="cart-item-info">
                <h3>{item.name}</h3>
                <p>₹{item.price} {t("each")}</p>
              </div>
              <div className="cart-item-controls">
                <button className="qty-btn" onClick={() => updateQuantity(item.id, item.quantity - 1)}>−</button>
                <span style={{ fontWeight: 700, minWidth: 24, textAlign: "center" }}>{item.quantity}</span>
                <button className="qty-btn" onClick={() => updateQuantity(item.id, item.quantity + 1)}>+</button>
              </div>
              <span className="cart-item-price">₹{item.price * item.quantity}</span>
              <button className="btn btn-danger btn-sm" onClick={() => removeFromCart(item.id)}>✕</button>
            </div>
          ))}
        </div>

        <div className="cart-summary glass">
          <h2>{t("orderSummary")}</h2>
          <div className="cart-summary-row"><span>{t("subtotal")}</span><span>₹{cartTotal}</span></div>
          <div className="cart-summary-row"><span>{t("delivery")}</span><span>{delivery === 0 ? t("free") : `₹${delivery}`}</span></div>
          <div className="cart-summary-row"><span>{t("taxes")}</span><span>₹{tax}</span></div>
          <div className="cart-summary-total"><span>{t("total")}</span><span>₹{total}</span></div>
          {cartTotal < 500 && (
            <p style={{ fontSize: "0.8rem", color: "var(--accent-cyan)", marginBottom: 16 }}>
              {t("freeDeliveryHint", { amount: 500 - cartTotal })}
            </p>
          )}
          <Link to="/checkout">
            <button className="btn btn-primary" style={{ width: "100%" }}>{t("proceedCheckout")}</button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Cart;