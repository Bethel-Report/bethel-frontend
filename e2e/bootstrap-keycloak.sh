#!/bin/bash
set -euo pipefail

bash /opt/keycloak/bootstrap.sh

if [[ "${BOOTSTRAP_ADMIN_ENABLED:-false}" == "true" ]]; then
  KCADM=/opt/keycloak/bin/kcadm.sh
  export KC_CLI_CONFIG_FILE=/tmp/kcadm-e2e.config
  kc() { "$KCADM" "$@" --config "$KC_CLI_CONFIG_FILE"; }

  kc config credentials --server http://keycloak:8080 --realm master \
    --user "$KEYCLOAK_ADMIN" --password "$KEYCLOAK_ADMIN_PASSWORD" >/dev/null

  user_id=$(kc get users -r bethel-report -q "email=$BOOTSTRAP_ADMIN_EMAIL" \
    -q exact=true --fields id --format csv --noquotes)
  [[ -n "$user_id" ]]
  kc set-password -r bethel-report --userid "$user_id" \
    --new-password "$BOOTSTRAP_ADMIN_PASSWORD"
fi
