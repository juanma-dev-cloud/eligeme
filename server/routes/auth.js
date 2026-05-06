const r = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const auth = require("../middleware/authMiddleware");
const U = require("../usuariosArchivo");
r.post("/registro", async (req, res) => { try { const { email, password } = req.body || {}; if (!email || !password) return res.status(400).json({ error: "faltan datos" }); await U.crear({ email: String(email).trim(), password: await bcrypt.hash(password, 10) }); res.json({ ok: true }); } catch (e) { if (String(e.code) === "11000") return res.status(400).json({ error: "ya existe" }); res.status(500).json({ error: "error" }); } });
r.post("/login", async (req, res) => { const { email, password } = req.body || {}; const u = await U.unoPorEmail(email); if (!u || !(await bcrypt.compare(password, u.password))) return res.status(401).json({ error: "mal" }); const admin = u.rol === "admin"; const token = jwt.sign({ id: String(u._id), adm: admin }, process.env.JWT_SECRET, { expiresIn: "7d" }); res.json({ token, admin, email: u.email }); });
r.get("/me", auth, async (req, res) => { const u = await U.unoPorId(req.userId); if (!u) return res.status(404).json({ error: "no user" }); res.json({ email: u.email, admin: u.rol === "admin", rol: u.rol || "usuario" }); });
module.exports = r;
