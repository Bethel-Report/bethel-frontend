#!/bin/bash
set -euo pipefail

if [[ "${BOOTSTRAP_ADMIN_ENABLED:-false}" == "true" \
  && -n "${BOOTSTRAP_ADMIN_PREVIOUS_EMAIL:-}" \
  && "$BOOTSTRAP_ADMIN_PREVIOUS_EMAIL" != "$BOOTSTRAP_ADMIN_EMAIL" ]]; then
  KCADM=/opt/keycloak/bin/kcadm.sh
  export KC_CLI_CONFIG_FILE=/tmp/kcadm-e2e.config
  kc() { "$KCADM" "$@" --config "$KC_CLI_CONFIG_FILE"; }

  ready=false
  for ((attempt=1; attempt<=60; attempt++)); do
    if kc config credentials --server http://keycloak:8080 --realm master \
      --user "$KEYCLOAK_ADMIN" --password "$KEYCLOAK_ADMIN_PASSWORD" >/dev/null 2>&1; then
      ready=true
      break
    fi
    sleep 2
  done
  [[ "$ready" == true ]]

  previous_id=$(kc get users -r bethel-report \
    -q "email=$BOOTSTRAP_ADMIN_PREVIOUS_EMAIL" -q exact=true \
    --fields id --format csv --noquotes)
  current_id=$(kc get users -r bethel-report \
    -q "email=$BOOTSTRAP_ADMIN_EMAIL" -q exact=true \
    --fields id --format csv --noquotes)
  if [[ -n "$previous_id" && -z "$current_id" ]]; then
    kc update "users/$previous_id" -r bethel-report \
      -s "email=$BOOTSTRAP_ADMIN_EMAIL"
  elif [[ -n "$previous_id" && "$previous_id" != "$current_id" ]]; then
    echo 'Já existe outra conta com o e-mail E2E de destino.' >&2
    exit 1
  fi
fi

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
