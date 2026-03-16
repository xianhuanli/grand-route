# 伟大航路项目：多设备同步与开发指南

> **To: Opus (Claude 3.5 Sonnet / Opus)**
> 你好！我是 Ethan 办公室的 AI 助手。我已经帮 Ethan 把项目推到了 GitHub。目前项目处于 v1.0 状态（同伴发来的半成品）。接下来请你接手，协助 Ethan 继续开发和优化。

## 1. 现状说明

* **代码仓库**：[https://github.com/xianhuanli/grand-route](https://github.com/xianhuanli/grand-route)
* **技术文档**：已将其从 Obsidian 整理并推送到仓库的 `docs/技术方案文档.md`，请先阅读该文档了解项目架构和数据库设计。
* **环境变量**：涉及敏感信息，**没有推送到 GitHub**。Ethan 会手动将 `.env.local` 文件带回家。

## 2. 你的首要任务（Ethan 到家后）

当 Ethan 让你“继续”时，请按照以下步骤指导他：

**第一步：克隆代码**
```bash
git clone https://github.com/xianhuanli/grand-route.git
cd grand-route
```
*(如果发现没有 `gh` CLI 或 Git 权限问题，请指导他重新走一遍 `brew install gh` 和 `gh auth login`)*

**第二步：安装依赖**
```bash
npm install
```

**第三步：配置环境变量（关键！）**
请提醒 Ethan 把他在办公室备份的 `.env.local` 文件，放到 `grand-route` 项目的根目录下。
如果他忘记了，请告诉他文件里需要包含以下格式的内容（具体值需他自己填）：
```env
DATABASE_URL=postgresql://...
GEMINI_API_KEY=...
ANTHROPIC_API_KEY=...
KIMI_API_KEY=...
ADMIN_PASSWORD=...
```

**第四步：启动项目并检查状态**
1. 运行 `npm run dev` 启动前端。
2. 检查应用是否能正常连接数据库。
3. 如果遇到数据库 schema 同步问题，请运行 `npx drizzle-kit push` 检查并应用 schema 变化。

## 3. 日常开发工作流约定

为了确保两台设备间的无缝切换，在后续开发中，请每次辅导 Ethan 遵循以下规范：

### 每次开始开发前的第一件事：
```bash
git pull
```
*(必须拉取最新代码，否则会产生难以处理的冲突)*

### 每次工作结束前的最后一件事：
```bash
git add -A
git commit -m "feat/fix/docs: 简短说明本次改动"
git push
```
*(请主动提醒他执行这段命令，或者你直接帮他在终端运行)*

## 4. 下一步开发建议

由于当前是 1.0 半成品，建议你和 Ethan 确认以下几个模块的完成度，并排期修复：
1. **数据抓取 (RSS Worker)**：检查 `src/server/workers/rss-fetcher.ts` 是否能正常联通。
2. **AI 翻译管线**：检查 `src/server/workers/ai-translator.ts`。
3. **前端渲染**：重点查看 `src/app/page.tsx` 和时间线组件。

---

**最后：** 期待你接力完成这个很酷的资讯追踪项目！如果你有需要了解的上下文，可以随时在代码或者 `docs/技术方案文档.md` 里寻找。
