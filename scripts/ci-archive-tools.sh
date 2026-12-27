#!/usr/bin/env bash
# Disposable GitHub Ubuntu runners. No secrets should be set in this step.
set -euo pipefail
if ! test -x /usr/lib/postgresql/17/bin/pg_dump; then
  sudo apt-get update -qq
  sudo apt-get install -y --no-install-recommends postgresql-common
  sudo /usr/share/postgresql-common/pgdg/apt.postgresql.org.sh -y
  sudo apt-get update -qq
  sudo apt-get install -y --no-install-recommends postgresql-client-17
fi
/usr/lib/postgresql/17/bin/pg_dump --version
command -v aws
command -v gpg
