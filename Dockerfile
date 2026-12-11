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

FROM golang:1.27.5-alpine@sha256:116c17d8c68fa18fe4d06e6701246279c4640780f2b45d91282fa33b3bc8e3b1 AS server
WORKDIR /src
ENV CGO_ENABLED=0 GOTOOLCHAIN=local
COPY docker/ ./
RUN go test ./... && go build -trimpath -o /bankui-demo .

FROM scratch
COPY --from=server /bankui-demo /bankui-demo
COPY --from=build /app/apps/starter/dist/ /app/
USER 101:101
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 CMD ["/bankui-demo", "healthcheck"]
ENTRYPOINT ["/bankui-demo"]
