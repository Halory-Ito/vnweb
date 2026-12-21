# syntax=docker/dockerfile:1

FROM node:22-bookworm-slim AS base
WORKDIR /app

# 1. Install dependencies (glibc base for @libsql native binaries compatibility)
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

# 2. Build Next.js standalone bundle
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# 3. Minimal production runner
FROM base AS runner
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
# Separate read-only app directory from persistent user data directory
ENV VNWEB_APP_DIR=/app
ENV VNWEB_DATA_DIR=/data
# Required because scripts/set-standalone-default-host.mjs defaults server.js to 127.0.0.1
ENV VNWEB_HOST=0.0.0.0
ENV PORT=8999

COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
COPY --from=builder /app/data/example ./data/example
COPY --from=builder /app/drizzle ./drizzle
# Ensure all @libsql native bindings are present (matching scripts/build-standalone.mjs)
COPY --from=builder /app/node_modules/@libsql ./node_modules/@libsql

# Runs as root by default to avoid EACCES on Railway/Docker persistent volume mounts.
# For self-hosted setups where /data is chowned to 1000:1000, you may switch to `USER node`.
RUN mkdir -p /data

VOLUME ["/data"]
EXPOSE 8999

CMD ["node", "server.js"]
