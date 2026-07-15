# Contexto de mercado — por qué este MVP existe y por qué tiene este alcance

> Memoria del proyecto. Nació de una sesión de brainstorming sobre probadores
> virtuales de ropa (julio 2026). No borrar: explica decisiones que el código
> solo no cuenta.

## El problema es real

Las devoluciones por talla en e-commerce de moda rondan el 30–40% de los
pedidos, y más de la mitad de esas devoluciones se deben a problemas de ajuste
(la prenda "sí era su talla" pero no le quedó como esperaba). Cada devolución
cuesta logística, margen y confianza del cliente. En tienda física el problema
se traduce en probadores saturados y ventas perdidas por indecisión.

## La decisión técnica central: sin 3D, sin GPU

Los probadores virtuales "espectaculares" (render 3D del cuerpo, try-on con
GANs o modelos de difusión) requieren GPU, pipelines de ML costosos y equipos
de visión por computadora. Este proyecto rechaza esa ruta a propósito:

- **La talla correcta es un problema de aritmética, no de renderizado**:
  medida real de la prenda − medida del cuerpo = holgura. Con eso se responde
  "¿me queda?" y "¿cómo me queda?" sin generar una sola imagen.
- El resultado se comunica con una tarjeta de producto y una etiqueta de
  holgura (ajustado / regular / holgado), no con un avatar.
- Esto permite correr todo en un VPS barato y en el navegador del cliente.

## Ya existe mercado enterprise — y eso es buena noticia

Bold Metrics (con su "Agentic Sizing Protocol"), True Fit, Measmerize y
SizeBuddy ya resuelven exactamente esto a nivel enterprise: perfil corporal
sin foto, recomendación de talla y salida estructurada para agentes de IA,
con clientes como Vuori, Canada Goose y Burton.

Conclusiones honestas:

1. **No competimos ahí.** No se pretende crear "el estándar mundial" en
   solitario ni una API universal multi-tienda desde el día 1.
2. **El mercado enterprise valida la tesis**: si esas empresas cobran contratos
   grandes por esto, el problema vale dinero.
3. **La oportunidad real es el long tail**: boutiques y tiendas de ropa locales
   sin equipo de desarrollo ni presupuesto enterprise. Ese segmento nunca va a
   contratar a Bold Metrics — pero sí puede pagar un módulo de consultoría
   accesible, el mismo perfil de cliente que ya atiende OGB Consulting
   (Cotizador OGB, menús digitales, Paquete de Autenticidad Digital).

## Alcance de este repo

MVP de **una sola tienda**, barato, sin dependencias pesadas, pensado para
venderse como módulo de consultoría a un cliente real del giro ropa/boutique.
Todo lo que suene a "plataforma" o "estándar" queda explícitamente fuera hasta
tener 3–4 tiendas piloto con datos reales (ver `ROADMAP.md`).
