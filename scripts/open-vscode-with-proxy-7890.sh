#!/usr/bin/env bash
set -euo pipefail

PROXY_URL="${PROXY_URL:-http://127.0.0.1:7890}"
APP_NAME="${APP_NAME:-Visual Studio Code}"

if ! lsof -nP -iTCP:7890 -sTCP:LISTEN >/dev/null 2>&1; then
  printf 'Warning: no local proxy appears to be listening on 127.0.0.1:7890.\n' >&2
  printf 'Start your proxy app first, or run with PROXY_URL=http://127.0.0.1:<port>.\n' >&2
fi

pkill -x "Code" >/dev/null 2>&1 || true
sleep 1

open -a "$APP_NAME" \
  --env "HTTP_PROXY=$PROXY_URL" \
  --env "HTTPS_PROXY=$PROXY_URL" \
  --env "ALL_PROXY=$PROXY_URL" \
  --env "WS_PROXY=$PROXY_URL" \
  --env "WSS_PROXY=$PROXY_URL" \
  --env "http_proxy=$PROXY_URL" \
  --env "https_proxy=$PROXY_URL" \
  --env "all_proxy=$PROXY_URL" \
  --env "ws_proxy=$PROXY_URL" \
  --env "wss_proxy=$PROXY_URL"
