import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
// Fixer agent: applies ONE safe mechanical fix. Caller snapshots the file
// first and reverts if the Verifier's tests fail. Nothing merges unchecked.
export function applyFix(target, finding) {
  const path = join(target, finding.file);
  const before = readFileSync(path, "utf8");
  let after = before;
  if (finding.kind === "trailing-ws")
    after = before.split("\n").map((l, i) => (i + 1 === finding.line ? l.replace(/[ \t]+$/, "") : l)).join("\n");
  else if (finding.kind === "final-newline") after = before + "\n";
  else if (finding.kind === "unused-import") {
    after = before.replace(/import\s*\{([^}]+)\}\s*from\s*(["'][^"']+["']);?/g, (whole, names, src) => {
      const kept = names.split(",").map((s) => s.trim()).filter((s) => s && s.split(/\s+as\s+/).at(-1).trim() !== finding.name);
      return kept.length ? `import { ${kept.join(", ")} } from ${src};` : "";
    });
  } else return { applied: false, before };
  if (after === before) return { applied: false, before };
  writeFileSync(path, after);
  return { applied: true, before };
}
export function revert(target, finding, before) {
  writeFileSync(join(target, finding.file), before);
}
