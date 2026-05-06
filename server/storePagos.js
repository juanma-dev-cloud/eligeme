const fs = require("fs");
const path = require("path");
const dir = path.join(__dirname, "data");
const sFile = path.join(dir, "solicitudesPago.json");
const cFile = path.join(dir, "creditosComparativa.json");
function le(f, d) { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return d; } }
function wr(f, x) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(f, JSON.stringify(x, null, 2)); }
module.exports = { euros: 2.99, readSol: () => le(sFile, []), writeSol: (a) => wr(sFile, a), readCre: () => le(cFile, {}), writeCre: (a) => wr(cFile, a), confirmar(id) { const s = le(sFile, []), r = s.find((x) => x.id === id); if (!r || r.estado !== "pendiente") return false; r.estado = "ok"; r.confirmadoEn = Date.now(); wr(sFile, s); const c = le(cFile, {}); c[r.userId] = (Number(c[r.userId]) || 0) + 1; wr(cFile, c); return true; } };
