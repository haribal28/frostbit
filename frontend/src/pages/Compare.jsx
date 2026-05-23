import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext";
import API from "../api";
import icecreamImages from "../assets/icecreamImages";

function Compare() {
  const { compareList, toggleCompare, clearCompare, addToCart, t } = useApp();
  const [allProducts, setAllProducts] = useState([]);

  useEffect(() => {
    API.get("/api/products").then(res => setAllProducts(res.data)).catch(() => {});
  }, []);

  const available = allProducts.filter(p => !compareList.find(c => c.id === p.id));
  const cheapest = compareList.length > 0 ? Math.min(...compareList.map(p => p.price)) : 0;
  const highestRated = compareList.length > 0 ? Math.max(...compareList.map(p => p.rating)) : 0;

  return (
    <div className="section">
      <h1 className="section-title">{t("comparePrices")}</h1>
      <p className="section-subtitle">{t("compareDesc")}</p>

      {/* Product selector */}
      {compareList.length < 4 && (
        <div className="animate-in" style={{ marginBottom: 32 }}>
          <h3 style={{ marginBottom: 12, fontWeight: 600 }}>{t("selectToCompare")}</h3>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {available.map(p => (
              <button key={p.id} className="btn btn-secondary btn-sm"
                onClick={() => toggleCompare(p)}>
                {p.emoji} {p.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {compareList.length > 0 && (
        <button className="btn btn-danger btn-sm" onClick={clearCompare}
          style={{ marginBottom: 24 }}>
          {t("clearAll")} ({compareList.length} {t("selected")})
        </button>
      )}

      {compareList.length < 2 ? (
        <div className="empty-state">
          <div className="empty-state-icon">⚖️</div>
          <h2>{t("selectAtLeast")}</h2>
          <p><Link to="/products" style={{ color: "var(--accent-pink)" }}>{t("browseMenu")}</Link></p>
        </div>
      ) : (
        <div className="compare-table-wrapper animate-in">
          <table className="compare-table">
            <thead>
              <tr>
                <th>{t("category")}</th>
                {compareList.map(p => (
                  <th key={p.id}>
                    <div className="compare-header-card">
                      {icecreamImages[p.name] ? (
                        <img src={icecreamImages[p.name]} alt={p.name} className="compare-emoji-img" style={{ background: p.gradient }} />
                      ) : (
                        <div className="compare-emoji" style={{ background: p.gradient }}>{p.emoji}</div>
                      )}
                      <strong>{p.name}</strong>
                      {p.badge && <span className="product-card-badge" style={{ position: "static", fontSize: "0.65rem" }}>{p.badge}</span>}
                      <button className="btn btn-danger btn-sm" style={{ marginTop: 8, padding: "4px 10px", fontSize: "0.75rem" }}
                        onClick={() => toggleCompare(p)}>✕ Remove</button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="compare-label">💰 {t("price")}</td>
                {compareList.map(p => (
                  <td key={p.id} className={p.price === cheapest ? "compare-highlight" : ""}>
                    <span className="compare-price">₹{p.price}</span>
                    {p.price === cheapest && <span className="compare-best">Best Price! 🏷️</span>}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="compare-label">⭐ {t("rating")}</td>
                {compareList.map(p => (
                  <td key={p.id} className={p.rating === highestRated ? "compare-highlight" : ""}>
                    {p.rating}
                    {p.rating === highestRated && <span className="compare-best">Top Rated! 🏆</span>}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="compare-label">💬 {t("reviews")}</td>
                {compareList.map(p => <td key={p.id}>{p.reviews} reviews</td>)}
              </tr>
              <tr>
                <td className="compare-label">📂 {t("category")}</td>
                {compareList.map(p => (
                  <td key={p.id}><span className="compare-cat">{p.category}</span></td>
                ))}
              </tr>
              <tr>
                <td className="compare-label">📝 {t("description")}</td>
                {compareList.map(p => <td key={p.id} style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>{p.description}</td>)}
              </tr>
              <tr>
                <td className="compare-label">💵 Value Score</td>
                {compareList.map(p => {
                  const score = ((p.rating / 5) * (1 - p.price / 300) * 100).toFixed(0);
                  return <td key={p.id}>
                    <div className="value-bar">
                      <div className="value-bar-fill" style={{ width: `${score}%` }}></div>
                    </div>
                    <span style={{ fontSize: "0.8rem" }}>{score}/100</span>
                  </td>;
                })}
              </tr>
              <tr>
                <td className="compare-label"></td>
                {compareList.map(p => (
                  <td key={p.id}>
                    <button className="btn btn-primary btn-sm" onClick={() => addToCart(p)}>
                      {t("addToCart")}
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default Compare;
