# syntax=docker/dockerfile:1

# ── Build: compile the SPA. VITE_* values are inlined into the bundle at this step. ──
FROM node:24-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .

ARG VITE_API_URL
ARG VITE_WEB_URL
ARG VITE_TELEGRAM_BOT_USERNAME
ENV VITE_API_URL=$VITE_API_URL \
    VITE_WEB_URL=$VITE_WEB_URL \
    VITE_TELEGRAM_BOT_USERNAME=$VITE_TELEGRAM_BOT_USERNAME

# vite.config.ts validates the VITE_* variables and fails the build if any is missing.
RUN npm run build

# ── Serve: static files from Caddy. ──
FROM caddy:2-alpine

ARG VITE_API_URL
# Origins allowed by the Content-Security-Policy. Both can be overridden at runtime with -e.
#   CSP_CONNECT_SRC: the API (defaults to the URL the bundle was built against).
#   CSP_IMG_SRC:     where product photos live (the S3/R2 public bucket host), space-separated.
ENV CSP_CONNECT_SRC=$VITE_API_URL \
    CSP_IMG_SRC=""

COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv

EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/healthz >/dev/null || exit 1
