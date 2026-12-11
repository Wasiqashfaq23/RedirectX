# Static frontend served by nginx, which also proxies /api and /docs to the API service.
FROM node:24-bookworm-slim AS build
WORKDIR /app
RUN npm install -g pnpm@9.15.4
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages ./packages
COPY apps/web ./apps/web
RUN pnpm install --frozen-lockfile --filter @scalelink/web...
RUN pnpm --filter @scalelink/shared build && pnpm --filter @scalelink/validation build && pnpm --filter @scalelink/web build

FROM nginx:alpine
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
EXPOSE 80
# Requires HTTPS APP_ORIGIN/SHORT_BASE_URL and a separately configured TLS ingress in production.
