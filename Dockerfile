# syntax=docker/dockerfile:1

# ---------- Étape build ----------
FROM node:22-bookworm-slim AS builder
WORKDIR /app

# Outils nécessaires à la compilation du module natif better-sqlite3
# (au cas où aucun binaire pré-compilé n'est disponible pour la plateforme)
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 make g++ \
    && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build \
    && npm prune --omit=dev

# ---------- Étape runtime ----------
FROM node:22-bookworm-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
# Emplacement de la base SQLite — pointe vers le volume monté /data
ENV DATABASE_URL=/data/menu.db
ENV PORT=3000
ENV HOST=0.0.0.0
# Taille max des requêtes (upload d'images de recettes en base64, etc.)
ENV BODY_SIZE_LIMIT=10M

# Dossier de données persistant (monté en volume)
RUN mkdir -p /data && chown -R node:node /data

# On ne copie que le strict nécessaire au runtime
COPY --from=builder /app/build ./build
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/drizzle ./drizzle
COPY --from=builder /app/package.json ./package.json

USER node
EXPOSE 3000
VOLUME ["/data"]

CMD ["node", "build"]
