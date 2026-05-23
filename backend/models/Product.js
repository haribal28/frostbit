const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
    name: { type: String, required: true },
    description: { type: String, default: "" },
    price: { type: Number, required: true },
    category: { type: String, default: "classic" },
    image: { type: String, default: "" },
    emoji: { type: String, default: "🍦" },
    rating: { type: Number, default: 4.5 },
    reviews: { type: Number, default: 0 },
    badge: { type: String, default: null },
    gradient: { type: String, default: "linear-gradient(135deg, #ff6b9d, #c44bc4)" },
    available: { type: Boolean, default: true },
    ownerId: { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Product", productSchema);
