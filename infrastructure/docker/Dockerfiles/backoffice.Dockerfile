# =============================================================================
# ZENY Backoffice — Multi-stage Next.js standalone Dockerfile
# Requirement: 32.1 — Production-like local build
# =============================================================================

# Stage 1: Dependencies
# Install node_modules using pnpm with workspace support
FROM node:20-alpine AS deps

RUN corepack enable && corepack prepare pnpm@11.0.9 --activate

WORKDIR /app

# Copy workspace root files needed for pnpm install
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc* ./

# Copy all package.json files for workspace resolution
COPY apps/backoffice/package.json ./apps/backoffice/
COPY packages/ui/package.json ./packages/ui/
COPY packages/types/package.json ./packages/types/
COPY packages/api-client/package.json ./packages/api-client/
COPY packages/config/package.json ./packages/config/

# Install dependencies (frozen lockfile for reproducibility)
RUN pnpm install --frozen-lockfile

# =============================================================================
# Stage 2: Build
# Build the Next.js app with standalone output
FROM node:20-alpine AS build

RUN corepack enable && corepack prepare pnpm@11.0.9 --activate

WORKDIR /app

# Copy installed node_modules from deps stage
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/backoffice/node_modules ./apps/backoffice/node_modules
COPY --from=deps /app/packages/ ./packages/

# Copy workspace root config
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc* ./
COPY tsconfig.base.json* ./
COPY nx.json* ./

# Copy shared packages source
COPY packages/ ./packages/

# Copy backoffice app source
COPY apps/backoffice/ ./apps/backoffice/

# Build the backoffice app with standalone output
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

RUN cd apps/backoffice && npx next build

# =============================================================================
# Stage 3: Runtime
# Minimal Node.js image with standalone server
FROM node:20-alpine AS runtime

WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME="0.0.0.0" \
    PORT=3001

# Create non-root user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Copy standalone output
COPY --from=build --chown=nextjs:nodejs /app/apps/backoffice/.next/standalone ./
COPY --from=build --chown=nextjs:nodejs /app/apps/backoffice/.next/static ./apps/backoffice/.next/static
COPY --from=build --chown=nextjs:nodejs /app/apps/backoffice/public ./apps/backoffice/public

USER nextjs

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3001/ || exit 1

CMD ["node", "apps/backoffice/server.js"]
