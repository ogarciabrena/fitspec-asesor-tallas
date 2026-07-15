# Despliegue — FitSpec API + prototipo

La API corre en Docker (Node 20 alpine). El frontend es estático y se sirve
aparte (GitHub Pages o cualquier hosting estático).

## 1. Local / pruebas rápidas

Requisitos: Docker con el plugin compose.

```bash
git clone https://github.com/ogarciabrena/fitspec-asesor-tallas.git
cd fitspec-asesor-tallas
docker compose up --build
```

Verificar:

```bash
curl http://localhost:3000/api/health
# {"status":"ok"}

curl http://localhost:3000/api/prendas | head

curl -X POST http://localhost:3000/api/recomendar \
  -H "Content-Type: application/json" \
  -d @examples/request_recomendar_ejemplo.json
```

Para el prototipo: abrir `prototype/index.html` en el navegador (o servirlo
con `python3 -m http.server 8080 -d prototype`). `API_BASE_URL` ya apunta a
`http://localhost:3000`.

Sin Docker también funciona:

```bash
cd backend && npm install && npm start
```

## 2. Oracle VPS vía Coolify (ruta recomendada)

Ya existe la infraestructura: Coolify + Traefik en el VPS, con la GitHub App
`ogb-app` conectada.

1. Push del repo a GitHub (la app de Coolify ya tiene acceso).
2. En Coolify: **New Resource → Docker Compose** → seleccionar el repo y el
   branch `main`.
3. Coolify detecta `docker-compose.yml`, construye la imagen y Traefik expone
   el dominio/subdominio que asignes (ej. `fitspec-api.tudominio.com`) con TLS
   automático. No hace falta escribir labels de Traefik a mano: Coolify las
   agrega al importar el compose.
4. Monitoreo: agregar `https://fitspec-api.tudominio.com/api/health` en
   Uptime Kuma con alerta a @OGBMonitor_bot, igual que los demás servicios.

## 3. Despliegue genérico (terceros, sin este VPS)

Cualquier plataforma que lea un `Dockerfile` funciona sin cambios:

- **Railway / Render / Fly.io**: conectar el repo; build automático desde el
  `Dockerfile`; definir variables de entorno a partir de `backend/.env.example`
  (`PORT`, `NODE_ENV`).
- **VPS cualquiera con Docker**: `docker compose up --build -d` y poner un
  reverse proxy (Caddy/Nginx/Traefik) delante si se quiere TLS.

## Frontend (GitHub Pages, gratis)

1. En `prototype/index.html`, cambiar **una sola línea**:
   ```js
   const API_BASE_URL = "https://fitspec-api.tudominio.com";
   ```
2. Publicar el contenido de `prototype/` en GitHub Pages (branch `gh-pages` o
   Settings → Pages → carpeta `/prototype` si se prefiere servir desde `main`).
3. CORS ya está habilitado en la API (`cors()` abierto en el MVP; restringir
   al dominio del frontend cuando haya tienda piloto).

## Variables de entorno

| Variable | Default | Uso |
|---|---|---|
| `PORT` | `3000` | Puerto de la API |
| `NODE_ENV` | `production` | Modo de ejecución |

## Checklist post-despliegue

- [ ] `GET /api/health` responde `{"status":"ok"}`
- [ ] `GET /api/prendas` devuelve el inventario completo
- [ ] `POST /api/recomendar` con `examples/perfil_ejemplo_manual.json` devuelve recomendaciones
- [ ] Health check dado de alta en Uptime Kuma
- [ ] `API_BASE_URL` del frontend apunta a la URL pública
