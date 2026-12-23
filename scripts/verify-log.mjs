#!/usr/bin/env node
import { verifyChain } from "../src/logchain.mjs";
const path = process.argv[2];
if (!path) { console.error("usage: node scripts/verify-log.mjs runs/<run-id>/log.jsonl"); process.exit(2); }
const r = verifyChain(path);
console.log(JSON.stringify(r, null, 2));
console.log(r.ok && r.spanHours >= 6 ? "✅ >=6h unattended log, chain intact" : "⚠️ not yet a qualifying 6h log");
