#!/usr/bin/env bash
set -euo pipefail

image="${1:-bankui-ci}"
container="$(docker run --detach --read-only \
  --cap-drop=ALL --security-opt no-new-privileges --publish 127.0.0.1::8080 "$image")"
trap 'docker rm --force "$container" >/dev/null' EXIT

port="$(docker port "$container" 8080/tcp)"
base="http://$port"
if ! curl --retry 10 --retry-connrefused --retry-delay 1 --max-time 3 --fail --silent --show-error "$base/healthz" | grep -Fxq ok; then
  docker logs "$container"
  exit 1
fi

test "$(docker inspect --format '{{.Config.User}}' "$container")" = '101:101'
test "$(docker inspect --format '{{.HostConfig.ReadonlyRootfs}}' "$container")" = true
headers="$(curl -fsSI "$base/")"
grep -Eiq "^Content-Security-Policy: .*frame-ancestors 'none'" <<< "$headers"
grep -Eiq '^X-Content-Type-Options: nosniff' <<< "$headers"
grep -Eiq '^Referrer-Policy: no-referrer' <<< "$headers"
grep -Eiq '^X-Frame-Options: DENY' <<< "$headers"
curl -fsS "$base/client.config.json" | jq -e '(.auth == null or .auth.mode == "demo") and .modules.dashboard.enabled'
asset="$(curl -fsS "$base/" | sed -n 's/.*src="\.\/\(assets\/[^"]*\.js\)".*/\1/p')"
test -n "$asset"
curl -fsS "$base/$asset" >/dev/null
test "$(curl -s -o /dev/null -w '%{http_code}' "$base/missing.js")" = 404
test "$(curl -s -o /dev/null -w '%{http_code}' -X POST "$base/")" = 405
docker exec "$container" /bankui-demo healthcheck

# Le HEALTHCHECK utilise exactement la même route que la sonde HTTP ci-dessus.
docker logs "$container"
