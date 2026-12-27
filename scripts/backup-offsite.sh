#!/usr/bin/env bash
# Run only on a disposable runner with masked, bucket-scoped environment variables.
set -euo pipefail
umask 077
: "${AWS_ACCESS_KEY_ID:?}" "${AWS_SECRET_ACCESS_KEY:?}" "${BACKUP_PUBLIC_KEY_BASE64:?}" "${BACKUP_RECIPIENT:?}" "${R2_BUCKET:?}"
[[ "$CLOUDFLARE_ACCOUNT_ID" =~ ^[a-f0-9]{32}$ && "$APP_ENV" =~ ^(production|staging)$ ]]
work=$(mktemp -d)
export GNUPGHOME="$work/gpg" BACKUP_DIR="$work/encrypted"
mkdir "$GNUPGHOME"
trap 'gpgconf --kill all || true; find "$work" -depth -delete' EXIT
printf '%s' "$BACKUP_PUBLIC_KEY_BASE64" | base64 -d | gpg --batch --import 2>/dev/null
[[ -z "$(gpg --batch --list-secret-keys --with-colons | grep '^sec:' || :)" ]]
node scripts/backup.mjs
shopt -s nullglob
files=("$BACKUP_DIR"/*.tar.gpg)
if (( ${#files[@]} == 0 )); then
  [[ "${ALLOW_FIRST_INSTALL:-no}" == yes ]] && exit 0
  exit 1
fi
(( ${#files[@]} == 1 ))
f="${files[0]}"
dest="s3://$R2_BUCKET/$APP_ENV/$(basename "$f")"
export AWS_DEFAULT_REGION=auto AWS_REQUEST_CHECKSUM_CALCULATION=when_required AWS_RESPONSE_CHECKSUM_VALIDATION=when_required
send() { aws s3 cp --only-show-errors --endpoint-url "https://$CLOUDFLARE_ACCOUNT_ID.r2.cloudflarestorage.com" "$@"; }
send "$f" "$dest"
send "$f.sha256" "$dest.sha256"
send "$dest" - | sha256sum > "$work/remote.sha256"
[[ "$(cut -d ' ' -f1 "$work/remote.sha256")" == "$(cut -d ' ' -f1 "$f.sha256")" ]]
echo "Offsite encrypted backup verified."
