const mongoose = require("mongoose");
module.exports = mongoose.model("Product", new mongoose.Schema({ nombre: String, specs: String, precio: Number, categoria: String, imagen: String, tipo: String }));
