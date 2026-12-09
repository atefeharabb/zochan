#!/usr/bin/env bash
# First-run setup for a Linux host (Node 20+).
#
#   bash hosting/deploy.sh --site-url=https://example.com
#
# Installs dependencies, creates .env, creates the database, seeds it and builds.
# Safe to run again: it keeps an existing .env and re-running the seed is harmless.
set -euo pipefail
cd "$(dirname "$0")/.."

NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]" 2>/dev/null || echo 0)"
if [ "$NODE_MAJOR" -lt 20 ]; then
  echo "Node.js 20 or newer is required. Found: $(node -v 2>/dev/null || echo none)" >&2
  exit 1
fi

echo "== 1/5  environment"
node hosting/set-env.mjs "$@"

echo "== 2/5  dependencies"
if [ -f package-lock.json ]; then npm ci; else npm install; fi

echo "== 3/5  database schema"
npx prisma generate
npm run db:push

echo "== 4/5  seed data"
npm run db:seed

echo "== 5/5  production build"
npm run build

cat <<'TXT'

Build finished.

Start the site:
  npm start              (foreground, port 3000)

Run it permanently with pm2:
  npm install -g pm2
  pm2 start hosting/ecosystem.config.cjs
  pm2 save && pm2 startup

Then open https://<your-domain>/admin/setup to create the first administrator.
TXT
