#!/usr/bin/env bash
# =============================================================================
# Build Pack 002 — Database test runner
# =============================================================================
# Builds a throwaway test database from the EXACT production migrations plus the
# local Supabase compatibility shim, seeds adversarial fixtures, and runs the
# adversarial suite (cases A–AG). Everything runs in a scratch database that is
# dropped at the end, so it never touches development data.
#
# Requires DATABASE_URL (a superuser-capable Postgres connection).
# =============================================================================
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MIGRATIONS_DIR="$HERE/../migrations"
HARNESS_DIR="$HERE/harness"

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "ERROR: DATABASE_URL is not set" >&2
  exit 1
fi

# Derive a scratch DB name and an admin URL (connect to 'postgres' to create it).
TEST_DB="hakilearn_bp002_test"
ADMIN_URL="$(python3 - "$DATABASE_URL" <<'PY'
import sys, urllib.parse as u
p = u.urlparse(sys.argv[1])
print(u.urlunparse(p._replace(path="/postgres")))
PY
)"
TEST_URL="$(python3 - "$DATABASE_URL" "$TEST_DB" <<'PY'
import sys, urllib.parse as u
p = u.urlparse(sys.argv[1])
print(u.urlunparse(p._replace(path="/"+sys.argv[2])))
PY
)"

echo "==> Dropping and recreating scratch database: $TEST_DB"
psql "$ADMIN_URL" -v ON_ERROR_STOP=1 -q \
  -c "drop database if exists $TEST_DB with (force);" \
  -c "create database $TEST_DB;"

cleanup() {
  psql "$ADMIN_URL" -q -c "drop database if exists $TEST_DB with (force);" >/dev/null 2>&1 || true
}
trap cleanup EXIT

echo "==> Applying Supabase compatibility shim (test harness only)"
psql "$TEST_URL" -v ON_ERROR_STOP=1 -q -f "$HARNESS_DIR/00_supabase_shim.sql"

echo "==> Applying production migrations in order"
for f in $(ls "$MIGRATIONS_DIR"/*.sql | sort); do
  echo "    - $(basename "$f")"
  psql "$TEST_URL" -v ON_ERROR_STOP=1 -q -f "$f"
done

echo "==> Loading adversarial fixtures (test harness only)"
psql "$TEST_URL" -v ON_ERROR_STOP=1 -q -f "$HARNESS_DIR/10_fixtures.sql"

echo "==> Running adversarial suite (A–AG)"
psql "$TEST_URL" -v ON_ERROR_STOP=1 -f "$HERE/adversarial.sql"

echo "==> Running security-advisor checks"
psql "$TEST_URL" -v ON_ERROR_STOP=1 -f "$HERE/advisors.sql"

echo "==> DATABASE TESTS COMPLETE"
