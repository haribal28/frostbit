const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
    userId: String,
    userName: { type: String, default: "Customer" },
    userEmail: { type: String, default: "" },
    items: [{
        name: String,
        price: Number,
        quantity: Number,
        emoji: String,
        image: String
    }],
    total: Number,
    paymentMethod: { type: String, default: "cod" },
    paymentStatus: { type: String, default: "pending" },
    address: { type: String, default: "" },
    status: { type: String, enum: ["pending", "confirmed", "preparing", "out_for_delivery", "delivered", "rejected"], default: "pending" },
    date: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Order", orderSchema);