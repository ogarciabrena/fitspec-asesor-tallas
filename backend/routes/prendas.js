"use strict";

const fs = require("fs");
const path = require("path");
const express = require("express");

const router = express.Router();
const INVENTARIO_PATH = path.join(__dirname, "..", "data", "inventario.json");

// Se lee en cada request a propósito: el inventario es un JSON plano editable
// a mano (o regenerado desde Google Sheets en Fase 1) y así los cambios se
// reflejan sin reiniciar el contenedor. Con catálogos de boutique (<100
// prendas) el costo es despreciable.
function leerInventario() {
  return JSON.parse(fs.readFileSync(INVENTARIO_PATH, "utf8"));
}

router.get("/", (req, res) => {
  try {
    res.json(leerInventario());
  } catch (err) {
    console.error("Error leyendo inventario:", err.message);
    res.status(500).json({ error: "No se pudo leer el inventario" });
  }
});

router.get("/:id", (req, res) => {
  try {
    const prenda = leerInventario().find((p) => p.id_prenda === req.params.id);
    if (!prenda) return res.status(404).json({ error: "Prenda no encontrada" });
    res.json(prenda);
  } catch (err) {
    console.error("Error leyendo inventario:", err.message);
    res.status(500).json({ error: "No se pudo leer el inventario" });
  }
});

module.exports = router;
module.exports.leerInventario = leerInventario;
