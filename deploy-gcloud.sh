#!/usr/bin/env bash

set -euo pipefail

PROJECT_ID="${PROJECT_ID:-$(gcloud config get-value project 2>/dev/null)}"
REGION="${REGION:-asia-east1}"
SERVICE_NAME="${SERVICE_NAME:-grand-route}"
REPOSITORY="${REPOSITORY:-grand-route}"
IMAGE_NAME="${IMAGE_NAME:-grand-route}"
JOB_FETCHER="${JOB_FETCHER:-grand-route-rss-fetcher}"
JOB_TRANSLATOR="${JOB_TRANSLATOR:-grand-route-ai-translator}"
SCHEDULER_FETCHER="${SCHEDULER_FETCHER:-grand-route-rss-fetcher-schedule}"
SCHEDULER_TRANSLATOR="${SCHEDULER_TRANSLATOR:-grand-route-ai-translator-schedule}"
SCHEDULER_SA_NAME="${SCHEDULER_SA_NAME:-grand-route-scheduler}"
IMAGE_TAG="${IMAGE_TAG:-$(date +%Y%m%d-%H%M%S)}"

if [[ -z "$PROJECT_ID" ]]; then
  echo "❌ 未检测到 GCloud 项目，请先执行: gcloud config set project YOUR_PROJECT_ID"
  exit 1
fi

PROJECT_NUMBER="$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')"
RUNTIME_SA="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"
SCHEDULER_SA="${SCHEDULER_SA_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"
IMAGE_URI="${REGION}-docker.pkg.dev/${PROJECT_ID}/${REPOSITORY}/${IMAGE_NAME}:${IMAGE_TAG}"
FETCHER_URI="https://run.googleapis.com/v2/projects/${PROJECT_ID}/locations/${REGION}/jobs/${JOB_FETCHER}:run"
TRANSLATOR_URI="https://run.googleapis.com/v2/projects/${PROJECT_ID}/locations/${REGION}/jobs/${JOB_TRANSLATOR}:run"
REQUIRED_SECRETS=(DATABASE_URL KIMI_API_KEY ADMIN_PASSWORD)

log() {
  printf '\n[%s] %s\n' "$(date '+%H:%M:%S')" "$1"
}

ensure_secret_exists() {
  local secret_name="$1"
  if ! gcloud secrets describe "$secret_name" >/dev/null 2>&1; then
    echo "❌ Secret Manager 中缺少 $secret_name，请先运行 ./setup-gcloud.sh 同步环境变量。"
    exit 1
  fi
}

upsert_scheduler_job() {
  local job_name="$1"
  local schedule="$2"
  local uri="$3"

  if gcloud scheduler jobs describe "$job_name" --location="$REGION" >/dev/null 2>&1; then
    gcloud scheduler jobs update http "$job_name" \
      --location="$REGION" \
      --schedule="$schedule" \
      --uri="$uri" \
      --http-method=POST \
      --headers="Content-Type=application/json" \
      --message-body='{}' \
      --oauth-service-account-email="$SCHEDULER_SA" \
      --oauth-token-scope="https://www.googleapis.com/auth/cloud-platform" \
      --quiet
  else
    gcloud scheduler jobs create http "$job_name" \
      --location="$REGION" \
      --schedule="$schedule" \
      --uri="$uri" \
      --http-method=POST \
      --headers="Content-Type=application/json" \
      --message-body='{}' \
      --oauth-service-account-email="$SCHEDULER_SA" \
      --oauth-token-scope="https://www.googleapis.com/auth/cloud-platform" \
      --quiet
  fi
}

log "检查登录状态与项目配置"
gcloud auth list --filter=status:ACTIVE --format='value(account)' | grep -q .
log "项目: ${PROJECT_ID}"
log "区域: ${REGION}"

log "启用所需 API"
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  cloudscheduler.googleapis.com \
  secretmanager.googleapis.com \
  iamcredentials.googleapis.com \
  --quiet

log "检查必需 secrets"
for secret_name in "${REQUIRED_SECRETS[@]}"; do
  ensure_secret_exists "$secret_name"
done

log "确保 Artifact Registry 仓库存在"
if ! gcloud artifacts repositories describe "$REPOSITORY" --location="$REGION" >/dev/null 2>&1; then
  gcloud artifacts repositories create "$REPOSITORY" \
    --repository-format=docker \
    --location="$REGION" \
    --description="Grand Route deployment images" \
    --quiet
fi

log "授予运行时服务账号读取 Secret Manager 的权限"
gcloud projects add-iam-policy-binding "$PROJECT_ID" \
  --member="serviceAccount:${RUNTIME_SA}" \
  --role="roles/secretmanager.secretAccessor" \
  --quiet >/dev/null

log "构建并推送镜像: ${IMAGE_URI}"
gcloud builds submit --tag "$IMAGE_URI" . --quiet

log "部署 Cloud Run 前端服务"
gcloud run deploy "$SERVICE_NAME" \
  --image "$IMAGE_URI" \
  --region "$REGION" \
  --allow-unauthenticated \
  --set-secrets "DATABASE_URL=DATABASE_URL:latest,KIMI_API_KEY=KIMI_API_KEY:latest,ADMIN_PASSWORD=ADMIN_PASSWORD:latest" \
  --set-env-vars "NODE_ENV=production" \
  --memory 1Gi \
  --cpu 1 \
  --timeout 300 \
  --max-instances 10 \
  --quiet

log "部署 RSS 采集任务"
gcloud run jobs deploy "$JOB_FETCHER" \
  --image "$IMAGE_URI" \
  --region "$REGION" \
  --command npx \
  --args "tsx,src/server/workers/rss-fetcher.ts" \
  --set-secrets "DATABASE_URL=DATABASE_URL:latest" \
  --set-env-vars "NODE_ENV=production,FORCE_ALL_SOURCES=0,FETCHER_TICK_SECONDS=300" \
  --memory 1Gi \
  --cpu 1 \
  --max-retries 3 \
  --task-timeout 900s \
  --tasks 1 \
  --parallelism 1 \
  --quiet

log "部署 AI 翻译任务"
gcloud run jobs deploy "$JOB_TRANSLATOR" \
  --image "$IMAGE_URI" \
  --region "$REGION" \
  --command npx \
  --args "tsx,src/server/workers/ai-translator.ts" \
  --set-secrets "DATABASE_URL=DATABASE_URL:latest,KIMI_API_KEY=KIMI_API_KEY:latest" \
  --set-env-vars "NODE_ENV=production" \
  --memory 1Gi \
  --cpu 1 \
  --max-retries 2 \
  --task-timeout 3600s \
  --tasks 1 \
  --parallelism 1 \
  --quiet

log "确保 Cloud Scheduler 调用账号存在"
if ! gcloud iam service-accounts describe "$SCHEDULER_SA" >/dev/null 2>&1; then
  gcloud iam service-accounts create "$SCHEDULER_SA_NAME" \
    --display-name="Grand Route Scheduler Invoker" \
    --quiet
fi

log "授予 Scheduler 触发 Cloud Run Jobs 的权限"
gcloud projects add-iam-policy-binding "$PROJECT_ID" \
  --member="serviceAccount:${SCHEDULER_SA}" \
  --role="roles/run.invoker" \
  --quiet >/dev/null

log "创建或更新定时调度"
upsert_scheduler_job "$SCHEDULER_FETCHER" '*/5 * * * *' "$FETCHER_URI"
upsert_scheduler_job "$SCHEDULER_TRANSLATOR" '*/5 * * * *' "$TRANSLATOR_URI"

SERVICE_URL="$(gcloud run services describe "$SERVICE_NAME" --region "$REGION" --format='value(status.url)')"

log "部署完成"
echo "主页: ${SERVICE_URL}"
echo "后台: ${SERVICE_URL}/admin"
echo "RSS 任务: ${JOB_FETCHER}"
echo "翻译任务: ${JOB_TRANSLATOR}"
echo "调度器: ${SCHEDULER_FETCHER}, ${SCHEDULER_TRANSLATOR}"
