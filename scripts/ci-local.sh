#!/usr/bin/env bash
# Minimal clean development stack on an isolated runner, never a remote database.
set -euo pipefail
umask 077
supabase start -x realtime,imgproxy,postgres-meta,studio,edge-runtime,logflare,vector,supavisor >"$RUNNER_TEMP/local-stack.log" 2>&1 || {
  echo 'Development stack startup failed. Inspect service status without logging credentials.'
  docker ps -a --format '{{.Names}} {{.Status}}'
  exit 1
}
supabase migration list
supabase db lint --schema game --fail-on warning
supabase db advisors --level warn --fail-on error
supabase db push --dry-run --skip-vault
npm run local:env
