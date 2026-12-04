#!/usr/bin/env bash
# Builds the preview of a documentation change (antora-playbook-preview.yml) and serves it on localhost.
# Usage: bash scripts/preview.sh [--no-serve]
set -euo pipefail
cd "$(dirname "$0")/.."
PORT=4180
bash scripts/build-local.sh --ui-only
[[ -d node_modules/@antora ]] || npm ci --no-audit --no-fund
rm -rf build/preview
node_modules/.bin/antora --fetch antora-playbook-preview.yml
# The hosting redirects / to /home/ (gen-redirects.js); the local server does not read those rules.
cp scripts/preview-root.html build/preview/index.html
echo "[preview] site: $PWD/build/preview"
[[ "${1:-}" == "--no-serve" ]] && exit 0
echo "[preview] http://localhost:$PORT"
exec python3 -m http.server "$PORT" --bind 127.0.0.1 -d build/preview
