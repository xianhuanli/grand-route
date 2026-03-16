#!/usr/bin/env bash

set -euo pipefail

PROJECT_ID="${PROJECT_ID:-$(gcloud config get-value project 2>/dev/null)}"
REGION="${REGION:-asia-east1}"
ENV_FILE="${ENV_FILE:-.env.local}"
REQUIRED_KEYS=(DATABASE_URL KIMI_API_KEY ADMIN_PASSWORD)

if [[ -z "$PROJECT_ID" ]]; then
  echo "❌ 未检测到 GCloud 项目，请先执行: gcloud config set project YOUR_PROJECT_ID"
  exit 1
fi

if [[ ! -f "$ENV_FILE" ]]; then
  echo "❌ 未找到 $ENV_FILE，请先准备本地环境变量文件。"
  exit 1
fi

read_env_value() {
  local key="$1"
  grep -E "^${key}=" "$ENV_FILE" | head -n 1 | cut -d '=' -f2-
}

upsert_secret() {
  local key="$1"
  local value="$2"

  if [[ -z "$value" ]]; then
    echo "❌ $ENV_FILE 中缺少 $key"
    exit 1
  fi

  if gcloud secrets describe "$key" >/dev/null 2>&1; then
    printf '%s' "$value" | gcloud secrets versions add "$key" --data-file=- >/dev/null
  else
    printf '%s' "$value" | gcloud secrets create "$key" --data-file=- >/dev/null
  fi

  echo "  ✓ $key"
}

echo "🔧 Grand Route Google Cloud 初始化"
echo "项目: $PROJECT_ID"
echo "区域: $REGION"
echo ""

echo "🔌 启用所需 API"
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  cloudscheduler.googleapis.com \
  secretmanager.googleapis.com \
  iamcredentials.googleapis.com \
  --quiet

echo ""
echo "🔐 同步 Secret Manager"
for key in "${REQUIRED_KEYS[@]}"; do
  upsert_secret "$key" "$(read_env_value "$key")"
done

echo ""
echo "✅ 初始化完成"
echo "下一步执行: ./deploy-gcloud.sh"
