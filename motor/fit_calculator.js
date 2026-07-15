"use strict";

/**
 * Motor de cálculo de holgura (fit). Sin dependencias externas.
 * Todas las medidas en centímetros.
 *
 * Los umbrales por categoría y las tolerancias por elasticidad están
 * documentados y justificados en docs/FITSPEC_SCHEMA.md.
 */

// Umbrales de holgura (cm) por categoría de prenda:
// holgura < ajustado  -> "ajustado"
// holgura <= regular  -> "regular"
// holgura > regular   -> "holgado"
const UMBRALES = {
  superior_torso: { ajustado: 2, regular: 8 },
  inferior: { ajustado: 1, regular: 5 },
  cabeza: { ajustado: 0.5, regular: 2 },
  calzado: { ajustado: 0.5, regular: 1.5 },
};

// Medida principal de la prenda y del cuerpo contra la que se evalúa
// cada categoría.
const MEDIDA_PRINCIPAL = {
  superior_torso: { prenda: "pecho_contorno_cm", cuerpo: "pecho_contorno" },
  inferior: { prenda: "cintura_cm", cuerpo: "cintura_contorno" },
  cabeza: { prenda: "circunferencia_cabeza_cm", cuerpo: "circunferencia_cabeza" },
  calzado: { prenda: "largo_plantilla_cm", cuerpo: "largo_pie" },
};

// Holgura negativa máxima tolerable según elasticidad del textil:
// por debajo de esto la prenda simplemente no entra.
const TOLERANCIA_ELASTICIDAD = {
  baja: -1,
  media: -3,
  alta: -6,
};

function umbralesDe(categoriaPrenda) {
  return UMBRALES[categoriaPrenda] || UMBRALES.superior_torso;
}

function calcularHolgura(medidaPrenda, medidaCuerpo, categoriaPrenda = "superior_torso") {
  const u = umbralesDe(categoriaPrenda);
  const holgura = medidaPrenda - medidaCuerpo;
  let categoria;
  if (holgura < u.ajustado) categoria = "ajustado";
  else if (holgura <= u.regular) categoria = "regular";
  else categoria = "holgado";
  return { holgura_cm: Number(holgura.toFixed(1)), categoria };
}

/**
 * Evalúa todas las tallas de una prenda contra el perfil del usuario.
 * Devuelve { S: { holgura_cm, categoria }, M: {...}, ... }
 */
function evaluarTalla(prenda, perfilUsuario) {
  const mapa = MEDIDA_PRINCIPAL[prenda.categoria] || MEDIDA_PRINCIPAL.superior_torso;
  const medidaCuerpo = perfilUsuario && perfilUsuario.medidas_cm
    ? perfilUsuario.medidas_cm[mapa.cuerpo]
    : undefined;
  const resultados = {};
  if (typeof medidaCuerpo !== "number") return resultados;

  for (const [talla, medidas] of Object.entries(prenda.tallas || {})) {
    const medidaPrenda = medidas[mapa.prenda];
    if (typeof medidaPrenda !== "number") continue;
    resultados[talla] = calcularHolgura(medidaPrenda, medidaCuerpo, prenda.categoria);
  }
  return resultados;
}

/**
 * Holgura "ideal" según la preferencia de ajuste del usuario, usada como
 * objetivo para puntuar cada talla (más cerca del objetivo = mejor puntaje).
 */
function objetivoHolgura(categoriaPrenda, preferencia) {
  const u = umbralesDe(categoriaPrenda);
  if (preferencia === "ajustado") return u.ajustado - 1;
  if (preferencia === "holgado") return u.regular + 3;
  return (u.ajustado + u.regular) / 2; // regular: centro del rango
}

/**
 * Elige la mejor talla de una prenda para un usuario, considerando:
 * - stock disponible por talla
 * - tolerancia negativa según elasticidad del textil
 * - cercanía de la holgura a la preferencia de ajuste del usuario
 *
 * Devuelve { talla, holgura_cm, categoria, puntaje } o null si ninguna
 * talla es viable (sin stock, sin medida comparable o no entra).
 */
function mejorTalla(prenda, perfilUsuario) {
  const evaluaciones = evaluarTalla(prenda, perfilUsuario);
  const preferencia = (perfilUsuario && perfilUsuario.preferencia_ajuste) || "regular";
  const tolerancia = TOLERANCIA_ELASTICIDAD[prenda.elasticidad_textil] ?? TOLERANCIA_ELASTICIDAD.baja;
  const objetivo = objetivoHolgura(prenda.categoria, preferencia);

  let mejor = null;
  for (const [talla, resultado] of Object.entries(evaluaciones)) {
    const stock = (prenda.stock && prenda.stock[talla]) || 0;
    if (stock <= 0) continue;
    if (resultado.holgura_cm < tolerancia) continue; // no entra

    // Puntaje en (0, 1]: 1 cuando la holgura coincide con el objetivo.
    const puntaje = 1 / (1 + Math.abs(resultado.holgura_cm - objetivo));
    if (!mejor || puntaje > mejor.puntaje) {
      mejor = { talla, ...resultado, puntaje: Number(puntaje.toFixed(3)), stock_disponible: stock };
    }
  }
  return mejor;
}

module.exports = {
  UMBRALES,
  MEDIDA_PRINCIPAL,
  TOLERANCIA_ELASTICIDAD,
  calcularHolgura,
  evaluarTalla,
  objetivoHolgura,
  mejorTalla,
};
