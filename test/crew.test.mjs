import { test } from "node:test";
import assert from "node:assert";
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { scout } from "../src/scout.mjs";
import { applyFix } from "../src/fixer.mjs";
import { LogChain, verifyChain, resolveRunLogPath } from "../src/logchain.mjs";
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

import { parseNamedImports, localName, countWord, stripTrailingWs } from "../src/imports.mjs";
test("import parser: multiline, alias, quotes, no-semicolon", () => {
  const text = "import {\n  a,\n  b as c\n} from 'node:fs'\nimport { d } from \"node:path\";\nconst important = 1;";
  const found = parseNamedImports(text);
  assert.equal(found.length, 2);
  assert.equal(found[0].source, "'node:fs'");
  assert.deepEqual(found[0].names.split(",").map(localName).filter(Boolean), ["a", "c"]);
  assert.equal(found[1].source, '"node:path"');
  assert.equal(countWord("c cc c", "c"), 2);
  assert.equal(stripTrailingWs("x \t "), "x");
  assert.equal(stripTrailingWs("x\r"), "x\r");
});
test("import parser: adversarial input stays fast and finds nothing", () => {
  const evil = "import {".repeat(20000) + " ".repeat(20000);
  const t0 = Date.now();
  assert.equal(parseNamedImports(evil).length, 0);
  assert.ok(Date.now() - t0 < 1000, "parser must be linear-time");
});
test("resolveRunLogPath confines log path to runs/ (S8707)", () => {
  const dir = fixture(); const runs = join(dir, "runs");
  mkdirSync(join(runs, "r1"), { recursive: true });
  writeFileSync(join(runs, "r1/log.jsonl"), "{}\n");
  assert.equal(resolveRunLogPath("r1/log.jsonl", runs), join(runs, "r1/log.jsonl"));
  assert.throws(() => resolveRunLogPath("../secret.jsonl", runs), /inside/);
  assert.throws(() => resolveRunLogPath("../../etc/passwd", runs), /inside/);
  assert.throws(() => resolveRunLogPath("/etc/passwd", runs), /inside/);
  assert.throws(() => resolveRunLogPath(join(dir, "runs-evil/log.jsonl"), runs), /inside/);
});
