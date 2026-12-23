# Sonar Night Crew — 方案与排期

## 一句话
Omega agent 队通宵清技术债：Scout 扫仓库+读 SonarQube 问题 → Fixer 每轮修一个
安全项、不安全的交 Tirion（tirion --prompt）→ Verifier 跑目标仓库测试、
不过就回滚 → Reporter 留晨间报告。冲 Best 档结合分（改动经 Tirion、
测试+质量门把关才保留）+ 晨间报告奖。

## 无人运行设计（已本地试跑验证）
- 每 15 分钟一轮 pass，60 秒心跳；正式跑 375 分钟（6h+余量）。
- 证明链：hash 链 JSONL 日志（每行含上一行 sha256，篡改可检）+ 原子状态文件
  + Omega FileDurableRunStore 每轮 checkpoint + 晨间报告起止时间。
  建议正式跑时每轮自动 git commit 并 push runs/（外部时间戳，防造假质疑）。
- 拔电续跑：completed/failed/queued 的 finding id 持久化，重启同 run-id
  跳过已完成、不重做；kill -9 试跑已验证（resumes=1，链完整）。
- 安全边界：只自动修机械项（行尾空格/文件尾换行/未用 import），修后必跑
  目标测试，不过回滚；TODO/文档漂移等判断项只排队交 Tirion 或报晨间报告。

## 模型决策（Wei 拍板，零费用）
1. 现状默认：Omega keyless echo provider——能跑通全流程、零费用，但 agent
   不做真推理，Omega 25 分会吃亏，评委看代码能看出来（README 已如实写）。
2. Ollama 本地免费模型：本机 VM 可用内存约 1.3GB，跑不动像样模型；
   Wei 自己电脑若 ≥16GB 可装 qwen2.5-coder 7B，Tirion+Omega 共用。
3. 免费档 API（Groq/OpenRouter 等 31 家 provider 之一）：须 Wei 注册拿 key，
   内地可用性未核实；任何要绑卡/付费的立即停。
推荐：先按 1 跑通报名/仓库/质量门，模型有免费路子再切 OMEGA_MODEL 一行配置。

## Tirion 合规（重要，不造假）
规则要求 Tirion 是主要构建工具、视频要拍 Tirion 建项目。本脚手架由 Muse
（其他 AI 工具）起草，README 已按规则披露。正式提交前须真实跑 Tirion 会话
重构/扩展本项目（提示词见 TIRION-PROMPT.md），保留会话画面进演示视频；
不能把 Muse 写的代码冒充 Tirion 写的。

## 排期（倒排，截止 12-24 02:29 北京时间）
- 12-19：Wei 注册 WeMakeDevs + 建公开 GitHub 仓库 + SonarQube Cloud 连仓库
  过质量门 + 装 Tirion 定模型（助手陪跑/代填普通字段，登录 Wei 本人）。
- 12-20~21：Tirion 会话建项目、接真实目标仓库（建议 Wei 自己的公开仓库
  clone，如 tingxie/flatclass；或 sample-service）、补 Sonar 问题驱动修复。
- 12-22 晚或 12-23 上午：Wei 确认后启动 6h+ 正式无人跑（最晚 12-23 18:00
  前启动，留视频+提交缓冲）；期间谁都不碰。
- 跑完：拔电演示录制（与 6h 跑分开，官方博客同建议）+ 剪 ≤3 分钟视频
  + 反馈表 + Wei 确认后提交。社媒双帖可选（键盘奖，要发 X/LinkedIn）。
