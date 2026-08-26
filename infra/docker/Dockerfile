# syntax=docker/dockerfile:1.7
# Multi-stage build for BidyutBuddhi web (Next.js 15, Node 22 + node:sqlite).

ARG NODE_VERSION=22.11.0

# ---------- deps ----------
FROM node:${NODE_VERSION}-alpine AS deps
WORKDIR /repo
COPY apps/web/package.json apps/web/package-lock.json* ./apps/web/
WORKDIR /repo/apps/web
RUN npm ci --no-audit --no-fund --legacy-peer-deps

# ---------- build ----------
FROM node:${NODE_VERSION}-alpine AS build
WORKDIR /repo/apps/web
ENV NODE_OPTIONS="--no-warnings --experimental-sqlite"
COPY --from=deps /repo/apps/web/node_modules ./node_modules
COPY apps/web ./
RUN npm run build

# ---------- runtime ----------
FROM node:${NODE_VERSION}-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV NODE_OPTIONS="--no-warnings --experimental-sqlite"
ENV PORT=3000
# Non-root user for runtime hardening.
RUN addgroup -S app && adduser -S app -G app
COPY --from=build --chown=app:app /repo/apps/web/.next ./.next
COPY --from=build --chown=app:app /repo/apps/web/public ./public
COPY --from=build --chown=app:app /repo/apps/web/package.json ./package.json
COPY --from=build --chown=app:app /repo/apps/web/next.config.ts ./next.config.ts
COPY --from=deps --chown=app:app /repo/apps/web/node_modules ./node_modules
# Bring in read-only data + models so /api/health can probe them.
COPY --chown=app:app data ./data
COPY --chown=app:app models ./models
USER app
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health | grep -q '"status":"ok"' || exit 1
CMD ["npx", "next", "start", "-p", "3000"]