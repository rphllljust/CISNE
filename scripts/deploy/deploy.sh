#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

ENV_FILE=".env.production"
COMPOSE_FILE="docker-compose.prod.yml"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Arquivo $ENV_FILE nao encontrado."
  echo "Crie a partir de .env.production.example antes do deploy."
  exit 1
fi

APP_DOMAIN="$(grep -m1 '^APP_DOMAIN=' "$ENV_FILE" | cut -d= -f2- || true)"

echo "Validando compose..."
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" config >/dev/null

echo "Build das imagens..."
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" build --pull

echo "Subindo banco..."
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" up -d postgres

echo "Aplicando migrations..."
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" run --rm migrate

echo "Subindo aplicacao..."
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" up -d api frontend edge

echo "Validando health da borda..."
curl -fsS -H "Host: ${APP_DOMAIN:-localhost}" http://127.0.0.1/health >/dev/null

echo "Executando smoke test de Fase 1..."
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" run --rm smoke

echo "Status final:"
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" ps
