"use strict";

const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/prendas", require("./routes/prendas"));
app.use("/api/recomendar", require("./routes/recomendar"));

app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "JSON inválido en el body" });
  }
  console.error(err);
  res.status(500).json({ error: "Error interno" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`FitSpec API escuchando en puerto ${PORT}`));
