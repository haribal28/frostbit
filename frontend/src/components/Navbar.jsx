import { Link, useLocation } from "react-router-dom";
import { useApp } from "../context/AppContext";

const langLabels = { en: "EN 🇬🇧", hi: "हिं 🇮🇳", ta: "த 🇮🇳" };

function Navbar() {
  const { token, userName, userRole, setToken, clearCart, lang, setLang, t, compareList } = useApp();
  const location = useLocation();
  const isActive = (path) => location.pathname === path ? "active" : "";
  const isOwner = userRole === "owner";

  const logout = () => { setToken(null); clearCart(); };

  return (
    <nav className={`navbar ${isOwner ? "navbar-owner" : ""}`}>
      <Link to={isOwner ? "/owner" : "/"} className="navbar-brand">
        {isOwner ? "👑 FrostBite Owner" : "🍦 FrostBite"}
      </Link>
      <div className="navbar-links">
        {isOwner ? (
          <>
            <Link to="/owner" className={isActive("/owner")}>📊 Dashboard</Link>
          </>
        ) : (
          <>
            <Link to="/" className={isActive("/")}>🏠 {t("home")}</Link>
            <Link to="/products" className={isActive("/products")}>📋 {t("menu")}</Link>
            <Link to="/compare" className={isActive("/compare")} style={{ position: "relative" }}>
              ⚖️ {t("compare")}
              {compareList.length > 0 && <span className="cart-badge">{compareList.length}</span>}
            </Link>
            <Link to="/orders" className={isActive("/orders")}>📦 {t("orders")}</Link>
          </>
        )}

        {/* Language Selector */}
        <div className="lang-selector">
          {Object.entries(langLabels).map(([code, label]) => (
            <button
              key={code}
              className={`lang-btn ${lang === code ? "active" : ""}`}
              onClick={() => setLang(code)}
            >
              {label}
            </button>
          ))}
        </div>

        <span style={{ color: isOwner ? "#f39c12" : "var(--accent-pink)", fontWeight: 600, padding: "8px 12px" }}>
          {isOwner ? "👑" : ""} {t("hi")}, {userName || "User"} 👋
        </span>
        <button onClick={logout} className="btn btn-sm btn-secondary">{t("logout")}</button>
      </div>
    </nav>
  );
}

export default Navbar;