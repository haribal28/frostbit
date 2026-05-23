import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useApp } from "../context/AppContext";
import AnimatedBackground from "../components/AnimatedBackground";
import API from "../api";

const langLabels = { en: "English 🇬🇧", hi: "हिंदी 🇮🇳", ta: "தமிழ் 🇮🇳" };

function Login() {
  const { setToken, showToast, t, lang, setLang } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const role = searchParams.get("role") || "user";
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);

  const isOwner = role === "owner";

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) { showToast(t("fillAllFields"), "error"); return; }
    setLoading(true);
    try {
      const res = await API.post("/login", form);
      const userRole = res.data.user?.role || "user";

      if (isOwner && userRole !== "owner") {
        showToast("This account is not registered as an owner", "error");
        setLoading(false); return;
      }
      if (!isOwner && userRole === "owner") {
        showToast("This is an owner account. Please select 'Shop Owner' to login.", "error");
        setLoading(false); return;
      }

      setToken(res.data.token, res.data.user?.name || "User", userRole);
      showToast(isOwner ? "Welcome back, Owner! 👑" : t("welcomeMsg"), "success");
      navigate(isOwner ? "/owner" : "/");
    } catch (err) {
      showToast(err.response?.data?.error || "Login failed", "error");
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
            {isOwner ? "Manage your ice cream empire" : t("heroDesc")}
          </p>
          <div className="auth-features">
            {isOwner ? (
              <>
                <div className="auth-feature"><span>📊</span> Real-time Dashboard</div>
                <div className="auth-feature"><span>📋</span> Order Management</div>
                <div className="auth-feature"><span>🍨</span> Product Management</div>
                <div className="auth-feature"><span>🚚</span> Delivery Tracking</div>
              </>
            ) : (
              <>
                <div className="auth-feature"><span>🍫</span> 12+ Premium Flavors</div>
                <div className="auth-feature"><span>🚀</span> 30min Fast Delivery</div>
                <div className="auth-feature"><span>⭐</span> 4.8 Average Rating</div>
                <div className="auth-feature"><span>🤖</span> AI-Powered Recommendations</div>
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
              <span>👑</span> Owner Portal
            </div>
          )}
          <h1>{t("welcomeBack")}</h1>
          <p className="subtitle">{isOwner ? "Sign in to your owner account" : t("loginToAccount")}</p>



          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>{t("email")}</label>
              <input className="form-input" name="email" type="email" placeholder="you@example.com" onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>{t("password")}</label>
              <input className="form-input" name="password" type="password" placeholder="••••••••" onChange={handleChange} />
            </div>
            <button className="btn btn-primary" type="submit" style={{ width: "100%" }} disabled={loading}>
              {loading ? t("processing") : (isOwner ? "Sign In as Owner 👑" : t("login"))}
            </button>
          </form>

          <p className="auth-link">
            {t("dontHaveAccount")} <Link to={`/register?role=${role}`}>{t("register")}</Link>
          </p>
          <p className="auth-link" style={{ marginTop: 8 }}>
            <Link to="/role-select" style={{ color: "var(--accent-cyan)", fontSize: "0.85rem" }}>
              ← {isOwner ? "Login as Customer instead" : "Login as Owner instead"}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;