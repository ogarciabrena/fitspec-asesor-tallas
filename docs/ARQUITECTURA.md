# Arquitectura — FitSpec MVP

## Vista general

```
┌─────────────────────────────┐        ┌──────────────────────────────┐
│  Navegador del cliente      │        │  VPS / Docker                │
│                             │        │                              │
│  prototype/index.html       │ fetch  │  fitspec-api (Express)       │
│  - formulario de medidas    │───────▶│  GET  /api/health            │
│  - prompt de estilo         │  JSON  │  GET  /api/prendas           │
│  - tarjetas de resultado    │◀───────│  POST /api/recomendar        │
│                             │        │        │                     │
│  [Fase 3] MediaPipe Pose    │        │        ▼                     │
│  (la foto JAMÁS sale        │        │  motor/fit_calculator.js     │
│   del dispositivo)          │        │  motor/recomendador.js       │
└─────────────────────────────┘        │        │                     │
                                       │        ▼                     │
                                       │  backend/data/inventario.json│
                                       └──────────────────────────────┘
```

## Componentes

### `motor/` — lógica pura, sin dependencias

- `fit_calculator.js`: holgura = medida_prenda − medida_cuerpo, clasificada en
  ajustado / regular / holgado con umbrales por categoría de prenda, tolerancia
  negativa según elasticidad del textil y selección de mejor talla según la
  preferencia de ajuste del usuario. Detalle en `FITSPEC_SCHEMA.md`.
- `recomendador.js`: extracción de keywords del prompt de estilo (español,
  sin acentos, sin stopwords, con tabla de sinónimos), cruce contra
  `estilo_tags`, tabla de reglas por `particularidades` corporales y score
  combinado. **Fase 1: cero llamadas a LLM.**

El motor es CommonJS puro: lo consume la API y, cuando haga falta, el MCP
server (Fase 2) sin duplicar reglas.

### `backend/` — API Express

Tres endpoints (`/api/health`, `/api/prendas`, `/api/recomendar`). El
inventario es un JSON plano (`backend/data/inventario.json`) leído en cada
request: editable a mano o regenerable desde Google Sheets (Fase 1), sin base
de datos hasta que un cliente piloto lo justifique (Fase 3).

`backend/lib/motor.js` resuelve la ruta de `motor/` tanto en el layout del
repo como dentro de la imagen Docker (donde el Dockerfile copia `motor/` a
`/app/motor/`).

### `prototype/` — frontend estático

HTML + JS vanilla, sin build step. Se despliega gratis en GitHub Pages.
Consume la API vía `fetch` contra la constante `API_BASE_URL` (una sola línea
para apuntar a local, VPS o donde sea). En esta fase muestra resultados en
tarjetas lado a lado; el overlay 2D sobre foto del usuario es Fase 3+.

## Regla de privacidad (no negociable)

Cuando `metodo_captura` es `hibrido_foto` o `escaner_pose`:

1. La foto/cámara se procesa **exclusivamente en el navegador del cliente**
   (o en el Edge local) con MediaPipe Pose — corre en JS, gratis, sin GPU
   dedicada.
2. La imagen **nunca se sube a ningún servidor ni se guarda en disco**. Solo
   se persisten las `medidas_cm` derivadas.
3. El schema de perfil fija `foto_almacenada: false` como constante, y el
   endpoint `/api/recomendar` **rechaza con 400** cualquier payload que
   incluya campos de imagen (`foto`, `foto_base64`, `imagen`, `imagen_base64`).

Esto minimiza los datos personales sensibles almacenados y ayuda a cumplir la
**Ley Federal de Protección de Datos Personales en Posesión de los
Particulares (LFPDPPP, México)**: no se recaban imágenes corporales, solo
medidas numéricas, y el aviso de privacidad de la tienda puede declararlo así.

## Decisiones de despliegue

- Backend contenerizado (Node 20 alpine) — ver `Dockerfile`, `docker-compose.yml`
  y `DEPLOY.md`.
- Frontend en GitHub Pages (estático, gratis).
- Monitoreo: `GET /api/health` compatible con Uptime Kuma.
