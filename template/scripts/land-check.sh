#!/usr/bin/env bash
# land-check.sh [--full]: ONE check per landing, never per review round.
# Default: affected-only. Full suite with --full, and automatically when a risky path changed.
# Written for a TypeScript + vitest project: swap the three commands for your stack.
set -u
BASE_REF="${BASE_REF:-origin/main}"
# Edit this list: the paths where a silent break costs money, sign-ins, data or your critical path.
RISKY='^(src/payments/|src/billing/|src/auth/|db/migrations/|src/critical/)'

FULL=0; [ "${1:-}" = "--full" ] && FULL=1
CHANGED=$(git diff --name-only --diff-filter=d "$BASE_REF"...HEAD)
[ -z "$CHANGED" ] && { echo "Nothing changed against $BASE_REF."; exit 0; }
echo "$CHANGED" | grep -Eq "$RISKY" && { FULL=1; echo "Risky path changed: full suite."; }
CODE=$(echo "$CHANGED" | grep -E '\.(ts|tsx|js|jsx|mjs)$' || true)

step() { local label="$1"; shift; echo "== $label"; local t=$(date +%s)
  "$@" || { echo "RED: $label"; exit 1; }; echo "   ok in $(( $(date +%s) - t )) s"; }

step typecheck npx tsc --noEmit
[ -n "$CODE" ] && step lint npx eslint $CODE
if [ "$FULL" = 1 ]; then
  step "all tests" npx vitest run
elif [ -n "$CODE" ]; then
  step "tests related to the change" npx vitest related --run $CODE
fi
echo "GREEN ($([ "$FULL" = 1 ] && echo full || echo affected-only))"
