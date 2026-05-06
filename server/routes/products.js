const r = require("express").Router();
const mongoose = require("mongoose");
const Product = require("../models/Product");
const User = require("../models/User");
const auth = require("../middleware/authMiddleware");
r.get("/productos", async (_, res) => {
  try {
    if (mongoose.connection.readyState !== 1) return res.json([]);
    res.json(await Product.find());
  } catch {
    res.json([]);
  }
});
r.post("/productos", auth, async (req, res) => {
  await Product.create({ ...req.body, origenApi: req.body.origenApi || "local" });
  res.json({ ok: true });
});
r.get("/recomendar", auth, async (req, res) => {
  const u = await User.findById(req.userId);
  const list = await Product.find();
  const max = u.presupuesto || 999999;
  const scored = list
    .filter((p) => p.precio <= max)
    .map((p) => ({ p, s: p.precio > 0 ? (u.presupuesto || max) / p.precio : 1 }))
    .sort((a, b) => b.s - a.s)
    .slice(0, 10)
    .map((x) => x.p);
  res.json({ items: scored, nota: "regla simple; luego IA o API externa" });
});
module.exports = r;
