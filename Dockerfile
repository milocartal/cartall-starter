# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
ENV NEXT_TELEMETRY_DISABLED=1
RUN apt-get update \
  && apt-get install --no-install-recommends -y openssl \
  && rm -rf /var/lib/apt/lists/* \
  && corepack enable
WORKDIR /app

FROM base AS dependencies
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

FROM base AS builder
ARG NEXT_PUBLIC_APP_URL=http://localhost:3000
ENV NEXT_PUBLIC_APP_URL=${NEXT_PUBLIC_APP_URL}
COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
RUN DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build \
  BETTER_AUTH_SECRET=build-only-placeholder-at-least-32-characters \
  BETTER_AUTH_URL=http://localhost:3000 \
  APP_URL=http://localhost:3000 \
  EMAIL_PROVIDER=disabled \
  pnpm db:generate \
  && DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build \
  BETTER_AUTH_SECRET=build-only-placeholder-at-least-32-characters \
  BETTER_AUTH_URL=http://localhost:3000 \
  APP_URL=http://localhost:3000 \
  EMAIL_PROVIDER=disabled \
  pnpm build

FROM dependencies AS migration
COPY prisma ./prisma
COPY prisma.config.ts package.json ./
CMD ["pnpm", "db:deploy"]

FROM dependencies AS maintenance
COPY . .
RUN DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build pnpm db:generate
CMD ["pnpm", "storage:cleanup"]

FROM node:24-bookworm-slim AS runner-base
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
WORKDIR /app
RUN apt-get update \
  && apt-get install --no-install-recommends -y openssl \
  && rm -rf /var/lib/apt/lists/* \
  && groupadd --system --gid 1001 nodejs \
  && useradd --no-log-init --uid 1001 --gid nodejs nextjs
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"
CMD ["node", "server.js"]

FROM runner-base AS pdf-runner
USER root
RUN apt-get update \
  && apt-get install --no-install-recommends -y chromium fonts-dejavu-core fonts-liberation \
  && rm -rf /var/lib/apt/lists/*
ENV PDF_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium
USER nextjs

# Keep the lightweight image as the default target. Build `pdf-runner`
# explicitly only when the optional PDF module is enabled.
FROM runner-base AS runner
