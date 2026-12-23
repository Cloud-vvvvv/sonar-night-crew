import { existsSync, readFileSync, writeFileSync, renameSync } from "node:fs";
// Atomic checkpoint: write tmp + rename, so a kill -9 mid-write never
// corrupts state. Completed finding ids make every fix idempotent:
// after pull-the-plug, finished work is never repeated.
export function loadState(path, runId) {
  if (existsSync(path)) return JSON.parse(readFileSync(path, "utf8"));
  return { runId, startedAt: new Date().toISOString(), passes: 0, completed: [], failed: [], queuedForTirion: [], resumes: 0 };
}
export function saveState(path, state) {
  writeFileSync(path + ".tmp", JSON.stringify(state, null, 2));
  renameSync(path + ".tmp", path);
}
