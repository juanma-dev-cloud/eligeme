const r = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const auth = require("../middleware/authMiddleware");
const U = require("../usuariosArchivo");

r.post("/registro", async (req, res) => {
  try {
    const { email, password, nombre, apellidos, telefono } = req.body || {};
    if (!email || !password || !nombre || !apellidos) return res.status(400).json({ error: "faltan datos" });
    await U.crear({
      email: String(email).trim(),
      password: await bcrypt.hash(password, 10),
      nombre: String(nombre).trim(),
      apellidos: String(apellidos).trim(),
      telefono: String(telefono || "").trim(),
    });
    res.json({ ok: true });
  } catch (e) {
    if (String(e.code) === "11000") return res.status(400).json({ error: "ya existe" });
    res.status(500).json({ error: "error" });
  }
});

r.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  const u = await U.unoPorEmail(email);
  if (!u || !(await bcrypt.compare(password, u.password))) return res.status(401).json({ error: "mal" });
  const admin = u.rol === "admin";
  const token = jwt.sign({ id: String(u._id), email: String(u.email || "").trim().toLowerCase(), adm: admin }, process.env.JWT_SECRET, { expiresIn: "7d" });
  res.json({ token, admin, email: u.email, nombre: u.nombre || "", apellidos: u.apellidos || "" });
});

r.get("/me", auth, async (req, res) => {
  let u = await U.unoPorId(req.userId);
  const qEmail = String(req.query?.email || "").trim().toLowerCase();
  if (!u && req.userEmail) u = await U.unoPorEmail(req.userEmail);
  if (!u && qEmail) u = await U.unoPorEmail(qEmail);
  if (!u) return res.status(404).json({ error: "no user" });
  res.json({
    email: u.email,
    nombre: u.nombre || "",
    apellidos: u.apellidos || "",
    telefono: u.telefono || "",
    admin: u.rol === "admin",
    rol: u.rol || "usuario",
  });
});

async function guardarMiPerfil(req, res) {
  try {
    const { nombre, apellidos, telefono, password, email } = req.body || {};
    const patch = { nombre, apellidos, telefono };
    const bodyEmail = String(email || "").trim().toLowerCase();
    if (password) patch.password = await bcrypt.hash(password, 10);
    let u = await U.actualizarPerfil(req.userId, patch);
    if (!u && req.userEmail) u = await U.actualizarPerfilPorEmail(req.userEmail, patch);
    if (!u && bodyEmail) u = await U.actualizarPerfilPorEmail(bodyEmail, patch);
    if (!u) return res.status(404).json({ error: "no user" });
    res.json({ ok: true, user: u });
  } catch {
    res.status(500).json({ error: "error" });
  }
}
r.put("/me", auth, guardarMiPerfil);
r.patch("/me", auth, guardarMiPerfil);
r.post("/me/editar", auth, guardarMiPerfil);

module.exports = r;
