import { createContext, useContext, useState, useCallback } from "react";
import translations from "../i18n/translations";

const AppContext = createContext();

export function AppProvider({ children }) {
  const [token, setTokenState] = useState(localStorage.getItem("token"));
  const [userName, setUserName] = useState(localStorage.getItem("userName") || "");
  const [userRole, setUserRoleState] = useState(localStorage.getItem("userRole") || "user");
  const [lang, setLangState] = useState(localStorage.getItem("lang") || "en");
  const [cart, setCart] = useState(() => {
    try { return JSON.parse(localStorage.getItem("cart")) || []; } catch { return []; }
  });
  const [compareList, setCompareList] = useState([]);
  const [toasts, setToasts] = useState([]);

  const saveCart = (items) => { setCart(items); localStorage.setItem("cart", JSON.stringify(items)); };

  const setToken = (t, name, role) => {
    if (t) {
      localStorage.setItem("token", t);
      localStorage.setItem("userName", name || "");
      localStorage.setItem("userRole", role || "user");
    } else {
      localStorage.removeItem("token");
      localStorage.removeItem("userName");
      localStorage.removeItem("userRole");
    }
    setTokenState(t);
    setUserName(name || "");
    setUserRoleState(role || "user");
  };

  const setLang = (l) => { setLangState(l); localStorage.setItem("lang", l); };

  // Translation helper
  const t = useCallback((key, vars) => {
    let str = translations[lang]?.[key] || translations.en[key] || key;
    if (vars) Object.entries(vars).forEach(([k, v]) => { str = str.replace(`{${k}}`, v); });
    return str;
  }, [lang]);

  const addToCart = (product) => {
    const existing = cart.find(i => i.id === product.id);
    if (existing) {
      saveCart(cart.map(i => i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i));
    } else {
      saveCart([...cart, { ...product, quantity: 1 }]);
    }
    showToast(t("addedToCart", { name: product.name }), "success");
  };

  const removeFromCart = (id) => { saveCart(cart.filter(i => i.id !== id)); };
  const updateQuantity = (id, qty) => {
    if (qty <= 0) { removeFromCart(id); return; }
    saveCart(cart.map(i => i.id === id ? { ...i, quantity: qty } : i));
  };
  const clearCart = () => { saveCart([]); };

  const toggleCompare = (product) => {
    if (compareList.find(p => p.id === product.id)) {
      setCompareList(compareList.filter(p => p.id !== product.id));
    } else if (compareList.length < 4) {
      setCompareList([...compareList, product]);
    }
  };
  const clearCompare = () => setCompareList([]);

  const cartTotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  const showToast = useCallback((message, type = "info") => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3500);
  }, []);

  return (
    <AppContext.Provider value={{
      token, userName, userRole, setToken, cart, addToCart, removeFromCart,
      updateQuantity, clearCart, cartTotal, cartCount, toasts, showToast,
      lang, setLang, t,
      compareList, toggleCompare, clearCompare
    }}>
      {children}
      {toasts.length > 0 && (
        <div className="toast-container">
          {toasts.map(t => (
            <div key={t.id} className={`toast toast-${t.type}`}>
              {t.type === "success" ? "✅" : t.type === "error" ? "❌" : "ℹ️"} {t.message}
            </div>
          ))}
        </div>
      )}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
