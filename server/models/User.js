const mongoose = require("mongoose");
module.exports = mongoose.model("User", new mongoose.Schema({ email: { type: String, unique: true }, password: String, rol: { type: String, default: "usuario" }, uso: String, presupuesto: Number }));
