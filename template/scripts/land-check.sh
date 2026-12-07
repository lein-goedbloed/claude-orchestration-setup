#!/usr/bin/env bash
# land-check.sh [--full]: ONE check per landing, never per review round.
# Default: affected-only. Full suite with --full, and automatically when a risky path changed.
set -u

# ---- EDIT for your project -------------------------------------------------------------------------------
# The paths where a silent break costs money, sign-ins, data or your critical path.
RISKY='^(src/payments/|src/billing/|src/auth/|db/migrations/|src/critical/)'
# Your commands. Leave one empty ("") to skip it. TEST_RELATED gets the changed files appended;
# if your runner cannot pick related tests, set it to the same as TEST_ALL.
TYPECHECK="npx tsc --noEmit"
LINT="npx eslint"                       # gets the changed code files appended
TEST_RELATED="npx vitest related --run" # jest: "npx jest --findRelatedTests"
TEST_ALL="npx vitest run"               # or "npm test"
CODE_FILES='\.(ts|tsx|js|jsx|mjs|cjs)$'
# -----------------------------------------------------------------------------------------------------------

# Compare against origin/main, or main when there is no remote. Override with BASE_REF=<ref>.
if [ -z "${BASE_REF:-}" ]; then
  BASE_REF=origin/main; git rev-parse --verify -q "$BASE_REF" >/dev/null || BASE_REF=main
fi
git rev-parse --verify -q "$BASE_REF" >/dev/null || { echo "RED: base '$BASE_REF' not found (set BASE_REF)"; exit 1; }

FULL=0; [ "${1:-}" = "--full" ] && FULL=1
CHANGED=$(git diff --name-only --diff-filter=d "$BASE_REF"...HEAD) || { echo "RED: git diff against $BASE_REF failed"; exit 1; }
[ -z "$CHANGED" ] && [ "$FULL" = 0 ] && { echo "Nothing changed against $BASE_REF: nothing to check."; exit 0; }
echo "$CHANGED" | grep -Eq "$RISKY" && { FULL=1; echo "Risky path changed: full suite."; }
CODE=$(echo "$CHANGED" | grep -E "$CODE_FILES" || true)

step() { local label="$1"; shift; echo "== $label"; local t=$(date +%s)
  "$@" || { echo "RED: $label"; exit 1; }; echo "   ok in $(( $(date +%s) - t )) s"; }

[ -n "$TYPECHECK" ] && step typecheck $TYPECHECK
[ -n "$LINT" ] && [ -n "$CODE" ] && step lint $LINT $CODE
if [ "$FULL" = 1 ]; then
  step "all tests" $TEST_ALL
elif [ -n "$CODE" ]; then
  step "tests related to the change" $TEST_RELATED $CODE
fi
echo "GREEN ($([ "$FULL" = 1 ] && echo full || echo affected-only), against $BASE_REF)"
