import { appendFileSync, existsSync, readFileSync, realpathSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve, sep } from "node:path";

// Path-traversal guard (Sonar S8707): a user-supplied log path must stay
// inside the runs/ directory. Lexical check first, then realpath so a
// symlink inside runs/ cannot point the reader outside it.
export function resolveRunLogPath(input, runsDir = "runs") {
  const base = resolve(runsDir);
  const target = resolve(base, input);
  // Allow "runs/<id>/log.jsonl" (relative to cwd) as well as "<id>/log.jsonl".
  const cwdTarget = resolve(input);
  const picked = cwdTarget.startsWith(base + sep) ? cwdTarget
    : target.startsWith(base + sep) ? target : null;
  if (!picked) throw new Error(`log path must be inside ${base}: ${input}`);
  if (existsSync(picked)) {
    const realBase = realpathSync(base);
    const realTarget = realpathSync(picked);
    if (!realTarget.startsWith(realBase + sep))
      throw new Error(`log path escapes ${base} via symlink: ${input}`);
    return realTarget;
  }
  return picked;
}
// Tamper-evident append-only log: every line hashes the previous line.
// Faked logs = disqualification, so the chain + git history + Sonar
// timestamps are the proof the 6h run really happened unattended.
export class LogChain {
  constructor(path) {
    this.path = path; this.seq = 0; this.prev = "GENESIS";
    if (existsSync(path)) {
      const lines = readFileSync(path, "utf8").trim().split("\n").filter(Boolean);
      if (lines.length) { const last = JSON.parse(lines.at(-1)); this.seq = last.seq; this.prev = last.hash; }
    }
    this.t0 = Date.now();
  }
  log(type, data = {}) {
    const entry = { seq: ++this.seq, ts: new Date().toISOString(), monoMs: Date.now() - this.t0, type, data, prev: this.prev };
    entry.hash = createHash("sha256").update(JSON.stringify(entry)).digest("hex");
    appendFileSync(this.path, JSON.stringify(entry) + "\n");
    this.prev = entry.hash;
    console.log(`[${entry.ts}] ${type}`, JSON.stringify(data).slice(0, 200));
    return entry;
  }
}
export function verifyChain(path) {
  const lines = readFileSync(path, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));
  let prev = "GENESIS";
  for (const e of lines) {
    const { hash, ...rest } = e;
    if (e.prev !== prev) return { ok: false, at: e.seq, why: "prev mismatch" };
    if (createHash("sha256").update(JSON.stringify(rest)).digest("hex") !== hash)
      return { ok: false, at: e.seq, why: "hash mismatch" };
    prev = hash;
  }
  const spanMs = lines.length > 1 ? Date.parse(lines.at(-1).ts) - Date.parse(lines[0].ts) : 0;
  const beats = lines.filter((e) => e.type === "HEARTBEAT").map((e) => Date.parse(e.ts));
  let maxGapMs = 0;
  for (let i = 1; i < beats.length; i++) maxGapMs = Math.max(maxGapMs, beats[i] - beats[i - 1]);
  return { ok: true, entries: lines.length, spanMs, spanHours: +(spanMs / 3600000).toFixed(3), heartbeats: beats.length, maxHeartbeatGapMs: maxGapMs };
}
