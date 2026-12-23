import { writeFileSync } from "node:fs";
// Reporter agent: the morning handover. Short and honest — what was fixed,
// what failed and was reverted, what needs a human. (Bonus prize bait.)
export function writeMorningReport(path, state, logSummary) {
  const lines = [
    `# 🌙 Morning Report — Night Shift run ${state.runId}`,
    ``,
    `**Shift:** ${state.startedAt} → ${new Date().toISOString()} · **Passes:** ${state.passes} · **Resumes after crash:** ${state.resumes}`,
    `**Log:** ${logSummary.entries} hash-chained entries over ${logSummary.spanHours}h, ${logSummary.heartbeats} heartbeats, chain ${logSummary.ok ? "✅ verified" : "❌ BROKEN"}.`,
    ``,
    `## ✅ Fixed while you slept (${state.completed.length})`,
    ...(state.completed.length ? state.completed.map((c) => `- \`${c.kind}\` in ${c.file}${c.line ? ":" + c.line : ""} — ${c.detail} (tests passed after fix)`) : ["- Nothing needed fixing. Suspicious. We checked twice."]),
    ``,
    `## ↩️ Tried, tests objected, reverted (${state.failed.length})`,
    ...(state.failed.length ? state.failed.map((c) => `- \`${c.kind}\` in ${c.file} — ${c.detail}`) : ["- None. The crew behaved."]),
    ``,
    `## 🙋 Needs you / queued for Tirion (${state.queuedForTirion.length})`,
    ...(state.queuedForTirion.length ? state.queuedForTirion.map((c) => `- ${c.file}${c.line ? ":" + c.line : ""} — ${c.detail}`) : ["- Nothing. Coffee first."]),
    ``,
    `> No human touched this run. Every step is in the hash-chained log; pull the plug and we resume from the last checkpoint without redoing finished work.`,
  ];
  writeFileSync(path, lines.join("\n") + "\n");
}
