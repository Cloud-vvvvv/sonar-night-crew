import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseNamedImports, localName, stripTrailingWs } from "./imports.mjs";
// Fixer agent: applies ONE safe mechanical fix. Caller snapshots the file
// first and reverts if the Verifier's tests fail. Nothing merges unchecked.
export function applyFix(target, finding) {
  const path = join(target, finding.file);
  const before = readFileSync(path, "utf8");
  let after = before;
  if (finding.kind === "trailing-ws")
    after = before.split("\n").map((l, i) => (i + 1 === finding.line ? stripTrailingWs(l) : l)).join("\n");
  else if (finding.kind === "final-newline") after = before + "\n";
  else if (finding.kind === "unused-import") {
    // Rebuild right-to-left so earlier offsets stay valid.
    after = before;
    for (const m of parseNamedImports(before).reverse()) {
      const kept = m.names.split(",").map((s) => s.trim()).filter((s) => s && localName(s) !== finding.name);
      const replacement = kept.length ? `import { ${kept.join(", ")} } from ${m.source};` : "";
      after = after.slice(0, m.start) + replacement + after.slice(m.end);
    }
  } else return { applied: false, before };
  if (after === before) return { applied: false, before };
  writeFileSync(path, after);
  return { applied: true, before };
}
export function revert(target, finding, before) {
  writeFileSync(join(target, finding.file), before);
}
