# FitSpec — Asesor de Tallas IA (MVP)

Asesor de tallas para tiendas de ropa locales: el cliente da sus medidas (sin
obligación de foto) y un prompt de estilo en lenguaje natural, y el sistema
cruza ambos contra el inventario real de la tienda — medidas de prenda en cm,
no solo S/M/L — para devolver **talla exacta, holgura esperada (ajustado /
regular / holgado), colores, precio y specs de tela**.

Sin render 3D, sin GANs, sin GPU: la talla correcta es aritmética de holgura,
no renderizado. Ver `docs/CONTEXTO_MERCADO.md` para el porqué del alcance
(MVP de una sola tienda, long tail de boutiques — no competimos con Bold
Metrics/True Fit).

## Quickstart

```bash
docker compose up --build
curl http://localhost:3000/api/health   # {"status":"ok"}
```

Luego abrir `prototype/index.html` en el navegador (apunta por default a
`http://localhost:3000`). Guía completa de despliegue en `docs/DEPLOY.md`.

## Cómo funciona

1. **Perfil corporal** por uno de tres métodos (`manual_cinta`,
   `hibrido_foto`, `escaner_pose`), todos con la misma salida en `medidas_cm`
   — el motor es agnóstico al método de captura.
2. **Prompt de estilo** en lenguaje natural ("busco algo aesthetic para playa
   y verano") → keywords + sinónimos → `estilo_tags` del catálogo (Fase 1,
   sin LLM).
3. **Cruce contra inventario**: holgura por talla, stock, elasticidad del
   textil, preferencia de ajuste y particularidades corporales.
4. **Respuesta ordenada por score** conforme a `schema/recomendacion.schema.json`.

**Privacidad no negociable**: si hay foto, se procesa en el navegador
(MediaPipe Pose) y jamás se sube ni se guarda; solo viajan medidas en cm. La
API rechaza payloads con campos de imagen. Detalle en `docs/ARQUITECTURA.md`.

## Estructura

```
schema/       JSON Schemas (prenda, perfil, recomendación)
examples/     Ejemplos válidos de cada schema
motor/        Cálculo de holgura + recomendador (JS puro, sin dependencias)
backend/      API Express: /api/health, /api/prendas, /api/recomendar
prototype/    Frontend estático (GitHub Pages), consume la API vía fetch
mcp-server/   Stub Fase 2 (herramienta MCP buscar_prendas)
docs/         Contexto de mercado, arquitectura, schemas, roadmap, deploy
```

## API

| Endpoint | Descripción |
|---|---|
| `GET /api/health` | Monitoreo (Uptime Kuma) |
| `GET /api/prendas` | Inventario completo (`backend/data/inventario.json`) |
| `GET /api/prendas/:id` | Una prenda |
| `POST /api/recomendar` | Body `{ perfil_usuario, prompt_estilo }` → recomendaciones ordenadas |

## Documentación

- `docs/CONTEXTO_MERCADO.md` — por qué existe y por qué este alcance
- `docs/ARQUITECTURA.md` — componentes y regla de privacidad
- `docs/FITSPEC_SCHEMA.md` — umbrales de holgura, elasticidad, reglas por particularidades
- `docs/ROADMAP.md` — fases (piloto → medir → escalar solo si valida)
- `docs/DEPLOY.md` — local, Coolify/VPS y despliegue genérico
