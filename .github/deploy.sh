#!/usr/bin/env bash
# Puts the site on Cloudflare, and proves that the address shows the commit it
# was built from and that its server can store something. The Deploy workflow runs it:
#
#   deploy.sh preview <name>   creates or updates the preview of that name
#   deploy.sh live             updates the live site
#   deploy.sh remove <name>    deletes the preview of that name
#
# COMMIT is the commit the pages were built from.
set -euo pipefail
cd "$(dirname "$0")/../apps/server"

# The log is public, and Wrangler can name the account when something is wrong
# with it: email addresses and account ids are cut from what it prints.
wrangler() {
  pnpm exec wrangler "$@" 2>&1 |
    sed -uE -e 's/[[:alnum:]._%+-]+@[[:alnum:].-]+/<email>/g' -e 's/\b[0-9a-f]{32}\b/<id>/g'
}

# Wrangler writes what it did to this file, one JSON object a line.
WRANGLER_OUTPUT_FILE_PATH="$(mktemp)"
export WRANGLER_OUTPUT_FILE_PATH

case "$1" in
  preview)
    wrangler preview --name "$2"
    url="$(jq -er 'select(.type == "preview") | .preview_urls[0]' "$WRANGLER_OUTPUT_FILE_PATH")"
    ;;
  live)
    wrangler deploy
    url="$(jq -er 'select(.type == "deploy") | .targets[0]' "$WRANGLER_OUTPUT_FILE_PATH")"
    ;;
  remove)
    wrangler preview delete --name "$2" --skip-confirmation
    exit
    ;;
  *)
    echo "deploy.sh: preview, live or remove, not '$1'" >&2
    exit 2
    ;;
esac

# Wrangler gives a preview's address in full, and the live one without https://.
[[ "$url" == http* ]] || url="https://$url"

# A new address can take a moment to come up, and an old page a moment to go.
for attempt in {1..24}; do
  page="$(curl --fail --silent --location --max-time 10 "$url" || true)"
  if [[ "$page" == *"content=\"$COMMIT\""* ]]; then
    echo "$url shows commit $COMMIT (attempt $attempt)"
    # The pages do not need the server, so it is asked by itself: it writes to
    # its storage and reads it back. A preview that has none fails here.
    health="$(curl --silent --max-time 20 --retry 5 --retry-all-errors --fail "${url%/}/api/health" || true)"
    if [[ "$health" != *'"stored":'* ]]; then
      echo "::error::$url shows the right pages, but its server cannot store anything."
      exit 1
    fi
    echo "Its server stores what it is given: $health"
    echo "url=$url" >> "${GITHUB_OUTPUT:-/dev/null}"
    echo "$url shows commit \`${COMMIT:0:7}\`." >> "${GITHUB_STEP_SUMMARY:-/dev/null}"
    exit
  fi
  sleep 5
done
echo "::error::$url does not show commit $COMMIT two minutes after the deploy."
exit 1
