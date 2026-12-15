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
RERUN_ONE="npx vitest run --no-file-parallelism"  # one test file alone, serially (see test_step); "" to skip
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

# Test step. If the runner exits non-zero although every test passed (vitest: an unhandled error traced to a file),
# print its error summary, rerun that file alone and serially once, and record PASS (flaky: file) when it is clean.
test_step() { local label="$1"; shift; local out; out=$(mktemp); echo "== $label"; local t=$(date +%s)
  "$@" 2>&1 | tee "$out"; local rc=${PIPESTATUS[0]}
  if [ "$rc" != 0 ] && [ -n "$RERUN_ONE" ] && ! grep -Eq '^\s*(Tests|Test Files)\s.*[0-9]+ failed' "$out" \
     && grep -Eq '^\s*Errors\s' "$out"; then
    echo "-- tests passed, runner exited $rc. Runner error summary:"
    grep -E '^\s*Errors\s|This error originated in' "$out"
    local bad=1
    for f in $(sed -n 's/.*This error originated in "\([^"]*\)".*/\1/p' "$out" | sort -u); do
      if $RERUN_ONE "$f" >/dev/null 2>&1; then echo "PASS (flaky: $f)"; bad=0
      else echo "RED: $f fails alone too"; bad=1; break; fi
    done
    rc=$bad
  fi
  rm -f "$out"
  [ "$rc" = 0 ] || { echo "RED: $label"; exit 1; }; echo "   ok in $(( $(date +%s) - t )) s"; }

[ -n "$TYPECHECK" ] && step typecheck $TYPECHECK
[ -n "$LINT" ] && [ -n "$CODE" ] && step lint $LINT $CODE
if [ "$FULL" = 1 ]; then
  test_step "all tests" $TEST_ALL
elif [ -n "$CODE" ]; then
  test_step "tests related to the change" $TEST_RELATED $CODE
fi
echo "GREEN ($([ "$FULL" = 1 ] && echo full || echo affected-only), against $BASE_REF)"
