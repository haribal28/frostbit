import { useApp } from "../context/AppContext";
import icecreamImages from "../assets/icecreamImages";

const BACKEND = import.meta.env.VITE_API_URL || "http://localhost:5000";

function ProductCard({ product, onSelect }) {
  const { t, compareList, toggleCompare } = useApp();
  if (!product) return null;
  const isComparing = compareList.some(p => p.id === product.id);
  // Owner-uploaded image takes priority, then local asset map, then emoji
  const productImage = product.image
    ? (product.image.startsWith("http") ? product.image : BACKEND + product.image)
    : icecreamImages[product.name];

  const handleCardClick = () => {
    if (onSelect) onSelect(product);
  };

  return (
    <div className="product-card" onClick={handleCardClick}>
      <div className="product-card-image" style={{ background: product.gradient }}>
        {productImage ? (
          <img
            src={productImage}
            alt={product.name}
            className="product-card-img"
            onError={(e) => { e.target.style.display = "none"; e.target.nextSibling.style.display = "block"; }}
          />
        ) : null}
        <span style={{ fontSize: "4rem", filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.3))", display: productImage ? "none" : "block" }}>
          {product.emoji}
        </span>
        {product.badge && <span className="product-card-badge">{product.badge}</span>}
        {/* Tap to view indicator */}
        <div className="product-card-tap-hint">
          <span>👆 Tap to view</span>
        </div>
      </div>
      <div className="product-card-body">
        <h3>{product.name}</h3>
        <p>{product.description}</p>
        <div className="product-card-meta">
          <span className="product-card-price">₹{product.price}</span>
          <span className="product-card-rating">
            ⭐ {product.rating} <span style={{ opacity: 0.5 }}>({product.reviews})</span>
          </span>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn btn-primary" style={{ flex: 1 }} onClick={(e) => { e.stopPropagation(); if (onSelect) onSelect(product); }}>
            🍦 View Details
          </button>
          <button
            className={`btn ${isComparing ? "btn-danger" : "btn-secondary"}`}
            style={{ padding: "12px 14px" }}
            onClick={(e) => { e.stopPropagation(); toggleCompare(product); }}
            title={t("compare")}
          >
            {isComparing ? "✓" : "⚖️"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ProductCard;
