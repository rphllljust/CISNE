#!/bin/sh
set -eu

echo "[migrate] running prisma migrate deploy..."
set +e
OUTPUT=$(npx prisma migrate deploy 2>&1)
STATUS=$?
set -e

echo "$OUTPUT"

if [ $STATUS -eq 0 ]; then
  echo "[migrate] success"
  exit 0
fi

if echo "$OUTPUT" | grep -Eq "P3005|P3009|P3018|relation .* does not exist|failed migrations"; then
  echo "[migrate] migration history is not bootstrappable on this database."
  echo "[migrate] applying prisma db push fallback..."
  npx prisma db push --accept-data-loss

  if [ -z "${ADMIN_INITIAL_PASSWORD:-}" ]; then
    echo "[migrate] ADMIN_INITIAL_PASSWORD is required for initial admin seed."
    exit 1
  fi

  echo "[migrate] seeding initial admin account..."
  ADMIN_INITIAL_PASSWORD="$ADMIN_INITIAL_PASSWORD" node prisma/seed-admin.js
  echo "[migrate] bootstrap success"
  exit 0
fi

echo "[migrate] failed with non-recoverable error"
exit $STATUS
