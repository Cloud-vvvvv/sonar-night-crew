# 演示视频脚本（≤3 分钟，录屏+配音/字幕）
0:00-0:20 钩子：晨间报告特写。"昨晚我睡觉时，这支 agent 队修了 N 处技术债，
  回滚了 1 处，剩下的排队等我。"亮仓库+SonarQube 质量门绿。
0:20-1:00 Tirion 建项目：录屏回放 Tirion 会话（提示词→计划→建 crew→
  SonarQube 检查通过），字幕点明 Tirion 是主要构建工具。
1:00-1:40 agent 干活：终端跑一轮 pass（Scout 发现→Fixer 修→Verifier 测试
  通过→checkpoint），切 SonarQube 问题列表与质量门。
1:40-2:30 拔电测试：跑 scripts/pull-the-plug.sh，kill -9 后重启同 run-id，
  画面停在 RESUMED + 已完成修复不重做 + 日志链验证 ✅。
2:30-3:00 6 小时证据+晨间报告：verify-log 输出（span ≥6h、心跳数、链完整）
  与 runs/ 日志时间戳，收尾晨间报告全文。字幕：零费用、测试把关、无人值守。
