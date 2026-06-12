#!/bin/sh
set -e

echo "[start] Applying database migrations..."
set +e
OUTPUT=$(npx prisma migrate deploy 2>&1)
STATUS=$?
set -e

echo "$OUTPUT"

if [ $STATUS -ne 0 ]; then
  if echo "$OUTPUT" | grep -Eq "P3005|P3009|P3018|relation .* does not exist|failed migrations"; then
    echo "[start] Migration history is not bootstrappable. Applying prisma db push fallback..."
    npx prisma db push --accept-data-loss

    if [ -z "${ADMIN_INITIAL_PASSWORD:-}" ]; then
      echo "[start] ADMIN_INITIAL_PASSWORD is required for initial admin seed."
      exit 1
    fi

    echo "[start] Seeding initial admin account..."
    ADMIN_INITIAL_PASSWORD="$ADMIN_INITIAL_PASSWORD" node prisma/seed-admin.js
  else
    echo "[start] CRITICAL: Migration failed. Aborting startup."
    exit $STATUS
  fi
fi

echo "[start] Ensuring uploads directory exists..."
mkdir -p "${UPLOADS_ROOT:-/data/uploads}"

echo "[start] Starting NestJS server..."
exec node dist/main.js
