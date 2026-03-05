#!/bin/bash

echo "🛑 停止伟大航路系统..."
echo ""

# 读取 PID 文件
if [ -f .pids/frontend.pid ]; then
    FRONTEND_PID=$(cat .pids/frontend.pid)
    echo "停止前端服务器 (PID: $FRONTEND_PID)..."
    kill $FRONTEND_PID 2>/dev/null || echo "   前端进程已停止"
    rm .pids/frontend.pid
fi

if [ -f .pids/scheduler.pid ]; then
    SCHEDULER_PID=$(cat .pids/scheduler.pid)
    echo "停止调度器 (PID: $SCHEDULER_PID)..."
    kill $SCHEDULER_PID 2>/dev/null || echo "   调度器进程已停止"
    rm .pids/scheduler.pid
fi

# 清理可能残留的进程
pkill -f "next dev" 2>/dev/null
pkill -f "scheduler.ts" 2>/dev/null

echo ""
echo "✅ 系统已停止"
