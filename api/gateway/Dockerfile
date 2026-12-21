FROM node:22-alpine AS build

WORKDIR /workspace

RUN apk add --no-cache python3 make g++ openssl-dev
RUN npm install -g pnpm@10.33.0

COPY .npmrc package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/shared/package.json   ./packages/shared/package.json
COPY packages/database/package.json ./packages/database/package.json
COPY apps/studio/package.json       ./apps/studio/package.json
COPY apps/business/package.json     ./apps/business/package.json
COPY apps/web/package.json          ./apps/web/package.json
COPY api/gateway/package.json       ./api/gateway/package.json
COPY services/auth/package.json     ./services/auth/package.json
COPY services/platform/package.json ./services/platform/package.json
COPY services/tenant/package.json   ./services/tenant/package.json
COPY services/media/package.json    ./services/media/package.json

RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

COPY . .
RUN pnpm db:generate
RUN pnpm --filter @mikrochop/shared build && pnpm --filter @mikrochop/database build
RUN pnpm --filter @mikrochop/gateway build

RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm deploy --filter @mikrochop/gateway --prod --legacy /deploy/gateway

FROM node:22-alpine AS runtime
WORKDIR /app

RUN apk add --no-cache openssl

ENV NODE_ENV=production
ENV PORT=4000

COPY --from=build /deploy/gateway/node_modules ./node_modules
COPY --from=build /workspace/api/gateway/dist ./dist
COPY --from=build /workspace/packages/database/prisma ./packages/database/prisma
COPY --from=build /workspace/packages/database/prisma.config.ts ./packages/database/prisma.config.ts
COPY --from=build /workspace/packages/database/package.json ./packages/database/package.json
COPY --from=build /workspace/packages/database/node_modules ./packages/database/node_modules

EXPOSE 4000
CMD sh -c "echo \"DATABASE_URL=$DATABASE_URL\" > /app/packages/database/.env && cd /app/packages/database && node_modules/.bin/prisma migrate deploy && cd /app && node dist/src/main.js"
