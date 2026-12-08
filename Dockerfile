# syntax=docker/dockerfile:1

# ---- Étape 1 : installation des dépendances de production uniquement ----
FROM node:22-alpine AS deps
WORKDIR /app
# Copie d'abord package.json et package-lock.json pour profiter du cache Docker
COPY package*.json ./
# Installe uniquement les dépendances de production de façon reproductible
RUN npm ci --omit=dev

# ---- Étape 2 : image d'exécution minimale ----
FROM node:22-alpine AS runtime
ENV NODE_ENV=production
# /app/app permet à utils/report.js (qui remonte de deux niveaux avec ..) d'écrire dans /app/storage/reports
WORKDIR /app/app

# Récupère uniquement node_modules de production depuis l'étape "deps"
COPY --from=deps /app/node_modules ./node_modules
# Copie le code applicatif en attribuant la propriété à l'utilisateur non-root "node"
COPY --chown=node:node . .

# Pré-crée les dossiers d'écriture avec les droits de l'utilisateur "node"
RUN mkdir -p /app/storage/reports /app/app/storage/uploads \
    && chown -R node:node /app/storage /app/app/storage

# Exécute le processus sans privilèges root
USER node

# Port écouté par server.js (process.env.PORT || 5000)
EXPOSE 5000

# Vérification de santé sur "/" en attendant /health (P13)
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:5000/ || exit 1

# Point d'entrée réel de l'application
CMD ["node", "server.js"]