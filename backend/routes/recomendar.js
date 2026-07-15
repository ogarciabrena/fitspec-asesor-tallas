"use strict";

const express = require("express");
const { recomendador } = require("../lib/motor");
const { leerInventario } = require("./prendas");

const router = express.Router();

router.post("/", (req, res) => {
  const { perfil_usuario, prompt_estilo } = req.body || {};

  if (!perfil_usuario || typeof perfil_usuario !== "object") {
    return res.status(400).json({ error: "Falta perfil_usuario en el body" });
  }
  if (!perfil_usuario.medidas_cm || typeof perfil_usuario.medidas_cm !== "object") {
    return res.status(400).json({ error: "perfil_usuario.medidas_cm es obligatorio" });
  }

  // Invariante de privacidad: este endpoint solo acepta medidas derivadas,
  // nunca imágenes. Rechaza payloads que intenten colar una foto.
  for (const campo of ["foto", "foto_base64", "imagen", "imagen_base64"]) {
    if (campo in perfil_usuario) {
      return res.status(400).json({
        error: "Este servicio no acepta fotos: procesa la imagen en el dispositivo y envía solo medidas_cm",
      });
    }
  }

  try {
    const inventario = leerInventario();
    const resultado = recomendador.recomendar(inventario, perfil_usuario, prompt_estilo);
    res.json(resultado);
  } catch (err) {
    console.error("Error al recomendar:", err);
    res.status(500).json({ error: "No se pudo generar la recomendación" });
  }
});

module.exports = router;
