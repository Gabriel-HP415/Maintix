#!/usr/bin/env bash
# Generate a development `.env` from `.env.example` if one isn't present.
# Idempotent — does nothing if `.env` already exists.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
TARGET="$ROOT/.env"
TEMPLATE="$ROOT/.env.example"

if [ -f "$TARGET" ]; then
  echo "[env] .env already exists — skipping."
  exit 0
fi

if [ ! -f "$TEMPLATE" ]; then
  echo "[env] ERROR: .env.example not found at $TEMPLATE" >&2
  exit 1
fi

cp "$TEMPLATE" "$TARGET"
echo "[env] Created .env from .env.example. Edit it before going to production."