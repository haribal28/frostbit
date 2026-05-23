import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext";
import AnimatedBackground from "../components/AnimatedBackground";

function Hero() {
  const { t } = useApp();
  return (
    <section className="hero">
      <AnimatedBackground variant="hero" />
      <div style={{ position: "relative", zIndex: 1 }}>
        <div className="hero-emoji">🍨</div>
        <h1>
          {t("heroTitle1")}<br />
          <span className="gradient-text">{t("heroTitle2")}</span>
        </h1>
        <p>{t("heroDesc")}</p>
        <Link to="/products">
          <button className="btn btn-primary" style={{ fontSize: "1.1rem", padding: "16px 40px" }}>
            {t("exploreMenu")}
          </button>
        </Link>
        <div className="hero-stats">
          <div className="hero-stat">
            <div className="hero-stat-value">12+</div>
            <div className="hero-stat-label">{t("uniqueFlavors")}</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-value">30min</div>
            <div className="hero-stat-label">{t("fastDelivery")}</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-value">4.8⭐</div>
            <div className="hero-stat-label">{t("avgRating")}</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-value">10K+</div>
            <div className="hero-stat-label">{t("happyCustomers")}</div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;