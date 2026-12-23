# Night Shift 规则核实（2026-12-18 晚，官方页原文）
来源：https://www.wemakedevs.org/hackathons/nightshift 及 /rules（当晚抓取）
主办：WeMakeDevs，赞助 Sonar + Future AGI。线上，全球可参加，单人或≤4人队，每人只能在一个队。

## 做什么
挑一个反复出现的无聊开发杂活，建一支小 agent 队通宵无人做完：
**必须用 Tirion（Sonar 编程 agent）建项目 + agent 必须跑在 Omega（Future AGI 开源框架）上**，只用一个不能获奖。
Tirion 须是主要构建工具；可用其他 AI 工具但须在 README 列明。
代码/agent/SonarQube 项目须在比赛期内创建（12-17 00:01 IST 起）；可提前规划。
目标须是真实有权使用的仓库（自己的/fork 开源/示例应用均可），禁用雇主代码数据。

## 无人运行怎么证明
- agent 连续无人值守 ≥6 小时（比赛期内），提交运行日志，日志须显示时间戳；
  agent 提问可以，但回答即算"碰了"。
- 拔电测试：演示中中途停掉程序再启动，须从上次保存步骤续跑、不重做已完成工作；
  前几名决赛选手评委亲自试拔电。
- 造假日志/摆拍演示/回收旧项目 = 取消资格。

## 提交物（5 样）
1. 公开 GitHub 仓库（比赛期新建，开源许可证+README，无密钥）
2. SonarQube Cloud 项目链接，主分支质量门通过（不得改弱质量门；公开项目免费）
3. ≥6 小时无人运行日志（官方建议放仓库 runs/）
4. ≤3 分钟演示视频：Tirion 建项目 + agent 工作 + 拔电测试
5. Tirion/Omega 反馈表
可选：X+LinkedIn 双帖（键盘奖，须截止前发、提交时附链接）；star Omega 抽 HomeView。

## 奖金与评分
现金 $3,500/3 名：双工具最佳 $1,500、Tirion 最佳 $1,000、Omega 最佳 $1,000（每队最多拿一个现金奖）。
奖金：最佳晨间报告 AirPods 5（每位队员）、最佳社媒帖 Keychron 键盘、star 抽 HomeView；
实物寄不到的国家给等值现金（原文：If we can't ship a prize to your country, you get the cash value instead）。
评分 100 分：Tirion/SonarQube 使用 25（Sonar 评）+ Omega 使用 25（Future AGI 评）
+ 双工具结合 20 + 真实团队愿不愿留它跑 20 + 演示视频 10；同分比结合分。
结合分三档：Good=用了双工具；Better=agent 读 SonarQube 结果并行动；
Best=每个代码改动交 Tirion、SonarQube 通过才合并。
**领奖通道：官方页未写现金如何发放（银行/PayPal/Wise 均未提）——未核实，报名后须问主办方。**

## 费用
免费：Tirion beta 免费、Omega 开源、SonarQube Cloud 公开项目免费；
**模型用量自付**，或用 Ollama/LM Studio 免费本地模型。← 零费用路线的关键卡点。

## 截止
2026-12-23 23:59 IST = **北京时间 2026-12-24 02:29**（已用 date 换算核对）。
⚠️ 搜索摘要显示已注册 3,223 人——并不冷门，3 个现金名额，胜率要如实看低；
门槛（双工具+6h 日志+拔电+质量门）会筛掉大量只注册不交的人，实际有效提交数未知。
