#!/bin/bash

# Google Cloud 一键部署脚本
# 使用方法: ./deploy-gcloud.sh

set -e

echo "🚀 开始部署到 Google Cloud..."
echo ""

# 检查是否已登录
if ! gcloud auth list --filter=status:ACTIVE --format="value(account)" | grep -q .; then
    echo "❌ 请先登录 Google Cloud: gcloud auth login"
    exit 1
fi

# 获取当前项目
PROJECT_ID=$(gcloud config get-value project)
if [ -z "$PROJECT_ID" ]; then
    echo "❌ 请先设置项目: gcloud config set project YOUR_PROJECT_ID"
    exit 1
fi

echo "📦 项目: $PROJECT_ID"
echo ""

# 1. 部署前端服务
echo "📱 部署前端服务到 Cloud Run..."
gcloud run deploy grand-route \
  --source . \
  --platform managed \
  --region asia-east1 \
  --allow-unauthenticated \
  --set-secrets DATABASE_URL=DATABASE_URL:latest,KIMI_API_KEY=KIMI_API_KEY:latest,ADMIN_PASSWORD=ADMIN_PASSWORD:latest \
  --memory 512Mi \
  --cpu 1 \
  --timeout 60 \
  --max-instances 10

echo "✅ 前端部署完成"
echo ""

# 2. 创建 RSS 采集任务
echo "📡 创建 RSS 采集任务..."
gcloud run jobs create rss-fetcher \
  --image gcr.io/$PROJECT_ID/grand-route:latest \
  --region asia-east1 \
  --set-secrets DATABASE_URL=DATABASE_URL:latest \
  --command="npx" \
  --args="tsx,src/server/workers/rss-fetcher.ts" \
  --memory 512Mi \
  --cpu 1 \
  --max-retries 3 \
  --task-timeout 10m \
  || echo "任务已存在，跳过创建"

echo "✅ RSS 采集任务创建完成"
echo ""

# 3. 创建 AI 翻译任务
echo "🤖 创建 AI 翻译任务..."
gcloud run jobs create ai-translator \
  --image gcr.io/$PROJECT_ID/grand-route:latest \
  --region asia-east1 \
  --set-secrets DATABASE_URL=DATABASE_URL:latest,KIMI_API_KEY=KIMI_API_KEY:latest \
  --command="npx" \
  --args="tsx,src/server/workers/ai-translator.ts" \
  --memory 512Mi \
  --cpu 1 \
  --max-retries 3 \
  --task-timeout 30m \
  || echo "任务已存在，跳过创建"

echo "✅ AI 翻译任务创建完成"
echo ""

# 4. 设置定时调度
echo "⏰ 设置定时调度..."

# RSS 采集 - 每 15 分钟
gcloud scheduler jobs create http rss-fetcher-schedule \
  --location=asia-east1 \
  --schedule="*/15 * * * *" \
  --uri="https://asia-east1-run.googleapis.com/apis/run.googleapis.com/v1/namespaces/$PROJECT_ID/jobs/rss-fetcher:run" \
  --http-method=POST \
  --oauth-service-account-email=$PROJECT_ID@appspot.gserviceaccount.com \
  || echo "调度已存在，跳过创建"

# AI 翻译 - 每 5 分钟
gcloud scheduler jobs create http ai-translator-schedule \
  --location=asia-east1 \
  --schedule="*/5 * * * *" \
  --uri="https://asia-east1-run.googleapis.com/apis/run.googleapis.com/v1/namespaces/$PROJECT_ID/jobs/ai-translator:run" \
  --http-method=POST \
  --oauth-service-account-email=$PROJECT_ID@appspot.gserviceaccount.com \
  || echo "调度已存在，跳过创建"

echo "✅ 定时调度设置完成"
echo ""

# 获取服务 URL
SERVICE_URL=$(gcloud run services describe grand-route --region=asia-east1 --format='value(status.url)')

echo "🎉 部署完成！"
echo ""
echo "📊 访问地址:"
echo "   主页: $SERVICE_URL"
echo "   管理后台: $SERVICE_URL/admin"
echo ""
echo "📝 后续操作:"
echo "   - 查看日志: gcloud run services logs read grand-route --region=asia-east1"
echo "   - 查看任务: gcloud run jobs list --region=asia-east1"
echo "   - 更新部署: ./deploy-gcloud.sh"
