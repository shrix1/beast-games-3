#!/bin/bash
# The built site with the real Worker and a local database, on http://localhost:8787.
#   scripts/serve.sh          the chat needs AI_KEY in worker/.dev.vars
#   scripts/serve.sh --fake   the chat answers from tests/fake-ai.mjs, free of charge
cd "$(dirname "$0")/.." || exit 1
export WRANGLER_SEND_METRICS=false WRANGLER_HIDE_BANNER=true CI=1
W=node_modules/.bin/wrangler
KEEP=${KEEP:-.data}
$W d1 migrations apply beastgames3 --local -c worker/wrangler.jsonc --persist-to "$KEEP" >/dev/null || exit 1
EXTRA=()
if [ "$1" = --fake ]; then
  export FAKE_PORT=${FAKE_PORT:-8799}
  node tests/fake-ai.mjs &
  trap 'kill %1 2>/dev/null' EXIT
  EXTRA=(--var "AI_URL:http://localhost:$FAKE_PORT/v1" --var AI_KEY:test --var STATS_KEY:test)
  # with CHECK=1 the bot check is on, and only the proof "a-person" passes
  [ -z "$CHECK" ] || EXTRA+=(--var TURNSTILE_SECRET:test --var "VERIFY_URL:http://localhost:$FAKE_PORT/verify")
fi
$W dev -c worker/wrangler.jsonc --persist-to "$KEEP" --port "${PORT:-8787}" "${EXTRA[@]}"
