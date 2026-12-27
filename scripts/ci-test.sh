#!/usr/bin/env bash
set -euo pipefail
node --env-file=server/.env.local server-dist/index.mjs &
api=$!
node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 5173 --strictPort &
ui=$!
trap 'kill -TERM "$api" "$ui" 2>/dev/null || true' EXIT
curl -fsS --retry 20 --retry-all-errors --retry-delay 1 http://127.0.0.1:2567/ready
curl -fsS --retry 20 --retry-all-errors --retry-delay 1 http://127.0.0.1:5173/revision.txt
npm run test:integration
npm run test:security
node --import tsx tests/online/export.mjs
npm run test:online-ui
npm run test:showcase
npm run test:desk
