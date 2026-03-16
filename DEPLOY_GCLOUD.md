# Google Cloud 部署指南

## 当前部署架构

- `Cloud Run Service`：对外提供前端与 API
- `Cloud Run Jobs`：运行 RSS 采集与 AI 翻译
- `Cloud Scheduler`：每 5 分钟触发两个后台任务
- `Secret Manager`：保存 `DATABASE_URL`、`KIMI_API_KEY`、`ADMIN_PASSWORD`
- `Artifact Registry`：保存构建镜像

## 前置条件

1. 已安装并登录 `gcloud`
2. 已设置当前项目：`gcloud config set project YOUR_PROJECT_ID`
3. 本地存在 `.env.local`，至少包含：

```env
DATABASE_URL=your_database_url
KIMI_API_KEY=your_kimi_api_key
ADMIN_PASSWORD=your_admin_password
```

## 一次性初始化

```bash
cd /Users/xinkaiwang/Projects/grand-route
./setup-gcloud.sh
```

该脚本会：

- 启用 `Cloud Run / Cloud Build / Artifact Registry / Cloud Scheduler / Secret Manager`
- 把 `.env.local` 中的关键环境变量同步到 `Secret Manager`

## 正式部署

```bash
cd /Users/xinkaiwang/Projects/grand-route
./deploy-gcloud.sh
```

默认配置：

- 区域：`asia-east1`
- Cloud Run 服务：`grand-route`
- RSS 任务：`grand-route-rss-fetcher`
- 翻译任务：`grand-route-ai-translator`

如需自定义，可通过环境变量覆盖：

```bash
REGION=asia-east1 SERVICE_NAME=grand-route ./deploy-gcloud.sh
```

## 部署完成后

可查看：

```bash
# 服务地址
 gcloud run services describe grand-route --region=asia-east1 --format='value(status.url)'

# 服务日志
 gcloud run services logs read grand-route --region=asia-east1

# Jobs 列表
 gcloud run jobs list --region=asia-east1

# 调度器列表
 gcloud scheduler jobs list --location=asia-east1
```

## 更新部署

代码更新后重新执行：

```bash
./deploy-gcloud.sh
```

## 删除资源

```bash
gcloud run services delete grand-route --region=asia-east1
gcloud run jobs delete grand-route-rss-fetcher --region=asia-east1
gcloud run jobs delete grand-route-ai-translator --region=asia-east1
gcloud scheduler jobs delete grand-route-rss-fetcher-schedule --location=asia-east1
gcloud scheduler jobs delete grand-route-ai-translator-schedule --location=asia-east1
```

## 安全提醒

如果历史文档中出现过真实密钥，请立即在对应平台执行轮换：

- `DATABASE_URL`
- `KIMI_API_KEY`
- `ADMIN_PASSWORD`
