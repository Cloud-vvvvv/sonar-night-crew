# Tirion 会话提示词（Wei/助手在 Tirion 里粘贴，录屏进演示视频）
前置：装 Tirion（官网桌面版或终端版），选模型（Ollama 本地免费 / 免费档 API /
已有 ChatGPT·Copilot 订阅）。在空文件夹打开 Tirion，先粘官方起步提示词的
本项目版，再逐条发后续指令，每条等它做完、看 SonarQube 检查结果再发下一条。

## 第一条（起步）
Create a new Node.js project for an Omega agent team called Sonar Night Crew.
Install @future-agi/omega-core, @future-agi/omega-sdk and
@future-agi/omega-memory from npm (never install anything from the @omega
scope). Use github.com/future-agi/omega as the reference, especially
examples/cookbook/39-crash-safe-workflow and
examples/cookbook/41-nightly-scheduled-agent. Build a crew that does the
tech-debt chore overnight on a target repo: a Scout agent finds unused
imports, trailing whitespace, missing final newlines, TODOs and
README/package.json docs drift, and reads open issues and the quality gate
from SonarQube Cloud; a Fixer agent applies one safe mechanical fix per
15-minute pass and hands unsafe findings to Tirion via `tirion --prompt`;
a Verifier agent runs the target repo's tests after each fix and reverts
on failure; a Reporter agent writes a morning report. Save progress to
disk atomically after every pass so a restarted process resumes without
repeating finished work, and write a hash-chained timestamped log with
60-second heartbeats to a runs/ folder. Add a README, .env.example, MIT
LICENSE and node:test tests. Plan first, then build, and keep the
SonarQube checks passing.

## 后续指令（逐条）
1. Add scripts/pull-the-plug.sh: start the crew, kill -9 it mid-shift,
   restart with the same run-id, and show the log chain verifies and no
   completed fix repeats.
2. Make Scout rank SonarQube issues by severity and have Fixer attempt the
   safest Sonar issue first each pass; log the quality gate before/after.
3. Add a morning-report generator that is short, honest about failures,
   and a little funny. Include shift start/end, passes, resumes.
4. Review src/ for SonarQube issues and fix everything the quality gate
   flags on the main branch. Run the tests after each change.
