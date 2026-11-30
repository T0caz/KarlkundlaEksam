# Nautilus back-end konteiner (Node 24 LTS, Alpine)
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY . .
RUN mkdir -p database uploads && chown -R node:node database uploads
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost:3000/api/expeditions?pageSize=1 >/dev/null || exit 1
# migratsioonid + algandmed (korduval käivitamisel turvaline), seejärel server
CMD ["sh", "-c", "npm run setup && npm start"]
