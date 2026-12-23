#!/bin/sh
# Demo drill (separate from the 6h run): start, kill -9 mid-shift,
# restart with the same run-id, show it resumes without redoing work.
set -eu
cd "$(dirname "$0")/.."
RUN_ID="${RUN_ID:-pull-the-plug-demo}"
node src/crew.mjs --target sample-service --duration-min 5 --pass-interval-sec 20 --heartbeat-sec 5 --run-id "$RUN_ID" &
PID=$!
sleep 25
echo "=== PULL THE PLUG (kill -9 $PID) ==="
kill -9 $PID || true
sleep 2
echo "=== RESTART (same run-id) ==="
node src/crew.mjs --target sample-service --duration-min 1 --pass-interval-sec 20 --heartbeat-sec 5 --run-id "$RUN_ID"
node scripts/verify-log.mjs "runs/$RUN_ID/log.jsonl"
cat "runs/$RUN_ID/morning-report.md"
