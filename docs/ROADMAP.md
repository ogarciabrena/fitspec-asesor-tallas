# Roadmap — FitSpec Asesor de Tallas

## Fase 0 — esta entrega ✅

- Schemas (`fitspec`, `perfil_usuario`, `recomendacion`) en JSON Schema draft-07.
- Motor de holgura + recomendador por keywords (cero LLM, cero dependencias).
- Backend Express real, contenerizado (Docker + docker-compose), con
  `GET /api/health`, `GET /api/prendas`, `POST /api/recomendar`.
- Prototipo estático que consume la API vía `API_BASE_URL`.
- Inventario de ejemplo con las 4 categorías (torso, inferior, cabeza, calzado).
- Deployable de punta a punta (local, Coolify en el Oracle VPS, o cualquier
  plataforma Docker) — aunque sin cliente real todavía.

## Fase 1 — primera tienda piloto

- Conseguir 1 tienda de ropa/boutique local real.
- Migrar su catálogo (bastan 15–20 prendas) a `fitspec.schema.json`:
  a mano, o vía hoja de Google Sheets + Apps Script que genere
  `backend/data/inventario.json` (mismo patrón que el Cotizador OGB).
- Definir con la tienda la `liga_carrito` (tienda en línea o WhatsApp del
  vendedor).
- Desplegar en el VPS con Coolify + health check en Uptime Kuma.

## Fase 2 — medir antes de construir más

- Con la tienda piloto, medir: ¿bajan devoluciones/cambios por talla?
  ¿sube conversión o ticket? ¿los clientes confían en la talla sugerida?
- Calibrar umbrales de holgura con feedback real ("sí me quedó como dijo").
- **No se construye ninguna feature nueva hasta tener estas señales.**

## Fase 3 — solo si Fase 2 valida

- Migrar `inventario.json` a Postgres/Supabase si el volumen lo justifica.
- Activar el MCP server (`mcp-server/`, hoy stub): herramienta
  `buscar_prendas(perfil_usuario, prompt_estilo)` para Claude y otros agentes.
- Interpretación de prompts ambiguos vía API de Claude ("algo que no se vea
  muy formal pero tampoco muy playero") mapeados a tags — hoy el matching es
  solo por keywords/sinónimos.
- Considerar overlay 2D sobre foto real (siempre procesada en el dispositivo,
  ver regla de privacidad en `ARQUITECTURA.md`).
- Considerar 2ª tienda piloto.

## Explícitamente fuera de plan

- **"Estándar abierto multi-tienda"**: no se planea hasta tener 3–4 tiendas
  piloto con datos reales. El mercado enterprise (Bold Metrics, True Fit) ya
  cubre ese ángulo a otra escala; no hay que competir ahí de entrada.
- Render 3D, GANs o difusión para try-on: descartado por diseño (ver
  `CONTEXTO_MERCADO.md`).
- Almacenar fotos de usuarios: prohibido por regla de privacidad.
