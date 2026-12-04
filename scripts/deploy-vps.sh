#!/usr/bin/env bash
set -Eeuo pipefail

REVISION="${1:?revision is required}"
APP_PATH="${2:?app path is required}"
SERVICE_NAME="${3:?service name is required}"
APP_URL="${4:?app URL is required}"
APP_OWNER="${APP_OWNER:-hashtagweb}"

run_as_app() {
  if [ "$(id -un)" = "$APP_OWNER" ]; then
    "$@"
  else
    sudo -n -u "$APP_OWNER" -- "$@"
  fi
}

printf 'Deploying revision %s as %s via %s\n' "$REVISION" "$(id -un)" "$APP_OWNER"

run_as_app git -C "$APP_PATH" fetch --prune origin "$REVISION"
run_as_app git -C "$APP_PATH" checkout --detach "$REVISION"
run_as_app git -C "$APP_PATH" clean -fd

run_as_app npm --prefix "$APP_PATH" install --no-package-lock --ignore-scripts --legacy-peer-deps
run_as_app npm --prefix "$APP_PATH" run build
run_as_app npm --prefix "$APP_PATH" run db:migrate

sudo -n systemctl restart "$SERVICE_NAME"
sudo -n systemctl is-active --quiet "$SERVICE_NAME"

curl --fail --silent --show-error --location --max-time 30 "$APP_URL/" >/dev/null
curl --fail --silent --show-error --max-time 30 "$APP_URL/login" >/dev/null

rm -f "/tmp/team-management-deploy-$REVISION.sh"
printf 'Deployment verified: %s serving %s\n' "$REVISION" "$APP_URL"
