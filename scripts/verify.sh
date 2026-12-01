#!/bin/bash
# 全站谓词的固定入口：类型检查 + 测试 + 构建落盘，供审计复核
set -e
cd "$(dirname "$0")/.."
LOG=".audit/verify.log"
{
  echo "== $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  npm run typecheck 2>&1 | tail -1
  npm run test 2>&1 | grep -E "Test Files|Tests "
  npm run build 2>&1 | tail -2
} >> "$LOG"
cat "$LOG" | tail -5
