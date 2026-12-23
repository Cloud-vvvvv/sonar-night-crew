#!/usr/bin/env node
import { verifyChain, resolveRunLogPath } from "../src/logchain.mjs";
const input = process.argv[2];
if (!input) { console.error("usage: node scripts/verify-log.mjs runs/<run-id>/log.jsonl"); process.exit(2); }
let path;
try { path = resolveRunLogPath(input); }
catch (e) { console.error(e.message); process.exit(2); }
const r = verifyChain(path);
console.log(JSON.stringify(r, null, 2));
console.log(r.ok && r.spanHours >= 6 ? "✅ >=6h unattended log, chain intact" : "⚠️ not yet a qualifying 6h log");
