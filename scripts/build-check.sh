#!/bin/sh
# Lint next to the build, then type-check: tsc reads .next/types, which the build rewrites, so it cannot run at the same time. Fails if any of the three fails.
cd "$(dirname "$0")/.." || exit 1
L=$(mktemp -d); fail=0
npx --no-install eslint app lib > "$L/lint" 2>&1 & e=$!
SPLIT_CHECKS=1 npx --no-install next build > "$L/build" 2>&1 & b=$!
wait $e || { fail=1; echo "LINT FAILED"; }; wait $b || { fail=1; echo "BUILD FAILED"; }
npx --no-install tsc --noEmit > "$L/types" 2>&1 || { fail=1; echo "TYPES FAILED"; }
tail -n 40 "$L/types" "$L/lint" "$L/build"; [ $fail = 0 ] && echo "ALL THREE PASSED"; exit $fail
