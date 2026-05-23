import { useState, useEffect } from "react";
import ProductCard from "../components/ProductCard";
import ProductDetail from "../components/ProductDetail";
import { useApp } from "../context/AppContext";
import API from "../api";

const categoryKeys = ["all", "premium", "classic", "fruity", "special"];

function Products() {
  const { t, cartCount } = useApp();
  const [products, setProducts] = useState([]);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedProduct, setSelectedProduct] = useState(null);

  useEffect(() => {
    API.get("/api/products").then(res => setProducts(res.data)).catch(() => {});
  }, []);

  const filtered = products
    .filter(p => filter === "all" || p.category === filter)
    .filter(p => p.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div style={{ display: "flex", maxWidth: 1300, margin: "0 auto" }}>
      {/* Category Sidebar */}
      <aside className="category-sidebar">
        <h3 style={{ marginBottom: 16, fontWeight: 700, fontSize: "1.1rem" }}>📂 {t("category")}</h3>
        {categoryKeys.map(cat => (
          <button
            key={cat}
            className={`sidebar-item ${filter === cat ? "active" : ""}`}
            onClick={() => setFilter(cat)}
          >
            <span className="sidebar-icon">
              {cat === "all" ? "🍦" : cat === "premium" ? "👑" : cat === "classic" ? "🎯" : cat === "fruity" ? "🍓" : "✨"}
            </span>
            {t(cat)}
            <span className="sidebar-count">
              {cat === "all" ? products.length : products.filter(p => p.category === cat).length}
            </span>
          </button>
        ))}

        {/* Price Range Info */}
        <div className="sidebar-info">
          <h4>💰 {t("price")} Range</h4>
          <p>₹189 — ₹279</p>
        </div>
      </aside>

      {/* Main Content */}
      <div className="section" style={{ flex: 1 }}>
        <h1 className="section-title">{t("ourMenu")}</h1>
        <p className="section-subtitle">{t("discoverFlavors", { count: products.length })}</p>

        <div style={{ marginBottom: 24, animation: "fadeInUp 0.5s ease both" }}>
          <input
            className="form-input"
            placeholder={t("searchFlavors")}
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ maxWidth: 400, marginBottom: 16 }}
          />
        </div>

        {/* Mobile filter tabs (shown below 768px) */}
        <div className="filter-tabs mobile-only">
          {categoryKeys.map(cat => (
            <button key={cat} className={`filter-tab ${filter === cat ? "active" : ""}`}
              onClick={() => setFilter(cat)}>
              {t(cat)}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🔍</div>
            <h2>{t("noFlavors")}</h2>
            <p>{t("tryDifferent")}</p>
          </div>
        ) : (
          <div className="products-grid">
            {filtered.map((p, i) => (
              <div key={p.id} style={{ animationDelay: `${i * 0.05}s` }}>
                <ProductCard product={p} onSelect={setSelectedProduct} />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Product Detail Modal */}
      {selectedProduct && (
        <ProductDetail product={selectedProduct} onClose={() => setSelectedProduct(null)} />
      )}
    </div>
  );
}

export default Products;