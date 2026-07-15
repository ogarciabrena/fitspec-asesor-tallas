// mcp-server/server.js — STUB, Fase 2. NO implementar hasta validar Fase 2
// del roadmap (ver docs/ROADMAP.md).
//
// Objetivo cuando llegue el momento: exponer el motor como herramienta MCP
// consultable desde Claude u otros agentes, mismo patrón que el Loyverse MCP.
//
// Herramienta prevista:
//   buscar_prendas(perfil_usuario, prompt_estilo)
//     - perfil_usuario: objeto conforme a schema/perfil_usuario.schema.json
//       (solo medidas_cm derivadas; este servidor tampoco acepta fotos)
//     - prompt_estilo: texto libre
//     - Devuelve: recomendaciones desde el inventario de UNA tienda piloto,
//       conforme a schema/recomendacion.schema.json
//
// Implementación prevista: @modelcontextprotocol/sdk + transporte stdio,
// reutilizando motor/recomendador.js directamente (misma lógica que la API
// HTTP, sin duplicar reglas).

throw new Error(
  "fitspec-mcp-server es un stub de Fase 2 y aún no está implementado. Ver docs/ROADMAP.md."
);
