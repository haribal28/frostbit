import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useApp } from "../context/AppContext";
import AnimatedBackground from "../components/AnimatedBackground";
import API from "../api";

const langLabels = { en: "English 🇬🇧", hi: "हिंदी 🇮🇳", ta: "தமிழ் 🇮🇳" };

function Register() {
  const { showToast, setToken, t, lang, setLang } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const role = searchParams.get("role") || "user";
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);

  const isOwner = role === "owner";

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) { showToast(t("fillAllFields"), "error"); return; }
    setLoading(true);
    try {
      await API.post("/register", { ...form, role });
      showToast(isOwner ? "Owner account created! 👑" : t("registeredMsg"), "success");
      navigate(`/login?role=${role}`);
    } catch (err) {
      showToast(err.response?.data?.error || "Registration failed", "error");
    }
    setLoading(false);
  };



  return (
    <div className="auth-page">
      <div className="auth-page-left">
        <AnimatedBackground variant="auth" />
        <div className="auth-branding" style={{ position: "relative", zIndex: 1 }}>
          <h1 style={{ fontSize: "3rem", marginBottom: 8 }}>
            {isOwner ? "👑 FrostBite Owner" : "🍦 FrostBite"}
          </h1>
          <p style={{ fontSize: "1.3rem", color: "var(--text-secondary)", marginBottom: 32 }}>
            {isOwner ? "Register your ice cream shop" : t("heroDesc")}
          </p>
          <div className="auth-features">
            {isOwner ? (
              <>
                <div className="auth-feature"><span>📊</span> Real-time Dashboard</div>
                <div className="auth-feature"><span>📋</span> Order Management</div>
                <div className="auth-feature"><span>🍨</span> Add Your Products</div>
                <div className="auth-feature"><span>💰</span> Revenue Tracking</div>
              </>
            ) : (
              <>
                <div className="auth-feature"><span>🍫</span> 12+ Premium Flavors</div>
                <div className="auth-feature"><span>🚀</span> 30min Fast Delivery</div>
                <div className="auth-feature"><span>⚖️</span> Compare Prices</div>
                <div className="auth-feature"><span>🌐</span> Multi-lingual Support</div>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="auth-page-right">
        <div className="auth-lang">
          {Object.entries(langLabels).map(([code, label]) => (
            <button key={code} className={`lang-btn ${lang === code ? "active" : ""}`}
              onClick={() => setLang(code)}>{label}</button>
          ))}
        </div>

        <div className="auth-container glass">
          {isOwner && (
            <div className="owner-badge-header">
              <span>👑</span> Owner Registration
            </div>
          )}
          <h1>{isOwner ? "Create Owner Account" : t("createAccount")}</h1>
          <p className="subtitle">{isOwner ? "Set up your shop dashboard" : t("joinFrostBite")}</p>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>{isOwner ? "Shop Name / Your Name" : t("fullName")}</label>
              <input className="form-input" name="name" placeholder={isOwner ? "Ice Cream Paradise" : "John Doe"} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>{t("email")}</label>
              <input className="form-input" name="email" type="email" placeholder="you@example.com" onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>{t("password")}</label>
              <input className="form-input" name="password" type="password" placeholder="••••••••" onChange={handleChange} />
            </div>
            <button className="btn btn-primary" type="submit" style={{ width: "100%" }} disabled={loading}>
              {loading ? t("processing") : (isOwner ? "Create Owner Account 👑" : t("register"))}
            </button>
          </form>

          <p className="auth-link">{t("alreadyHaveAccount")} <Link to={`/login?role=${role}`}>{t("login")}</Link></p>
          <p className="auth-link" style={{ marginTop: 8 }}>
            <Link to="/role-select" style={{ color: "var(--accent-cyan)", fontSize: "0.85rem" }}>
              ← {isOwner ? "Register as Customer instead" : "Register as Owner instead"}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Register;
