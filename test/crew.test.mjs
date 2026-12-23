import { test } from "node:test";
import assert from "node:assert";
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { scout } from "../src/scout.mjs";
import { applyFix } from "../src/fixer.mjs";
import { LogChain, verifyChain } from "../src/logchain.mjs";
import { loadState, saveState } from "../src/state.mjs";

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), "crew-"));
  mkdirSync(join(dir, "src"));
  writeFileSync(join(dir, "src/a.mjs"), 'import { readFileSync, writeFileSync } from "node:fs";\nexport const x = readFileSync;   \n// TODO: rename x');
  writeFileSync(join(dir, "package.json"), JSON.stringify({ scripts: { test: "node --test" } }));
  writeFileSync(join(dir, "README.md"), "run `npm run deploy`\n");
  return dir;
}
test("scout finds safe + unsafe debt", () => {
  const f = scout(fixture());
  assert.ok(f.some((x) => x.kind === "unused-import" && x.safe));
  assert.ok(f.some((x) => x.kind === "trailing-ws" && x.safe));
  assert.ok(f.some((x) => x.kind === "todo" && !x.safe));
  assert.ok(f.some((x) => x.kind === "docs-drift" && !x.safe));
});
test("fixer removes unused import, keeps used one", () => {
  const dir = fixture();
  const f = scout(dir).find((x) => x.kind === "unused-import");
  assert.equal(applyFix(dir, f).applied, true);
  const text = readFileSync(join(dir, "src/a.mjs"), "utf8");
  assert.ok(text.includes("readFileSync") && !text.includes("writeFileSync"));
});
test("log chain verifies and detects tampering", () => {
  const dir = fixture(); const p = join(dir, "log.jsonl");
  const log = new LogChain(p); log.log("A", {}); log.log("HEARTBEAT", {});
  assert.equal(verifyChain(p).ok, true);
  writeFileSync(p, readFileSync(p, "utf8").replace('"A"', '"B"'));
  assert.equal(verifyChain(p).ok, false);
});
test("state round-trips atomically", () => {
  const dir = fixture(); const p = join(dir, "state.json");
  const s = loadState(p, "r1"); s.completed.push({ id: "x" }); saveState(p, s);
  assert.equal(loadState(p, "r1").completed.length, 1);
});
