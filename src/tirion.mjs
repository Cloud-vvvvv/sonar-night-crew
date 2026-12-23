import { execFileSync } from "node:child_process";
// Tirion handoff: unsafe findings go to Sonar's coding agent headlessly
// (tirion --prompt), exactly as the hackathon tip suggests. If Tirion or
// a model is not configured, the finding is queued in the morning report
// instead of being silently dropped or faked.
export function tirionAvailable() {
  try { execFileSync("tirion", ["--version"], { timeout: 10000, encoding: "utf8" }); return true; }
  catch { return false; }
}
export function handToTirion(target, finding) {
  const prompt = `In this repo, fix exactly one issue and nothing else: ${finding.detail} (${finding.file}${finding.line ? ":" + finding.line : ""}). Run the tests afterwards. Do not commit.`;
  const out = execFileSync("tirion", ["--prompt", prompt], { cwd: target, timeout: 600000, encoding: "utf8" });
  return out.slice(-1000);
}
