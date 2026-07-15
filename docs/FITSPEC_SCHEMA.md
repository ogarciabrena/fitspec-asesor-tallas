# FitSpec — Esquemas y reglas del motor

Los tres schemas viven en `schema/` (JSON Schema draft-07):

| Archivo | Qué describe |
|---|---|
| `fitspec.schema.json` | Una prenda del inventario con medidas reales por talla |
| `perfil_usuario.schema.json` | Perfil corporal del usuario, agnóstico al método de captura |
| `recomendacion.schema.json` | Respuesta de `POST /api/recomendar` |

Ejemplos válidos en `examples/`.

## Prenda (`fitspec.schema.json`)

Puntos clave:

- **Todas las medidas en centímetros** y son medidas **de la prenda extendida**,
  no de la persona (se miden con cinta sobre la prenda en plano).
- `categoria` determina qué campos de medida son obligatorios por talla:

| Categoría | Medida principal (obligatoria) | Otras medidas |
|---|---|---|
| `superior_torso` | `pecho_contorno_cm` | `ancho_hombros_cm`, `largo_manga_cm`, `largo_total_cm` |
| `inferior` | `cintura_cm`, `cadera_cm` | `largo_entrepierna_cm`, `largo_total_cm` |
| `cabeza` | `circunferencia_cabeza_cm` | `ala_ancho_cm` |
| `calzado` | `largo_plantilla_cm` | `ancho_plantilla_cm` |

- Las claves de `tallas` son etiquetas libres de la tienda (S/M/L, 30/32/34,
  56/58/60) — el motor no las interpreta, solo compara medidas.
- `stock` debe usar las mismas claves que `tallas`; talla sin stock no se
  recomienda.

## Umbrales de holgura por categoría

Holgura = `medida_prenda − medida_cuerpo` sobre la **medida principal** de la
categoría. Clasificación:

| Categoría | `ajustado` | `regular` | `holgado` | Racional |
|---|---|---|---|---|
| `superior_torso` | < 2 cm | 2–8 cm | > 8 cm | Un torso necesita varios cm de ease para mover brazos; +8 ya lee como oversize |
| `inferior` | < 1 cm | 1–5 cm | > 5 cm | La cintura perdona menos: 5 cm de sobra ya exige cinturón |
| `cabeza` | < 0.5 cm | 0.5–2 cm | > 2 cm | Un sombrero baila con muy poco margen |
| `calzado` | < 0.5 cm | 0.5–1.5 cm | > 1.5 cm | Regla clásica de ~1 cm entre dedo y punta |

Estos umbrales son el punto de partida del MVP; se calibran con la tienda
piloto en Fase 2 (feedback de "sí me quedó como dijo").

## Tolerancia por elasticidad del textil

Una holgura negativa (prenda más chica que el cuerpo) puede ser aceptable si
el textil estira. Por debajo de la tolerancia, la talla se descarta ("no
entra"):

| `elasticidad_textil` | Holgura mínima tolerada |
|---|---|
| `baja` (lino, palma, piel rígida) | −1 cm |
| `media` (algodón con caída, piel que se amolda) | −3 cm |
| `alta` (mezclas con elastano, tejidos de punto) | −6 cm |

## Selección de talla y puntaje de fit

Para cada talla con stock y holgura tolerable se calcula un objetivo de
holgura según `preferencia_ajuste` del usuario:

- `ajustado` → justo debajo del umbral de ajustado de la categoría
- `regular` → centro del rango regular
- `holgado` → umbral regular + 3 cm

`puntaje_fit = 1 / (1 + |holgura − objetivo|)` — la talla con mayor puntaje
gana. Así "mejor talla" depende de lo que el usuario quiere, no solo de la
distancia mínima.

## Reglas por particularidades corporales

Tabla plana en `motor/recomendador.js` (`REGLAS_PARTICULARIDADES`), sin IA:

| Particularidad | Penaliza tags | Prioriza tags |
|---|---|---|
| `cintura_ancha` | `slim_fit` | `oversized`, `regular_fit` |
| `cadera_amplia` | `slim_fit` | `corte_a`, `regular_fit` |
| `hombros_caidos` | `hombro_marcado` | `raglan`, `oversized` |
| `hombros_anchos` | `slim_fit` | `oversized`, `regular_fit` |
| `torso_largo` | `crop` | `largo_extra` |
| `brazos_largos` | — | `manga_extra`, `oversized` |

Cada regla que aplica suma o resta **0.15** al score (máximo un bonus por
particularidad).

## Score final de una recomendación

```
score = 0.55 * puntaje_fit + 0.35 * puntaje_estilo ± ajustes_particularidades
```

acotado a [0, 1]. `puntaje_estilo` es la proporción de tags detectados en el
prompt que la prenda cubre (Fase 1: keywords + sinónimos en español, sin LLM).

Negación simple: un tag mencionado hasta 3 palabras después de "no", "sin",
"tampoco" o "ni" se **excluye** en vez de buscarse ("que no se vea pegado"
excluye `slim_fit`), y cada tag excluido presente en la prenda resta **0.2**
al score. La interpretación fina de prompts ambiguos es Fase 2 (LLM).

Regla de filtrado: si hay prendas viables que coinciden en estilo, solo se
devuelven esas; si ninguna coincide, se devuelven todas las viables ordenadas
por fit (mejor eso que una pantalla vacía en una boutique con catálogo chico).
