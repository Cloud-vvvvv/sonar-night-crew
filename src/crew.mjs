#!/usr/bin/env node
// Sonar Night Crew — a small Omega agent team that does the boring
// tech-debt chore overnight: Scout finds debt (incl. SonarQube issues),
// Fixer applies one safe fix per pass (or hands unsafe work to Tirion),
// Verifier runs the target's tests and reverts anything that breaks,
// Reporter leaves the morning handover. Progress is checkpointed to
// disk (Omega FileDurableRunStore + atomic state file) so a crash or
// pull-the-plug resumes without repeating finished work.
//
// Zero-cost by default: deterministic tools do the work; Omega runs the
// crew (keyless echo provider). Set OMEGA_MODEL=<vendor>:<model> plus the
// vendor key (or ollama:<model> locally) to give agents a real model.
import { mkdirSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { LogChain, verifyChain } from "./logchain.mjs";
import { loadState, saveState } from "./state.mjs";
import { scout } from "./scout.mjs";
import { applyFix, revert } from "./fixer.mjs";
import { runTests } from "./verifier.mjs";
import { sonarSnapshot } from "./sonar.mjs";
import { tirionAvailable, handToTirion } from "./tirion.mjs";
import { writeMorningReport } from "./report.mjs";

const arg = (name, dflt) => { const i = process.argv.indexOf("--" + name); return i > -1 ? process.argv[i + 1] : dflt; };
const target = resolve(arg("target", "sample-service"));
const durationMin = Number(arg("duration-min", "370"));       // >= 6h + margin
const passIntervalSec = Number(arg("pass-interval-sec", "900")); // every 15 min
const heartbeatSec = Number(arg("heartbeat-sec", "60"));
const runId = arg("run-id", new Date().toISOString().slice(0, 10) + "-night");
const runDir = resolve(arg("runs-dir", "runs"), runId);
mkdirSync(runDir, { recursive: true });
const logPath = join(runDir, "log.jsonl"), statePath = join(runDir, "state.json");
const resumed = existsSync(statePath);
const state = loadState(statePath, runId);
if (resumed) state.resumes++;
const log = new LogChain(logPath);

// --- Omega wiring -------------------------------------------------------
let omega = null;
try {
  const core = await import("@future-agi/omega-core");
  const store = new core.FileDurableRunStore(join(runDir, "omega-runs.json"));
  let provider = core.echoModel(), modelNote = "echo (keyless, zero-cost)";
  if (process.env.OMEGA_MODEL && core.createProviderFromModel) {
    try { provider = core.createProviderFromModel(process.env.OMEGA_MODEL); modelNote = process.env.OMEGA_MODEL; }
    catch (e) { modelNote = `echo (OMEGA_MODEL failed: ${e.message})`; }
  }
  omega = { core, store, provider };
  log.log("OMEGA_READY", { model: modelNote, store: "FileDurableRunStore" });
} catch (e) { log.log("OMEGA_UNAVAILABLE", { error: String(e.message), note: "crew continues; install @future-agi/omega-core for submission" }); }

async function agentSay(name, instructions, input) {
  if (!omega) return null;
  try {
    const r = await omega.core.runAgent(
      { name, instructions, model: omega.provider.id },
      input, { providers: [omega.provider] });
    return String(r.content ?? "").slice(0, 200);
  } catch (e) { return `agent error: ${e.message}`; }
}

// --- One pass of the chore ----------------------------------------------
async function pass() {
  state.passes++;
  const passId = `${runId}-pass-${state.passes}`;
  log.log("PASS_START", { pass: state.passes, target });
  const sonar = await sonarSnapshot(process.env.SONAR_PROJECT_KEY);
  log.log("SONAR_SNAPSHOT", sonar);
  const findings = scout(target);
  const fresh = findings.filter((f) => !state.completed.some((c) => c.id === f.id)
    && !state.failed.some((c) => c.id === f.id)
    && !state.queuedForTirion.some((c) => c.id === f.id));
  log.log("SCOUT", { findings: findings.length, fresh: fresh.length,
    byKind: Object.fromEntries([...new Set(findings.map((f) => f.kind))].map((k) => [k, findings.filter((f) => f.kind === k).length])) });
  await agentSay("Scout", "You scout a repo for tech debt overnight.", `Pass ${state.passes}: ${fresh.length} fresh findings.`);

  const safe = fresh.find((f) => f.safe);
  if (safe) {
    const { applied, before } = applyFix(target, safe);
    if (applied) {
      const verdict = runTests(target);
      log.log("FIX_ATTEMPT", { finding: safe, tests: verdict });
      if (verdict.ok) { state.completed.push(safe); log.log("FIX_KEPT", { id: safe.id }); }
      else { revert(target, safe, before); state.failed.push(safe); log.log("FIX_REVERTED", { id: safe.id }); }
    } else { state.failed.push(safe); log.log("FIX_NOOP", { id: safe.id }); }
  }
  const unsafe = fresh.filter((f) => !f.safe);
  for (const f of unsafe.slice(0, 3)) {
    if (process.env.TIRION_FIX === "1" && tirionAvailable()) {
      try { const out = handToTirion(target, f);
        const verdict = runTests(target);
        log.log("TIRION_HANDOFF", { id: f.id, testsOk: verdict.ok, tail: out.slice(-200) });
        if (verdict.ok) state.completed.push(f); else state.queuedForTirion.push(f);
      } catch (e) { state.queuedForTirion.push(f); log.log("TIRION_FAILED", { id: f.id, error: String(e.message).slice(0, 200) }); }
    } else { state.queuedForTirion.push(f); log.log("QUEUED_FOR_TIRION", { id: f.id, detail: f.detail }); }
  }
  saveState(statePath, state);
  if (omega) { // checkpoint the pass in Omega's durable store too
    try {
      const rec = await omega.store.create({ agent: { name: "NightCrew", model: omega.provider.id, instructions: "Overnight tech-debt crew pass." }, input: `pass ${state.passes}`, status: "running", metadata: { passId } });
      await omega.store.checkpoint(rec.id, { status: "running", reason: `pass-${state.passes}`, metadata: { completed: state.completed.length, queued: state.queuedForTirion.length } });
      await omega.store.update(rec.id, { status: "completed" });
      log.log("OMEGA_CHECKPOINT", { passId, record: rec.id });
    } catch (e) { log.log("OMEGA_CHECKPOINT_FAILED", { error: String(e.message).slice(0, 200) }); }
  }
  writeMorningReport(join(runDir, "morning-report.md"), state, verifyChain(logPath));
  log.log("PASS_END", { pass: state.passes, completed: state.completed.length, failed: state.failed.length, queued: state.queuedForTirion.length });
}

// --- Shift loop -----------------------------------------------------------
log.log(resumed ? "RESUMED" : "SHIFT_START", { runId, target, durationMin, passIntervalSec, heartbeatSec, resumes: state.resumes, pid: process.pid });
saveState(statePath, state);
const deadline = Date.now() + durationMin * 60000;
const beat = setInterval(() => log.log("HEARTBEAT", { pass: state.passes, remainingMin: +((deadline - Date.now()) / 60000).toFixed(2) }), heartbeatSec * 1000);
await pass();
while (Date.now() + passIntervalSec * 1000 <= deadline) {
  await new Promise((r) => setTimeout(r, passIntervalSec * 1000));
  await pass();
}
const remain = deadline - Date.now();
if (remain > 0) await new Promise((r) => setTimeout(r, remain));
clearInterval(beat);
writeMorningReport(join(runDir, "morning-report.md"), state, verifyChain(logPath));
log.log("SHIFT_END", { passes: state.passes, ...verifyChain(logPath) });
console.log(`Morning report: ${join(runDir, "morning-report.md")}`);
