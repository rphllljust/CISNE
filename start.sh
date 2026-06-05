#!/bin/sh
set -e

echo "[start] Applying database migrations..."
npx prisma migrate deploy 2>&1 || {
  echo "[start] CRITICAL: Migration failed. Aborting startup."
  exit 1
}

echo "[start] Starting NestJS server..."
exec node dist/main.js
