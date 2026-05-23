const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const path = require("path");
const fs = require("fs");
const { OAuth2Client } = require("google-auth-library");

const User = require("./models/User");
const Cart = require("./models/Cart");
const Order = require("./models/Order");
const Product = require("./models/Product");

const app = express();
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";
app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Serve uploaded images
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);
app.use("/uploads", express.static(uploadsDir));

// MongoDB
mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/frostbite")
    .then(() => console.log("DB Connected"))
    .catch(err => console.log(err));

// ===== PRODUCTS DATA (fallback for when no owner products exist) =====
const defaultProducts = [
    { id: 1, name: "Belgian Dark Chocolate", description: "Rich 72% dark Belgian chocolate with premium cocoa nibs", price: 249, category: "premium", rating: 4.9, reviews: 234, emoji: "🍫", gradient: "linear-gradient(135deg, #3d2212, #6b3a2a)", badge: "Bestseller" },
    { id: 2, name: "Madagascar Vanilla", description: "Silky smooth vanilla from real Madagascar beans", price: 199, category: "classic", rating: 4.7, reviews: 189, emoji: "🍦", gradient: "linear-gradient(135deg, #f5e6ca, #d4a574)", badge: null },
    { id: 3, name: "Strawberry Fields", description: "Fresh strawberries hand-picked and blended with cream", price: 219, category: "fruity", rating: 4.8, reviews: 156, emoji: "🍓", gradient: "linear-gradient(135deg, #ff6b81, #ee5a6f)", badge: "Popular" },
    { id: 4, name: "Alphonso Mango", description: "Tropical Indian Alphonso mangoes in creamy base", price: 229, category: "fruity", rating: 4.6, reviews: 142, emoji: "🥭", gradient: "linear-gradient(135deg, #ff9f43, #ee8a35)", badge: "Seasonal" },
    { id: 5, name: "Butterscotch Crunch", description: "Classic butterscotch with caramelized crunch bits", price: 189, category: "classic", rating: 4.5, reviews: 198, emoji: "🍯", gradient: "linear-gradient(135deg, #d4a348, #c49338)", badge: null },
    { id: 6, name: "Royal Pistachio", description: "Premium Sicilian pistachios with roasted nut pieces", price: 279, category: "premium", rating: 4.9, reviews: 267, emoji: "🌰", gradient: "linear-gradient(135deg, #6ab04c, #5a9a3c)", badge: "Chef's Choice" },
    { id: 7, name: "Black Currant Swirl", description: "Tangy blackcurrant with berry ribbon swirl", price: 209, category: "fruity", rating: 4.4, reviews: 123, emoji: "🫐", gradient: "linear-gradient(135deg, #6c5ce7, #5b4cc7)", badge: null },
    { id: 8, name: "Cookies & Cream", description: "Vanilla cream loaded with chocolate cookie chunks", price: 219, category: "classic", rating: 4.8, reviews: 245, emoji: "🍪", gradient: "linear-gradient(135deg, #636e72, #535e62)", badge: "Popular" },
    { id: 9, name: "Salted Caramel", description: "Sea salt meets sweet caramel in perfect harmony", price: 259, category: "premium", rating: 4.8, reviews: 213, emoji: "🧂", gradient: "linear-gradient(135deg, #e17055, #d16045)", badge: "Trending" },
    { id: 10, name: "Tender Coconut", description: "Fresh tender coconut water frozen to perfection", price: 199, category: "classic", rating: 4.3, reviews: 98, emoji: "🥥", gradient: "linear-gradient(135deg, #b2bec3, #a0acb0)", badge: null },
    { id: 11, name: "Rose Kulfi", description: "Traditional Indian kulfi with Kashmiri rose essence", price: 189, category: "special", rating: 4.7, reviews: 176, emoji: "🌹", gradient: "linear-gradient(135deg, #fd79a8, #ed6998)", badge: "Traditional" },
    { id: 12, name: "Paan Delight", description: "Unique betel leaf flavor with gulkand and fennel", price: 209, category: "special", rating: 4.2, reviews: 89, emoji: "🍃", gradient: "linear-gradient(135deg, #00b894, #00a884)", badge: "Unique" }
];

// ===== AUTH MIDDLEWARE =====
const verifyToken = (req, res, next) => {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(403).json({ error: "Access Denied" });
    try {
        const verified = jwt.verify(token, JWT_SECRET);
        req.user = verified;
        next();
    } catch (error) {
        res.status(401).json({ error: "Invalid Token" });
    }
};

const verifyOwner = (req, res, next) => {
    if (req.user.role !== "owner") return res.status(403).json({ error: "Owner access only" });
    next();
};

// ===== AUTH ROUTES =====
app.post("/register", async (req, res) => {
    try {
        const { name, email, password, role } = req.body;
        const existingUser = await User.findOne({ email });
        if (existingUser) return res.status(400).json({ error: "User already exists" });
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = new User({ name, email, password: hashedPassword, role: role || "user" });
        await user.save();
        res.status(201).json({ message: "User Registered Successfully" });
    } catch (error) {
        res.status(500).json({ error: "Server error" });
    }
});

app.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        if (!user) return res.status(404).json({ error: "User not found" });
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(401).json({ error: "Wrong password" });
        const token = jwt.sign({ id: user._id, name: user.name, email: user.email, role: user.role }, JWT_SECRET);
        res.json({ message: "Login Success", token, user: { name: user.name, email: user.email, role: user.role } });
    } catch (error) {
        res.status(500).json({ error: "Server error" });
    }
});

// ===== GOOGLE OAuth =====
app.post("/auth/google", async (req, res) => {
    try {
        const { email, name, picture, googleId, role } = req.body;
        if (!email || !googleId) return res.status(400).json({ error: "Invalid Google data" });

        // Find or create user
        let user = await User.findOne({ email });
        if (!user) {
            // Auto-register new Google user
            const randomPassword = await bcrypt.hash(googleId + "frostbite_google_secret", 10);
            user = new User({ name, email, password: randomPassword, role: role || "user", googleId, avatar: picture });
            await user.save();
        } else {
            // If the user already exists, check if their role matches the requested role
            if (role && user.role !== role) {
                return res.status(403).json({ error: `Account exists as ${user.role}. Please use the correct portal.` });
            }
            if (!user.googleId) {
                // Link Google to existing account
                user.googleId = googleId;
                if (!user.avatar) user.avatar = picture;
                await user.save();
            }
        }

        const token = jwt.sign(
            { id: user._id, name: user.name, email: user.email, role: user.role },
            JWT_SECRET
        );
        res.json({ message: "Google Login Success", token, user: { name: user.name, email: user.email, role: user.role, avatar: picture } });
    } catch (err) {
        console.error("Google auth error:", err);
        res.status(500).json({ error: "Google authentication failed. Please try again." });
    }
});


app.get("/profile", verifyToken, async (req, res) => {
    const user = await User.findById(req.user.id).select("-password");
    res.json(user);
});

// ===== PRODUCTS ROUTES =====
// Get all products (owner's + defaults)
app.get("/api/products", async (req, res) => {
    try {
        const ownerProducts = await Product.find({ available: true }).sort({ createdAt: -1 });
        // Convert owner products to match frontend format
        const formatted = ownerProducts.map((p, i) => ({
            id: p._id,
            _id: p._id,
            name: p.name,
            description: p.description,
            price: p.price,
            category: p.category,
            rating: p.rating,
            reviews: p.reviews,
            emoji: p.emoji,
            gradient: p.gradient,
            badge: p.badge,
            image: p.image,
            available: p.available,
            isOwnerProduct: true
        }));
        // Combine owner products with defaults
        const allProducts = [...formatted, ...defaultProducts];
        res.json(allProducts);
    } catch (err) {
        res.json(defaultProducts);
    }
});

app.get("/api/products/:id", async (req, res) => {
    // Try owner product first
    try {
        const ownerProd = await Product.findById(req.params.id);
        if (ownerProd) return res.json(ownerProd);
    } catch (e) { /* not a valid ObjectId, try default */ }
    const product = defaultProducts.find(p => p.id === parseInt(req.params.id));
    if (!product) return res.status(404).json({ error: "Product not found" });
    res.json(product);
});

// ===== OWNER PRODUCT MANAGEMENT =====
app.post("/api/owner/products", verifyToken, verifyOwner, async (req, res) => {
    try {
        const { name, description, price, category, image, emoji, badge, gradient } = req.body;
        
        let imagePath = "";
        if (image && image.startsWith("data:image")) {
            // Save base64 image
            const matches = image.match(/^data:image\/([a-zA-Z]+);base64,(.+)$/);
            if (matches) {
                const ext = matches[1];
                const data = matches[2];
                const filename = `product_${Date.now()}.${ext}`;
                fs.writeFileSync(path.join(uploadsDir, filename), data, "base64");
                imagePath = `/uploads/${filename}`;
            }
        }

        const product = new Product({
            name,
            description: description || "",
            price: Number(price),
            category: category || "classic",
            image: imagePath,
            emoji: emoji || "🍦",
            badge: badge || null,
            gradient: gradient || "linear-gradient(135deg, #ff6b9d, #c44bc4)",
            ownerId: req.user.id
        });
        await product.save();
        res.status(201).json({ message: "Product added successfully!", product });
    } catch (error) {
        console.error("Add product error:", error);
        res.status(500).json({ error: "Failed to add product" });
    }
});

app.get("/api/owner/products", verifyToken, verifyOwner, async (req, res) => {
    try {
        const products = await Product.find().sort({ createdAt: -1 });
        res.json(products);
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch products" });
    }
});

app.delete("/api/owner/products/:id", verifyToken, verifyOwner, async (req, res) => {
    try {
        await Product.findByIdAndDelete(req.params.id);
        res.json({ message: "Product deleted" });
    } catch (error) {
        res.status(500).json({ error: "Failed to delete product" });
    }
});

app.put("/api/owner/products/:id", verifyToken, verifyOwner, async (req, res) => {
    try {
        const updates = { ...req.body };
        
        if (updates.image && updates.image.startsWith("data:image")) {
            const matches = updates.image.match(/^data:image\/([a-zA-Z]+);base64,(.+)$/);
            if (matches) {
                const ext = matches[1];
                const data = matches[2];
                const filename = `product_${Date.now()}.${ext}`;
                fs.writeFileSync(path.join(uploadsDir, filename), data, "base64");
                updates.image = `/uploads/${filename}`;
            }
        }
        
        const product = await Product.findByIdAndUpdate(
            req.params.id,
            updates,
            { new: true }
        );
        res.json({ message: "Product updated", product });
    } catch (error) {
        res.status(500).json({ error: "Failed to update product" });
    }
});

// ===== OWNER ORDER MANAGEMENT =====
app.get("/api/owner/orders", verifyToken, verifyOwner, async (req, res) => {
    try {
        const orders = await Order.find().sort({ date: -1 });
        res.json(orders);
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch orders" });
    }
});

app.put("/api/owner/orders/:id/status", verifyToken, verifyOwner, async (req, res) => {
    try {
        const { status } = req.body;
        const validStatuses = ["pending", "confirmed", "preparing", "out_for_delivery", "delivered", "rejected"];
        if (!validStatuses.includes(status)) return res.status(400).json({ error: "Invalid status" });
        
        const order = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true });
        if (!order) return res.status(404).json({ error: "Order not found" });
        res.json({ message: "Order status updated", order });
    } catch (error) {
        res.status(500).json({ error: "Failed to update order" });
    }
});

// ===== OWNER DASHBOARD STATS =====
app.get("/api/owner/stats", verifyToken, verifyOwner, async (req, res) => {
    try {
        const totalOrders = await Order.countDocuments();
        const pendingOrders = await Order.countDocuments({ status: "pending" });
        const activeOrders = await Order.countDocuments({ status: { $in: ["confirmed", "preparing", "out_for_delivery"] } });
        const deliveredOrders = await Order.countDocuments({ status: "delivered" });
        const totalProducts = await Product.countDocuments();
        
        const allOrders = await Order.find();
        const totalRevenue = allOrders.reduce((sum, o) => sum + (o.total || 0), 0);
        
        res.json({
            totalOrders,
            pendingOrders,
            activeOrders,
            deliveredOrders,
            totalProducts,
            totalRevenue
        });
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch stats" });
    }
});

// ===== CART ROUTES =====
app.post("/cart/add", verifyToken, async (req, res) => {
    const { productId, name, price, quantity, emoji } = req.body;
    const userId = req.user.id;
    let cart = await Cart.findOne({ userId });
    if (!cart) {
        cart = new Cart({ userId, items: [{ productId, name, price, quantity: quantity || 1, emoji }] });
    } else {
        const existingItem = cart.items.find(i => i.name === name);
        if (existingItem) {
            existingItem.quantity += (quantity || 1);
        } else {
            cart.items.push({ productId, name, price, quantity: quantity || 1, emoji });
        }
    }
    await cart.save();
    res.json({ message: "Item added to cart", cart });
});

app.get("/cart", verifyToken, async (req, res) => {
    const cart = await Cart.findOne({ userId: req.user.id });
    res.json(cart || { items: [] });
});

app.post("/cart/remove", verifyToken, async (req, res) => {
    const { name } = req.body;
    let cart = await Cart.findOne({ userId: req.user.id });
    if (!cart) return res.json({ items: [] });
    cart.items = cart.items.filter(item => item.name !== name);
    await cart.save();
    res.json({ message: "Item removed", cart });
});

app.post("/cart/update", verifyToken, async (req, res) => {
    const { name, quantity } = req.body;
    let cart = await Cart.findOne({ userId: req.user.id });
    if (!cart) return res.status(404).json({ error: "Cart not found" });
    const item = cart.items.find(i => i.name === name);
    if (item) {
        if (quantity <= 0) {
            cart.items = cart.items.filter(i => i.name !== name);
        } else {
            item.quantity = quantity;
        }
    }
    await cart.save();
    res.json({ message: "Cart updated", cart });
});

app.post("/cart/clear", verifyToken, async (req, res) => {
    let cart = await Cart.findOne({ userId: req.user.id });
    if (cart) {
        cart.items = [];
        await cart.save();
    }
    res.json({ message: "Cart cleared" });
});

// ===== CHECKOUT / ORDER ROUTES =====
app.post("/api/checkout", verifyToken, async (req, res) => {
    try {
        const { items, total, paymentMethod, address } = req.body;
        if (!items || items.length === 0) return res.status(400).json({ error: "No items to checkout" });

        const order = new Order({
            userId: req.user.id,
            userName: req.user.name || "Customer",
            userEmail: req.user.email || "",
            items,
            total,
            paymentMethod: paymentMethod || "cod",
            address: address || "Default Address",
            status: "pending",
            paymentStatus: paymentMethod === "cod" ? "pending" : "paid"
        });
        await order.save();

        // Clear cart
        let cart = await Cart.findOne({ userId: req.user.id });
        if (cart) { cart.items = []; await cart.save(); }

        res.json({ message: "Order placed successfully!", orderId: order._id, order });
    } catch (error) {
        console.error("Checkout error:", error);
        res.status(500).json({ error: "Checkout failed: " + error.message });
    }
});

app.get("/orders", verifyToken, async (req, res) => {
    const orders = await Order.find({ userId: req.user.id }).sort({ date: -1 });
    res.json(orders);
});

// ===== AI ROUTES =====
app.post("/api/ai/recommend", verifyToken, async (req, res) => {
    const { cartItems } = req.body;
    const orders = await Order.find({ userId: req.user.id });

    const purchasedNames = new Set();
    orders.forEach(o => o.items.forEach(i => purchasedNames.add(i.name)));
    if (cartItems) cartItems.forEach(i => purchasedNames.add(i.name));

    const products = defaultProducts;
    const hasFruity = [...purchasedNames].some(n => ["Strawberry Fields", "Alphonso Mango", "Black Currant Swirl"].includes(n));
    const hasPremium = [...purchasedNames].some(n => ["Belgian Dark Chocolate", "Royal Pistachio", "Salted Caramel"].includes(n));
    const hasClassic = [...purchasedNames].some(n => ["Madagascar Vanilla", "Butterscotch Crunch", "Cookies & Cream"].includes(n));

    let recommended = [];
    if (hasPremium) recommended = products.filter(p => p.category === "premium" && !purchasedNames.has(p.name));
    else if (hasFruity) recommended = products.filter(p => p.category === "fruity" && !purchasedNames.has(p.name));
    else if (hasClassic) recommended = products.filter(p => p.category === "classic" && !purchasedNames.has(p.name));

    if (recommended.length === 0) recommended = products.filter(p => p.rating >= 4.7 && !purchasedNames.has(p.name));
    if (recommended.length === 0) recommended = products.filter(p => p.badge === "Bestseller" || p.badge === "Popular");

    res.json({ recommendations: recommended.slice(0, 4) });
});

app.post("/api/ai/chat", (req, res) => {
    const { message } = req.body;
    const msg = message.toLowerCase();
    let reply = "";

    if (msg.match(/hi|hello|hey|hola/)) {
        reply = "Hey there! 🍦 I'm FrostBot, your ice cream assistant! Ask me about flavors, recommendations, delivery, or anything else!";
    } else if (msg.match(/recommend|suggest|what should/)) {
        reply = "I'd recommend our Royal Pistachio (⭐4.9) — it's our highest rated! For chocolate lovers, try Belgian Dark Chocolate. For something unique, go for Paan Delight! 🌟";
    } else if (msg.match(/popular|best sell|trending/)) {
        reply = "Our top sellers are: 1) Belgian Dark Chocolate 🍫 2) Royal Pistachio 🌰 3) Cookies & Cream 🍪. All rated 4.8+ stars! ⭐";
    } else if (msg.match(/deliver|shipping|time|fast/)) {
        reply = "We deliver in 30 minutes or less! 🚀 Free delivery on orders above ₹500. Track your order in real-time from the Orders page.";
    } else if (msg.match(/price|cost|cheap|expensive|budget/)) {
        reply = "Our prices range from ₹189 to ₹279. Best value: Butterscotch Crunch at ₹189. Premium pick: Royal Pistachio at ₹279. 💰";
    } else if (msg.match(/vegan|dairy.free|lactose|diet/)) {
        reply = "Our Mango Sorbet and Tender Coconut options are lighter choices! For specific dietary needs, we recommend checking ingredients on each product page. 🌱";
    } else if (msg.match(/pay|payment|upi|card|cod/)) {
        reply = "We accept UPI, Credit/Debit Cards, Net Banking, and Cash on Delivery. All online payments are secure and encrypted! 💳";
    } else if (msg.match(/order|track|status/)) {
        reply = "Check your order status on the Orders page! Orders go through: Pending → Confirmed → Preparing → Out for Delivery → Delivered. 📦";
    } else if (msg.match(/allergy|allergen|nut|gluten/)) {
        reply = "Royal Pistachio contains nuts. Cookies & Cream contains gluten. Please check individual product descriptions for allergen info. Stay safe! ⚠️";
    } else if (msg.match(/flavor|flavour|variety|menu/)) {
        reply = "We have 12 flavors across 4 categories: Premium (Chocolate, Pistachio, Caramel), Classic (Vanilla, Butterscotch, Cookies), Fruity (Strawberry, Mango, Currant), and Special (Rose Kulfi, Paan)! 🎨";
    } else if (msg.match(/discount|offer|coupon|deal/)) {
        reply = "Free delivery on orders above ₹500! 🎉 Keep an eye on our seasonal specials — Alphonso Mango is a limited edition summer favorite!";
    } else if (msg.match(/thank|thanks|bye|goodbye/)) {
        reply = "You're welcome! 😊 Enjoy your ice cream! Come back anytime you need help. Have a sweet day! 🍨";
    } else {
        reply = "I can help you with: 🍦 Flavor recommendations, 📦 Delivery info, 💳 Payment options, 🔍 Product details, and more! Just ask away!";
    }

    res.json({ reply });
});

// Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
