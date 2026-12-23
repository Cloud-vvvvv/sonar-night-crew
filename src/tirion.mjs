import { execFileSync } from "node:child_process";
import { homedir } from "node:os";
import { isAbsolute, join } from "node:path";
// S4036: never resolve tirion through PATH (a writable PATH entry could
// substitute a trojan binary). Use an absolute path: $TIRION_BIN when it
// is absolute, else the installer's default location.
const DEFAULT_TIRION = join(homedir(), ".local", "bin", "tirion");
const TIRION_BIN = isAbsolute(process.env.TIRION_BIN ?? "")
  ? process.env.TIRION_BIN : DEFAULT_TIRION;
// Tirion handoff: unsafe findings go to Sonar's coding agent headlessly
// (tirion --prompt), exactly as the hackathon tip suggests. If Tirion or
// a model is not configured, the finding is queued in the morning report
// instead of being silently dropped or faked.
export function tirionAvailable() {
  try { execFileSync(TIRION_BIN, ["--version"], { timeout: 10000, encoding: "utf8" }); return true; }
  catch { return false; }
}
export function handToTirion(target, finding) {
  const prompt = `In this repo, fix exactly one issue and nothing else: ${finding.detail} (${finding.file}${finding.line ? ":" + finding.line : ""}). Run the tests afterwards. Do not commit.`;
  const out = execFileSync(TIRION_BIN, ["--prompt", prompt], { cwd: target, timeout: 600000, encoding: "utf8" });
  return out.slice(-1000);
}
