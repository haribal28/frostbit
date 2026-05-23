const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    name: String,
    email: { type: String, unique: true },
    password: String,
    role: { type: String, enum: ["user", "owner"], default: "user" },
    googleId: { type: String, default: null },
    avatar: { type: String, default: null },
});

module.exports = mongoose.model("User", userSchema);