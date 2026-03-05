#!/bin/bash

echo "🚀 启动伟大航路系统..."
echo ""

# 检查环境变量
if [ ! -f .env.local ]; then
    echo "❌ 错误：找不到 .env.local 文件"
    echo "请先创建 .env.local 并配置必要的环境变量"
    exit 1
fi

# 启动前端开发服务器（后台运行）
echo "📱 启动前端服务器..."
npm run dev > logs/frontend.log 2>&1 &
FRONTEND_PID=$!
echo "   前端 PID: $FRONTEND_PID"
echo "   访问地址: http://localhost:3000"
echo ""

# 等待前端启动
sleep 3

# 启动调度器（后台运行）
echo "⏰ 启动后台调度器..."
npm run scheduler > logs/scheduler.log 2>&1 &
SCHEDULER_PID=$!
echo "   调度器 PID: $SCHEDULER_PID"
echo ""

# 保存 PID 到文件
mkdir -p .pids
echo $FRONTEND_PID > .pids/frontend.pid
echo $SCHEDULER_PID > .pids/scheduler.pid

echo "✅ 系统启动完成！"
echo ""
echo "📊 服务状态："
echo "   - 前端: http://localhost:3000"
echo "   - 管理后台: http://localhost:3000/admin"
echo "   - 前端日志: logs/frontend.log"
echo "   - 调度器日志: logs/scheduler.log"
echo ""
echo "🛑 停止系统: ./stop.sh"
echo "📋 查看日志: tail -f logs/*.log"
