# Stage 1: Build React + Vite + Three.js production bundle
FROM node:22-alpine AS client-builder
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# Stage 2: Production Node.js + Express runtime (non-root)
FROM node:22-alpine AS runtime
ENV NODE_ENV=production
ENV SERVE_CLIENT=true
ENV PORT=8080

WORKDIR /app/server
COPY --chown=node:node server/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force && chown -R node:node /app
COPY --chown=node:node server/src ./src
COPY --chown=node:node --from=client-builder /app/client/dist /app/client/dist

USER node

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/api/health" || exit 1

CMD ["node", "src/index.js"]
