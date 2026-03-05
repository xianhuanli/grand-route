#!/bin/bash

# Google Cloud 设置脚本
# 使用方法: ./setup-gcloud.sh

set -e

echo "🔧 Google Cloud 设置向导"
echo ""

# 加载 gcloud
source /Users/xinkaiwang/Downloads/google-cloud-sdk/path.zsh.inc

# 1. 登录
echo "📝 步骤 1/4: 登录 Google Cloud"
echo "即将打开浏览器进行登录..."
gcloud auth login

echo ""
echo "✅ 登录成功"
echo ""

# 2. 创建或选择项目
echo "📦 步骤 2/4: 设置项目"
echo ""
echo "选择一个选项:"
echo "  1) 创建新项目 grand-route-prod"
echo "  2) 使用现有项目"
read -p "请输入选项 (1 或 2): " project_choice

if [ "$project_choice" = "1" ]; then
    echo "创建新项目..."
    gcloud projects create grand-route-prod --name="Grand Route" || echo "项目可能已存在"
    PROJECT_ID="grand-route-prod"
else
    echo "可用的项目:"
    gcloud projects list
    echo ""
    read -p "请输入项目 ID: " PROJECT_ID
fi

echo "设置当前项目为: $PROJECT_ID"
gcloud config set project $PROJECT_ID

echo ""
echo "✅ 项目设置完成"
echo ""

# 3. 启用 API
echo "🔌 步骤 3/4: 启用必要的 API"
echo "这可能需要几分钟..."
echo ""

gcloud services enable run.googleapis.com
echo "  ✓ Cloud Run API"

gcloud services enable cloudbuild.googleapis.com
echo "  ✓ Cloud Build API"

gcloud services enable cloudscheduler.googleapis.com
echo "  ✓ Cloud Scheduler API"

gcloud services enable secretmanager.googleapis.com
echo "  ✓ Secret Manager API"

echo ""
echo "✅ API 启用完成"
echo ""

# 4. 设置环境变量
echo "🔐 步骤 4/4: 设置环境变量"
echo ""

# 从 .env.local 读取
if [ -f .env.local ]; then
    echo "从 .env.local 读取环境变量..."

    DATABASE_URL=$(grep DATABASE_URL .env.local | cut -d '=' -f2-)
    KIMI_API_KEY=$(grep KIMI_API_KEY .env.local | cut -d '=' -f2-)
    ADMIN_PASSWORD=$(grep ADMIN_PASSWORD .env.local | cut -d '=' -f2-)

    # 创建 secrets
    echo "创建 Secret Manager secrets..."

    echo -n "$DATABASE_URL" | gcloud secrets create DATABASE_URL --data-file=- 2>/dev/null || \
        echo -n "$DATABASE_URL" | gcloud secrets versions add DATABASE_URL --data-file=-
    echo "  ✓ DATABASE_URL"

    echo -n "$KIMI_API_KEY" | gcloud secrets create KIMI_API_KEY --data-file=- 2>/dev/null || \
        echo -n "$KIMI_API_KEY" | gcloud secrets versions add KIMI_API_KEY --data-file=-
    echo "  ✓ KIMI_API_KEY"

    echo -n "$ADMIN_PASSWORD" | gcloud secrets create ADMIN_PASSWORD --data-file=- 2>/dev/null || \
        echo -n "$ADMIN_PASSWORD" | gcloud secrets versions add ADMIN_PASSWORD --data-file=-
    echo "  ✓ ADMIN_PASSWORD"

    echo ""
    echo "✅ 环境变量设置完成"
else
    echo "⚠️  未找到 .env.local 文件"
    echo "请确保 .env.local 文件存在并包含必要的环境变量"
fi

echo ""
echo "🎉 Google Cloud 设置完成！"
echo ""
echo "📊 当前配置:"
echo "  项目: $PROJECT_ID"
echo "  区域: asia-east1"
echo ""
echo "🚀 下一步:"
echo "  运行部署脚本: ./deploy-gcloud.sh"
echo ""
