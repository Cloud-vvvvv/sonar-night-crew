#!/bin/sh
# Formal >=6h unattended run. Start ONLY after Wei confirms the start time.
# Runs detached so closing the terminal does not kill the crew.
set -eu
cd "$(dirname "$0")/.."
RUN_ID="${RUN_ID:-$(date +%F)-night}"
TARGET="${TARGET:-sample-service}"
mkdir -p "runs/$RUN_ID"
nohup node src/crew.mjs --target "$TARGET" --duration-min 375 \
  --pass-interval-sec 900 --heartbeat-sec 60 --run-id "$RUN_ID" \
  > "runs/$RUN_ID/console.log" 2>&1 &
echo "Night crew started pid $! run-id $RUN_ID target $TARGET"
echo "Do not touch it for 6+ hours. Log: runs/$RUN_ID/log.jsonl"
