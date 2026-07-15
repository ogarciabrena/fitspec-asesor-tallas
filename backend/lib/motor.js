"use strict";

// Resuelve la ubicación de motor/ tanto en el layout del repo
// (repo/motor junto a repo/backend) como dentro de la imagen Docker
// (/app/motor junto a /app/server.js). Ver Dockerfile.
const fs = require("fs");
const path = require("path");

const candidatos = [
  path.join(__dirname, "..", "motor"),
  path.join(__dirname, "..", "..", "motor"),
];

const motorDir = candidatos.find((dir) => fs.existsSync(dir));
if (!motorDir) {
  throw new Error("No se encontró el directorio motor/ (¿repo incompleto o imagen mal construida?)");
}

module.exports = {
  fitCalculator: require(path.join(motorDir, "fit_calculator.js")),
  recomendador: require(path.join(motorDir, "recomendador.js")),
};
