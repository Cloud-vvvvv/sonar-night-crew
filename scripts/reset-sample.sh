#!/bin/sh
# Re-plant the sample service's tech debt (for demo / pull-the-plug drill).
set -eu
cd "$(dirname "$0")/.."
printf 'import { readFileSync, writeFileSync } from "node:fs";\n// TODO: add input validation for negative amounts\nexport function add(a, b) {   \n  return a + b;\n}\nexport function total(items) {\n  return items.reduce((s, x) => s + x, 0);\n}' > sample-service/src/math.mjs
echo "sample-service debt re-planted"
