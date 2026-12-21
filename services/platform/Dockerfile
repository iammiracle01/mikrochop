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
RUN pnpm --filter @mikrochop/platform build

RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm deploy --filter @mikrochop/platform --prod --legacy /deploy/platform

FROM node:22-alpine AS runtime
WORKDIR /app

RUN apk add --no-cache openssl

ENV NODE_ENV=production

COPY --from=build /deploy/platform/node_modules ./node_modules
COPY --from=build /workspace/services/platform/dist ./dist
COPY --from=build /workspace/services/platform/package.json ./package.json

CMD ["node", "dist/src/main.js"]
