#!/usr/bin/env bash
# scripts/setup-dev.sh
# ─────────────────────────────────────────────────────────────
# Dev onboarding — chạy 1 lần sau khi `git clone`.
# Tự động tạo .env từ .env.example (nếu chưa có), rồi đổi
# các giá trị thành secrets ngẫu nhiên cho môi trường local.
#
# Usage:  bash scripts/setup-dev.sh
# ─────────────────────────────────────────────────────────────
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENV="$ROOT/.env"
TEMPLATE="$ROOT/.env.example"

if [ ! -f "$TEMPLATE" ]; then
  echo "❌ .env.example not found at $TEMPLATE" >&2
  exit 1
fi

if [ -f "$ENV" ]; then
  echo "✅ .env already exists — skipping generation."
  echo "   To regenerate, delete .env and re-run this script."
  exit 0
fi

# Cross-platform random base64
rand_b64() {
  local n="${1:-32}"
  if command -v openssl >/dev/null 2>&1; then
    openssl rand -base64 "$n"
  else
    # /dev/urandom fallback
    head -c "$n" /dev/urandom | base64
  fi
}

cp "$TEMPLATE" "$ENV"

# Replace the secrets that MUST be unique per developer.
# sed -i '' is BSD/macOS; sed -i is GNU/Linux. Detect & use the right form.
if sed --version >/dev/null 2>&1; then
  SED_INPLACE=(-i)
else
  SED_INPLACE=(-i '')
fi

sed "${SED_INPLACE[@]}" "s|^JWT_SECRET=.*|JWT_SECRET=$(rand_b64 48 | tr -d '\n')|" "$ENV"
sed "${SED_INPLACE[@]}" "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(rand_b64 24 | tr -d '\n')|" "$ENV"
sed "${SED_INPLACE[@]}" "s|^MINIO_ROOT_PASSWORD=.*|MINIO_ROOT_PASSWORD=$(rand_b64 24 | tr -d '\n')|" "$ENV"
sed "${SED_INPLACE[@]}" "s|^PGADMIN_DEFAULT_PASSWORD=.*|PGADMIN_DEFAULT_PASSWORD=$(rand_b64 18 | tr -d '\n')|" "$ENV"

echo "✅ Created $ENV with random secrets."
echo "   Run 'docker compose up -d --build' to start the stack."