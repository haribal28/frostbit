import { useState, useRef, useCallback } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AppProvider, useApp } from "./context/AppContext";
import Navbar from "./components/Navbar";
import AIChat from "./components/AIChat";
import Home from "./pages/Home";
import Products from "./pages/Products";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Orders from "./pages/Orders";
import Compare from "./pages/Compare";
import Login from "./pages/Login";
import Register from "./pages/Register";
import RoleSelect from "./pages/RoleSelect";
import OwnerDashboard from "./pages/OwnerDashboard";
import appBgVideo from "./assets/Screen Recording 2026-05-06 093719.mp4";
import appBgVideo2 from "./assets/ce.mp4";

function ProtectedRoute({ children }) {
  const { token } = useApp();
  if (!token) return <Navigate to="/role-select" replace />;
  return children;
}

function OwnerRoute({ children }) {
  const { token, userRole } = useApp();
  if (!token) return <Navigate to="/role-select" replace />;
  if (userRole !== "owner") return <Navigate to="/" replace />;
  return children;
}

function PublicRoute({ children }) {
  const { token, userRole } = useApp();
  if (token) return <Navigate to={userRole === "owner" ? "/owner" : "/"} replace />;
  return children;
}

function AppRoutes() {
  const { token, userRole } = useApp();
  const [activeClip, setActiveClip] = useState(1);
  const vid1Ref = useRef(null);
  const vid2Ref = useRef(null);

  const handleVideo1End = useCallback(() => {
    setActiveClip(2);
    if (vid2Ref.current) {
      vid2Ref.current.currentTime = 0;
      vid2Ref.current.play();
    }
  }, []);

  const handleVideo2End = useCallback(() => {
    setActiveClip(1);
    if (vid1Ref.current) {
      vid1Ref.current.currentTime = 0;
      vid1Ref.current.play();
    }
  }, []);

  const isOwner = token && userRole === "owner";

  return (
    <>
      <video
        ref={vid1Ref}
        className={`app-bg-video ${activeClip === 1 ? "app-bg-video-active" : "app-bg-video-hidden"}`}
        src={appBgVideo}
        autoPlay
        muted
        playsInline
        onEnded={handleVideo1End}
      />
      <video
        ref={vid2Ref}
        className={`app-bg-video ${activeClip === 2 ? "app-bg-video-active" : "app-bg-video-hidden"}`}
        src={appBgVideo2}
        muted
        playsInline
        onEnded={handleVideo2End}
      />
      <div className="app-bg-overlay" />
      <div className="app-content">
        {token && <Navbar />}
        <Routes>
          {/* Public routes */}
          <Route path="/role-select" element={<PublicRoute><RoleSelect /></PublicRoute>} />
          <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />

          {/* Owner routes */}
          <Route path="/owner" element={<OwnerRoute><OwnerDashboard /></OwnerRoute>} />

          {/* Customer routes */}
          <Route path="/" element={<ProtectedRoute><Home /></ProtectedRoute>} />
          <Route path="/products" element={<ProtectedRoute><Products /></ProtectedRoute>} />
          <Route path="/cart" element={<ProtectedRoute><Cart /></ProtectedRoute>} />
          <Route path="/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
          <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
          <Route path="/compare" element={<ProtectedRoute><Compare /></ProtectedRoute>} />
        </Routes>
        {token && !isOwner && <AIChat />}
      </div>
    </>
  );
}

function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;