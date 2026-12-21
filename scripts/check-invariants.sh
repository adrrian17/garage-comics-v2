#!/usr/bin/env bash
# Repo rules that lint and types cannot see. `pnpm verify` runs this; CI sets INVARIANTS_BASE to the commit to compare.
set -euo pipefail

migrations=packages/db/src/migrations
base="${INVARIANTS_BASE:-$(git merge-base HEAD origin/main 2>/dev/null || git merge-base HEAD main)}"
failed=0

fail() {
  echo "check-invariants: $1" >&2
  failed=1
}

# Deployed databases already ran every committed migration, so editing one never reaches them.
edited=$(git diff --name-only --diff-filter=MDR "$base" -- "$migrations")
if [[ -n "$edited" ]]; then
  fail "committed migrations changed. Revert them, change packages/db/src/schema/ and run \`pnpm db:generate\`:
$edited"
fi

# A schema change ships with the migration drizzle-kit generates for it.
before=$(ls "$migrations")
pnpm --silent db:generate >/dev/null
added=$(comm -13 <(echo "$before") <(ls "$migrations"))
if [[ -n "$added" ]]; then
  (cd "$migrations" && rm -rf $added)
  fail "the schema has changes with no migration. Run \`pnpm db:generate\`, read the SQL and commit it."
fi

# shadcn/ui here runs on Base UI.
if grep -lE '"(@radix-ui/[^"]+|radix-ui)"\s*:' package.json apps/*/package.json packages/*/package.json; then
  fail "the files above depend on Radix. Use @base-ui/react instead."
fi

exit "$failed"
