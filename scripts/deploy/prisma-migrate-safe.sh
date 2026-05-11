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

# Existing production schema without baseline should not block runtime boot.
if echo "$OUTPUT" | grep -q "Error: P3005"; then
  echo "[migrate] detected P3005 (non-empty schema without baseline)."
  echo "[migrate] continuing deploy; run baseline once with prisma migrate resolve."
  exit 0
fi

echo "[migrate] failed with non-recoverable error"
exit $STATUS
