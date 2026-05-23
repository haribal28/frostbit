import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import icecreamImages from "../assets/icecreamImages";

const BACKEND = import.meta.env.VITE_API_URL || "http://localhost:5000";

// Detailed info for each ice cream
const productDetails = {
  "Belgian Dark Chocolate": {
    longDesc: "Indulge in the richness of authentic 72% Belgian dark chocolate, carefully sourced from the finest cocoa plantations. Each scoop is infused with premium cocoa nibs that deliver an intense, bittersweet flavor with a velvety smooth finish. The deep, complex chocolate notes linger on your palate, making this a true connoisseur's delight.",
    ingredients: "Belgian cocoa, cream, sugar, cocoa nibs, vanilla extract",
    servingSize: "120ml per scoop",
    allergens: "Milk, Soy",
    calories: "210 kcal",
    origin: "Belgium",
  },
  "Madagascar Vanilla": {
    longDesc: "Experience the world's finest vanilla, hand-harvested from the lush orchid vines of Madagascar. This silky smooth ice cream is made with real vanilla bean pods, giving it those beautiful dark specks and an incredibly aromatic, warm flavor. Pure, classic, and absolutely irresistible.",
    ingredients: "Madagascar vanilla beans, fresh cream, whole milk, cane sugar",
    servingSize: "120ml per scoop",
    allergens: "Milk",
    calories: "180 kcal",
    origin: "Madagascar",
  },
  "Strawberry Fields": {
    longDesc: "A burst of summer in every bite! Made with hand-picked, sun-ripened strawberries blended into our luxurious cream base. The natural sweetness of fresh berries shines through, creating a refreshingly fruity experience with tiny strawberry pieces for that perfect texture.",
    ingredients: "Fresh strawberries, cream, sugar, natural strawberry extract",
    servingSize: "120ml per scoop",
    allergens: "Milk",
    calories: "170 kcal",
    origin: "India",
  },
  "Alphonso Mango": {
    longDesc: "Crafted with the king of mangoes — the legendary Alphonso from the Konkan coast of India. This tropical masterpiece captures the intense, sweet aroma and golden richness of perfectly ripened Alphonso mangoes. Every spoonful is a celebration of India's finest fruit, blended into creamy perfection.",
    ingredients: "Alphonso mango pulp, cream, sugar, milk solids, cardamom",
    servingSize: "120ml per scoop",
    allergens: "Milk",
    calories: "190 kcal",
    origin: "Konkan, India",
  },
  "Butterscotch Crunch": {
    longDesc: "A nostalgic classic reimagined with premium ingredients. Golden butterscotch sauce is swirled through rich vanilla cream, studded with caramelized crunch bits that deliver a satisfying snap with every bite. The buttery, toasty sweetness makes this an all-time favorite across generations.",
    ingredients: "Butterscotch sauce, cream, sugar, caramelized sugar bits, butter, salt",
    servingSize: "120ml per scoop",
    allergens: "Milk, Nuts",
    calories: "220 kcal",
    origin: "India",
  },
  "Royal Pistachio": {
    longDesc: "A regal creation featuring premium Sicilian pistachios, slow-roasted to unlock their deep, nutty essence. The naturally vibrant green hue comes entirely from real pistachios — no artificial colors. Finished with chunks of roasted pistachio pieces, this is our chef's proudest creation.",
    ingredients: "Sicilian pistachios, cream, sugar, milk, roasted pistachio pieces",
    servingSize: "120ml per scoop",
    allergens: "Milk, Tree Nuts",
    calories: "240 kcal",
    origin: "Sicily, Italy",
  },
  "Black Currant Swirl": {
    longDesc: "A sophisticated blend of tangy blackcurrants woven through a creamy vanilla base. The vibrant berry ribbon creates a beautiful swirl pattern and delivers bursts of fruity tartness that perfectly balance the sweetness. A refreshing choice for those who love bold, berry-forward flavors.",
    ingredients: "Blackcurrant puree, cream, sugar, berry ribbon, natural flavors",
    servingSize: "120ml per scoop",
    allergens: "Milk",
    calories: "175 kcal",
    origin: "India",
  },
  "Cookies & Cream": {
    longDesc: "Generous chunks of real chocolate cookies are folded into our signature vanilla cream base, creating a delightful contrast of crunchy and creamy textures. Every scoop is loaded with cookie pieces — because we believe more is more when it comes to cookies.",
    ingredients: "Chocolate cookies, vanilla cream, sugar, cocoa, milk",
    servingSize: "120ml per scoop",
    allergens: "Milk, Wheat, Soy",
    calories: "230 kcal",
    origin: "India",
  },
  "Salted Caramel": {
    longDesc: "Where sweet meets savory in the most magical way. Ribbons of house-made salted caramel sauce are artfully swirled through our buttery caramel ice cream base. A pinch of fleur de sel sea salt elevates the flavors to create a perfectly balanced, utterly addictive treat that's currently our fastest-growing favorite.",
    ingredients: "Caramel sauce, sea salt, cream, sugar, butter, vanilla",
    servingSize: "120ml per scoop",
    allergens: "Milk",
    calories: "215 kcal",
    origin: "France / India",
  },
  "Tender Coconut": {
    longDesc: "Inspired by the beloved street-side tender coconut, this refreshing creation captures the delicate, naturally sweet flavor of fresh coconut water and tender coconut meat. Light, clean, and incredibly refreshing — it's like a tropical vacation in every scoop.",
    ingredients: "Fresh tender coconut water, coconut meat, cream, sugar, coconut extract",
    servingSize: "120ml per scoop",
    allergens: "Milk, Coconut",
    calories: "165 kcal",
    origin: "Kerala, India",
  },
  "Rose Kulfi": {
    longDesc: "A tribute to India's rich culinary heritage. This traditional kulfi is slow-cooked in the authentic style, infused with precious Kashmiri rose essence and saffron strands. Dense, creamy, and aromatic — each bite tells a story of centuries-old craftsmanship passed down through generations.",
    ingredients: "Reduced milk, Kashmiri rose essence, saffron, sugar, cardamom, pistachios",
    servingSize: "120ml per scoop",
    allergens: "Milk, Tree Nuts",
    calories: "200 kcal",
    origin: "Kashmir, India",
  },
  "Paan Delight": {
    longDesc: "A truly unique flavor inspired by the iconic Indian paan. We've masterfully blended the refreshing betel leaf essence with sweet gulkand (rose petal jam) and aromatic fennel seeds. This one-of-a-kind creation is a conversation starter and a palate refresher like no other.",
    ingredients: "Betel leaf extract, gulkand, fennel seeds, cream, sugar, cardamom",
    servingSize: "120ml per scoop",
    allergens: "Milk",
    calories: "185 kcal",
    origin: "India",
  },
};

function ProductDetail({ product, onClose }) {
  const { addToCart, t, cartCount } = useApp();
  const navigate = useNavigate();
  const [added, setAdded] = useState(false);
  const [quantity, setQuantity] = useState(1);
  if (!product) return null;

  // Owner-uploaded image takes priority, then local asset, then emoji
  const image = product.image
    ? (product.image.startsWith("http") ? product.image : BACKEND + product.image)
    : icecreamImages[product.name];
  const details = productDetails[product.name] || {};

  const handleAddToCart = () => {
    for (let i = 0; i < quantity; i++) {
      addToCart(product);
    }
    setAdded(true);
  };

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div className="pd-overlay" onClick={handleOverlayClick}>
      <div className="pd-modal">
        {/* Close Button */}
        <button className="pd-close" onClick={onClose}>✕</button>

        {/* Image Section */}
        <div className="pd-image-section" style={{ background: product.gradient }}>
          {image ? (
            <img
              src={image}
              alt={product.name}
              className="pd-image"
              onError={(e) => { e.target.style.display = "none"; e.target.nextSibling.style.display = "block"; }}
            />
          ) : null}
          <span className="pd-emoji" style={{ display: image ? "none" : "block" }}>{product.emoji}</span>
          {product.badge && <span className="pd-badge">{product.badge}</span>}
        </div>

        {/* Content Section */}
        <div className="pd-content">
          <div className="pd-header">
            <div>
              <h2 className="pd-title">{product.name}</h2>
              <span className="pd-category">{product.category}</span>
            </div>
            <div className="pd-price-tag">₹{product.price}</div>
          </div>

          <div className="pd-rating-row">
            <span className="pd-stars">
              {"★".repeat(Math.floor(product.rating))}
              {product.rating % 1 !== 0 && "½"}
            </span>
            <span className="pd-rating-text">
              {product.rating} · {product.reviews} {t("reviews")}
            </span>
          </div>

          <p className="pd-description">
            {details.longDesc || product.description}
          </p>

          {/* Info Grid */}
          {details.ingredients && (
            <div className="pd-info-grid">
              <div className="pd-info-card">
                <span className="pd-info-icon">🧪</span>
                <div>
                  <h4>Ingredients</h4>
                  <p>{details.ingredients}</p>
                </div>
              </div>
              <div className="pd-info-card">
                <span className="pd-info-icon">📏</span>
                <div>
                  <h4>Serving Size</h4>
                  <p>{details.servingSize}</p>
                </div>
              </div>
              <div className="pd-info-card">
                <span className="pd-info-icon">⚠️</span>
                <div>
                  <h4>Allergens</h4>
                  <p>{details.allergens}</p>
                </div>
              </div>
              <div className="pd-info-card">
                <span className="pd-info-icon">🔥</span>
                <div>
                  <h4>Calories</h4>
                  <p>{details.calories}</p>
                </div>
              </div>
              <div className="pd-info-card">
                <span className="pd-info-icon">🌍</span>
                <div>
                  <h4>Origin</h4>
                  <p>{details.origin}</p>
                </div>
              </div>
            </div>
          )}

          {/* Add to Cart / Continue Shopping */}
          {!added ? (
            <div className="pd-action-area">
              <div className="pd-qty-selector">
                <button className="qty-btn" onClick={() => setQuantity(q => Math.max(1, q - 1))}>−</button>
                <span className="pd-qty-value">{quantity}</span>
                <button className="qty-btn" onClick={() => setQuantity(q => q + 1)}>+</button>
              </div>
              <button className="btn btn-primary pd-add-btn" onClick={handleAddToCart}>
                🛒 {t("addToCart")} · ₹{product.price * quantity}
              </button>
            </div>
          ) : (
            <div className="pd-added-prompt">
              <div className="pd-added-check">✅</div>
              <p className="pd-added-text">Added to your cart! ({cartCount} items total)</p>
              <p className="pd-added-question">Are you finished shopping?</p>
              <div className="pd-added-actions">
                <button className="btn btn-secondary" onClick={() => { setAdded(false); setQuantity(1); onClose(); }}>
                  🍦 Continue Shopping
                </button>
                <button className="btn btn-primary pd-finish-btn" onClick={() => { onClose(); navigate("/cart"); }}>
                  ✓ Finish & Go to Cart
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ProductDetail;
