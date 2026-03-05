# Vercel 部署指南

## 前置准备

1. **GitHub 账号**：确保你的项目已推送到 GitHub
2. **环境变量**：准备好以下环境变量的值
   - `DATABASE_URL`
   - `KIMI_API_KEY`
   - `ADMIN_PASSWORD`

## 部署步骤

### 1. 访问 Vercel

打开浏览器访问：https://vercel.com

### 2. 登录/注册

- 点击右上角 "Sign Up" 或 "Log In"
- 选择 "Continue with GitHub"
- 授权 Vercel 访问你的 GitHub 账号

### 3. 导入项目

1. 登录后，点击 "Add New..." → "Project"
2. 在 "Import Git Repository" 页面，找到 `grand-route` 项目
3. 点击项目旁边的 "Import" 按钮

### 4. 配置项目

在 "Configure Project" 页面：

#### 4.1 项目设置
- **Project Name**: `grand-route`（可自定义）
- **Framework Preset**: Next.js（应该自动检测）
- **Root Directory**: `./`（保持默认）

#### 4.2 环境变量

点击 "Environment Variables" 展开，添加以下变量：

**DATABASE_URL**
```
Key: DATABASE_URL
Value: postgresql://neondb_owner:npg_iUCx0dfRWMb8@ep-patient-art-ai8uxlub-pooler.c-4.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require
```

**KIMI_API_KEY**
```
Key: KIMI_API_KEY
Value: sk-gVHnEqRb4vR8ng6YwRvGaoauga8Uw8eM6kbrWJIkkw78YQsd
```

**ADMIN_PASSWORD**
```
Key: ADMIN_PASSWORD
Value: admin123
```

### 5. 开始部署

1. 确认所有配置正确
2. 点击 "Deploy" 按钮
3. 等待构建完成（通常 2-3 分钟）

### 6. 部署完成

部署成功后，你会看到：
- 🎉 成功页面
- 访问 URL（格式：`https://grand-route-xxx.vercel.app`）
- 点击 "Visit" 或 URL 即可访问你的应用

## 访问应用

- **主页**：`https://your-project.vercel.app`
- **管理后台**：`https://your-project.vercel.app/admin`
- **管理员密码**：`admin123`

## 后续配置

### 自动部署

Vercel 已自动配置 CI/CD：
- 每次 `git push` 到 `main` 分支会自动部署到生产环境
- 其他分支的 push 会创建预览部署

### 自定义域名（可选）

1. 在 Vercel 项目页面，点击 "Settings" → "Domains"
2. 添加你的自定义域名
3. 按照提示配置 DNS 记录

### 查看日志

1. 在 Vercel 项目页面，点击 "Deployments"
2. 选择一个部署，点击 "View Function Logs"
3. 可以实时查看应用日志

## 注意事项

### RSS 采集和 AI 翻译

⚠️ **重要**：Vercel 部署后，RSS 采集和 AI 翻译的定时任务需要额外配置：

**方案 1：使用 Vercel Cron Jobs（推荐）**

创建 `vercel.json` 文件：

```json
{
  "crons": [
    {
      "path": "/api/cron/rss-fetcher",
      "schedule": "*/15 * * * *"
    },
    {
      "path": "/api/cron/ai-translator",
      "schedule": "*/5 * * * *"
    }
  ]
}
```

然后创建对应的 API 路由：
- `src/app/api/cron/rss-fetcher/route.ts`
- `src/app/api/cron/ai-translator/route.ts`

**方案 2：使用外部 Cron 服务**

使用 cron-job.org 或 EasyCron 等服务定时调用你的 API 端点。

### 环境变量更新

如需更新环境变量：
1. 进入项目 Settings → Environment Variables
2. 修改或添加变量
3. 点击 "Redeploy" 重新部署

## 故障排查

### 构建失败

1. 查看构建日志：Deployments → 选择失败的部署 → View Build Logs
2. 检查 TypeScript 错误
3. 确认所有依赖已正确安装

### 运行时错误

1. 查看 Function Logs
2. 检查环境变量是否正确设置
3. 确认数据库连接正常

### 数据库连接问题

- 确保 `DATABASE_URL` 正确
- Neon 数据库需要允许来自 Vercel 的连接（默认已允许）

## 成本

- **Hobby 计划**：完全免费
  - 100GB 带宽/月
  - 无限部署
  - 自动 HTTPS
  - 全球 CDN

- **Pro 计划**：$20/月（如需更多资源）

## 下一步

部署成功后，你可以：

1. ✅ 访问应用并测试功能
2. ✅ 登录管理后台（/admin）
3. ✅ 配置定时任务（如果需要）
4. ✅ 设置自定义域名（可选）
5. ✅ 监控应用性能和日志

---

**需要帮助？**
- Vercel 文档：https://vercel.com/docs
- Next.js 部署指南：https://nextjs.org/docs/deployment
