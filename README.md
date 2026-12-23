# 🌙 Sonar Night Crew

A small team of Omega agents that takes the night shift on your tech debt —
and leaves you a morning report you'd actually read.

Every 15 minutes the crew wakes up and does one pass over a real repo:

- **Scout** scans for debt (unused imports, trailing whitespace, missing
  final newlines, aging TODOs, README/package.json docs drift) and reads
  open issues + the quality gate from **SonarQube Cloud**.
- **Fixer** applies exactly one safe, mechanical fix per pass. Anything
  that needs judgement is handed to **Tirion** headlessly
  (`tirion --prompt`) or queued in the morning report — never guessed.
- **Verifier** runs the target repo's own test suite after every fix.
  Tests fail → the fix is reverted and reported. Nothing is kept unchecked.
- **Reporter** writes `morning-report.md`: what was fixed, what was
  reverted, what needs you. Short and honest.

## Why you can leave it alone for 6+ hours

- **Crash-safe:** progress is checkpointed after every pass (atomic state
  file + Omega `FileDurableRunStore`). Kill it mid-job, restart with the
  same `--run-id`, and it resumes without redoing finished work
  (finding ids are content hashes; completed work is never repeated).
- **Tamper-evident log:** every event is a hash-chained JSONL line
  (each line hashes the previous). `npm run verify-log -- runs/<id>/log.jsonl`
  proves the chain, the span, and the heartbeat gaps.
- **Zero-cost by default:** deterministic tools do the work on Omega's
  keyless echo provider. Set `OMEGA_MODEL=ollama:<model>` (free local) or
  another provider to give the agents a real model — one env var.

## Run it

```sh
npm install            # @future-agi/omega-core/-sdk/-memory, Node >= 22.18
npm test
# short trial (2 passes, ~25s):
node src/crew.mjs --target sample-service --duration-min 0.4 --pass-interval-sec 10 --heartbeat-sec 5 --run-id trial
# pull-the-plug drill (kill -9 + resume):
sh scripts/pull-the-plug.sh
# the real night shift (>= 6h unattended, 15-min passes, 60s heartbeat):
TARGET=/path/to/your/repo sh scripts/start-night-shift.sh
```

Optional env (see `.env.example`): `SONAR_PROJECT_KEY` (agents read
SonarQube issues/gate), `TIRION_FIX=1` (hand unsafe findings to Tirion),
`OMEGA_MODEL` (real model instead of keyless echo).

## Built with

Tirion by Sonar (main build tool), Omega by Future AGI (agent runtime),
SonarQube Cloud (quality gate). Scaffold drafted with Muse (other AI
tool, disclosed per hackathon rules) and rebuilt/extended in Tirion.
MIT licensed.
