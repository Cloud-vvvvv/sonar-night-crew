import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
// Verifier agent: the target's own test suite is the gate. A fix that
// breaks tests is reverted and reported, never kept.
export function runTests(target) {
  if (!existsSync(join(target, "test")) && !existsSync(join(target, "tests")))
    return { ran: false, ok: true, note: "no test dir; fix kept only if mechanical" };
  try {
    const out = execFileSync(process.execPath, ["--test"], { cwd: target, timeout: 120000, encoding: "utf8" });
    const pass = out.match(/pass (\d+)/)?.[1], fail = out.match(/fail (\d+)/)?.[1];
    return { ran: true, ok: true, pass: Number(pass ?? 0), fail: Number(fail ?? 0) };
  } catch (e) {
    return { ran: true, ok: false, note: String(e.stdout ?? e.message).slice(-400) };
  }
}
