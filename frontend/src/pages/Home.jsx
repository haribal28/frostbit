import { useState, useEffect } from "react";
import Hero from "../components/Hero";
import ProductCard from "../components/ProductCard";
import ProductDetail from "../components/ProductDetail";
import { useApp } from "../context/AppContext";
import API from "../api";

function Home() {
  const { t } = useApp();
  const [featured, setFeatured] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);

  useEffect(() => {
    API.get("/api/products").then(res => {
      setFeatured(res.data.filter(p => p.rating >= 4.8).slice(0, 4));
    }).catch(() => {});
  }, []);

  return (
    <div>
      <Hero />
      <section className="section">
        <h2 className="section-title">{t("topRatedPicks")}</h2>
        <p className="section-subtitle">{t("customFavorites")}</p>
        <div className="products-grid">
          {featured.map((p, i) => (
            <div key={p.id} style={{ animationDelay: `${i * 0.1}s` }}>
              <ProductCard product={p} onSelect={setSelectedProduct} />
            </div>
          ))}
        </div>
      </section>

      {/* Product Detail Modal */}
      {selectedProduct && (
        <ProductDetail product={selectedProduct} onClose={() => setSelectedProduct(null)} />
      )}
    </div>
  );
}

export default Home;