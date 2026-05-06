const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const archivo = path.join(__dirname, "data", "usuarios.json");
function leer() { try { return JSON.parse(fs.readFileSync(archivo, "utf8")); } catch { return []; } }
function guardar(a) { fs.mkdirSync(path.dirname(archivo), { recursive: true }); fs.writeFileSync(archivo, JSON.stringify(a, null, 2)); }
async function unoPorEmail(email) {
  const e = String(email || "").trim().toLowerCase();
  return leer().find((x) => String(x.email || "").trim().toLowerCase() === e) || null;
}
async function unoPorId(id) { return leer().find((x) => String(x._id) === String(id)) || null; }
async function crear({ email, password, rol = "usuario", nombre = "", apellidos = "", telefono = "" }) { const a = leer(); if (a.some((x) => x.email === email)) { const e = new Error("dup"); e.code = "11000"; throw e; } const u = { _id: crypto.randomUUID(), email, password, rol, nombre, apellidos, telefono }; a.push(u); guardar(a); return u; }
function todosPub() { return leer().map(({ password, ...r }) => r); }
async function borrar(id) { guardar(leer().filter((x) => String(x._id) !== String(id))); }
async function ponerAdmin(id, p) { const a = leer(), i = a.findIndex((x) => String(x._id) === String(id)); if (i < 0) return null; if (p.email != null) a[i].email = p.email; if (p.password) a[i].password = p.password; if (p.rol) a[i].rol = p.rol; if (p.uso != null) a[i].uso = p.uso; if (p.presupuesto != null) a[i].presupuesto = Number(p.presupuesto); guardar(a); const { password: _, ...pub } = a[i]; return pub; }
async function actualizarPerfil(id, p) {
  const a = leer(), i = a.findIndex((x) => String(x._id) === String(id));
  if (i < 0) return null;
  if (p.nombre != null) a[i].nombre = String(p.nombre).trim();
  if (p.apellidos != null) a[i].apellidos = String(p.apellidos).trim();
  if (p.telefono != null) a[i].telefono = String(p.telefono).trim();
  if (p.password) a[i].password = p.password;
  guardar(a);
  const { password: _, ...pub } = a[i];
  return pub;
}
async function actualizarPerfilPorEmail(email, p) {
  const e = String(email || "").trim().toLowerCase();
  const a = leer(), i = a.findIndex((x) => String(x.email || "").trim().toLowerCase() === e);
  if (i < 0) return null;
  if (p.nombre != null) a[i].nombre = String(p.nombre).trim();
  if (p.apellidos != null) a[i].apellidos = String(p.apellidos).trim();
  if (p.telefono != null) a[i].telefono = String(p.telefono).trim();
  if (p.password) a[i].password = p.password;
  guardar(a);
  const { password: _, ...pub } = a[i];
  return pub;
}
module.exports = { unoPorEmail, unoPorId, crear, todosPub, borrar, ponerAdmin, actualizarPerfil, actualizarPerfilPorEmail };
