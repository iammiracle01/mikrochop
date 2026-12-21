FROM node:22-alpine AS build

WORKDIR /workspace

RUN npm install -g pnpm@10.33.0

ARG NEXT_PUBLIC_API_URL=http://localhost:4000/api
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

# Copy manifests only — this layer caches as long as no package.json/lockfile changes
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

# Copy source and build
COPY . .
RUN pnpm db:generate
RUN pnpm --filter @mikrochop/shared build && pnpm --filter @mikrochop/database build
RUN NX_DAEMON=false pnpm nx run studio:build

FROM node:22-alpine AS runtime
WORKDIR /app/apps/studio

ENV PATH=/app/node_modules/.bin:$PATH
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=build /workspace/node_modules /app/node_modules
COPY --from=build /workspace/dist/apps/studio/.next ./.next
COPY --from=build /workspace/apps/studio/public ./public
COPY --from=build /workspace/apps/studio/next.config.js ./next.config.js
COPY --from=build /workspace/apps/studio/package.json ./package.json

EXPOSE 3002
CMD ["next", "start", "-p", "3002"]
