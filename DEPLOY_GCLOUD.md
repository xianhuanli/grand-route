# Google Cloud 部署指南

## 前置准备

1. **安装 Google Cloud CLI**
```bash
# macOS
brew install google-cloud-sdk

# 或下载安装包
# https://cloud.google.com/sdk/docs/install
```

2. **登录并设置项目**
```bash
# 登录
gcloud auth login

# 创建项目（或使用现有项目）
gcloud projects create grand-route-prod --name="Grand Route"

# 设置当前项目
gcloud config set project grand-route-prod

# 启用必要的 API
gcloud services enable run.googleapis.com
gcloud services enable cloudbuild.googleapis.com
gcloud services enable cloudscheduler.googleapis.com
gcloud services enable secretmanager.googleapis.com
```

## 部署步骤

### 1. 设置环境变量（使用 Secret Manager）

```bash
# 创建 secrets
echo -n "postgresql://neondb_owner:npg_iUCx0dfRWMb8@ep-patient-art-ai8uxlub-pooler.c-4.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require" | \
  gcloud secrets create DATABASE_URL --data-file=-

echo -n "sk-gVHnEqRb4vR8ng6YwRvGaoauga8Uw8eM6kbrWJIkkw78YQsd" | \
  gcloud secrets create KIMI_API_KEY --data-file=-

echo -n "admin123" | \
  gcloud secrets create ADMIN_PASSWORD --data-file=-
```

### 2. 部署前端服务

```bash
cd /Users/xinkaiwang/Projects/grand-route

# 使用部署脚本
./deploy-gcloud.sh
```

### 3. 部署后台任务

```bash
# 部署 RSS 采集任务
gcloud run jobs create rss-fetcher \
  --image gcr.io/grand-route-prod/grand-route:latest \
  --command="npx" \
  --args="tsx,src/server/workers/rss-fetcher.ts" \
  --region=asia-east1 \
  --set-secrets=DATABASE_URL=DATABASE_URL:latest,KIMI_API_KEY=KIMI_API_KEY:latest

# 部署 AI 翻译任务
gcloud run jobs create ai-translator \
  --image gcr.io/grand-route-prod/grand-route:latest \
  --command="npx" \
  --args="tsx,src/server/workers/ai-translator.ts" \
  --region=asia-east1 \
  --set-secrets=DATABASE_URL=DATABASE_URL:latest,KIMI_API_KEY=KIMI_API_KEY:latest
```

### 4. 设置定时调度

```bash
# RSS 采集 - 每 15 分钟
gcloud scheduler jobs create http rss-fetcher-schedule \
  --location=asia-east1 \
  --schedule="*/15 * * * *" \
  --uri="https://asia-east1-run.googleapis.com/apis/run.googleapis.com/v1/namespaces/grand-route-prod/jobs/rss-fetcher:run" \
  --http-method=POST \
  --oauth-service-account-email=PROJECT_NUMBER-compute@developer.gserviceaccount.com

# AI 翻译 - 每 5 分钟
gcloud scheduler jobs create http ai-translator-schedule \
  --location=asia-east1 \
  --schedule="*/5 * * * *" \
  --uri="https://asia-east1-run.googleapis.com/apis/run.googleapis.com/v1/namespaces/grand-route-prod/jobs/ai-translator:run" \
  --http-method=POST \
  --oauth-service-account-email=PROJECT_NUMBER-compute@developer.gserviceaccount.com
```

## 访问应用

部署完成后，你的应用将可以通过以下 URL 访问：
```
https://grand-route-XXXXX-xx.a.run.app
```

## 成本估算

- Cloud Run（前端）: $0-5/月
- Cloud Run Jobs: $5-10/月
- Cloud Scheduler: $0.10/月
- **总计**: $5-15/月

## 监控和日志

```bash
# 查看前端日志
gcloud run services logs read grand-route --region=asia-east1

# 查看任务执行历史
gcloud run jobs executions list --job=rss-fetcher --region=asia-east1
gcloud run jobs executions list --job=ai-translator --region=asia-east1
```

## 更新部署

```bash
# 重新部署
./deploy-gcloud.sh
```

## 删除资源（如果需要）

```bash
# 删除服务
gcloud run services delete grand-route --region=asia-east1

# 删除任务
gcloud run jobs delete rss-fetcher --region=asia-east1
gcloud run jobs delete ai-translator --region=asia-east1

# 删除调度器
gcloud scheduler jobs delete rss-fetcher-schedule --location=asia-east1
gcloud scheduler jobs delete ai-translator-schedule --location=asia-east1
```
