# syntax=docker/dockerfile:1

# ── Build: compile the SPA. VITE_* values are inlined into the bundle at this step. ──
FROM node:24-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .

# Defaults are the live AletCloud addresses. AletCloud builds this Dockerfile but does NOT pass
# app variables as build args, so these defaults are what production gets: change them here
# (and redeploy) when an address changes, e.g. for a custom domain.
ARG VITE_API_URL=https://lenscofe.app.aletcloud.com
ARG VITE_WEB_URL=https://lenscofeweb.app.aletcloud.com
ARG VITE_TELEGRAM_BOT_USERNAME=lens_coffee_bot
ENV VITE_API_URL=$VITE_API_URL \
    VITE_WEB_URL=$VITE_WEB_URL \
    VITE_TELEGRAM_BOT_USERNAME=$VITE_TELEGRAM_BOT_USERNAME

# vite.config.ts validates the VITE_* variables and fails the build if any is missing.
RUN npm run build

# ── Serve: static files from Caddy. ──
FROM caddy:2-alpine

ARG VITE_API_URL=https://lenscofe.app.aletcloud.com
# Origins allowed by the Content-Security-Policy. Both can be overridden at runtime with -e.
#   CSP_CONNECT_SRC: the API (defaults to the URL the bundle was built against).
#   CSP_IMG_SRC:     where product photos live (the S3/R2 public bucket host), space-separated.
ENV CSP_CONNECT_SRC=$VITE_API_URL \
    CSP_IMG_SRC=https://s3.aletcloud.com

COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv

# Listens on $PORT (set by AletCloud), 80 by default.
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT:-80}/healthz" >/dev/null || exit 1
