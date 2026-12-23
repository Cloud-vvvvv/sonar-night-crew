import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { createHash } from "node:crypto";
import { parseNamedImports, localName, countWord, hasTrailingWs } from "./imports.mjs";
const SKIP = new Set(["node_modules", ".git", "runs", "dist", "coverage"]);
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if ([".js", ".mjs", ".ts", ".json", ".md"].some((ext) => name.endsWith(ext))) out.push(p);
  }
  return out;
}
const fid = (kind, file, detail) =>
  createHash("sha256").update(`${kind}|${file}|${detail}`).digest("hex").slice(0, 12);
// Scout agent: deterministic, zero-cost checks a real team runs nightly.
// Safe = mechanical fix, verified by tests afterwards. Unsafe findings
// are queued for Tirion / the morning report, never auto-applied.
export function scout(target) {
  const findings = [];
  for (const file of walk(target)) {
    const rel = relative(target, file);
    const text = readFileSync(file, "utf8");
    const lines = text.split("\n");
    lines.forEach((line, i) => {
      if (hasTrailingWs(line) && line.trim())
        findings.push({ id: fid("trailing-ws", rel, i + 1), kind: "trailing-ws", file: rel, line: i + 1, safe: true, detail: "trailing whitespace" });
      const todo = line.match(/\b(TODO|FIXME|HACK)\b[: ]?(.*)/);
      if (todo) findings.push({ id: fid("todo", rel, line.trim()), kind: "todo", file: rel, line: i + 1, safe: false, detail: line.trim().slice(0, 120) });
    });
    if (text.length && !text.endsWith("\n"))
      findings.push({ id: fid("final-newline", rel, ""), kind: "final-newline", file: rel, safe: true, detail: "missing final newline" });
    // unused named imports: import { a, b } from "..." where a never reappears
    for (const m of parseNamedImports(text)) {
      for (const raw of m.names.split(",")) {
        const name = localName(raw);
        if (!name) continue;
        const uses = countWord(text, name);
        if (uses <= 1)
          findings.push({ id: fid("unused-import", rel, name), kind: "unused-import", file: rel, safe: true, detail: `unused import ${name}`, name });
      }
    }
  }
  // Docs drift: README mentions `npm run X` scripts that package.json lacks
  try {
    const pkg = JSON.parse(readFileSync(join(target, "package.json"), "utf8"));
    const readme = readFileSync(join(target, "README.md"), "utf8");
    for (const m of readme.matchAll(/npm run ([\w:-]+)/g))
      if (!pkg.scripts?.[m[1]])
        findings.push({ id: fid("docs-drift", "README.md", m[1]), kind: "docs-drift", file: "README.md", safe: false, detail: `README says "npm run ${m[1]}" but package.json has no such script` });
  } catch { /* no package.json/README: nothing to drift */ }
  return findings;
}
