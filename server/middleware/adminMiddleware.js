const U = require("../usuariosArchivo");
module.exports = async (req, res, next) => {
  const u = await U.unoPorId(req.userId);
  if (u && u.rol === "admin") return next();
  res.status(403).json({ error: "no eres admin" });
};
