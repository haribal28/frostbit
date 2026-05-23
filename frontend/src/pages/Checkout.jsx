import { useState, useRef } from "react";
import Tesseract from "tesseract.js";
import { useNavigate, Link } from "react-router-dom";
import { useApp } from "../context/AppContext";
import API from "../api";

function Checkout() {
  const { cart, cartTotal, clearCart, token, showToast, t } = useApp();
  const navigate = useNavigate();
  const [payment, setPayment] = useState("upi");
  const [address, setAddress] = useState("");
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const [orderId, setOrderId] = useState("");
  const [orderData, setOrderData] = useState(null);
  const [locating, setLocating] = useState(false);

  // Screenshot verification states
  const [screenshot, setScreenshot] = useState(null);
  const [screenshotPreview, setScreenshotPreview] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);
  const [verificationFailed, setVerificationFailed] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const fileInputRef = useRef(null);

  // Credit card fields
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [cardName, setCardName] = useState("");

  const delivery = cartTotal >= 200 ? 0 : 10;
  const tax = Math.round(cartTotal * 0.05);
  const total = cartTotal + delivery + tax;

  // Reverse geocode lat/lng to address string
  const reverseGeocode = async (latitude, longitude) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`,
        { headers: { "Accept-Language": "en" } }
      );
      const data = await res.json();
      if (data.display_name) return data.display_name;
    } catch {}
    return `Lat: ${latitude.toFixed(4)}, Lng: ${longitude.toFixed(4)}`;
  };

  // IP-based location fallback
  const getLocationByIP = async () => {
    try {
      const res = await fetch("https://ipapi.co/json/");
      const data = await res.json();
      if (data && data.city) {
        const parts = [
          data.org ? "" : "",
          data.city,
          data.region,
          data.postal,
          data.country_name,
        ].filter(Boolean);
        return parts.join(", ");
      }
    } catch {}
    return null;
  };

  // GPS Location Detection
  const getLocation = () => {
    setLocating(true);
    showToast("📍 Detecting your location...", "info");

    // If geolocation not supported at all, fall back to IP
    if (!navigator.geolocation) {
      getLocationByIP().then((addr) => {
        setLocating(false);
        if (addr) {
          setAddress(addr);
          showToast("📍 Location detected via network!", "success");
        } else {
          showToast("Could not detect location. Please enter manually.", "error");
        }
      });
      return;
    }

    const onSuccess = async (position) => {
      const { latitude, longitude } = position.coords;
      const addr = await reverseGeocode(latitude, longitude);
      setAddress(addr);
      showToast("📍 Location detected!", "success");
      setLocating(false);
    };

    const onError = async (error) => {
      if (error.code === 1) {
        // Permission denied — try IP fallback silently
        showToast("📍 GPS denied, trying network location...", "info");
        const addr = await getLocationByIP();
        setLocating(false);
        if (addr) {
          setAddress(addr);
          showToast("📍 Approximate location detected!", "success");
        } else {
          showToast("Location permission denied. Please enter address manually.", "error");
        }
      } else if (error.code === 2) {
        // Position unavailable — try IP fallback
        showToast("📍 GPS unavailable, trying network location...", "info");
        const addr = await getLocationByIP();
        setLocating(false);
        if (addr) {
          setAddress(addr);
          showToast("📍 Approximate location detected!", "success");
        } else {
          showToast("Location unavailable. Please enter address manually.", "error");
        }
      } else {
        // Timeout — retry with low accuracy then IP fallback
        showToast("📍 Retrying with lower accuracy...", "info");
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            const addr = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
            setAddress(addr);
            showToast("📍 Location detected!", "success");
            setLocating(false);
          },
          async () => {
            const addr = await getLocationByIP();
            setLocating(false);
            if (addr) {
              setAddress(addr);
              showToast("📍 Approximate location detected!", "success");
            } else {
              showToast("Could not detect location. Please enter manually.", "error");
            }
          },
          { enableHighAccuracy: false, timeout: 20000, maximumAge: 60000 }
        );
      }
    };

    navigator.geolocation.getCurrentPosition(onSuccess, onError, {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0,
    });
  };

  const paymentOptions = [
    { id: "upi", icon: "📱", name: "UPI (GPay)", desc: "Google Pay — Instant payment" },
    { id: "card", icon: "💳", name: "Credit / Debit Card", desc: "Visa, Mastercard, RuPay" },
    { id: "netbanking", icon: "🏦", name: "Net Banking", desc: "All major banks" },
    { id: "cod", icon: "💵", name: "Cash on Delivery", desc: "Pay when delivered" },
  ];

  const formatCardNumber = (val) => {
    const clean = val.replace(/\D/g, "").slice(0, 16);
    return clean.replace(/(.{4})/g, "$1 ").trim();
  };

  const formatExpiry = (val) => {
    const clean = val.replace(/\D/g, "").slice(0, 4);
    if (clean.length >= 3) return clean.slice(0, 2) + "/" + clean.slice(2);
    return clean;
  };

  const validatePayment = () => {
    if (payment === "card") {
      if (cardNumber.replace(/\s/g, "").length < 16) {
        showToast("Please enter a valid 16-digit card number", "error");
        return false;
      }
      if (cardExpiry.length < 5) {
        showToast("Please enter a valid expiry date (MM/YY)", "error");
        return false;
      }
      if (cardCvv.length < 3) {
        showToast("Please enter a valid CVV", "error");
        return false;
      }
      if (!cardName.trim()) {
        showToast("Please enter the cardholder name", "error");
        return false;
      }
    }
    return true;
  };

  // Handle screenshot file selection
  const handleScreenshotUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast("Please upload an image file (PNG, JPG, etc.)", "error");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      showToast("File too large. Max 10MB allowed.", "error");
      return;
    }

    setScreenshot(file);
    setVerified(false);
    setVerificationFailed(false);
    setOcrProgress(0);

    // Create preview
    const reader = new FileReader();
    reader.onload = (ev) => setScreenshotPreview(ev.target.result);
    reader.readAsDataURL(file);
  };

  // Verify screenshot using OCR
  const verifyScreenshot = async () => {
    if (!screenshot) {
      showToast("Please upload a screenshot first", "error");
      return;
    }

    setVerifying(true);
    setVerificationFailed(false);
    setOcrProgress(0);
    showToast("🔍 Scanning payment screenshot...", "info");

    try {
      const result = await Tesseract.recognize(screenshot, "eng", {
        logger: (m) => {
          if (m.status === "recognizing text") {
            setOcrProgress(Math.round(m.progress * 100));
          }
        },
      });

      const extractedText = result.data.text.toLowerCase();
      const nameFound = extractedText.includes("hariharan");

      if (nameFound) {
        setVerified(true);
        setVerificationFailed(false);
        showToast("✅ Payment verified! Name 'Hariharan' found in screenshot.", "success");
      } else {
        setVerified(false);
        setVerificationFailed(true);
        showToast("❌ Verification failed. Name 'Hariharan' not found in screenshot.", "error");
      }
    } catch (err) {
      console.error("OCR Error:", err);
      setVerified(false);
      setVerificationFailed(true);
      showToast("OCR scan failed. Please try again with a clearer image.", "error");
    }

    setVerifying(false);
  };

  // Remove uploaded screenshot
  const removeScreenshot = () => {
    setScreenshot(null);
    setScreenshotPreview(null);
    setVerified(false);
    setVerificationFailed(false);
    setOcrProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Check if pay button should be enabled
  const isPayDisabled = processing || (payment === "upi" && !verified);

  const placeOrder = async () => {
    if (!token) { showToast(t("loginFirst"), "error"); navigate("/login"); return; }
    if (!address.trim()) { showToast(t("enterAddress"), "error"); return; }
    if (!validatePayment()) return;

    setProcessing(true);
    try {
      const res = await API.post("/api/checkout", {
        items: cart.map(i => ({ name: i.name, price: i.price, quantity: i.quantity, emoji: i.emoji })),
        total, paymentMethod: payment, address
      });
      setOrderId(res.data.orderId);
      setOrderData({
        orderId: res.data.orderId,
        items: cart.map(i => ({ ...i })),
        total,
        delivery,
        tax,
        subtotal: cartTotal,
        paymentMethod: payment,
        address,
        date: new Date().toISOString(),
      });
      clearCart();
      setSuccess(true);
      showToast(t("orderConfirmed") + " 🎉", "success");
    } catch (err) {
      const msg = err?.response?.data?.error || "Checkout failed. Try again.";
      showToast(msg, "error");
    }
    setProcessing(false);
  };

  if (cart.length === 0 && !success) {
    return (
      <div className="section">
        <div className="empty-state">
          <div className="empty-state-icon">🛒</div>
          <h2>{t("nothingCheckout")}</h2>
          <p>{t("addIceCreamFirst")}</p>
          <Link to="/products"><button className="btn btn-primary">{t("browseMenu")}</button></Link>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="section">
        <div className="success-container">
          <div className="success-icon">🎉</div>
          <h1>{t("orderConfirmed")}</h1>
          <p>Order <strong>#{orderId?.slice(-8)}</strong></p>
          <p style={{ color: "var(--accent-cyan)", marginBottom: 32 }}>{t("estimatedDelivery")}</p>
          <div style={{ display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap" }}>
            <Link to="/orders"><button className="btn btn-primary">📦 {t("viewOrders")}</button></Link>
            {orderData && (
              <button className="btn btn-secondary" onClick={() => downloadReceipt(orderData)}>
                📄 Download Receipt
              </button>
            )}
            <Link to="/products"><button className="btn btn-secondary">{t("orderMore")}</button></Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="section">
      <h1 className="section-title">{t("checkout")}</h1>
      <p className="section-subtitle">{t("completeOrder")}</p>

      <div className="checkout-grid">
        <div className="animate-in">
          <h3 style={{ marginBottom: 16, fontWeight: 700 }}>{t("deliveryAddress")}</h3>
          <div className="address-section">
            <textarea className="form-input" rows={3} placeholder={t("enterAddress")}
              value={address} onChange={e => setAddress(e.target.value)}
              style={{ resize: "vertical", marginBottom: 12 }} />
            <button
              className="btn btn-secondary location-btn"
              onClick={getLocation}
              disabled={locating}
              type="button"
            >
              {locating ? (
                <><span className="location-spinner"></span> Detecting...</>
              ) : (
                <>📍 Use My Location</>
              )}
            </button>
          </div>

          <h3 style={{ marginBottom: 16, fontWeight: 700 }}>{t("paymentMethod")}</h3>
          <div className="payment-methods">
            {paymentOptions.map(opt => (
              <div key={opt.id}
                className={`payment-method ${payment === opt.id ? "selected" : ""}`}
                onClick={() => setPayment(opt.id)}>
                <span className="payment-method-icon">{opt.icon}</span>
                <div className="payment-method-info"><h4>{opt.name}</h4><p>{opt.desc}</p></div>
                {payment === opt.id && <span style={{ marginLeft: "auto", color: "var(--accent-purple)", fontSize: "1.2rem" }}>✓</span>}
              </div>
            ))}
          </div>

          {/* UPI Section - Show GPay Number */}
          {payment === "upi" && (
            <div className="payment-detail-section animate-in">
              <div className="upi-info-card">
                <div className="upi-gpay-header">
                  <span className="upi-gpay-logo">G</span>
                  <div>
                    <h4>Google Pay (GPay)</h4>
                    <p>Send payment to the number below</p>
                  </div>
                </div>
                <div className="upi-number-display">
                  <span className="upi-number">8344432551</span>
                  <button className="btn btn-sm btn-secondary" onClick={() => {
                    navigator.clipboard.writeText("8344432551");
                    showToast("GPay number copied!", "success");
                  }}>📋 Copy</button>
                </div>
                <p className="upi-note">
                  💡 Open GPay → Send to "8344432551" → Pay ₹{total} → Upload screenshot below → Verify → Pay
                </p>
              </div>

              {/* Screenshot Upload Section */}
              <div className="screenshot-upload-section">
                <div className="screenshot-header">
                  <span className="screenshot-header-icon">📸</span>
                  <div>
                    <h4>Upload Payment Screenshot</h4>
                    <p>Upload your GPay payment screenshot to verify the transaction</p>
                  </div>
                </div>

                {!screenshotPreview ? (
                  <div
                    className="screenshot-dropzone"
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add("dragover"); }}
                    onDragLeave={(e) => { e.preventDefault(); e.currentTarget.classList.remove("dragover"); }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.currentTarget.classList.remove("dragover");
                      const file = e.dataTransfer.files[0];
                      if (file) {
                        const fakeEvent = { target: { files: [file] } };
                        handleScreenshotUpload(fakeEvent);
                      }
                    }}
                  >
                    <div className="dropzone-icon">📤</div>
                    <p className="dropzone-text">Click or drag & drop your screenshot here</p>
                    <p className="dropzone-hint">PNG, JPG, JPEG — Max 10MB</p>
                  </div>
                ) : (
                  <div className="screenshot-preview-container">
                    <div className="screenshot-preview-wrapper">
                      <img src={screenshotPreview} alt="Payment screenshot" className="screenshot-preview-img" />
                      <button className="screenshot-remove-btn" onClick={removeScreenshot} title="Remove screenshot">✕</button>
                    </div>

                    {/* Verification Status */}
                    {!verified && !verificationFailed && !verifying && (
                      <button className="btn btn-verify" onClick={verifyScreenshot}>
                        🔍 Verify Screenshot
                      </button>
                    )}

                    {verifying && (
                      <div className="verification-progress">
                        <div className="verification-progress-bar">
                          <div className="verification-progress-fill" style={{ width: `${ocrProgress}%` }}></div>
                        </div>
                        <p className="verification-progress-text">
                          <span className="verify-spinner"></span>
                          Scanning screenshot... {ocrProgress}%
                        </p>
                      </div>
                    )}

                    {verified && (
                      <div className="verification-result verification-success">
                        <span className="verification-icon">✅</span>
                        <div>q
                          <h4>Payment Verified!</h4>
                          <p>Name "Hariharan" found in screenshot. You can proceed to pay.</p>
                        </div>
                      </div>
                    )}

                    {verificationFailed && (
                      <div className="verification-result verification-failed">
                        <span className="verification-icon">❌</span>
                        <div>
                          <h4>Verification Failed</h4>
                          <p>Name "Hariharan" not found. Please upload the correct screenshot.</p>
                          <button className="btn btn-sm btn-secondary" style={{ marginTop: 8 }} onClick={removeScreenshot}>
                            🔄 Upload Again
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleScreenshotUpload}
                  style={{ display: "none" }}
                />
              </div>
            </div>
          )}

          {/* Credit/Debit Card Form */}
          {payment === "card" && (
            <div className="payment-detail-section animate-in">
              <div className="card-form">
                <div className="card-form-header">
                  <span>💳</span>
                  <h4>Enter Card Details</h4>
                </div>
                <div className="form-group">
                  <label>Cardholder Name</label>
                  <input className="form-input" placeholder="John Doe"
                    value={cardName} onChange={e => setCardName(e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Card Number</label>
                  <input className="form-input" placeholder="1234 5678 9012 3456"
                    value={cardNumber} maxLength={19}
                    onChange={e => setCardNumber(formatCardNumber(e.target.value))} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div className="form-group">
                    <label>Expiry Date</label>
                    <input className="form-input" placeholder="MM/YY"
                      value={cardExpiry} maxLength={5}
                      onChange={e => setCardExpiry(formatExpiry(e.target.value))} />
                  </div>
                  <div className="form-group">
                    <label>CVV</label>
                    <input className="form-input" type="password" placeholder="•••"
                      value={cardCvv} maxLength={4}
                      onChange={e => setCardCvv(e.target.value.replace(/\D/g, "").slice(0, 4))} />
                  </div>
                </div>
                <div className="card-brands">
                  <span className="card-brand">VISA</span>
                  <span className="card-brand">Mastercard</span>
                  <span className="card-brand">RuPay</span>
                </div>
              </div>
            </div>
          )}

          {/* Net Banking */}
          {payment === "netbanking" && (
            <div className="payment-detail-section animate-in">
              <div className="netbanking-info">
                <p>🏦 You will be redirected to your bank's secure payment page after clicking "Pay".</p>
                <div className="bank-logos">
                  <span className="bank-chip">SBI</span>
                  <span className="bank-chip">HDFC</span>
                  <span className="bank-chip">ICICI</span>
                  <span className="bank-chip">Axis</span>
                  <span className="bank-chip">Kotak</span>
                </div>
              </div>
            </div>
          )}

          {/* COD */}
          {payment === "cod" && (
            <div className="payment-detail-section animate-in">
              <div className="cod-info">
                <p>💵 Pay ₹{total} in cash when your ice cream is delivered!</p>
                <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: 8 }}>
                  Please keep exact change ready for a smooth delivery experience.
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="cart-summary glass animate-in-delay-2">
          <h2>{t("orderSummary")}</h2>
          {cart.map(item => (
            <div key={item.id} className="cart-summary-row">
              <span>{item.emoji} {item.name} × {item.quantity}</span>
              <span>₹{item.price * item.quantity}</span>
            </div>
          ))}
          <div className="cart-summary-row"><span>{t("delivery")}</span><span>{delivery === 0 ? t("free") : `₹${delivery}`}</span></div>
          <div className="cart-summary-row"><span>{t("taxes")}</span><span>₹{tax}</span></div>
          <div className="cart-summary-total"><span>{t("total")}</span><span>₹{total}</span></div>
          <button className="btn btn-primary" style={{ width: "100%", marginTop: 8 }}
            onClick={placeOrder} disabled={isPayDisabled}>
            {processing ? t("processing") : `💳 ${t("pay", { amount: total })}`}
          </button>
          {payment === "upi" && !verified && (
            <p style={{ fontSize: "0.75rem", color: "var(--accent-pink)", textAlign: "center", marginTop: 8 }}>
              ⚠️ Upload & verify payment screenshot to enable Pay button
            </p>
          )}
          <p style={{ fontSize: "0.75rem", color: "var(--text-secondary)", textAlign: "center", marginTop: 12 }}>
            🔒 Secured with 256-bit SSL encryption
          </p>
        </div>
      </div>
    </div>
  );
}

// Generate and download receipt as a text file
function downloadReceipt(orderData) {
  const lines = [
    "═══════════════════════════════════════════",
    "          🍦 FROSTBITE ICE CREAM           ",
    "              ORDER RECEIPT                 ",
    "═══════════════════════════════════════════",
    "",
    `Order ID    : #${orderData.orderId?.slice(-8) || "N/A"}`,
    `Date        : ${new Date(orderData.date).toLocaleString("en-IN")}`,
    `Payment     : ${orderData.paymentMethod?.toUpperCase()}`,
    `Address     : ${orderData.address}`,
    "",
    "───────────────────────────────────────────",
    "  ITEMS                                    ",
    "───────────────────────────────────────────",
    "",
  ];

  orderData.items.forEach((item) => {
    lines.push(`  ${item.emoji || "🍦"} ${item.name}`);
    lines.push(`     Qty: ${item.quantity}  ×  ₹${item.price}  =  ₹${item.price * item.quantity}`);
    lines.push("");
  });

  lines.push("───────────────────────────────────────────");
  lines.push(`  Subtotal          :  ₹${orderData.subtotal}`);
  lines.push(`  Delivery          :  ${orderData.delivery === 0 ? "FREE" : "₹" + orderData.delivery}`);
  lines.push(`  Tax (5% GST)      :  ₹${orderData.tax}`);
  lines.push("───────────────────────────────────────────");
  lines.push(`  TOTAL             :  ₹${orderData.total}`);
  lines.push("═══════════════════════════════════════════");
  lines.push("");
  lines.push("  Thank you for choosing FrostBite! 🍨");
  lines.push("  Enjoy your ice cream!");
  lines.push("");
  lines.push("═══════════════════════════════════════════");

  const text = lines.join("\n");
  const blob = new Blob([text], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `FrostBite_Receipt_${orderData.orderId?.slice(-8) || "order"}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default Checkout;
