#!/bin/bash
# Puts the site online, on the Cloudflare account shrix1 and nowhere else:
#   https://beastgames3.shrix1.com       the site (Worker "beastgames3" with its pages, votes in D1 "beastgames3")
#   https://mrbeastgames3.shrix1.com     forward there (Worker "beastgames3-alias")
#   https://bg.shrix1.com
#   https://<PHOTOS>                     the same photos on an address that is fast in India too (Pages)
# What had to be set up once: README.md
set -euo pipefail
cd "$(dirname "$0")/.."
export CLOUDFLARE_ACCOUNT_ID=741e0b7d58326eebd8f219993f452499 WRANGLER_SEND_METRICS=false WRANGLER_HIDE_BANNER=true
# a token or another profile in the environment would silently win over the login of this Mac
unset CLOUDFLARE_API_TOKEN CF_API_TOKEN CLOUDFLARE_API_KEY CLOUDFLARE_EMAIL CLOUDFLARE_AUTH_PROFILE
W=node_modules/.bin/wrangler
PHOTOS_PROJECT=beastgames3-photos
PHOTOS=$(cat tools/photos-host)
HOST=https://beastgames3.shrix1.com
# both are public, they stand in every page: the site's id in DataBull (analytics.shrix1.com) and in Turnstile (the bot check)
DATABULL=dc_l7qivg19lbkpym
TURNSTILE=0x4AAAAAAHCVNDJtj96XjBPo

if [[ "$($W whoami 2>/dev/null || true)" != *"$CLOUDFLARE_ACCOUNT_ID"* ]]; then
  echo "The Cloudflare login of this Mac does not reach the account that owns shrix1.com. Nothing was changed."
  exit 1
fi

# checks that do not need the built site, side by side
node_modules/.bin/tsc --noEmit & A=$!
node_modules/.bin/tsc --noEmit -p worker & B=$!
node_modules/.bin/vitest run --reporter=dot & C=$!
wait $A; wait $B; wait $C

NEXT_PUBLIC_PHOTOS="https://$PHOTOS" NEXT_PUBLIC_DATABULL=$DATABULL NEXT_PUBLIC_TURNSTILE=$TURNSTILE node_modules/.bin/next build | tail -1
node_modules/.bin/vitest run --config vitest.built.config.ts --reporter=dot

# photos first: the pages point at them
rm -rf .photos && mkdir -p .photos && cp -R public/players .photos/players
printf '/players/*\n  Access-Control-Allow-Origin: *\n  Cache-Control: public, max-age=604800\n' > .photos/_headers
$W pages deploy .photos --project-name "$PHOTOS_PROJECT" --branch main --commit-dirty=true | tail -2

$W d1 migrations apply beastgames3 --remote -c worker/wrangler.jsonc | tail -2
$W deploy -c worker/wrangler.jsonc | tail -4
$W deploy -c worker/alias.wrangler.jsonc | tail -3

node tools/check-live.mjs "$HOST" "https://$PHOTOS"
# not worth failing for; QUIET=1 leaves it out
[ -n "${QUIET:-}" ] || node tools/indexnow.mjs || true
