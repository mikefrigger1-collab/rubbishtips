#!/bin/sh
# Build with every check, then serve on port 3817 and run the site checks.
cd "$(dirname "$0")/.." || exit 1
node scripts/check-data.mjs || exit 1
sh scripts/build-check.sh || exit 1
npx --no-install next start -p 3817 > /dev/null 2>&1 &
for i in $(seq 1 60); do curl -s -o /dev/null -m 2 http://localhost:3817/ && break; sleep 1; done
node scripts/check-site.mjs; echo "SITE CHECK EXIT $?"
wait
