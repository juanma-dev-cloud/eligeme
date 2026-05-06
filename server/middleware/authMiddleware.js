const jwt = require("jsonwebtoken");
module.exports = (req, res, next) => {
  const h = req.headers.authorization;
  if (!h || !h.startsWith("Bearer ")) return res.status(401).json({ error: "sin token" });
  try {
    const d = jwt.verify(h.slice(7), process.env.JWT_SECRET);
    req.userId = d.id;
    req.userEmail = d.email || "";
    next();
  } catch {
    res.status(401).json({ error: "token malo" });
  }
};
