import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import AnimatedBackground from "../components/AnimatedBackground";

function RoleSelect() {
  const { t } = useApp();
  const navigate = useNavigate();

  return (
    <div className="role-select-page">
      <AnimatedBackground variant="auth" />
      <div className="role-select-content">
        <div className="role-select-header">
          <h1 className="role-select-title">🍦 FrostBite</h1>
          <p className="role-select-subtitle">Choose how you want to continue</p>
        </div>

        <div className="role-cards-container">
          {/* Customer Card */}
          <div className="role-card role-card-user" onClick={() => navigate("/login?role=user")}>
            <div className="role-card-glow role-card-glow-user" />
            <div className="role-card-icon">🛒</div>
            <h2>I'm a Customer</h2>
            <p>Browse premium ice creams, place orders, and track delivery in real-time</p>
            <div className="role-card-features">
              <span>🍦 Browse Menu</span>
              <span>🛍️ Place Orders</span>
              <span>📦 Track Delivery</span>
              <span>🤖 AI Assistance</span>
            </div>
            <button className="btn btn-primary role-card-btn">
              Continue as Customer →
            </button>
          </div>

          {/* Owner Card */}
          <div className="role-card role-card-owner" onClick={() => navigate("/login?role=owner")}>
            <div className="role-card-glow role-card-glow-owner" />
            <div className="role-card-icon">👑</div>
            <h2>I'm a Shop Owner</h2>
            <p>Manage your ice cream shop, handle orders, and add new products</p>
            <div className="role-card-features">
              <span>📊 Dashboard</span>
              <span>📋 Manage Orders</span>
              <span>🍨 Add Products</span>
              <span>🚚 Track Deliveries</span>
            </div>
            <button className="btn btn-secondary role-card-btn" style={{
              background: "linear-gradient(135deg, #f39c12, #e67e22)",
              border: "none",
              color: "white"
            }}>
              Continue as Owner →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RoleSelect;
