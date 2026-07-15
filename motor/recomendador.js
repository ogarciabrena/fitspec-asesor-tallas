"use strict";

/**
 * Motor de recomendación (Fase 1: cero costo, sin LLM).
 * Matching de estilo por keywords + filtro de talla/holgura + stock.
 * La interpretación de prompts ambiguos vía API de Claude está documentada
 * como Fase 2 en docs/ROADMAP.md y NO se implementa aquí.
 */

const { mejorTalla } = require("./fit_calculator");

// Stopwords en español (suficientes para prompts cortos de estilo).
const STOPWORDS = new Set([
  "algo", "para", "con", "que", "una", "uno", "unos", "unas", "de", "del",
  "la", "el", "los", "las", "y", "o", "u", "en", "un", "me", "mi", "mis",
  "muy", "busco", "quiero", "necesito", "tipo", "estilo", "se", "vea",
  "no", "tampoco", "pero", "por", "al", "lo", "a", "es", "sea", "este",
  "esta", "ir", "voy", "outfit", "ropa", "prenda", "prendas",
]);

// Sinónimos y palabras del prompt que mapean a tags canónicos del catálogo.
const SINONIMOS = {
  playa: ["playa", "verano"],
  playero: ["playa", "verano"],
  playera: ["playa"],
  verano: ["verano"],
  veraniego: ["verano"],
  calor: ["verano"],
  fresco: ["verano"],
  invierno: ["invierno"],
  frio: ["invierno"],
  abrigador: ["invierno"],
  aesthetic: ["aesthetic"],
  minimalista: ["aesthetic"],
  casual: ["casual"],
  diario: ["casual"],
  formal: ["formal"],
  elegante: ["formal"],
  vaquero: ["vaquero"],
  rancho: ["vaquero"],
  sombrero: ["vaquero", "sol"],
  sol: ["sol"],
  holgado: ["oversized"],
  oversize: ["oversized"],
  oversized: ["oversized"],
  amplio: ["oversized"],
  entallado: ["slim_fit"],
  pegado: ["slim_fit"],
  artesanal: ["artesanal"],
};

function normalizar(texto) {
  return String(texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // quita acentos
    .replace(/[^a-z0-9_ ]/g, " ");
}

// Palabras que niegan lo que sigue: "no pegado", "sin manga", "tampoco formal".
const NEGACIONES = new Set(["no", "sin", "tampoco", "ni"]);

/**
 * Extrae del prompt los tags canónicos buscados y los excluidos.
 * Negación simple por proximidad: un tag mencionado hasta 3 palabras después
 * de una negación se excluye en vez de buscarse ("que no se vea pegado").
 * La interpretación fina de prompts ambiguos queda para Fase 2 (LLM).
 */
function extraerTags(promptEstilo) {
  const tokens = normalizar(promptEstilo).split(/\s+/).filter(Boolean);

  const buscados = new Set();
  const excluidos = new Set();
  let negandoRestante = 0;

  for (const token of tokens) {
    if (NEGACIONES.has(token)) {
      negandoRestante = 3;
      continue;
    }
    const esUtil = token.length > 2 && !STOPWORDS.has(token);
    if (esUtil) {
      const destino = negandoRestante > 0 ? excluidos : buscados;
      for (const tag of SINONIMOS[token] || [token]) destino.add(tag);
    }
    if (negandoRestante > 0) negandoRestante--;
  }

  for (const tag of excluidos) buscados.delete(tag);
  return { buscados, excluidos };
}

/**
 * Puntaje de estilo en [0, 1]: proporción de tags buscados que la prenda cubre.
 */
function puntajeEstilo(tagsBuscados, prenda) {
  if (tagsBuscados.size === 0) return 0;
  const tagsPrenda = new Set((prenda.estilo_tags || []).map(normalizar));
  let coincidencias = 0;
  for (const tag of tagsBuscados) {
    if (tagsPrenda.has(tag)) coincidencias++;
  }
  return coincidencias / tagsBuscados.size;
}

// Tabla de reglas por particularidad corporal: tags que se penalizan y
// tags que se priorizan en el ranking. Texto plano, sin IA (ver docs/FITSPEC_SCHEMA.md).
const REGLAS_PARTICULARIDADES = {
  cintura_ancha: { penaliza: ["slim_fit"], prioriza: ["oversized", "regular_fit"] },
  cadera_amplia: { penaliza: ["slim_fit"], prioriza: ["corte_a", "regular_fit"] },
  hombros_caidos: { penaliza: ["hombro_marcado"], prioriza: ["raglan", "oversized"] },
  hombros_anchos: { penaliza: ["slim_fit"], prioriza: ["oversized", "regular_fit"] },
  torso_largo: { penaliza: ["crop"], prioriza: ["largo_extra"] },
  brazos_largos: { penaliza: [], prioriza: ["manga_extra", "oversized"] },
};

const AJUSTE_PARTICULARIDAD = 0.15; // cuánto suma/resta cada regla que aplica

function ajustePorParticularidades(perfilUsuario, prenda, razones) {
  const tagsPrenda = new Set((prenda.estilo_tags || []).map(normalizar));
  let ajuste = 0;
  for (const particularidad of perfilUsuario.particularidades || []) {
    const regla = REGLAS_PARTICULARIDADES[particularidad];
    if (!regla) continue;
    for (const tag of regla.penaliza) {
      if (tagsPrenda.has(tag)) {
        ajuste -= AJUSTE_PARTICULARIDAD;
        razones.push(`Penalizada por "${particularidad}": la prenda es ${tag}`);
      }
    }
    for (const tag of regla.prioriza) {
      if (tagsPrenda.has(tag)) {
        ajuste += AJUSTE_PARTICULARIDAD;
        razones.push(`Priorizada por "${particularidad}": la prenda es ${tag}`);
        break; // un bonus por particularidad basta
      }
    }
  }
  return ajuste;
}

const PESO_FIT = 0.55;
const PESO_ESTILO = 0.35;

/**
 * Recomienda prendas del inventario para un perfil de usuario y un prompt
 * de estilo. Devuelve un objeto conforme a schema/recomendacion.schema.json.
 *
 * Regla de filtrado: si al menos una prenda con talla viable coincide en
 * estilo, solo se devuelven las que coinciden; si ninguna coincide, se
 * devuelven todas las viables ordenadas por fit (mejor eso que pantalla vacía
 * en una boutique con catálogo chico).
 */
const PENALIZACION_TAG_EXCLUIDO = 0.2;

function recomendar(inventario, perfilUsuario, promptEstilo) {
  const prompt = promptEstilo || (perfilUsuario && perfilUsuario.prompt_estilo) || "";
  const { buscados: tagsBuscados, excluidos: tagsExcluidos } = extraerTags(prompt);

  const candidatas = [];
  for (const prenda of inventario) {
    const fit = mejorTalla(prenda, perfilUsuario);
    if (!fit) continue; // sin stock, no entra, o sin medida comparable

    const razones = [];
    const estilo = puntajeEstilo(tagsBuscados, prenda);
    if (estilo > 0) razones.push(`Coincide con tu estilo (${Math.round(estilo * 100)}% de los tags buscados)`);
    razones.push(`Talla ${fit.talla}: holgura ${fit.holgura_cm} cm (${fit.categoria})`);

    let penalizacionExcluidos = 0;
    const tagsPrenda = new Set((prenda.estilo_tags || []).map(normalizar));
    for (const tag of tagsExcluidos) {
      if (tagsPrenda.has(tag)) {
        penalizacionExcluidos -= PENALIZACION_TAG_EXCLUIDO;
        razones.push(`Penalizada: pediste evitar "${tag}"`);
      }
    }

    const ajuste = ajustePorParticularidades(perfilUsuario, prenda, razones);
    const score = Math.max(0, Math.min(1, PESO_FIT * fit.puntaje + PESO_ESTILO * estilo + ajuste + penalizacionExcluidos));

    candidatas.push({
      id_prenda: prenda.id_prenda,
      nombre: prenda.nombre,
      categoria: prenda.categoria,
      talla_recomendada: fit.talla,
      holgura_cm: fit.holgura_cm,
      categoria_holgura: fit.categoria,
      stock_talla: fit.stock_disponible,
      colores_disponibles: prenda.colores_disponibles || [],
      precio_mxn: prenda.precio_mxn,
      specs_tela: prenda.specs_tela || "",
      imagen_png_url: prenda.imagen_png_url || "",
      score: Number(score.toFixed(3)),
      coincide_estilo: estilo > 0,
      razones,
    });
  }

  const conEstilo = candidatas.filter((c) => c.coincide_estilo);
  const seleccion = tagsBuscados.size > 0 && conEstilo.length > 0 ? conEstilo : candidatas;
  seleccion.sort((a, b) => b.score - a.score);

  return {
    prompt_estilo: prompt,
    tags_detectados: [...tagsBuscados],
    tags_excluidos: [...tagsExcluidos],
    total_evaluadas: inventario.length,
    total_viables: candidatas.length,
    recomendaciones: seleccion,
  };
}

module.exports = {
  recomendar,
  extraerTags,
  puntajeEstilo,
  REGLAS_PARTICULARIDADES,
};
