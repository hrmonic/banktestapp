FROM node:24.24.0-alpine@sha256:0b019592717d952c939500c73f855a8441f7b6d0b9ad4b4cdcaf086c7de477c4 AS build
WORKDIR /app
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/starter/package.json ./apps/starter/
COPY packages/ui/package.json ./packages/ui/
RUN corepack pnpm@9.15.1 install --frozen-lockfile --ignore-scripts
COPY . .
RUN corepack pnpm@9.15.1 build && node scripts/verify-dist.mjs

FROM nginxinc/nginx-unprivileged:1.30.0-alpine@sha256:808f7846d21a9c94cf53833e8807a00a33fd0b65cc47fb05b79efe366c2d201f
COPY docker/demo.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/starter/dist/ /usr/share/nginx/html/
USER 101:101
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 CMD wget -qO- http://127.0.0.1:8080/healthz >/dev/null || exit 1
