require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const auth = require("./routes/auth");
const products = require("./routes/products");
const comparativa = require("./routes/comparativa");
const admin = require("./routes/admin");

globalThis.USU_ARCHIVO = process.env.USU_ARCHIVO === "1";

const app = express();
app.use(cors());
app.use(express.json());
app.use("/api/auth", auth);
app.use("/api/comparativa", comparativa);
app.use("/api/admin", admin);
app.use("/api", products);

const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/eligeme";
const port = Number(process.env.PORT) || 4000;
const optsMongo = { serverSelectionTimeoutMS: 4000, connectTimeoutMS: 4000 };

async function main() {
  if (!globalThis.USU_ARCHIVO) {
    try {
      await mongoose.connect(uri, optsMongo);
      console.log("Mongo OK → usuarios en la base.");
    } catch (e) {
      console.error("Mongo OFF:", e.message);
      globalThis.USU_ARCHIVO = true;
      console.log("Usuarios en server/data/usuarios.json (sin Mongo).");
    }
  } else {
    console.log("Usuarios solo en archivo (USU_ARCHIVO=1).");
  }

  app.listen(port, () =>
    console.log("API "+port+(globalThis.USU_ARCHIVO?" sin Mongo (usuarios en archivo)":"")+" | client: npm run dev")
  );
}

main();
