# 伟大航路 (Grand Route)

全球科技资讯聚合系统 - 自动采集、AI翻译、智能分类的科技新闻平台

## 📋 项目简介

伟大航路是一个基于 Next.js 的全自动科技资讯聚合系统，从 64 个全球顶级科技媒体源自动采集内容，使用 Kimi AI 进行翻译和分类，以优雅的时间线界面展示。

### 核心特性

- 🌍 **64个信息源** - 覆盖全球主流科技媒体（46个直接RSS + 18个RSSHub源）
- 🤖 **AI智能处理** - 使用 Kimi API 自动翻译和分类
- 🔥 **突发新闻** - AI自动识别重要/紧急新闻，侧边栏实时展示
- 🔍 **全文搜索** - 支持中英文标题和摘要的实时搜索
- 🧩 **事件聚合** - 自动把多源同题报道折叠为单个事件簇
- 👨‍💼 **管理后台** - 密码保护的信源和分类管理面板
- ⏰ **自动调度** - RSS采集每5分钟调度一次（按信源轮询频率执行），AI翻译每5分钟
- 🚀 **一键部署** - 支持本地和Google Cloud部署

## 🛠 技术栈

- **前端**: Next.js 16 + React 19 + Tailwind CSS + Framer Motion
- **后端**: Node.js + TypeScript + tRPC
- **数据库**: PostgreSQL (Neon Serverless) + Drizzle ORM
- **AI**: Kimi (Moonshot AI) - OpenAI兼容API
- **调度**: node-cron
- **部署**: Google Cloud Run + Cloud Run Jobs + Cloud Scheduler

## 📦 安装

### 前置要求

- Node.js 20+
- PostgreSQL 数据库（推荐使用 Neon）
- Kimi API Key

### 本地开发

1. **克隆项目**
```bash
git clone <repository-url>
cd grand-route
```

2. **安装依赖**
```bash
npm install
```

3. **配置环境变量**

创建 `.env.local` 文件：

```env
# 数据库连接
DATABASE_URL=postgresql://user:password@host/database

# Kimi API Key
KIMI_API_KEY=sk-your-kimi-api-key

# 管理员密码
ADMIN_PASSWORD=admin123
```

4. **初始化数据库**

```bash
# 推送数据库架构
npm run db:push

# 导入信息源数据
npm run db:seed

# 创建搜索与时间线优化索引
npm run db:optimize
npm run db:rebuild-clusters
```

5. **启动开发服务器**

```bash
npm run dev
```

访问 [http://localhost:3000](http://localhost:3000)

## 🚀 使用指南

### 一键启动（推荐）

使用启动脚本自动启动前端和后台调度器：

```bash
# 启动系统
./start.sh

# 停止系统
./stop.sh
```

启动后：
- 前端: http://localhost:3000
- 管理后台: http://localhost:3000/admin
- 日志: `logs/frontend.log` 和 `logs/scheduler.log`

### 手动启动

```bash
# 启动前端
npm run dev

# 启动调度器（另一个终端）
npm run scheduler

# 手动执行任务
npm run fetch        # RSS采集
npm run translate    # AI翻译
npm run db:optimize          # 创建分页/搜索优化索引
npm run db:rebuild-clusters  # 重建历史事件簇
```

### 管理后台

访问 `/admin` 进入管理后台：

- **默认密码**: admin123
- **功能**:
  - 信息源管理（添加/编辑/删除/启用禁用）
  - 分类管理（添加/编辑/删除）
  - 按分类查看信息源

## 📊 数据库架构

### 主要表结构

- `sources` - 信息源配置
- `categories` - 分类配置
- `articles` - 文章数据
- `breaking_news` - 突发新闻（已废弃，改用AI自动识别）

### 数据库操作

```bash
# 生成迁移
npm run db:generate

# 推送架构
npm run db:push

# 打开数据库管理界面
npm run db:studio

# 创建/刷新性能优化索引
npm run db:optimize
npm run db:rebuild-clusters
```

## 🌐 部署

### Google Cloud 部署（推荐）

详细部署指南请查看 [DEPLOY_GCLOUD.md](./DEPLOY_GCLOUD.md)

**快速部署**:

```bash
# 1. 安装 Google Cloud CLI
brew install google-cloud-sdk

# 2. 登录并设置项目
gcloud auth login
gcloud config set project YOUR_PROJECT_ID

# 3. 启用必要的API
gcloud services enable run.googleapis.com
gcloud services enable cloudbuild.googleapis.com
gcloud services enable cloudscheduler.googleapis.com

# 4. 一键部署
./deploy-gcloud.sh
```

**架构**:
- Cloud Run: 前端服务
- Cloud Run Jobs: RSS采集器 + AI翻译器
- Cloud Scheduler: 定时任务触发

**成本**: 约 $5-15/月

### 其他部署选项

- **Vercel**: 适合前端，但需要单独部署后台任务
- **Docker**: 使用提供的 Dockerfile 部署到任何容器平台
- **VPS**: 使用 start.sh 脚本在任何 Linux 服务器上运行

## 🔧 开发

### 项目结构

```
grand-route/
├── src/
│   ├── app/              # Next.js App Router
│   │   ├── page.tsx      # 主页
│   │   ├── admin/        # 管理后台
│   │   └── api/          # API路由
│   ├── components/       # React组件
│   │   ├── ArticleCard.tsx
│   │   ├── BreakingSidebar.tsx
│   │   └── SearchModal.tsx
│   ├── server/
│   │   ├── db/           # 数据库配置
│   │   ├── routers/      # tRPC路由
│   │   └── workers/      # 后台任务
│   │       ├── rss-fetcher.ts
│   │       ├── ai-translator.ts
│   │       └── scheduler.ts
│   └── lib/              # 工具函数
├── scripts/              # 脚本
│   ├── start.sh          # 启动脚本
│   └── stop.sh           # 停止脚本
├── Dockerfile            # Docker配置
└── deploy-gcloud.sh      # GCloud部署脚本
```

### 添加新信息源

1. 编辑 `src/server/db/seed.ts`
2. 在 `sources` 数组中添加新源
3. 运行 `npm run db:seed`

或通过管理后台添加。

### 自定义AI提示词

编辑 `src/server/workers/ai-translator.ts` 中的 `systemPrompt` 和 `userPrompt`。

### 调整调度频率

编辑 `src/server/workers/scheduler.ts` 中的 cron 表达式：

```typescript
// RSS采集 - 每15分钟
cron.schedule('*/15 * * * *', ...)

// AI翻译 - 每5分钟
cron.schedule('*/5 * * * *', ...)
```

## 🐛 故障排查

### 常见问题

**1. 数据库连接失败**
- 检查 `DATABASE_URL` 是否正确
- 确认数据库服务正在运行
- 检查网络连接和防火墙设置

**2. AI翻译失败**
- 验证 `KIMI_API_KEY` 是否有效
- 检查 API 配额是否用尽
- 查看 `logs/scheduler.log` 获取详细错误

**3. RSS采集无数据**
- 检查信息源是否可访问
- 验证 RSS URL 是否有效
- 某些源可能需要代理或特殊配置

**4. 前端构建失败**
- 删除 `.next` 目录: `rm -rf .next`
- 清除 node_modules: `rm -rf node_modules && npm install`
- 检查 Node.js 版本是否为 20+

### 查看日志

```bash
# 前端日志
tail -f logs/frontend.log

# 调度器日志
tail -f logs/scheduler.log

# Google Cloud 日志
gcloud run services logs read grand-route --region=asia-east1
```

## 📝 API文档

### tRPC路由

- `article.getAll` - 获取文章列表（支持分页和分类过滤）
- `article.getBreakingNews` - 获取突发新闻
- `article.search` - 搜索文章
- `admin.verifyPassword` - 验证管理员密码
- `admin.getSources` - 获取信息源列表
- `admin.addSource` - 添加信息源
- `admin.updateSource` - 更新信息源
- `admin.deleteSource` - 删除信息源
- `admin.toggleSource` - 启用/禁用信息源
- `admin.getCategories` - 获取分类列表
- `admin.addCategory` - 添加分类
- `admin.updateCategory` - 更新分类
- `admin.deleteCategory` - 删除分类

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

MIT License

## 🙏 致谢

- [Next.js](https://nextjs.org/) - React框架
- [Kimi AI](https://www.moonshot.cn/) - AI翻译服务
- [Neon](https://neon.tech/) - Serverless PostgreSQL
- [RSSHub](https://docs.rsshub.app/) - RSS聚合服务
- [Tailwind CSS](https://tailwindcss.com/) - CSS框架

---

**作者**: 王新凯
**项目文档**: 查看 `71临时探索_选题监测系统/` 目录获取详细技术文档

## 🆕 1.0 版本更新

- 前端首页升级为 **左侧单列时间线 + 右侧 24 小时重磅精选** 的双栏结构
- 时间线改为 **最左固定时间轴 + 右侧单列竖排事件卡片**，更适合连续浏览
- 重磅区域按 **AI 重要性判断 + 同题簇规模 + 时效性** 综合排序，稳定展示过去 24 小时内最值得关注的 20 条新闻
- 同题簇事件支持在前端 **展开全部信源**，可直接点开每一篇报道
- 首页和后台统一显示 **Grand Route 1.0** 版本信息
- 管理后台顶部新增 **后台程序启动 / 暂停** 控制

## ♾️ 常驻运行与自动拉起

本地关闭浏览器后，后台调度器仍可继续运行；如果希望 **电脑开机后自动恢复**，或后续部署到云服务器后保持不间断运行，建议使用 PM2。

### 生产环境推荐方案

```bash
npm run build
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup
```

说明：

- `grand-route-web`：前端服务
- `grand-route-scheduler`：RSS 采集与 AI 翻译调度器
- 管理后台中的“启动 / 暂停”按钮会控制调度器是否执行任务
- 若服务意外退出，PM2 会自动拉起

### 本地开发说明

- 前端：`npm run dev`
- 调度器：`npm run scheduler`
- 也可以在管理后台顶部直接点击“启动 / 恢复”来拉起调度器
