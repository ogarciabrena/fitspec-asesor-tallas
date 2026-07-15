FROM node:20-alpine
WORKDIR /app
COPY backend/package*.json ./
RUN npm ci --omit=dev
# El motor vive en la raíz del repo y se comparte con el backend;
# backend/lib/motor.js lo resuelve en ambos layouts (repo y contenedor).
COPY motor/ ./motor/
COPY backend/ ./
EXPOSE 3000
CMD ["node", "server.js"]
