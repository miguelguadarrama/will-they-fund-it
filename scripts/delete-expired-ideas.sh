#!/usr/bin/env bash
# Deletes saved ideas that are past the date promised to the visitor (idea_checks.expires_at).
# Runs on a schedule. It is safe to repeat, and it never touches the permanent statistics.
#
#   scripts/delete-expired-ideas.sh production
#   scripts/delete-expired-ideas.sh preview
#   scripts/delete-expired-ideas.sh local
#
# Needs the AWS CLI v2, signed in to the account (not for local). It prints how many ideas were
# deleted, never their text, and exits with an error if the command fails.
set -euo pipefail
cd "$(dirname "$0")/.."

sql="with gone as (delete from public.idea_checks where expires_at <= now() returning 1) select count(*) as deleted from gone"

case "${1:-}" in
  production | preview) aws amplifygen3 db query "$sql" --env "$1" --output json ;;
  local) aws amplifygen3 local db query "$sql" --output json ;;
  *) echo "Usage: $0 production|preview|local" >&2; exit 2 ;;
esac
