# syntax=docker/dockerfile:1.7
# ─────────────────────────────────────────────────────────────
# Stage 1 — Build (Node 22 alpine)
# ─────────────────────────────────────────────────────────────
FROM node:22-alpine AS build
WORKDIR /app

# Cache npm install layer separately
COPY package.json package-lock.json* ./
RUN npm ci --no-audit --no-fund || npm install --no-audit --no-fund

# Build with the production API base baked in (relative /api goes through nginx)
ARG VITE_API_BASE_URL=/api
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

COPY . .
RUN npm run build

# ─────────────────────────────────────────────────────────────
# Stage 2 — Runtime (nginx 1.27 alpine)
# ─────────────────────────────────────────────────────────────
FROM nginx:1.27-alpine AS runtime

# Remove default site & ship our hardened config
RUN rm -f /etc/nginx/conf.d/default.conf

# Hardening: drop capabilities, run as non-root
RUN apk add --no-cache curl \
 && addgroup -S nginx-app 2>/dev/null || true \
 && adduser -S -G nginx-app nginx-app 2>/dev/null || true

COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY nginx-gzip.conf /etc/nginx/conf.d/gzip.conf

# Allow nginx to write to cache/tmp paths as non-root
RUN chown -R nginx-app:nginx-app /var/cache/nginx /var/log/nginx /usr/share/nginx/html \
 && touch /var/run/nginx.pid \
 && chown nginx-app:nginx-app /var/run/nginx.pid

USER nginx-app

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -fsS http://localhost/ >/dev/null || exit 1

CMD ["nginx", "-g", "daemon off;"]